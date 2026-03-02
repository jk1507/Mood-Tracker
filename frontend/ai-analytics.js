/*************************************************
 * ELEMENTS
 *************************************************/
const mentorBtn = document.getElementById("mentorBtn");
const voiceBtn  = document.getElementById("voiceBtn");
const output    = document.getElementById("mentorOutput");
const input     = document.getElementById("mentorInput");

/*************************************************
 * LM STUDIO CONFIG
 *************************************************/
const API_URL = "http://localhost:3000/ai";
const MODEL   = "mistralai/mistral-7b-instruct-v0.3";

/*************************************************
 * SYSTEM PROMPT (Improved Control)
 *************************************************/
const SYSTEM_PROMPT =
  "You are a calm, supportive wellness mentor.\n" +
  "Respond ONLY to what the user says.\n" +
  "If the user greets (hello, hi, hey), reply briefly and politely.\n" +
  "Give wellness guidance ONLY if the user shares a concern.\n" +
  "Keep responses short (3-5 sentences max).\n" +
  "Do NOT give medical advice.";

/*************************************************
 * CHAT MEMORY (Reset Each Message)
 *************************************************/
let messages = [];

/*************************************************
 * VOICE INPUT
 *************************************************/
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.onresult = e => {
    input.value = e.results[0][0].transcript;
  };
}

/*************************************************
 * VOICE OUTPUT
 *************************************************/
let lastResponse = "";
let muted = false;

function speak(text) {
  if (muted) return;
  speechSynthesis.cancel();
  const msg = new SpeechSynthesisUtterance(
    text.replace(/<[^>]*>/g, "")
  );
  msg.rate = 0.95;
  speechSynthesis.speak(msg);
}

/*************************************************
 * MAIN BUTTON CLICK
 *************************************************/
mentorBtn.onclick = async () => {

  const userText = input.value.trim();

  if (!userText) {
    showMessage("Please share something about how you’re feeling.");
    return;
  }

  // 🔥 Reset memory every time (prevents old influence)
  messages = [];

  const lower = userText.toLowerCase();

  // 🔥 Handle simple greetings WITHOUT AI
  if (lower === "hello" || lower === "hi" || lower === "hey") {
    render("Hi! How are you feeling today?");
    return;
  }

  showThinking();
  mentorBtn.disabled = true;

  // Add system + user message properly
  messages.push({
    role: "system",
    content: SYSTEM_PROMPT
  });

  messages.push({
    role: "user",
    content: userText
  });

  try {

    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: messages,
        temperature: 0.6
      })
    });

    const data = await res.json();

    if (!data.choices || !data.choices.length) {
      throw new Error("No response from AI");
    }

    const reply = data.choices[0].message.content;

    lastResponse = reply;
    render(reply);
    speak(reply);

  } catch (err) {
    showMessage("Wellness Mentor is unavailable. Check LM Studio.");
    console.error(err);
  } finally {
    mentorBtn.disabled = false;
  }
};

/*************************************************
 * VOICE BUTTON
 *************************************************/
voiceBtn.onclick = () => {
  if (!recognition) {
    alert("Voice input not supported in this browser");
    return;
  }
  showThinking();
  recognition.start();
};

/*************************************************
 * UI HELPERS
 *************************************************/
function showThinking() {
  output.className = "mentor-output thinking";
  output.innerHTML = "Listening and thinking...";
}

function showMessage(msg) {
  output.className = "mentor-output";
  output.innerHTML = `<i>${msg}</i>`;
}

function render(text) {
  output.className = "mentor-output";
  output.innerHTML = `
    <p>${format(text)}</p>
    <button class="mentor-btn" id="muteBtn">
      ${muted ? "🔕 Muted" : "🔊 Read Aloud"}
    </button>
  `;

  document.getElementById("muteBtn").onclick = () => {
    muted = !muted;
    speechSynthesis.cancel();
    if (!muted) speak(lastResponse);
  };
}

function format(text) {
  return text
    .replace(/\n/g, "<br>")
    .replace(/- /g, "• ");
}

/*************************************************
 * SIDEBAR NAV
 *************************************************/
document.querySelectorAll(".menu-item").forEach(item => {
  item.onclick = () => {
    if (item.dataset.action === "home") {
      window.location.href = "home.html";
    }
  };
});