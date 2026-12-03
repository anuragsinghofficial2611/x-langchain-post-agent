import { getValidAccessToken } from "./xOAuth.js";

export async function createPost(text) {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    const error = new Error("Connect your X account before publishing.");
    error.status = 401;
    throw error;
  }

  const response = await fetch("https://api.x.com/2/tweets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text })
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(`X post failed: ${response.status} ${JSON.stringify(data)}`);
    error.status = response.status;
    throw error;
  }
  return data;
}
