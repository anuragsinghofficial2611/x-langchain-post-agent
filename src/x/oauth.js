import crypto from "node:crypto";
import { config } from "../config.js";

const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";

const scopes = [
  "tweet.read",
  "tweet.write",
  "users.read",
  "offline.access"
];

function base64Url(buffer) {
  return buffer
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\\+/g, "-")
    .replace(/\\//g, "_");
}

export function createPkcePair() {
  const verifier = base64Url(crypto.randomBytes(32));
  const challenge = base64Url(
    crypto.createHash("sha256").update(verifier).digest()
  );

  return {
    codeVerifier: verifier,
    codeChallenge: challenge
  };
}

export function createState() {
  return base64Url(crypto.randomBytes(32));
}

export function buildAuthorizationUrl(state, codeChallenge) {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.x.clientId,
    redirect_uri: config.x.redirectUri,
    scope: scopes.join(" "),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256"
  });

  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export async function exchangeCodeForToken(code, codeVerifier) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.x.redirectUri,
    code_verifier: codeVerifier,
    client_id: config.x.clientId
  });

  const headers = {
    "Content-Type": "application/x-www-form-urlencoded"
  };

  if (config.x.clientSecret) {
    const basic = Buffer.from(
      `${config.x.clientId}:${config.x.clientSecret}`
    ).toString("base64");

    headers.Authorization = `Basic ${basic}`;
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers,
    body
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `X token exchange failed: ${response.status} ${JSON.stringify(data)}`
    );
  }

  return data;
}

export async function refreshAccessToken(refreshToken) {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: config.x.clientId
  });

  const headers = {
    "Content-Type": "application/x-www-form-urlencoded"
  };

  if (config.x.clientSecret) {
    const basic = Buffer.from(
      `${config.x.clientId}:${config.x.clientSecret}`
    ).toString("base64");

    headers.Authorization = `Basic ${basic}`;
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers,
    body
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `X token refresh failed: ${response.status} ${JSON.stringify(data)}`
    );
  }

  return data;
}
