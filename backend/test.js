console.log("RUNNING NEW TEST FILE");

async function runTest() {
  const url = "http://127.0.0.1:1234/v1/chat/completions";

  const payload = {
    model: "mistralai/mistral-7b-instruct-v0.3",
    messages: [
      {
        role: "user",
        content: "You are a helpful assistant like ChatGPT. Say hello in one line."
      }
    ]
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    console.log("RAW RESPONSE:");
    console.log(data);

    if (!Array.isArray(data.choices) || data.choices.length === 0) {
      console.error("No AI response returned");
      return;
    }

    console.log("AI RESPONSE:");
    console.log(data.choices[0].message.content);

  } catch (err) {
    console.error("REQUEST FAILED:", err);
  }
}

runTest();
