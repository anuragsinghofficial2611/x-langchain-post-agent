import "dotenv/config";

if (!process.env.GOOGLE_API_KEY) throw new Error("Missing GOOGLE_API_KEY");

export const config = {
  port: Number(process.env.PORT || 5000),
  baseUrl: (process.env.BASE_URL || "http://localhost:5000").replace(/\/$/, ""),
  googleApiKey: process.env.GOOGLE_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  x: {
    clientId: process.env.X_CLIENT_ID || "",
    clientSecret: process.env.X_CLIENT_SECRET || "",
    callbackUrl: process.env.X_CALLBACK_URL || "http://localhost:5000/auth/x/callback",
    encryptionKey: process.env.TOKEN_ENCRYPTION_KEY || ""
  }
};
