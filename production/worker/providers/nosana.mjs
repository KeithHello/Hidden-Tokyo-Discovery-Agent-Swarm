export function nosanaConfigured(env) {
  return Boolean(env.NOSANA_API_KEY && env.NOSANA_API_URL && env.NOSANA_MARKET && env.NOSANA_IMAGE);
}

export async function submitNosanaJob(env, { fetchImpl = fetch } = {}) {
  if (env.USE_NOSANA !== "true") {
    return { status: "skipped", provider: "Nosana", reason: "P1 feature disabled" };
  }
  if (!nosanaConfigured(env)) {
    return { status: "not_configured", provider: "Nosana", reason: "credentials or deployment fields missing" };
  }

  const base = env.NOSANA_API_URL.replace(/\/+$/, "");
  const jobDefinition = {
    version: "0.1",
    type: "container",
    meta: { trigger: "api" },
    ops: [{
      type: "container/run",
      id: "hidden-tokyo-flyer-analysis",
      args: {
        image: env.NOSANA_IMAGE,
        cmd: "python /app/analyze.py",
        expose: 0,
      },
    }],
  };

  try {
    const response = await fetchImpl(`${base}/deployments`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.NOSANA_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        name: "hidden-tokyo-flyer-analysis",
        market: env.NOSANA_MARKET,
        timeout: 15,
        replicas: 1,
        strategy: "SIMPLE",
        job_definition: jobDefinition,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`Nosana deployment ${response.status}`);
    return {
      status: "submitted",
      provider: "Nosana",
      deployment_id: payload.id || payload.deployment?.id || null,
      job_definition: jobDefinition,
    };
  } catch (error) {
    return {
      status: "error",
      provider: "Nosana",
      error: error instanceof Error ? error.message : "Nosana submission failed",
    };
  }
}
