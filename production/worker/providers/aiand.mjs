import { callChatCompletion, parseJsonModelOutput } from "./openai-compatible.mjs";

export async function planWithAiAnd(candidates, request, env) {
  if (!env.AIAND_API_KEY || !env.AIAND_MODEL) {
    return { status: "not_configured", provider: "ai&", stops: [] };
  }

  const prompt = [
    "You are a Tokyo walking-route planner.",
    "Use only candidates whose verification status is verified or source-backed.",
    "Respect the requested time budget and never remove an anchor place.",
    "Return JSON only with {stop_ids,total_minutes,total_distance_km,rationale_ja}.",
    JSON.stringify({ request, candidates }),
  ].join("\n\n");

  try {
    const response = await callChatCompletion({
      baseUrl: env.AIAND_BASE_URL || "https://api.aiand.com/v1",
      apiKey: env.AIAND_API_KEY,
      model: env.AIAND_MODEL,
      messages: [{ role: "user", content: prompt }],
      responseFormat: { type: "json_object" },
    });
    const output = parseJsonModelOutput(response.text);
    return {
      status: "completed",
      provider: "ai&",
      model: env.AIAND_MODEL,
      request_id: response.request_id,
      usage: response.usage,
      stops: Array.isArray(output.stop_ids) ? output.stop_ids : [],
      total_minutes: Number(output.total_minutes) || null,
      total_distance_km: Number(output.total_distance_km) || null,
      rationale_ja: output.rationale_ja || "検証済みの情報をもとに、歩きやすい順番に整えました。",
    };
  } catch (error) {
    return {
      status: "error",
      provider: "ai&",
      error: error instanceof Error ? error.message : "ai& request failed",
      stops: [],
    };
  }
}
