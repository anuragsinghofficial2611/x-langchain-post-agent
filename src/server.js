import express from "express";
import { config } from "./config.js";
import { runAgent } from "./agent/agent.js";
import { createAuthorizationUrl, exchangeAuthorizationCode, getXAccount, disconnectX } from "./x/xOAuth.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.get("/auth/x/start", (req, res) => {
  try { res.redirect(createAuthorizationUrl()); }
  catch (error) { res.status(500).send(error.message); }
});

app.get("/auth/x/callback", async (req, res) => {
  const { code, state, error, error_description } = req.query;
  if (error) return res.redirect("/?x_error=" + encodeURIComponent(error_description || error));
  try {
    await exchangeAuthorizationCode(String(code || ""), String(state || ""));
    res.redirect("/?x_connected=1");
  } catch (err) {
    console.error("X OAuth callback:", err);
    res.redirect("/?x_error=" + encodeURIComponent(err.message));
  }
});

app.get("/api/x/status", async (req, res) => {
  try {
    const account = await getXAccount();
    res.json({ connected: Boolean(account), account });
  } catch (error) {
    console.error("X status:", error);
    res.status(500).json({ error: "Could not check X connection." });
  }
});

app.post("/api/x/disconnect", async (req, res) => {
  try {
    await disconnectX();
    res.json({ connected: false });
  } catch (error) {
    res.status(500).json({ error: "Could not disconnect X." });
  }
});

app.post("/api/agent", async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (!message) return res.status(400).json({ error: "message is required" });
  try {
    const result = await runAgent({ message });
    res.json({ result });
  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({ error: error.message || "Agent request failed." });
  }
});

app.listen(config.port, () => console.log(`X LangChain agent running at ${config.baseUrl}`));
