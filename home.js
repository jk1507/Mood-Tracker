/*************************************************
 * USER IDENTIFICATION
 *************************************************/
let userId = localStorage.getItem("user_id");

if (!userId) {
  userId = "user_" + Date.now();
  localStorage.setItem("user_id", userId);
}

console.log("Current User:", userId);

/*************************************************
 * SIDEBAR SUBMENU TOGGLE
 *************************************************/
document.querySelectorAll(".has-submenu").forEach(menu => {
  menu.addEventListener("click", e => {
    e.stopPropagation();
    menu.classList.toggle("open");
  });
});

/*************************************************
 * ROUTES (NAVIGATION)
 *************************************************/
const ROUTES = {
  home: "home.html",

  // core
  "add-mood": "addmood.html",
  "add-sleep": "addsleep.html",
  "add-weight": "addweight.html",
  "add-run": "addrun.html",
  meditate: "meditate.html",

  // exercises
  pushups: "exercise.html?type=pushups",
  situps: "exercise.html?type=situps",
  legraises: "exercise.html?type=legraises",

  // insights
  analytics: "stats.html",
  stats: "stats.html",

  // 🤖 future AI page
  "ai-analytics": "ai-analytics.html"
};

function navigate(action) {
  if (ROUTES[action]) {
    window.location.href = ROUTES[action];
  } else {
    console.warn("No route for:", action);
  }
}

/*************************************************
 * ATTACH CLICK EVENTS
 *************************************************/
document.querySelectorAll("[data-action]").forEach(btn => {
  btn.addEventListener("click", () => {
    navigate(btn.dataset.action);
  });
});

/*************************************************
 * LOAD TIMELINE FROM LOCAL STORAGE
 *************************************************/
const timelineEl = document.getElementById("timeline");
const timeline = JSON.parse(localStorage.getItem("timeline")) || [];

let currentDate = "";
let moodScores = [];
let sleepMinutes = [];

/*************************************************
 * RENDER TIMELINE
 *************************************************/
timeline.forEach(entry => {
  if (!entry || !entry.type || !entry.date) return;

  // Date header
  if (entry.date !== currentDate) {
    currentDate = entry.date;
    timelineEl.appendChild(createDateHeading(entry.date));
  }

  switch (entry.type) {
    case "mood":
      moodScores.push(entry.score);
      timelineEl.appendChild(
        createCard(
          `❤️ ${entry.score}`,
          entry.time,
          entry.note || "<i>No notes</i>"
        )
      );
      break;

    case "sleep":
      sleepMinutes.push(entry.totalMinutes);
      timelineEl.appendChild(
        createCard(
          "😴",
          entry.time,
          `Slept <b>${entry.hours}h ${entry.minutes}m</b>`
        )
      );
      break;

    case "weight":
      timelineEl.appendChild(
        createCard(
          "⚖️",
          entry.time,
          `Weight: <b>${entry.weight} kg</b>`
        )
      );
      break;

    case "run":
      timelineEl.appendChild(
        createCard(
          "🏃",
          entry.time,
          `
          ${entry.meters ? `<b>${entry.meters} m</b><br>` : ""}
          ${entry.minutes || entry.seconds
            ? `Time: ${entry.minutes || 0}m ${entry.seconds || 0}s`
            : ""}
          `
        )
      );
      break;

    case "exercise":
      const icons = {
        pushups: "💪",
        situps: "🏋",
        legraises: "🦵"
      };
      timelineEl.appendChild(
        createCard(
          icons[entry.exercise] || "🏋",
          entry.time,
          `<b>${entry.reps}</b> ${entry.exercise}`
        )
      );
      break;

    case "meditation":
      timelineEl.appendChild(
        createCard(
          "🧘",
          entry.time,
          `Meditated for <b>${Math.floor(entry.value / 60)} min</b>`
        )
      );
      break;
  }
});

/*************************************************
 * UPDATE SUMMARY
 *************************************************/
updateMoodSummary(moodScores);
updateSleepSummary(sleepMinutes);

/*************************************************
 * HELPERS
 *************************************************/
function createDateHeading(dateStr) {
  const h3 = document.createElement("h3");
  h3.className = "date-heading";
  h3.textContent = new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  return h3;
}

function createCard(icon, time, content) {
  const card = document.createElement("div");
  card.className = "timeline-card";
  card.innerHTML = `
    <div class="timeline-left">
      <div class="timeline-score">${icon}</div>
      <div class="timeline-time">${time}</div>
    </div>
    <div class="timeline-note">${content}</div>
  `;
  return card;
}

function updateMoodSummary(scores) {
  if (!scores.length) return;

  document.getElementById("avgMood").textContent =
    (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
  document.getElementById("bestMood").textContent = Math.max(...scores);
  document.getElementById("worstMood").textContent = Math.min(...scores);
}

function updateSleepSummary(minutesArr) {
  if (!minutesArr.length) return;

  const avgMin =
    minutesArr.reduce((a, b) => a + b, 0) / minutesArr.length;
  const h = Math.floor(avgMin / 60);
  const m = Math.round(avgMin % 60);

  document.getElementById("avgSleep").textContent =
    `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
