// Prayer request form
// To receive requests, create a free form at formspree.io (or similar) and paste its web address here.
const sendTo = "";

const form = document.getElementById("prayerForm");
const message = document.getElementById("message");
const otherBox = document.getElementById("otherBox");

// Show the "Please specify" box only when "Other" is ticked
form.querySelector('input[value="other"]').addEventListener("change", e => {
  otherBox.hidden = !e.target.checked;
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  message.className = "";
  message.textContent = "";

  if (!form.reportValidity()) {
    message.className = "bad";
    message.textContent = "Please fill in your full name and a valid phone number.";
    return;
  }
  if (!sendTo) {
    message.className = "bad";
    message.textContent = "The form is not connected yet, so nothing was sent.";
    return;
  }

  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const reply = await fetch(sendTo, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form)
    });
    if (!reply.ok) throw new Error();
    form.reset();
    otherBox.hidden = true;
    message.className = "ok";
    message.textContent = "Thank you. We are believing God with you.";
  } catch {
    message.className = "bad";
    message.textContent = "Something went wrong. Please try again.";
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
