// Syntax check of every JavaScript file in the repository (no extra dependencies).
// Used by `npm run lint` and by the CI.
import { readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { spawnSync } from "node:child_process";

const roots = ["src", "cloudflare", "workers", "public", "scripts"];
const files = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if ([".js", ".mjs"].includes(extname(name))) files.push(path);
  }
}
roots.forEach(walk);

let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    failed += 1;
    process.stderr.write(`\n${file}\n${result.stderr}`);
  }
}
console.log(`${files.length - failed}/${files.length} files OK`);
process.exit(failed ? 1 : 0);
