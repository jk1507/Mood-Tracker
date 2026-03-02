const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const db = require("../db"); // use db.query helper

const router = express.Router();

/* =====================================================
   SIGNUP
===================================================== */
router.post("/signup", async (req, res) => {
  try {
    const {
      full_name,
      username,
      email,
      password,
      face_embedding,
      face_image
    } = req.body;

    if (
      !full_name ||
      !username ||
      !email ||
      !password ||
      !face_embedding ||
      !face_image
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!Array.isArray(face_embedding) || face_embedding.length === 0) {
      return res.status(400).json({ message: "Invalid face embedding" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user_id = crypto.randomUUID();
    const embeddingString = JSON.stringify(face_embedding);

    const sql = `
      INSERT INTO user_data
      (user_id, full_name, username, email, password_hash, face_embedding, face_image)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    await db.query(sql, [
      user_id,
      full_name,
      username,
      email,
      password_hash,
      embeddingString,
      face_image
    ]);

    res.status(201).json({
      message: "User registered successfully",
      user_id
    });
  } catch (err) {
    console.error("SIGNUP ERROR:", err.message);

    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(400)
        .json({ message: "Username or email already exists" });
    }

    res.status(500).json({ message: "Signup failed" });
  }
});

/* =====================================================
   FACE LOGIN
===================================================== */
router.post("/face-login", async (req, res) => {
  try {
    const { face_embedding } = req.body;

    if (!face_embedding || !Array.isArray(face_embedding)) {
      return res.status(400).json({ message: "Face data invalid" });
    }

    const users = await db.query(
      "SELECT user_id, email, face_embedding FROM user_data WHERE face_embedding IS NOT NULL"
    );

    if (!users.length) {
      return res.status(401).json({ message: "No registered faces found" });
    }

    let bestMatch = null;
    let lowestDistance = Infinity;

    for (const user of users) {
  try {
    const stored = user.face_embedding;

    console.log("Checking user:", user.email);
    console.log("Stored length:", stored.length);
    console.log("Incoming length:", face_embedding.length);

    if (!Array.isArray(stored) || stored.length !== face_embedding.length) {
      console.log("Length mismatch. Skipping...");
      continue;
    }

    const distance = Math.sqrt(
      stored.reduce((sum, val, i) => {
        const diff = val - face_embedding[i];
        return sum + diff * diff;
      }, 0)
    );

    console.log("Distance:", distance);

    if (distance < lowestDistance) {
      lowestDistance = distance;
      bestMatch = user;
    }
  } catch (err) {
    console.log("JSON parse error for:", user.email);
    console.log("Stored value:", user.face_embedding);
    continue;
  }
}

    const FACE_THRESHOLD = 0.6;

    if (!bestMatch || lowestDistance > FACE_THRESHOLD) {
      return res.status(401).json({
        message: "Face not recognized",
        distance: lowestDistance
      });
    }

    const token = jwt.sign(
      {
        id: bestMatch.user_id,
        email: bestMatch.email
      },
      process.env.JWT_SECRET || "DEV_SECRET_KEY",
      { expiresIn: "24h" }
    );

    res.json({
      token,
      message: "Face login successful",
      distance: lowestDistance.toFixed(4)
    });
  } catch (err) {
    console.error("FACE LOGIN ERROR:", err.message);
    res.status(500).json({ message: "Face login failed" });
  }
});

/* =====================================================
   PASSWORD LOGIN
===================================================== */
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Username and password required" });
    }

    const rows = await db.query(
      "SELECT user_id, email, password_hash FROM user_data WHERE username = ?",
      [username]
    );

    if (!rows.length) {
      return res.status(401).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, rows[0].password_hash);
    if (!match) {
      return res.status(401).json({ message: "Wrong password" });
    }

    const token = jwt.sign(
      {
        id: rows[0].user_id,
        email: rows[0].email
      },
      process.env.JWT_SECRET || "DEV_SECRET_KEY",
      { expiresIn: "24h" }
    );

    res.json({
      token,
      message: "Login successful"
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err.message);
    res.status(500).json({ message: "Login error" });
  }
});

module.exports = router;
