
"use strict";

// SQLite support included with your installed Node.js version.
const { DatabaseSync } = require("node:sqlite");

const fs = require("node:fs");
const path = require("node:path");

// Keep database files in a separate folder.
// Your server does not make this folder publicly available.
const dataFolder = path.join(__dirname, "data");

fs.mkdirSync(dataFolder, {
  recursive: true
});

// Open the database, or create it if it does not exist.
const database = new DatabaseSync(
  path.join(dataFolder, "church.sqlite")
);

// Create the prayer requests table.
// Existing requests are kept when this script runs again.
database.exec(`
  CREATE TABLE IF NOT EXISTS prayer_requests (
    id INTEGER PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    contact_method TEXT NOT NULL DEFAULT 'email',
    request TEXT NOT NULL,
    categories TEXT NOT NULL DEFAULT '[]',
    handled INTEGER NOT NULL DEFAULT 0
      CHECK (handled IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Allow server.js to use this database later.
module.exports = database;

// Show confirmation when you run this file directly.
if (require.main === module) {
  console.log("Database created successfully.");

  database.close();
}