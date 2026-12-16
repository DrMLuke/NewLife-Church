
"use strict";

const form = document.getElementById("admin-login-form");
const username = document.getElementById("admin-username");
const password = document.getElementById("admin-password");
const button = document.getElementById("login-button");
const status = document.getElementById("login-status");

let csrfToken = "";
let submitting = false;

// Read a server response and check for errors.
async function readResponse(response) {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "The action failed.");
  }

  return result;
}

// Get the session token before allowing sign-in.
async function prepareLogin() {
  try {
    const response = await fetch("/admin/session", {
      cache: "no-store"
    });

    const result = await readResponse(response);

    csrfToken = result.csrfToken;

   // Already signed in: go straight to the dashboard.
if (result.signedIn) {
  window.location.replace("admin-dashboard.html");
  return;
}

    button.disabled = false;
  } catch {
    status.textContent =
      "Could not prepare sign-in. Check the server is running, then refresh.";
  }
}

// Send credentials to the server, never store them in the browser.
form.addEventListener("submit", async event => {
  event.preventDefault();

  if (submitting || !csrfToken || !form.reportValidity()) {
    return;
  }

  submitting = true;
  button.disabled = true;
  button.textContent = "Signing in…";
  status.textContent = "";

  try {
    const response = await fetch("/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken
      },
      body: JSON.stringify({
        username: username.value.trim(),
        password: password.value
      })
    });

    const result = await readResponse(response);

    csrfToken = result.csrfToken;
    form.reset();

   // Open the dashboard after successful sign-in.
window.location.replace("admin-dashboard.html");
  } catch (error) {
    password.value = "";

    status.textContent = error instanceof TypeError
      ? "Could not connect. Check the server is running and try again."
      : error.message;
  } finally {
    submitting = false;
    button.disabled = false;
    button.textContent = "Sign in";
    status.focus();
  }
});

prepareLogin();

const passwordField = document.getElementById("admin-password");
const passwordToggle = document.getElementById("toggle-password");

passwordToggle.addEventListener("click", () => {
  const showPassword = passwordField.type === "password";

  passwordField.type = showPassword ? "text" : "password";
  passwordToggle.textContent = showPassword
    ? "🙈 Hide password"
    : "👁 Show password";

  passwordToggle.setAttribute(
    "aria-label",
    showPassword ? "Hide password" : "Show password"
  );
  passwordToggle.setAttribute("aria-pressed", String(showPassword));
});