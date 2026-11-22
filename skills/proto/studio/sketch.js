// proto studio: Sketch and Mark up, built on Excalidraw (MIT, excalidraw.com).
// Sketches save to prototypes/<slug>/sketches/<name>.excalidraw (the scene) and
// <name>.png (what the AI looks at). Excalidraw loads from esm.sh on first use.

const EXCALIDRAW = "https://esm.sh/@excalidraw/excalidraw@0.18.1?external=react,react-dom";
const EXCALIDRAW_CSS = "https://esm.sh/@excalidraw/excalidraw@0.18.1/dist/prod/index.css";

const S = window.__protoStudio;
const $ = (id) => document.getElementById(id);
const toast = (m) => (S.toast ? S.toast(m) : null);

let lib = null, React = null, createRoot = null, root = null, api = null;
let current = { name: null, dirty: false };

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
  root = createRoot(div);
  root.render(React.createElement(lib.Excalidraw, {
    initialData,
    excalidrawAPI: (a) => { api = a; },
    theme: document.documentElement.dataset.ui === "light" ? "light" : "dark",
    onChange: () => { current.dirty = true; },
    UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false, export: false, saveAsImage: false } },
  }));
}

function blobToDataURL(blob) {
  return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
}

async function addScreenshot() {
  $("sketch-hint").textContent = "Taking a screenshot…";
  const q = new URLSearchParams({ w: String(S.frameWidth || 1280), h: String(S.frameHeight || 800) });
  if (S.version) q.set("v", S.version);
  if (S.option) q.set("o", S.option.toLowerCase());
  if (S.theme) q.set("theme", S.theme);
  if (S.tuneVars && Object.keys(S.tuneVars).length) q.set("tune", JSON.stringify(S.tuneVars));
  const res = await fetch(`/__proto/api/capture/${S.slug}?${q}`);
  if (!res.ok) { $("sketch-hint").textContent = await res.text(); return; }
  const blob = await res.blob();
  const dataURL = await blobToDataURL(blob);
  const bmp = await createImageBitmap(blob);
  const fileId = "shot-" + Date.now();
  api.addFiles([{ id: fileId, dataURL, mimeType: "image/png", created: Date.now() }]);
  const [img] = lib.convertToExcalidrawElements([{ type: "image", fileId, x: 0, y: 0, width: bmp.width, height: bmp.height, locked: true }]);
  api.updateScene({ elements: [img, ...api.getSceneElements()] });
  await new Promise((r) => setTimeout(r, 60));
  api.scrollToContent(api.getSceneElements().filter((e) => e.id === img.id), { fitToViewport: true, viewportZoomFactor: 0.9 });
  $("sketch-hint").textContent = `Screenshot of ${[S.slug, S.version, S.option].filter(Boolean).join(" ")}. Draw and write on top.`;
}

async function open({ markup = false, name = null } = {}) {
  const panel = $("sketch");
  panel.hidden = false;
  $("sketch-hint").textContent = "";
  await load();
  let initialData = { appState: { viewBackgroundColor: "#ffffff", currentItemStrokeColor: "#e03131", currentItemFontFamily: 2 } };
  if (name) {
    const res = await fetch(`/f/${S.slug}/sketches/${encodeURIComponent(name)}.excalidraw`);
    if (res.ok) { const scene = await res.json(); initialData = { elements: scene.elements, appState: { ...scene.appState, collaborators: new Map() }, files: scene.files }; }
  }
  current = { name: name || nextName(markup), dirty: false };
  $("sketch-name").value = current.name;
  mount(initialData);
  await new Promise((r) => { const t = setInterval(() => { if (api) { clearInterval(t); r(); } }, 30); });
  if (markup && !name) await addScreenshot();
  current.dirty = false;
}

async function exportPng() {
  const elements = api.getSceneElements();
  if (!elements.length) return null;
  return lib.exportToBlob({ elements, appState: { ...api.getAppState(), exportBackground: true, viewBackgroundColor: "#ffffff" }, files: api.getFiles(), mimeType: "image/png", exportPadding: 24 });
}

async function save({ quiet = false } = {}) {
  if (!api) return;
  const elements = api.getSceneElements();
  if (!elements.length) { if (!quiet) toast("Nothing to save yet"); return; }
  const name = ($("sketch-name").value || current.name).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || current.name;
  const png = await exportPng();
  const body = {
    name,
    scene: JSON.parse(lib.serializeAsJSON(elements, api.getAppState(), api.getFiles(), "local")),
    png: await blobToDataURL(png),
    address: [S.slug, S.version, S.option].filter(Boolean).join(" "),
  };
  const res = await fetch(`/__proto/api/sketch/${S.slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) { toast("Couldn't save the sketch"); return; }
  current = { name, dirty: false };
  $("sketch-name").value = name;
  toast(`Saved. Tell your AI: “use my sketch ${name}”`);
  refreshList();
}

async function copyImage() {
  const png = await exportPng();
  if (!png) { toast("Nothing to copy yet"); return; }
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]); toast("Image copied. Paste it into any chat."); }
  catch { toast("Couldn't copy the image"); }
}

async function close() {
  if (current.dirty) await save({ quiet: true });
  $("sketch").hidden = true;
}

async function refreshList() {
  const res = await fetch(`/__proto/api/sketches/${S.slug}`);
  S.sketches = res.ok ? await res.json() : [];
  const ul = $("slist");
  $("sketches-head").hidden = !S.sketches.length;
  $("sketches-rule").hidden = !S.sketches.length;
  ul.replaceChildren(...S.sketches.map((s) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.innerHTML = '<img class="thumbimg" alt=""><span class="lab"></span><span class="when"></span>';
    b.children[0].src = `/f/${S.slug}/sketches/${encodeURIComponent(s.name)}.png?t=${encodeURIComponent(s.updated)}`;
    b.children[1].textContent = s.name;
    b.children[2].textContent = s.address || "";
    b.addEventListener("click", () => { try { $("versions").hidePopover(); } catch {} });
    b.addEventListener("click", () => open({ name: s.name }));
    li.append(b); return li;
  }));
}

window.addEventListener("proto:sketch", (e) => open(e.detail || {}));
window.__protoSketch = { api: () => api, lib: () => lib };
$("sketch-save").addEventListener("click", () => save());
$("sketch-copy").addEventListener("click", copyImage);
$("sketch-shot").addEventListener("click", addScreenshot);
$("sketch-close").addEventListener("click", close);
window.addEventListener("keydown", (e) => {
  if ($("sketch").hidden) return;
  if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save(); }
  else if (e.key === "Escape" && !document.activeElement.closest(".excalidraw input, .excalidraw textarea")) { e.preventDefault(); close(); }
});
refreshList();
