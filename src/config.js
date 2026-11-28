import "dotenv/config";

const required = [
  "GOOGLE_API_KEY",
  "X_CLIENT_ID",
  "X_REDIRECT_URI"
];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

export const config = {
  port: Number(process.env.PORT || 5000),
  baseUrl: process.env.BASE_URL || "http://localhost:5000",
  sessionSecret: process.env.SESSION_SECRET || "development-only-secret",
  googleApiKey: process.env.GOOGLE_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  x: {
    clientId: process.env.X_CLIENT_ID,
    clientSecret: process.env.X_CLIENT_SECRET || "",
    redirectUri: process.env.X_REDIRECT_URI
  }
};
