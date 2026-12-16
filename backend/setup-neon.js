
"use strict";

const path = require("node:path");
const { Client } = require("pg");

// Load the private Neon connection settings.
require("dotenv").config({
  path: path.join(__dirname, ".env"),
  quiet: true
});

async function setupNeon() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing from backend/.env.");
    process.exitCode = 1;
    return;
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 15000,
    query_timeout: 30000
  });

  try {
    await client.connect();

    // Create all tables together.
    // Existing tables and records are preserved.
    await client.query(`
      BEGIN;

      CREATE TABLE IF NOT EXISTS administrators (
        id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
-- Existing accounts remain approved.
ALTER TABLE administrators
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved'
  CHECK (status IN ('pending', 'approved', 'rejected'));

-- Future registrations start pending.
ALTER TABLE administrators
  ALTER COLUMN status SET DEFAULT 'pending';

-- Only account managers will manage approvals.
ALTER TABLE administrators
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'staff'
  CHECK (role IN ('staff', 'manager'));
  
      CREATE TABLE IF NOT EXISTS prayer_requests (
        id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        contact_method TEXT NOT NULL DEFAULT 'email',
        request TEXT NOT NULL,
        categories TEXT NOT NULL DEFAULT '[]',
        handled INTEGER NOT NULL DEFAULT 0
          CHECK (handled IN (0, 1)),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS events (
        id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        title TEXT NOT NULL
          CHECK (length(trim(title)) BETWEEN 1 AND 150),
        starts_at TIMESTAMPTZ NOT NULL,
        location TEXT NOT NULL
          CHECK (length(trim(location)) BETWEEN 1 AND 250),
        description TEXT NOT NULL
          CHECK (length(trim(description)) BETWEEN 1 AND 3000),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      COMMIT;
    `);

    console.log("Neon tables created successfully.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error(
      "Neon setup failed. Error code:",
      error.code || error.name
    );

    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

setupNeon();