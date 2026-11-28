# X LangChain Post Agent

A simple backend-only X posting agent built with **LangChain**.

## Rules of this project

- LangChain only
- No LangGraph
- Backend performs the X API request
- X access tokens are never sent to the frontend
- OAuth 2.0 Authorization Code + PKCE
- X post request uses `Authorization: Bearer <access_token>`
- LangChain tool calling is handled with a small manual loop

## Architecture

```
Browser
   |
   | GET /auth/x
   v
Express backend
   |
   | OAuth 2.0 + PKCE
   v
X authorization
   |
   | authorization code
   v
Express callback
   |
   | exchange code
   v
X access token
   |
   | stored server-side in memory
   v
POST /api/agent
   |
   v
LangChain model.bindTools([create_x_post])
   |
   | tool call
   v
create_x_post
   |
   v
POST https://api.x.com/2/tweets
   |
   | Authorization: Bearer <access_token>
   v
X
```

## Folder structure

```
x-langchain-post-agent/
├── src/
│   ├── server.js
│   ├── config.js
│   ├── agent/
│   │   └── agent.js
│   ├── tools/
│   │   └── xPostTool.js
│   └── x/
│       ├── oauth.js
│       └── xApi.js
├── public/
│   └── index.html
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 1. Install

Requires Node.js 22+.

```bash
npm install
```

## 2. Create your environment file

Copy:

```text
.env.example
```

to:

```text
.env
```

Then set your values.

You need a Gemini API key for the LangChain model and an X OAuth 2.0 application.

## 3. Configure X OAuth

In your X developer application, configure the callback/redirect URI to exactly:

```text
http://localhost:5000/auth/x/callback
```

The application must allow these scopes:

```text
tweet.read tweet.write users.read offline.access
```

Set:

```text
X_CLIENT_ID=...
X_CLIENT_SECRET=...
X_REDIRECT_URI=http://localhost:5000/auth/x/callback
```

If your X application is configured as a public PKCE client, leave `X_CLIENT_SECRET` empty.

## 4. Run

```bash
npm run dev
```

Open:

```text
http://localhost:5000
```

## 5. Connect X

Click **Connect X**.

The backend:

1. Generates OAuth state.
2. Generates a PKCE verifier/challenge.
3. Redirects to X.
4. Receives the authorization code.
5. Exchanges the code for an access token.
6. Stores the token in server-side memory.
7. Never sends the access token to the browser.

## 6. Ask the agent to post

For example:

```text
Post this on X: Building a backend-only AI agent with LangChain.
```

The flow is:

```
User message
    ↓
Gemini + LangChain tools
    ↓
create_x_post tool call
    ↓
X API
    ↓
ToolMessage
    ↓
Gemini
    ↓
Final response
```

There is **no LangGraph** in this project.

## Important limitation

This version intentionally uses an in-memory `Map` for sessions and OAuth state so the architecture stays simple.

That means:

- restarting the server removes connected X accounts;
- this is not production persistence;
- multiple backend instances will not share sessions.

For a production version, replace the Maps with Redis/database-backed sessions and encrypted token storage.

## Security

Never commit:

```text
.env
X_CLIENT_SECRET
GOOGLE_API_KEY
X access tokens
```

The included `.gitignore` prevents `.env` from being committed.

## API

### Start OAuth

```http
GET /auth/x
```

### Agent

```http
POST /api/agent
Content-Type: application/json
x-session-id: <session-id>

{
  "message": "Post this on X: Hello from my LangChain agent."
}
```

### Connection status

```http
GET /api/auth/status
x-session-id: <session-id>
```

### Logout

```http
POST /api/logout
x-session-id: <session-id>
```
