import { callChatCompletion, parseJsonModelOutput } from "./openai-compatible.mjs";

export async function verifyWithGmi(candidates, signals, env) {
  if (!env.GMI_API_KEY || !env.GMI_MODEL) {
    return { status: "not_configured", provider: "GMI Cloud", verifications: [] };
  }

  const prompt = [
    "You are an independent fact verifier.",
    "Compare each candidate only against the supplied source evidence.",
    "Return JSON only with {verifications:[{candidate_id,status,confidence,field_checks,conflicts}]}.",
    "Use verified, uncertain, or contradicted. Never fill missing facts from memory.",
    JSON.stringify({ candidates, signals: signals.map((signal) => ({ source_id: signal.source.id, excerpt: signal.excerpt })) }),
  ].join("\n\n");

  try {
    const response = await callChatCompletion({
      baseUrl: env.GMI_BASE_URL || "https://api.gmi-serving.com/v1",
      apiKey: env.GMI_API_KEY,
      model: env.GMI_MODEL,
      messages: [{ role: "user", content: prompt }],
      responseFormat: { type: "json_object" },
    });
    const output = parseJsonModelOutput(response.text);
    return {
      status: "completed",
      provider: "GMI Cloud",
      model: env.GMI_MODEL,
      request_id: response.request_id,
      usage: response.usage,
      verifications: Array.isArray(output.verifications) ? output.verifications : [],
    };
  } catch (error) {
    return {
      status: "error",
      provider: "GMI Cloud",
      error: error instanceof Error ? error.message : "GMI request failed",
      verifications: [],
    };
  }
}
