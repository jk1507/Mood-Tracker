// ================================
// IMPORTS
// ================================
const express = require("express");
const cors = require("cors");
const db = require("./db");

// ================================
// APP SETUP
// ================================
const app = express();
app.use(cors());
app.use(express.json());

// ================================
// HEALTH CHECK
// ================================
app.get("/", (req, res) => {
  res.send("Backend running ✅");
});

// ================================
// SAVE ACTIVITY
// ================================
app.post("/activity", (req, res) => {
  const { user_id, type, value, note, time } = req.body;

  if (!user_id || !type || value === undefined || !time) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const sql = `
    INSERT INTO activities (user_id, type, value, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sql, [user_id, type, value, note || null, time], (err, result) => {
    if (err) {
      console.error("DB insert error:", err);
      return res.status(500).json({ error: "Failed to save activity" });
    }

    res.json({
      message: "Saved to DB",
      activity_id: result.insertId
    });
  });
});

// ================================
// GET ACTIVITIES
// ================================
app.get("/activity/:user_id", (req, res) => {
  const { user_id } = req.params;

  const sql = `
    SELECT *
    FROM activities
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;

  db.query(sql, [user_id], (err, results) => {
    if (err) {
      console.error("DB fetch error:", err);
      return res.status(500).json({ error: "Failed to fetch activities" });
    }

    res.json(results);
  });
});

// ================================
// AI ANALYSIS → LM STUDIO
// ================================
app.post("/analyze", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    const lmResponse = await fetch("http://127.0.0.1:1234/v1/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct-v0.3:2",
        prompt: `
You are an AI wellness reflection assistant.

CRITICAL RULES:
- Each section MUST start on a new line
- NEVER combine sections in the same line
- NEVER repeat the same section twice
- ALWAYS include all sections
- Do NOT use emojis
- Do NOT write everything in one paragraph

OUTPUT FORMAT (LINE-BY-LINE, STRICT):

Burnout Score: <number between 1 and 100>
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
`

,
        temperature: 0.4,
        max_tokens: 100
      })
    });

    if (!lmResponse.ok) {
      throw new Error("LM Studio not responding");
    }

    const data = await lmResponse.json();
    res.json(data);

  } catch (err) {
    console.error("AI error:", err);
    res.status(500).json({ error: "AI engine failed" });
  }
});

// ================================
// START SERVER
// ================================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});
