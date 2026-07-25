import { callChatCompletion, parseJsonModelOutput } from "./openai-compatible.mjs";

export async function extractWithQwen(signals, env) {
  if (!env.DASHSCOPE_API_KEY) {
    return { status: "not_configured", provider: "Qwen Cloud", candidates: [] };
  }

  const prompt = [
    "You extract structured place signals from Japanese public web pages.",
    "Return JSON only with {candidates:[...]}. Do not invent facts.",
    "Each candidate may include name, category, summary_ja, opening_hours, expires_at, cultural_tags, source_ids.",
    JSON.stringify(signals.map((signal) => ({
      source_id: signal.source.id,
      source_url: signal.source.url,
      title: signal.title,
      excerpt: signal.excerpt,
    }))),
  ].join("\n\n");

  try {
    const response = await callChatCompletion({
      baseUrl: env.QWEN_BASE_URL || "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
      apiKey: env.DASHSCOPE_API_KEY,
      model: env.QWEN_MODEL || "qwen3.7-plus",
      messages: [{ role: "user", content: prompt }],
      responseFormat: { type: "json_object" },
    });
    const output = parseJsonModelOutput(response.text);
    return {
      status: "completed",
      provider: "Qwen Cloud",
      model: env.QWEN_MODEL || "qwen3.7-plus",
      request_id: response.request_id,
      usage: response.usage,
      candidates: Array.isArray(output.candidates) ? output.candidates : [],
    };
  } catch (error) {
    return {
      status: "error",
      provider: "Qwen Cloud",
      error: error instanceof Error ? error.message : "Qwen request failed",
      candidates: [],
    };
  }
}
