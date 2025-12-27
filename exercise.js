// ================================
// USER IDENTIFICATION
// ================================
let userId = localStorage.getItem("user_id");
if (!userId) {
  userId = "user_" + Date.now();
  localStorage.setItem("user_id", userId);
}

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
// SAVE EXERCISE (DB + LOCALSTORAGE)
// ================================
function saveExercise() {
  const reps = Number(document.getElementById("reps").value);

  if (!reps || reps <= 0) {
    alert("Please enter a valid number");
    return;
  }

  const now = new Date();

  const createdAt =
    now.toISOString().slice(0, 19).replace("T", " ");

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
      type: "exercise",
      value: reps,       // reps count
      note: type,        // pushups / situps / legraises
      time: createdAt
    })
  })
    .then(res => res.json())
    .then(data => {
      console.log("Exercise saved to DB:", data);
    })
    .catch(err => {
      console.error("DB save failed:", err);
    });

  // ----------------------------
  // 2️⃣ SAVE TO LOCALSTORAGE (FOR HOME PAGE)
  // ----------------------------
  const exerciseEntry = {
    type: "exercise",
    exercise: type,
    reps: reps,
    date: now.toISOString().split("T")[0],
    time: now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })
  };

  const timeline = JSON.parse(localStorage.getItem("timeline")) || [];
  timeline.unshift(exerciseEntry);
  localStorage.setItem("timeline", JSON.stringify(timeline));

  // ----------------------------
  // 3️⃣ REDIRECT
  // ----------------------------
  window.location.href = "home.html";
}
