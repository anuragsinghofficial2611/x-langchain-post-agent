import express from "express";
import { config } from "./config.js";
import { runAgent } from "./agent/agent.js";

const app = express();

app.use(express.json());
app.use(express.static("public"));

app.post("/api/agent", async (req, res) => {
  const message = String(req.body?.message || "").trim();

  if (!message) {
    return res.status(400).json({
      error: "message is required"
    });
  }

  try {
    const result = await runAgent({ message });

    return res.json({ result });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: error.message || "Agent request failed."
    });
  }
});

app.listen(config.port, () => {
  console.log(`X LangChain agent running at ${config.baseUrl}`);
});
