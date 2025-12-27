// ================================
// USER IDENTIFICATION
// ================================
let userId = localStorage.getItem("user_id");
if (!userId) {
  userId = "user_" + Date.now();
  localStorage.setItem("user_id", userId);
}

// ================================
// ELEMENTS
// ================================
const weightInput = document.getElementById("weightInput");
const weightDate = document.getElementById("weightDate");
const saveBtn = document.getElementById("saveWeightBtn");

// ================================
// DEFAULT DATE = TODAY
// ================================
weightDate.value = new Date().toISOString().split("T")[0];

// ================================
// SAVE WEIGHT (DATABASE + LOCALSTORAGE)
// ================================
saveBtn.addEventListener("click", () => {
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
      type: "weight",
      value: weight, // kg
      note: null,
      time: createdAt
    })
  })
    .then(res => res.json())
    .then(data => {
      console.log("Weight saved to DB:", data);
    })
    .catch(err => {
      console.error("DB save failed:", err);
    });

  // ----------------------------
  // 2️⃣ SAVE TO LOCAL STORAGE (FOR HOME UI)
  // ----------------------------
  const weightEntry = {
    type: "weight",
    date,
    time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    weight
  };

  const timeline = JSON.parse(localStorage.getItem("timeline")) || [];
  timeline.unshift(weightEntry);
  localStorage.setItem("timeline", JSON.stringify(timeline));

  // ----------------------------
  // 3️⃣ REDIRECT TO HOME
  // ----------------------------
  window.location.href = "home.html";
});
