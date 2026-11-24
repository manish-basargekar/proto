// `proto check` and `proto shots`. File checks run anywhere; browser checks and
// screenshots need an installed Chromium-family browser (browser.mjs).

import fs from "node:fs";
import path from "node:path";
import { launch, PAGE_CHECKS } from "./browser.mjs";

const RULES = ["brief", "options", "tune", "tokens", "content", "a11y-lang", "a11y-viewport", "a11y-alt", "a11y-name", "a11y-input",
  "a11y-headings", "motion", "console", "overflow", "contrast", "render"];

function filesOf(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith(".") || e.name === "vendor" || e.name === "node_modules") continue;
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full); else out.push(full);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return out;
}

function ignored(html) {
  const set = new Set();
  for (const m of html.matchAll(/<!--\s*proto-check-ignore:\s*([a-z0-9-]+)/gi)) set.add(m[1].toLowerCase());
  return set;
}

const stripVars = (v) => { let prev; do { prev = v; v = v.replace(/var\([^()]*\)/g, ""); } while (v !== prev); return v; };
const COLOR_PROPS = /^(color|background|background-color|border|border-(top|right|bottom|left)|border(-(top|right|bottom|left))?-color|outline|outline-color|fill|stroke|box-shadow|text-shadow|text-decoration-color|caret-color|accent-color|column-rule-color)$/;
const SIZE_PROPS = /^(font-size|margin(-(top|right|bottom|left|inline|block)(-(start|end))?)?|padding(-(top|right|bottom|left|inline|block)(-(start|end))?)?|gap|row-gap|column-gap|border-radius|border-(top|bottom)-(left|right)-radius|line-height)$/;
const TIME_PROPS = /^(transition|transition-duration|transition-delay|animation|animation-duration|animation-delay)$/;
const COLOR_LIT = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch)\(/i;

function lintCss(css, where, add) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let n = 0;
  for (const m of css.matchAll(/(?:^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+)/gi)) {
    const prop = m[1].toLowerCase(); const raw = m[2].trim(); const v = stripVars(raw);
    if (prop.startsWith("--")) continue;
    if (n > 12) break;
    if (COLOR_PROPS.test(prop) && COLOR_LIT.test(v)) { add("tokens", `${where}: ${prop}: ${raw} (use a --color-* token)`); n++; }
    if (SIZE_PROPS.test(prop)) {
      for (const u of v.matchAll(/(\d*\.?\d+)(px|rem)\b/g)) {
        const px = u[2] === "rem" ? +u[1] * 16 : +u[1];
        if (px > 3) { add("tokens", `${where}: ${prop}: ${raw} (use a --space-*, --fs-* or --radius-* token)`); n++; break; }
      }
    }
    if (TIME_PROPS.test(prop) && /(^|[\s,(])(\d*\.?\d*[1-9]\d*)(ms|s)\b/.test(v)) { add("tokens", `${where}: ${prop}: ${raw} (use --dur-* tokens)`); n++; }
    if ((prop === "transition" || prop === "transition-property") && /(^|[\s,])all\b/.test(v)) add("motion", `${where}: ${prop}: ${raw} (name the properties; never transition all)`);
    if (/^(transition|transition-timing-function|animation|animation-timing-function)$/.test(prop) && /\bease-in\b(?!-)/.test(v)) add("motion", `${where}: ${prop}: ${raw} (ease-in feels sluggish; use var(--ease-out))`);
  }
}

export function fileChecks(ws, slug) {
  const dir = path.join(ws, "prototypes", slug);
  const found = [];
  const add = (rule, msg) => found.push({ rule, msg });
  const index = path.join(dir, "index.html");
  const html = fs.existsSync(index) ? fs.readFileSync(index, "utf8") : "";
  if (!html) add("render", "prototypes/" + slug + "/index.html is missing");

  const brief = path.join(dir, "BRIEF.md");
  const briefText = fs.existsSync(brief) ? fs.readFileSync(brief, "utf8").replace(/^#.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\s+/g, " ").trim() : "";
  if (briefText.length < 60) add("brief", "BRIEF.md is missing or empty. Write the agreed brief before building (references/brief.md).");

  if (/data-variant=/.test(html)) add("options", "Options use data-variant. Use data-option, data-name and data-note (references/explore.md).");
  for (const m of html.matchAll(/<[a-z][^>]*\sdata-option="([^"]*)"[^>]*>/gi)) {
    const tag = m[0];
    if (!/\sdata-name="[^"]+"/.test(tag) && !["Now", "Live"].includes(m[1])) add("options", `Option ${m[1]} has no data-name`);
    if (!/\sdata-note="[^"]+"/.test(tag)) add("options", `Option ${m[1]} has no data-note (what it is, when it wins, its cost)`);
  }
  const tune = html.match(/<script[^>]*id="proto-tune"[^>]*>([\s\S]*?)<\/script>/i);
  if (tune) { try { JSON.parse(tune[1]); } catch (e) { add("tune", "The proto-tune block isn't valid JSON: " + e.message); } }

  if (html && !/<html[^>]*\slang="[^"]+"/i.test(html)) add("a11y-lang", "<html> has no lang attribute");
  if (html && !/<meta[^>]*name="viewport"/i.test(html)) add("a11y-viewport", "No viewport meta tag");

  for (const f of filesOf(dir)) {
    const rel = path.relative(dir, f);
    if (/\.html?$/.test(f)) {
      const text = fs.readFileSync(f, "utf8");
      for (const s of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) lintCss(s[1], rel, add);
      for (const s of text.matchAll(/\sstyle="([^"]*)"/gi)) lintCss("x{" + s[1] + "}", rel + " (inline style)", add);
      const lorem = text.match(/lorem ipsum|dolor sit amet|\bItem [0-9]\b|Title here|Your text here|John Doe|Jane Doe|placeholder\.com|placehold\.co|picsum\.photos|dummyimage\.com/i);
      if (lorem) add("content", `${rel}: placeholder content "${lorem[0]}". Use real, plausible content.`);
      for (const img of text.matchAll(/<img\b[^>]*>/gi)) if (!/\salt=/.test(img[0])) add("a11y-alt", `${rel}: <img> without alt`);
    } else if (/\.css$/.test(f)) lintCss(fs.readFileSync(f, "utf8"), rel, add);
  }
  const skip = ignored(html);
  return found.filter((x) => !skip.has(x.rule));
}

function dedupe(list) {
  const seen = new Set();
  return list.filter((x) => { const k = x.rule + x.msg; if (seen.has(k)) return false; seen.add(k); return true; });
}

export async function browserChecks(ws, slug, baseUrl) {
  const b = await launch();
  if (b.error) return { skipped: b.error, found: [] };
  const found = [];
  try {
    const page = await b.newPage();
    await page.size(390, 844);
    await page.goto(`${baseUrl}/f/${slug}/?proto-bare`);
    const meta = await page.eval("({ options: (window.proto && window.proto.options || []).map((o) => o.key), worst: !!(window.proto && window.proto.hasWorst) })");
    for (const key of meta.options.length ? meta.options : [null]) {
      for (const set of meta.worst ? ["demo", "worst"] : ["demo"]) {
        await page.goto(`${baseUrl}/f/${slug}/?proto-bare` + (key ? `&o=${encodeURIComponent(key.toLowerCase())}` : ""));
        if (set === "worst") await page.eval(`window.proto.setData("worst"); new Promise((r) => setTimeout(r, 200))`);
        const res = await page.eval(PAGE_CHECKS);
        const where = [key && `Option ${key}`, "390px", set === "worst" && "worst-case data"].filter(Boolean).join(", ");
        for (const r of res) found.push({ rule: r.rule, msg: where + ": " + r.msg });
      }
    }
    await page.size(1440, 900);
    await page.goto(`${baseUrl}/f/${slug}/?proto-bare`);
    for (const p of page.problems) found.push({ rule: "console", msg: p });
    await page.close();
  } finally { await b.close(); }
  const html = fs.readFileSync(path.join(ws, "prototypes", slug, "index.html"), "utf8");
  const skip = ignored(html);
  return { found: dedupe(found).filter((x) => !skip.has(x.rule)) };
}

export async function shots(ws, slug, baseUrl, { themes = [], version = null } = {}) {
  const b = await launch();
  if (b.error) return { error: b.error, files: [] };
  const files = [];
  const outDir = path.join(ws, ".proto", "shots", slug, version || "latest");
  fs.rmSync(outDir, { recursive: true, force: true });
  const frame = (version ? `${baseUrl}/f/${slug}@${version}/` : `${baseUrl}/f/${slug}/`) + "?proto-bare";
  try {
    const page = await b.newPage();
    await page.size(1440, 900);
    await page.goto(frame);
    const meta = await page.eval("({ options: (window.proto && window.proto.options || []).map((o) => o.key), worst: !!(window.proto && window.proto.hasWorst) })");
    const opts = meta.options.length ? meta.options : [null];
    const sets = meta.worst ? ["demo", "worst"] : ["demo"];
    const themeList = themes.length > 1 ? themes : [null];
    for (const [w, h, label] of [[1440, 900, "desktop"], [390, 844, "phone"]]) {
      await page.size(w, h);
      for (const key of opts) {
        for (const theme of themeList) {
          for (const set of sets) {
            await page.goto(frame + (key ? `&o=${encodeURIComponent(key.toLowerCase())}` : ""));
            if (theme) await page.eval(`window.proto && window.proto.theme(${JSON.stringify(theme)})`);
            if (set === "worst") await page.eval(`window.proto && window.proto.setData("worst")`);
            if (theme || set === "worst") await page.eval("new Promise((r) => setTimeout(r, 200))");
            const name = [key || "page", label, theme && theme.toLowerCase().replace(/[^a-z0-9]+/g, "-"), set === "worst" && "worst"].filter(Boolean).join("-") + ".png";
            files.push(await page.shot(path.join(outDir, name)));
          }
        }
      }
    }
    await page.close();
  } finally { await b.close(); }
  return { files };
}

export { RULES };
