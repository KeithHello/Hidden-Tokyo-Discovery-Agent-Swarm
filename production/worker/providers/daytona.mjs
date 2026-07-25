export function daytonaConfigured(env) {
  return Boolean(env.DAYTONA_API_KEY);
}

export async function collectWithDaytona(source, env, { fetchImpl = fetch } = {}) {
  if (!daytonaConfigured(env)) {
    return { status: "not_configured", provider: "Daytona", source_id: source.id };
  }

  const apiBase = (env.DAYTONA_API_URL || "https://app.daytona.io/api").replace(/\/+$/, "");
  const headers = {
    authorization: `Bearer ${env.DAYTONA_API_KEY}`,
    "content-type": "application/json",
  };

  try {
    const create = await fetchImpl(`${apiBase}/sandbox`, {
      method: "POST",
      headers,
      body: JSON.stringify({ language: "python", name: `hidden-tokyo-${source.id}` }),
    });
    const created = await create.json().catch(() => ({}));
    if (!create.ok) throw new Error(`sandbox create ${create.status}`);
    const sandboxId = created.id || created.sandboxId || created.sandbox?.id;
    if (!sandboxId) throw new Error("Daytona did not return a sandbox id");

    const code = [
      "import json, urllib.request",
      `url = ${JSON.stringify(source.url)}`,
      "request = urllib.request.Request(url, headers={'User-Agent': 'Hidden-Tokyo-Scout/0.1'})",
      "with urllib.request.urlopen(request, timeout=8) as response:",
      "    html = response.read().decode('utf-8', errors='ignore')",
      "print(json.dumps({'url': url, 'html': html[:12000]}))",
    ].join("\n");

    const execution = await fetchImpl(`https://proxy.app.daytona.io/toolbox/${sandboxId}/process/code-run`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, language: "python", timeout: 10 }),
    });
    const result = await execution.json().catch(() => ({}));
    if (!execution.ok) throw new Error(`sandbox execution ${execution.status}`);
    const output = result.result || result.artifacts?.stdout || "";
    const parsed = JSON.parse(output);
    return {
      status: "success",
      provider: "Daytona",
      source_id: source.id,
      sandbox_id: sandboxId,
      html: parsed.html || "",
      retrieved_at: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: "error",
      provider: "Daytona",
      source_id: source.id,
      error: error instanceof Error ? error.message : "Daytona collection failed",
    };
  }
}
