// =====================================
// GLOBAL STATE
// =====================================
let modelsLoaded = false;
let generatedOTP = null;
let otpVerified = false;
let faceLoginInProgress = false;

// =====================================
// DOM ELEMENTS
// =====================================
const slider = document.getElementById("slider");
const video = document.getElementById("video");
const faceStatus = document.getElementById("faceStatus");
const scanLine = document.getElementById("scanLine");

// Signup inputs
const su_fullname = document.getElementById("su_fullname");
const su_username = document.getElementById("su_username");
const su_email = document.getElementById("su_email");
const su_password = document.getElementById("su_password");
const su_otp = document.getElementById("su_otp");

// Login inputs
const si_username = document.getElementById("si_username");
const si_password = document.getElementById("si_password");

// =====================================
// UI UTILITIES
// =====================================
function showToast(msg, success = true) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.style.background = success ? "#2ecc71" : "#e74c3c";
  toast.style.opacity = 1;
  setTimeout(() => (toast.style.opacity = 0), 3000);
}

function toggleTheme() {
  const body = document.body;
  const isLight = body.classList.toggle("light-mode");
  body.classList.toggle("dark-mode", !isLight);
  document.getElementById("theme-icon").className =
    isLight ? "fas fa-moon" : "fas fa-sun";
}

function slideToSignIn() { slider.style.transform = "translateX(-50%)"; }
function slideToSignUp() { slider.style.transform = "translateX(0)"; }

// =====================================
// OTP LOGIC
// =====================================
function sendOTP() {
  const email = su_email.value.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return showToast("Enter a valid email", false);

  generatedOTP = Math.floor(1000 + Math.random() * 9000);
  otpVerified = false;

  console.log("OTP (demo):", generatedOTP);
  su_otp.disabled = false;
  showToast("OTP sent to console");
}

function verifyOTP() {
  if (su_otp.value === String(generatedOTP)) {
    otpVerified = true;
    showToast("OTP verified");
  } else {
    showToast("Invalid OTP", false);
  }
}

// =====================================
// FACE AI SYSTEM
// =====================================
async function loadFaceModels() {
  const MODEL_URL =
    "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
    ]);
    modelsLoaded = true;
    faceStatus.textContent = "Face AI Ready";
  } catch (err) {
    faceStatus.textContent = "AI Model Error";
    console.error(err);
  }
}

async function initCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "user" }
    });
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video.play();
      startFaceVisualizer();
    };
  } catch {
    faceStatus.textContent = "Camera Error";
    showToast("Camera access required", false);
  }
}

function startFaceVisualizer() {
  const canvas = faceapi.createCanvasFromMedia(video);
  canvas.id = "faceOverlay";
  video.parentElement.style.position = "relative";
  canvas.style.position = "absolute";
  canvas.style.top = 0;
  canvas.style.left = 0;
  canvas.style.pointerEvents = "none";
  video.parentElement.appendChild(canvas);

  const displaySize = {
    width: video.clientWidth,
    height: video.clientHeight
  };
  faceapi.matchDimensions(canvas, displaySize);

  setInterval(async () => {
    if (!modelsLoaded || video.paused || video.ended) return;

    const detections = await faceapi.detectAllFaces(
      video,
      new faceapi.TinyFaceDetectorOptions()
    );
    const resized = faceapi.resizeResults(detections, displaySize);
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    if (resized.length) faceapi.draw.drawDetections(canvas, resized);
  }, 150);
}

// =====================================
// CORE FACE PROCESSING
// =====================================
async function getFaceEmbedding() {
  if (!modelsLoaded || video.readyState !== 4) return null;

  try {
    const detection = await faceapi
      .detectSingleFace(
        video,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 224 })
      )
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) return null;
    return Array.from(detection.descriptor);
  } catch {
    return null;
  }
}

// =====================================
// AUTH HELPERS (NEW – REQUIRED)
// =====================================
function storeAuthData(token) {
  localStorage.setItem("mm_token", token);

  // Decode JWT payload safely
  const payload = JSON.parse(atob(token.split(".")[1]));
  localStorage.setItem("mm_user_id", payload.id);
  localStorage.setItem("mm_user_email", payload.email);
}

// =====================================
// BUTTON ACTIONS
// =====================================
async function captureSignupFace() {
  faceStatus.textContent = "Capturing...";
  scanLine.style.display = "block";

  const embedding = await getFaceEmbedding();
  scanLine.style.display = "none";

  if (!embedding) {
    faceStatus.textContent = "No Face Found";
    return showToast("Face not clear", false);
  }

  sessionStorage.setItem("face_embedding", JSON.stringify(embedding));
  faceStatus.textContent = "Face Captured ✓";
  showToast("Face data saved");
}

async function signup() {
  if (!otpVerified) return showToast("Verify OTP first", false);

  const embeddingStr = sessionStorage.getItem("face_embedding");
  if (!embeddingStr) return showToast("Capture face first", false);

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  const payload = {
    full_name: su_fullname.value.trim(),
    username: su_username.value.trim(),
    email: su_email.value.trim(),
    password: su_password.value,
    face_embedding: JSON.parse(embeddingStr),
    face_image: canvas.toDataURL("image/png")
  };

  try {
    const res = await fetch("http://localhost:5000/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      showToast("Signup Successful!");
      slideToSignIn();
    } else {
      const data = await res.json();
      showToast(data.message, false);
    }
  } catch {
    showToast("Server error", false);
  }
}

async function faceLogin() {
  if (faceLoginInProgress) return;
  faceLoginInProgress = true;

  scanLine.style.display = "block";
  faceStatus.textContent = "Scanning...";

  const embedding = await getFaceEmbedding();
  scanLine.style.display = "none";

  if (!embedding) {
    faceLoginInProgress = false;
    return showToast("Face not recognized", false);
  }

  try {
    const res = await fetch("http://localhost:5000/api/auth/face-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ face_embedding: embedding })
    });

    const data = await res.json();

    if (res.ok) {
      storeAuthData(data.token);
      showToast("Login Successful");
      setTimeout(() => (window.location.href = "home.html"), 800);
    } else {
      showToast(data.message, false);
      faceLoginInProgress = false;
    }
  } catch {
    showToast("Server error", false);
    faceLoginInProgress = false;
  }
}

async function passwordLogin() {
  try {
    const res = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: si_username.value.trim(),
        password: si_password.value
      })
    });

    const data = await res.json();

    if (res.ok) {
      storeAuthData(data.token);
      window.location.href = "home.html";
    } else {
      showToast(data.message, false);
    }
  } catch {
    showToast("Server error", false);
  }
}

// =====================================
// INIT
// =====================================
(async () => {
  await loadFaceModels();
  await initCamera();
})();

// =====================================
// EXPOSE
// =====================================
window.captureSignupFace = captureSignupFace;
window.signup = signup;
window.faceLogin = faceLogin;
window.passwordLogin = passwordLogin;
window.sendOTP = sendOTP;
window.verifyOTP = verifyOTP;
window.slideToSignIn = slideToSignIn;
window.slideToSignUp = slideToSignUp;
window.toggleTheme = toggleTheme;
