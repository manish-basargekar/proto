// proto studio pages: the gallery (all prototypes) and the Brand tab.
// Plain server-rendered HTML; the studio's own look uses --p-* variables so it
// never collides with a brand's tokens, which the Brand tab loads for real.

import fs from "node:fs";
import path from "node:path";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function ago(iso) {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  const units = [[60, "minute"], [3600, "hour"], [86400, "day"], [604800, "week"], [2629800, "month"], [31557600, "year"]];
  let [div, name] = units[0];
  for (const u of units) if (s >= u[0]) [div, name] = u;
  const n = Math.floor(s / div);
  return `${n} ${name}${n === 1 ? "" : "s"} ago`;
}

const MARK = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="1.5" y="1.5" width="15" height="15" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="5" width="8" height="8" rx="2" fill="currentColor"/></svg>`;

export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 18 18"><rect x="1.5" y="1.5" width="15" height="15" rx="4" fill="#fff" stroke="#1a1a19" stroke-width="1.6"/><rect x="5" y="5" width="8" height="8" rx="2" fill="#1a1a19"/></svg>`;

const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}*{margin:0;padding:0}
:root{color-scheme:light dark;
  --p-bg:#f6f6f4;--p-surface:#fff;--p-text:#1a1a19;--p-muted:#6b6b66;--p-line:rgba(0,0,0,.09);--p-line-strong:rgba(0,0,0,.16);
  --p-accent:#1a1a19;--p-accent-text:#fff;--p-warn-bg:#fff4d1;--p-warn:#6b5200;--p-shadow:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.05);
  --p-ui:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;--p-mono:ui-monospace,Menlo,Consolas,monospace;
  --p-r:12px;--p-ease:.15s ease}
@media (prefers-color-scheme:dark){:root{
  --p-bg:#111110;--p-surface:#1a1a19;--p-text:#ededea;--p-muted:#9b9b95;--p-line:rgba(255,255,255,.09);--p-line-strong:rgba(255,255,255,.18);
  --p-accent:#ededea;--p-accent-text:#111110;--p-warn-bg:#3a3000;--p-warn:#ffe08a;--p-shadow:none}}
html{-webkit-text-size-adjust:100%}
body{background:var(--p-bg);color:var(--p-text);font:14px/1.5 var(--p-ui);-webkit-font-smoothing:antialiased;min-height:100dvh}
a{color:inherit}
:focus-visible{outline:2px solid var(--p-text);outline-offset:2px;border-radius:4px}
.top{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--p-bg) 86%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--p-line)}
.top-in{max-width:1320px;margin:0 auto;padding:0 24px;height:56px;display:flex;align-items:center;gap:24px}
.brand{display:flex;align-items:center;gap:8px;font-weight:600;font-size:15px;letter-spacing:-.01em;text-decoration:none}
.tabs{display:flex;gap:4px;height:100%}
.tabs a{display:flex;align-items:center;padding:0 12px;text-decoration:none;color:var(--p-muted);border-bottom:2px solid transparent;margin-bottom:-1px;transition:color var(--p-ease)}
.tabs a[aria-current="page"]{color:var(--p-text);border-color:var(--p-text)}
@media (hover:hover){.tabs a:hover{color:var(--p-text)}}
.ws{margin-left:auto;color:var(--p-muted);font:12px/1 var(--p-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw}
main{max-width:1320px;margin:0 auto;padding:32px 24px 96px}
h1{font-size:24px;line-height:1.2;letter-spacing:-.02em;font-weight:600}
.sub{color:var(--p-muted);margin-top:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;margin-top:28px}
.card{background:var(--p-surface);border:1px solid var(--p-line);border-radius:var(--p-r);overflow:hidden;box-shadow:var(--p-shadow);display:flex;flex-direction:column}
.thumb{position:relative;display:block;aspect-ratio:16/10;overflow:hidden;background:var(--p-bg);border-bottom:1px solid var(--p-line)}
.thumb iframe{position:absolute;top:0;left:0;width:400%;height:400%;border:0;transform:scale(.25);transform-origin:0 0;pointer-events:none;background:#fff}
.body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:10px;flex:1}
.title{font-weight:600;font-size:15px;letter-spacing:-.01em;text-decoration:none}
.meta{color:var(--p-muted);font-size:13px;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.badge{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--p-warn-bg);color:var(--p-warn)}
.v{font-variant-numeric:tabular-nums;font-weight:500;color:var(--p-text)}
.actions{display:flex;gap:8px;margin-top:auto;padding-top:4px}
.btn{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 12px;border-radius:8px;font-size:13px;font-weight:500;text-decoration:none;border:1px solid var(--p-line-strong);background:transparent;color:var(--p-text);cursor:pointer;transition:background-color var(--p-ease),opacity var(--p-ease)}
.btn.primary{background:var(--p-accent);color:var(--p-accent-text);border-color:transparent}
.btn[aria-disabled="true"]{opacity:.4;pointer-events:none}
@media (hover:hover){.btn:hover{background:var(--p-line)}.btn.primary:hover{opacity:.88;background:var(--p-accent)}}
details{border-top:1px solid var(--p-line);padding-top:10px}
summary{cursor:pointer;color:var(--p-muted);font-size:13px;list-style:none;display:flex;align-items:center;gap:6px}
summary::-webkit-details-marker{display:none}
summary::before{content:"";width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);transition:transform var(--p-ease)}
details[open] summary::before{transform:rotate(45deg)}
.versions{list-style:none;margin-top:8px;display:flex;flex-direction:column}
.versions li{display:grid;grid-template-columns:36px 1fr auto auto;gap:8px;align-items:center;padding:6px 0;font-size:13px;border-top:1px solid var(--p-line)}
.versions li:first-child{border-top:0}
.versions .lab{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.versions a{color:var(--p-muted);text-decoration:none}
@media (hover:hover){.versions a:hover{color:var(--p-text);text-decoration:underline}}
.empty{margin-top:28px;border:1px dashed var(--p-line-strong);border-radius:var(--p-r);padding:48px 24px;text-align:center;color:var(--p-muted)}
.empty strong{display:block;color:var(--p-text);font-size:16px;margin-bottom:6px}
.empty code{font:13px/1.6 var(--p-mono);background:var(--p-surface);border:1px solid var(--p-line);padding:2px 6px;border-radius:6px;color:var(--p-text)}
.foot{color:var(--p-muted);font-size:12px;margin-top:48px}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (max-width:640px){.ws{display:none}.top-in{gap:12px;padding:0 16px}main{padding:24px 16px 80px}}`;

function shell({ title, tab, ws, version, body, extraHead = "", reloadOnChange = true }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><link rel="icon" href="/favicon.ico" type="image/svg+xml">
<style>${BASE_CSS}</style>${extraHead}</head><body>
<header class="top"><div class="top-in">
<a class="brand" href="/">${MARK}<span>proto</span></a>
<nav class="tabs" aria-label="Studio"><a href="/" ${tab === "gallery" ? 'aria-current="page"' : ""}>Prototypes</a><a href="/styles" ${tab === "styles" ? 'aria-current="page"' : ""}>Brand</a></nav>
<span class="ws" title="${esc(ws)}">${esc(ws.replace(process.env.HOME || "\0", "~"))}</span>
</div></header>
<main>${body}<p class="foot">proto ${esc(version)} · by Alt Carbon Design</p></main>
${reloadOnChange ? `<script>(()=>{if(!window.EventSource)return;let t;const es=new EventSource("/__proto/events");es.addEventListener("change",()=>{clearTimeout(t);t=setTimeout(()=>location.reload(),400)});})();</script>` : ""}
</body></html>`;
}

export function galleryPage({ ws, prototypes, version }) {
  const cards = prototypes.map((p) => {
    const latest = p.versions[0];
    const versions = p.versions.map((v) => `<li><span class="v">${esc(v.version)}</span><span class="lab" title="${esc(v.label)}">${esc(v.label)}</span><a href="/p/${esc(p.slug)}@v${v.n}/">View</a><a href="/__proto/zip/${esc(p.slug)}?v=${esc(v.version)}" download>Zip</a></li>`).join("");
    return `<article class="card">
<a class="thumb" href="/p/${esc(p.slug)}/" tabindex="-1" aria-hidden="true"><iframe src="/p/${esc(p.slug)}/?proto-thumb" loading="lazy" title="" tabindex="-1"></iframe></a>
<div class="body">
<a class="title" href="/p/${esc(p.slug)}/">${esc(p.title)}</a>
<div class="meta">${latest ? `<span class="v">${esc(latest.version)}</span><span>saved ${esc(ago(latest.date))}</span>` : `<span>Not saved yet</span>`}${p.unsaved && latest ? `<span class="badge">Unsaved changes</span>` : ""}</div>
<div class="actions"><a class="btn primary" href="/p/${esc(p.slug)}/">Open</a><a class="btn" href="/__proto/zip/${esc(p.slug)}" download aria-disabled="${latest ? "false" : "true"}">Download zip</a></div>
${p.versions.length ? `<details><summary>${p.versions.length} version${p.versions.length === 1 ? "" : "s"}</summary><ul class="versions">${versions}</ul></details>` : ""}
</div></article>`;
  }).join("");

  const body = prototypes.length
    ? `<h1>Prototypes</h1><p class="sub">${prototypes.length} prototype${prototypes.length === 1 ? "" : "s"}. Every saved version stays here.</p><div class="grid">${cards}</div>`
    : `<h1>Prototypes</h1><div class="empty"><strong>No prototypes yet</strong>Ask Claude or Codex for one, for example: <code>make a prototype of a pricing card, three directions</code></div>`;
  return shell({ title: "proto · Prototypes", tab: "gallery", ws, version, body });
}

// --- Brand tab ---

function md(src) {
  // Small Markdown subset: headings, paragraphs, lists, code fences, inline code/bold/italic/links, rules.
  const lines = src.replace(/\r/g, "").split("\n");
  const html = []; let list = null; let para = []; let fence = null;
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  const flush = () => {
    if (para.length) { html.push(`<p>${inline(para.join(" "))}</p>`); para = []; }
    if (list) { html.push(`<${list.type}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.type}>`); list = null; }
  };
  for (const line of lines) {
    if (fence !== null) {
      if (/^```/.test(line)) { html.push(`<pre><code>${esc(fence.join("\n"))}</code></pre>`); fence = null; }
      else fence.push(line);
      continue;
    }
    if (/^```/.test(line)) { flush(); fence = []; continue; }
    if (/^<!--.*-->$/.test(line.trim())) continue;
    let m;
    if ((m = line.match(/^(#{1,4})\s+(.*)/))) { flush(); const n = Math.min(m[1].length + 1, 4); html.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { flush(); html.push("<hr>"); continue; }
    if ((m = line.match(/^\s*[-*]\s+(.*)/))) { if (para.length) flush(); if (!list || list.type !== "ul") { flush(); list = { type: "ul", items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (para.length) flush(); if (!list || list.type !== "ol") { flush(); list = { type: "ol", items: [] }; } list.items.push(m[1]); continue; }
    if (!line.trim()) { flush(); continue; }
    if (list) flush();
    para.push(line.trim());
  }
  if (fence) html.push(`<pre><code>${esc(fence.join("\n"))}</code></pre>`);
  flush();
  return html.join("\n");
}

function tokensFrom(css) {
  const firstRoot = css.match(/:root\s*\{([\s\S]*?)\}/);
  const block = firstRoot ? firstRoot[1] : "";
  const tokens = [];
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens.push({ name: m[1], value: m[2].trim() });
  return tokens;
}

export function stylesPage({ ws, version }) {
  const brandDir = path.join(ws, "brand");
  const brandMd = fs.existsSync(path.join(brandDir, "BRAND.md")) ? fs.readFileSync(path.join(brandDir, "BRAND.md"), "utf8") : "";
  const tokensCss = fs.existsSync(path.join(brandDir, "tokens.css")) ? fs.readFileSync(path.join(brandDir, "tokens.css"), "utf8") : "";
  const tokens = tokensFrom(tokensCss);
  const colors = tokens.filter((t) => t.name.startsWith("--color-"));
  const sizes = tokens.filter((t) => t.name.startsWith("--fs-"));
  const spaces = tokens.filter((t) => t.name.startsWith("--space-"));
  const radii = tokens.filter((t) => t.name.startsWith("--radius-"));

  const extraHead = `<link rel="stylesheet" href="/brand/tokens.css"><style>
.split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:32px;margin-top:28px;align-items:start}
@media (max-width:900px){.split{grid-template-columns:1fr}}
.panel{background:var(--p-surface);border:1px solid var(--p-line);border-radius:var(--p-r);padding:24px;box-shadow:var(--p-shadow)}
.panel:not(.doc)>h2{font-size:13px;font-weight:600;color:var(--p-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:14px}
.panel+.panel{margin-top:20px}.doc>h2:first-child{font-size:22px}
.doc h2{font-size:18px;font-weight:600;letter-spacing:-.01em;margin:24px 0 8px}.doc h2:first-child{margin-top:0}
.doc h3{font-size:15px;margin:18px 0 6px}.doc h4{font-size:14px;margin:14px 0 4px}
.doc p,.doc ul,.doc ol,.doc pre{margin-bottom:10px}.doc ul,.doc ol{padding-left:20px}
.doc code{font:12.5px/1.5 var(--p-mono);background:var(--p-bg);padding:1px 5px;border-radius:5px}
.doc pre{background:var(--p-bg);padding:12px;border-radius:8px;overflow:auto}.doc pre code{background:none;padding:0}
.doc hr{border:0;border-top:1px solid var(--p-line);margin:18px 0}
.swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px}
.sw{border:1px solid var(--p-line);border-radius:10px;overflow:hidden;font-size:12px}
.sw i{display:block;height:56px;border-bottom:1px solid var(--p-line)}
.sw div{padding:8px 10px;display:flex;flex-direction:column;gap:2px}.sw b{font-weight:500}.sw span{color:var(--p-muted);font-family:var(--p-mono);font-size:11px}
.ramp div{display:flex;align-items:baseline;gap:16px;padding:6px 0;border-top:1px solid var(--p-line)}.ramp div:first-child{border-top:0}
.ramp code{flex:none;width:110px;color:var(--p-muted);font:11px var(--p-mono)}
.ramp span{font-family:var(--font-text,inherit);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bars div{display:flex;align-items:center;gap:12px;padding:4px 0;font:11px var(--p-mono);color:var(--p-muted)}
.bars i{display:block;height:10px;background:var(--color-accent,var(--p-text));border-radius:2px;flex:none}
.radii{display:flex;flex-wrap:wrap;gap:14px}.radii div{display:flex;flex-direction:column;align-items:center;gap:6px;font:11px var(--p-mono);color:var(--p-muted)}
.radii i{width:56px;height:56px;border:1.5px solid var(--p-text);display:block}
.hint{color:var(--p-muted);font-size:13px;margin-top:6px}
</style>`;

  const swatches = colors.map((c) => `<div class="sw"><i style="background:var(${esc(c.name)})"></i><div><b>${esc(c.name.replace("--color-", ""))}</b><span data-token="${esc(c.name)}">${esc(c.value)}</span></div></div>`).join("");
  const ramp = sizes.map((s) => `<div><code>${esc(s.name)} ${esc(s.value)}</code><span style="font-size:var(${esc(s.name)})">The quick brown fox</span></div>`).join("");
  const bars = spaces.map((s) => `<div><i style="width:var(${esc(s.name)})"></i>${esc(s.name)} ${esc(s.value)}</div>`).join("");
  const rads = radii.map((r) => `<div><i style="border-radius:var(${esc(r.name)})"></i>${esc(r.name.replace("--radius-", ""))}</div>`).join("");

  const body = `<h1>Brand</h1><p class="sub">Every prototype in this workspace follows these. To change them, ask your AI: <em>“use the brand from &lt;website or repo&gt;”</em>.</p>
<div class="split">
<section class="panel doc" aria-label="Brand guide">${brandMd ? md(brandMd) : "<p>No brand guide yet.</p>"}</section>
<div>
${colors.length ? `<section class="panel"><h2>Colour</h2><div class="swatches">${swatches}</div><p class="hint">Showing the values for your system's current light or dark mode.</p></section>` : ""}
${sizes.length ? `<section class="panel"><h2>Type</h2><div class="ramp">${ramp}</div></section>` : ""}
${spaces.length ? `<section class="panel"><h2>Space</h2><div class="bars">${bars}</div></section>` : ""}
${radii.length ? `<section class="panel"><h2>Radius</h2><div class="radii">${rads}</div></section>` : ""}
</div></div>`;
  const live = `<script>for(const el of document.querySelectorAll("[data-token]")){const v=getComputedStyle(document.documentElement).getPropertyValue(el.dataset.token).trim();if(v)el.textContent=v;}</script>`;
  return shell({ title: "proto · Brand", tab: "styles", ws, version, body: body + live, extraHead });
}

export function notFoundPage() {
  return `<!doctype html><meta charset="utf-8"><title>Not found · proto</title><style>${BASE_CSS}</style><main><h1>Not found</h1><p class="sub"><a href="/">Back to all prototypes</a></p></main>`;
}
