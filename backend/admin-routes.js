
"use strict";

const express = require("express");
const session = require("express-session");
const { rateLimit } = require("express-rate-limit");

const {
  randomBytes,
  scryptSync,
  timingSafeEqual
} = require("node:crypto");

// Hosted PostgreSQL database.
const pool = require("./neon-db");
// Save login sessions in PostgreSQL.
const PgSessionStore = require("connect-pg-simple")(session);

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from backend/.env.");
}

const router = express.Router();

// Never cache administrator responses.
router.use((request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

// Local development sessions.
// Restarting the server signs administrators out.
// Public hosting will need HTTPS and a production session store.
router.use(session({
  name: "church.admin",
  secret: process.env.SESSION_SECRET,
  store: new PgSessionStore({
    pool,
    tableName: "admin_sessions",
    createTableIfMissing: true
  }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    path: "/admin",
    httpOnly: true,
    sameSite: "strict",
secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 60 * 1000
  }
}));

// Create a token that protects form actions.
router.get("/session", async (request, response) => {
  if (!request.session.csrfToken) {
    request.session.csrfToken = randomBytes(32).toString("hex");
  }

  response.json({
    signedIn: Boolean(request.session.adminId),
    csrfToken: request.session.csrfToken
  });
});

// Check every administrator action before allowing changes.
router.use((request, response, next) => {
  if (["GET", "HEAD"].includes(request.method)) {
    return next();
  }

const allowedOrigins = process.env.NODE_ENV === "production"
  ? [process.env.APP_ORIGIN]
  : [
      "http://localhost:3000",
      "http://127.0.0.1:3000"
    ];

  const validOrigin = allowedOrigins.includes(
    request.get("origin")
  );

  const validToken =
    request.session.csrfToken &&
    request.get("X-CSRF-Token") === request.session.csrfToken;

  if (!validOrigin || !validToken) {
    return response.status(403).json({
      message: "Please refresh the administrator page and try again."
    });
  }

  if (!request.is("application/json")) {
    return response.status(415).json({
      message: "This action requires JSON."
    });
  }

  next();
});

// Limit repeated unsuccessful login attempts.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    message: "Too many login attempts. Please try again in 15 minutes."
  }
});

// Sign in using the account created in setup-admin.js.
router.post("/login", loginLimiter, async (request, response, next) => {
  const username =
    typeof request.body?.username === "string"
      ? request.body.username.trim().toLowerCase()
      : "";

  const password =
    typeof request.body?.password === "string"
      ? request.body.password
      : "";

  if (
    !/^[a-z0-9._-]{3,50}$/.test(username) ||
    password.length < 12 ||
    password.length > 128
  ) {
    return response.status(401).json({
      message: "The username or password is incorrect."
    });
  }

// Check credentials against the administrator account in Neon.
const loginResult = await pool.query(
  `SELECT id, password_salt, password_hash
   FROM administrators
   WHERE username = $1`,
  [username]
);

const administrator = loginResult.rows[0];

  // Also perform hashing for an unknown username.
  const salt = administrator
    ? administrator.password_salt
    : "00000000000000000000000000000000";

  const candidateHash = scryptSync(password, salt, 64);

  const savedHash = administrator
    ? Buffer.from(administrator.password_hash, "hex")
    : Buffer.alloc(64);

  const passwordMatches =
    savedHash.length === candidateHash.length &&
    timingSafeEqual(savedHash, candidateHash);

  if (!administrator || !passwordMatches) {
    return response.status(401).json({
      message: "The username or password is incorrect."
    });
  }

  // Replace the old session after successful authentication.
  request.session.regenerate(error => {
    if (error) {
      return next(error);
    }

    request.session.adminId = administrator.id;
    request.session.csrfToken = randomBytes(32).toString("hex");

    request.session.save(error => {
      if (error) {
        return next(error);
      }

      response.json({
        message: "Signed in successfully.",
        csrfToken: request.session.csrfToken
      });
    }); 
  });
});

// Protect every route below this point.
router.use((request, response, next) => {
  if (!request.session.adminId) {
    return response.status(401).json({
      message: "Please sign in."
    });
  }

  next();
});

// Protected event management.
router.use("/events", require("./event-routes"));

// Read private prayer requests from Neon.
router.get("/requests", async (request, response) => {
  const result = await pool.query(`
    SELECT
      id,
      full_name,
      email,
      phone,
      contact_method,
      request,
      categories,
      handled,
      to_char(
        created_at AT TIME ZONE 'UTC',
        'YYYY-MM-DD HH24:MI:SS'
      ) AS created_at
    FROM prayer_requests
    ORDER BY id DESC
    LIMIT 100
  `);

  response.json({
    requests: result.rows
  });
});

// Update a prayer request in Neon.
router.patch("/requests/:id", async (request, response) => {
  const id = Number(request.params.id);
  const handled = request.body?.handled;

  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    typeof handled !== "boolean"
  ) {
    return response.status(400).json({
      message: "Invalid request update."
    });
  }

  const result = await pool.query(
    `UPDATE prayer_requests
     SET handled = $1
     WHERE id = $2`,
    [handled ? 1 : 0, id]
  );

  if (!result.rowCount) {
    return response.status(404).json({
      message: "Prayer request not found."
    });
  }

  response.json({
    message: "Prayer request updated."
  });
});

// Sign out and remove the session cookie.
router.post("/logout", (request, response, next) => {
  request.session.destroy(error => {
    if (error) {
      return next(error);
    }

    response.clearCookie("church.admin", {
      path: "/admin"
    });

    response.json({
      message: "Signed out."
    });
  });
});

// Return a safe message if an administrator action fails.
router.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  response.status(500).json({
    message: "The administrator action failed. Please try again."
  });
});

module.exports = router;