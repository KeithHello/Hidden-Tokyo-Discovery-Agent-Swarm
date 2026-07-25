import { fetchPublicSource, DEFAULT_SOURCES, sourceHealth } from "./sources.mjs";
import { collectWithDaytona, daytonaConfigured } from "./providers/daytona.mjs";
import { extractWithQwen } from "./providers/qwen.mjs";
import { verifyWithGmi } from "./providers/gmi.mjs";
import { planWithAiAnd } from "./providers/aiand.mjs";
import { submitNosanaJob } from "./providers/nosana.mjs";

const CANDIDATE_CATALOG = [
  {
    id: "inokashira-park",
    name: "井の頭恩賜公園",
    category: "walk",
    summary_ja: "水辺と木陰をつなぎ、街の速度を少し落とせる東京の余白。",
    opening_hours: "常時開園（一部施設を除く）",
    cultural_tags: ["水辺", "日常の東京", "散歩"],
    source_ids: ["park-official", "park-guide"],
    map: { x: 30, y: 58 },
    walk_minutes: 8,
    distance_km: 0.6,
    price_band: "無料",
  },
  {
    id: "nepo-kichijoji",
    name: "NEPO 吉祥寺",
    category: "music",
    summary_ja: "その日の音と人に出会う、吉祥寺の小さなライブハウス。",
    opening_hours: "イベントごとに異なる",
    cultural_tags: ["ライブハウス", "音楽", "夜の吉祥寺"],
    source_ids: ["nepo"],
    map: { x: 67, y: 36 },
    walk_minutes: 17,
    distance_km: 1.2,
    price_band: "¥¥",
  },
  {
    id: "komagura-cafe",
    name: "コマグラカフェ",
    category: "coffee",
    summary_ja: "東急裏の建物の奥で、静かな午後をつくる喫茶の候補。",
    opening_hours: "営業時間は当日の公式情報を要確認",
    cultural_tags: ["喫茶店", "東急裏", "静かな午後"],
    source_ids: ["kichijoji-cafe-blog"],
    map: { x: 78, y: 70 },
    walk_minutes: 12,
    distance_km: 0.9,
    price_band: "¥¥",
  },
];

function nowIso() {
  return new Date().toISOString();
}

function createTrace(partner, purpose, status, extra = {}) {
  return { partner, purpose, status, started_at: nowIso(), ...extra };
}

function localCandidates(signals) {
  const byId = new Map(signals.map((signal) => [signal.source.id, signal]));
  return CANDIDATE_CATALOG.map((item) => {
    const linked = item.source_ids.map((id) => byId.get(id)).filter(Boolean);
    const liveSources = linked.filter((signal) => signal.status === "success");
    const excerpts = linked.map((signal) => signal.excerpt).filter(Boolean);
    return {
      ...item,
      source_ids: item.source_ids,
      evidence_excerpt: excerpts[0] || "该来源在本次运行中不可用，等待重新核验。",
      source_count: liveSources.length,
      data_status: liveSources.length ? "live" : "cached",
      extraction_mode: "local-fallback",
      verification: {
        status: liveSources.length >= 2 ? "verified" : "source-backed",
        confidence: liveSources.length >= 2 ? 0.88 : 0.61,
        field_checks: {
          name: liveSources.length ? "source-backed" : "uncertain",
          opening_hours: "uncertain",
          expires_at: "uncertain",
        },
        conflicts: [],
        verifier: { partner: "local fallback", reason: "GMI Cloud is not configured" },
      },
    };
  });
}

function mergeQwenCandidates(candidates, extracted) {
  if (!Array.isArray(extracted) || !extracted.length) return candidates;
  return candidates.map((candidate) => {
    const modelCandidate = extracted.find((item) => {
      const sources = Array.isArray(item.source_ids) ? item.source_ids : [];
      return sources.some((sourceId) => candidate.source_ids.includes(sourceId)) || item.name === candidate.name;
    });
    if (!modelCandidate) return candidate;
    return {
      ...candidate,
      name: modelCandidate.name || candidate.name,
      category: modelCandidate.category || candidate.category,
      summary_ja: modelCandidate.summary_ja || candidate.summary_ja,
      opening_hours: modelCandidate.opening_hours || candidate.opening_hours,
      expires_at: modelCandidate.expires_at || null,
      cultural_tags: Array.isArray(modelCandidate.cultural_tags) ? modelCandidate.cultural_tags : candidate.cultural_tags,
      extraction_mode: "qwen-cloud",
    };
  });
}

function applyGmiVerification(candidates, verifications) {
  if (!Array.isArray(verifications) || !verifications.length) return candidates;
  return candidates.map((candidate) => {
    const verified = verifications.find((item) => item.candidate_id === candidate.id || item.name === candidate.name);
    if (!verified) return candidate;
    return {
      ...candidate,
      verification: {
        status: verified.status || "uncertain",
        confidence: Number(verified.confidence) || 0.5,
        field_checks: verified.field_checks || {},
        conflicts: Array.isArray(verified.conflicts) ? verified.conflicts : [],
        verifier: { partner: "GMI Cloud" },
      },
    };
  });
}

function localRoute(candidates, request) {
  const eligible = candidates
    .filter((candidate) => candidate.verification.status !== "contradicted")
    .sort((a, b) => {
      const verifiedWeight = Number(b.verification.status === "verified") - Number(a.verification.status === "verified");
      return verifiedWeight || b.verification.confidence - a.verification.confidence;
    });
  const maxStops = request.duration_minutes >= 120 ? 3 : 2;
  const stops = eligible.slice(0, maxStops);
  return {
    stop_ids: stops.map((candidate) => candidate.id),
    total_minutes: stops.reduce((sum, candidate) => sum + candidate.walk_minutes + 12, 0),
    total_distance_km: Number(stops.reduce((sum, candidate) => sum + candidate.distance_km, 0).toFixed(1)),
    rationale_ja: "現在確認できた東京の公開情報を、歩きやすさ・時刻・情報の確かさの順に組み合わせました。",
  };
}

function materializeRoute(candidates, plan) {
  const byId = new Map(candidates.map((candidate) => [candidate.id, candidate]));
  const stops = (plan.stop_ids || []).map((id) => byId.get(id)).filter(Boolean);
  return {
    stops,
    total_minutes: plan.total_minutes || stops.reduce((sum, candidate) => sum + candidate.walk_minutes + 12, 0),
    total_distance_km: plan.total_distance_km || Number(stops.reduce((sum, candidate) => sum + candidate.distance_km, 0).toFixed(1)),
    rationale_ja: plan.rationale_ja || "検証済みの情報をもとに、歩きやすい順番に整えました。",
  };
}

async function collectSignals(env, { fetcher = fetchPublicSource } = {}) {
  const trace = [];
  const signals = await Promise.all(DEFAULT_SOURCES.map(async (source) => {
    if (daytonaConfigured(env)) {
      const started = Date.now();
      const sandboxResult = await collectWithDaytona(source, env);
      trace.push(createTrace("Daytona", `${source.scout}_collection`, sandboxResult.status === "success" ? "completed" : "error", {
        source_id: source.id,
        sandbox_id: sandboxResult.sandbox_id || null,
        duration_ms: Date.now() - started,
        error: sandboxResult.error || null,
      }));
      if (sandboxResult.status === "success") {
        const extracted = await fetcher(source, {
          fetchImpl: async () => new Response(sandboxResult.html, { status: 200 }),
        });
        return { ...extracted, data_status: "live", collection: "daytona" };
      }
    }

    const started = Date.now();
    const result = await fetcher(source);
    trace.push(createTrace("Public source", `${source.scout}_source_fetch`, result.status === "success" ? "completed" : "degraded", {
      source_id: source.id,
      duration_ms: Date.now() - started,
      data_status: result.data_status,
      error: result.error || null,
    }));
    return { ...result, collection: "direct-public-fetch" };
  }));
  return { signals, trace };
}

export function partnerHealth(env) {
  return [
    { partner: "Daytona", purpose: "isolated Scout execution", status: env.DAYTONA_API_KEY ? "configured" : "not_configured" },
    { partner: "Qwen Cloud", purpose: "Japanese structured extraction", status: env.DASHSCOPE_API_KEY ? "configured" : "not_configured" },
    { partner: "GMI Cloud", purpose: "independent fact verification", status: env.GMI_API_KEY && env.GMI_MODEL ? "configured" : "not_configured" },
    { partner: "ai&", purpose: "Japan-local route planning", status: env.AIAND_API_KEY && env.AIAND_MODEL ? "configured" : "not_configured" },
    { partner: "Nosana", purpose: "GPU flyer/image job", status: env.USE_NOSANA === "true" && env.NOSANA_API_KEY ? "configured" : "optional" },
    { partner: "Qoder", purpose: "development and Repo Wiki", status: "build_time" },
  ];
}

export async function runDiscovery(env, request, { runId = `scan_${Date.now()}`, fetcher } = {}) {
  const startedAt = nowIso();
  const { signals, trace } = await collectSignals(env, { fetcher });
  const liveSourceCount = sourceHealth(signals).live;

  const qwenStarted = Date.now();
  const qwen = await extractWithQwen(signals, env);
  trace.push(createTrace("Qwen Cloud", "japanese_structured_extraction", qwen.status === "completed" ? "completed" : qwen.status, {
    model: qwen.model || null,
    request_id: qwen.request_id || null,
    duration_ms: Date.now() - qwenStarted,
    error: qwen.error || null,
  }));

  let candidates = mergeQwenCandidates(localCandidates(signals), qwen.candidates);
  const gmiStarted = Date.now();
  const gmi = await verifyWithGmi(candidates, signals, env);
  candidates = applyGmiVerification(candidates, gmi.verifications);
  trace.push(createTrace("GMI Cloud", "independent_fact_verification", gmi.status === "completed" ? "completed" : gmi.status, {
    model: gmi.model || null,
    request_id: gmi.request_id || null,
    duration_ms: Date.now() - gmiStarted,
    error: gmi.error || null,
  }));

  const localPlan = localRoute(candidates, request);
  const aiStarted = Date.now();
  const aiand = await planWithAiAnd(candidates, request, env);
  const routePlan = aiand.status === "completed" && aiand.stops.length
    ? { ...aiand, stop_ids: aiand.stops }
    : localPlan;
  trace.push(createTrace("ai&", "route_planning", aiand.status === "completed" ? "completed" : aiand.status, {
    model: aiand.model || null,
    request_id: aiand.request_id || null,
    duration_ms: Date.now() - aiStarted,
    error: aiand.error || null,
  }));

  const nosana = await submitNosanaJob(env);
  trace.push(createTrace("Nosana", "optional_flyer_analysis", nosana.status, {
    deployment_id: nosana.deployment_id || null,
    error: nosana.error || null,
  }));

  const warnings = [];
  for (const provider of partnerHealth(env)) {
    if (provider.status === "not_configured") warnings.push(`${provider.partner} is not configured; local fallback used.`);
  }
  if (!liveSourceCount) warnings.push("No public source responded during this run; cached candidate metadata is shown.");

  return {
    run_id: runId,
    status: "completed",
    mode: qwen.status === "completed" && gmi.status === "completed" && aiand.status === "completed"
      ? "live_partner_pipeline"
      : liveSourceCount
        ? "live_sources_local_fallback"
        : "cached_local_fallback",
    started_at: startedAt,
    completed_at: nowIso(),
    request,
    source_health: sourceHealth(signals),
    sources: signals.map((signal) => ({
      id: signal.source.id,
      scout: signal.source.scout,
      label: signal.source.label,
      url: signal.source.url,
      title: signal.title,
      excerpt: signal.excerpt,
      retrieved_at: signal.retrieved_at,
      data_status: signal.data_status,
      status: signal.status,
      collection: signal.collection,
    })),
    candidates,
    route: materializeRoute(candidates, routePlan),
    trace,
    warnings,
  };
}
