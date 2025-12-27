/*************************************************
 * DEBUG: CONFIRM JS IS LOADED
 *************************************************/
console.log("✅ meditate.js loaded");

/*************************************************
 * USER IDENTIFICATION
 *************************************************/
let userId = localStorage.getItem("user_id");
if (!userId) {
  userId = "user_" + Date.now();
  localStorage.setItem("user_id", userId);
}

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
 * START TIMER (PRESET)
 *************************************************/
function startTimer(minutes) {
  if (!minutes || minutes <= 0) return;

  totalSeconds = minutes * 60;
  remainingSeconds = totalSeconds;
  isPaused = false;

  wrapper.classList.remove("hidden");

  clearInterval(timerInterval);
  updateUI();

  timerInterval = setInterval(runTimer, 1000);
}

/*************************************************
 * START CUSTOM TIMER
 *************************************************/
function startCustom() {
  const mins = Number(document.getElementById("customMinutes").value);
  if (mins > 0) {
    startTimer(mins);
  } else {
    alert("Enter valid minutes");
  }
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
  if (!timerInterval) return;

  isPaused = !isPaused;
}

/*************************************************
 * UPDATE UI
 *************************************************/
function updateUI() {
  const m = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const s = String(remainingSeconds % 60).padStart(2, "0");
  timeText.textContent = `${m}:${s}`;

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
 * FINISH MEDITATION
 *************************************************/
function finishMeditation() {
  clearInterval(timerInterval);
  timerInterval = null;

  const now = new Date();
  const createdAt = now.toISOString().slice(0, 19).replace("T", " ");

  /*************************************************
   * SAVE TO DATABASE
   *************************************************/
  fetch("http://localhost:3000/activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      type: "meditation",
      value: totalSeconds,
      note: null,
      time: createdAt
    })
  }).catch(err => console.error("DB error:", err));

  /*************************************************
   * SAVE TO LOCALSTORAGE (HOME PAGE)
   *************************************************/
  const meditationEntry = {
    type: "meditation",
    date: now.toISOString().split("T")[0],
    time: now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    }),
    totalSeconds
  };

  const timeline = JSON.parse(localStorage.getItem("timeline")) || [];
  timeline.unshift(meditationEntry);
  localStorage.setItem("timeline", JSON.stringify(timeline));

  alert("Meditation complete 🧘");
  window.location.href = "home.html";
}
