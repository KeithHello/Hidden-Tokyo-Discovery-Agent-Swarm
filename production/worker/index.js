import { partnerHealth, runDiscovery } from "./orchestrator.mjs";

const runs = new Map();

function corsHeaders(request) {
  const origin = request.headers.get("origin");
  return {
    "access-control-allow-origin": origin || "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    vary: "Origin",
  };
}

function json(request, payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders(request), "content-type": "application/json; charset=utf-8" },
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function sanitizeRequest(input) {
  return {
    area: String(input.area || "kichijoji").slice(0, 60),
    duration_minutes: Math.min(180, Math.max(30, Number(input.duration_minutes) || 90)),
    mood: String(input.mood || "quiet").slice(0, 40),
    anchor_place_id: input.anchor_place_id ? String(input.anchor_place_id).slice(0, 80) : null,
  };
}

async function api(request, env, ctx) {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request) });

  if (url.pathname === "/api/health" && request.method === "GET") {
    return json(request, { ok: true, service: "hidden-tokyo-production", time: new Date().toISOString() });
  }

  if (url.pathname === "/api/partner-health" && request.method === "GET") {
    return json(request, { partners: partnerHealth(env) });
  }

  if (url.pathname === "/api/discover" && request.method === "POST") {
    const runId = `scan_${Date.now().toString(36)}`;
    const input = sanitizeRequest(await readJson(request));
    runs.set(runId, { run_id: runId, status: "queued", request: input, created_at: new Date().toISOString() });
    const task = runDiscovery(env, input, { runId })
      .then((result) => runs.set(runId, result))
      .catch((error) => runs.set(runId, {
        run_id: runId,
        status: "failed",
        request: input,
        error: error instanceof Error ? error.message : "run failed",
        completed_at: new Date().toISOString(),
      }));
    if (ctx?.waitUntil) ctx.waitUntil(task);
    else await task;
    return json(request, { run_id: runId, status: "collecting" }, 202);
  }

  const runMatch = url.pathname.match(/^\/api\/runs\/([^/]+)$/);
  if (runMatch && request.method === "GET") {
    const run = runs.get(runMatch[1]);
    return run ? json(request, run) : json(request, { error: "run_not_found" }, 404);
  }

  return null;
}

export default {
  async fetch(request, env, ctx) {
    const apiResponse = request.url.includes("/api/") || request.method === "OPTIONS"
      ? await api(request, env, ctx)
      : null;
    if (apiResponse) return apiResponse;
    if (request.url.includes("/api/")) return json(request, { error: "not_found" }, 404);

    const response = await env.ASSETS.fetch(request);
    const acceptsHtml = request.headers.get("accept")?.includes("text/html");
    if (response.status !== 404 || !acceptsHtml || !["GET", "HEAD"].includes(request.method)) return response;

    const indexUrl = new URL(request.url);
    indexUrl.pathname = "/index.html";
    indexUrl.search = "";
    return env.ASSETS.fetch(new Request(indexUrl, request));
  },
};
