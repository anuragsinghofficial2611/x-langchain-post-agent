# X LangChain Post Agent

A simple **private, backend-only X posting agent** built with **LangChain**.

This project is intentionally designed for one configured X account. It does not implement user login, application sessions, OAuth onboarding, or a multi-user connection flow.

## Rules of this project

- LangChain only
- No LangGraph
- Backend performs the X API request
- The X access token stays on the backend
- No application sessions
- No user login
- No OAuth redirect/callback flow
- LangChain tool calling is handled with a small manual loop

## Architecture

```
User
  |
  | message
  v
Express backend
  |
  v
LangChain agent
  |
  | tool call
  v
create_x_post
  |
  | X_ACCESS_TOKEN
  v
POST https://api.x.com/2/tweets
  |
  v
X
```

The browser is only an optional interface for sending a message to the backend. It never receives the X access token and it never talks directly to the X API.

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

## 2. Configure environment variables

Copy:

```text
.env.example
```

to:

```text
.env
```

Set:

```env
GOOGLE_API_KEY=your-gemini-api-key
X_ACCESS_TOKEN=your-x-api-access-token
```

The X access token is a credential for the X account that this private agent will operate.

Keep it only on the backend. Never put it in frontend code, localStorage, or a public repository.

## 3. Run

```bash
npm run dev
```

You can use the browser interface:

```text
http://localhost:5000
```

Or call the backend directly:

```http
POST /api/agent
Content-Type: application/json

{
  "message": "Post this on X: Hello from my LangChain agent."
}
```

## 4. How posting works

Suppose the user sends:

```text
Post this on X: Building a backend-only AI agent with LangChain.
```

The flow is:

```
User message
    |
    v
Gemini + LangChain
    |
    | decides to call the tool
    v
create_x_post
    |
    v
xApi.js
    |
    | Authorization: Bearer X_ACCESS_TOKEN
    v
POST https://api.x.com/2/tweets
    |
    v
X
    |
    v
ToolMessage
    |
    v
Gemini
    |
    v
Final response
```

There is no OAuth redirect and no application session in this flow.

## 5. X credential

This project expects an X API access token to already be available to the private backend.

The code does not automate X website login or attempt to obtain credentials by pretending to be the user.

Once the backend has the appropriate X access token, every post is made programmatically:

```http
Authorization: Bearer <X_ACCESS_TOKEN>
```

## Security

Never commit:

```text
.env
X_ACCESS_TOKEN
GOOGLE_API_KEY
```

The included `.gitignore` prevents `.env` from being committed.

## API

### Agent

```http
POST /api/agent
Content-Type: application/json

{
  "message": "Post this on X: Hello from my LangChain agent."
}
```

There are no authentication/session endpoints because this is a private single-user application.

## Important limitation

The configured `X_ACCESS_TOKEN` belongs to the one X account this private agent controls.

If this application is later turned into a multi-user/public service, then each user's authorization and token storage would need a proper OAuth and account-management architecture.

There is **no LangGraph** in this project.
