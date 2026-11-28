import "dotenv/config";

const required = [
  "GOOGLE_API_KEY",
  "X_ACCESS_TOKEN"
];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

export const config = {
  port: Number(process.env.PORT || 5000),
  baseUrl: process.env.BASE_URL || "http://localhost:5000",
  googleApiKey: process.env.GOOGLE_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  x: {
    accessToken: process.env.X_ACCESS_TOKEN
  }
};
