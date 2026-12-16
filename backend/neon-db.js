
"use strict";

const path = require("node:path");
const { Pool } = require("pg");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
  quiet: true
});

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing.");
}

// Share a small set of database connections.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 15000,
  idleTimeoutMillis: 30000
});

pool.on("error", () => {
  console.error("A database connection was interrupted.");
});

module.exports = pool;