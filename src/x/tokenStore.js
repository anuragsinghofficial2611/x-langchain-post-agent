import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { dirname } from "node:path";
import { config } from "../config.js";

const tokenPath = new URL("../../.data/x-oauth-token.enc", import.meta.url);

function encryptionKey() {
  const value = config.x.encryptionKey;
  if (!/^[a-f0-9]{64}$/i.test(value)) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be exactly 64 hexadecimal characters.");
  }
  return Buffer.from(value, "hex");
}

export async function saveTokens(tokens) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(tokens), "utf8"),
    cipher.final()
  ]);
  const payload = {
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: encrypted.toString("base64")
  };
  const path = tokenPath.pathname;
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, JSON.stringify(payload), { mode: 0o600 });
}

export async function readTokens() {
  try {
    const payload = JSON.parse(await readFile(tokenPath, "utf8"));
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(payload.iv, "base64")
    );
    decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(payload.data, "base64")),
      decipher.final()
    ]).toString("utf8");
    return JSON.parse(plaintext);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error("Unable to decrypt saved X credentials. Check TOKEN_ENCRYPTION_KEY.");
  }
}

export async function clearTokens() {
  try {
    await unlink(tokenPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
