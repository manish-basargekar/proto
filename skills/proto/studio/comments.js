// proto studio: comments on elements (proto-studio v23 A · Pins).
// Comment mode (C, or the third mode in the bottom bar): point at anything in the prototype, click, write a
// note, mark it Change this or Try as an option. Each comment stays as a numbered pin where you clicked, on the
// address it was made on (pricing v3 B); the bar's Comments list carries Copy for AI. The AI reads them with
// `proto comments <slug>` and marks each done with a reply, which shows on the comment.
// Saved by the studio server in .proto/comments/<slug>.json, never in a version, a zip or a link.
(() => {
const S = window.__protoStudio;
const $ = (id) => document.getElementById(id);
const frame = $("frame"), layer = $("c-layer"), hl = $("c-hl"), pinsEl = $("c-pins"), card = $("c-card"), banner = $("c-banner");
const toast = (m) => (S.toast ? S.toast(m) : null);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const icon = (n) => (window.protoIcons ? window.protoIcons.svg(n) : "");
const KIND = { fix: "Change this", new: "Try as an option" };
// What each kind asks of the AI, shown under the switch while you write.
const KIND_HINT = { fix: "Your AI changes this option. The old one stays in the previous version.", new: "Your AI keeps this option and adds one with the change, to compare." };
const NAMES = { a: "Link", button: "Button", p: "Text", span: "Text", img: "Image", picture: "Image", svg: "Icon", input: "Field", textarea: "Field", select: "Menu", label: "Label",
  li: "List item", ul: "List", ol: "List", nav: "Navigation", header: "Header", footer: "Footer", main: "Main", section: "Section", article: "Article", aside: "Sidebar",
  form: "Form", table: "Table", tr: "Row", td: "Cell", th: "Cell", figure: "Figure", video: "Video", div: "Box", dialog: "Dialog" };

let list = [], draft = null, openN = null, hoverEl = null, raf = 0, pending = null, ws = "";

const doc = () => { try { return frame.contentDocument; } catch { return null; } };
const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
// A comment shows on the address it was made on: the latest work, or a saved version; and its option.
const here = (c) => same(c.option, S.option) && (S.version ? c.version === S.version && !c.latest : c.latest);
const addressOf = (c) => [S.slug, c.latest ? "" : c.version, c.option].filter(Boolean).join(" ");
const openOnes = () => list.filter((c) => c.status === "open");
const ago = (iso) => { const s = (Date.now() - new Date(iso)) / 1000; if (s < 60) return "just now"; for (const [k, u] of [[604800, "wk"], [86400, "day"], [3600, "hr"], [60, "min"]]) if (s >= k) return Math.floor(s / k) + " " + u + " ago"; return ""; };

// ---------- the element you point at ----------
function pick(t) {
  const d = doc(); if (!d || !t || t.nodeType !== 1) return null;
  if (t === d.documentElement || t === d.body) return null;
  return t.closest("svg") && t.closest("svg") !== t ? t.closest("svg") : t;
}
// Alt: the innermost element with something in it, looking through overlays such as a card's stretched link
// (an empty <a> laid over the whole card) to the text, image or field underneath.
const MEDIA = /^(img|svg|video|canvas|picture|input|textarea|select|iframe)$/i;
function innermost(x, y) {
  const d = doc(); if (!d) return null;
  for (const el of d.elementsFromPoint(x, y)) {
    if (el === d.documentElement || el === d.body) break;
    const svg = el.closest("svg");
    if (svg) return svg;
    if (MEDIA.test(el.tagName) || (el.textContent || "").trim()) return el;
  }
  return null;
}
let pointer = null; // the last point in the prototype, to re-aim when Alt goes down or up
const target = (t, x, y, alt) => (alt && innermost(x, y)) || pick(t);
function reaim(alt) { if (S.commenting && !draft && pointer) hoverEl = target(pointer.t, pointer.x, pointer.y, alt); }
function describe(el) {
  const tag = el.tagName.toLowerCase();
  const kind = /^h[1-6]$/.test(tag) ? "Heading" : NAMES[tag] || tag;
  const name = (el.getAttribute("aria-label") || el.getAttribute("alt") || el.getAttribute("placeholder") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  return name ? `${kind} "${name.length > 28 ? name.slice(0, 27) + "…" : name}"` : kind;
}
// A CSS path the AI can find again: up to an id or the option's section.
function selectorFor(el) {
  const d = el.ownerDocument, parts = [];
  for (let n = el; n && n.nodeType === 1 && n !== d.body && n !== d.documentElement; n = n.parentElement) {
    if (n.id && d.querySelectorAll("#" + CSS.escape(n.id)).length === 1) { parts.unshift("#" + CSS.escape(n.id)); break; }
    if (n.hasAttribute("data-option")) { parts.unshift(`[data-option="${n.getAttribute("data-option")}"]`); break; }
    let s = n.tagName.toLowerCase();
    const p = n.parentElement;
    if (p) { const sib = [...p.children].filter((c) => c.tagName === n.tagName); if (sib.length > 1) s += `:nth-of-type(${sib.indexOf(n) + 1})`; }
    parts.unshift(s);
  }
  return parts.join(" > ") || el.tagName.toLowerCase();
}
const find = (c) => { const d = doc(); try { return d ? d.querySelector(c.selector) : null; } catch { return null; } };
function box(el) {
  const f = frame.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: f.left + r.left, y: f.top + r.top, w: r.width, h: r.height, f };
}

// ---------- drawing: highlight, pins, the card ----------
function renderPins() {
  pinsEl.replaceChildren(...list.filter(here).map((c) => {
    const b = document.createElement("button");
    b.className = "c-pin " + (c.status === "done" ? "done" : c.kind);
    b.dataset.n = c.n;
    b.setAttribute("aria-label", `Comment ${c.n}: ${c.note}`);
    b.setAttribute("aria-expanded", String(openN === c.n));
    b.innerHTML = c.status === "done" ? icon("check") : String(c.n);
    return b;
  }));
}
function paint() {
  const on = S.commenting && S.mode === "proto";
  // highlight
  const target = draft ? draft.el : hoverEl;
  if (on && target && target.isConnected) {
    const r = box(target);
    Object.assign(hl.style, { left: r.x - 4 + "px", top: r.y - 4 + "px", width: r.w + 8 + "px", height: r.h + 8 + "px" });
    hl.firstElementChild.textContent = describe(target);
    hl.hidden = false;
  } else hl.hidden = true;
  // pins
  for (const b of pinsEl.children) {
    const c = list.find((x) => x.n === +b.dataset.n), el = on && c && find(c);
    if (!el) { b.hidden = true; continue; }
    const r = box(el), [fx, fy] = c.at || [1, 0];
    const x = r.x + fx * r.w - 6, y = r.y + fy * r.h + 4;
    b.hidden = x < r.f.left - 4 || x > r.f.right - 12 || y < r.f.top + 20 || y > r.f.bottom + 4;
    b.style.left = Math.round(x) + "px"; b.style.top = Math.round(y) + "px";
  }
  // the card beside its element
  if (!card.hidden) {
    const c = openN != null && list.find((x) => x.n === openN), el = draft ? draft.el : c && find(c);
    const W = innerWidth, H = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
    let x = (W - cw) / 2, y = (H - ch) / 2;
    if (el && el.isConnected) {
      const r = box(el);
      if (r.x + r.w + 24 + cw < W - 16) { x = r.x + r.w + 24; y = r.y - 8; } else { x = r.x; y = r.y + r.h + 12; }
    }
    card.style.left = Math.round(Math.min(Math.max(16, x), W - cw - 16)) + "px";
    card.style.top = Math.round(Math.min(Math.max(16, y), $("dock").getBoundingClientRect().top - ch - 12)) + "px";
  }
  banner.hidden = !on || !!draft || openN != null;
}
function loop() { paint(); raf = S.commenting ? requestAnimationFrame(loop) : 0; }

function showCard(html) { card.innerHTML = html; card.hidden = false; paint(); }
function closeCard() { draft = null; openN = null; card.hidden = true; card.innerHTML = ""; renderPins(); paint(); }

function composer() {
  const v = S.version || "";
  return `<div class="c-head"><span class="on">${esc(describe(draft.el))} · ${esc([S.slug, v, S.option].filter(Boolean).join(" "))}</span><button class="dbtn icon" data-act="cancel" aria-label="Cancel">${icon("x")}</button></div>
    <textarea aria-label="Comment" placeholder="What should change?"></textarea>
    <div class="seg" role="group" aria-label="Kind"><button data-kind="fix" aria-pressed="true">Change this</button><button data-kind="new" aria-pressed="false">Try as an option</button></div>
    <p class="c-hint" id="c-hint">${KIND_HINT.fix}</p>
    <div class="c-row"><span class="hint">⌘↵</span><button class="dbtn" data-act="cancel">Cancel</button><button class="dbtn solid" data-act="post" disabled>Comment</button></div>`;
}
function tagOf(c, gone) {
  if (gone) return '<span class="c-tag gone">Not here now</span>';
  return c.status === "done" ? '<span class="c-tag done">Done</span>' : `<span class="c-tag ${c.kind}">${KIND[c.kind]}</span>`;
}
function thread(c) {
  const gone = here(c) && !find(c);
  const body = c.status === "done" ? `<div class="c-reply"><span class="by">Your AI${c.doneIn ? " · in " + esc(c.doneIn) : ""}</span><span class="c-note">${esc(c.reply)}</span></div>`
    : gone ? `<p class="c-wait">This element isn't on the page now. The comment stays so you and your AI can read it.</p>`
    : `<p class="c-wait">Waiting for your AI. Tell it to look at your comments, or use Copy for AI.</p>`;
  return `<div class="c-head"><span class="on">${c.n} · ${esc(c.label)} · ${esc(addressOf(c))}</span>${tagOf(c, gone)}<button class="dbtn icon" data-act="close" aria-label="Close">${icon("x")}</button></div>
    <div class="c-note">${esc(c.note)}</div>${body}
    <div class="c-row"><span class="hint">${esc(ago(c.created))}</span>${c.status === "done" ? '<button class="dbtn" data-act="reopen">Reopen</button>' : ""}<button class="dbtn" data-act="delete">Delete</button></div>`;
}

// ---------- actions ----------
function start(el, e) {
  const r = el.getBoundingClientRect();
  const at = e && r.width && r.height ? [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))] : null;
  openN = null;
  draft = { el, at, kind: "fix" };
  showCard(composer());
  card.querySelector("textarea").focus();
}
function openComment(n) {
  const c = list.find((x) => x.n === n); if (!c) return;
  S.closePops();
  if (!here(c)) { pending = n; if (!S.commenting) S.setMode("comment"); S.show(c.latest ? null : c.version, c.option); return; }
  if (!S.commenting) S.setMode("comment");
  draft = null; openN = n;
  const el = find(c); if (el) el.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  renderPins(); showCard(thread(c));
}
async function api(body) {
  const r = await fetch(`/__proto/api/comments/${S.slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : { error: "The studio isn't running." };
  if (!r || !r.ok) { toast(d.error || "Couldn't save the comment."); return null; }
  return d;
}
async function post() {
  const ta = card.querySelector("textarea"); if (!draft || !ta.value.trim()) return;
  const el = draft.el;
  const c = await api({ action: "add", note: ta.value, kind: draft.kind, selector: selectorFor(el), label: describe(el), html: htmlOf(el), at: draft.at,
    option: S.option, version: S.version || S.latestVersion(), latest: !S.version, frame: { w: frame.clientWidth, h: frame.clientHeight } });
  if (!c) return;
  list.push(c); closeCard(); render();
  toast(`Comment ${c.n} added · ${KIND[c.kind]}`);
}
// Everything an AI in any chat needs to find each element: the file, the selector, the element's HTML, the screenshot.
function copyText() {
  const file = ws ? `${ws}/prototypes/${S.slug}/index.html` : `prototypes/${S.slug}/index.html`;
  const items = openOnes().map((c) => [
    `#${c.n} [${KIND[c.kind]}] ${addressOf(c)}`,
    `   Element: ${c.label}`,
    `   Selector: ${c.selector}`,
    c.html ? `   HTML: ${c.html}` : "",
    `   Note: ${c.note}`,
    c.shot ? `   Screenshot: ${c.shot}` : "",
  ].filter(Boolean).join("\n"));
  return [
    `My comments on ${S.slug}, a proto prototype. File: ${file}`,
    "Change this: change that option itself. Try as an option: keep it, and add an option with the change. Each address is prototype, version, option.",
    "", items.join("\n\n"), "",
    `When each is done: proto comments ${S.slug} done <n> "<what you did>", for each of ${openOnes().map((c) => "#" + c.n).join(", ")}.`,
  ].join("\n");
}
// The element as it is in the source: its opening tag and the start of its text.
function htmlOf(el) {
  const open = el.outerHTML.slice(0, el.outerHTML.indexOf(">") + 1).replace(/\s+/g, " ");
  const text = (el.textContent || "").replace(/\s+/g, " ").trim();
  return (open.length > 200 ? open.slice(0, 199) + "…>" : open) + (text ? (text.length > 80 ? text.slice(0, 79) + "…" : text) : "");
}

card.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.kind && draft) { draft.kind = b.dataset.kind; for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); card.querySelector(".c-hint").textContent = KIND_HINT[draft.kind]; return; }
  const act = b.dataset.act;
  if (act === "cancel" || act === "close") return closeCard();
  if (act === "post") return post();
  const n = openN;
  if (act === "delete" && (await api({ action: "delete", n }))) { list = list.filter((c) => c.n !== n); closeCard(); render(); toast(`Comment ${n} deleted`); }
  if (act === "reopen" && (await api({ action: "reopen", n }))) { const c = list.find((x) => x.n === n); c.status = "open"; render(); showCard(thread(c)); toast(`Comment ${n} is open again`); }
});
card.addEventListener("input", (e) => { if (e.target.matches("textarea")) card.querySelector('[data-act="post"]').disabled = !e.target.value.trim(); });
card.addEventListener("keydown", (e) => {
  if (!e.target.matches("textarea")) return;
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); post(); }
  else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeCard(); }
});
pinsEl.addEventListener("click", (e) => { const b = e.target.closest(".c-pin"); if (!b) return; const n = +b.dataset.n; if (openN === n) closeCard(); else openComment(n); });
$("c-exit").addEventListener("click", () => S.setMode("proto"));

// ---------- the list in the bar ----------
function render() {
  const open = openOnes().length;
  $("c-group").hidden = !list.length && !S.commenting;
  $("c-count").textContent = open; $("c-count").hidden = !open;
  $("c-open").textContent = `${open} open`;
  $("c-copy").disabled = !open;
  $("c-note").textContent = list.length ? "Tell your AI to look at your comments, or copy them into any chat." : "No comments yet. Press C and click anything in the prototype.";
  $("c-list").replaceChildren(...[...list].reverse().map((c) => {
    const li = document.createElement("li"), b = document.createElement("button");
    if (c.status === "done") b.className = "isdone";
    b.innerHTML = `<span class="c-num ${c.status === "done" ? "done" : c.kind}">${c.status === "done" ? icon("check") : c.n}</span><span class="c-on"><span>${esc(c.label)} · ${esc(addressOf(c))}</span>${tagOf(c)}</span><span class="c-note">${esc(c.note)}</span>`;
    b.addEventListener("click", () => openComment(c.n));
    li.append(b); return li;
  }));
  renderPins(); paint();
}
$("c-copy").addEventListener("click", async () => {
  await load(); // screenshots finish a moment after each comment
  const n = openOnes().length;
  try { await navigator.clipboard.writeText(copyText()); toast(`Copied ${n} open comment${n === 1 ? "" : "s"}. Paste them to your AI.`); }
  catch { toast("Couldn't copy. Try again."); }
});

fetch("/__proto/api/workspace").then((r) => r.json()).then((d) => (ws = d.path || "")).catch(() => {});
async function load() {
  const r = await fetch(`/__proto/api/comments/${S.slug}`).catch(() => null);
  list = r && r.ok ? await r.json() : [];
  if (openN != null && !list.some((c) => c.n === openN)) closeCard();
  else if (openN != null && !card.hidden) showCard(thread(list.find((c) => c.n === openN)));
  render();
}

// ---------- inside the prototype: in Comment mode, clicks become comments ----------
function attach() {
  const d = doc(); if (!d || d.__protoComments) return;
  d.__protoComments = true;
  const style = d.createElement("style"); style.id = "proto-comment-style"; style.textContent = "*{cursor:crosshair!important}";
  const block = (e) => { if (S.commenting) { e.preventDefault(); e.stopPropagation(); } };
  for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "dblclick", "contextmenu", "submit"]) d.addEventListener(t, block, true);
  d.addEventListener("click", (e) => { if (!S.commenting) return; e.preventDefault(); e.stopPropagation(); const el = target(e.target, e.clientX, e.clientY, e.altKey); if (el) start(el, e); }, true);
  d.addEventListener("pointermove", (e) => { pointer = { t: e.target, x: e.clientX, y: e.clientY }; if (S.commenting && !draft) hoverEl = target(e.target, e.clientX, e.clientY, e.altKey); }, true);
  d.documentElement.addEventListener("pointerleave", () => { hoverEl = null; pointer = null; });
  for (const w of [d, document]) for (const t of ["keydown", "keyup"]) w.addEventListener(t, (e) => { if (e.key === "Alt") reaim(t === "keydown"); }, true);
  d.__protoCommentStyle = style;
  syncStyle();
}
function syncStyle() {
  const d = doc(); if (!d || !d.__protoCommentStyle) return;
  if (S.commenting) d.head.append(d.__protoCommentStyle); else d.__protoCommentStyle.remove();
}

S.onFrame = () => {
  attach(); syncStyle();
  if (draft && !draft.el.isConnected) closeCard();
  renderPins(); paint();
  if (pending != null) { const n = pending; pending = null; requestAnimationFrame(() => openComment(n)); }
};
S.onCommenting = (on) => {
  if (!on) { hoverEl = null; closeCard(); }
  syncStyle(); render();
  if (on && !raf) raf = requestAnimationFrame(loop);
};
S.commentEscape = () => { if (draft || openN != null) { closeCard(); return true; } return false; };
if (window.protoEvents) window.protoEvents.on("comments", (raw) => { let d = {}; try { d = JSON.parse(raw); } catch {} if (!d.slug || d.slug === S.slug) load(); });
addEventListener("resize", paint);
load();
})();
