const sendTo =
  "https://new-life-church-admin.onrender.com/api/prayer-requests";

const form = document.getElementById("prayerForm");
const message = document.getElementById("message");
const otherBox = document.getElementById("otherBox");

form.querySelector('input[value="other"]').addEventListener("change", e => {
  otherBox.hidden = !e.target.checked;
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  message.className = "";
  message.textContent = "";

  if (!form.reportValidity()) {
    message.className = "bad";
    message.textContent = "Please check the required fields.";
    return;
  }

  const data = new FormData(form);
  const text = name => String(data.get(name) || "").trim();
  const categories = data.getAll("type");
  const contactMethods = {
    Phone: "phone",
    Email: "email",
    WhatsApp: "whatsapp",
    "No preference": "none"
  };

  // Keep additional details and sharing choices with the request.
  const details = [
    text("request"),
    "",
    `Address: ${text("address") || "Not provided"}`,
    `Suburb: ${text("suburb") || "Not provided"}`,
    `Postcode: ${text("postcode") || "Not provided"}`,
    `Best contact time: ${text("time")}`,
    `Confidential: ${data.has("confidential") ? "Yes" : "No"}`,
    `Permission to share with prayer team: ${
      data.has("share") ? "Yes" : "No"
    }`
  ];

  if (categories.includes("other") && text("other")) {
    details.push(`Other request type: ${text("other")}`);
  }

  const requestText = details.join("\n");

  if (requestText.length > 3000) {
    message.className = "bad";
    message.textContent =
      "Please shorten your request or additional details.";
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  message.textContent = "Sending your request. Please wait…";

  try {
    const reply = await fetch(sendTo, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        fullName: text("name"),
        email: text("email"),
        phone: text("phone"),
        contactMethod: contactMethods[text("contact")],
        request: requestText,
        categories
      })
    });

    const result = await reply.json();

    if (!reply.ok) {
      throw new Error(result.message || "Your request could not be sent.");
    }

    form.reset();
    otherBox.hidden = true;
    message.className = "ok";
    message.textContent = "Thank you. Your prayer request has been saved.";
  } catch (error) {
    message.className = "bad";
    message.textContent =
      error instanceof TypeError
        ? "Could not connect. Please try again shortly."
        : error.message;
  } finally {
    button.disabled = false;
  }
});

// Group cards fade up as you scroll to them
document.documentElement.classList.add("js");
const cards = document.querySelectorAll(".group");
const watcher = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add("visible"), (entry.target.dataset.delay || 0));
      watcher.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 }) : null;
cards.forEach((card, i) => {
  card.dataset.delay = i * 150;
  watcher ? watcher.observe(card) : card.classList.add("visible");
});
