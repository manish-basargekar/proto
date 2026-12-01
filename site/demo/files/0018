// proto studio. The prototype fills the window (or a frame). Floating on top: proto's
// panel top right (View, then DialKit's Share and Tune), and one bar at the bottom: the
// gallery, Prototype / Draw, the version you're on, the options and Replay (in Draw,
// the sketch you're on and its tools). The panel and the bar drag. Talks to the frame's window.proto (runtime/runtime.js).
(() => {
const S = window.__protoStudio;
const $ = (id) => document.getElementById(id);
const frame = $("frame"), wrap = $("wrap"), dock = $("dock");
// Motion speed and Appearance are behind flags (proto.mjs flag motion on, flag appearance on). Off, the studio
// plays at 1× and is always dark, and a stored "light" is forgotten so the gallery and Brand pages are dark too.
const FLAG = (name) => !!(S.flags && S.flags[name]);
$("f-motion").hidden = !FLAG("motion");
if (!FLAG("appearance")) { $("f-appearance").hidden = $("ui-rule").hidden = true; document.documentElement.dataset.ui = "dark"; try { localStorage.removeItem("proto:ui"); } catch {} }
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem("proto:" + k); localStorage.setItem("proto:" + k, v); } catch {} };
const SIZES = { full: null, desktop: [1280, 800], tablet: [834, 1112], phone: [390, 844] };
let info = { versions: [], unsaved: false, themes: [] };
let speed = 1, dataSet = "demo", size = SIZES[LS("size")] !== undefined ? LS("size") : "full";

const proto = () => { try { return frame.contentWindow.proto; } catch { return null; } };
const frameUrl = () => (S.version ? `/f/${S.slug}@${S.version}/` : `/f/${S.slug}/`) + (S.option ? "?o=" + S.option.toLowerCase() : "");
const pageUrl = () => `/p/${S.slug}` + (S.version ? "/" + S.version : "") + (S.option ? "/" + S.option.toLowerCase() : "");
const shownVersion = () => S.version || (info.unsaved ? null : (info.versions[0] || {}).version) || null;
const address = () => [S.slug, shownVersion(), S.option].filter(Boolean).join(" ");
function toast(msg, ms = 1800) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); if (ms) toast.t = setTimeout(() => (t.hidden = true), ms); }
S.toast = toast;
function ago(iso) { const s = (Date.now() - new Date(iso)) / 1000; if (s < 60) return "just now"; const u = [[60, "min"], [3600, "hr"], [86400, "day"], [604800, "wk"]]; let d = u[0]; for (const x of u) if (s >= x[0]) d = x; return Math.floor(s / d[0]) + " " + d[1] + " ago"; }
const press = (sel, on) => { for (const b of document.querySelectorAll(sel)) b.setAttribute("aria-pressed", String(on(b))); };

// ---------- popovers: native, opened toward the free side of the screen ----------
for (const pop of document.querySelectorAll("[popover]")) {
  pop.addEventListener("toggle", (e) => {
    const btn = document.querySelector(`[popovertarget="${pop.id}"]`);
    if (btn) btn.setAttribute("aria-expanded", String(e.newState === "open"));
    if (e.newState !== "open" || !btn) return;
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, gap = 8;
    const up = r.top > innerHeight / 2;
    pop.style.top = up ? Math.max(8, r.top - gap - h) + "px" : r.bottom + gap + "px";
    pop.style.left = Math.min(Math.max(8, r.left), innerWidth - w - 8) + "px";
    pop.style.transformOrigin = `${r.left < innerWidth / 2 ? "left" : "right"} ${up ? "bottom" : "top"}`;
  });
}
const closePops = () => { for (const p of document.querySelectorAll("[popover]")) try { p.hidePopover(); } catch {} };

// ---------- where you are, versions ----------
function syncChrome() {
  const v = shownVersion();
  // Just the version: the option is the highlighted tab beside it, the prototype's name heads the menu.
  // Unsaved: the design changed since the last version. "Editing…" while the files are still changing.
  const last = (info.versions[0] || {}).version;
  const busy = info.unsaved && info.edited && Date.now() - new Date(info.edited) < EDITING_MS;
  $("where-at").textContent = v || (busy ? "Editing…" : info.unsaved && last ? last + " + edits" : "Not saved");
  clearTimeout(syncChrome.t);
  if (busy) syncChrome.t = setTimeout(syncChrome, EDITING_MS - (Date.now() - new Date(info.edited)) + 50);
  history.replaceState(null, "", pageUrl());
  for (const b of document.querySelectorAll("#vlist button")) b.setAttribute("aria-current", String(b.dataset.v === (S.version || (info.unsaved ? "now" : (info.versions[0] || {}).version))));
}

const EDITING_MS = 60e3;
function renderVersions() {
  const ul = $("vlist"); ul.replaceChildren();
  const rows = [];
  const last = (info.versions[0] || {}).version, next = "v" + ((info.versions[0] || { n: 0 }).n + 1);
  if (info.unsaved) rows.push({ id: "now", target: null, n: "●", label: last ? `Edits since ${last}` : "Not saved yet", when: ago(info.edited || info.modified), warn: true });
  $("save-row").hidden = !info.unsaved;
  $("save-now").textContent = "Save as " + next;
  info.versions.forEach((x, i) => rows.push({ id: x.version, target: i === 0 && !info.unsaved ? null : x.version, n: x.version, label: x.label, when: ago(x.date) }));
  if (!rows.length) rows.push({ id: "now", target: null, n: "", label: "Not saved yet", when: "" });
  for (const r of rows) {
    const li = document.createElement("li"), b = document.createElement("button");
    b.dataset.v = r.id;
    b.innerHTML = '<span class="vn"></span><span class="lab"></span><span class="when"></span>';
    b.children[0].textContent = r.n; b.children[0].classList.toggle("warn", !!r.warn);
    b.children[1].textContent = r.label; b.children[1].title = r.label; b.children[2].textContent = r.when;
    b.addEventListener("click", () => { S.version = r.target; load(); closePops(); });
    li.append(b); ul.append(li);
  }
  syncChrome();
}

$("save-now").addEventListener("click", async () => {
  const r = await fetch(`/__proto/api/save/${S.slug}`, { method: "POST" }).then((x) => x.json()).catch(() => ({ error: "Couldn't save." }));
  if (r.error) return toast(r.error);
  toast("Saved as " + r.version);
  S.version = null; await fetchInfo(); load();
});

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
const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch { toast("Couldn't copy"); } closePops(); };
$("copy-address").addEventListener("click", () => copy(address(), "Copied: " + address()));

// ---------- options ----------
// The bar shows the options 5 at a time (3 on mid-width windows; 2 on phones, as keys only, beside the tools);
// ‹ › slide the row to the previous or next ones without switching option. Up to 5 options all show, no arrows.
// All options sit in one row behind a window as wide as the ones showing; the arrows glide the row and
// the window eases to the new width. When the current option changes to one that isn't showing
// (keys, a link), the row follows it.
const shownCount = () => (innerWidth <= 720 ? 2 : innerWidth < 1180 ? 3 : 5);
let page = 0, lastCur = -1, optSig = "", optEls = null;
function renderTabs() {
  const p = proto(); const tabs = $("tabs");
  const opts = (p && p.options) || [];
  if (opts.length < 2) { dock.setAttribute("data-no-options", ""); optSig = ""; return; }
  dock.removeAttribute("data-no-options");
  const n = opts.length, cur = Math.max(0, opts.findIndex((o) => o.key === p.option));
  const SHOWN = shownCount(), paged = n > SHOWN;
  const sig = opts.map((o) => `${o.key}${o.name}${o.pick ? "*" : ""}${o.note || ""}`).join("|");
  let fresh = false;
  if (sig !== optSig || paged !== (optEls && optEls.paged)) { optSig = sig; fresh = true; buildOptions(p, opts, paged); }
  optEls.tabs.forEach((b, i) => b.setAttribute("aria-current", String(i === cur)));
  if (paged && (fresh || cur !== lastCur) && Math.floor(cur / SHOWN) !== page) page = Math.floor(cur / SHOWN);
  lastCur = cur;
  layoutOptions(!fresh);
}
function buildOptions(p, opts, paged) {
  const tip = (o, i) => [`${o.key} · ${o.name}${o.pick ? " (my pick)" : ""}`, o.note, i < 9 ? `Key ${i + 1}` : "", "Options are alternatives side by side."].filter(Boolean).join("\n");
  const arrow = (dir) => {
    const b = document.createElement("button");
    b.className = "dbtn icon opt-arrow";
    b.innerHTML = window.protoIcons.svg(dir < 0 ? "chevron-left" : "chevron-right");
    b.setAttribute("aria-label", dir < 0 ? "Show the previous options" : "Show the next options");
    b.title = dir < 0 ? "Previous options" : "Next options";
    b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; page += dir; layoutOptions(true); });
    return b;
  };
  const view = document.createElement("div"), row = document.createElement("div");
  view.className = "opt-view"; row.className = "opt-row"; view.append(row);
  const tabs = opts.map((o, i) => {
    const b = document.createElement("button");
    b.className = "dbtn tab";
    b.innerHTML = '<span class="k"></span><span class="n"></span>';
    b.querySelector(".k").textContent = o.key; b.querySelector(".n").textContent = o.name;
    if (o.pick) b.insertAdjacentHTML("beforeend", '<span class="dot" title="My pick"></span>');
    b.title = tip(o, i);
    b.addEventListener("click", () => p.select(o.key));
    return b;
  });
  row.append(...tabs);
  const prev = paged ? arrow(-1) : null, next = paged ? arrow(1) : null;
  $("tabs").replaceChildren(...[prev, view, next].filter(Boolean));
  $("tabs").classList.toggle("paged", paged);
  optEls = { view, row, tabs, prev, next, paged };
}
function layoutOptions(animate) {
  if (!optEls) return;
  const { view, row, tabs, prev, next, paged } = optEls, n = tabs.length, SHOWN = shownCount();
  const pages = Math.ceil(n / SHOWN);
  page = paged ? Math.min(Math.max(0, page), pages - 1) : 0;
  // The last group is the final SHOWN options, so the window stays the same size all the way along.
  const from = paged ? Math.min(page * SHOWN, n - SHOWN) : 0, to = paged ? from + SHOWN : n;
  tabs.forEach((b, i) => { b.inert = i < from || i >= to; });
  if (!animate) { view.style.transition = row.style.transition = "none"; }
  if (paged) {
    const pad = 3, first = tabs[from], last = tabs[to - 1];
    view.style.width = last.offsetLeft + last.offsetWidth - first.offsetLeft + pad * 2 + "px";
    row.style.transform = `translateX(${pad - first.offsetLeft}px)`;
    prev.setAttribute("aria-disabled", String(page === 0));
    next.setAttribute("aria-disabled", String(page === pages - 1));
  } else { view.style.width = ""; row.style.transform = ""; }
  if (!animate) requestAnimationFrame(() => { view.style.transition = row.style.transition = ""; });
}
// Names change width when fonts load, when the window crosses phone width, or when the current option changes;
// how many show changes with the window's width.
let shownWas = shownCount();
addEventListener("resize", () => {
  if (shownCount() !== shownWas) { shownWas = shownCount(); optSig = ""; lastCur = -1; renderTabs(); } else layoutOptions(false);
});
document.fonts && document.fonts.ready.then(() => layoutOptions(false));

// ---------- view ----------
// Full screen, or a square frame at the real size, shrunk to fit between the top bars and the bottom bar.
function applySize() {
  press("[data-size]", (b) => b.dataset.size === size);
  const dims = SIZES[size];
  wrap.classList.toggle("framed", !!dims);
  document.body.toggleAttribute("data-framed", !!dims);
  kitSum();
  if (dims) {
    const r = dock.getBoundingClientRect();
    const below = dock.classList.contains("moved") || S.mode === "draw" ? 72 : Math.max(72, Math.round(innerHeight - r.top + 24));
    document.body.style.setProperty("--s-below", below + "px");
    const availW = innerWidth - 48, availH = innerHeight - 72 - below;
    const w = Math.max(240, Math.min(dims[0], availW, availH * dims[0] / dims[1]));
    wrap.style.width = Math.round(w) + "px"; wrap.style.height = Math.round(w * dims[1] / dims[0]) + "px";
    LS("framed", size);
  } else { wrap.style.width = wrap.style.height = ""; }
  S.size = size;
  requestAnimationFrame(() => { const r = wrap.getBoundingClientRect(); S.frameWidth = Math.round(r.width); S.frameHeight = Math.round(r.height); });
  LS("size", size);
}
addEventListener("resize", () => { if (SIZES[size]) applySize(); });
// The shelf grows and shrinks with the options; keep the frame clear of it.
// The bottom bar grows and shrinks with the options: one row is a pill, more rows get 16px corners; keep the frame clear of it.
// The bar changes height with its rows; keep a framed prototype clear of it.
new ResizeObserver(() => { if (SIZES[size]) applySize(); }).observe(dock);
const toggleFrame = () => { size = size === "full" ? (SIZES[LS("framed")] ? LS("framed") : "desktop") : "full"; applySize(); };
for (const b of document.querySelectorAll("[data-size]")) b.addEventListener("click", () => { size = b.dataset.size; applySize(); });
function setSpeed(v) { speed = v; const p = proto(); if (p) p.speed(speed); press("[data-speed]", (b) => +b.dataset.speed === speed); kitSum(); }
for (const b of document.querySelectorAll("[data-speed]")) b.addEventListener("click", () => setSpeed(+b.dataset.speed));
function setData(set) { dataSet = set; const p = proto(); if (p) p.setData(set); press("[data-set]", (b) => b.dataset.set === dataSet); kitSum(); }
for (const b of document.querySelectorAll("[data-set]")) b.addEventListener("click", () => setData(b.dataset.set));
function setTheme(t) { S.theme = t; LS("theme", t); const p = proto(); if (p) p.theme(t); press("[data-theme]", (b) => b.dataset.theme === t); }

// ---------- Tune: DialKit's own floating panel, top right under Share ----------
const SHARE_LINK = !!(S.flags && S.flags.share); // proto.mjs flag share on
// Without links the panel only exports, so it says Export: a "Share" with no link reads as broken.
const SHARE_NAME = SHARE_LINK ? "Share" : "Export";
let dialRoot = null, shareKit = null; const dials = new Map(); let tuneTimer = null;
function share(action) {
  const v = S.version || (info.versions[0] || {}).version;
  if (action === "zip") {
    if (!v) { toast("Save a version first (ask your AI)"); return; }
    if (!S.version && info.unsaved) toast(`Downloading ${v}, the last saved version`);
    location.href = `/__proto/zip/${S.slug}?v=${v}`;
  }
  if (action === "link") shareLink(v);
  if (action === "raw") open(frameUrl(), "_blank", "noopener");
}
// Publish a saved version to a public link (proto share), then show and copy its link.
async function shareLink(v) {
  if (!v) { toast("Save a version first (ask your AI)"); return; }
  toast(!S.version && info.unsaved ? `Publishing ${v}, the last saved version…` : `Publishing ${v}…`, 0);
  let d;
  try { const res = await fetch(`/__proto/api/share/${S.slug}?v=${v}`, { method: "POST" }); d = await res.json(); if (!res.ok) throw 0; }
  catch { toast(((d && d.error) || "Couldn't publish. Try again.").split("\n")[0], 8000); return; }
  const pop = $("shared"), k = $("kit").getBoundingClientRect();
  $("shared-title").textContent = `${S.slug} ${d.version}`;
  $("shared-url").value = d.url;
  $("shared-open").href = d.url;
  pop.showPopover();
  const below = k.bottom + 8 + pop.offsetHeight < innerHeight;
  pop.style.top = (below ? k.bottom + 8 : Math.max(8, k.top - 8 - pop.offsetHeight)) + "px";
  pop.style.left = Math.max(8, Math.min(k.right - pop.offsetWidth, innerWidth - pop.offsetWidth - 8)) + "px";
  pop.style.transformOrigin = `right ${below ? "top" : "bottom"}`;
  try { await navigator.clipboard.writeText(d.url); toast("Link copied"); } catch { $("toast").hidden = true; }
}
$("shared-copy").addEventListener("click", () => copy($("shared-url").value, "Link copied"));
function mountDial() {
  if (dialRoot || !window.DialKit) return;
  dialRoot = DialKit.createDialRoot({ mode: "inline", target: $("kit-body"), theme: document.documentElement.dataset.ui === "light" ? "light" : "dark", versions: "menu" });
  if (!shareKit) shareKit = DialKit.createDialKit(SHARE_NAME, {
    ...(SHARE_LINK ? { link: { type: "action", label: "Share link" } } : {}),
    zip: { type: "action", label: "Download zip" },
    raw: { type: "action", label: "Open on its own" },
  }, { id: "proto:share", onAction: share });
}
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
  mountDial();
  if (!(cfg && Object.keys(cfg).length && window.DialKit)) {
    for (const [, d] of dials) d.kit.destroy();
    dials.clear();
    return;
  }
  for (const [section, conf] of Object.entries(cfg)) {
    const existing = dials.get(section);
    if (existing) { if (JSON.stringify(existing.config) !== JSON.stringify(conf)) { existing.kit.updateConfig(conf); existing.config = conf; } continue; }
    const kit = DialKit.createDialKit(section, conf, { id: `proto:${S.slug}:${section}`, persist: true });
    dials.set(section, { kit, config: conf });
    kit.subscribe(() => applyTune(), false);
  }
  for (const [section, d] of dials) if (!(section in cfg)) { d.kit.destroy(); dials.delete(section); }
  kitSum();
  applyTune();
}
// The panel collapses to one round bar (T, or its chevron) and drags by its grip.
function setKit(collapsed) {
  const kit = $("kit");
  kit.toggleAttribute("data-collapsed", collapsed);
  const b = $("kit-collapse");
  b.setAttribute("aria-expanded", String(!collapsed));
  b.title = collapsed ? "Expand" : "Collapse";
  b.setAttribute("aria-label", collapsed ? "Expand the panel" : "Collapse the panel");
  kitSum();
  LS("kit", collapsed ? "0" : "1");
  if (kit.classList.contains("moved")) { const r = kit.getBoundingClientRect(); placeEl(kit, { x: r.left, y: r.top }); }
}
// Collapsed, the bar says what's inside: the view size, Share, and Tune when the prototype has values to tune.
function kitSum() {
  // View, closed: the size, then the speed and data only when they aren't the default.
  const v = $("view-sum");
  if (v) v.textContent = [{ full: "Full", desktop: "Desktop", tablet: "Tablet", phone: "Phone" }[size], speed !== 1 ? ({ 0.25: "¼×", 0.1: "0.1×" }[speed] || speed + "×") : "", dataSet === "worst" ? "Worst case" : ""].filter(Boolean).join(" · ");
  $("kit-sum").textContent = [{ full: "Full", desktop: "Desktop", tablet: "Tablet", phone: "Phone" }[size], SHARE_NAME, dials.size ? "Tune" : ""].filter(Boolean).join(" · "); }
// View folds like DialKit's sections; closed to start, remembered.
function setView(open) {
  $("view-head").setAttribute("aria-expanded", String(open));
  $("view-body").hidden = !open;
  LS("view", open ? "1" : "0");
}
$("view-head").addEventListener("click", () => setView($("view-body").hidden));
setView(LS("view") === "1");
const toggleTune = () => setKit(!$("kit").hasAttribute("data-collapsed"));
// The whole bar collapses and expands the panel; the grip only drags.
$("kit").querySelector(".kit-bar").addEventListener("click", (e) => { if (!e.target.closest("#kit-handle")) toggleTune(); });


// ---------- appearance (proto's own UI) ----------
function setUi(mode) {
  document.documentElement.dataset.ui = mode; LS("ui", mode);
  press("[data-ui-set]", (b) => b.dataset.uiSet === mode);
  if (dialRoot) { dialRoot.destroy(); dialRoot = null; mountDial(); }
}
for (const b of document.querySelectorAll("[data-ui-set]")) b.addEventListener("click", () => setUi(b.dataset.uiSet));
press("[data-ui-set]", (b) => b.dataset.uiSet === (document.documentElement.dataset.ui || "dark"));

// ---------- the bottom bar and the panel: drag to move ----------
// Drag by a grip (pointer or arrow keys); double-click puts it back.
function placeEl(el, pos) {
  if (!pos) { el.classList.remove("moved"); el.style.left = el.style.top = el.style.bottom = el.style.right = ""; return; }
  const r = el.getBoundingClientRect();
  const x = Math.min(Math.max(8, pos.x), innerWidth - r.width - 8), y = Math.min(Math.max(8, pos.y), innerHeight - r.height - 8);
  el.classList.add("moved"); el.style.left = x + "px"; el.style.top = y + "px"; el.style.bottom = "auto"; el.style.right = "auto";
}
function makeDraggable(el, grip, key) {
  const save = () => { const r = el.getBoundingClientRect(); LS(key, JSON.stringify({ x: r.left, y: r.top })); };
  let start = null;
  grip.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const r = el.getBoundingClientRect();
    start = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    grip.setPointerCapture(e.pointerId); el.classList.add("dragging"); closePops();
  });
  grip.addEventListener("pointermove", (e) => { if (start) placeEl(el, { x: e.clientX - start.dx, y: e.clientY - start.dy }); });
  const end = () => { if (!start) return; start = null; el.classList.remove("dragging"); save(); };
  grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
  grip.addEventListener("dblclick", () => { placeEl(el, null); LS(key, ""); });
  grip.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 40 : 10, r = el.getBoundingClientRect();
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return; e.preventDefault(); e.stopPropagation();
    placeEl(el, { x: r.left + d[0], y: r.top + d[1] }); save();
  });
  try { const saved = JSON.parse(LS(key) || "null"); if (saved) requestAnimationFrame(() => placeEl(el, saved)); } catch {}
  addEventListener("resize", () => { if (el.classList.contains("moved")) { const r = el.getBoundingClientRect(); placeEl(el, { x: r.left, y: r.top }); } });
}
makeDraggable(dock, $("dock-handle"), "dockpos");
makeDraggable($("kit"), $("kit-handle"), "kitpos");

// ---------- hide controls: H keeps only the dock, Shift+H hides everything ----------
function setChrome(mode) {
  document.body.dataset.chrome = mode;
  $("show-chrome").hidden = mode === "all";
  if (mode !== "all") closePops();
}
const toggleChrome = (mode) => setChrome(document.body.dataset.chrome === mode ? "all" : mode);
$("show-chrome").addEventListener("click", () => setChrome("all"));
setChrome("all");

// ---------- modes: Prototype and Draw share the layout; the bottom bar's contents change ----------
S.mode = "proto";
document.body.dataset.mode = "proto";
// Depth (proto-studio v11 A): the prototype recedes, the canvas comes forward; the thumb slides; the bar's new tools fade in.
// The bar itself takes its new size at once: animating its width would re-wrap the options on every frame.
const EASE_OUT = "cubic-bezier(.23,1,.32,1)";
function placeThumb(animate = true) {
  const thumb = $("mode-thumb"), on = $(S.commenting ? "mode-comment" : S.mode === "draw" ? "mode-draw" : "mode-proto");
  if (!thumb || !on.offsetWidth) return;
  if (!animate) thumb.style.transition = "none";
  thumb.style.width = on.offsetWidth + "px";
  thumb.style.transform = `translateX(${on.offsetLeft - 2}px)`;
  if (!animate) requestAnimationFrame(() => (thumb.style.transition = ""));
}
let switching = false;
function markModes() {
  $("mode-proto").setAttribute("aria-selected", String(S.mode === "proto" && !S.commenting));
  $("mode-draw").setAttribute("aria-selected", String(S.mode === "draw"));
  $("mode-comment").setAttribute("aria-selected", String(!!S.commenting));
}
// Comment is Prototype with comments on (comments.js): the prototype stays, clicks become comments.
function setCommenting(on) {
  if (!!S.commenting === on) return;
  S.commenting = on; document.body.toggleAttribute("data-commenting", on);
  closePops(); markModes(); placeThumb();
  if (S.onCommenting) S.onCommenting(on);
}
async function setMode(mode) {
  if (mode === "comment") { if (S.mode === "draw") await setMode("proto"); setCommenting(true); return; }
  setCommenting(false);
  if (mode === S.mode || switching) return;
  if (S.mode === "draw" && S.beforeLeaveDraw) await S.beforeLeaveDraw();
  closePops();
  switching = true;
  const toDraw = mode === "draw", stage = $("stage"), canvas = $("sketch");
  document.body.dataset.mode = mode; S.mode = mode;
  markModes();
  placeThumb();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { canvas.hidden = !toDraw; switching = false; return; }
  for (const el of dock.querySelectorAll(`[data-for="${mode}"]`)) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 60, easing: "ease", fill: "backwards" });
  let anims;
  if (toDraw) {
    canvas.hidden = false;
    anims = [
      stage.animate([{ opacity: 1, transform: "scale(1)", filter: "blur(0)" }, { opacity: 0, transform: "scale(.9)", filter: "blur(6px)" }], { duration: 320, easing: EASE_OUT, fill: "forwards" }),
      canvas.animate([{ opacity: 0, transform: "scale(1.04)" }, { opacity: 1, transform: "scale(1)" }], { duration: 320, easing: EASE_OUT }),
    ];
  } else {
    anims = [
      canvas.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.04)" }], { duration: 240, easing: EASE_OUT, fill: "forwards" }),
      stage.animate([{ opacity: 0, transform: "scale(.9)", filter: "blur(6px)" }, { opacity: 1, transform: "scale(1)", filter: "blur(0)" }], { duration: 320, easing: EASE_OUT }),
    ];
  }
  await Promise.all(anims.map((a) => a.finished.catch(() => {})));
  if (!toDraw) canvas.hidden = true;
  for (const a of anims) a.cancel();
  switching = false;
  if (SIZES[size]) applySize();
}
S.setMode = setMode;
S.shownVersion = shownVersion; S.closePops = closePops;
S.latestVersion = () => (info.versions[0] || {}).version || null;
S.show = (version, option) => { S.version = version || null; S.option = option || null; load(); };
const sketch = (markup) => (S.openSketch ? S.openSketch({ markup }) : setMode("draw"));
$("mode-proto").addEventListener("click", () => setMode("proto"));
$("mode-comment").addEventListener("click", () => setMode(S.commenting ? "proto" : "comment"));
$("mode-draw").addEventListener("click", () => (S.mode === "draw" ? null : S.openSketch ? S.openSketch({ resume: true }) : setMode("draw")));

// ---------- frame ----------
function onFrameReady() {
  const p = proto(); if (!p) return;
  // Clicks inside the prototype happen in its own frame; close the studio's popovers on those too.
  try { if (!frame.contentWindow.__protoDismiss) { frame.contentWindow.__protoDismiss = true; frame.contentWindow.addEventListener("pointerdown", closePops, true); } } catch {}
  if (S.option && p.option && p.option.toLowerCase() !== S.option.toLowerCase()) p.select(S.option);
  S.option = p.option || null;
  p.speed(speed); p.setData(dataSet);
  if (S.theme && !$("f-theme").hidden) p.theme(S.theme);
  $("f-data").hidden = !p.hasWorst;
  setupTune(); renderTabs(); syncChrome();
  if (S.onFrame) S.onFrame();
}
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || !e.data || !e.data.proto) return;
  if (e.data.type === "ready") onFrameReady();
  else if (e.data.type === "state") { const p = proto(); if (p) { S.option = p.option; renderTabs(); syncChrome(); if (S.onFrame) S.onFrame(); } }
  else if (e.data.type === "key") handleKey(e.data.key, { shift: e.data.shift, cmd: e.data.cmd });
});
function load() { frame.src = frameUrl(); syncChrome(); }

// ---------- keys ----------
// Few shortcuts, borrowed from design tools: arrows step through options and R restarts (Figma's prototype view),
// Shift+D switches to Draw (Figma Draw), Cmd+\\ hides the interface (Figma). Everything else is a button.
if (!/Mac|iPhone|iPad/.test(navigator.platform)) for (const k of document.querySelectorAll(".key[data-mod]")) k.textContent = "Ctrl";
if (!/Mac|iPhone|iPad/.test(navigator.platform)) for (const k of document.querySelectorAll(".key[data-alt]")) k.textContent = "Alt";
function switchMode() { $(S.mode === "draw" ? "mode-proto" : "mode-draw").click(); }
function handleKey(key, { shift = false, cmd = false } = {}) {
  if (cmd) { if (key !== "\\") return false; toggleChrome("none"); return true; }
  if (shift && (key === "D" || key === "d")) { switchMode(); return true; }
  if (key === "Escape" && S.commenting) { if (!(S.commentEscape && S.commentEscape())) setMode("proto"); return true; }
  if ((key === "c" || key === "C") && !shift && S.mode !== "draw") { setMode(S.commenting ? "proto" : "comment"); return true; }
  if (shift || S.mode === "draw") return false;
  const p = proto(); const n = p ? p.options.length : 0;
  const i = p ? p.options.findIndex((o) => o.key === p.option) : -1;
  if (key >= "1" && key <= "9" && p && +key <= n) p.select(p.options[+key - 1].key);
  else if (key === "ArrowRight" && n) p.select(p.options[(i + 1) % n].key);
  else if (key === "ArrowLeft" && n) p.select(p.options[(i - 1 + n) % n].key);
  else if ((key === "r" || key === "R") && p) p.replay();
  else return false;
  return true;
}
// Capture phase, so Shift+D and Cmd+\\ work over Excalidraw too; typing anywhere is left alone.
window.addEventListener("keydown", (e) => {
  if (e.altKey) return;
  const el = e.target instanceof Element ? e.target : null;
  if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable || el.closest(".dialkit-root") || el.closest(".handle"))) return;
  if (handleKey(e.key, { shift: e.shiftKey, cmd: e.metaKey || e.ctrlKey })) { e.preventDefault(); e.stopPropagation(); }
}, true);

// ---------- live updates ----------
if (window.protoEvents) {
  const ev = window.protoEvents;
  let t1, t2;
  ev.on("change", (data) => {
    let d = {}; try { d = JSON.parse(data); } catch {}
    const mine = d.path && (d.path.startsWith(`prototypes/${S.slug}/`) || d.path.startsWith("brand/"));
    if (mine && !S.version && !d.path.endsWith("tune.json") && !d.path.includes("/sketches/")) { clearTimeout(t1); t1 = setTimeout(() => { frame.src = frameUrl(); }, 120); }
    clearTimeout(t2); t2 = setTimeout(fetchInfo, 400);
  });
  ev.on("versions", () => { clearTimeout(t2); t2 = setTimeout(fetchInfo, 300); });
  // If the studio server stops, say so (and keep saying it) instead of failing silently; refresh when it's back.
  let down = null, wasDown = false;
  ev.on("error", () => { down = down || setTimeout(() => { wasDown = true; toast("The studio stopped. Ask your AI to open the prototype again.", 0); }, 3000); });
  ev.on("open", () => {
    clearTimeout(down); down = null;
    if (wasDown) { wasDown = false; toast("Studio back"); frame.src = frameUrl(); fetchInfo(); }
  });
}

applySize(); setSpeed(1); setData("demo"); setKit(LS("kit") ? LS("kit") === "0" : innerWidth <= 720); // starts collapsed on a phone
requestAnimationFrame(() => placeThumb(false));
addEventListener("resize", () => placeThumb(false));
document.fonts && document.fonts.ready.then(() => placeThumb(false));
fetchInfo().then(load);
})();
