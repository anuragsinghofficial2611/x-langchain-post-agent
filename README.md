# X LangChain Post Agent

A private, single-account X posting agent built with Express, LangChain and Gemini. The frontend is served from `public/`; OAuth, token storage, agent execution and X API calls run on the backend.

## Features
- OAuth 2.0 Authorization Code Flow with PKCE and state validation.
- Access and refresh tokens are encrypted at rest using AES-256-GCM.
- Automatic access-token refresh.
- Frontend connection status, connect and disconnect controls.
- LangChain tool calling through `create_x_post`; no LangGraph.
- Draft requests do not publish; publishing requires an explicit user instruction.

## Requirements
- Node.js 22+
- X Developer App with OAuth 2.0 enabled and callback URL registered.
- X API access with `tweet.read`, `tweet.write`, `users.read`, and `offline.access` scopes.
- Gemini API key.

## Setup

Install packages:
```bash
npm install
```

Copy `.env.example` to `.env` and set the values:
```env
PORT=5000
BASE_URL=http://localhost:5000
GOOGLE_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
X_CLIENT_ID=your-x-oauth2-client-id
X_CLIENT_SECRET=your-client-secret
X_CALLBACK_URL=http://localhost:5000/auth/x/callback
TOKEN_ENCRYPTION_KEY=64_hex_characters
```

Generate a 32-byte encryption key once:
```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Leave `X_CLIENT_SECRET` empty for a public OAuth client; provide it for a confidential Web App. Keep the encryption key stable and private. If you lose/change it after connecting, the saved token file cannot be decrypted and you must reconnect.

In the X Developer Portal, enable OAuth 2.0, configure the app type and required scopes, and register the exact callback URL. The callback URL must match `X_CALLBACK_URL` exactly.

Start the server:
```bash
npm run dev
```

Open http://localhost:5000, click **Connect X**, and approve the requested access. The backend exchanges the authorization code and saves encrypted tokens in `.data/x-oauth-token.enc`.

## Request flow
1. The browser opens `GET /auth/x/start`.
2. The backend creates a random state and PKCE verifier/challenge, then redirects to X.
3. X redirects to `GET /auth/x/callback`.
4. The backend validates state, exchanges the code and retrieves the authorized X profile.
5. The backend encrypts and stores credentials locally.
6. LangChain invokes `create_x_post` when the user explicitly requests publishing.
7. The backend calls `POST https://api.x.com/2/tweets` with the user-context access token.

The browser never receives OAuth tokens and does not call the X API directly. This is a single-account private app; it does not implement app-level user login or sessions.

## Backend endpoints
- `GET /auth/x/start` — begin OAuth authorization.
- `GET /auth/x/callback` — OAuth callback.
- `GET /api/x/status` — return connection state and account metadata, never tokens.
- `POST /api/x/disconnect` — delete locally stored credentials.
- `POST /api/agent` — run the LangChain agent with `{ "message": "..." }`.

Disconnect deletes the local token file; it does not revoke the grant at X. To revoke the application grant itself, remove it from the connected-app settings in your X account.

## Security and deployment notes
- Use HTTPS in production and set `BASE_URL` and `X_CALLBACK_URL` to the deployed origin.
- Keep `.env`, the encryption key and `.data/` private; `.data/` contains encrypted OAuth credentials.
- Persist `.data/` on a private volume. Back it up securely.
- OAuth state is held in process memory, so the callback must reach the same running server instance that initiated authorization.
- This is a private single-user implementation, not a hardened public multi-tenant service. Before public exposure, add application authentication, CSRF/origin protections, rate limiting and managed secret storage.

## Structure
```text
src/
  agent/agent.js
  tools/xPostTool.js
  x/tokenStore.js
  x/xOAuth.js
  x/xApi.js
  config.js
  server.js
public/index.html
```

No LangGraph is used.
