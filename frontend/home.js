/*************************************************
* AUTH & USER IDENTIFICATION
*************************************************/
const token = localStorage.getItem("mm_token");
const userId = localStorage.getItem("mm_user_id");
const userEmail = localStorage.getItem("mm_user_email");

if (!token || !userId) {
  window.location.href = "index.html";
}

// USER-SPECIFIC LOCAL STORAGE KEY
const TIMELINE_KEY = `timeline_${userId}`;

/*************************************************
* SHOW SIGNED-IN USER EMAIL
*************************************************/
document.addEventListener("DOMContentLoaded", function () {
  const emailEl = document.querySelector(".email");
  if (emailEl && userEmail) {
    emailEl.textContent = userEmail;
  }

  const signOutBtn = document.querySelector(".signout");
  if (signOutBtn) {
    signOutBtn.addEventListener("click", signOut);
  }
});

/*************************************************
* SIGN OUT
*************************************************/
function signOut() {
  localStorage.removeItem("mm_token");
  localStorage.removeItem("mm_user_id");
  localStorage.removeItem("mm_user_email");
  window.location.href = "index.html";
}

/*************************************************
* ROUTES
*************************************************/
const ROUTES = {
  home: "home.html",
  "add-mood": "addmood.html",
  "add-sleep": "addsleep.html",
  "add-weight": "addweight.html",
  "add-run": "addrun.html",
  meditate: "meditate.html",
  pushups: "exercise.html?type=pushups",
  situps: "exercise.html?type=situps",
  legraises: "exercise.html?type=legraises",
  analytics: "stats.html",
  stats: "stats.html",
  "ai-analytics": "ai-analytics.html"
};

function navigate(action) {
  if (ROUTES[action]) window.location.href = ROUTES[action];
}

/*************************************************
* QUICK ACCESS DROPDOWN
*************************************************/
function initializeQuickAccess() {
  const mentalBtn = document.querySelector('[data-action="mental-fitness"]');
  const physicalBtn = document.querySelector('[data-action="physical-fitness"]');
  const aiBtn = document.querySelector('[data-action="ai-analytics"].category-btn');

  const mentalSection = document.querySelector(".mental-fitness-section");
  const physicalSection = document.querySelector(".physical-fitness-section");
  const aiSection = document.querySelector(".ai-analytics-section");

  function closeAll() {
    [mentalSection, physicalSection, aiSection].forEach(s => {
      if (s) s.style.display = "none";
    });
    document.querySelectorAll(".has-submenu-category")
      .forEach(b => b.classList.remove("open"));
  }

  mentalBtn?.addEventListener("click", e => {
    e.stopPropagation();
    const open = mentalSection.style.display === "block";
    closeAll();
    if (!open) {
      mentalSection.style.display = "block";
      mentalBtn.classList.add("open");
    }
  });

  physicalBtn?.addEventListener("click", e => {
    e.stopPropagation();
    const open = physicalSection.style.display === "block";
    closeAll();
    if (!open) {
      physicalSection.style.display = "block";
      physicalBtn.classList.add("open");
    }
  });

  aiBtn?.addEventListener("click", e => {
    e.stopPropagation();
    closeAll();
    aiSection.style.display = "block";
    aiBtn.classList.add("open");
    setTimeout(() => navigate("ai-analytics"), 300);
  });
}

/*************************************************
* SIDEBAR
*************************************************/
function initializeSidebar() {
  document.querySelectorAll(".menu-item.has-submenu").forEach(menu => {
    menu.addEventListener("click", e => {
      e.stopPropagation();
      menu.classList.toggle("open");
    });
  });
}

/*************************************************
* GLOBAL CLICK HANDLER
*************************************************/
document.addEventListener("click", function (e) {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  e.stopPropagation();

  if (action === "show-timeline") return showActivityTimeline();
  if (action === "download-log") return downloadActivityLog();
  if (action === "hide-activity") return hideActivityTimeline();
  if (btn.classList.contains("category-btn")) return;

  navigate(action);
});

/*************************************************
* LOCAL STORAGE HELPERS
*************************************************/
function safeParseTimeline() {
  try {
    const data = localStorage.getItem(TIMELINE_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/*************************************************
* SUMMARY HELPERS
*************************************************/
function extractValidMoodScores(tl) {
  return tl.filter(e => e.type === "mood" && typeof e.score === "number")
           .map(e => e.score);
}

function extractValidSleepMinutes(tl) {
  return tl.filter(e => e.type === "sleep")
           .map(e => (Number(e.hours) || 0) * 60 + (Number(e.minutes) || 0))
           .filter(m => m > 0);
}

function extractValidMeditationMinutes(tl) {
  return tl.filter(e => e.type === "meditation")
           .map(e => Number(e.value) / 60)
           .filter(m => m > 0);
}

/*************************************************
* SUMMARY INIT
*************************************************/
function initializeSummaries() {
  const tl = safeParseTimeline();
  updateMoodSummary(extractValidMoodScores(tl));
  updateSleepSummary(extractValidSleepMinutes(tl));
  updateMeditationSummary(extractValidMeditationMinutes(tl));
}

/*************************************************
* HUMAN READABLE ACTIVITY TEXT (IMPORTANT FIX)
*************************************************/
function buildReadableText(entry) {
  switch (entry.type) {
    case "exercise":
      return `${entry.exercise || entry.note || "Exercise"} · ${entry.reps || entry.value} reps`;

    case "run":
      return `Run · ${entry.meters || entry.value || 0} m`;

    case "weight":
      return `Weight · ${entry.weight || entry.value} kg`;

    case "sleep":
      return `Slept · ${entry.hours || 0}h ${entry.minutes || 0}m`;

    case "meditation":
      return `Meditation · ${Math.floor((entry.value || 0) / 60)} min`;

    case "mood":
      return entry.note || "Mood logged";

    default:
      return "Activity logged";
  }
}

/*************************************************
* ACTIVITY TIMELINE
*************************************************/
function showActivityTimeline() {
  const section = document.getElementById("activitySection");
  const el = document.getElementById("timeline");
  if (!section || !el) return;

  el.innerHTML = "";
  const tl = safeParseTimeline();
  let currentDate = "";

  const icons = {
    mood: "❤️",
    sleep: "😴",
    weight: "⚖️",
    run: "🏃",
    meditation: "🧘",
    exercise: "💪"
  };

  tl.forEach(entry => {
    if (!entry.date) return;

    if (entry.date !== currentDate) {
      currentDate = entry.date;
      el.appendChild(createDateHeading(entry.date));
    }

    el.appendChild(
      createCard(
        icons[entry.type] || "📋",
        entry.time || "??:??",
        buildReadableText(entry)
      )
    );
  });

  section.style.display = "block";
}

/*************************************************
* HIDE + DOWNLOAD
*************************************************/
function hideActivityTimeline() {
  document.getElementById("activitySection").style.display = "none";
}

function downloadActivityLog() {
  const blob = new Blob(
    [JSON.stringify(safeParseTimeline(), null, 2)],
    { type: "application/json" }
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "mindmirror-activity.json";
  a.click();
}

/*************************************************
* SUMMARY UI
*************************************************/
function updateMoodSummary(s) {
  const a = document.getElementById("avgMood");
  const b = document.getElementById("bestMood");
  const c = document.getElementById("worstMood");
  if (!s.length) return (a.textContent = b.textContent = c.textContent = "–");
  a.textContent = (s.reduce((x,y)=>x+y,0)/s.length).toFixed(1);
  b.textContent = Math.max(...s);
  c.textContent = Math.min(...s);
}

function updateSleepSummary(arr) {
  const el = document.getElementById("avgSleep");
  if (!arr.length) return el.textContent = "–";
  const avg = arr.reduce((a,b)=>a+b,0)/arr.length;
  el.textContent = `${Math.floor(avg/60)}:${String(Math.round(avg%60)).padStart(2,"0")}`;
}

function updateMeditationSummary(arr) {
  const el = document.getElementById("avgMeditation");
  if (!arr.length) return el.textContent = "–";
  el.textContent = `${(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(1)} min`;
}

/*************************************************
* HELPERS
*************************************************/
function createDateHeading(d) {
  const h = document.createElement("h3");
  h.className = "date-heading";
  h.textContent = new Date(d).toDateString();
  return h;
}

function createCard(icon, time, content) {
  const c = document.createElement("div");
  c.className = "timeline-card";
  c.innerHTML = `
    <div class="timeline-left">
      <div class="timeline-score">${icon}</div>
      <div class="timeline-time">${time}</div>
    </div>
    <div class="timeline-note">${content}</div>
  `;
  return c;
}

/*************************************************
* INIT
*************************************************/
document.addEventListener("DOMContentLoaded", function () {
  initializeQuickAccess();
  initializeSidebar();
  initializeSummaries();
});
