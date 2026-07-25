import "./styles.css";

const state = {
  result: null,
  runId: null,
  busy: false,
  error: null,
  partners: [],
  stage: "idle",
};

const stageLabels = {
  idle: "待機中",
  queued: "準備中",
  collecting: "Scout が公開情報を確認中",
  extracting: "日本語の信号を整理中",
  verifying: "独立した検証を実行中",
  planning: "歩けるルートを組み立て中",
  completed: "探索結果が到着しました",
  failed: "今回の探索は完了できませんでした",
};

const app = document.querySelector("#app");

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function partnerClass(status) {
  if (status === "configured" || status === "build_time") return "good";
  if (status === "optional") return "optional";
  return "muted";
}

function renderShell() {
  app.innerHTML = `
    <div class="grain"></div>
    <header class="topbar">
      <a class="wordmark" href="/" aria-label="Hidden Tokyo home">
        <span class="wordmark-mark"><i></i><i></i><i></i></span>
        <span><b>HIDDEN TOKYO</b><small>LOCAL SIGNALS / TRUSTED WALKS</small></span>
      </a>
      <div class="topbar-right">
        <span class="live-chip"><span class="status-dot"></span><span id="service-status">SERVICE READY</span></span>
        <span class="topbar-date">KICHIJOJI · 2026.07.25</span>
      </div>
    </header>

    <main>
      <section class="hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">TOKYO / FIND WHAT SEARCH MISSES</p>
          <h1>今日の東京を、<em>まだ名前のない順路</em>で歩く。</h1>
          <p class="hero-lede">複数の Scout が日本語の公開情報を拾い、別のモデルで確かめ、いま出発できる小さなルートに整えます。</p>
          <div class="hero-note"><span class="note-line"></span><span>AGENT SWARM · SOURCE-AWARE · TIME-SENSITIVE</span></div>
        </div>
        <div class="signal-card">
          <div class="signal-card-top"><span>THE SIGNAL BOARD</span><span id="run-label">NO ACTIVE RUN</span></div>
          <div class="signal-orbit"><span class="orbit-ring ring-one"></span><span class="orbit-ring ring-two"></span><span class="orbit-core">東京<br><small>SCOUT</small></span><span class="orbit-label label-one">日語</span><span class="orbit-label label-two">LIVE</span><span class="orbit-label label-three">ROUTE</span></div>
          <div class="signal-card-bottom"><span>4 scouts ready</span><span>public sources only</span></div>
        </div>
      </section>

      <section class="command-panel" aria-labelledby="command-title">
        <div class="command-heading"><div><p class="eyebrow">01 / SET THE MOMENT</p><h2 id="command-title">今天想怎样逛？</h2></div><span class="command-caption">A route begins with a feeling.</span></div>
        <div class="command-grid">
          <label class="field-block"><span class="field-label">区域 / AREA</span><select id="area"><option value="kichijoji">吉祥寺 · Kichijoji</option><option value="shimokitazawa">下北沢 · Shimokitazawa</option><option value="kuramae">蔵前 · Kuramae</option></select></label>
          <div class="field-block"><span class="field-label">时间 / TIME AVAILABLE</span><div class="segmented" id="duration-group"><button type="button" data-duration="60">60 min</button><button type="button" class="selected" data-duration="90">90 min</button><button type="button" data-duration="120">120 min</button></div></div>
          <div class="field-block"><span class="field-label">心情 / MOOD</span><div class="mood-group" id="mood-group"><button type="button" class="selected" data-mood="quiet"><span>静かに</span><small>QUIET</small></button><button type="button" data-mood="culture"><span>文化を拾う</span><small>CULTURE</small></button><button type="button" data-mood="night"><span>夜の音</span><small>NIGHT</small></button></div></div>
        </div>
        <div class="command-footer"><div class="anchor-option"><span class="anchor-icon">＋</span><span><b>没有必去地点</b><small>让 Scout 从附近开始发现</small></span></div><button id="scan-button" class="primary-button" type="button"><span class="button-pulse"></span><span>ライブ情報を集める</span><span class="arrow">↗</span></button></div>
      </section>

      <section class="workspace" aria-live="polite">
        <div class="workspace-main">
          <div class="section-head"><div><p class="eyebrow">02 / THE WALK</p><h2>今天的隐藏路线</h2></div><div class="mode-badge" id="mode-badge">WAITING FOR A SCAN</div></div>
          <div id="route-content" class="route-content"></div>
        </div>
        <aside class="workspace-aside">
          <div class="aside-section"><div class="aside-head"><span class="eyebrow">03 / SIGNAL TRACE</span><span class="trace-count" id="trace-count">0 steps</span></div><div id="trace-content" class="trace-content"></div></div>
          <div class="aside-section source-section"><div class="aside-head"><span class="eyebrow">SOURCE LEDGER</span><span id="source-count" class="trace-count">0 live</span></div><div id="source-content" class="source-content"></div></div>
        </aside>
      </section>
    </main>

    <footer class="footer"><span>HIDDEN TOKYO / DISCOVERY INFRASTRUCTURE FOR EVERYDAY LIFE</span><span>PUBLIC SIGNALS · HUMAN JUDGMENT · SMALL DISTANCES</span></footer>
  `;

  document.querySelectorAll("[data-duration]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-duration]").forEach((item) => item.classList.remove("selected"));
    button.classList.add("selected");
  }));
  document.querySelectorAll("[data-mood]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-mood]").forEach((item) => item.classList.remove("selected"));
    button.classList.add("selected");
  }));
  document.querySelector("#scan-button").addEventListener("click", startScan);
  renderEmpty();
}

function renderEmpty() {
  document.querySelector("#route-content").innerHTML = `
    <div class="empty-route"><div class="empty-number">00</div><div><h3>まだ、地図には何も決まっていません。</h3><p>条件を選んで Scout を起動すると、公開された東京の信号から、今日歩ける候補を集めます。</p></div><div class="empty-stamp">SCOUT<br>READY</div></div>
    <div class="map-shell empty-map"><div class="map-grid"></div><div class="map-label label-station">吉祥寺駅</div><div class="map-label label-park">井の頭公園</div><div class="map-ghost ghost-one"></div><div class="map-ghost ghost-two"></div><div class="map-ghost ghost-three"></div><div class="map-center-note">YOUR WALK<br><b>STARTS HERE</b></div></div>
  `;
  document.querySelector("#trace-content").innerHTML = `<div class="trace-empty"><span class="trace-empty-mark">○</span><p>Scout の実行記録は<br>ここに表示されます。</p></div>`;
  document.querySelector("#source-content").innerHTML = `<p class="source-empty">公開ページを選択して、<br>この街の最新信号を確認します。</p>`;
}

function setBusy(busy) {
  state.busy = busy;
  const button = document.querySelector("#scan-button");
  button.disabled = busy;
  button.classList.toggle("busy", busy);
  button.querySelector("span:nth-child(2)").textContent = busy ? "Scout を起動中…" : "ライブ情報を集める";
  document.querySelector("#run-label").textContent = busy ? "RUNNING / LIVE" : "NO ACTIVE RUN";
}

function renderProgress() {
  document.querySelector("#route-content").innerHTML = `
    <div class="progress-card"><div class="progress-top"><div><p class="eyebrow">LIVE DISCOVERY RUN</p><h3>${escapeHtml(stageLabels[state.stage] || stageLabels.collecting)}</h3></div><span class="progress-spinner"></span></div>
      <div class="progress-steps">${["collecting", "extracting", "verifying", "planning"].map((stage, index) => `<div class="progress-step ${stage === state.stage ? "current" : ""} ${["collecting", "extracting", "verifying", "planning"].indexOf(state.stage) > index ? "done" : ""}"><span>${index + 1}</span><b>${stage === "collecting" ? "SCOUTS" : stage === "extracting" ? "QWEN" : stage === "verifying" ? "GMI" : "ai&"}</b></div>`).join("")}</div>
      <p class="progress-copy">東京の公開ページから信号を集めています。結果が届くまで、この画面を閉じないでください。</p>
    </div>`;
  document.querySelector("#trace-content").innerHTML = `<div class="trace-running"><span class="trace-live-dot"></span><span>provider trace is being collected</span></div>`;
  document.querySelector("#source-content").innerHTML = `<p class="source-empty">Scout が公開ページを確認中です。</p>`;
}

function formatSourceTime(value) {
  if (!value) return "time unavailable";
  return new Intl.DateTimeFormat("ja-JP", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function renderMap(stops) {
  const points = stops.map((stop, index) => ({ ...stop, index }));
  const segments = points.slice(1).map((point, index) => {
    const previous = points[index];
    const dx = point.map.x - previous.map.x;
    const dy = point.map.y - previous.map.y;
    const width = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    return `<div class="route-segment" style="left:${previous.map.x}%;top:${previous.map.y}%;width:${width}%;transform:rotate(${angle}deg)"></div>`;
  }).join("");
  const pins = points.map((point) => `<div class="map-pin" style="left:${point.map.x}%;top:${point.map.y}%"><span>${point.index + 1}</span><b>${escapeHtml(point.name)}</b></div>`).join("");
  return `<div class="map-shell live-map"><div class="map-grid"></div><div class="map-river"></div><div class="map-label label-station">吉祥寺駅</div><div class="map-label label-park">井の頭公園</div>${segments}${pins}<div class="map-caption"><span>ROUTE / KICHIJOJI</span><b>source-aware walk</b></div></div>`;
}

function renderRoute(result) {
  const stops = result.route?.stops || [];
  const statusText = result.mode === "live_partner_pipeline" ? "LIVE PARTNER RUN" : result.mode === "live_sources_local_fallback" ? "LIVE SOURCES / LOCAL FALLBACK" : "CACHED FALLBACK";
  document.querySelector("#mode-badge").textContent = statusText;
  document.querySelector("#mode-badge").className = `mode-badge ${result.mode === "live_partner_pipeline" ? "live" : "fallback"}`;
  if (!stops.length) {
    document.querySelector("#route-content").innerHTML = `<div class="error-card"><span>!</span><div><h3>今回は十分な証拠を集められませんでした。</h3><p>${escapeHtml(result.warnings?.join(" ") || "別の时间或区域で再試行してください。")}</p></div></div>`;
    return;
  }
  const cards = stops.map((stop, index) => `<article class="stop-card ${stop.verification?.status === "verified" ? "verified" : ""}"><div class="stop-index">0${index + 1}</div><div class="stop-info"><div class="stop-top"><span class="category-tag">${escapeHtml(stop.category)}</span><span class="confidence ${stop.verification?.status}">${escapeHtml(stop.verification?.status || "source-backed")}</span></div><h3>${escapeHtml(stop.name)}</h3><p>${escapeHtml(stop.summary_ja)}</p><div class="stop-meta"><span>↗ ${escapeHtml(stop.walk_minutes)} min</span><span>${escapeHtml(stop.opening_hours)}</span><span>${escapeHtml(stop.price_band)}</span></div><div class="stop-source">${escapeHtml(stop.source_count)} source${stop.source_count === 1 ? "" : "s"} · ${escapeHtml(stop.extraction_mode)}</div></div></article>`).join("");
  const warning = result.warnings?.length ? `<div class="run-warning"><span>i</span><p>${escapeHtml(result.warnings.join(" "))}</p></div>` : "";
  document.querySelector("#route-content").innerHTML = `<div class="route-summary"><div><p class="eyebrow">YOUR NEXT 90 MINUTES</p><h3>${escapeHtml(result.route.rationale_ja)}</h3></div><div class="route-stats"><b>${escapeHtml(result.route.total_minutes)}<small>MIN</small></b><b>${escapeHtml(result.route.total_distance_km)}<small>KM</small></b><span>${escapeHtml(result.source_health.live)} live sources</span></div></div>${renderMap(stops)}<div class="stops-heading"><span>STOPS / ${stops.length}</span><span>WHY NOW · SOURCE-AWARE</span></div><div class="stops-list">${cards}</div>${warning}`;
}

function renderTrace(result) {
  const trace = result.trace || [];
  document.querySelector("#trace-count").textContent = `${trace.length} steps`;
  document.querySelector("#trace-content").innerHTML = trace.map((item, index) => `<div class="trace-item"><div class="trace-marker ${item.status}">${item.status === "completed" ? "✓" : item.status === "not_configured" ? "–" : "!"}</div><div class="trace-detail"><div><b>${escapeHtml(item.partner)}</b><span>${escapeHtml(item.status)}</span></div><p>${escapeHtml(item.purpose)}</p><small>${item.duration_ms ? `${item.duration_ms}ms` : "configuration check"}${item.model ? ` · ${escapeHtml(item.model)}` : ""}</small></div><span class="trace-number">0${index + 1}</span></div>`).join("");
}

function renderSources(result) {
  const sources = result.sources || [];
  const liveCount = sources.filter((source) => source.status === "success").length;
  document.querySelector("#source-count").textContent = `${liveCount} live`;
  document.querySelector("#source-content").innerHTML = sources.map((source) => `<a class="source-item" href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer"><div class="source-top"><span class="source-scout">${escapeHtml(source.scout.replaceAll("_", " "))}</span><span class="source-status ${source.status}">${source.status === "success" ? "LIVE" : "CACHED"}</span></div><b>${escapeHtml(source.title || source.label)}</b><p>${escapeHtml(source.excerpt || "No excerpt available.")}</p><small>${formatSourceTime(source.retrieved_at)} · ${escapeHtml(source.collection || "public source")}</small></a>`).join("");
}

async function loadPartnerHealth() {
  try {
    const response = await fetch("/api/partner-health");
    const data = await response.json();
    state.partners = data.partners || [];
    const connected = state.partners.filter((partner) => partner.status === "configured").length;
    document.querySelector("#service-status").textContent = connected ? `${connected} PARTNERS READY` : "DEMO / READY";
  } catch {
    document.querySelector("#service-status").textContent = "LOCAL PREVIEW";
  }
}

async function pollRun(runId) {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    const response = await fetch(`/api/runs/${encodeURIComponent(runId)}`);
    const result = await response.json();
    if (result.status === "completed" || result.status === "failed") return result;
    const elapsed = Date.now() - started;
    state.stage = elapsed < 2200 ? "collecting" : elapsed < 4200 ? "extracting" : elapsed < 6000 ? "verifying" : "planning";
    renderProgress();
    await new Promise((resolve) => setTimeout(resolve, 450));
  }
  throw new Error("run timed out");
}

async function startScan() {
  if (state.busy) return;
  state.error = null;
  setBusy(true);
  state.stage = "collecting";
  renderProgress();
  const duration = Number(document.querySelector("[data-duration].selected")?.dataset.duration || 90);
  const mood = document.querySelector("[data-mood].selected")?.dataset.mood || "quiet";
  const area = document.querySelector("#area").value;
  try {
    const response = await fetch("/api/discover", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ area, duration_minutes: duration, mood }),
    });
    if (!response.ok) throw new Error(`API ${response.status}`);
    const created = await response.json();
    state.runId = created.run_id;
    state.result = await pollRun(state.runId);
    state.stage = state.result.status;
    renderRoute(state.result);
    renderTrace(state.result);
    renderSources(state.result);
    document.querySelector("#run-label").textContent = `${state.result.mode.replaceAll("_", " ").toUpperCase()}`;
  } catch (error) {
    state.error = error instanceof Error ? error.message : "scan failed";
    state.stage = "failed";
    document.querySelector("#route-content").innerHTML = `<div class="error-card"><span>!</span><div><h3>探索服务暂时不可用。</h3><p>${escapeHtml(state.error)} — 请确认 production API 正在运行。</p></div></div>`;
  } finally {
    setBusy(false);
  }
}

renderShell();
loadPartnerHealth();
