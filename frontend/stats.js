/*************************************************
 * AUTH & USER CONTEXT
 *************************************************/
const userId = localStorage.getItem("mm_user_id");
if (!userId) {
  window.location.href = "index.html";
}

// USER-SPECIFIC TIMELINE
const TIMELINE_KEY = `timeline_${userId}`;
const timeline = JSON.parse(localStorage.getItem(TIMELINE_KEY)) || [];

/*************************************************
 * STATE
 *************************************************/
let selectedType = "mood";
let selectedRange = "30";

/*************************************************
 * ELEMENTS
 *************************************************/
const rangeEl = document.getElementById("range");
const fromEl = document.getElementById("fromDate");
const toEl = document.getElementById("toDate");
const summaryText = document.getElementById("summaryText");

/*************************************************
 * CHART OPTIONS (UNCHANGED)
 *************************************************/
const compactOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false }
  },
  scales: {
    x: { ticks: { color: "#94a3b8", font: { size: 10 } } },
    y: { ticks: { color: "#94a3b8", font: { size: 10 } } }
  }
};

/*************************************************
 * CHART INSTANCES
 *************************************************/
const moodChart = new Chart(moodChartCanvas(), {
  type: "line",
  data: emptyDataset(),
  options: compactOptions
});

const weekdayChart = new Chart(weekdayChartCanvas(), {
  type: "bar",
  data: emptyDataset(),
  options: compactOptions
});

const hourChart = new Chart(hourChartCanvas(), {
  type: "line",
  data: emptyDataset(),
  options: compactOptions
});

const frequencyChart = new Chart(frequencyChartCanvas(), {
  type: "bar",
  data: emptyDataset(),
  options: compactOptions
});

/*************************************************
 * HELPERS
 *************************************************/
function emptyDataset() {
  return { labels: [], datasets: [{ data: [] }] };
}

function moodChartCanvas() { return document.getElementById("moodChart"); }
function weekdayChartCanvas() { return document.getElementById("weekdayChart"); }
function hourChartCanvas() { return document.getElementById("hourChart"); }
function frequencyChartCanvas() { return document.getElementById("frequencyChart"); }

/*************************************************
 * FILTERED DATA
 *************************************************/
function getFilteredData() {
  let data = timeline.filter(e => e.type === selectedType);

  if (selectedRange === "custom" && fromEl.value && toEl.value) {
    const start = new Date(fromEl.value);
    const end = new Date(toEl.value);
    data = data.filter(e => new Date(e.date) >= start && new Date(e.date) <= end);
  } else {
    const days = parseInt(selectedRange);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    data = data.filter(e => new Date(e.date) >= cutoff);
  }
  return data;
}

/*************************************************
 * HUMAN READABLE VALUE (NEW – IMPORTANT)
 *************************************************/
function getReadableValue(entry) {
  switch (entry.type) {
    case "run":
      return `Run ${entry.meters || entry.value} m`;
    case "exercise":
      return `${entry.exercise} ${entry.reps || entry.value} reps`;
    case "weight":
      return `Weight ${entry.weight || entry.value} kg`;
    case "sleep":
      return `Sleep ${Math.floor(entry.value / 60)}h`;
    case "meditation":
      return `Meditation ${Math.floor(entry.value / 60)} min`;
    case "mood":
      return `Mood ${entry.score}`;
    default:
      return entry.value || 0;
  }
}

/*************************************************
 * UPDATE CHARTS
 *************************************************/
function updateCharts() {
  const data = getFilteredData();

  if (!data.length) {
    summaryText.textContent = "No data for selected period";
    return;
  }

  const values = data.map(e => e.score ?? e.value ?? 0);
  summaryText.textContent =
    `Average ${selectedType}: ${(values.reduce((a,b)=>a+b,0)/values.length).toFixed(1)}`;

  moodChart.data.labels = data.map(e => e.time);
  moodChart.data.datasets[0].data = values;
  moodChart.update();

  updateGroupedChart(weekdayChart, "weekday", data);
  updateGroupedChart(hourChart, "hour", data);
  updateFrequencyChart(data);
}

/*************************************************
 * GROUPED CHARTS
 *************************************************/
function updateGroupedChart(chart, mode, data) {
  const map = {};
  data.forEach(e => {
    const key =
      mode === "weekday"
        ? new Date(e.date).toLocaleDateString("en-US", { weekday: "short" })
        : e.time.split(":")[0];

    map[key] ??= [];
    map[key].push(e.score ?? e.value ?? 0);
  });

  chart.data.labels = Object.keys(map);
  chart.data.datasets[0].data = Object.values(map).map(
    v => v.reduce((a,b)=>a+b,0)/v.length
  );
  chart.update();
}

/*************************************************
 * FREQUENCY CHART
 *************************************************/
function updateFrequencyChart(data) {
  const freq = {};
  data.forEach(e => {
    const v = e.score ?? e.value ?? 0;
    freq[v] = (freq[v] || 0) + 1;
  });

  frequencyChart.data.labels = Object.keys(freq);
  frequencyChart.data.datasets[0].data = Object.values(freq);
  frequencyChart.update();
}

/*************************************************
 * UI EVENTS
 *************************************************/
document.querySelectorAll(".type-buttons button").forEach(btn => {
  btn.onclick = () => {
    document.querySelector(".active")?.classList.remove("active");
    btn.classList.add("active");
    selectedType = btn.dataset.type;
    updateCharts();
  };
});

rangeEl.onchange = () => {
  selectedRange = rangeEl.value;
  fromEl.classList.toggle("hidden", selectedRange !== "custom");
  toEl.classList.toggle("hidden", selectedRange !== "custom");
  if (selectedRange !== "custom") updateCharts();
};

fromEl.onchange = toEl.onchange = updateCharts;

/*************************************************
 * INIT
 *************************************************/
updateCharts();
