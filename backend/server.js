// =====================================
// ENV & CORE IMPORTS
// =====================================
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");

// =====================================
// LOCAL IMPORTS
// =====================================
const db = require("./db");              // rewritten db.js (pool + query)
const authRoutes = require("./routes/authRoutes");

// =====================================
// APP SETUP
// =====================================
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// =====================================
// HEALTH CHECK
// =====================================
app.get("/", (req, res) => {
  res.status(200).send("✅ Mind Mirror backend is running");
});

// =====================================
// AUTH ROUTES
// =====================================
app.use("/api/auth", authRoutes);

// =====================================
// JWT VERIFICATION MIDDLEWARE
// =====================================
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authorization token missing" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "DEV_SECRET_KEY"
    );

    // Preserve original behavior + enhance
    req.user = {
      user_id: String(decoded.id),
      email: decoded.email,
      role: decoded.role
    };

    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// =====================================
// SAVE USER ACTIVITY (NEW TABLE)
// =====================================
app.post("/api/activity", verifyToken, async (req, res) => {
  try {
    const {
      activity_type,
      value,
      hours,
      minutes,
      reps,
      distance_m,
      note,
      activity_date,
      activity_time
    } = req.body;

    if (!activity_type || !activity_date || !activity_time) {
      return res.status(400).json({
        message: "activity_type, activity_date, and activity_time are required"
      });
    }

    const sql = `
      INSERT INTO user_activities (
        user_id,
        activity_type,
        value,
        hours,
        minutes,
        reps,
        distance_m,
        note,
        activity_date,
        activity_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await db.query(sql, [
      req.user.user_id,
      activity_type,
      value ?? null,
      hours ?? null,
      minutes ?? null,
      reps ?? null,
      distance_m ?? null,
      note ?? null,
      activity_date,
      activity_time
    ]);

    res.status(201).json({ message: "Activity saved successfully" });
  } catch (err) {
    console.error("SAVE ACTIVITY ERROR:", err.message);
    res.status(500).json({ message: "Failed to save activity" });
  }
});

// =====================================
// GET USER ACTIVITIES (TIMELINE)
// =====================================
app.get("/api/activity", verifyToken, async (req, res) => {
  try {
    const sql = `
      SELECT *
      FROM user_activities
      WHERE user_id = ?
      ORDER BY activity_date DESC, activity_time DESC
    `;

    const rows = await db.query(sql, [req.user.user_id]);
    res.json(rows);
  } catch (err) {
    console.error("FETCH ACTIVITY ERROR:", err.message);
    res.status(500).json({ message: "Failed to fetch activities" });
  }
});

// =====================================
// GET MONTHLY SUMMARY (USER-SPECIFIC)
// =====================================
app.get("/api/activity/summary/month", verifyToken, async (req, res) => {
  try {
    const sql = `
      SELECT
        activity_type,
        AVG(value) AS avg_value,
        MIN(value) AS min_value,
        MAX(value) AS max_value
      FROM user_activities
      WHERE user_id = ?
        AND MONTH(activity_date) = MONTH(CURDATE())
        AND YEAR(activity_date) = YEAR(CURDATE())
      GROUP BY activity_type
    `;

    const rows = await db.query(sql, [req.user.user_id]);
    res.json(rows);
  } catch (err) {
    console.error("MONTHLY SUMMARY ERROR:", err.message);
    res.status(500).json({ message: "Failed to load summary" });
  }
});

// =====================================
// AI ANALYSIS (PRESERVED EXACTLY)
// =====================================
app.post("/api/analyze", verifyToken, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ message: "Text is required" });
    }

    const lmResponse = await fetch("http://127.0.0.1:1234/v1/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct-v0.3",
        prompt: `
You are an AI wellness reflection assistant.

OUTPUT FORMAT (STRICT):

Burnout Score: <1-100>
Burnout Risk: Low | Moderate | High

Reflection:
<1–2 short sentences>

Trend Insight:
<one short sentence>

Action of the Day:
<one simple action>

Suggestions:
- short point 1
- short point 2

User input:
${text}
        `,
        temperature: 0.4,
        max_tokens: 120
      })
    });

    if (!lmResponse.ok) {
      throw new Error("LM Studio not responding");
    }

    const data = await lmResponse.json();
    res.json(data);
  } catch (error) {
    console.error("AI ANALYSIS ERROR:", error.message);
    res.status(500).json({ message: "AI analysis failed" });
  }
});

// =====================================
// START SERVER
// =====================================
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});
