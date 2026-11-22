#!/usr/bin/env node
// proto: workspace, versions, local studio and zip export for HTML prototypes.
// Zero dependencies: Node 18+ and git. Run `node proto.mjs help`.

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import zlib from "node:zlib";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_DIR = process.env.PROTO_HOME || path.join(os.homedir(), ".proto");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
const DEFAULT_WORKSPACE = path.join(os.homedir(), "Prototypes");
const DEFAULT_PORT = 4848;
const VERSION = JSON.parse(fs.readFileSync(path.join(SKILL_DIR, "proto.json"), "utf8")).version;

// ---------- small helpers ----------

const out = (s = "") => process.stdout.write(s + "\n");
function fail(msg, code = 1) { process.stderr.write("proto: " + msg + "\n"); process.exit(code); }

function readJSON(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function git(ws, args, opts = {}) {
  const r = spawnSync("git", args, { cwd: ws, encoding: opts.buffer ? "buffer" : "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.error) fail("git is not installed. Install it (macOS: run `xcode-select --install`) and try again.");
  if (r.status !== 0 && !opts.allowFail) fail(`git ${args.join(" ")} failed:\n${(r.stderr || "").toString().trim()}`);
  if (opts.buffer) return r.stdout;
  return opts.raw ? (r.stdout || "") : (r.stdout || "").trim();
}

function slugOk(slug) { return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || "") && slug !== "brand"; }

function workspace({ required = true } = {}) {
  const env = process.env.PROTO_WORKSPACE;
  const cfg = readJSON(CONFIG_FILE, {});
  const ws = env || cfg.workspace;
  if (ws && fs.existsSync(path.join(ws, "proto.workspace.json"))) return ws;
  if (required) fail("no workspace yet. Run `proto.mjs init` first.", 3);
  return null;
}

function copyDir(src, dest, vars = {}) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const name = entry.name === "_gitignore" ? ".gitignore" : entry.name;
    const s = path.join(src, entry.name), d = path.join(dest, name);
    if (entry.isDirectory()) { copyDir(s, d, vars); continue; }
    if (fs.existsSync(d)) continue; // never overwrite the user's files
    let text = fs.readFileSync(s);
    if (/\.(html|md|css|json|js)$/.test(name)) {
      let t = text.toString("utf8");
      for (const [k, v] of Object.entries(vars)) t = t.split(`{{${k}}}`).join(v);
      text = Buffer.from(t);
    }
    fs.writeFileSync(d, text);
  }
}

function titleFromSlug(slug) { return slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()); }

// ---------- versions (git tags: <slug>@v<N>) ----------

function allTags(ws) {
  const raw = git(ws, ["for-each-ref", "refs/tags", "--sort=-creatordate",
    "--format=%(refname:short)\x1f%(creatordate:iso-strict)\x1f%(contents:subject)"], { allowFail: true });
  const bySlug = {};
  for (const line of raw.split("\n").filter(Boolean)) {
    const [name, date, label] = line.split("\x1f");
    const m = name.match(/^(.+)@v(\d+)$/);
    if (!m) continue;
    (bySlug[m[1]] ||= []).push({ tag: name, n: +m[2], version: "v" + m[2], date, label });
  }
  for (const list of Object.values(bySlug)) list.sort((a, b) => b.n - a.n);
  return bySlug;
}

function dirtyPaths(ws) {
  // -z: NUL-separated, paths unquoted; raw: keep the leading status column.
  const raw = git(ws, ["status", "--porcelain", "-z", "-uall", "--", "prototypes", "brand"], { allowFail: true, raw: true });
  return raw.split("\0").filter((l) => l.length > 3).map((l) => l.slice(3));
}

function protoDirFor(ws, slug) {
  if (slug === "brand") return path.join(ws, "brand");
  return path.join(ws, "prototypes", slug);
}
function relFor(slug) { return slug === "brand" ? "brand" : `prototypes/${slug}`; }

function listPrototypes(ws) {
  const dir = path.join(ws, "prototypes");
  if (!fs.existsSync(dir)) return [];
  const tags = allTags(ws);
  const dirty = dirtyPaths(ws);
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => {
      const slug = e.name;
      const meta = readJSON(path.join(dir, slug, "proto.json"), {});
      const stat = fs.statSync(path.join(dir, slug));
      const versions = tags[slug] || [];
      return {
        slug, title: meta.title || titleFromSlug(slug), brief: meta.brief || "",
        created: meta.created || stat.birthtime.toISOString(),
        modified: stat.mtime.toISOString(),
        versions, unsaved: dirty.some((p) => p.startsWith(`prototypes/${slug}/`)),
      };
    })
    .sort((a, b) => ((b.versions[0]?.date || b.modified) > (a.versions[0]?.date || a.modified) ? 1 : -1));
}

function ensureIdentity(ws) {
  const name = git(ws, ["config", "user.name"], { allowFail: true });
  const email = git(ws, ["config", "user.email"], { allowFail: true });
  if (!name) git(ws, ["config", "user.name", os.userInfo().username || "proto"]);
  if (!email) git(ws, ["config", "user.email", `${os.userInfo().username || "proto"}@proto.local`]);
}

function save(ws, slug, label) {
  const rel = relFor(slug);
  if (!fs.existsSync(path.join(ws, rel))) fail(`no prototype called "${slug}".`);
  git(ws, ["add", "-A", "--", rel, "brand"]);
  const staged = git(ws, ["diff", "--cached", "--name-only", "--", rel, "brand"]);
  const prev = (allTags(ws)[slug] || [])[0];
  if (!staged && prev) { out(`No changes in ${slug} since ${prev.version}.`); return prev; }
  const n = prev ? prev.n + 1 : 1;
  const text = (label || (n === 1 ? "First version" : "Update")).replace(/\s+/g, " ").trim();
  if (staged) git(ws, ["commit", "-q", "-m", `${slug} v${n}: ${text}`]);
  git(ws, ["tag", "-a", `${slug}@v${n}`, "-m", text]);
  out(`Saved ${slug} v${n}: ${text}`);
  return { n, version: "v" + n, label: text };
}

// ---------- zip (store + deflate, no dependencies) ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function makeZip(files) { // files: [{name, data: Buffer, date?: Date}]
  const parts = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, "utf8");
    const deflated = zlib.deflateRawSync(f.data, { level: 9 });
    const useDeflate = deflated.length < f.data.length;
    const body = useDeflate ? deflated : f.data;
    const d = f.date || new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(useDeflate ? 8 : 0, 8); local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    parts.push(local, name, body);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(useDeflate ? 8 : 0, 10); c.writeUInt16LE(dosTime, 12); c.writeUInt16LE(dosDate, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(f.data.length, 24);
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + body.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, centralBuf, end]);
}

function runtimeSource() { return fs.readFileSync(path.join(SKILL_DIR, "runtime", "runtime.js"), "utf8"); }

function injectRuntime(html, cfg) {
  const tag = `<script>window.__PROTO__=${JSON.stringify(cfg).replace(/</g, "\\u003c")};</script>` +
    (cfg.mode === "zip" ? `<script>${runtimeSource().replace(/<\/script/gi, "<\\/script")}</script>` : `<script src="/__proto/runtime.js"></script>`);
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, tag + "</body>") : html + tag;
}

// Files of a prototype (and the brand) at a version: tag name, or null for the working copy.
function filesAt(ws, slug, tag) {
  const result = [];
  for (const rel of [`prototypes/${slug}`, "brand"]) {
    if (tag) {
      const list = git(ws, ["ls-tree", "-r", "-z", "--name-only", tag, "--", rel], { allowFail: true }).split("\0").filter(Boolean);
      for (const file of list) result.push({ path: file, data: git(ws, ["show", `${tag}:${file}`], { buffer: true }) });
    } else {
      const walk = (dir) => {
        if (!fs.existsSync(dir)) return;
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          if (e.name === ".DS_Store") continue;
          const full = path.join(dir, e.name);
          if (e.isDirectory()) walk(full);
          else result.push({ path: path.relative(ws, full).split(path.sep).join("/"), data: fs.readFileSync(full) });
        }
      };
      walk(path.join(ws, rel));
    }
  }
  return result;
}

function buildZip(ws, slug, versionArg) {
  const versions = allTags(ws)[slug] || [];
  let v;
  if (versionArg) {
    v = versions.find((x) => x.version === versionArg || String(x.n) === String(versionArg).replace(/^v/, ""));
    if (!v) fail(`${slug} has no version ${versionArg}. Saved versions: ${versions.map((x) => x.version).join(", ") || "none"}.`);
  } else {
    v = versions[0];
    if (!v) fail(`${slug} has no saved version yet. Save it first: proto.mjs save ${slug} "<what it is>"`, 2);
    if (dirtyPaths(ws).some((p) => p.startsWith(`prototypes/${slug}/`)))
      fail(`${slug} has unsaved changes since ${v.version}. Save first (proto.mjs save ${slug} "<what changed>") or pass a version.`, 2);
  }
  const meta = readJSON(path.join(ws, "prototypes", slug, "proto.json"), {});
  const title = meta.title || titleFromSlug(slug);
  const root = `${slug}-${v.version}`;
  const files = filesAt(ws, slug, v.tag).map((f) => {
    let data = f.data;
    if (f.path.startsWith(`prototypes/${slug}/`) && f.path.endsWith(".html"))
      data = Buffer.from(injectRuntime(data.toString("utf8"), { mode: "zip" }));
    return { name: `${root}/${f.path}`, data, date: new Date(v.date) };
  });
  const entry = `prototypes/${slug}/index.html`;
  files.unshift({ name: `${root}/Open ${title}.html`, data: Buffer.from(
    `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title><meta http-equiv="refresh" content="0; url=${encodeURI(entry)}"><a href="${encodeURI(entry)}">Open ${escapeHtml(title)}</a>\n`) });
  files.push({ name: `${root}/README.txt`, data: Buffer.from(
    `${title} (${v.version}: ${v.label})\n\nOpen "Open ${title}.html" in a browser. Works offline.\n` +
    `Made with proto ${VERSION}, by Alt Carbon Design. https://proto.mnsh.me\n`) });
  const zip = makeZip(files);
  return { zip, filename: `${root}.zip`, version: v };
}

// ---------- studio server ----------

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".avif": "image/avif", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg",
  ".wav": "audio/wav", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
  ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
};
const typeOf = (p) => TYPES[path.extname(p).toLowerCase()] || "application/octet-stream";
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function serverFile() { return path.join(CONFIG_DIR, "server.json"); }
function aliveServer(ws) {
  const s = readJSON(serverFile());
  if (!s || s.workspace !== ws) return null;
  try { process.kill(s.pid, 0); return s; } catch { return null; }
}

async function startServer(ws, port) {
  const clients = new Set();
  const studio = await import(path.join(SKILL_DIR, "scripts", "studio.mjs"));

  let timer = null; let lastPath = "";
  try {
    fs.watch(ws, { recursive: true }, (_e, file) => {
      if (!file) return;
      const p = file.split(path.sep).join("/");
      if (p.startsWith(".git") || p.startsWith("exports/") || p.includes(".DS_Store")) return;
      lastPath = p;
      clearTimeout(timer);
      timer = setTimeout(() => { for (const res of clients) res.write(`event: change\ndata: ${JSON.stringify({ path: lastPath })}\n\n`); }, 80);
    });
  } catch { /* recursive watch unsupported: no live reload */ }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const p = decodeURIComponent(url.pathname);
      const send = (status, body, type = "text/html; charset=utf-8", extra = {}) => {
        res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...extra });
        res.end(body);
      };

      if (p === "/__proto/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
        res.write("retry: 1000\n\n");
        clients.add(res); req.on("close", () => clients.delete(res));
        return;
      }
      if (p === "/__proto/runtime.js") return send(200, runtimeSource(), TYPES[".js"]);
      if (p === "/favicon.ico") return send(200, studio.FAVICON_SVG, TYPES[".svg"]);
      if (p === "/__proto/api/prototypes") return send(200, JSON.stringify(listPrototypes(ws)), TYPES[".json"]);
      const zipMatch = p.match(/^\/__proto\/zip\/([a-z0-9-]+)$/);
      if (zipMatch) {
        const slug = zipMatch[1];
        const tags = allTags(ws)[slug] || [];
        const v = url.searchParams.get("v") || (tags[0] && tags[0].version);
        if (!v) return send(409, "Save a version first.", TYPES[".txt"]);
        const { zip, filename } = buildZip(ws, slug, v);
        return send(200, zip, "application/zip", { "Content-Disposition": `attachment; filename="${filename}"` });
      }

      if (p === "/" || p === "/index.html") return send(200, studio.galleryPage({ ws, prototypes: listPrototypes(ws), version: VERSION }));
      if (p === "/styles" || p === "/styles/") return send(200, studio.stylesPage({ ws, version: VERSION }));

      // Saved version: /p/<slug>@v<N>/...
      let m = p.match(/^\/p\/([a-z0-9-]+)@v(\d+)(\/.*)?$/);
      if (m) {
        const [, slug, n, restRaw] = m;
        if (!restRaw) return send(302, "", TYPES[".txt"], { Location: `/p/${slug}@v${n}/` });
        const rest = restRaw.endsWith("/") ? restRaw + "index.html" : restRaw;
        const tag = `${slug}@v${n}`;
        const file = `prototypes/${slug}${rest}`;
        const data = git(ws, ["show", `${tag}:${file}`], { buffer: true, allowFail: true });
        if (!data || !data.length) return send(404, "Not in this version.", TYPES[".txt"]);
        if (rest.endsWith(".html"))
          return send(200, injectRuntime(data.toString("utf8"), { mode: "serve", gallery: "/", version: "v" + n, latest: `/p/${slug}/`, slug }));
        return send(200, data, typeOf(rest));
      }

      // Working copy: /p/<slug>/... ; brand files: /brand/...
      m = p.match(/^\/p\/([a-z0-9-]+)(\/.*)?$/);
      let base, rest, slug = null;
      if (m) {
        slug = m[1];
        if (!m[2]) return send(302, "", TYPES[".txt"], { Location: `/p/${slug}/` });
        base = path.join(ws, "prototypes", slug); rest = m[2];
      } else if (p.startsWith("/brand/")) {
        base = path.join(ws, "brand"); rest = p.slice("/brand".length);
      } else return send(404, studio.notFoundPage(), "text/html; charset=utf-8");

      if (rest.endsWith("/")) rest += "index.html";
      const full = path.join(base, rest);
      if (!full.startsWith(base + path.sep) && full !== base) return send(403, "Forbidden", TYPES[".txt"]);
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        if (fs.existsSync(full) && fs.statSync(full).isDirectory()) return send(302, "", TYPES[".txt"], { Location: p + "/" });
        return send(404, "Not found", TYPES[".txt"]);
      }
      if (slug && full.endsWith(".html")) {
        const html = fs.readFileSync(full, "utf8");
        if (url.searchParams.has("proto-thumb")) return send(200, html); // gallery thumbnails: no chrome
        return send(200, injectRuntime(html, { mode: "serve", gallery: "/", version: null, slug, events: "/__proto/events" }));
      }
      res.writeHead(200, { "Content-Type": typeOf(full), "Cache-Control": "no-store" });
      fs.createReadStream(full).pipe(res);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("proto server error: " + (err && err.message));
    }
  });

  const tryListen = (p) => new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(p, "127.0.0.1", () => { server.removeListener("error", reject); resolve(p); });
  });
  let chosen = port;
  for (let i = 0; i < 30; i++) {
    try { await tryListen(chosen); break; }
    catch (e) { if (e.code !== "EADDRINUSE") throw e; chosen++; }
  }
  writeJSON(serverFile(), { pid: process.pid, port: chosen, workspace: ws, url: `http://127.0.0.1:${chosen}` });
  out(`proto studio running at http://127.0.0.1:${chosen}  (workspace: ${ws})`);
  const cleanup = () => { const s = readJSON(serverFile()); if (s && s.pid === process.pid) fs.rmSync(serverFile(), { force: true }); process.exit(0); };
  process.on("SIGINT", cleanup); process.on("SIGTERM", cleanup);
}

async function ensureServer(ws) {
  const alive = aliveServer(ws);
  if (alive) return alive;
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "serve"], {
    detached: true, stdio: "ignore", env: { ...process.env, PROTO_WORKSPACE: ws },
  });
  child.unref();
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 100));
    const s = aliveServer(ws);
    if (s) return s;
  }
  fail("the studio server didn't start. Run `proto.mjs serve` to see why.");
}

function openInBrowser(url) {
  const cmd = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try { spawn(cmd[0], cmd[1], { detached: true, stdio: "ignore" }).unref(); } catch {}
}

// ---------- commands ----------

const HELP = `proto ${VERSION}: HTML prototypes with versions, a local studio and zip export.

Usage: node proto.mjs <command>

  where                      Print the workspace folder (or "none")
  init [folder]              Create the workspace (default ~/Prototypes)
  new <slug> [title]         Start a prototype in prototypes/<slug>/
  list                       All prototypes with their latest version
  save <slug> "<label>"      Save a version (slug "brand" saves the brand)
  versions <slug>            List a prototype's saved versions
  restore <slug> <vN>        Bring back an old version as a new version
  zip <slug> [vN]            Export a version as a zip (works offline)
  open [slug]                Start the studio if needed and open it in the browser
  url [slug]                 Like open, but only print the URL
  serve                      Run the studio server in the foreground
  stop                       Stop the studio server
  version                    Print proto's version`;

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  switch (cmd) {
    case undefined: case "help": case "-h": case "--help": out(HELP); return;
    case "version": case "-v": case "--version": out(VERSION); return;

    case "where": { out(workspace({ required: false }) || "none"); return; }

    case "init": {
      const target = path.resolve((args[0] || DEFAULT_WORKSPACE).replace(/^~(?=$|\/)/, os.homedir()));
      const existing = fs.existsSync(path.join(target, "proto.workspace.json"));
      copyDir(path.join(SKILL_DIR, "templates", "workspace"), target, { CREATED: new Date().toISOString() });
      fs.mkdirSync(path.join(target, "prototypes"), { recursive: true });
      if (!fs.existsSync(path.join(target, ".git"))) git(target, ["init", "-q", "-b", "main"]);
      ensureIdentity(target);
      git(target, ["add", "-A"]);
      if (git(target, ["diff", "--cached", "--name-only"])) git(target, ["commit", "-q", "-m", existing ? "Update workspace files" : "Create proto workspace"]);
      writeJSON(CONFIG_FILE, { ...readJSON(CONFIG_FILE, {}), workspace: target });
      out(`${existing ? "Workspace already set up" : "Workspace created"}: ${target}`);
      return;
    }

    case "new": {
      const ws = workspace();
      const [slug, ...titleParts] = args;
      if (!slugOk(slug)) fail(`"${slug || ""}" isn't a valid name. Use lowercase words joined by dashes, e.g. pricing-card.`);
      const dir = path.join(ws, "prototypes", slug);
      if (fs.existsSync(dir)) fail(`prototypes/${slug} already exists. Pick another name or keep working on it.`);
      const title = titleParts.join(" ").trim() || titleFromSlug(slug);
      copyDir(path.join(SKILL_DIR, "templates", "prototype"), dir, { TITLE: escapeHtml(title), SLUG: slug });
      writeJSON(path.join(dir, "proto.json"), { title, created: new Date().toISOString() });
      out(`Created ${path.join(dir, "index.html")}`);
      return;
    }

    case "list": {
      const ws = workspace();
      const list = listPrototypes(ws);
      if (!list.length) { out("No prototypes yet."); return; }
      for (const p of list) out(`${p.slug}\t${p.versions[0] ? p.versions[0].version + " " + p.versions[0].label : "not saved"}${p.unsaved ? "\t(unsaved changes)" : ""}\t${p.title}`);
      return;
    }

    case "save": {
      const ws = workspace();
      const [slug, ...label] = args;
      if (!slug) fail("which prototype? proto.mjs save <slug> \"<label>\"");
      ensureIdentity(ws);
      save(ws, slug, label.join(" "));
      return;
    }

    case "versions": {
      const ws = workspace();
      const list = allTags(ws)[args[0]] || [];
      if (!list.length) { out(`${args[0]} has no saved versions.`); return; }
      for (const v of list) out(`${v.version}\t${v.date}\t${v.label}`);
      return;
    }

    case "restore": {
      const ws = workspace();
      const [slug, vArg] = args;
      const v = (allTags(ws)[slug] || []).find((x) => x.version === vArg || String(x.n) === String(vArg || "").replace(/^v/, ""));
      if (!v) fail(`${slug} has no version ${vArg}.`);
      const rel = relFor(slug);
      const dirty = dirtyPaths(ws).some((p) => p.startsWith(rel + "/"));
      if (dirty) save(ws, slug, "Unsaved work before restoring " + v.version);
      fs.rmSync(path.join(ws, rel), { recursive: true, force: true });
      git(ws, ["checkout", v.tag, "--", rel]);
      save(ws, slug, `Restored ${v.version} (${v.label})`);
      return;
    }

    case "zip": {
      const ws = workspace();
      const [slug, vArg] = args;
      if (!slug) fail("which prototype? proto.mjs zip <slug> [vN]");
      const { zip, filename } = buildZip(ws, slug, vArg);
      const dir = path.join(ws, "exports");
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, filename);
      fs.writeFileSync(file, zip);
      out(file);
      return;
    }

    case "serve": {
      const ws = workspace();
      const alive = aliveServer(ws);
      if (alive) { out(`proto studio already running at ${alive.url}`); return; }
      const port = +(process.env.PROTO_PORT || args[0] || DEFAULT_PORT);
      await startServer(ws, port);
      return;
    }

    case "open": case "url": {
      const ws = workspace();
      const s = await ensureServer(ws);
      const slug = args[0];
      if (slug && !fs.existsSync(path.join(ws, "prototypes", slug))) fail(`no prototype called "${slug}".`);
      const url = s.url + (slug ? `/p/${slug}/` : "/");
      if (cmd === "open") openInBrowser(url);
      out(url);
      return;
    }

    case "stop": {
      const s = readJSON(serverFile());
      if (!s) { out("Not running."); return; }
      try { process.kill(s.pid, "SIGTERM"); out("Stopped."); } catch { out("Not running."); }
      fs.rmSync(serverFile(), { force: true });
      return;
    }

    default: fail(`unknown command "${cmd}". Run \`proto.mjs help\`.`);
  }
}

main().catch((e) => fail(e && e.stack || String(e)));
