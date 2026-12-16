
"use strict";

const path = require("node:path");
const { Client } = require("pg");

// Load the private connection settings.
require("dotenv").config({
  path: path.join(__dirname, ".env"),
  quiet: true
});

async function testConnection() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing. Check backend/.env.");
    process.exitCode = 1;
    return;
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 15000,
    query_timeout: 15000
  });

  try {
    await client.connect();

    // Read-only test: creates or changes no records.
    await client.query("SELECT 1");

    console.log("Neon connection successful!");
  } catch (error) {
    // Report an error code without printing credentials.
    console.error(
      "Neon connection failed. Error code:",
      error.code || error.name
    );

    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

testConnection();