import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";

const assets = {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/index.html") return new Response("<html>Hidden Tokyo</html>", { headers: { "content-type": "text/html" } });
    if (url.pathname === "/assets/app.js") return new Response("console.log('ok')", { headers: { "content-type": "text/javascript" } });
    return new Response("Not found", { status: 404 });
  },
};

const env = { ASSETS: assets };

test("serves health without requiring Partner credentials", async () => {
  const response = await worker.fetch(new Request("https://example.test/api/health"), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test("does not turn missing API routes into the app shell", async () => {
  const response = await worker.fetch(new Request("https://example.test/api/missing", { headers: { accept: "text/html" } }), env);
  assert.equal(response.status, 404);
});

test("falls back to index for an unknown browser route", async () => {
  const response = await worker.fetch(new Request("https://example.test/walk/route", { headers: { accept: "text/html" } }), env);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Hidden Tokyo/);
});
