// ================================
// USER IDENTIFICATION
// ================================
const userId = localStorage.getItem("user_id");

// ================================
// ELEMENTS
// ================================
const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");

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
// SAVE RUN (DATABASE)
// ================================
function saveRun() {
  const meters = Number(document.getElementById("meters").value) || 0;
  const minutes = Number(minutesEl.value);
  const seconds = Number(secondsEl.value);

  if (!meters && !minutes && !seconds) {
    alert("Please enter distance or time");
    return;
  }

  // Convert run time to total seconds
  const totalSeconds = minutes * 60 + seconds;

  const now = new Date();
  const createdAt =
    now.toISOString().slice(0, 19).replace("T", " ");

  // Store run:
  // - value = duration in seconds (preferred for stats)
  // - note = distance if provided
  const note =
    meters > 0 ? `Distance: ${meters} m` : null;

  fetch("http://localhost:3000/activity", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      user_id: userId,
      type: "run",
      value: totalSeconds > 0 ? totalSeconds : null,
      note: note,
      time: createdAt
    })
  })
    .then(res => res.json())
    .then(data => {
      console.log("Run saved:", data);
      window.location.href = "home.html";
    })
    .catch(err => {
      console.error("Save failed:", err);
      alert("Failed to save run activity");
    });
}
