const TWEETS_URL = "https://api.x.com/2/tweets";

export async function createPost(accessToken, text) {
  const response = await fetch(TWEETS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text })
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      `X post failed: ${response.status} ${JSON.stringify(data)}`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}
