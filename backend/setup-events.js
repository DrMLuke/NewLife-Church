
"use strict";

// Open the existing church database.
const database = require("./database");

try {
  // Create event storage without removing existing data.
  database.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL
        CHECK (length(trim(title)) BETWEEN 1 AND 150),
      starts_at TEXT NOT NULL,
      location TEXT NOT NULL
        CHECK (length(trim(location)) BETWEEN 1 AND 250),
      description TEXT NOT NULL
        CHECK (length(trim(description)) BETWEEN 1 AND 3000),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log("Events table created successfully.");
} finally {
  database.close();
}