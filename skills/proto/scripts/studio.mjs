// Helpers for the studio's data endpoints. The pages themselves are plain files
// in ../studio/ (HTML, CSS, JS) so they can be read and edited directly.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 18 18"><rect x="1.5" y="1.5" width="15" height="15" rx="4" fill="#fff" stroke="#1a1a19" stroke-width="1.6"/><rect x="5" y="5" width="8" height="8" rx="2" fill="#1a1a19"/></svg>`;

export function md(src) {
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

export function tokensFrom(css) {
  const firstRoot = css.match(/:root\s*\{([\s\S]*?)\}/);
  const block = firstRoot ? firstRoot[1] : "";
  const tokens = [];
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens.push({ name: m[1], value: m[2].trim() });
  return tokens;
}
