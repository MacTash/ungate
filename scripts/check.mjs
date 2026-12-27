import { readFileSync, existsSync, readdirSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const manifest = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, ["storage", "activeTab"]);
for (const path of [manifest.background.service_worker, manifest.action.default_popup,
  ...Object.values(manifest.icons), ...manifest.content_scripts.flatMap(script => script.js)]) {
  assert.ok(existsSync(`extension/${path}`), `Missing packaged file: ${path}`);
}
for (const file of readdirSync("extension").filter(file => file.endsWith(".js"))) {
  const source = readFileSync(`extension/${file}`, "utf8");
  new Script(source, { filename: file });
  assert.ok(!/\b(?:eval|fetch|XMLHttpRequest)\s*\(/.test(source), `Unexpected remote/executable code in ${file}`);
}
console.log("Manifest, packaged paths, JavaScript syntax, and no-network checks passed.");
