// ================================
// AUTH & USER CONTEXT
// ================================
const token = localStorage.getItem("mm_token");
if (!token) {
  alert("Session expired. Please login again.");
  window.location.href = "index.html";
}

// Decode JWT payload (safe, frontend-only)
function getUserIdFromToken(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.id;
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
// SET DEFAULT DATE
// ================================
const moodDate = document.getElementById("moodDate");
const today = new Date();
moodDate.value = today.toISOString().split("T")[0];

// ================================
// ELEMENTS
// ================================
const moodRange = document.getElementById("moodRange");
const moodIcons = document.querySelectorAll(".mood-icons button");
const noteInput = document.getElementById("notes");
const saveBtn = document.getElementById("saveMoodBtn");

let selectedMood = Number(moodRange.value);

// ================================
// ICON CLICK → SLIDER
// ================================
moodIcons.forEach(icon => {
  icon.addEventListener("click", () => {
    selectedMood = Number(icon.dataset.value);
    moodRange.value = selectedMood;

    moodIcons.forEach(i => i.classList.remove("active"));
    icon.classList.add("active");
  });
});

// ================================
// SLIDER CHANGE
// ================================
moodRange.addEventListener("input", () => {
  selectedMood = Number(moodRange.value);
});

// ================================
// SAVE MOOD (DB + LOCALSTORAGE)
// ================================
saveBtn.addEventListener("click", async () => {
  const date = moodDate.value;
  const note = noteInput.value.trim();
  if (!date) {
    alert("Please select a date");
    return;
  }

  const now = new Date();
  const time = now.toTimeString().slice(0, 8); // HH:MM:SS

  // ================================
  // 1️⃣ SAVE TO DATABASE (CORRECT)
  // ================================
  try {
    const res = await fetch("http://localhost:5000/api/activity", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        activity_type: "mood",
        value: selectedMood,
        note: note || null,
        activity_date: date,
        activity_time: time
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "DB save failed");
    }

  } catch (err) {
    console.error("❌ Mood DB save error:", err.message);
    alert("Failed to save mood to database");
    return;
  }

  // ================================
  // 2️⃣ SAVE TO LOCAL STORAGE (USER-SPECIFIC)
  // ================================
  const moodEntry = {
    type: "mood",
    date: date,
    time: now.toLocaleTimeString("en-US"),
    score: selectedMood,
    note: note || "No notes"
  };

  const timeline =
    JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];

  timeline.unshift(moodEntry);

  localStorage.setItem(TIMELINE_KEY, JSON.stringify(timeline));

  // ================================
  // 3️⃣ REDIRECT
  // ================================
  window.location.href = "home.html";
});
