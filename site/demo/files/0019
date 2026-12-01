// proto studio: Draw mode, built on Excalidraw (MIT, excalidraw.com).
// Draw shares the studio's layout: Excalidraw fills the window, and the
// bottom bar shows the sketch (its name and save state; a menu to rename it, start a
// new one or open a saved one), Mark up prototype and Copy image. Sketches save
// themselves a moment after each change; Cmd+S saves now.
// Sketches save to prototypes/<slug>/sketches/<name>.excalidraw (the scene) and
// <name>.png (what the AI looks at). Excalidraw loads from esm.sh on first use.

const EXCALIDRAW = "https://esm.sh/@excalidraw/excalidraw@0.18.1?external=react,react-dom";
const EXCALIDRAW_CSS = "https://esm.sh/@excalidraw/excalidraw@0.18.1/dist/prod/index.css";

const S = window.__protoStudio;
const $ = (id) => document.getElementById(id);
const toast = (m) => (S.toast ? S.toast(m) : null);

let lib = null, React = null, createRoot = null, root = null, api = null;
let current = { name: null, dirty: false, saved: false };
let lastVersion = 0, saveTimer = null;
const address = () => [S.slug, S.version, S.option].filter(Boolean).join(" ");
// The sketch's name and save state in the bottom bar, and the menu's note
function status(text) { $("sketch-status").textContent = text || ""; }
function showName() {
  $("sketch-title").textContent = current.name;
  $("sketch-name").value = current.name;
  $("sk-note").textContent = current.saved ? `Your AI sees saved sketches. Ask it to “use my sketch ${current.name}”.` : "Sketches save themselves once you draw. Your AI sees saved sketches.";
}
// Only real edits count, not selection or scrolling: the sum of element versions changes.
const sceneVersion = (els) => els.reduce((n, e) => n + (e.version || 0), 0);
function changed(els) {
  const v = sceneVersion(els);
  if (v === lastVersion) return;
  lastVersion = v; current.dirty = true;
  if (!els.some((e) => !e.isDeleted)) return;
  status("Unsaved");
  clearTimeout(saveTimer); saveTimer = setTimeout(() => save({ quiet: true }), 1200);
}

async function load() {
  if (lib) return;
  const css = document.createElement("link");
  css.rel = "stylesheet"; css.href = EXCALIDRAW_CSS;
  document.head.append(css);
  [React, { createRoot }, lib] = await Promise.all([import("react"), import("react-dom/client"), import(EXCALIDRAW)]);
}

function nextName(markup) {
  const base = markup ? ["markup", S.version, S.option && S.option.toLowerCase()].filter(Boolean).join("-") : "sketch";
  const taken = new Set((S.sketches || []).map((s) => s.name));
  let n = 1; while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function mount(initialData) {
  const host = $("sketch-canvas");
  if (root) root.unmount();
  host.replaceChildren();
  const div = document.createElement("div");
  div.style.position = "absolute"; div.style.inset = "0";
  host.append(div);
  api = null;
  root = createRoot(div);
  root.render(React.createElement(lib.Excalidraw, {
    initialData,
    excalidrawAPI: (a) => { api = a; },
    theme: document.documentElement.dataset.ui === "light" ? "light" : "dark",
    onChange: (els) => changed(els),
    UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false, export: false, saveAsImage: false } },
  }));
}

function blobToDataURL(blob) {
  return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
}

async function addScreenshot() {
  if (!api) return;
  toast(`Taking a screenshot of ${address()}…`);
  const q = new URLSearchParams({ w: String(S.frameWidth || 1280), h: String(S.frameHeight || 800) });
  if (S.version) q.set("v", S.version);
  if (S.option) q.set("o", S.option.toLowerCase());
  if (S.theme) q.set("theme", S.theme);
  if (S.tuneVars && Object.keys(S.tuneVars).length) q.set("tune", JSON.stringify(S.tuneVars));
  const res = await fetch(`/__proto/api/capture/${S.slug}?${q}`);
  if (!res.ok) { toast(await res.text()); return; }
  const blob = await res.blob();
  const dataURL = await blobToDataURL(blob);
  const bmp = await createImageBitmap(blob);
  const fileId = "shot-" + Date.now();
  api.addFiles([{ id: fileId, dataURL, mimeType: "image/png", created: Date.now() }]);
  const [img] = lib.convertToExcalidrawElements([{ type: "image", fileId, x: 0, y: 0, width: bmp.width, height: bmp.height, locked: true }]);
  api.updateScene({ elements: [img, ...api.getSceneElements()] });
  await new Promise((r) => setTimeout(r, 60));
  api.scrollToContent(api.getSceneElements().filter((e) => e.id === img.id), { fitToViewport: true, viewportZoomFactor: 0.85 });
  toast(`Screenshot of ${address()}. Draw and write on top.`);
}

// Open Draw: a named sketch, a new mark-up (screenshot first), a new blank sketch, or (resume) whatever was open last.
async function openSketch({ markup = false, name = null, resume = false } = {}) {
  const keep = resume && current.name && api;
  await S.setMode("draw");
  if (keep) return;
  await load();
  let initialData = { appState: { viewBackgroundColor: "#ffffff", currentItemStrokeColor: "#e03131", currentItemFontFamily: 2 } };
  if (name) {
    const res = await fetch(`/f/${S.slug}/sketches/${encodeURIComponent(name)}.excalidraw`);
    if (res.ok) { const scene = await res.json(); initialData = { elements: scene.elements, appState: { ...scene.appState, collaborators: new Map() }, files: scene.files }; }
  }
  clearTimeout(saveTimer);
  current = { name: name || nextName(markup), dirty: false, saved: !!name };
  showName(); status(name ? "Saved" : "");
  mount(initialData);
  await new Promise((r) => { const t = setInterval(() => { if (api) { clearInterval(t); r(); } }, 30); });
  lastVersion = sceneVersion(api.getSceneElements());
  if (markup && !name) await addScreenshot();
}
// Leave the current sketch (saving it if it changed), then open another
async function switchTo(opts) {
  try { $("sketch-menu").hidePopover(); } catch {}
  clearTimeout(saveTimer);
  if (current.dirty) await save({ quiet: true });
  await openSketch(opts);
}

async function exportPng() {
  const elements = api.getSceneElements();
  if (!elements.length) return null;
  return lib.exportToBlob({ elements, appState: { ...api.getAppState(), exportBackground: true, viewBackgroundColor: "#ffffff" }, files: api.getFiles(), mimeType: "image/png", exportPadding: 24 });
}

const clean = (n) => String(n || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function save({ quiet = false, name = current.name } = {}) {
  if (!api) return;
  clearTimeout(saveTimer);
  const elements = api.getSceneElements();
  if (!elements.length) { if (!quiet) toast("Nothing to save yet"); return; }
  const from = current.saved && name !== current.name ? current.name : null;
  status("Saving…");
  const png = await exportPng();
  const body = {
    name,
    scene: JSON.parse(lib.serializeAsJSON(elements, api.getAppState(), api.getFiles(), "local")),
    png: await blobToDataURL(png),
    address: address(),
    from,
  };
  const res = await fetch(`/__proto/api/sketch/${S.slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) { status("Not saved"); toast("Couldn't save the sketch"); return; }
  current = { name, dirty: false, saved: true };
  showName(); status("Saved");
  if (!quiet) toast(`Saved. Tell your AI: “use my sketch ${name}”`);
  refreshList();
}
// Rename: the name field in the menu, applied on Enter or when it loses focus
async function rename() {
  const name = clean($("sketch-name").value);
  if (!name || name === current.name) { $("sketch-name").value = current.name; return; }
  if ((S.sketches || []).some((s) => s.name === name)) { toast(`There's already a sketch called ${name}`); $("sketch-name").value = current.name; return; }
  if (current.saved) await save({ quiet: true, name });
  else { current.name = name; showName(); }
}

async function copyImage() {
  const png = api && (await exportPng());
  if (!png) { toast("Nothing to copy yet"); return; }
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]); toast("Image copied. Paste it into any chat."); }
  catch { toast("Couldn't copy the image"); }
}

async function refreshList() {
  const res = await fetch(`/__proto/api/sketches/${S.slug}`);
  S.sketches = res.ok ? await res.json() : [];
  const rows = (menu) => S.sketches.map((s) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.innerHTML = '<img class="thumbimg" alt=""><span class="lab"></span><span class="when"></span>';
    b.children[0].src = `/f/${S.slug}/sketches/${encodeURIComponent(s.name)}.png?t=${encodeURIComponent(s.updated)}`;
    b.children[1].textContent = s.name;
    b.children[2].textContent = s.address || "";
    if (menu) b.setAttribute("aria-current", String(s.name === current.name));
    b.addEventListener("click", () => { try { $("versions").hidePopover(); } catch {} switchTo({ name: s.name }); });
    li.append(b); return li;
  });
  $("sketches-head").hidden = $("sketches-rule").hidden = !S.sketches.length;
  $("slist").replaceChildren(...rows(false));
  $("sk-head").hidden = $("sk-rule").hidden = !S.sketches.length;
  $("sk-list").replaceChildren(...rows(true));
}

S.openSketch = openSketch;
S.beforeLeaveDraw = async () => { if (current.dirty) await save({ quiet: true }); };
$("sketch-copy").addEventListener("click", copyImage);
$("sketch-shot").addEventListener("click", addScreenshot);
$("sketch-new").addEventListener("click", () => switchTo({}));
$("sketch-new-markup").addEventListener("click", () => switchTo({ markup: true }));
$("sketch-name").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); rename(); } if (e.key === "Escape") $("sketch-name").value = current.name; });
$("sketch-name").addEventListener("blur", rename);
// The menu and the button name what they'd capture: the address you were looking at
$("sketch-menu").addEventListener("beforetoggle", (e) => { if (e.newState === "open") { $("sketch-new-markup-lab").textContent = `New mark-up of ${address()}`; refreshList(); } });
$("sketch-shot").title = "Put a screenshot of the prototype on the canvas, then draw on it";
window.addEventListener("keydown", (e) => {
  if (S.mode !== "draw") return;
  if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save(); }
});
window.__protoSketch = { api: () => api, lib: () => lib };
refreshList();
