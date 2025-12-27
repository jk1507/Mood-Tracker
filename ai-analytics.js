/*************************************************
 * ELEMENT REFERENCES
 *************************************************/
const analyzeBtn = document.getElementById("analyzeBtn");
const voiceBtn   = document.getElementById("voiceBtn");
const output     = document.getElementById("aiOutput");
const input      = document.getElementById("aiInput");

/*************************************************
 * BACKEND API
 *************************************************/
const API_URL = "http://localhost:3000/analyze";

/*************************************************
 * GLOBAL STATE
 *************************************************/
let isMuted = false;
let lastAIText = "";

/*************************************************
 * 🎤 VOICE INPUT (Speech → Text)
 *************************************************/
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    input.value = event.results[0][0].transcript;
  };

  recognition.onerror = () => {
    showMessage("❌ Voice recognition failed");
  };
}

/*************************************************
 * 🔊 VOICE OUTPUT (Text → Speech)
 *************************************************/
function speakAI(text) {
  if (isMuted) return;

  speechSynthesis.cancel(); // stop previous speech

  const cleanText = text.replace(/<[^>]*>/g, "");
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = "en-US";
  utterance.rate = 0.95;

  speechSynthesis.speak(utterance);
}

/*************************************************
 * ANALYZE BUTTON
 *************************************************/
analyzeBtn.addEventListener("click", async () => {
  const userText = input.value.trim();

  if (!userText) {
    showMessage("⚠️ Please describe how you are feeling first.");
    return;
  }

  showThinking();
  analyzeBtn.disabled = true;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: userText })
    });

    const data = await response.json();
    const aiText = data?.choices?.[0]?.text;

    if (!aiText) throw new Error("Empty AI response");

    lastAIText = aiText;
    renderAIResult(aiText);

  } catch (err) {
    console.error(err);
    showMessage("❌ AI engine failed. Check backend & LM Studio.");
  } finally {
    analyzeBtn.disabled = false;
  }
});

/*************************************************
 * 🎤 VOICE BUTTON
 *************************************************/
voiceBtn.addEventListener("click", () => {
  if (!recognition) {
    alert("Voice input not supported in this browser");
    return;
  }

  showListening();
  recognition.start();
});

/*************************************************
 * UI HELPERS
 *************************************************/
function showThinking() {
  output.className = "ai-output thinking";
  output.innerHTML = "Thinking...";
}

function showListening() {
  output.className = "ai-output";
  output.innerHTML = `
    <div class="voice-wave">
      <span></span><span></span><span></span>
      <span></span><span></span><span></span>
    </div>
    <p><i>Listening…</i></p>
  `;
}

function showMessage(msg) {
  output.className = "ai-output";
  output.innerHTML = `<i>${msg}</i>`;
}

/*************************************************
 * EXTRACTION HELPERS
 *************************************************/
function extractScore(text) {
  const match = text.match(/Burnout Score:\s*(\d+)/i);
  return match ? Math.min(100, parseInt(match[1])) : 40;
}

function extractSection(label, text) {
  const regex = new RegExp(`${label}:\\s*([\\s\\S]*?)(\\n\\n|\\n[A-Z][a-z]+:|$)`, "i");
  const match = text.match(regex);
  return match ? match[1].trim() : "";
}


/*************************************************
 * 🔴🟡🟢 RENDER AI RESULT
 *************************************************/
function renderAIResult(text) {
  const score = extractScore(text);

  let riskClass = "risk-low";
  if (/Burnout Risk:\s*Moderate/i.test(text)) riskClass = "risk-moderate";
  if (/Burnout Risk:\s*High/i.test(text)) riskClass = "risk-high";

  const trend = extractSection("Trend Insight", text);
  const action = extractSection("Action of the Day", text);

  output.className = `ai-output ${riskClass}`;
  output.innerHTML = `
    <div class="score-box">
      <b>Burnout Score: ${score}/100</b>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${score}%"></div>
      </div>
    </div>

    <div class="analysis-text">
      ${formatAIText(text)}
    </div>

    ${trend ? `<p><b>📈 Trend Insight:</b> ${trend}</p>` : ""}
    ${action ? `<p><b>🎯 Action of the Day:</b> ${action}</p>` : ""}

    <button class="mute-btn" id="muteBtn">
      ${isMuted ? "🔕 Muted" : "🔊 Speak"}
    </button>
  `;

  attachMuteHandler();

  speakAI(text);
}

/*************************************************
 * FORMAT TEXT → HTML
 *************************************************/
function formatAIText(text) {
  return text
    .replace(/Burnout Score:.*\n?/i, "")
    .replace(/Trend Insight:.*\n?/i, "")
    .replace(/Action of the Day:.*\n?/i, "")
    .replace(/Burnout Risk:/g, "<b>Burnout Risk:</b>")
    .replace(/Explanation:/g, "<br><b>Explanation:</b>")
    .replace(/Suggestions:/g, "<br><b>Suggestions:</b>")
    .replace(/- /g, "• ");
}

/*************************************************
 * 🔕 MUTE HANDLER (FIXED)
 *************************************************/
function attachMuteHandler() {
  const muteBtn = document.getElementById("muteBtn");
  if (!muteBtn) return;

  muteBtn.onclick = () => {
    isMuted = !isMuted;
    speechSynthesis.cancel();

    muteBtn.textContent = isMuted ? "🔕 Muted" : "🔊 Speak";

    // If unmuted, replay last AI response
    if (!isMuted && lastAIText) {
      speakAI(lastAIText);
    }
  };
}
/*************************************************
 * SIDEBAR NAVIGATION
 *************************************************/
document.querySelectorAll(".menu-item").forEach(item => {
  item.addEventListener("click", () => {
    const action = item.getAttribute("data-action");

    if (action === "home") {
      window.location.href = "home.html";
    }
  });
});

