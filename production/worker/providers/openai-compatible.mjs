function trimBaseUrl(baseUrl) {
  return String(baseUrl || "").replace(/\/+$/, "");
}

function contentToText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => part?.text || part?.content || "").join("\n");
  }
  return "";
}

export async function callChatCompletion({
  baseUrl,
  apiKey,
  model,
  messages,
  responseFormat,
  timeoutMs = 10000,
  fetchImpl = fetch,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(`${trimBaseUrl(baseUrl)}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.1,
        ...(responseFormat ? { response_format: responseFormat } : {}),
      }),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(`${response.status}: ${payload?.error?.message || "model request failed"}`);
    }
    return {
      text: contentToText(payload?.choices?.[0]?.message?.content),
      request_id: response.headers.get("x-request-id") || response.headers.get("request-id") || null,
      usage: payload.usage || null,
      raw: payload,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function parseJsonModelOutput(text) {
  const cleaned = String(text || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

export function providerConfig(env, { key, baseUrl, model }) {
  return {
    configured: Boolean(env[key]),
    baseUrl: env[baseUrl] || "",
    model: env[model] || "",
  };
}
