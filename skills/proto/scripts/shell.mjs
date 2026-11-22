// The studio shell: one prototype in a frame, with versions (left), Tune (right),
// option tabs (bottom), size, theme and export (top). Server-rendered skeleton;
// everything else happens in the inline script, talking to the frame's window.proto.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const MARK = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="1.5" y="1.5" width="15" height="15" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="5" width="8" height="8" rx="2" fill="currentColor"/></svg>`;

const CSS = `
*,*::before,*::after{box-sizing:border-box}*{margin:0;padding:0}
:root{color-scheme:light;
  --s-bg:#efefec;--s-panel:#fbfbfa;--s-text:#1a1a19;--s-muted:#6b6b66;--s-faint:#9a9a94;--s-line:rgba(0,0,0,.08);--s-line-2:rgba(0,0,0,.14);
  --s-hover:rgba(0,0,0,.045);--s-active:rgba(0,0,0,.075);--s-chip:#1a1a19;--s-chip-text:#fbfbfa;--s-warn-bg:#fff2c7;--s-warn:#6b5200;
  --s-ui:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;--s-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --s-ease:cubic-bezier(.23,1,.32,1)}
html,body{height:100%}
body{background:var(--s-bg);color:var(--s-text);font:13px/1.4 var(--s-ui);-webkit-font-smoothing:antialiased;overflow:hidden}
button{all:unset;box-sizing:border-box;cursor:pointer}
:focus-visible{outline:2px solid #2f5bea;outline-offset:2px;border-radius:6px}
.app{display:grid;grid-template-rows:48px 1fr;height:100dvh}
header{display:flex;align-items:center;gap:8px;padding:0 10px 0 14px;background:var(--s-panel);border-bottom:1px solid var(--s-line);min-width:0}
.home{display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px;text-decoration:none;color:inherit;padding:6px 8px;margin-left:-8px;border-radius:8px}
.crumb{color:var(--s-faint)}
.title{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.addr{font:12px/1 var(--s-mono);color:var(--s-muted);background:var(--s-hover);padding:5px 8px;border-radius:6px;white-space:nowrap}
.spacer{flex:1}
.hbtn{height:30px;padding:0 10px;border-radius:8px;display:inline-flex;align-items:center;gap:6px;color:var(--s-muted);white-space:nowrap;transition:background-color .15s ease,color .15s ease}
.hbtn[aria-pressed="true"]{color:var(--s-text);background:var(--s-active)}
.seg{display:inline-flex;background:var(--s-hover);border-radius:9px;padding:2px}
.seg button{height:26px;padding:0 10px;border-radius:7px;color:var(--s-muted);display:inline-flex;align-items:center}
.seg button[aria-pressed="true"]{background:var(--s-panel);color:var(--s-text);box-shadow:0 1px 2px rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.06)}
select{font:inherit;color:var(--s-text);background:var(--s-hover);border:0;border-radius:8px;height:30px;padding:0 8px}
.export{position:relative}
.export>button{height:30px;padding:0 12px;border-radius:8px;background:var(--s-chip);color:var(--s-chip-text);font-weight:500;display:inline-flex;align-items:center;gap:6px}
.menu{position:absolute;right:0;top:36px;z-index:20;min-width:260px;background:var(--s-panel);border-radius:12px;padding:6px;box-shadow:0 0 0 1px var(--s-line),0 12px 32px rgba(0,0,0,.14);
  transform-origin:top right;transition:opacity .15s var(--s-ease),transform .15s var(--s-ease)}
.menu[hidden]{display:block;opacity:0;transform:scale(.96);pointer-events:none;visibility:hidden}
.menu a,.menu button{display:flex;flex-direction:column;gap:2px;width:100%;padding:8px 10px;border-radius:8px;text-decoration:none;color:inherit}
.menu small{color:var(--s-muted);font-size:12px}
.menu hr{border:0;border-top:1px solid var(--s-line);margin:6px 4px}
@media (hover:hover){.hbtn:hover,.home:hover{background:var(--s-hover);color:var(--s-text)}.seg button:hover{color:var(--s-text)}.menu a:hover,.menu button:hover{background:var(--s-hover)}.export>button:hover{opacity:.88}}
.body{display:grid;grid-template-columns:auto 1fr auto;min-height:0}
aside{background:var(--s-panel);overflow:auto;min-height:0}
aside[hidden]{display:none}
.versions{width:248px;border-right:1px solid var(--s-line);padding:12px 8px}
.tune{width:300px;border-left:1px solid var(--s-line)}
.tune-head{display:flex;align-items:center;justify-content:space-between;padding:14px 14px 6px}
.tune-body{padding:0 6px 16px}
h2{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--s-faint);padding:4px 8px 8px}
.vlist{list-style:none;display:flex;flex-direction:column;gap:1px}
.vlist button{display:grid;grid-template-columns:34px 1fr;gap:2px 6px;width:100%;padding:8px;border-radius:8px;align-items:baseline}
.vlist button[aria-current="true"]{background:var(--s-active)}
@media (hover:hover){.vlist button:hover{background:var(--s-hover)}.vlist button[aria-current="true"]:hover{background:var(--s-active)}}
.vn{font:600 12px/1.4 var(--s-mono);font-variant-numeric:tabular-nums}
.vl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vt{grid-column:2;color:var(--s-faint);font-size:12px}
.pill{display:inline-block;font-size:11px;padding:1px 7px;border-radius:999px;background:var(--s-warn-bg);color:var(--s-warn);margin-left:4px}
.stage{position:relative;min-width:0;min-height:0;display:flex;align-items:stretch;justify-content:center;overflow:auto;padding:0}
.frame-wrap{position:relative;flex:1;max-width:100%;display:flex;transition:max-width .2s var(--s-ease)}
.frame-wrap.narrow{flex:none;margin:16px auto 132px;border-radius:20px;overflow:hidden;box-shadow:0 0 0 1px var(--s-line-2),0 12px 40px rgba(0,0,0,.12)}
iframe{border:0;width:100%;height:100%;background:#fff;display:block}
.dock{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;z-index:5;max-width:calc(100% - 24px);pointer-events:none}
.dock>*{pointer-events:auto}
.note{max-width:560px;padding:7px 12px;border-radius:10px;background:rgba(251,251,250,.94);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  box-shadow:0 0 0 1px var(--s-line),0 4px 16px rgba(0,0,0,.08);color:var(--s-muted);font-size:12.5px;line-height:1.45;text-align:center;text-wrap:balance}
.note b{color:var(--s-text);font-weight:600}
.pick{display:inline-block;font-size:11px;font-weight:600;padding:1px 7px;border-radius:999px;background:#2f5bea;color:#fff;margin-left:6px;vertical-align:1px}
.tabs{display:flex;align-items:center;gap:2px;padding:4px;border-radius:14px;background:rgba(22,22,21,.9);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);
  box-shadow:0 0 0 1px rgba(255,255,255,.07) inset,0 10px 30px rgba(0,0,0,.22),0 2px 6px rgba(0,0,0,.12);color:rgba(255,255,255,.62);max-width:100%;overflow-x:auto;scrollbar-width:none}
.tabs::-webkit-scrollbar{display:none}
.tabs button{height:32px;padding:0 12px;border-radius:10px;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;font-weight:500;transition:color .15s ease,background-color .15s ease}
.tabs .k{font:600 12px/1 var(--s-mono);color:rgba(255,255,255,.88)}
.tabs button[aria-current="true"]{background:#f6f6f3;color:#161615}
.tabs button[aria-current="true"] .k{color:#161615}
.tabs .dot{width:5px;height:5px;border-radius:50%;background:#7c9bff}
.tabs i{width:1px;height:18px;background:rgba(255,255,255,.14);margin:0 4px;flex:none}
.tabs .tool{padding:0 10px;color:rgba(255,255,255,.62);font-variant-numeric:tabular-nums}
.tabs .tool[aria-pressed="true"]{color:#fff;background:rgba(255,255,255,.12)}
@media (hover:hover){.tabs button:hover{color:#fff}.tabs button[aria-current="true"]:hover{color:#161615}}
.tabs button:active{transform:scale(.97)}
.toast{position:fixed;left:50%;top:60px;transform:translateX(-50%);background:var(--s-chip);color:var(--s-chip-text);padding:8px 14px;border-radius:10px;font-weight:500;z-index:30;transition:opacity .2s var(--s-ease),transform .2s var(--s-ease)}
.toast[hidden]{display:block;opacity:0;transform:translate(-50%,-6px);pointer-events:none}
.empty{margin:auto;color:var(--s-muted);text-align:center;padding:40px}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (max-width:900px){.versions{width:200px}.tune{width:260px}.addr{display:none}}
`;

export function shellPage({ slug, title, version, option, studioVersion }) {
  const state = { slug, version: version || null, option: option || null };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · proto</title><link rel="icon" href="/favicon.ico" type="image/svg+xml">
<link rel="stylesheet" href="/__proto/vendor/dialkit.css">
<style>${CSS}</style></head><body>
<div class="app">
<header>
  <a class="home" href="/" title="All prototypes">${MARK}<span>proto</span></a>
  <span class="crumb">/</span>
  <span class="title">${esc(title)}</span>
  <span class="addr" id="addr" title="This view's address. Say it to your AI to point at exactly this."></span>
  <span class="spacer"></span>
  <button class="hbtn" id="t-versions" aria-pressed="true" title="Versions (V)">Versions</button>
  <div class="seg" role="group" aria-label="Size">
    <button data-size="wide" aria-pressed="true">Wide</button><button data-size="tablet" aria-pressed="false">Tablet</button><button data-size="phone" aria-pressed="false">Phone</button>
  </div>
  <select id="theme" aria-label="Theme" hidden></select>
  <button class="hbtn" id="t-tune" aria-pressed="false" title="Tune (T)" hidden>Tune</button>
  <div class="export">
    <button id="export" aria-haspopup="menu" aria-expanded="false">Export <span aria-hidden="true">▾</span></button>
    <div class="menu" id="menu" role="menu" hidden>
      <a id="m-zip" role="menuitem" download><span>Download zip</span><small id="m-zip-sub"></small></a>
      <button id="m-addr" role="menuitem"><span>Copy address</span><small>For your AI: “take <span id="m-addr-sub"></span>”</small></button>
      <button id="m-link" role="menuitem"><span>Copy link</span><small>Opens on this computer</small></button>
      <hr>
      <a id="m-raw" role="menuitem" target="_blank" rel="noreferrer"><span>Open without the studio</span><small>Just the prototype, in a new tab</small></a>
    </div>
  </div>
</header>
<div class="body">
  <aside class="versions" id="versions" aria-label="Versions"><h2>Versions</h2><ul class="vlist" id="vlist"></ul></aside>
  <main class="stage" id="stage">
    <div class="frame-wrap" id="wrap"><iframe id="frame" title="${esc(title)}"></iframe></div>
    <div class="dock" id="dock" hidden>
      <div class="note" id="note" hidden></div>
      <nav class="tabs" id="tabs" aria-label="Options"></nav>
    </div>
  </main>
  <aside class="tune" id="tune" aria-label="Tune" hidden><div class="tune-head"><h2 style="padding:0">Tune</h2></div><div class="tune-body" id="tune-body"></div></aside>
</div>
</div>
<div class="toast" id="toast" role="status" hidden></div>
<script src="/__proto/vendor/dialkit.js"></script>
<script>
(() => {
const S = window.__protoStudio = ${JSON.stringify(state).replace(/</g, "\\u003c")};
const $ = (id) => document.getElementById(id);
const frame = $("frame"), wrap = $("wrap");
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem("proto:" + k); localStorage.setItem("proto:" + k, v); } catch {} };
let info = { versions: [], unsaved: false, themes: [] };
let speed = 1, dataSet = "demo", size = LS("size") || "wide";
const SIZES = { wide: null, tablet: 834, phone: 390 };

const proto = () => { try { return frame.contentWindow.proto; } catch { return null; } };
const frameUrl = () => (S.version ? "/f/" + S.slug + "@" + S.version + "/" : "/f/" + S.slug + "/") + (S.option ? "?o=" + S.option.toLowerCase() : "");
const pageUrl = () => "/p/" + S.slug + (S.version ? "/" + S.version : "") + (S.option ? "/" + S.option.toLowerCase() : "");
const address = () => [S.slug, S.version, S.option].filter(Boolean).join(" ");
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1600); }
function ago(iso) { const s = (Date.now() - new Date(iso)) / 1000; if (s < 60) return "just now"; const u = [[60,"min"],[3600,"hr"],[86400,"day"],[604800,"wk"]]; let d = u[0]; for (const x of u) if (s >= x[0]) d = x; return Math.floor(s / d[0]) + " " + d[1] + " ago"; }

function syncChrome() {
  $("addr").textContent = address();
  $("m-addr-sub").textContent = address();
  history.replaceState(null, "", pageUrl());
  const latest = info.versions[0];
  const v = S.version || (latest && latest.version);
  const zip = $("m-zip");
  if (v) { zip.href = "/__proto/zip/" + S.slug + "?v=" + v; zip.removeAttribute("aria-disabled"); $("m-zip-sub").textContent = S.version ? "Version " + v : (info.unsaved ? v + ", the last saved version. Unsaved changes aren't in it." : "Version " + v); }
  else { zip.removeAttribute("href"); zip.setAttribute("aria-disabled", "true"); $("m-zip-sub").textContent = "Save a version first (ask your AI)"; }
  $("m-raw").href = frameUrl();
  for (const b of document.querySelectorAll(".vlist button")) b.setAttribute("aria-current", String((b.dataset.v || null) === S.version));
}

function renderVersions() {
  const ul = $("vlist"); ul.innerHTML = "";
  const rows = [{ v: null, n: "", label: "Latest", sub: info.unsaved ? "Unsaved changes" : "Same as " + ((info.versions[0] || {}).version || "nothing saved yet") }]
    .concat(info.versions.map((x) => ({ v: x.version, n: x.version, label: x.label, sub: ago(x.date) })));
  for (const r of rows) {
    const li = document.createElement("li"), b = document.createElement("button");
    if (r.v) b.dataset.v = r.v;
    b.innerHTML = '<span class="vn"></span><span class="vl"></span><span class="vt"></span>';
    b.children[0].textContent = r.n; b.children[1].textContent = r.label; b.children[2].textContent = r.sub;
    if (!r.v && info.unsaved) b.children[2].innerHTML = '<span class="pill">Unsaved changes</span>';
    b.title = r.label;
    b.addEventListener("click", () => { S.version = r.v; load(); });
    li.append(b); ul.append(li);
  }
  syncChrome();
}

async function fetchInfo() {
  const r = await fetch("/__proto/api/p/" + S.slug); info = await r.json();
  renderVersions();
  const sel = $("theme");
  if ((info.themes || []).length > 1) {
    sel.hidden = false; sel.innerHTML = info.themes.map((t) => "<option>" + t.replace(/</g, "&lt;") + "</option>").join("");
    sel.value = LS("theme") && info.themes.includes(LS("theme")) ? LS("theme") : info.themes[0];
  }
}

function renderTabs() {
  const p = proto(); const tabs = $("tabs"); const dock = $("dock");
  if (!p) { dock.hidden = true; return; }
  tabs.innerHTML = "";
  const opts = p.options || [];
  opts.forEach((o, i) => {
    const b = document.createElement("button");
    b.innerHTML = '<span class="k"></span><span class="n"></span>';
    b.querySelector(".k").textContent = o.key; b.querySelector(".n").textContent = o.name;
    if (o.pick) b.insertAdjacentHTML("beforeend", '<span class="dot" title="My pick"></span>');
    b.title = (i < 9 ? "(" + (i + 1) + ") " : "") + (o.note || "");
    b.setAttribute("aria-current", String(o.key === p.option));
    b.addEventListener("click", () => p.select(o.key));
    tabs.append(b);
  });
  if (opts.length) tabs.append(document.createElement("i"));
  const tool = (label, title, on, fn, pressed) => { const b = document.createElement("button"); b.className = "tool"; b.textContent = label; b.title = title; if (pressed !== undefined) b.setAttribute("aria-pressed", String(pressed)); b.addEventListener("click", fn); tabs.append(b); };
  tool("↻", "Replay (R)", true, () => p.replay());
  tool(speed === 1 ? "1×" : speed === 0.25 ? "¼×" : "0.1×", "Speed (S)", true, cycleSpeed, speed !== 1);
  if (p.hasWorst) tool(dataSet === "worst" ? "Worst case" : "Demo data", "Data (D)", true, toggleData, dataSet === "worst");
  dock.hidden = false;
  const cur = opts.find((o) => o.key === p.option);
  const note = $("note");
  if (cur && (cur.note || cur.pick)) {
    note.hidden = false; note.innerHTML = "";
    const b = document.createElement("b"); b.textContent = cur.key + " · " + cur.name; note.append(b);
    if (cur.note) note.append(document.createTextNode(" — " + cur.note));
    if (cur.pick) note.insertAdjacentHTML("beforeend", '<span class="pick">My pick</span>');
  } else note.hidden = true;
}

function cycleSpeed() { speed = speed === 1 ? 0.25 : speed === 0.25 ? 0.1 : 1; const p = proto(); if (p) p.speed(speed); renderTabs(); toast("Speed " + (speed === 1 ? "1×" : speed === 0.25 ? "¼×" : "0.1×")); }
function toggleData() { dataSet = dataSet === "demo" ? "worst" : "demo"; const p = proto(); if (p) p.setData(dataSet); renderTabs(); }

// Tune panel (DialKit)
let dialRoot = null; const dials = new Map(); let tuneTimer = null; let latestTune = {};
function flatten(config, values, prefix, out) {
  for (const [k, def] of Object.entries(config)) {
    if (k.startsWith("_")) continue;
    const name = prefix + "-" + k.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const v = values ? values[k] : undefined;
    if (def && typeof def === "object" && !Array.isArray(def)) {
      if (def.type === "pad" && v) { out[name + "-x"] = v.x; out[name + "-y"] = v.y; }
      else if (!def.type) flatten(def, v || {}, name, out);
      continue;
    }
    if (v === undefined) continue;
    out[name] = typeof v === "boolean" ? (v ? 1 : 0) : v;
  }
  return out;
}
function applyTune() {
  const p = proto(); if (!p) return;
  const vars = {};
  for (const [section, d] of dials) flatten({ [section]: d.config }, { [section]: d.kit.getValues() }, "--tune", vars);
  latestTune = {}; for (const [section, d] of dials) latestTune[section] = d.kit.getValues();
  p.tune(latestTune, vars);
  const json = JSON.stringify(latestTune);
  if (json === applyTune.sent) return;
  const first = applyTune.sent === undefined; applyTune.sent = json;
  if (first) return;
  clearTimeout(tuneTimer);
  tuneTimer = setTimeout(() => fetch("/__proto/api/tune/" + S.slug, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(latestTune) }), 500);
}
function setupTune() {
  let cfg = null;
  try { const el = frame.contentDocument.getElementById("proto-tune"); if (el) cfg = JSON.parse(el.textContent); } catch {}
  const has = !!(cfg && Object.keys(cfg).length && window.DialKit);
  $("t-tune").hidden = !has;
  if (!has) { $("tune").hidden = true; return; }
  if (!dialRoot) {
    dialRoot = DialKit.createDialRoot({ mode: "inline", target: $("tune-body"), theme: "light", versions: "menu" });
    $("tune").hidden = LS("tune") === "0";
  }
  $("t-tune").setAttribute("aria-pressed", String(!$("tune").hidden));
  for (const [section, conf] of Object.entries(cfg)) {
    const existing = dials.get(section);
    if (existing) { if (JSON.stringify(existing.config) !== JSON.stringify(conf)) { existing.kit.updateConfig(conf); existing.config = conf; } continue; }
    const kit = DialKit.createDialKit(section, conf, { id: "proto:" + S.slug + ":" + section, persist: true });
    dials.set(section, { kit, config: conf });
    kit.subscribe(() => applyTune(), false);
  }
  for (const [section, d] of dials) if (!(section in cfg)) { d.kit.destroy(); dials.delete(section); }
  applyTune();
}

function onFrameReady() {
  const p = proto(); if (!p) return;
  if (!S.option && p.options.length) S.option = p.option;
  if (S.option && p.option && p.option.toLowerCase() !== S.option.toLowerCase()) p.select(S.option);
  S.option = p.option || null;
  p.speed(speed); p.setData(dataSet);
  const t = $("theme"); if (!t.hidden) p.theme(t.value);
  setupTune(); renderTabs(); syncChrome();
}
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || !e.data || !e.data.proto) return;
  if (e.data.type === "ready") onFrameReady();
  else if (e.data.type === "state") { const p = proto(); if (p) { S.option = p.option; renderTabs(); syncChrome(); } }
  else if (e.data.type === "key") handleKey(e.data.key);
});

function load() { frame.src = frameUrl(); syncChrome(); }
function applySize() {
  for (const b of document.querySelectorAll("[data-size]")) b.setAttribute("aria-pressed", String(b.dataset.size === size));
  const w = SIZES[size];
  wrap.classList.toggle("narrow", !!w);
  wrap.style.width = w ? w + "px" : ""; wrap.style.height = w ? (size === "phone" ? "min(844px, calc(100% - 148px))" : "calc(100% - 148px)") : "";
  LS("size", size);
}
for (const b of document.querySelectorAll("[data-size]")) b.addEventListener("click", () => { size = b.dataset.size; applySize(); });
$("theme").addEventListener("change", (e) => { LS("theme", e.target.value); const p = proto(); if (p) p.theme(e.target.value); });
function togglePanel(id, btn, key) { const el = $(id); el.hidden = !el.hidden; $(btn).setAttribute("aria-pressed", String(!el.hidden)); LS(key, el.hidden ? "0" : "1"); }
$("t-versions").addEventListener("click", () => togglePanel("versions", "t-versions", "versions"));
$("t-tune").addEventListener("click", () => togglePanel("tune", "t-tune", "tune"));
if (LS("versions") === "0") { $("versions").hidden = true; $("t-versions").setAttribute("aria-pressed", "false"); }

const menu = $("menu"), exp = $("export");
exp.addEventListener("click", (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; exp.setAttribute("aria-expanded", String(!menu.hidden)); });
document.addEventListener("click", (e) => { if (!menu.contains(e.target)) { menu.hidden = true; exp.setAttribute("aria-expanded", "false"); } });
const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch { toast("Couldn't copy"); } menu.hidden = true; };
$("m-addr").addEventListener("click", () => copy(address(), "Address copied"));
$("m-link").addEventListener("click", () => copy(location.href, "Link copied"));

function handleKey(key) {
  const p = proto(); const n = p ? p.options.length : 0;
  const i = p ? p.options.findIndex((o) => o.key === p.option) : -1;
  if (key >= "1" && key <= "9" && p && +key <= n) p.select(p.options[+key - 1].key);
  else if (key === "ArrowRight" && n) p.select(p.options[(i + 1) % n].key);
  else if (key === "ArrowLeft" && n) p.select(p.options[(i - 1 + n) % n].key);
  else if ((key === "r" || key === "R") && p) p.replay();
  else if (key === "s" || key === "S") cycleSpeed();
  else if ((key === "d" || key === "D") && p && p.hasWorst) toggleData();
  else if (key === "v" || key === "V") togglePanel("versions", "t-versions", "versions");
  else if ((key === "t" || key === "T") && !$("t-tune").hidden) togglePanel("tune", "t-tune", "tune");
  else if (key === "Escape") { menu.hidden = true; }
  else return false;
  return true;
}
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const el = e.target instanceof Element ? e.target : null;
  if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable || el.closest(".tune"))) return;
  if (handleKey(e.key)) e.preventDefault();
});

if (window.EventSource) {
  const es = new EventSource("/__proto/events");
  let t1, t2;
  es.addEventListener("change", (e) => {
    let d = {}; try { d = JSON.parse(e.data); } catch {}
    const mine = d.path && (d.path.startsWith("prototypes/" + S.slug + "/") || d.path.startsWith("brand/"));
    if (mine && !S.version && !(d.path.endsWith("tune.json"))) { clearTimeout(t1); t1 = setTimeout(() => { frame.src = frameUrl(); }, 120); }
    clearTimeout(t2); t2 = setTimeout(fetchInfo, 400);
  });
  es.addEventListener("versions", () => { clearTimeout(t2); t2 = setTimeout(fetchInfo, 300); });
}

applySize();
fetchInfo().then(load);
})();
</script>
</body></html>`;
}
