// ================================
// AUTH & USER CONTEXT
// ================================
const token = localStorage.getItem("mm_token");
if (!token) {
  alert("Session expired. Please login again.");
  window.location.href = "index.html";
}

// Decode JWT safely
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

// User-specific localStorage key
const TIMELINE_KEY = `timeline_${userId}`;

// ================================
// ELEMENTS
// ================================
const hoursEl = document.getElementById("sleepHours");
const minutesEl = document.getElementById("sleepMinutes");
const dateEl = document.getElementById("sleepDate");
const saveBtn = document.getElementById("saveSleepBtn");

// ================================
// POPULATE DROPDOWNS
// ================================
function populateHoursDropdown() {
  for (let h = 0; h <= 14; h++) {
    hoursEl.innerHTML += `<option value="${h}">${h}</option>`;
  }
}

function populateMinutesDropdown() {
  for (let m = 0; m < 60; m += 5) {
    minutesEl.innerHTML += `<option value="${m}">${m
      .toString()
      .padStart(2, "0")}</option>`;
  }
}

// ================================
// VALIDATION
// ================================
function validateSleepInput(hours, minutes, sleepDate) {
  if (!hours && !minutes) {
    alert("Please select sleep duration");
    return false;
  }
  if (!sleepDate) {
    alert("Please select a date");
    return false;
  }
  return true;
}

// ================================
// CREATE SLEEP ENTRY
// ================================
function createSleepEntry(hours, minutes, sleepDate) {
  const totalMinutes = hours * 60 + minutes;
  const now = new Date();

  return {
    type: "sleep",
    date: sleepDate,
    time: now.toLocaleTimeString("en-US"),
    hours,
    minutes,
    totalMinutes,
    value: totalMinutes, // used by summary logic
    note: `${hours}h ${minutes}m`
  };
}

// ================================
// SAVE SLEEP
// ================================
async function saveSleep() {
  const hours = Number(hoursEl.value) || 0;
  const minutes = Number(minutesEl.value) || 0;
  const sleepDate = dateEl.value;

  if (!validateSleepInput(hours, minutes, sleepDate)) return;

  const sleepEntry = createSleepEntry(hours, minutes, sleepDate);
  const now = new Date();
  const activityTime = now.toTimeString().slice(0, 8); // HH:MM:SS

  // ================================
  // 1️⃣ SAVE TO DATABASE
  // ================================
  try {
    const res = await fetch("http://localhost:5000/api/activity", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        activity_type: "sleep",
        value: sleepEntry.totalMinutes,
        hours: sleepEntry.hours,
        minutes: sleepEntry.minutes,
        note: sleepEntry.note,
        activity_date: sleepEntry.date,
        activity_time: activityTime
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "DB save failed");
    }
  } catch (err) {
    console.error("❌ Sleep DB save failed:", err.message);
    alert("Failed to save sleep to database");
    return;
  }

  // ================================
  // 2️⃣ SAVE TO LOCALSTORAGE (USER-SPECIFIC)
  // ================================
  const timeline =
    JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];

  timeline.unshift(sleepEntry);
  localStorage.setItem(TIMELINE_KEY, JSON.stringify(timeline));

  // ================================
  // 3️⃣ REDIRECT
  // ================================
  window.location.href = "home.html";
}

// ================================
// INIT
// ================================
document.addEventListener("DOMContentLoaded", () => {
  populateHoursDropdown();
  populateMinutesDropdown();

  dateEl.value = new Date().toISOString().split("T")[0];

  saveBtn.addEventListener("click", e => {
    e.preventDefault();
    saveSleep();
  });

  document.addEventListener("keypress", e => {
    if (e.key === "Enter") saveSleep();
  });
});
