// Cards fade up as you scroll to them
document.documentElement.classList.add("js");
const cards = document.querySelectorAll(".card");
const watcher = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add("visible"), entry.target.dataset.delay || 0);
      watcher.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 }) : null;
cards.forEach((card, i) => {
  card.dataset.delay = i * 150;
  watcher ? watcher.observe(card) : card.classList.add("visible");
});

// Copy the account number
const copy = document.getElementById("copy");
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById("acc").textContent);
    copy.textContent = "Copied";
  } catch {
    copy.textContent = "Copy failed";
  }
  setTimeout(() => (copy.textContent = "Copy"), 1800);
});
