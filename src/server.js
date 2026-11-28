import express from "express";
import crypto from "node:crypto";
import { config } from "./config.js";
import {
  buildAuthorizationUrl,
  createPkcePair,
  createState,
  exchangeCodeForToken
} from "./x/oauth.js";
import { runAgent } from "./agent/agent.js";

const app = express();

app.use(express.json());
app.use(express.static("public"));

const sessions = new Map();
const oauthRequests = new Map();

function getSessionId(req, res) {
  let sessionId = req.headers["x-session-id"];

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    res.setHeader("x-session-id", sessionId);
  }

  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, {
      xConnection: null
    });
  }

  return sessionId;
}

app.get("/auth/x", (req, res) => {
  const sessionId = getSessionId(req, res);
  const state = createState();
  const { codeVerifier, codeChallenge } = createPkcePair();

  oauthRequests.set(state, {
    sessionId,
    codeVerifier,
    createdAt: Date.now()
  });

  const authorizationUrl = buildAuthorizationUrl(
    state,
    codeChallenge
  );

  res.redirect(authorizationUrl);
});

app.get("/auth/x/callback", async (req, res) => {
  const { code, state, error, error_description: errorDescription } = req.query;

  if (error) {
    return res.status(400).send(
      `X authorization failed: ${errorDescription || error}`
    );
  }

  if (!code || !state) {
    return res.status(400).send("Missing OAuth code or state.");
  }

  const oauthRequest = oauthRequests.get(state);

  if (!oauthRequest) {
    return res.status(400).send("Invalid or expired OAuth state.");
  }

  oauthRequests.delete(state);

  if (Date.now() - oauthRequest.createdAt > 10 * 60 * 1000) {
    return res.status(400).send("OAuth request expired.");
  }

  try {
    const token = await exchangeCodeForToken(
      code,
      oauthRequest.codeVerifier
    );

    const session = sessions.get(oauthRequest.sessionId);

    if (!session) {
      return res.status(400).send("Session no longer exists.");
    }

    session.xConnection = {
      accessToken: token.access_token,
      refreshToken: token.refresh_token || null,
      expiresIn: token.expires_in || null,
      connectedAt: new Date().toISOString()
    };

    res.setHeader("x-session-id", oauthRequest.sessionId);

    return res.redirect(
      `/?connected=1&sessionId=${encodeURIComponent(
        oauthRequest.sessionId
      )}`
    );
  } catch (error) {
    console.error(error);
    return res.status(500).send("Could not complete X OAuth.");
  }
});

app.get("/api/auth/status", (req, res) => {
  const sessionId = req.headers["x-session-id"];

  if (!sessionId || !sessions.has(sessionId)) {
    return res.json({ connected: false });
  }

  const connection = sessions.get(sessionId).xConnection;

  return res.json({
    connected: Boolean(connection?.accessToken)
  });
});

app.post("/api/agent", async (req, res) => {
  const sessionId = getSessionId(req, res);
  const message = String(req.body?.message || "").trim();

  if (!message) {
    return res.status(400).json({
      error: "message is required"
    });
  }

  try {
    const result = await runAgent({
      message,
      getConnection: () => sessions.get(sessionId)?.xConnection
    });

    return res.json({ result });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: error.message || "Agent request failed."
    });
  }
});

app.post("/api/logout", (req, res) => {
  const sessionId = req.headers["x-session-id"];

  if (sessionId) {
    sessions.delete(sessionId);
  }

  return res.json({ success: true });
});

app.listen(config.port, () => {
  console.log(`X LangChain agent running at ${config.baseUrl}`);
});
