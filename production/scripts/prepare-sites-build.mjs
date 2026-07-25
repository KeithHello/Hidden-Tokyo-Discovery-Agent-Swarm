import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const server = join(dist, "server");

mkdirSync(server, { recursive: true });
cpSync(join(root, "worker"), server, { recursive: true });

const hostingSource = join(root, ".openai", "hosting.json");
const hostingTarget = join(dist, ".openai", "hosting.json");
mkdirSync(dirname(hostingTarget), { recursive: true });
writeFileSync(hostingTarget, readFileSync(hostingSource));

console.log("Prepared production Sites build: dist/client, dist/server, dist/.openai/hosting.json");
