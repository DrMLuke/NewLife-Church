"use strict";

const readline = require("node:readline/promises");
const { randomBytes, scryptSync } = require("node:crypto");
const database = require("./database");

// Use normal terminal input so prompts and typing are visible.
const questions = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Show the password while entering it during local setup.
async function askPassword(message) {
  return await questions.question(message);
}

async function createAdministrator() {
  // Create the administrator table without changing prayer requests.
  database.exec(`
    CREATE TABLE IF NOT EXISTS administrators (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const existing = database.prepare(`
    SELECT COUNT(*) AS total
    FROM administrators
  `).get();

  // Prevent accidentally overwriting an existing account.
  if (existing.total > 0) {
    console.log("An administrator already exists. Nothing was changed.");
    return;
  }

  const username = (
    await questions.question("Choose an administrator username: ")
  ).trim().toLowerCase();

  if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
    throw new Error(
      "Use 3–50 characters: letters, numbers, dots, underscores or hyphens."
    );
  }

  const password = await askPassword(
    "Choose a password (at least 12 characters): "
  );

  if (password.length < 12 || password.length > 128) {
    throw new Error("Your password must contain 12–128 characters.");
  }

  const confirmation = await askPassword("Enter the password again: ");

  if (password !== confirmation) {
    throw new Error("The passwords did not match. Run this script again.");
  }

  // Generate a unique salt and hash the password.
  const salt = randomBytes(16).toString("hex");

  const passwordHash = scryptSync(
    password,
    salt,
    64
  ).toString("hex");

  // Store the username, salt and hash—not the password.
  database.prepare(`
    INSERT INTO administrators (
      username,
      password_salt,
      password_hash
    )
    VALUES (?, ?, ?)
  `).run(username, salt, passwordHash);

  console.log("Administrator account created successfully.");
}

// Close connections whether setup succeeds or fails.
createAdministrator()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    questions.close();
    database.close();
  });