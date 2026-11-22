// proto studio: the prototype fills the window; floating panels on top.
// Top left: where you are (opens versions and sketches). Top right: View, Draw,
// Tune, Share. Bottom: the options. H hides everything. Talks to the frame's
// window.proto (runtime/runtime.js).
(() => {
const S = window.__protoStudio;
const $ = (id) => document.getElementById(id);
const frame = $("frame"), wrap = $("wrap");
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem("proto:" + k); localStorage.setItem("proto:" + k, v); } catch {} };
const SIZES = { wide: null, tablet: [834, 1112], phone: [390, 844] };
let info = { versions: [], unsaved: false, themes: [] };
let speed = 1, dataSet = "demo", size = LS("size") || "wide";

const proto = () => { try { return frame.contentWindow.proto; } catch { return null; } };
const frameUrl = () => (S.version ? `/f/${S.slug}@${S.version}/` : `/f/${S.slug}/`) + (S.option ? "?o=" + S.option.toLowerCase() : "");
const pageUrl = () => `/p/${S.slug}` + (S.version ? "/" + S.version : "") + (S.option ? "/" + S.option.toLowerCase() : "");
const address = () => [S.slug, S.version, S.option].filter(Boolean).join(" ");
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1800); }
S.toast = toast;
function ago(iso) { const s = (Date.now() - new Date(iso)) / 1000; if (s < 60) return "just now"; const u = [[60, "min"], [3600, "hr"], [86400, "day"], [604800, "wk"]]; let d = u[0]; for (const x of u) if (s >= x[0]) d = x; return Math.floor(s / d[0]) + " " + d[1] + " ago"; }
const press = (sel, on) => { for (const b of document.querySelectorAll(sel)) b.setAttribute("aria-pressed", String(on(b))); };

// ---------- popovers ----------
const pops = { versions: ["where", "versions"], view: ["b-view", "m-view"], draw: ["b-draw", "m-draw"], share: ["b-share", "m-share"] };
function openPop(name) {
  for (const [k, [btn, pop]] of Object.entries(pops)) {
    const open = k === name && $(pop).hidden;
    $(pop).hidden = !open; $(btn).setAttribute("aria-expanded", String(open));
  }
}
const closePops = () => openPop(null);
for (const [k, [btn]] of Object.entries(pops)) $(btn).addEventListener("click", (e) => { e.stopPropagation(); openPop(k); });
document.addEventListener("click", (e) => { if (!e.target.closest(".pop")) closePops(); });

// ---------- where you are, versions ----------
function syncChrome() {
  $("where-v").textContent = S.version || "Latest";
  $("where-o").textContent = S.option || "";
  $("s-address-sub").textContent = address();
  history.replaceState(null, "", pageUrl());
  const latest = info.versions[0];
  const v = S.version || (latest && latest.version);
  const zip = $("s-zip");
  if (v) {
    zip.href = `/__proto/zip/${S.slug}?v=${v}`; zip.removeAttribute("aria-disabled");
    $("s-zip-sub").textContent = S.version ? "Version " + v : info.unsaved ? `${v}, the last saved version. Unsaved changes aren't in it.` : "Version " + v;
  } else { zip.removeAttribute("href"); zip.setAttribute("aria-disabled", "true"); $("s-zip-sub").textContent = "Save a version first (ask your AI)"; }
  $("s-raw").href = frameUrl();
  for (const b of document.querySelectorAll("#vlist button")) b.setAttribute("aria-current", String((b.dataset.v || null) === S.version));
}

function renderVersions() {
  const ul = $("vlist"); ul.replaceChildren();
  const rows = [{ v: null, n: "", label: "Latest", sub: info.unsaved ? "" : "Same as " + ((info.versions[0] || {}).version || "nothing saved yet") }]
    .concat(info.versions.map((x) => ({ v: x.version, n: x.version, label: x.label, sub: ago(x.date) })));
  for (const r of rows) {
    const li = document.createElement("li"), b = document.createElement("button");
    if (r.v) b.dataset.v = r.v;
    b.innerHTML = '<span class="vn"></span><span class="vl"></span><span class="vt"></span>';
    b.children[0].textContent = r.n; b.children[1].textContent = r.label; b.children[2].textContent = r.sub;
    if (!r.v && info.unsaved) b.children[2].innerHTML = '<span class="pill">Unsaved changes</span>';
    b.title = r.label;
    b.addEventListener("click", () => { S.version = r.v; load(); closePops(); });
    li.append(b); ul.append(li);
  }
  syncChrome();
}

async function fetchInfo() {
  info = await (await fetch(`/__proto/api/p/${S.slug}`)).json();
  renderVersions();
  const themes = info.themes || [];
  $("f-theme").hidden = themes.length < 2;
  if (themes.length > 1) {
    if (!themes.includes(S.theme)) S.theme = themes.includes(LS("theme")) ? LS("theme") : themes[0];
    $("themes").replaceChildren(...themes.map((t) => { const b = document.createElement("button"); b.textContent = t; b.dataset.theme = t; b.addEventListener("click", () => setTheme(t)); return b; }));
    press("[data-theme]", (b) => b.dataset.theme === S.theme);
  }
}
$("copy-address").addEventListener("click", () => copy(address(), "Address copied"));

// ---------- options ----------
function renderTabs() {
  const p = proto(); const tabs = $("tabs"); const dock = $("dock");
  const opts = (p && p.options) || [];
  if (opts.length < 2) { dock.hidden = true; return; }
  tabs.replaceChildren();
  opts.forEach((o, i) => {
    const b = document.createElement("button");
    b.innerHTML = '<span class="k"></span><span class="n"></span>';
    b.querySelector(".k").textContent = o.key; b.querySelector(".n").textContent = o.name;
    if (o.pick) b.insertAdjacentHTML("beforeend", '<span class="dot" title="My pick"></span>');
    b.title = (i < 9 ? `(${i + 1}) ` : "") + (o.note || "");
    b.setAttribute("aria-current", String(o.key === p.option));
    b.addEventListener("click", () => p.select(o.key));
    tabs.append(b);
  });
  tabs.append(document.createElement("i"));
  const r = document.createElement("button"); r.className = "tool"; r.textContent = "↻"; r.title = "Replay (R)"; r.setAttribute("aria-label", "Replay");
  r.addEventListener("click", () => p.replay()); tabs.append(r);
  dock.hidden = false;
  const cur = opts.find((o) => o.key === p.option);
  const note = $("note");
  if (cur && (cur.note || cur.pick)) {
    note.hidden = false; note.replaceChildren();
    const b = document.createElement("b"); b.textContent = `${cur.key} · ${cur.name}`; note.append(b);
    if (cur.note) note.append(document.createTextNode(" — " + cur.note));
    if (cur.pick) note.insertAdjacentHTML("beforeend", '<span class="pick">My pick</span>');
  } else note.hidden = true;
}

// ---------- view ----------
function applySize() {
  press("[data-size]", (b) => b.dataset.size === size);
  const dims = SIZES[size];
  wrap.classList.toggle("narrow", !!dims);
  wrap.style.width = dims ? dims[0] + "px" : "";
  wrap.style.height = dims ? `min(${dims[1]}px, 100%)` : "";
  S.size = size;
  requestAnimationFrame(() => { const r = wrap.getBoundingClientRect(); S.frameWidth = Math.round(r.width); S.frameHeight = Math.round(r.height); });
  LS("size", size);
}
for (const b of document.querySelectorAll("[data-size]")) b.addEventListener("click", () => { size = b.dataset.size; applySize(); });
function setSpeed(v) { speed = v; const p = proto(); if (p) p.speed(speed); press("[data-speed]", (b) => +b.dataset.speed === speed); }
for (const b of document.querySelectorAll("[data-speed]")) b.addEventListener("click", () => setSpeed(+b.dataset.speed));
function setData(set) { dataSet = set; const p = proto(); if (p) p.setData(set); press("[data-set]", (b) => b.dataset.set === dataSet); }
for (const b of document.querySelectorAll("[data-set]")) b.addEventListener("click", () => setData(b.dataset.set));
function setTheme(t) { S.theme = t; LS("theme", t); const p = proto(); if (p) p.theme(t); press("[data-theme]", (b) => b.dataset.theme === t); }

// ---------- tune (DialKit) ----------
let dialRoot = null; const dials = new Map(); let tuneTimer = null;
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
  const vars = {}, values = {};
  for (const [section, d] of dials) { flatten({ [section]: d.config }, { [section]: d.kit.getValues() }, "--tune", vars); values[section] = d.kit.getValues(); }
  p.tune(values, vars);
  S.tuneVars = vars;
  const json = JSON.stringify(values);
  if (json === applyTune.sent) return;
  const first = applyTune.sent === undefined; applyTune.sent = json;
  if (first) return;
  clearTimeout(tuneTimer);
  tuneTimer = setTimeout(() => fetch(`/__proto/api/tune/${S.slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) }), 500);
}
function setupTune() {
  let cfg = null;
  try { const el = frame.contentDocument.getElementById("proto-tune"); if (el) cfg = JSON.parse(el.textContent); } catch {}
  const has = !!(cfg && Object.keys(cfg).length && window.DialKit);
  $("b-tune").hidden = !has;
  if (!has) { $("tune").hidden = true; press("#b-tune", () => false); return; }
  if (!dialRoot) dialRoot = DialKit.createDialRoot({ mode: "inline", target: $("tune-body"), theme: "light", versions: "menu" });
  for (const [section, conf] of Object.entries(cfg)) {
    const existing = dials.get(section);
    if (existing) { if (JSON.stringify(existing.config) !== JSON.stringify(conf)) { existing.kit.updateConfig(conf); existing.config = conf; } continue; }
    const kit = DialKit.createDialKit(section, conf, { id: `proto:${S.slug}:${section}`, persist: true });
    dials.set(section, { kit, config: conf });
    kit.subscribe(() => applyTune(), false);
  }
  for (const [section, d] of dials) if (!(section in cfg)) { d.kit.destroy(); dials.delete(section); }
  applyTune();
}
function toggleTune(open) {
  if ($("b-tune").hidden) return;
  const el = $("tune"); el.hidden = open === undefined ? !el.hidden : !open;
  press("#b-tune", () => !el.hidden);
}
$("b-tune").addEventListener("click", () => toggleTune());
$("tune-close").addEventListener("click", () => toggleTune(false));

// ---------- draw, share ----------
const sketch = (markup) => { closePops(); window.dispatchEvent(new CustomEvent("proto:sketch", { detail: { markup } })); };
$("d-markup").addEventListener("click", () => sketch(true));
$("d-sketch").addEventListener("click", () => sketch(false));
const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch { toast("Couldn't copy"); } closePops(); };
$("s-address").addEventListener("click", () => copy(address(), "Address copied"));
$("s-link").addEventListener("click", () => copy(location.href, "Link copied"));
$("s-zip").addEventListener("click", () => setTimeout(closePops, 0));

// ---------- hide controls ----------
// "all": everything shows. "tabs": only the option bar (H). "none": nothing (Shift+H).
function setChrome(mode) {
  document.body.dataset.chrome = mode;
  $("show-chrome").hidden = mode === "all";
  if (mode !== "all") { closePops(); }
  LS("chrome", mode);
}
const toggleChrome = (mode) => setChrome(document.body.dataset.chrome === mode ? "all" : mode);
$("show-chrome").addEventListener("click", () => setChrome("all"));
setChrome(LS("chrome") === "tabs" ? "tabs" : "all");

// ---------- frame ----------
function onFrameReady() {
  const p = proto(); if (!p) return;
  if (S.option && p.option && p.option.toLowerCase() !== S.option.toLowerCase()) p.select(S.option);
  S.option = p.option || null;
  p.speed(speed); p.setData(dataSet);
  if (S.theme && !$("f-theme").hidden) p.theme(S.theme);
  $("f-data").hidden = !p.hasWorst;
  setupTune(); renderTabs(); syncChrome();
}
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || !e.data || !e.data.proto) return;
  if (e.data.type === "ready") onFrameReady();
  else if (e.data.type === "state") { const p = proto(); if (p) { S.option = p.option; renderTabs(); syncChrome(); } }
  else if (e.data.type === "key") handleKey(e.data.key);
});
function load() { frame.src = frameUrl(); syncChrome(); }

// ---------- keys ----------
function handleKey(key) {
  const p = proto(); const n = p ? p.options.length : 0;
  const i = p ? p.options.findIndex((o) => o.key === p.option) : -1;
  if (key >= "1" && key <= "9" && p && +key <= n) p.select(p.options[+key - 1].key);
  else if (key === "ArrowRight" && n) p.select(p.options[(i + 1) % n].key);
  else if (key === "ArrowLeft" && n) p.select(p.options[(i - 1 + n) % n].key);
  else if ((key === "r" || key === "R") && p) p.replay();
  else if (key === "s" || key === "S") setSpeed(speed === 1 ? 0.25 : speed === 0.25 ? 0.1 : 1);
  else if ((key === "d" || key === "D") && p && p.hasWorst) setData(dataSet === "demo" ? "worst" : "demo");
  else if (key === "v" || key === "V") openPop("versions");
  else if (key === "t" || key === "T") toggleTune();
  else if (key === "k" || key === "K") sketch(false);
  else if (key === "m" || key === "M") sketch(true);
  else if (key === "h") toggleChrome("tabs");
  else if (key === "H") toggleChrome("none");
  else if (key === "Escape") closePops();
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

// ---------- live updates ----------
if (window.EventSource) {
  const es = new EventSource("/__proto/events");
  let t1, t2;
  es.addEventListener("change", (e) => {
    let d = {}; try { d = JSON.parse(e.data); } catch {}
    const mine = d.path && (d.path.startsWith(`prototypes/${S.slug}/`) || d.path.startsWith("brand/"));
    if (mine && !S.version && !d.path.endsWith("tune.json") && !d.path.includes("/sketches/")) { clearTimeout(t1); t1 = setTimeout(() => { frame.src = frameUrl(); }, 120); }
    clearTimeout(t2); t2 = setTimeout(fetchInfo, 400);
  });
  es.addEventListener("versions", () => { clearTimeout(t2); t2 = setTimeout(fetchInfo, 300); });
}

applySize(); setSpeed(1); setData("demo");
fetchInfo().then(load);
})();
