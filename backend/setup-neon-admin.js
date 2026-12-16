"use strict";

const readline = require("node:readline/promises");
const { randomBytes, scryptSync } = require("node:crypto");
const pool = require("./neon-db");

// Visible typing for this local setup, as requested.
const questions = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function createAdministrator() {
  const existing = await pool.query(`
    SELECT COUNT(*) AS total
    FROM administrators
  `);

  if (Number(existing.rows[0].total) > 0) {
    console.log("A Neon administrator already exists. Nothing changed.");
    return;
  }

  const username = (
    await questions.question("Choose an administrator username: ")
  ).trim().toLowerCase();

  if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
    throw new Error(
      "Use 3–50 letters, numbers, dots, underscores or hyphens."
    );
  }

  const password = await questions.question(
    "Choose a password (12–128 characters; visible while typing): "
  );

  if (password.length < 12 || password.length > 128) {
    throw new Error("Your password must contain 12–128 characters.");
  }

  const confirmation = await questions.question(
    "Enter the password again: "
  );

  if (password !== confirmation) {
    throw new Error("Passwords did not match. Run this script again.");
  }

  // Store a salted hash, never the readable password.
  const salt = randomBytes(16).toString("hex");

  const hash = scryptSync(password, salt, 64).toString("hex");

  await pool.query(
    `INSERT INTO administrators (
       username,
       password_salt,
       password_hash
     )
     VALUES ($1, $2, $3)`,
    [username, salt, hash]
  );

  console.log("Neon administrator account created successfully.");
}

createAdministrator()
  .catch(error => {
    // Only display our validation messages or a safe error code.
    if (!error.code && error.constructor === Error) {
      console.error(error.message);
    } else {
      console.error(
        "Account setup failed. Error code:",
        error.code || error.name
      );
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    questions.close();
    await pool.end().catch(() => {});
  });