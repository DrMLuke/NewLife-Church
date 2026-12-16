"use strict";

const express = require("express");
const pool = require("./neon-db");

const router = express.Router();

// Check event fields before saving.
function readEvent(body) {
  const text = value =>
    typeof value === "string" ? value.trim() : "";

  const title = text(body?.title);
  const startsAt = text(body?.startsAt);
  const location = text(body?.location);
  const description = text(body?.description);

  if (!title || title.length > 150) {
    return { error: "Enter a title of 1–150 characters." };
  }

  if (!location || location.length > 250) {
    return { error: "Enter a location of 1–250 characters." };
  }

  if (!description || description.length > 3000) {
    return { error: "Enter a description of 1–3,000 characters." };
  }

  const date = new Date(startsAt);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString() !== startsAt
  ) {
    return { error: "Enter a valid event date and time." };
  }

  return { title, startsAt, location, description };
}

function readId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// These routes remain behind the protection in admin-routes.js.

// Read saved events.
router.get("/", async (request, response) => {
  const result = await pool.query(`
    SELECT id, title, starts_at, location, description
    FROM events
    ORDER BY starts_at DESC, id DESC
    LIMIT 200
  `);

  response.json({ events: result.rows });
});

// Create an event.
router.post("/", async (request, response) => {
  const event = readEvent(request.body);

  if (event.error) {
    return response.status(400).json({
      message: event.error
    });
  }

  await pool.query(
    `INSERT INTO events (
      title, starts_at, location, description
    )
    VALUES ($1, $2, $3, $4)`,
    [
      event.title,
      event.startsAt,
      event.location,
      event.description
    ]
  );

  response.status(201).json({
    message: "Event created successfully."
  });
});

// Edit an event.
router.patch("/:id", async (request, response) => {
  const id = readId(request.params.id);

  if (!id) {
    return response.status(400).json({
      message: "Invalid event ID."
    });
  }

  const event = readEvent(request.body);

  if (event.error) {
    return response.status(400).json({
      message: event.error
    });
  }

  const result = await pool.query(
    `UPDATE events
     SET title = $1,
         starts_at = $2,
         location = $3,
         description = $4
     WHERE id = $5`,
    [
      event.title,
      event.startsAt,
      event.location,
      event.description,
      id
    ]
  );

  if (!result.rowCount) {
    return response.status(404).json({
      message: "Event not found."
    });
  }

  response.json({
    message: "Event updated successfully."
  });
});

// Delete an event.
router.delete("/:id", async (request, response) => {
  const id = readId(request.params.id);

  if (!id) {
    return response.status(400).json({
      message: "Invalid event ID."
    });
  }

  const result = await pool.query(
    "DELETE FROM events WHERE id = $1",
    [id]
  );

  if (!result.rowCount) {
    return response.status(404).json({
      message: "Event not found."
    });
  }

  response.json({
    message: "Event deleted successfully."
  });
});

module.exports = router;