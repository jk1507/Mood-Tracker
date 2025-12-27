/*************************************************
 * USER IDENTIFICATION
 *************************************************/
let userId = localStorage.getItem("user_id");
if (!userId) {
  userId = "user_" + Date.now();
  localStorage.setItem("user_id", userId);
}

/*************************************************
 * ELEMENTS
 *************************************************/
const hoursEl = document.getElementById("sleepHours");
const minutesEl = document.getElementById("sleepMinutes");
const dateEl = document.getElementById("sleepDate");
const saveBtn = document.getElementById("saveSleepBtn");

/*************************************************
 * POPULATE DROPDOWNS
 *************************************************/
for (let h = 0; h <= 14; h++) {
  hoursEl.innerHTML += `<option value="${h}">${h}</option>`;
}

for (let m = 0; m < 60; m += 5) {
  minutesEl.innerHTML += `<option value="${m}">${m}</option>`;
}

/*************************************************
 * SAVE SLEEP
 *************************************************/
saveBtn.addEventListener("click", saveSleep);

function saveSleep() {
  const hours = Number(hoursEl.value);
  const minutes = Number(minutesEl.value);
  const sleepDate = dateEl.value;

  if (!hours && !minutes) {
    alert("Please select sleep duration");
    return;
  }

  if (!sleepDate) {
    alert("Please select date");
    return;
  }

  const totalMinutes = hours * 60 + minutes;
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
      type: "sleep",
      value: totalMinutes,
      note: `${hours}h ${minutes}m`,
      time: createdAt
    })
  })
    .then(res => res.json())
    .then(data => {
      console.log("Sleep saved:", data);
    })
    .catch(err => {
      console.error("Sleep save failed:", err);
    });

  /*************************************************
   * SAVE TO LOCALSTORAGE (HOME PAGE)
   *************************************************/
  const sleepEntry = {
    type: "sleep",
    date: sleepDate,
    duration: `${hours}h ${minutes}m`
  };

  const timeline = JSON.parse(localStorage.getItem("timeline")) || [];
  timeline.unshift(sleepEntry);
  localStorage.setItem("timeline", JSON.stringify(timeline));

  /*************************************************
   * REDIRECT
   *************************************************/
  window.location.href = "home.html";
}
