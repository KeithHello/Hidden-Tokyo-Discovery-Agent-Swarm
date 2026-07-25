import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../worker/index.js";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const serveDist = process.argv.includes("--dist");
const publicRoot = serveDist ? join(root, "dist", "client") : root;
const port = Number(process.env.PORT || 4173);

const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const assets = {
  async fetch(request) {
    const url = new URL(request.url);
    const requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    const safe = normalize(requested).replace(/^([.][.][/\\])+/, "");
    const filePath = join(publicRoot, safe);
    if (!filePath.startsWith(publicRoot) || !existsSync(filePath) || !statSync(filePath).isFile()) {
      return new Response("Not found", { status: 404 });
    }
    const body = await new Response(createReadStream(filePath)).arrayBuffer();
    return new Response(body, {
      headers: { "content-type": types[extname(filePath)] || "application/octet-stream" },
    });
  },
};

const env = { ...process.env, ASSETS: assets };

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://127.0.0.1:${port}`);
    const body = request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await new Promise((resolveBody, reject) => {
          const chunks = [];
          request.on("data", (chunk) => chunks.push(chunk));
          request.on("end", () => resolveBody(Buffer.concat(chunks)));
          request.on("error", reject);
        });
    const webRequest = new Request(url, {
      method: request.method,
      headers: request.headers,
      body,
    });
    const result = await worker.fetch(webRequest, env, {
      waitUntil(promise) {
        promise.catch((error) => console.error("background run failed", error));
      },
    });
    response.writeHead(result.status, Object.fromEntries(result.headers.entries()));
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    response.end(Buffer.from(await result.arrayBuffer()));
  } catch (error) {
    response.writeHead(500, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }));
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Hidden Tokyo production preview: http://127.0.0.1:${port}`);
  console.log(`Serving ${serveDist ? "dist/client" : "source files"}`);
});
