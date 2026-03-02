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
// DETERMINE EXERCISE TYPE FROM URL
// ================================
const params = new URLSearchParams(window.location.search);
const type = params.get("type"); // pushups | situps | legraises

const title = document.getElementById("title");
const label = document.getElementById("labelText");

// ================================
// CONFIG
// ================================
const config = {
  pushups: { icon: "💪", name: "Push-ups" },
  situps: { icon: "🏋", name: "Sit-ups" },
  legraises: { icon: "🦵", name: "Leg raises" }
};

if (!config[type]) {
  alert("Invalid exercise");
  history.back();
}

// ================================
// SET UI
// ================================
title.textContent = `${config[type].icon} Add ${config[type].name}`;
label.textContent = config[type].name;

// ================================
// SAVE EXERCISE
// ================================
async function saveExercise() {
  const reps = Number(document.getElementById("reps").value);

  if (!reps || reps <= 0) {
    alert("Please enter a valid number");
    return;
  }

  const now = new Date();
  const activityDate = now.toISOString().split("T")[0];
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
        activity_type: "exercise",
        value: reps,
        reps: reps,
        note: type, // pushups / situps / legraises
        activity_date: activityDate,
        activity_time: activityTime
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "DB save failed");
    }

  } catch (err) {
    console.error("❌ Exercise DB save failed:", err.message);
    alert("Failed to save exercise");
    return;
  }

  // ================================
  // 2️⃣ SAVE TO LOCALSTORAGE (USER-SPECIFIC)
  // ================================
  const exerciseEntry = {
    type: "exercise",
    exercise: type,
    reps: reps,
    date: activityDate,
    time: now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })
  };

  const timeline =
    JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];

  timeline.unshift(exerciseEntry);
  localStorage.setItem(TIMELINE_KEY, JSON.stringify(timeline));

  // ================================
  // 3️⃣ REDIRECT
  // ================================
  window.location.href = "home.html";
}
