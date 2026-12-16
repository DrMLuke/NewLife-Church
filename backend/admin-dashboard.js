
"use strict";

const dashboard = document.getElementById("admin-dashboard");
const list = document.getElementById("requests-list");
const statusMessage = document.getElementById("dashboard-status");
const refreshButton = document.getElementById("refresh-requests");
const signOutButton = document.getElementById("sign-out");

let csrfToken = "";

// Send API requests using the signed-in session.
async function callAdmin(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    cache: "no-store"
  });

  // Clear private content if the session has expired.
  if (response.status === 401) {
    list.replaceChildren();
    dashboard.hidden = true;
    window.location.replace("admin-login.html");

    throw new Error("Please sign in again.");
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "The action failed.");
  }

  return result;
}

// Display submitted values as text, never as HTML.
function addDetail(details, label, value) {
  const group = document.createElement("div");
  const heading = document.createElement("dt");
  const description = document.createElement("dd");

  heading.textContent = label;
  description.textContent = value || "Not provided";

  group.append(heading, description);
  details.append(group);
}

// Build one prayer request card.
function createRequestCard(prayer) {
  const card = document.createElement("article");
  card.className = "request-card";

  if (prayer.handled) {
    card.classList.add("is-handled");
  }

  const heading = document.createElement("h2");
  heading.textContent = prayer.full_name;

  const state = document.createElement("p");
  state.className = "request-state";
  state.textContent = prayer.handled
    ? "Handled"
    : "Awaiting attention";

  const details = document.createElement("dl");
  details.className = "request-details";

  addDetail(details, "Email", prayer.email);
  addDetail(details, "Phone", prayer.phone);
  addDetail(details, "Preferred contact", prayer.contact_method);
  addDetail(details, "Prayer request", prayer.request);
  addDetail(details, "Submitted", `${prayer.created_at} UTC`);

  let categories = [];

  try {
    const parsed = JSON.parse(prayer.categories);

    if (Array.isArray(parsed)) {
      categories = parsed;
    }
  } catch {
    // Older records may not contain valid category data.
  }

  addDetail(
    details,
    "Categories",
    categories.length ? categories.join(", ") : "None selected"
  );

  const updateButton = document.createElement("button");
  updateButton.type = "button";

  updateButton.textContent = prayer.handled
    ? "Mark as awaiting attention"
    : "Mark as handled";

  updateButton.addEventListener("click", async () => {
    updateButton.disabled = true;

    try {
      await callAdmin(`/admin/requests/${prayer.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify({
          handled: !Boolean(prayer.handled)
        })
      });

      await loadRequests();
    } catch (error) {
      statusMessage.textContent = error.message;
    } finally {
      updateButton.disabled = false;
    }
  });

  card.append(heading, state, details, updateButton);

  return card;
}

// Fetch private requests from the protected server endpoint.
async function loadRequests() {
  refreshButton.disabled = true;
  statusMessage.textContent = "Loading requests…";

  try {
    const result = await callAdmin("/admin/requests");

    list.replaceChildren();

    if (!result.requests.length) {
      statusMessage.textContent = "No prayer requests have been saved yet.";
      return;
    }

    for (const prayer of result.requests) {
      list.append(createRequestCard(prayer));
    }

    statusMessage.textContent =
      `${result.requests.length} request(s) loaded.`;
  } finally {
    refreshButton.disabled = false;
  }
}

// Verify the login before displaying the dashboard.
async function startDashboard() {
  try {
    const session = await callAdmin("/admin/session");

    if (!session.signedIn) {
      window.location.replace("admin-login.html");
      return;
    }

    csrfToken = session.csrfToken;
    dashboard.hidden = false;

    await loadRequests();
  } catch (error) {
    statusMessage.textContent =
      error instanceof TypeError
        ? "Could not connect. Check that the server is running."
        : error.message;
  }
}

refreshButton.addEventListener("click", async () => {
  try {
    await loadRequests();
  } catch (error) {
    statusMessage.textContent = error.message;
  }
});

// End the session on the server before leaving.
signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;

  try {
    await callAdmin("/admin/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken
      },
      body: JSON.stringify({})
    });

    list.replaceChildren();
    dashboard.hidden = true;

    window.location.replace("admin-login.html");
  } catch (error) {
    statusMessage.textContent = error.message;
    signOutButton.disabled = false;
  }
});

startDashboard();