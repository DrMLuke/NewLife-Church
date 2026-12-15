
"use strict";

// Find the editor and its fields.
const manager = document.getElementById("events-manager");
const form = document.getElementById("event-form");
const eventId = document.getElementById("event-id");
const titleInput = document.getElementById("event-title");
const startInput = document.getElementById("event-start");
const locationInput = document.getElementById("event-location");
const descriptionInput = document.getElementById("event-description");
const heading = document.getElementById("editor-heading");
const saveButton = document.getElementById("save-event");
const cancelButton = document.getElementById("cancel-edit");
const eventsList = document.getElementById("admin-events-list");
const statusMessage = document.getElementById("event-status");

let csrfToken = "";
let busy = false;

// Display dates in South African time.
const dateFormatter = new Intl.DateTimeFormat("en-ZA", {
  timeZone: "Africa/Johannesburg",
  dateStyle: "medium",
  timeStyle: "short"
});

// Contact the protected administrator API.
async function callAdmin(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    cache: "no-store"
  });

  if (response.status === 401) {
    manager.hidden = true;
    eventsList.replaceChildren();
    window.location.replace("admin-login.html");

    throw new Error("Please sign in again.");
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "The action failed.");
  }

  return result;
}

// Prevent overlapping save, edit, and delete actions.
function setBusy(value) {
  busy = value;

  for (const control of form.elements) {
    control.disabled = value;
  }

  for (const button of eventsList.querySelectorAll("button")) {
    button.disabled = value;
  }

  form.setAttribute("aria-busy", String(value));
}

// Return the form to creating a new event.
function resetEditor() {
  form.reset();
  eventId.value = "";
  heading.textContent = "Add an event";
  saveButton.textContent = "Save event";
  cancelButton.hidden = true;
}

// Convert a UTC database time into a SAST form value.
function toSouthAfricanInput(utcValue) {
  const date = new Date(utcValue);

  return new Date(
    date.getTime() + 2 * 60 * 60 * 1000
  ).toISOString().slice(0, 16);
}

// Put a saved event into the editor.
function editEvent(event) {
  if (busy) {
    return;
  }

  eventId.value = event.id;
  titleInput.value = event.title;
  startInput.value = toSouthAfricanInput(event.starts_at);
  locationInput.value = event.location;
  descriptionInput.value = event.description;

  heading.textContent = "Edit event";
  saveButton.textContent = "Save changes";
  cancelButton.hidden = false;
  statusMessage.textContent = "";

  titleInput.focus();
}

// Safely display event information as text.
function createEventCard(event) {
  const card = document.createElement("article");
  card.className = "request-card";

  const title = document.createElement("h3");
  title.textContent = event.title;

  const time = document.createElement("p");
  time.textContent =
    `${dateFormatter.format(new Date(event.starts_at))} SAST`;

  const location = document.createElement("p");
  location.textContent = event.location;

  const description = document.createElement("p");
  description.className = "event-card-description";
  description.textContent = event.description;

  const actions = document.createElement("div");
  actions.className = "event-form-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () => editEvent(event));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "Delete";

  deleteButton.addEventListener("click", async () => {
    if (busy) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${event.title}"? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setBusy(true);

    try {
      await callAdmin(`/admin/events/${event.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify({})
      });

      if (eventId.value === String(event.id)) {
        resetEditor();
      }

      await refreshAfterChange("Event deleted successfully.");
    } catch (error) {
      statusMessage.textContent = error.message;
    } finally {
      setBusy(false);
    }
  });

  actions.append(editButton, deleteButton);
  card.append(title, time, location, description, actions);

  return card;
}

// Load events saved in the database.
async function loadEvents() {
  const result = await callAdmin("/admin/events");

  eventsList.replaceChildren();

  if (!result.events.length) {
    const emptyMessage = document.createElement("p");
    emptyMessage.textContent = "No events have been created yet.";
    eventsList.append(emptyMessage);
    return;
  }

  for (const event of result.events) {
    eventsList.append(createEventCard(event));
  }
}

// Keep successful saves distinct from a failed list refresh.
async function refreshAfterChange(message) {
  try {
    await loadEvents();
    statusMessage.textContent = message;
  } catch {
    statusMessage.textContent =
      `${message} Reload this page to refresh the list.`;
  }
}

// Save a new event or update the selected event.
form.addEventListener("submit", async event => {
  event.preventDefault();

  if (busy) {
    return;
  }

  titleInput.value = titleInput.value.trim();
  locationInput.value = locationInput.value.trim();
  descriptionInput.value = descriptionInput.value.trim();

  if (!form.reportValidity()) {
    return;
  }

  // Interpret the entered time as SAST, regardless of the
  // computer's own timezone, then send UTC to the server.
  const startDate = new Date(`${startInput.value}+02:00`);

  if (Number.isNaN(startDate.getTime())) {
    statusMessage.textContent = "Please check the event date and time.";
    return;
  }

  const id = eventId.value;

  const submission = {
    title: titleInput.value,
    startsAt: startDate.toISOString(),
    location: locationInput.value,
    description: descriptionInput.value
  };

  setBusy(true);
  statusMessage.textContent = "Saving event…";

  try {
    const result = await callAdmin(
      id ? `/admin/events/${id}` : "/admin/events",
      {
        method: id ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify(submission)
      }
    );

    resetEditor();

    await refreshAfterChange(result.message);
  } catch (error) {
    // Keep entered information when saving fails.
    statusMessage.textContent = error.message;
  } finally {
    setBusy(false);
  }
});

cancelButton.addEventListener("click", () => {
  if (!busy) {
    resetEditor();
    statusMessage.textContent = "Editing cancelled.";
  }
});

// Check sign-in before showing event management.
async function startManager() {
  try {
    const session = await callAdmin("/admin/session");

    if (!session.signedIn) {
      window.location.replace("admin-login.html");
      return;
    }

    csrfToken = session.csrfToken;

    await loadEvents();

    manager.hidden = false;
    saveButton.disabled = false;
    statusMessage.textContent = "";
  } catch (error) {
    statusMessage.textContent =
      error instanceof TypeError
        ? "Could not connect. Check that the server is running."
        : error.message;
  }
}

startManager();