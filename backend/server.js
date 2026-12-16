"use strict";

// Load server tools and the database.
const express = require("express");
const path = require("node:path");
const pool = require("./neon-db");

const app = express();
app.use("/api/events", (request, response, next) => {
  response.setHeader(
    "Access-Control-Allow-Origin",
    "https://drmluke.github.io"
  );
  next();
});
app.use("/api/prayer-requests", (request, response, next) => {
  if (request.get("origin") === "https://drmluke.github.io") {
    response.setHeader(
      "Access-Control-Allow-Origin",
      "https://drmluke.github.io"
    );
    response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  if (request.method === "OPTIONS") {
    return response.sendStatus(204);
  }

  next();
});
// Render forwards HTTPS requests through a proxy.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
const PORT = Number(process.env.PORT) || 3000;

const HOST = process.env.NODE_ENV === "production"
  ? "0.0.0.0"
  : "127.0.0.1";

// Accept small JSON submissions from the prayer form.
app.use(express.json({
  limit: "16kb"
}));
// Administrator login and protected request management.
app.use("/admin", require("./admin-routes"));

// Receive and save a prayer request.
app.post("/api/prayer-requests", async (request, response) => {
  // Accept requests from this local website only.
const allowedOrigins = [
  "https://drmluke.github.io",
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`
];

  if (!request.is("application/json")) {
    return response.status(415).json({
      message: "The form must submit JSON."
    });
  }

  const body = request.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return response.status(400).json({
      message: "Invalid form submission."
    });
  }

  // Read text fields safely.
  function readText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  const fullName = readText(body.fullName);
  const email = readText(body.email);
  const phone = readText(body.phone);
  const contactMethod = readText(body.contactMethod);
  const prayerText = readText(body.request);

  // Validate again on the server.
  if (!fullName || fullName.length > 100) {
    return response.status(400).json({
      message: "Please enter a name of 1–100 characters."
    });
  }

  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailLooksValid.test(email) || email.length > 254) {
    return response.status(400).json({
      message: "Please enter a valid email address."
    });
  }

  if (prayerText.length < 10 || prayerText.length > 3000) {
    return response.status(400).json({
      message: "Your prayer request must contain 10–3,000 characters."
    });
  }

  const allowedContactMethods = [
    "email",
    "phone",
    "whatsapp",
    "none"
  ];

  if (!allowedContactMethods.includes(contactMethod)) {
    return response.status(400).json({
      message: "Please select a valid contact method."
    });
  }

  const needsPhone =
    contactMethod === "phone" ||
    contactMethod === "whatsapp";

  if (phone.length > 30 || (needsPhone && !phone)) {
    return response.status(400).json({
      message: "Please check your phone number."
    });
  }

  const allowedCategories = [
    "personal",
    "healing",
    "family",
    "work",
    "spiritual",
    "other"
  ];

  const categories = body.categories;

  if (
    !Array.isArray(categories) ||
    categories.length > allowedCategories.length ||
    !categories.every(value => allowedCategories.includes(value))
  ) {
    return response.status(400).json({
      message: "Please check your prayer request categories."
    });
  }

// Save the validated request in Neon.
await pool.query(
  `INSERT INTO prayer_requests (
    full_name,
    email,
    phone,
    contact_method,
    request,
    categories
  )
  VALUES ($1, $2, $3, $4, $5, $6)`,
  [
    fullName,
    email,
    phone,
    contactMethod,
    prayerText,
    JSON.stringify([...new Set(categories)])
  ]
);

  // Confirm only after the database saves the request.
  response.status(201).json({
    message: "Your prayer request has been saved successfully."
  });
});

// Return visitors to the shared church website.
app.get("/", (request, response) => {
  response.redirect("https://drmluke.github.io/NewLife-Church/");
});

// Serve the church images.
app.use(
  "/Images",
  express.static(path.join(__dirname, "Images"))
)
;

// Serve HTML pages and stylesheets.
app.get(/^\/[a-zA-Z0-9_-]+\.(html|css)$/, (request, response) => {
  response.sendFile(request.path.slice(1), {
    root: __dirname
  });
});

// Serve the browser-side prayer script.
app.get("/prayer.js", (request, response) => {
  response.sendFile(path.join(__dirname, "prayer.js"));
});

app.get("/admin-register.js", (request, response) => {
  response.sendFile(path.join(__dirname, "admin-register.js"));
});

app.get("/admin-accounts.js", (request, response) => {
  response.sendFile(path.join(__dirname, "admin-accounts.js"));
});

// Serve the administrator login script.
app.get("/admin-login.js", (request, response) => {
  response.sendFile(path.join(__dirname, "admin-login.js"));
});

// Serve the administrator dashboard script.
app.get("/admin-dashboard.js", (request, response) => {
  response.sendFile(path.join(__dirname, "admin-dashboard.js"));
});

// Serve the event-management script.
app.get("/admin-events.js", (request, response) => {
  response.sendFile(path.join(__dirname, "admin-events.js"));
});

// Public calendar: read saved events from Neon.
app.get("/api/events", async (request, response) => {
  const result = await pool.query(`
    SELECT
      id,
      title,
      starts_at,
      location,
      description
    FROM events
    ORDER BY starts_at ASC, id ASC
  `);

  response.set("Cache-Control", "no-store");

  response.json({
    events: result.rows
  });
});

// Serve the public Events page script.
app.get("/events.js", (request, response) => {
  response.sendFile(path.join(__dirname, "events.js"));
});

// Preview the shared website through the local backend.
app.use(
  "/site",
  express.static(path.join(__dirname, "..", "NewlifeWeb"))
);

// Private database and server files have no public route.
// There is no public endpoint for reading prayer requests.
app.use((request, response) => {
  response.status(404).send("Page not found.");
});

// Return useful API errors without exposing private details.
app.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  if (request.path.startsWith("/api/")) {
    const status =
      error.status === 413 ? 413 :
      error.status === 400 ? 400 :
      500;

    return response.status(status).json({
      message:
        status === 413
          ? "The submitted form is too large."
          : status === 400
            ? "The submitted form could not be read."
            : "The request could not be saved. Please try again."
    });
  }

  response
    .status(error.status === 404 ? 404 : 500)
    .send("The page could not be loaded.");
});

// Use the hosting provider's port in production.
app.listen(PORT, HOST, error => {
  if (error) {
    console.error("Server could not start:", error.code);
    process.exitCode = 1;
    return;
  }

  console.log(`Server running on port ${PORT}`);
});