// Builds the homepage's live demo: the real proto studio, saved as static files.
//   node site/build.mjs
// Makes a throwaway workspace with the real proto CLI, saves each version in demo-src/pricing as a version,
// starts the real studio server on it, and saves everything the studio asks for into site/demo/:
// pages, studio files, every version of the prototype, zips, and a screenshot of each option (for Mark up).
// site/sw.js serves these files and answers what the server would (comments, sketches, Tune) in the browser.
// Run it again after changing the studio, the runtime or the demo prototype. Needs Node 18+, git and Chrome.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.join(SITE, "..", "skills", "proto");
const PROTO = path.join(SKILL, "scripts", "proto.mjs");
const SRC = path.join(SITE, "demo-src", "pricing");
const OUT = path.join(SITE, "demo");
const SLUG = "pricing";

const home = fs.mkdtempSync(path.join(os.tmpdir(), "proto-demo-"));
const env = { ...process.env, PROTO_HOME: home };
delete env.PROTO_WORKSPACE;
const proto = (...args) => {
  const r = spawnSync(process.execPath, [PROTO, ...args], { env, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`proto ${args.join(" ")} failed:\n${r.stderr || r.stdout}`);
  return r.stdout.trim();
};

let server = null;
try {
  // 1. A workspace with the demo prototype, one saved version per folder in demo-src.
  proto("init");
  const ws = proto("where");
  const meta = JSON.parse(fs.readFileSync(path.join(SRC, "versions.json"), "utf8"));
  proto("new", SLUG, meta.title);
  const dir = path.join(ws, "prototypes", SLUG);
  const pj = JSON.parse(fs.readFileSync(path.join(dir, "proto.json"), "utf8"));
  fs.writeFileSync(path.join(dir, "proto.json"), JSON.stringify({ ...pj, brief: meta.brief }, null, 2));
  fs.writeFileSync(path.join(dir, "BRIEF.md"), `# ${meta.title}\n\n${meta.brief}\n`);
  const files = new Set();
  for (const v of meta.versions) {
    for (const f of fs.readdirSync(path.join(SRC, v.dir))) {
      fs.copyFileSync(path.join(SRC, v.dir, f), path.join(dir, f));
      files.add(f);
    }
    proto("save", SLUG, v.label);
  }
  const versions = meta.versions.map((_, i) => "v" + (i + 1));
  const latest = versions[versions.length - 1];

  // 2. The real studio server on that workspace.
  const port = 4900 + Math.floor(Math.random() * 90);
  server = spawn(process.execPath, [PROTO, "serve", String(port)], { env: { ...env, PROTO_PORT: String(port) }, stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + "/__proto/api/workspace")).ok) break; } catch {}
    if (i > 100) throw new Error("The studio server didn't start.");
    await new Promise((r) => setTimeout(r, 100));
  }

  // 3. Save every response the studio needs. Files get plain numbered names (any static host serves them);
  //    manifest.json maps each request to its file and type.
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "files"), { recursive: true });
  const manifest = { slug: SLUG, latest, options: {}, files: {}, zips: {}, captures: {} };
  let n = 0;
  async function save(url, key = url, opts = {}) {
    const res = await fetch(base + url);
    if (!res.ok) { if (opts.optional) { console.warn(`  skipped ${url}: ${res.status} ${(await res.text()).slice(0, 120)}`); return null; } throw new Error(`${url}: ${res.status}`); }
    const file = "files/" + String(++n).padStart(4, "0");
    fs.writeFileSync(path.join(OUT, file), Buffer.from(await res.arrayBuffer()));
    const entry = { file, type: res.headers.get("content-type") || "application/octet-stream" };
    if (key) manifest.files[key] = entry;
    return entry;
  }
  const walk = (d, rel = "") => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name), rel + e.name + "/") : [rel + e.name]);

  await save(`/p/${SLUG}`);
  await save("/", "/__gallery");
  await save("/styles", "/styles");
  await save("/__proto/runtime.js");
  await save("/favicon.ico");
  for (const f of walk(path.join(SKILL, "studio"))) await save("/__proto/studio/" + f);
  for (const f of walk(path.join(SKILL, "vendor"))) await save("/__proto/vendor/" + f);
  for (const api of ["workspace", "prototypes", "brand", `p/${SLUG}`]) await save("/__proto/api/" + api);
  for (const f of walk(path.join(ws, "brand"))) await save("/brand/" + f);
  for (const f of files) {
    const at = f === "index.html" ? "" : f;
    await save(`/f/${SLUG}/${at}`);
    for (const v of versions) await save(`/f/${SLUG}@${v}/${at}`);
  }
  for (const v of versions) manifest.zips[v] = await save(`/__proto/zip/${SLUG}?v=${v}`, null);

  // The options of each version, for the screenshots Mark up draws on.
  const html = (v) => fs.readFileSync(path.join(SRC, meta.versions[versions.indexOf(v)].dir, "index.html"), "utf8");
  for (const v of versions) manifest.options[v] = [...html(v).matchAll(/data-option="([^"]+)"/g)].map((m) => m[1].toLowerCase()).filter((o, i, a) => a.indexOf(o) === i);
  for (const v of versions) for (const o of manifest.options[v].length ? manifest.options[v] : [""]) {
    const shot = await save(`/__proto/api/capture/${SLUG}?v=${v}${o ? "&o=" + o : ""}&w=1280&h=800`, null, { optional: true });
    if (shot) manifest.captures[`${v}:${o}`] = shot;
  }

  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(OUT, "README.txt"), "Generated by `node site/build.mjs`. Don't edit; change demo-src or the studio and run it again.\n");
  const size = walk(OUT).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0);
  console.log(`Demo built: ${n} files, ${(size / 1024).toFixed(0)} KB, ${Object.keys(manifest.captures).length} screenshots, versions ${versions.join(", ")}.`);
} finally {
  if (server) server.kill();
  fs.rmSync(home, { recursive: true, force: true });
}
