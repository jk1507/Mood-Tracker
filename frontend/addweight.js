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
const weightInput = document.getElementById("weightInput");
const weightDate = document.getElementById("weightDate");
const saveBtn = document.getElementById("saveWeightBtn");

// ================================
// DEFAULT DATE
// ================================
weightDate.value = new Date().toISOString().split("T")[0];

// ================================
// SAVE WEIGHT
// ================================
saveBtn.addEventListener("click", async () => {
  const weight = Number(weightInput.value);
  const date = weightDate.value;

  if (!weight || weight <= 0) {
    alert("Please enter a valid weight");
    return;
  }

  if (!date) {
    alert("Please select a date");
    return;
  }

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
        activity_type: "weight",
        value: weight,
        note: null,
        activity_date: date,
        activity_time: activityTime
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "DB save failed");
    }

  } catch (err) {
    console.error("❌ Weight DB save failed:", err.message);
    alert("Failed to save weight");
    return;
  }

  // ================================
  // 2️⃣ SAVE TO LOCALSTORAGE (USER-SPECIFIC)
  // ================================
  const weightEntry = {
    type: "weight",
    date: date,
    time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    weight: weight
  };

  const timeline =
    JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];

  timeline.unshift(weightEntry);
  localStorage.setItem(TIMELINE_KEY, JSON.stringify(timeline));

  // ================================
  // 3️⃣ REDIRECT
  // ================================
  window.location.href = "home.html";
});
