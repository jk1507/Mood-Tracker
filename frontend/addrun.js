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
const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");
const metersEl = document.getElementById("meters");

// ================================
// POPULATE DROPDOWNS
// ================================
for (let i = 0; i <= 180; i++) {
  minutesEl.innerHTML += `<option value="${i}">${i}</option>`;
}

for (let i = 0; i < 60; i++) {
  secondsEl.innerHTML += `<option value="${i}">${i}</option>`;
}

// ================================
// SAVE RUN (DB + LOCALSTORAGE)
// ================================
async function saveRun() {
  const meters = Number(metersEl.value) || 0;
  const minutes = Number(minutesEl.value) || 0;
  const seconds = Number(secondsEl.value) || 0;

  if (!meters && !minutes && !seconds) {
    alert("Please enter distance or time");
    return;
  }

  const totalSeconds = minutes * 60 + seconds;
  const now = new Date();
  const activityTime = now.toTimeString().slice(0, 8); // HH:MM:SS
  const activityDate = now.toISOString().split("T")[0];

  const note = meters > 0 ? `Distance: ${meters} m` : null;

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
        activity_type: "run",
        value: totalSeconds > 0 ? totalSeconds : null,
        distance_m: meters || null,
        note: note,
        activity_date: activityDate,
        activity_time: activityTime
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "DB save failed");
    }

  } catch (err) {
    console.error("❌ Run DB save failed:", err.message);
    alert("Failed to save run activity");
    return;
  }

  // ================================
  // 2️⃣ SAVE TO LOCALSTORAGE (USER-SPECIFIC)
  // ================================
  const runEntry = {
    type: "run",
    date: activityDate,
    time: now.toLocaleTimeString("en-US"),
    meters: meters,
    minutes: minutes,
    seconds: seconds,
    value: totalSeconds
  };

  const timeline =
    JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];

  timeline.unshift(runEntry);
  localStorage.setItem(TIMELINE_KEY, JSON.stringify(timeline));

  // ================================
  // 3️⃣ REDIRECT
  // ================================
  window.location.href = "home.html";
}
