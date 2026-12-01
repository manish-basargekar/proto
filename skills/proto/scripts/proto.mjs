#!/usr/bin/env node
// proto: workspace, versions, local studio and zip export for HTML prototypes.
// Zero dependencies: Node 18+ and git. Run `node proto.mjs help`.

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_DIR = process.env.PROTO_HOME || path.join(os.homedir(), ".proto");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
const DEFAULT_WORKSPACE = process.env.PROTO_HOME ? path.join(process.env.PROTO_HOME, "Prototypes") : path.join(os.homedir(), "Prototypes");
const DEFAULT_PORT = 4848;
const VERSION = JSON.parse(fs.readFileSync(path.join(SKILL_DIR, "proto.json"), "utf8")).version;

// ---------- small helpers ----------

const out = (s = "") => process.stdout.write(s + "\n");
function fail(msg, code = 1) { process.stderr.write("proto: " + msg + "\n"); process.exit(code); }
// For code the studio server also runs: throw this instead of fail(), so a bad request can't stop the server.
class UserError extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

function readJSON(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function git(ws, args, opts = {}) {
  const r = spawnSync("git", args, { cwd: ws, encoding: opts.buffer ? "buffer" : "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.error) throw new UserError("git is not installed. Install it (macOS: run `xcode-select --install`) and try again.");
  if (r.status !== 0 && !opts.allowFail) throw new UserError(`git ${args.join(" ")} failed:\n${(r.stderr || "").toString().trim()}`);
  if (opts.buffer) return r.stdout;
  return opts.raw ? (r.stdout || "") : (r.stdout || "").trim();
}

// Flags: unfinished features, off until turned on for this computer (proto.mjs flag <name> on).
const FLAGS = {
  share: "Share link: publish a saved version to Cloudflare (a static Worker per version)",
  motion: "Motion in the studio's View: play the prototype at 1×, ¼× or 0.1× speed",
  appearance: "Appearance in the studio's View: a dark or light studio (off: always dark)",
};
const flagOn = (name) => !!(readJSON(CONFIG_FILE, {}).flags || {})[name];

function slugOk(slug) { return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || "") && slug !== "brand"; }

function workspace({ required = true } = {}) {
  const env = process.env.PROTO_WORKSPACE;
  const cfg = readJSON(CONFIG_FILE, {});
  const ws = env || cfg.workspace;
  if (ws && fs.existsSync(path.join(ws, "proto.workspace.json"))) return ws;
  if (required) fail("no workspace yet. Run `proto.mjs init` first.", 3);
  return null;
}

// Copies a template folder, never overwriting; returns the files it created.
function copyDir(src, dest, vars = {}, created = []) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const name = entry.name === "_gitignore" ? ".gitignore" : entry.name;
    const s = path.join(src, entry.name), d = path.join(dest, name);
    if (entry.isDirectory()) { copyDir(s, d, vars, created); continue; }
    if (fs.existsSync(d)) continue; // never overwrite the user's files
    let text = fs.readFileSync(s);
    if (/\.(html|md|css|json|js)$/.test(name)) {
      let t = text.toString("utf8");
      for (const [k, v] of Object.entries(vars)) t = t.split(`{{${k}}}`).join(v);
      text = Buffer.from(t);
    }
    fs.writeFileSync(d, text);
    created.push(d);
  }
  return created;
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
  return raw.split("\0").filter((l) => l.length > 3).map((l) => l.slice(3)).filter((f) => !f.endsWith("/tune.json") && !f.includes("/sketches/"));
}

// Unsaved means the design changed. Notes (.md) are saved with the next version but don't count.
const isDesign = (f) => !f.endsWith(".md");
function unsavedDesign(ws, slug) { return dirtyPaths(ws).filter((p) => p.startsWith(`prototypes/${slug}/`) && isDesign(p)); }

// ---------- comments ----------
// Comments on elements live outside the prototype's folder, in .proto/comments/<slug>.json with a screenshot
// per comment beside it: they're feedback, not design, so they never go into a version, a zip or a link,
// and restoring a version keeps them.
const commentsFile = (ws, slug) => path.join(ws, ".proto", "comments", slug + ".json");
const commentShot = (ws, slug, n) => path.join(ws, ".proto", "comments", slug, n + ".png");
function readComments(ws, slug) { const l = readJSON(commentsFile(ws, slug), []); return Array.isArray(l) ? l : []; }
function writeComments(ws, slug, list) { fs.mkdirSync(path.dirname(commentsFile(ws, slug)), { recursive: true }); writeJSON(commentsFile(ws, slug), list); }
const commentAddress = (slug, c) => [slug, c.latest ? "" : c.version, c.option].filter(Boolean).join(" ");
// The page at the comment's address and size, the element outlined and its pin drawn, for the AI to look at.
async function shootComment(ws, slug, c, base) {
  try {
    const { launch } = await import(pathToFileURL(path.join(SKILL_DIR, "scripts", "browser.mjs")).href);
    const b = await launch(); if (b.error) return;
    try {
      const pg = await b.newPage();
      await pg.size(Math.min(Math.max(c.frame.w, 320), 2560), Math.min(Math.max(c.frame.h, 320), 2000));
      await pg.goto(`${base}/f/${slug}${c.latest || !c.version ? "" : "@" + c.version}/?proto-bare${c.option ? "&o=" + encodeURIComponent(c.option.toLowerCase()) : ""}`);
      const [fx, fy] = c.at || [1, 0];
      await pg.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(c.selector)}); if (!el) return;
        el.scrollIntoView({ block: "center" });
        const r = el.getBoundingClientRect(), box = document.createElement("div"), pin = document.createElement("div");
        box.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;border-radius:3px;outline:2px solid #2f6bff;outline-offset:3px;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px";
        pin.textContent = ${JSON.stringify(String(c.n))};
        pin.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;width:24px;height:24px;border-radius:12px 12px 12px 2px;background:#2f6bff;color:#fff;font:600 11px/24px system-ui,sans-serif;text-align:center;left:" + (r.left + r.width * ${fx} - 6) + "px;top:" + (r.top + r.height * ${fy} - 20) + "px";
        document.body.append(box, pin);
      })(); new Promise((r) => setTimeout(r, 150))`);
      const png = await pg.png();
      fs.mkdirSync(path.dirname(commentShot(ws, slug, c.n)), { recursive: true });
      fs.writeFileSync(commentShot(ws, slug, c.n), png);
    } finally { await b.close(); }
  } catch { /* no browser: the comment works without its screenshot */ }
}

function protoDirFor(ws, slug) {
  if (slug === "brand") return path.join(ws, "brand");
  return path.join(ws, "prototypes", slug);
}
function listSketches(ws, slug) {
  const dir = path.join(ws, "prototypes", slug, "sketches");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".excalidraw")).map((f) => {
    const name = f.replace(/\.excalidraw$/, "");
    const scene = readJSON(path.join(dir, f), {});
    const els = (scene.elements || []).filter((e) => !e.isDeleted);
    const texts = els.filter((e) => e.type === "text" && e.text).map((e) => ({ text: e.text.replace(/\s+/g, " ").trim(), x: Math.round(e.x), y: Math.round(e.y) }));
    const shapes = {};
    for (const e of els) if (e.type !== "text") shapes[e.type] = (shapes[e.type] || 0) + 1;
    return { name, png: path.join(dir, name + ".png"), address: scene.proto && scene.proto.address, updated: (scene.proto && scene.proto.saved) || fs.statSync(path.join(dir, f)).mtime.toISOString(), texts, shapes };
  }).sort((a, b) => (a.updated < b.updated ? 1 : -1));
}
function brandThemes(ws) {
  const b = readJSON(path.join(ws, "brand", "brand.json"), {});
  return Array.isArray(b.themes) ? b.themes.filter((t) => typeof t === "string") : [];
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
      let newest = stat.mtimeMs;
      const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const full = path.join(d, f.name); if (f.isDirectory()) walk(full); else newest = Math.max(newest, fs.statSync(full).mtimeMs); } };
      walk(path.join(dir, slug));
      const versions = tags[slug] || [];
      const changed = dirty.filter((p) => p.startsWith(`prototypes/${slug}/`) && isDesign(p));
      // When the design last changed without a save: the studio shows "Editing…" while it's recent.
      const edited = Math.max(0, ...changed.map((p) => { try { return fs.statSync(path.join(ws, p)).mtimeMs; } catch { return 0; } }));
      return {
        slug, title: meta.title || titleFromSlug(slug), brief: meta.brief || "",
        created: meta.created || stat.birthtime.toISOString(),
        modified: new Date(newest).toISOString(),
        versions, unsaved: changed.length > 0, edited: edited ? new Date(edited).toISOString() : null,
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

function pickVersion(ws, slug, versionArg) {
  if (!slugOk(slug) || !fs.existsSync(path.join(ws, "prototypes", slug))) throw new UserError(`there's no prototype called ${slug}.`);
  const versions = allTags(ws)[slug] || [];
  if (versionArg) {
    const v = versions.find((x) => x.version === versionArg || String(x.n) === String(versionArg).replace(/^v/, ""));
    if (!v) throw new UserError(`${slug} has no version ${versionArg}. Saved versions: ${versions.map((x) => x.version).join(", ") || "none"}.`);
    return v;
  }
  const v = versions[0];
  if (!v) throw new UserError(`${slug} has no saved version yet. Save it first: proto.mjs save ${slug} "<what it is>"`, 2);
  if (unsavedDesign(ws, slug).length)
    throw new UserError(`${slug} has unsaved changes since ${v.version}. Save first (proto.mjs save ${slug} "<what changed>") or pass a version.`, 2);
  return v;
}

// A saved version as files that work anywhere: the prototype and brand/, runtime inlined.
function bundle(ws, slug, v) {
  const meta = readJSON(path.join(ws, "prototypes", slug, "proto.json"), {});
  const title = meta.title || titleFromSlug(slug);
  const files = filesAt(ws, slug, v.tag).map((f) => {
    let data = f.data;
    if (f.path.startsWith(`prototypes/${slug}/`) && f.path.endsWith(".html"))
      data = Buffer.from(injectRuntime(data.toString("utf8"), { mode: "zip", version: v.version, label: v.label }));
    return { path: f.path, data };
  });
  return { title, files, entry: `prototypes/${slug}/` };
}

function buildZip(ws, slug, versionArg) {
  const v = pickVersion(ws, slug, versionArg);
  const { title, files } = bundle(ws, slug, v);
  const root = `${slug}-${v.version}`;
  const entries = files.map((f) => ({ name: `${root}/${f.path}`, data: f.data, date: new Date(v.date) }));
  const entry = `prototypes/${slug}/index.html`;
  entries.unshift({ name: `${root}/Open ${title}.html`, data: Buffer.from(
    `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title><meta http-equiv="refresh" content="0; url=${encodeURI(entry)}"><a href="${encodeURI(entry)}">Open ${escapeHtml(title)}</a>\n`) });
  entries.push({ name: `${root}/README.txt`, data: Buffer.from(
    `${title} (${v.version}: ${v.label})\n\nOpen "Open ${title}.html" in a browser. Works offline.\n` +
    `Made with proto ${VERSION}. https://proto.mnsh.me\n`) });
  return { zip: makeZip(entries), filename: `${root}.zip`, version: v };
}

// ---------- share: publish a saved version to a link ----------
// The share button and `proto share` don't know where a link is hosted: a publisher does. Each publisher has
// status() (ready? signed in as whom? where to?) and publish() (put this folder online, return its link).
// Today: Cloudflare on the designer's own Cloudflare login, into their own account or a team account
// they're a member of (`proto sharing account <id>`). Each shared version is its own static Worker with its
// own workers.dev link. (It used Pages; Wrangler 4.16x quietly turns `pages` commands into Workers deploys
// with a guessed config, which broke sharing, so it now deploys Workers itself.) A hosted publisher can
// join PUBLISHERS later.
// Links are public: anyone with the URL can open them. A version shared twice keeps its first link.

function runCmd(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    let out = "";
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts });
    child.stdout.on("data", (d) => (out += d)); child.stderr.on("data", (d) => (out += d));
    child.on("error", (e) => resolve({ code: 127, out: String(e.message) }));
    child.on("close", (code) => resolve({ code, out }));
  });
}

function wranglerCmd() {
  if (spawnSync("wrangler", ["--version"], { stdio: "ignore" }).status === 0) return ["wrangler", []];
  const npx = path.join(path.dirname(process.execPath), process.platform === "win32" ? "npx.cmd" : "npx");
  return [fs.existsSync(npx) ? npx : "npx", ["-y", "wrangler@4"]];
}

// Who is sharing: a short handle for project names and the shares record (git name, else the computer's user).
function sharerHandle() {
  const r = spawnSync("git", ["config", "user.name"], { encoding: "utf8" });
  const name = (r.status === 0 && r.stdout.trim()) || os.userInfo().username || "designer";
  return name.toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9]+/g, "").slice(0, 16) || "designer";
}
const shareConfig = () => ({ via: "cloudflare", ...(readJSON(CONFIG_FILE, {}).share || {}) });
function saveShareConfig(share) { writeJSON(CONFIG_FILE, { ...readJSON(CONFIG_FILE, {}), share }); }

// Signed out, as opposed to signed in with a warning (Wrangler's "missing some expected OAuth scopes" warning
// also says "run `wrangler login`", which used to read as signed out).
const signedOut = (out) => !/You are logged in/i.test(out) && /not authenticated|not logged in|wrangler login|CLOUDFLARE_API_TOKEN|Authentication error/i.test(out);

const cloudflare = {
  label: "Cloudflare",
  run(args, cfg, cwd) {
    const env = { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" };
    if (cfg.account) env.CLOUDFLARE_ACCOUNT_ID = cfg.account;
    const [cmd, pre] = wranglerCmd();
    return runCmd(cmd, [...pre, ...args], { env, cwd: cwd || os.tmpdir() });
  },
  problem(out, cfg) {
    if (signedOut(out))
      return "Sign in to Cloudflare once: run `npx wrangler login` in Terminal (it opens the browser), then share again.";
    if (/more than one account/i.test(out))
      return "Your Cloudflare login can publish to more than one account. Pick one: `proto sharing` lists them.";
    if (cfg.account && /not a member|does not have access|Unauthorized|10000|forbidden/i.test(out))
      return "Your Cloudflare login isn't a member of the team account. Ask its owner to invite your email in Cloudflare (Manage account → Members).";
    if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|fetch failed/i.test(out)) return "Couldn't reach Cloudflare. Check the internet connection and try again.";
    return "Cloudflare didn't accept it:\n" + out.trim().split("\n").slice(-6).join("\n");
  },
  // Signed in? As whom? Which accounts can this login publish to?
  async status(cfg) {
    const r = await this.run(["whoami"], {});
    const out = r.out;
    if (r.code === 127) return { ready: false, problem: "Node's npx is missing, so Cloudflare's tool (wrangler) can't run. Install Node from nodejs.org." };
    if (signedOut(out)) return { ready: false, signedIn: false, problem: this.problem(out, cfg) };
    const email = (out.match(/email ([^\s!.]+@[^\s!]+?)[.!]?\s/i) || [])[1] || null;
    const accounts = [...out.matchAll(/│\s*([^│\n]+?)\s*│\s*([0-9a-f]{32})\s*│/g)].map((m) => ({ name: m[1], id: m[2] }));
    if (r.code) return { ready: false, signedIn: !!email, email, accounts, problem: this.problem(out, cfg) };
    const to = cfg.account ? accounts.find((a) => a.id === cfg.account) : accounts.length === 1 ? accounts[0] : null;
    let problem = null;
    if (cfg.account && !to) problem = "Your Cloudflare login isn't a member of the team account set for sharing. Ask its owner to invite your email, or run `proto sharing own`.";
    else if (!to) problem = "Your Cloudflare login can publish to more than one account. Pick one: proto sharing account <id>.";
    return { ready: !problem, signedIn: true, email, accounts, to, team: !!cfg.account, problem };
  },
  // One name per designer per account; each shared version deploys as its own static Worker, named
  // <name>-<slug>-<version>, so every version keeps its own link.
  async publish(cfg, { dir, branch, message }) {
    const where = cfg.account || "own";
    const projects = { ...(cfg.projects || {}) };
    if (!cfg.projects && cfg.project && cfg.created) projects[where] = cfg.project; // config from before team accounts
    if (!projects[where]) {
      projects[where] = `proto-${cfg.account ? sharerHandle() + "-" : ""}${crypto.randomBytes(3).toString("hex")}`;
      saveShareConfig({ ...shareConfig(), projects });
    }
    const name = `${projects[where]}-${branch}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").slice(0, 63).replace(/-+$/, "");
    // Our own config in its own folder, so Wrangler never guesses one (autoconfig) or picks up a stray config.
    const conf = fs.mkdtempSync(path.join(os.tmpdir(), "proto-deploy-"));
    try {
      fs.writeFileSync(path.join(conf, "wrangler.jsonc"), JSON.stringify({
        name, compatibility_date: "2025-06-01", workers_dev: true, preview_urls: false,
        assets: { directory: dir, html_handling: "auto-trailing-slash", not_found_handling: "404-page" },
      }, null, 2));
      const r = await this.run(["deploy", "--config", path.join(conf, "wrangler.jsonc"), "--autoconfig=false", "--message", message.slice(0, 100)], cfg, conf);
      if (r.code) throw new UserError(this.problem(r.out, cfg));
      const url = ((r.out.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/gi) || []).pop() || "").replace(/\/$/, "");
      if (!url) throw new UserError(this.problem(r.out, cfg));
      return { url, project: name, account: cfg.account || null };
    } finally {
      fs.rmSync(conf, { recursive: true, force: true });
    }
  },
};
const PUBLISHERS = { cloudflare };
function publisherFor(cfg) {
  const p = PUBLISHERS[cfg.via];
  if (!p) throw new UserError(`Unknown way to share: "${cfg.via}". Run \`proto sharing own\` to use your own Cloudflare account.`);
  return p;
}

const sharing = new Map();
function shareVersion(ws, slug, versionArg) {
  const v = pickVersion(ws, slug, versionArg);
  const key = `${slug}@${v.version}`;
  if (!sharing.has(key)) sharing.set(key, doShare(ws, slug, v).finally(() => sharing.delete(key)));
  return sharing.get(key);
}

async function doShare(ws, slug, v) {
  const sharesFile = path.join(ws, ".proto", "shares.json");
  const shares = readJSON(sharesFile, {});
  const key = `${slug}@${v.version}`;
  if (shares[key]) return { url: shares[key].url, version: v.version, reused: true };

  const cfg = shareConfig(), pub = publisherFor(cfg);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "proto-share-"));
  try {
    const { title, files, entry } = bundle(ws, slug, v);
    const { keep, left } = forLink(files, slug);
    for (const f of keep) { const to = path.join(dir, f.path); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, f.data); }
    fs.writeFileSync(path.join(dir, "index.html"),
      `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title><meta http-equiv="refresh" content="0; url=${encodeURI(entry)}"><a href="${encodeURI(entry)}">Open ${escapeHtml(title)}</a>\n`);
    const r = await pub.publish(cfg, { dir, branch: `${slug}-${v.version}`, message: `${slug} ${v.version}: ${v.label}` });
    shares[key] = { url: r.url, shared: new Date().toISOString(), title, label: v.label, by: sharerHandle(), via: cfg.via, account: r.account, project: r.project };
    writeJSON(sharesFile, shares);
    return { url: r.url, version: v.version, reused: false, left };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// A public link carries only what the page uses: the prototype's pages, the brand, and every file a shipped
// page, style or script names (by file name, or by its folder for paths built in code). Briefs, notes,
// sketches, reference images and build scripts stay behind; `left` lists what was held back.
function forLink(files, slug) {
  const root = `prototypes/${slug}/`;
  const TEXT = /\.(html?|css|m?js|json|svg|txt|csv|glsl|frag|vert)$/i;
  const never = (f) => /\.md$/i.test(f.path) || /\/(proto|tune)\.json$/.test(f.path) || f.path.startsWith(`${root}sketches/`);
  const allowed = files.filter((f) => !never(f));
  const keep = allowed.filter((f) => !f.path.startsWith(root) || /\.html?$/i.test(f.path));
  let rest = allowed.filter((f) => !keep.includes(f));
  let text = keep.filter((f) => TEXT.test(f.path)).map((f) => f.data.toString("utf8")).join("\n");
  for (let grew = true; grew; ) {
    grew = false;
    rest = rest.filter((f) => {
      const parts = f.path.slice(root.length).split("/"), name = parts.pop(), folder = parts.length ? parts.pop() + "/" : null;
      if (!text.includes(name) && !(folder && text.includes(folder))) return true;
      keep.push(f);
      if (TEXT.test(f.path)) text += "\n" + f.data.toString("utf8");
      grew = true;
      return false;
    });
  }
  return { keep, left: rest.map((f) => f.path.slice(root.length)) };
}

// `proto sharing`: where links go, whether it's ready, and the links shared from this workspace.
async function sharingCommand(ws, args) {
  const [what, id] = args;
  const cfg = shareConfig();
  if (what === "own") { const { account, ...rest } = cfg; saveShareConfig({ ...rest, via: "cloudflare" }); out("Links go to your own Cloudflare account."); }
  else if (what === "account") {
    if (!/^[0-9a-f]{32}$/i.test(id || "")) fail("give the team's Cloudflare account ID (32 letters and digits, on the account's Overview page): proto sharing account <id>");
    saveShareConfig({ ...cfg, via: "cloudflare", account: id.toLowerCase() });
    out("Links go to the team's Cloudflare account.");
  } else if (what) fail("proto sharing [own | account <id>]");
  const now = shareConfig(), st = await publisherFor(now).status(now);
  out(`Sharing: ${publisherFor(now).label}, ${now.account ? "team account" : "your own account"}.`);
  if (st.email) out(`Signed in to Cloudflare as ${st.email}.`);
  if (st.to) out(`Links go to: ${st.to.name} (${st.to.id}).`);
  if (st.accounts && st.accounts.length > 1 && !st.to) for (const a of st.accounts) out(`  ${a.name}  ${a.id}`);
  out(st.ready ? "Ready to share." : `Not ready: ${st.problem}`);
  const shares = Object.entries(readJSON(path.join(ws, ".proto", "shares.json"), {}));
  if (shares.length) {
    out(""); out(`Shared from this workspace (${shares.length}):`);
    for (const [k, x] of shares.sort((a, b) => (a[1].shared < b[1].shared ? 1 : -1))) out(`  ${k.replace("@", " ")}  ${x.url}`);
  }
}

// ---------- studio server ----------

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".avif": "image/avif", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg",
  ".wav": "audio/wav", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
  ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
  ".wasm": "application/wasm", ".excalidraw": "application/json; charset=utf-8",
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
  const clients = new Set(), gotos = new Map();
  const studio = await import(pathToFileURL(path.join(SKILL_DIR, "scripts", "studio.mjs")).href);
  const STUDIO_DIR = path.join(SKILL_DIR, "studio");
  const page = (name) => fs.readFileSync(path.join(STUDIO_DIR, name), "utf8");

  const emit = (event, data) => {
    for (const res of clients) { try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch { clients.delete(res); } }
  };
  let timer = null, vtimer = null, lastPath = "";
  try {
    const watcher = fs.watch(ws, { recursive: true }, (_e, file) => {
      if (!file) return;
      const p = file.split(path.sep).join("/");
      if (p.startsWith(".git/")) {
        if (p.startsWith(".git/refs/tags") || p === ".git/packed-refs" || p === ".git/HEAD" || p.startsWith(".git/refs/heads")) {
          clearTimeout(vtimer); vtimer = setTimeout(() => emit("versions", {}), 150);
        }
        return;
      }
      if (p.startsWith(".proto/comments/") && p.endsWith(".json")) { emit("comments", { slug: path.basename(p, ".json") }); return; }
      if (p.startsWith("exports/") || p.startsWith(".proto/") || p.includes(".DS_Store")) return;
      lastPath = p;
      clearTimeout(timer);
      timer = setTimeout(() => emit("change", { path: lastPath }), 80);
    });
    watcher.on("error", (e) => process.stderr.write(`proto: file watch error: ${e.message}\n`));
  } catch { /* recursive watch unsupported: no live reload */ }

  const readBody = (req, limit = 1e6) => new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const p = decodeURIComponent(url.pathname);
      const send = (status, body, type = "text/html; charset=utf-8", extra = {}) => {
        res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...extra });
        res.end(body);
      };
      const exists = (slug) => slugOk(slug) && fs.existsSync(path.join(ws, "prototypes", slug));

      // Reuse an open studio tab: `proto open` asks the tabs to go somewhere (goto); the first tab to claim
      // it does, and the command opens a new tab only when none does.
      if (p === "/__proto/api/goto" && req.method === "POST") {
        const to = url.searchParams.get("path") || "/";
        if (!/^\/[a-z0-9/_-]*$/i.test(to)) return send(400, "{}", TYPES[".json"]);
        const id = crypto.randomBytes(6).toString("hex");
        const won = await new Promise((resolve) => {
          const t = setTimeout(() => { gotos.delete(id); resolve(false); }, clients.size ? 900 : 0);
          gotos.set(id, () => { clearTimeout(t); gotos.delete(id); resolve(true); });
          emit("goto", { id, path: to });
        });
        return send(200, JSON.stringify({ reused: won }), TYPES[".json"]);
      }
      const cm = p.match(/^\/__proto\/api\/claim\/([0-9a-f]+)$/);
      if (cm && req.method === "POST") {
        const claim = gotos.get(cm[1]);
        if (claim) claim();
        return send(200, JSON.stringify({ won: !!claim }), TYPES[".json"]);
      }

      if (p === "/__proto/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
        res.write("retry: 1000\n\n");
        clients.add(res); req.on("close", () => clients.delete(res)); res.on("error", () => clients.delete(res));
        return;
      }
      if (p === "/__proto/runtime.js") return send(200, runtimeSource(), TYPES[".js"]);
      if (p.startsWith("/__proto/vendor/")) {
        const VENDOR = path.join(SKILL_DIR, "vendor");
        const file = path.join(VENDOR, p.slice("/__proto/vendor/".length));
        if (!file.startsWith(VENDOR + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(404, "Not found", TYPES[".txt"]);
        return send(200, fs.readFileSync(file), typeOf(file), { "Cache-Control": "max-age=3600" });
      }
      if (p === "/favicon.ico") return send(200, studio.FAVICON_SVG, TYPES[".svg"]);
      if (p.startsWith("/__proto/studio/")) {
        const file = path.join(STUDIO_DIR, p.slice("/__proto/studio/".length));
        if (!file.startsWith(STUDIO_DIR + path.sep) || !fs.existsSync(file)) return send(404, "Not found", TYPES[".txt"]);
        return send(200, fs.readFileSync(file), typeOf(file));
      }
      if (p === "/__proto/api/workspace") return send(200, JSON.stringify({ path: ws, short: ws.replace(os.homedir(), "~"), version: VERSION }), TYPES[".json"]);
      if (p === "/__proto/api/brand") {
        const read = (f) => (fs.existsSync(path.join(ws, "brand", f)) ? fs.readFileSync(path.join(ws, "brand", f), "utf8") : "");
        return send(200, JSON.stringify({ html: studio.md(read("BRAND.md")), tokens: studio.tokensFrom(read("tokens.css")), themes: brandThemes(ws) }), TYPES[".json"]);
      }
      if (p === "/__proto/api/prototypes") return send(200, JSON.stringify(listPrototypes(ws)), TYPES[".json"]);

      let m = p.match(/^\/__proto\/api\/p\/([a-z0-9-]+)$/);
      if (m) {
        if (!exists(m[1])) return send(404, "{}", TYPES[".json"]);
        const item = listPrototypes(ws).find((x) => x.slug === m[1]);
        return send(200, JSON.stringify({ ...item, themes: brandThemes(ws) }), TYPES[".json"]);
      }
      m = p.match(/^\/__proto\/api\/save\/([a-z0-9-]+)$/);
      if (m && req.method === "POST") {
        if (!exists(m[1])) return send(404, "{}", TYPES[".json"]);
        if (!unsavedDesign(ws, m[1]).length) return send(409, JSON.stringify({ error: "Nothing to save." }), TYPES[".json"]);
        return send(200, JSON.stringify(save(ws, m[1], "Saved from the studio")), TYPES[".json"]);
      }
      m = p.match(/^\/__proto\/api\/tune\/([a-z0-9-]+)$/);
      if (m && req.method === "POST") {
        if (!exists(m[1])) return send(404, "{}", TYPES[".json"]);
        const body = JSON.parse(await readBody(req));
        writeJSON(path.join(ws, "prototypes", m[1], "tune.json"), body);
        return send(200, "{}", TYPES[".json"]);
      }
      m = p.match(/^\/__proto\/api\/capture\/([a-z0-9-]+)$/);
      if (m) {
        if (!exists(m[1])) return send(404, "No such prototype", TYPES[".txt"]);
        const { launch } = await import(pathToFileURL(path.join(SKILL_DIR, "scripts", "browser.mjs")).href);
        const b = await launch();
        if (b.error) return send(503, "Can't take a screenshot: " + b.error, TYPES[".txt"]);
        try {
          const pg = await b.newPage();
          const w = Math.min(Math.max(+url.searchParams.get("w") || 1280, 320), 2560), h = Math.min(Math.max(+url.searchParams.get("h") || 800, 320), 2000);
          await pg.size(w, h);
          const v = url.searchParams.get("v"), o = url.searchParams.get("o");
          await pg.goto(`http://127.0.0.1:${server.address().port}/f/${m[1]}${v ? "@" + v : ""}/?proto-bare${o ? "&o=" + encodeURIComponent(o) : ""}`);
          const theme = url.searchParams.get("theme"); let vars = {};
          try { vars = JSON.parse(url.searchParams.get("tune") || "{}"); } catch {}
          if (theme || Object.keys(vars).length) await pg.eval(`window.proto && (${JSON.stringify(theme)} && window.proto.theme(${JSON.stringify(theme)}), window.proto.tune({}, ${JSON.stringify(vars)})); new Promise((r) => setTimeout(r, 150))`);
          return send(200, await pg.png(), "image/png");
        } finally { await b.close(); }
      }
      m = p.match(/^\/__proto\/api\/sketch\/([a-z0-9-]+)$/);
      if (m && req.method === "POST") {
        if (!exists(m[1])) return send(404, "{}", TYPES[".json"]);
        const body = JSON.parse(await readBody(req, 40e6));
        const name = String(body.name || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "sketch";
        const dir = path.join(ws, "prototypes", m[1], "sketches");
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, name + ".excalidraw"), JSON.stringify({ ...body.scene, proto: { address: body.address || null, saved: new Date().toISOString() } }));
        if (body.png) fs.writeFileSync(path.join(dir, name + ".png"), Buffer.from(String(body.png).replace(/^data:image\/png;base64,/, ""), "base64"));
        // Renamed: the sketch now lives under its new name only.
        const from = String(body.from || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
        if (from && from !== name) for (const ext of [".excalidraw", ".png"]) fs.rmSync(path.join(dir, from + ext), { force: true });
        return send(200, JSON.stringify({ name }), TYPES[".json"]);
      }
      m = p.match(/^\/__proto\/api\/comments\/([a-z0-9-]+)$/);
      if (m) {
        const slug = m[1];
        if (!exists(slug)) return send(404, "[]", TYPES[".json"]);
        if (req.method !== "POST") return send(200, JSON.stringify(readComments(ws, slug).map((c) => ({ ...c, shot: fs.existsSync(commentShot(ws, slug, c.n)) ? commentShot(ws, slug, c.n) : null }))), TYPES[".json"]);
        const body = JSON.parse(await readBody(req));
        const list = readComments(ws, slug), clip = (v, k) => String(v == null ? "" : v).slice(0, k);
        if (body.action === "add") {
          const note = clip(body.note, 4000).trim();
          if (!note || !body.selector) return send(400, JSON.stringify({ error: "A comment needs a note and an element." }), TYPES[".json"]);
          const at = Array.isArray(body.at) ? body.at.slice(0, 2).map((x) => Math.min(1, Math.max(0, +x || 0))) : null;
          const c = {
            n: Math.max(0, ...list.map((x) => x.n)) + 1, option: clip(body.option, 16) || null, version: clip(body.version, 16) || null, latest: !!body.latest,
            selector: clip(body.selector, 800), label: clip(body.label, 160), html: clip(body.html, 400), at, frame: { w: Math.round(+body.frame?.w) || 1280, h: Math.round(+body.frame?.h) || 800 },
            kind: body.kind === "new" ? "new" : "fix", note, status: "open", created: new Date().toISOString(),
          };
          list.push(c); writeComments(ws, slug, list);
          shootComment(ws, slug, c, `http://127.0.0.1:${server.address().port}`);
          return send(200, JSON.stringify(c), TYPES[".json"]);
        }
        const c = list.find((x) => x.n === +body.n);
        if (!c) return send(404, JSON.stringify({ error: "No such comment." }), TYPES[".json"]);
        if (body.action === "delete") { list.splice(list.indexOf(c), 1); fs.rmSync(commentShot(ws, slug, c.n), { force: true }); }
        else if (body.action === "reopen") { c.status = "open"; c.reopened = new Date().toISOString(); }
        else return send(400, JSON.stringify({ error: "Unknown action." }), TYPES[".json"]);
        writeComments(ws, slug, list);
        return send(200, JSON.stringify(c), TYPES[".json"]);
      }
      m = p.match(/^\/__proto\/api\/sketches\/([a-z0-9-]+)$/);
      if (m) return send(200, JSON.stringify(exists(m[1]) ? listSketches(ws, m[1]) : []), TYPES[".json"]);
      m = p.match(/^\/__proto\/api\/share\/([a-z0-9-]+)$/);
      if (m && req.method === "POST") {
        if (!flagOn("share")) return send(409, JSON.stringify({ error: "Share links are off." }), TYPES[".json"]);
        try { return send(200, JSON.stringify(await shareVersion(ws, m[1], url.searchParams.get("v") || undefined)), TYPES[".json"]); }
        catch (e) { return send(e instanceof UserError ? 409 : 500, JSON.stringify({ error: e.message }), TYPES[".json"]); }
      }
      m = p.match(/^\/__proto\/zip\/([a-z0-9-]+)$/);
      if (m) {
        const slug = m[1];
        const tags = allTags(ws)[slug] || [];
        const v = url.searchParams.get("v") || (tags[0] && tags[0].version);
        if (!v) return send(409, "Save a version first.", TYPES[".txt"]);
        let built; try { built = buildZip(ws, slug, v); } catch (e) { return send(409, e.message, TYPES[".txt"]); }
        const { zip, filename } = built;
        return send(200, zip, "application/zip", { "Content-Disposition": `attachment; filename="${filename}"` });
      }

      if (p === "/" || p === "/index.html") return send(200, page("gallery.html"));
      if (p === "/styles" || p === "/styles/") return send(200, page("brand.html"));

      // Studio: /p/<slug>[/vN][/<option>]
      m = p.match(/^\/p\/([a-z0-9-]+)(?:\/(v\d+))?(?:\/([a-z0-9]+))?\/?$/i);
      if (m) {
        const [, slug, version, option] = m;
        if (!exists(slug)) return send(404, page("not-found.html"));
        const meta = readJSON(path.join(ws, "prototypes", slug, "proto.json"), {});
        const state = { slug, version: version ? version.toLowerCase() : null, option: option ? option.toUpperCase() : null, flags: { share: flagOn("share"), motion: flagOn("motion"), appearance: flagOn("appearance") } };
        return send(200, page("shell.html").split("{{TITLE}}").join(escapeHtml(meta.title || titleFromSlug(slug))).split("{{STATE}}").join(JSON.stringify(state).replace(/</g, "\\u003c")));
      }

      // Frame, saved version: /f/<slug>@v<N>/...
      m = p.match(/^\/f\/([a-z0-9-]+)@v(\d+)(\/.*)?$/);
      if (m) {
        const [, slug, n, restRaw] = m;
        if (!restRaw) return send(302, "", TYPES[".txt"], { Location: `/f/${slug}@v${n}/${url.search}` });
        const rest = restRaw.endsWith("/") ? restRaw + "index.html" : restRaw;
        const data = git(ws, ["show", `${slug}@v${n}:prototypes/${slug}${rest}`], { buffer: true, allowFail: true });
        if (!data || !data.length) return send(404, "Not in this version.", TYPES[".txt"]);
        if (rest.endsWith(".html")) return send(200, injectRuntime(data.toString("utf8"), { mode: "frame" }));
        return send(200, data, typeOf(rest));
      }

      // Frame, latest work: /f/<slug>/... ; brand files: /brand/...
      m = p.match(/^\/f\/([a-z0-9-]+)(\/.*)?$/);
      let base, rest, slug = null;
      if (m) {
        slug = m[1];
        if (!m[2]) return send(302, "", TYPES[".txt"], { Location: `/f/${slug}/${url.search}` });
        base = path.join(ws, "prototypes", slug); rest = m[2];
      } else if (p.startsWith("/brand/")) {
        base = path.join(ws, "brand"); rest = p.slice("/brand".length);
      } else return send(404, page("not-found.html"));

      if (rest.endsWith("/")) rest += "index.html";
      const full = path.join(base, rest);
      if (!full.startsWith(base + path.sep) && full !== base) return send(403, "Forbidden", TYPES[".txt"]);
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        if (fs.existsSync(full) && fs.statSync(full).isDirectory()) return send(302, "", TYPES[".txt"], { Location: p + "/" + url.search });
        return send(404, "Not found", TYPES[".txt"]);
      }
      if (slug && full.endsWith(".html")) {
        const html = fs.readFileSync(full, "utf8");
        if (url.searchParams.has("proto-thumb")) return send(200, html); // gallery thumbnails: no chrome
        return send(200, injectRuntime(html, { mode: "frame" }));
      }
      const stream = fs.createReadStream(full);
      stream.on("open", () => { res.writeHead(200, { "Content-Type": typeOf(full), "Cache-Control": "no-store" }); stream.pipe(res); });
      stream.on("error", () => { if (!res.headersSent) send(404, "Not found", "text/plain; charset=utf-8"); else res.destroy(); });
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
  // Last resort: one bad request must never take the studio down. Log it and keep serving.
  const logError = (e) => process.stderr.write(`proto: ${new Date().toISOString()} ${(e && e.stack) || e}\n`);
  process.on("uncaughtException", logError); process.on("unhandledRejection", logError);
  writeJSON(serverFile(), { pid: process.pid, port: chosen, workspace: ws, url: `http://127.0.0.1:${chosen}` });
  out(`proto studio running at http://127.0.0.1:${chosen}  (workspace: ${ws})`);
  const cleanup = () => { const s = readJSON(serverFile()); if (s && s.pid === process.pid) fs.rmSync(serverFile(), { force: true }); process.exit(0); };
  process.on("SIGINT", cleanup); process.on("SIGTERM", cleanup);
}

async function ensureServer(ws) {
  const alive = aliveServer(ws);
  if (alive) return alive;
  const log = path.join(CONFIG_DIR, "server.log");
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  try { if (fs.statSync(log).size > 1e6) fs.rmSync(log); } catch {}
  const fd = fs.openSync(log, "a");
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "serve"], {
    detached: true, stdio: ["ignore", fd, fd], env: { ...process.env, PROTO_WORKSPACE: ws },
  });
  fs.closeSync(fd);
  child.unref();
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 100));
    const s = aliveServer(ws);
    if (s) return s;
  }
  fail(`the studio server didn't start. See ${log}, or run \`proto.mjs serve\` to see why.`);
}

// macOS: bring the browser tab showing the studio to the front. Only browsers that are running are asked, one
// at a time (naming one that isn't installed would make macOS ask where it is). macOS asks the designer for
// permission the first time; if refused, the tab still shows the prototype, it just doesn't come forward.
function bringTabForward(base) {
  if (process.platform !== "darwin") return;
  const ps = spawnSync("ps", ["-Ao", "comm"], { encoding: "utf8" }).stdout || "";
  const running = (app) => ps.split("\n").some((l) => l.trim().endsWith(`/${app}.app/Contents/MacOS/${app}`));
  const find = (app, select) => `tell application "${app}"
  repeat with w in windows
    set i to 0
    repeat with t in tabs of w
      set i to i + 1
      if URL of t starts with "${base}/" then
        ${select}
        set index of w to 1
        activate
        return "ok"
      end if
    end repeat
  end repeat
end tell`;
  const browsers = [
    ...["Google Chrome", "Arc", "Brave Browser", "Microsoft Edge", "Chromium"].map((app) => [app, find(app, "set active tab index of w to i")]),
    ["Safari", find("Safari", "set current tab of w to t")],
  ];
  for (const [app, script] of browsers) {
    if (!running(app)) continue;
    const r = spawnSync("osascript", ["-e", script], { encoding: "utf8", timeout: 4000 });
    if ((r.stdout || "").trim() === "ok") return;
  }
}

function openInBrowser(url) {
  const cmd = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try { spawn(cmd[0], cmd[1], { detached: true, stdio: "ignore" }).unref(); } catch {}
}

// ---------- Claude Code hooks (plugin installs only) ----------

async function readStdin() {
  if (process.stdin.isTTY) return {};
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  try { return JSON.parse(data || "{}"); } catch { return {}; }
}

async function hook(event) {
  const input = await readStdin();
  const ws = workspace({ required: false });
  if (!ws) return;
  const inside = (p) => p && path.resolve(p).startsWith(path.resolve(ws) + path.sep);

  if (event === "session-start") {
    const cwd = input.cwd || process.cwd();
    if (!inside(cwd) && path.resolve(cwd) !== path.resolve(ws)) return;
    const taste = fs.existsSync(path.join(ws, "TASTE.md")) ? fs.readFileSync(path.join(ws, "TASTE.md"), "utf8").replace(/<!--[\s\S]*?-->/g, "").trim() : "";
    const brand = fs.existsSync(path.join(ws, "brand", "BRAND.md")) ? fs.readFileSync(path.join(ws, "brand", "BRAND.md"), "utf8").replace(/<!--[\s\S]*?-->/g, "").split("\n").filter(Boolean).slice(0, 8).join("\n") : "";
    out(`This folder is a proto workspace (${ws}). Use the proto skill for prototype work here.`);
    if (brand) out(`\nBrand (brand/BRAND.md, first lines):\n${brand}`);
    if (taste) out(`\nTaste rules (TASTE.md), follow all of them:\n${taste.split("\n").slice(0, 60).join("\n")}`);
    return;
  }

  if (event === "post-edit") {
    const file = input.tool_input && (input.tool_input.file_path || input.tool_input.path);
    if (!inside(file)) return;
    const rel = path.relative(path.join(ws, "prototypes"), path.resolve(file));
    if (rel.startsWith("..") || !/\.(html?|css)$/.test(file)) return;
    const slug = rel.split(path.sep)[0];
    const checks = await import(pathToFileURL(path.join(SKILL_DIR, "scripts", "checks.mjs")).href);
    const found = checks.fileChecks(ws, slug).filter((f) => f.rule !== "brief" || !fs.existsSync(path.join(ws, "prototypes", slug, "BRIEF.md")));
    if (!found.length) return;
    process.stderr.write(`proto check (${slug}) after your edit:\n` + found.slice(0, 12).map((f) => `- [${f.rule}] ${f.msg}`).join("\n") + "\nFix these before continuing.\n");
    process.exit(2);
  }

  if (event === "stop") {
    if (input.stop_hook_active) return;
    const recent = Date.now() - 3 * 3600 * 1000;
    const unsaved = listPrototypes(ws).filter((p) => p.unsaved && new Date(p.edited).getTime() > recent).map((p) => p.slug);
    if (!unsaved.length) return;
    process.stderr.write(`Before finishing: ${unsaved.join(", ")} ${unsaved.length === 1 ? "has" : "have"} unsaved changes. For each: run proto check <slug> until it passes, then proto save <slug> "<what changed>". If the user asked you not to save, say so and stop.\n`);
    process.exit(2);
  }
}

// ---------- commands ----------

const HELP = `proto ${VERSION}: HTML prototypes with versions, a local studio and zip export.

Usage: node proto.mjs <command>

  where                      Print the workspace folder (or "none")
  init [folder]              Create the workspace (default ~/Prototypes)
  new <slug> [title]         Start a prototype in prototypes/<slug>/
  list                       All prototypes with their latest version
  check <slug>               Check the prototype; exits 1 if anything fails
  shots <slug> [vN]          Screenshot every option at desktop and phone size
  save <slug> "<label>"      Save a version (slug "brand" saves the brand)
  versions <slug>            List a prototype's saved versions
  restore <slug> <vN>        Bring back an old version as a new version
  tune <slug>                Print the values set in the studio's Tune panel
  sketches <slug>            List sketches and mark-ups: image path and the text in them
  comments <slug> [--all]    The user's comments on elements: address, element, note, screenshot
  comments <slug> done <n> "<reply>"  Mark a comment done, saying what you did
  zip <slug> [vN]            Export a version as a zip (works offline)
  share <slug> [vN]          Publish a version to a link anyone can open (Cloudflare, your own login; flag: share)
  sharing [own | account <id>]  Where links go and whether it's ready; set a team Cloudflare account (flag: share)
  flag [name on|off]         List flags, or turn an unfinished feature on or off on this computer
  open [slug] [--brand]      Start the studio if needed and open it in the browser
  url [slug]                 Like open, but only print the link
  serve                      Run the studio server in the foreground
  stop                       Stop the studio server
  hook <event>               Claude Code hooks: session-start, post-edit, stop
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
      const created = copyDir(path.join(SKILL_DIR, "templates", "workspace"), target, { CREATED: new Date().toISOString() });
      fs.mkdirSync(path.join(target, "prototypes"), { recursive: true });
      if (!fs.existsSync(path.join(target, ".git"))) git(target, ["init", "-q", "-b", "main"]);
      ensureIdentity(target);
      // A new workspace commits everything; an existing one only the template files just added, never the user's unsaved work.
      if (!existing) git(target, ["add", "-A"]);
      else if (created.length) git(target, ["add", "--", ...created.map((f) => path.relative(target, f))]);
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
      // Anything not in a version yet, sketches and Tune values included, is saved first: the folder is replaced.
      const changed = git(ws, ["status", "--porcelain", "-uall", "--", rel], { allowFail: true });
      if (changed) save(ws, slug, "Unsaved work before restoring " + v.version);
      fs.rmSync(path.join(ws, rel), { recursive: true, force: true });
      git(ws, ["checkout", v.tag, "--", rel]);
      save(ws, slug, `Restored ${v.version} (${v.label})`);
      return;
    }

    case "check": {
      const ws = workspace();
      const slug = args[0];
      if (!slug || !fs.existsSync(path.join(ws, "prototypes", slug))) fail(`no prototype called "${slug || ""}".`);
      const checks = await import(pathToFileURL(path.join(SKILL_DIR, "scripts", "checks.mjs")).href);
      const found = checks.fileChecks(ws, slug);
      const s = await ensureServer(ws);
      const b = await checks.browserChecks(ws, slug, s.url);
      found.push(...b.found);
      if (b.skipped) out(`(Browser checks skipped: ${b.skipped}.)`);
      if (!found.length) { out(`proto check ${slug}: all passed.`); return; }
      out(`proto check ${slug}: ${found.length} to fix`);
      const byRule = {};
      for (const f of found) (byRule[f.rule] ||= []).push(f.msg);
      for (const [rule, msgs] of Object.entries(byRule)) { out(`\n[${rule}]`); for (const m of msgs.slice(0, 15)) out("  - " + m); if (msgs.length > 15) out(`  …and ${msgs.length - 15} more`); }
      out(`\nFix these, or add <!-- proto-check-ignore: <rule> because <reason> --> to index.html and tell the user.`);
      process.exit(1);
    }

    case "shots": {
      const ws = workspace();
      const [slug, vArg] = args;
      if (!slug || !fs.existsSync(path.join(ws, "prototypes", slug))) fail(`no prototype called "${slug || ""}".`);
      const checks = await import(pathToFileURL(path.join(SKILL_DIR, "scripts", "checks.mjs")).href);
      const s = await ensureServer(ws);
      const r = await checks.shots(ws, slug, s.url, { themes: brandThemes(ws), version: vArg ? "v" + String(vArg).replace(/^v/, "") : null });
      if (r.error) fail("can't take screenshots: " + r.error);
      for (const f of r.files) out(f);
      return;
    }

    case "tune": {
      const ws = workspace();
      const f = path.join(ws, "prototypes", args[0] || "", "tune.json");
      if (!args[0] || !fs.existsSync(f)) { out("No Tune values saved yet."); return; }
      out(fs.readFileSync(f, "utf8").trim());
      return;
    }

    case "sketches": {
      const ws = workspace();
      const list = listSketches(ws, args[0] || "");
      if (!list.length) { out("No sketches yet."); return; }
      for (const s of list) {
        out(`${s.name}${s.address ? " (on " + s.address + ")" : ""}\n  image: ${s.png}`);
        if (s.texts.length) out("  text, top to bottom:\n" + [...s.texts].sort((a, b) => a.y - b.y || a.x - b.x).map((t) => `    - "${t.text}" at x ${t.x}, y ${t.y}`).join("\n"));
        const shapes = Object.entries(s.shapes).map(([k, v]) => `${v} ${k}`).join(", ");
        if (shapes) out("  shapes: " + shapes);
      }
      return;
    }

    case "comments": {
      const ws = workspace();
      const [slug, sub, nArg, ...rest] = args;
      if (!slug || !fs.existsSync(path.join(ws, "prototypes", slug))) fail(`no prototype called "${slug || ""}".`);
      const list = readComments(ws, slug);
      if (sub === "done") {
        const c = list.find((x) => x.n === +nArg);
        if (!c) fail(`${slug} has no comment ${nArg || ""}.`);
        const reply = rest.join(" ").replace(/\s+/g, " ").trim();
        if (!reply) fail(`say what you did: proto comments ${slug} done ${c.n} "<what you did>"`);
        Object.assign(c, { status: "done", reply, done: new Date().toISOString(), doneIn: ((allTags(ws)[slug] || [])[0] || {}).version || null });
        writeComments(ws, slug, list);
        out(`Comment ${c.n} marked done.`);
        return;
      }
      if (!list.length) { out(`No comments on ${slug}.`); return; }
      const open = list.filter((c) => c.status === "open"), all = sub === "--all";
      out(`${slug}: ${open.length} open, ${list.length - open.length} done`);
      for (const c of all ? list : open) {
        out(`\n#${c.n} · ${c.status === "done" ? "done" : c.kind === "new" ? "Try as an option" : "Change this"} · ${commentAddress(slug, c)}`);
        out(`  on: ${c.label} (${c.selector})`);
        if (c.html) out(`  html: ${c.html}`);
        out(`  note: ${c.note}`);
        if (c.reply) out(`  reply: ${c.reply}`);
        if (fs.existsSync(commentShot(ws, slug, c.n))) out(`  screenshot: ${commentShot(ws, slug, c.n)}`);
      }
      if (open.length) out(`\nChange this: change that option itself. Try as an option: keep it, and add an option with the change. Then check and save, and mark each one done: proto comments ${slug} done <n> "<what you did>"`);
      if (!all && list.length > open.length) out(`Done ones: proto comments ${slug} --all`);
      return;
    }

    case "hook": { await hook(args[0]); return; }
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

    case "flag": case "flags": {
      const [name, value] = args;
      const cfg = readJSON(CONFIG_FILE, {});
      if (!name) { for (const [k, d] of Object.entries(FLAGS)) out(`${(cfg.flags || {})[k] ? "on " : "off"}  ${k.padEnd(Math.max(...Object.keys(FLAGS).map((x) => x.length)))}  ${d}`); return; }
      if (!FLAGS[name]) fail(`no flag called ${name}. Flags: ${Object.keys(FLAGS).join(", ")}`);
      if (!["on", "off"].includes(value)) fail(`proto.mjs flag ${name} on|off`);
      writeJSON(CONFIG_FILE, { ...cfg, flags: { ...(cfg.flags || {}), [name]: value === "on" } });
      out(`${name} is ${value}. Reload the studio to see it.`);
      return;
    }

    case "share": {
      const ws = workspace();
      const [slug, vArg] = args;
      if (!slug) fail("which prototype? proto.mjs share <slug> [vN]");
      if (!flagOn("share")) fail("share links are off. Turn them on with: proto.mjs flag share on");
      const r = await shareVersion(ws, slug, vArg);
      out(r.url);
      if (r.left && r.left.length) out(`Left out (the page doesn't use them): ${r.left.join(", ")}`);
      return;
    }
    case "sharing": {
      if (!flagOn("share")) fail("share links are off. Turn them on with: proto.mjs flag share on");
      await sharingCommand(workspace(), args);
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
      const brandTab = args.includes("--brand");
      const slug = args.find((a) => !a.startsWith("--"));
      if (slug && !fs.existsSync(path.join(ws, "prototypes", slug))) fail(`no prototype called "${slug}".`);
      const where = brandTab ? "/styles" : slug ? `/p/${slug}` : "/";
      const url = s.url + where;
      if (cmd === "open") {
        // An open proto tab takes it (and comes to the front on a Mac); a new tab only when none is open.
        let reused = false;
        try { reused = (await (await fetch(`${s.url}/__proto/api/goto?path=${encodeURIComponent(where)}`, { method: "POST" })).json()).reused; } catch {}
        if (reused) bringTabForward(s.url);
        else openInBrowser(url);
        out(url);
        if (reused) out("Shown in the proto tab that was already open.");
        return;
      }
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

main().catch((e) => (e instanceof UserError ? fail(e.message, e.code) : fail(e && e.stack || String(e))));
