import { createHash, randomBytes } from "node:crypto";
import { config } from "../config.js";
import { clearTokens, readTokens, saveTokens } from "./tokenStore.js";

const AUTHORIZE_URL = "https://twitter.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";
const API_BASE = "https://api.x.com/2";
const SCOPES = ["tweet.read", "tweet.write", "users.read", "offline.access"];
const pendingStates = new Map();

function base64url(buffer) {
  return buffer.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function requireOAuthConfig() {
  if (!config.x.clientId) throw new Error("Missing X_CLIENT_ID.");
  if (!config.x.callbackUrl) throw new Error("Missing X_CALLBACK_URL.");
}

export function createAuthorizationUrl() {
  requireOAuthConfig();
  const state = base64url(randomBytes(32));
  const verifier = base64url(randomBytes(48));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  pendingStates.set(state, { verifier, createdAt: Date.now() });
  for (const [key, value] of pendingStates) {
    if (Date.now() - value.createdAt > 600000) pendingStates.delete(key);
  }
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: "code", client_id: config.x.clientId, redirect_uri: config.x.callbackUrl,
    scope: SCOPES.join(" "), state, code_challenge: challenge, code_challenge_method: "S256"
  }).toString();
  return url.toString();
}

async function tokenRequest(params) {
  const headers = { "Content-Type": "application/x-www-form-urlencoded" };
  const body = new URLSearchParams({ ...params, ...(config.x.clientSecret ? {} : { client_id: config.x.clientId }) });
  if (config.x.clientSecret) {
    headers.Authorization = "Basic " + Buffer.from(config.x.clientId + ":" + config.x.clientSecret).toString("base64");
  }
  const response = await fetch(TOKEN_URL, { method: "POST", headers, body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("X token request failed (" + response.status + "): " + JSON.stringify(data));
  return data;
}

async function fetchProfile(accessToken) {
  const response = await fetch(API_BASE + "/users/me", { headers: { Authorization: "Bearer " + accessToken } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Could not read X account profile (" + response.status + "): " + JSON.stringify(data));
  return data.data;
}

export async function exchangeAuthorizationCode(code, state) {
  requireOAuthConfig();
  if (!code || !state) throw new Error("Missing OAuth code or state.");
  const pending = pendingStates.get(state);
  pendingStates.delete(state);
  if (!pending || Date.now() - pending.createdAt > 600000) throw new Error("OAuth state is invalid or expired. Please connect again.");
  const tokens = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: config.x.callbackUrl, code_verifier: pending.verifier });
  const account = await fetchProfile(tokens.access_token);
  await saveTokens({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token || null, expiresAt: Date.now() + Number(tokens.expires_in || 7200) * 1000, account });
  return account;
}

export async function getValidAccessToken() {
  const tokens = await readTokens();
  if (!tokens) return null;
  if (tokens.expiresAt > Date.now() + 60000) return tokens.accessToken;
  if (!tokens.refreshToken) { await clearTokens(); return null; }
  const refreshed = await tokenRequest({ grant_type: "refresh_token", refresh_token: tokens.refreshToken });
  await saveTokens({ ...tokens, accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token || tokens.refreshToken, expiresAt: Date.now() + Number(refreshed.expires_in || 7200) * 1000 });
  return refreshed.access_token;
}

export async function getXAccount() {
  const tokens = await readTokens();
  return tokens?.account || null;
}

export async function disconnectX() { await clearTokens(); }
