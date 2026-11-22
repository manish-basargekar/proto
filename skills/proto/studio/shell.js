// proto studio: one prototype in a frame, with versions (left), Tune (right),
// option tabs (bottom), size, theme, export and sketch (top). Talks to the
// frame's window.proto (runtime/runtime.js).
(() => {
const S = window.__protoStudio;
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
  S.tuneVars = vars;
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
  const t = $("theme"); if (!t.hidden) { p.theme(t.value); S.theme = t.value; }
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
  S.size = size; S.frameWidth = w || Math.round(wrap.getBoundingClientRect().width); S.frameHeight = Math.round(wrap.getBoundingClientRect().height);
  wrap.style.width = w ? w + "px" : ""; wrap.style.height = w ? (size === "phone" ? "min(844px, calc(100% - 148px))" : "calc(100% - 148px)") : "";
  LS("size", size);
}
for (const b of document.querySelectorAll("[data-size]")) b.addEventListener("click", () => { size = b.dataset.size; applySize(); });
$("theme").addEventListener("change", (e) => { LS("theme", e.target.value); S.theme = e.target.value; const p = proto(); if (p) p.theme(e.target.value); });
function togglePanel(id, btn, key) { const el = $(id); el.hidden = !el.hidden; $(btn).setAttribute("aria-pressed", String(!el.hidden)); LS(key, el.hidden ? "0" : "1"); }
$("t-versions").addEventListener("click", () => togglePanel("versions", "t-versions", "versions"));
$("t-sketch").addEventListener("click", () => window.dispatchEvent(new CustomEvent("proto:sketch", { detail: { markup: false } })));
$("t-markup").addEventListener("click", () => window.dispatchEvent(new CustomEvent("proto:sketch", { detail: { markup: true } })));
S.toast = toast;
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
  else if (key === "k" || key === "K") window.dispatchEvent(new CustomEvent("proto:sketch", { detail: { markup: false } }));
  else if (key === "m" || key === "M") window.dispatchEvent(new CustomEvent("proto:sketch", { detail: { markup: true } }));
  else if (key === "Escape") { menu.hidden = true; }
  else return false;
  return true;
}
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const el = e.target instanceof Element ? e.target : null;
  if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable || el.closest(".tune") || el.closest(".sketch"))) return;
  if (!$("sketch").hidden) return;
  if (handleKey(e.key)) e.preventDefault();
});

if (window.EventSource) {
  const es = new EventSource("/__proto/events");
  let t1, t2;
  es.addEventListener("change", (e) => {
    let d = {}; try { d = JSON.parse(e.data); } catch {}
    const mine = d.path && (d.path.startsWith("prototypes/" + S.slug + "/") || d.path.startsWith("brand/"));
    if (mine && !S.version && !d.path.endsWith("tune.json") && !d.path.includes("/sketches/")) { clearTimeout(t1); t1 = setTimeout(() => { frame.src = frameUrl(); }, 120); }
    clearTimeout(t2); t2 = setTimeout(fetchInfo, 400);
  });
  es.addEventListener("versions", () => { clearTimeout(t2); t2 = setTimeout(fetchInfo, 300); });
}

applySize();
fetchInfo().then(load);
})();
