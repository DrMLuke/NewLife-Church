// Edit the events here. date is year-month-day (month 1-12).
const events = [
  { date: "2026-12-09", title: "Young Adults Gathering", time: "18:30 - 19:30", place: "House", about: "Join our young adults as we fellowship, pray and grow together." },
  { date: "2026-12-17", title: "Prayer Night", time: "19:00 - 20:30", place: "New Life Church", about: "A time of prayer, worship and seeking God together." },
  { date: "2026-12-19", title: "Community Outreach", time: "09:00 - 12:00", place: "City Centre", about: "Let's make a difference together in our community." }
];

const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const shortMonths = months.map(m => m.slice(0, 3).toUpperCase());
const daysBox = document.getElementById("days");
const title = document.getElementById("monthName");
const list = document.getElementById("upcomingList");
const heading = document.getElementById("upcomingTitle");

const now = new Date();
const key = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const todayKey = key(now.getFullYear(), now.getMonth(), now.getDate());
let year = now.getFullYear();
let month = now.getMonth();

function draw() {
  title.textContent = `${months[month]} ${year}`;
  daysBox.innerHTML = "";
  const first = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < first; i++) {
    const blank = document.createElement("div");
    blank.className = "day blank";
    daysBox.appendChild(blank);
  }
  for (let d = 1; d <= total; d++) {
    const k = key(year, month, d);
    const todays = events.filter(e => e.date === k);
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day" + (k === todayKey ? " today" : "") + (todays.length ? " has" : "");
    cell.innerHTML = `<span class="num">${d}</span>` + todays.map(e => `<span class="tag">${e.title}</span>`).join("");
    cell.setAttribute("aria-label", `${d} ${months[month]} ${year}` + todays.map(e => `, ${e.title}`).join(""));
    if (todays.length) cell.title = todays.map(e => `${e.title}, ${e.time}`).join("\n");
    daysBox.appendChild(cell);
  }
}

function upcoming() {
  const prefix = key(year, month, 1).slice(0, 7);
  const isNow = year === now.getFullYear() && month === now.getMonth();
  heading.textContent = isNow ? "Upcoming Events" : `${months[month]} Events`;

  const shown = events
    .filter(e => e.date.startsWith(prefix) && (!isNow || e.date >= todayKey))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!shown.length) { list.innerHTML = '<li class="empty">No events this month yet.</li>'; return; }
  list.innerHTML = shown.map(e => {
    const [y, m, d] = e.date.split("-").map(Number);
    return `<li><div class="badge">${shortMonths[m - 1]}<b>${d}</b></div><div><h4>${e.title}</h4><p>${e.time}<br>${e.place}</p></div></li>`;
  }).join("");
}

document.getElementById("prev").addEventListener("click", () => { month--; if (month < 0) { month = 11; year--; } draw(); upcoming(); });
document.getElementById("next").addEventListener("click", () => { month++; if (month > 11) { month = 0; year++; } draw(); upcoming(); });

draw();
upcoming();
