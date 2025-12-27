// ================================
// USER IDENTIFICATION
// ================================
let userId = localStorage.getItem("user_id");
if (!userId) {
  userId = "user_" + Date.now();
  localStorage.setItem("user_id", userId);
}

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

let selectedMood = moodRange.value;

// ================================
// ICON CLICK → SLIDER
// ================================
moodIcons.forEach(icon => {
  icon.addEventListener("click", () => {
    selectedMood = icon.dataset.value;
    moodRange.value = selectedMood;

    moodIcons.forEach(i => i.classList.remove("active"));
    icon.classList.add("active");
  });
});

// ================================
// SLIDER CHANGE
// ================================
moodRange.addEventListener("input", () => {
  selectedMood = moodRange.value;
});

// ================================
// SAVE MOOD (DATABASE + LOCALSTORAGE)
// ================================
saveBtn.addEventListener("click", () => {
  const date = moodDate.value;
  const note = noteInput.value.trim();

  if (!date) {
    alert("Please select a date");
    return;
  }

  const now = new Date();

  // MySQL-friendly datetime
  const createdAt =
    date + " " + now.toTimeString().slice(0, 8); // HH:MM:SS

  // ----------------------------
  // 1️⃣ SAVE TO DATABASE
  // ----------------------------
  fetch("http://localhost:3000/activity", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      user_id: userId,
      type: "mood",
      value: Number(selectedMood),
      note: note || null,
      time: createdAt
    })
  })
    .then(res => res.json())
    .then(data => {
      console.log("Mood saved to DB:", data);
    })
    .catch(err => {
      console.error("DB save failed:", err);
    });

  // ----------------------------
  // 2️⃣ SAVE TO LOCAL STORAGE (FOR HOME PAGE UI)
  // ----------------------------
  const moodEntry = {
    type: "mood",
    date: date,
    time: now.toLocaleTimeString("en-US"),
    score: Number(selectedMood),
    note: note || "No notes"
  };

  const timeline = JSON.parse(localStorage.getItem("timeline")) || [];
  timeline.unshift(moodEntry);
  localStorage.setItem("timeline", JSON.stringify(timeline));

  // ----------------------------
  // 3️⃣ REDIRECT TO HOME
  // ----------------------------
  window.location.href = "home.html";
});
