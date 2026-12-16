
"use strict";

// Local testing: website and API use the same server.
// We will configure the hosted API address before publishing.
const EVENTS_API = "https://new-life-church-admin.onrender.com/api/events";

let events = [];
let loading = true;
let loadFailed = false;

const months = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December"
];

const shortMonths = months.map(name =>
  name.slice(0, 3).toUpperCase()
);

const daysBox = document.getElementById("days");
const title = document.getElementById("monthName");
const list = document.getElementById("upcomingList");
const heading = document.getElementById("upcomingTitle");

// Convert dates to South African time, regardless of
// the visitor's computer timezone.
function southAfricanDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid event date.");
  }

  return new Date(
    date.getTime() + 2 * 60 * 60 * 1000
  ).toISOString();
}

const todayKey = southAfricanDate(new Date()).slice(0, 10);
const [currentYear, currentMonth] = todayKey.split("-").map(Number);

let year = currentYear;
let month = currentMonth - 1;

function key(y, m, d) {
  return [
    y,
    String(m + 1).padStart(2, "0"),
    String(d).padStart(2, "0")
  ].join("-");
}

// Build the existing calendar grid.
function draw() {
  title.textContent = `${months[month]} ${year}`;
  daysBox.replaceChildren();

  const first = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < first; i++) {
    const blank = document.createElement("div");
    blank.className = "day blank";
    daysBox.append(blank);
  }

  for (let day = 1; day <= total; day++) {
    const dateKey = key(year, month, day);

    const matching = events.filter(event =>
      event.date === dateKey
    );

    const cell = document.createElement("button");
    cell.type = "button";

    cell.className =
      "day" +
      (dateKey === todayKey ? " today" : "") +
      (matching.length ? " has" : "");

    const number = document.createElement("span");
    number.className = "num";
    number.textContent = day;

    cell.append(number);

    // Use textContent so saved titles cannot execute HTML.
    for (const event of matching) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = event.title;
      cell.append(tag);
    }

    cell.setAttribute(
      "aria-label",
      `${day} ${months[month]} ${year}` +
      matching.map(event => `, ${event.title}`).join("")
    );

    if (matching.length) {
      cell.title = matching.map(event =>
        `${event.title}, ${event.time}\n${event.place}\n${event.about}`
      ).join("\n\n");
    }

    daysBox.append(cell);
  }
}

// Show loading, empty, or error feedback in the sidebar.
function showMessage(message) {
  const item = document.createElement("li");
  item.className = "empty";
  item.textContent = message;

  list.replaceChildren(item);
}

// Update the existing event sidebar.
function upcoming() {
  const prefix = key(year, month, 1).slice(0, 7);

  const isCurrentMonth =
    year === currentYear &&
    month === currentMonth - 1;

  heading.textContent = isCurrentMonth
    ? "Upcoming Events"
    : `${months[month]} Events`;

  if (loading) {
    showMessage("Loading events…");
    return;
  }

  if (loadFailed) {
    showMessage("Events could not be loaded. Please refresh.");
    return;
  }

  const shown = events
    .filter(event =>
      event.date.startsWith(prefix) &&
      (!isCurrentMonth || event.date >= todayKey)
    )
    .sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );

  if (!shown.length) {
    showMessage("No events this month yet.");
    return;
  }

  list.replaceChildren();

  for (const event of shown) {
    const [, eventMonth, day] = event.date.split("-").map(Number);

    const item = document.createElement("li");

    const badge = document.createElement("div");
    badge.className = "badge";
    badge.textContent = shortMonths[eventMonth - 1];

    const dayNumber = document.createElement("b");
    dayNumber.textContent = day;
    badge.append(dayNumber);

    const information = document.createElement("div");

    const eventTitle = document.createElement("h4");
    eventTitle.textContent = event.title;

    const details = document.createElement("p");
    details.append(
      document.createTextNode(event.time),
      document.createElement("br"),
      document.createTextNode(event.place)
    );

    information.append(eventTitle, details);
    item.append(badge, information);
    list.append(item);
  }
}

// Keep the existing month-navigation buttons.
document.getElementById("prev").addEventListener("click", () => {
  month--;

  if (month < 0) {
    month = 11;
    year--;
  }

  draw();
  upcoming();
});

document.getElementById("next").addEventListener("click", () => {
  month++;

  if (month > 11) {
    month = 0;
    year++;
  }

  draw();
  upcoming();
});

// Load administrator-managed events from Neon through the API.
async function loadEvents() {
  try {
    const response = await fetch(EVENTS_API, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Events unavailable.");
    }

    const result = await response.json();

    if (!Array.isArray(result.events)) {
      throw new Error("Invalid event response.");
    }

    events = result.events.map(event => {
      const localTime = southAfricanDate(event.starts_at);

      return {
        date: localTime.slice(0, 10),
        title: event.title,
        time: `${localTime.slice(11, 16)} SAST`,
        place: event.location,
        about: event.description
      };
    });
  } catch {
    loadFailed = true;
  } finally {
    loading = false;
    draw();
    upcoming();
  }
}

draw();
upcoming();
loadEvents();


// // Edit the events here. date is year-month-day (month 1-12).
// const events = [
//   { date: "2026-12-09", title: "Young Adults Gathering", time: "18:30 - 19:30", place: "House", about: "Join our young adults as we fellowship, pray and grow together." },
//   { date: "2026-12-17", title: "Prayer Night", time: "19:00 - 20:30", place: "New Life Church", about: "A time of prayer, worship and seeking God together." },
//   { date: "2026-12-19", title: "Community Outreach", time: "09:00 - 12:00", place: "City Centre", about: "Let's make a difference together in our community." }
// ];

// const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
// const shortMonths = months.map(m => m.slice(0, 3).toUpperCase());
// const daysBox = document.getElementById("days");
// const title = document.getElementById("monthName");
// const list = document.getElementById("upcomingList");
// const heading = document.getElementById("upcomingTitle");

// const now = new Date();
// const key = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
// const todayKey = key(now.getFullYear(), now.getMonth(), now.getDate());
// let year = now.getFullYear();
// let month = now.getMonth();

// function draw() {
//   title.textContent = `${months[month]} ${year}`;
//   daysBox.innerHTML = "";
//   const first = new Date(year, month, 1).getDay();
//   const total = new Date(year, month + 1, 0).getDate();

//   for (let i = 0; i < first; i++) {
//     const blank = document.createElement("div");
//     blank.className = "day blank";
//     daysBox.appendChild(blank);
//   }
//   for (let d = 1; d <= total; d++) {
//     const k = key(year, month, d);
//     const todays = events.filter(e => e.date === k);
//     const cell = document.createElement("button");
//     cell.type = "button";
//     cell.className = "day" + (k === todayKey ? " today" : "") + (todays.length ? " has" : "");
//     cell.innerHTML = `<span class="num">${d}</span>` + todays.map(e => `<span class="tag">${e.title}</span>`).join("");
//     cell.setAttribute("aria-label", `${d} ${months[month]} ${year}` + todays.map(e => `, ${e.title}`).join(""));
//     if (todays.length) cell.title = todays.map(e => `${e.title}, ${e.time}`).join("\n");
//     daysBox.appendChild(cell);
//   }
// }

// function upcoming() {
//   const prefix = key(year, month, 1).slice(0, 7);
//   const isNow = year === now.getFullYear() && month === now.getMonth();
//   heading.textContent = isNow ? "Upcoming Events" : `${months[month]} Events`;

//   const shown = events
//     .filter(e => e.date.startsWith(prefix) && (!isNow || e.date >= todayKey))
//     .sort((a, b) => a.date.localeCompare(b.date));
//   if (!shown.length) { list.innerHTML = '<li class="empty">No events this month yet.</li>'; return; }
//   list.innerHTML = shown.map(e => {
//     const [y, m, d] = e.date.split("-").map(Number);
//     return `<li><div class="badge">${shortMonths[m - 1]}<b>${d}</b></div><div><h4>${e.title}</h4><p>${e.time}<br>${e.place}</p></div></li>`;
//   }).join("");
// }

// document.getElementById("prev").addEventListener("click", () => { month--; if (month < 0) { month = 11; year--; } draw(); upcoming(); });
// document.getElementById("next").addEventListener("click", () => { month++; if (month > 11) { month = 0; year++; } draw(); upcoming(); });

// draw();
// upcoming();
