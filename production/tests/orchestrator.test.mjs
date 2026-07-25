import test from "node:test";
import assert from "node:assert/strict";
import { runDiscovery, partnerHealth } from "../worker/orchestrator.mjs";

const sourceHtml = {
  "park-official": "<html><title>井の頭恩賜公園 公式</title><meta name=description content=イベント案内></html>",
  "park-guide": "<html><title>井の頭恩賜公園｜公園へ行こう！</title></html>",
  nepo: "<html><title>東京・吉祥寺のライブハウス - NEPO吉祥寺</title></html>",
  "kichijoji-cafe-blog": "<html><title>吉祥寺のおすすめカフェ</title></html>",
};

function mockFetcher(source) {
  const html = sourceHtml[source.id];
  return Promise.resolve(html
    ? {
        source,
        status: "success",
        data_status: "live",
        retrieved_at: new Date().toISOString(),
        title: html.match(/<title>(.*?)<\/title>/)?.[1] || source.label,
        excerpt: "公開された東京の情報をテスト用に取得しました。",
        text: "公開された東京の情報をテスト用に取得しました。",
      }
    : { source, status: "error", data_status: "cached", retrieved_at: new Date().toISOString(), title: source.label, excerpt: "", text: "" });
}

test("local fallback produces a route with source-backed candidates", async () => {
  const result = await runDiscovery({}, { area: "kichijoji", duration_minutes: 90, mood: "quiet" }, { fetcher: mockFetcher, runId: "test_run" });
  assert.equal(result.status, "completed");
  assert.equal(result.run_id, "test_run");
  assert.equal(result.source_health.live, 4);
  assert.equal(result.route.stops.length, 2);
  assert.equal(result.mode, "live_sources_local_fallback");
  assert.ok(result.trace.some((item) => item.partner === "Qwen Cloud" && item.status === "not_configured"));
});

test("park evidence is cross-source verified in the local fallback", async () => {
  const result = await runDiscovery({}, { area: "kichijoji", duration_minutes: 120, mood: "culture" }, { fetcher: mockFetcher });
  const park = result.candidates.find((candidate) => candidate.id === "inokashira-park");
  assert.equal(park.verification.status, "verified");
  assert.equal(park.source_count, 2);
});

test("partner health never exposes secrets", () => {
  const health = partnerHealth({ DASHSCOPE_API_KEY: "secret", GMI_API_KEY: "secret", GMI_MODEL: "model" });
  assert.equal(health.find((item) => item.partner === "Qwen Cloud").status, "configured");
  assert.deepEqual(Object.keys(health[0]).sort(), ["partner", "purpose", "status"]);
});
