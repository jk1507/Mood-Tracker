const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.post("/ai", async (req, res) => {
  try {

    const originalMessages = req.body.messages || [];

    // Remove system role
    const cleanedMessages = originalMessages.filter(
      m => m.role === "user" || m.role === "assistant"
    );

    console.log("Cleaned messages:");
    console.log(cleanedMessages);

    const response = await fetch(
      "http://127.0.0.1:1234/v1/chat/completions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: req.body.model,
          messages: cleanedMessages,
          temperature: req.body.temperature || 0.7
        })
      }
    );

    const data = await response.json();

    console.log("LM Studio response:", data);

    res.status(response.status).json(data);

  } catch (error) {
    console.error("LM Studio error:", error);
    res.status(500).json({ error: "LM Studio not reachable" });
  }
});

app.listen(3000, () => {
  console.log("✅ AI proxy running at http://localhost:3000");
});