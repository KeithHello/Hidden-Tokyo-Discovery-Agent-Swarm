const names = [
  ["Daytona", "DAYTONA_API_KEY"],
  ["Qwen Cloud", "DASHSCOPE_API_KEY"],
  ["GMI Cloud", "GMI_API_KEY"],
  ["ai&", "AIAND_API_KEY"],
  ["Nosana", "NOSANA_API_KEY"],
];

for (const [label, key] of names) {
  console.log(`${label.padEnd(12)} ${process.env[key] ? "configured" : "not_configured"}`);
}

console.log("Qoder       build-time evidence: inspect .qoder/repowiki and final commit");
console.log("Note        This smoke command checks configuration only; it never prints secrets.");
