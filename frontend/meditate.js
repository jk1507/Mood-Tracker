/*************************************************
* DEBUG
*************************************************/
console.log("✅ meditate.js loaded");

/*************************************************
* AUTH & USER CONTEXT
*************************************************/
const token = localStorage.getItem("mm_token");
if (!token) {
  alert("Session expired. Please login again.");
  window.location.href = "index.html";
}

function getUserIdFromToken(token) {
  try {
    return JSON.parse(atob(token.split(".")[1])).id;
  } catch {
    return null;
  }
}

const userId = getUserIdFromToken(token);
if (!userId) {
  alert("Invalid session. Login again.");
  window.location.href = "index.html";
}

const TIMELINE_KEY = `timeline_${userId}`;

/*************************************************
* TIMER STATE
*************************************************/
let totalSeconds = 0;
let remainingSeconds = 0;
let timerInterval = null;
let isPaused = false;

/*************************************************
* ELEMENT REFERENCES
*************************************************/
const timeText = document.getElementById("timeText");
const progress = document.getElementById("progress");
const wrapper = document.getElementById("timerWrapper");

/*************************************************
* START TIMER
*************************************************/
function startTimer(minutes) {
  if (!minutes || minutes <= 0) {
    alert("Invalid meditation duration");
    return;
  }

  totalSeconds = minutes * 60;
  remainingSeconds = totalSeconds;
  isPaused = false;

  wrapper.classList.remove("hidden");
  clearInterval(timerInterval);
  updateUI();

  timerInterval = setInterval(runTimer, 1000);
}

/*************************************************
* CUSTOM TIMER
*************************************************/
function startCustom() {
  const mins = Number(document.getElementById("customMinutes").value);
  if (mins > 0 && mins <= 60) startTimer(mins);
  else alert("Enter 1–60 minutes");
}

/*************************************************
* TIMER LOOP
*************************************************/
function runTimer() {
  if (isPaused) return;

  remainingSeconds--;
  updateUI();

  if (remainingSeconds <= 0) {
    finishMeditation();
  }
}

/*************************************************
* PAUSE / RESUME
*************************************************/
function pauseTimer() {
  isPaused = !isPaused;
  const btn = document.getElementById("pauseBtn");
  if (btn) btn.textContent = isPaused ? "▶️ Resume" : "⏸️ Pause";
}

/*************************************************
* UPDATE UI
*************************************************/
function updateUI() {
  const m = Math.floor(remainingSeconds / 60);
  const s = remainingSeconds % 60;
  timeText.textContent =
    `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

  const circumference = 565;
  const progressValue = (remainingSeconds / totalSeconds) * circumference;
  progress.style.strokeDashoffset = circumference - progressValue;
}

/*************************************************
* DIM MODE
*************************************************/
function toggleDim() {
  document.body.classList.toggle("dim");
}

/*************************************************
* CREATE ENTRY
*************************************************/
function createMeditationEntry() {
  const now = new Date();
  const minutes = Math.floor(totalSeconds / 60);

  return {
    type: "meditation",
    value: totalSeconds, // seconds
    date: now.toISOString().split("T")[0],
    time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    note: `${minutes} min`
  };
}

/*************************************************
* SAVE TO DATABASE
*************************************************/
async function saveToDatabase(entry) {
  await fetch("http://localhost:5000/api/activity", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      activity_type: "meditation",
      value: entry.value,
      note: entry.note,
      activity_date: entry.date,
      activity_time: entry.time
    })
  });
}

/*************************************************
* SAVE TO LOCALSTORAGE
*************************************************/
function saveToLocalStorage(entry) {
  const timeline =
    JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];
  timeline.unshift(entry);
  localStorage.setItem(TIMELINE_KEY, JSON.stringify(timeline));
}

/*************************************************
* FINISH MEDITATION
*************************************************/
async function finishMeditation() {
  clearInterval(timerInterval);

  const entry = createMeditationEntry();

  try {
    await saveToDatabase(entry);
  } catch (err) {
    console.error("DB save failed:", err);
  }

  saveToLocalStorage(entry);

  alert(`Meditation complete 🧘 (${entry.note})`);
  window.location.href = "home.html";
}

/*************************************************
* PRESET BUTTONS
*************************************************/
function attachPresets() {
  [1, 3, 5, 10].forEach(min => {
    const btn = document.getElementById(`preset${min}`);
    if (btn) btn.onclick = () => startTimer(min);
  });
}

/*************************************************
* INIT
*************************************************/
document.addEventListener("DOMContentLoaded", () => {
  attachPresets();
  document.getElementById("customMinutes")?.focus();
  console.log("🧘 Meditation ready");
});
