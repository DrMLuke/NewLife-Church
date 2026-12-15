
"use strict";

const express = require("express");
const database = require("./database");

const router = express.Router();

// Validate event information before saving.
function readEvent(body) {
  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  const title = text(body?.title);
  const startsAt = text(body?.startsAt);
  const location = text(body?.location);
  const description = text(body?.description);

  if (!title || title.length > 150) {
    return {
      error: "Enter an event title of 1–150 characters."
    };
  }

  if (!location || location.length > 250) {
    return {
      error: "Enter a location of 1–250 characters."
    };
  }

  if (!description || description.length > 3000) {
    return {
      error: "Enter a description of 1–3,000 characters."
    };
  }

  // The browser will convert the event time to UTC.
  const date = new Date(startsAt);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString() !== startsAt
  ) {
    return {
      error: "Enter a valid event date and time."
    };
  }

  return {
    title,
    startsAt,
    location,
    description
  };
}

// Read and validate an event ID.
function readId(value) {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// List events for the signed-in administrator.
router.get("/", (request, response) => {
  const events = database.prepare(`
    SELECT id, title, starts_at, location, description
    FROM events
    ORDER BY starts_at DESC, id DESC
    LIMIT 200
  `).all();

  response.json({ events });
});

// Create an event.
router.post("/", (request, response) => {
  const event = readEvent(request.body);

  if (event.error) {
    return response.status(400).json({
      message: event.error
    });
  }

  database.prepare(`
    INSERT INTO events (
      title,
      starts_at,
      location,
      description
    )
    VALUES (?, ?, ?, ?)
  `).run(
    event.title,
    event.startsAt,
    event.location,
    event.description
  );

  response.status(201).json({
    message: "Event created successfully."
  });
});

// Update an existing event.
router.patch("/:id", (request, response) => {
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

  const result = database.prepare(`
    UPDATE events
    SET
      title = ?,
      starts_at = ?,
      location = ?,
      description = ?
    WHERE id = ?
  `).run(
    event.title,
    event.startsAt,
    event.location,
    event.description,
    id
  );

  if (!result.changes) {
    return response.status(404).json({
      message: "Event not found."
    });
  }

  response.json({
    message: "Event updated successfully."
  });
});

// Delete an event.
router.delete("/:id", (request, response) => {
  const id = readId(request.params.id);

  if (!id) {
    return response.status(400).json({
      message: "Invalid event ID."
    });
  }

  const result = database.prepare(`
    DELETE FROM events
    WHERE id = ?
  `).run(id);

  if (!result.changes) {
    return response.status(404).json({
      message: "Event not found."
    });
  }

  response.json({
    message: "Event deleted successfully."
  });
});

module.exports = router;
