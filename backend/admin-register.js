
"use strict";

const registrationForm = document.getElementById("register-form");
const registrationStatus = document.getElementById("register-status");
const registrationButton = document.getElementById("register-button");
const registrationPassword = document.getElementById("register-password");
const registrationConfirmation =
  document.getElementById("register-confirmation");
const showPasswords = document.getElementById("show-passwords");

let registrationToken = "";

showPasswords.addEventListener("click", () => {
  const visible = registrationPassword.type === "password";

  registrationPassword.type = visible ? "text" : "password";
  registrationConfirmation.type = visible ? "text" : "password";
  showPasswords.textContent = visible
    ? "Hide passwords"
    : "👁 Show passwords";
  showPasswords.setAttribute("aria-pressed", String(visible));
});

async function prepareRegistration() {
  try {
    const response = await fetch("/admin/session", {
      cache: "no-store",
      credentials: "same-origin"
    });

    if (!response.ok) throw new Error();

    const session = await response.json();
    if (!session.csrfToken) throw new Error();

    registrationToken = session.csrfToken;
    registrationButton.disabled = false;
  } catch {
    registrationStatus.textContent =
      "Could not prepare registration. Please refresh this page.";
  }
}

registrationForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!registrationForm.reportValidity()) return;

  if (registrationPassword.value !== registrationConfirmation.value) {
    registrationStatus.textContent = "The passwords do not match.";
    return;
  }

  registrationButton.disabled = true;
  registrationStatus.textContent = "Submitting your registration…";

  try {
    const response = await fetch("/admin/register", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": registrationToken
      },
      body: JSON.stringify({
        username: document.getElementById("register-username").value,
        password: registrationPassword.value,
        confirmation: registrationConfirmation.value
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Registration failed.");
    }

    registrationForm.reset();
    registrationPassword.type = "password";
    registrationConfirmation.type = "password";
    showPasswords.textContent = "👁 Show passwords";
    showPasswords.setAttribute("aria-pressed", "false");
    registrationStatus.textContent = result.message;
  } catch (error) {
    registrationStatus.textContent =
      error instanceof TypeError
        ? "Could not connect. Please try again."
        : error.message;
  } finally {
    registrationButton.disabled = false;
  }
});

prepareRegistration();