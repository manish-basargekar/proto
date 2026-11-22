// Headless browser for `proto check` and `proto shots`: drives an installed
// Chrome, Edge, Brave or Chromium over the DevTools protocol. No dependencies;
// needs Node 22+ (built-in WebSocket). Returns null when no browser is usable.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const CANDIDATES = {
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
  ],
  linux: ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge", "/usr/bin/brave-browser"],
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
  ],
};

export function findBrowser() {
  if (process.env.PROTO_BROWSER && fs.existsSync(process.env.PROTO_BROWSER)) return process.env.PROTO_BROWSER;
  return (CANDIDATES[process.platform] || []).find((p) => fs.existsSync(p)) || null;
}

export async function launch() {
  const exe = findBrowser();
  if (!exe) return { error: "no Chrome, Edge, Brave or Chromium found (set PROTO_BROWSER to one)" };
  if (typeof WebSocket === "undefined") return { error: `Node ${process.versions.node} has no built-in WebSocket; Node 22+ runs the browser checks` };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "proto-browser-"));
  const child = spawn(exe, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check",
    "--hide-scrollbars", "--mute-audio", "--disable-extensions", "--force-color-profile=srgb", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });

  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const t = setTimeout(() => reject(new Error("browser didn't start")), 15000);
    child.stderr.on("data", (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); resolve(m[1]); }
    });
    child.on("exit", () => { clearTimeout(t); reject(new Error("browser exited")); });
  }).catch((e) => ({ error: e.message }));
  if (wsUrl.error) { child.kill(); return wsUrl; }

  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("couldn't connect to browser")); });
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else for (const l of listeners) l(msg);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) }));
  });

  async function newPage() {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    const problems = [];
    const handler = (msg) => {
      if (msg.sessionId !== sessionId) return;
      const p = msg.params || {};
      if (msg.method === "Runtime.exceptionThrown") problems.push("Script error: " + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "").split("\n")[0]);
      if (msg.method === "Runtime.consoleAPICalled" && p.type === "error") problems.push("Console error: " + (p.args || []).map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
      if (msg.method === "Log.entryAdded" && p.entry?.level === "error" && p.entry.source !== "javascript") problems.push((p.entry.text || "Error") + (p.entry.url ? " " + p.entry.url : ""));
    };
    listeners.add(handler);
    await s("Page.enable"); await s("Runtime.enable"); await s("Log.enable");
    return {
      problems,
      async size(width, height) {
        await s("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
      },
      async goto(url) {
        const loaded = new Promise((resolve) => {
          const l = (msg) => { if (msg.sessionId === sessionId && msg.method === "Page.loadEventFired") { listeners.delete(l); resolve(); } };
          listeners.add(l);
          setTimeout(() => { listeners.delete(l); resolve(); }, 15000);
        });
        await s("Page.navigate", { url });
        await loaded;
        await this.eval("document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 250)))");
      },
      async eval(expression) {
        const r = await s("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      },
      async shot(file, fullPage = true) {
        await this.eval("document.getAnimations().forEach((a) => { try { a.finish(); } catch {} })");
        const dims = await this.eval("({ w: document.documentElement.clientWidth, h: Math.min(document.documentElement.scrollHeight, 6000) })");
        const r = await s("Page.captureScreenshot", fullPage
          ? { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: dims.w, height: dims.h, scale: 1 } }
          : { format: "png" });
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(r.data, "base64"));
        return file;
      },
      async png() {
        await this.eval("document.getAnimations().forEach((a) => { try { a.finish(); } catch {} })");
        const r = await s("Page.captureScreenshot", { format: "png" });
        return Buffer.from(r.data, "base64");
      },
      close() { listeners.delete(handler); return send("Target.closeTarget", { targetId }).catch(() => {}); },
    };
  }

  return {
    newPage,
    async close() { try { ws.close(); } catch {} child.kill(); setTimeout(() => fs.rmSync(dir, { recursive: true, force: true }), 500); },
  };
}

// Runs inside the page (at phone width) and returns what failed.
export const PAGE_CHECKS = String.raw`(() => {
  const out = [];
  const add = (rule, msg) => out.push({ rule, msg });
  const describe = (el) => {
    const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return "<" + el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + ">" + (t ? " \"" + t + "\"" : "");
  };
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) {
    const wide = [...document.body.querySelectorAll("*")].filter((el) => visible(el) && el.getBoundingClientRect().right > de.clientWidth + 1 && !el.closest("[data-scroll-x]")).slice(0, 3);
    add("overflow", "Sideways scroll at " + de.clientWidth + "px (page is " + de.scrollWidth + "px wide)" + (wide.length ? ": " + wide.map(describe).join(", ") : ""));
  }
  const opts = [...document.querySelectorAll("[data-option]")];
  const cur = window.proto && window.proto.option;
  const active = opts.find((el) => el.dataset.option === cur);
  if (active && (!visible(active) || !(active.textContent.trim() || active.querySelector("img,svg,canvas,video")))) add("render", "Option " + cur + " renders empty");
  for (const el of document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=tab], [role=checkbox]")) {
    if (!visible(el)) continue;
    const name = (el.getAttribute("aria-label") || "").trim() || (el.getAttribute("aria-labelledby") ? "x" : "") || (el.labels && el.labels.length ? "x" : "") || (el.getAttribute("title") || "").trim() || (el.textContent || "").trim() || (el.getAttribute("alt") || "") || (el.querySelector("img[alt]:not([alt=''])") ? "x" : "") || (el.tagName === "INPUT" && /^(submit|button|reset)$/.test(el.type) ? el.value : "");
    if (!name) add("a11y-name", describe(el) + " has no accessible name (add a label or aria-label)");
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/^(checkbox|radio|range|color|file)$/.test(el.type) && parseFloat(getComputedStyle(el).fontSize) < 16) add("a11y-input", describe(el) + " text is under 16px (phones zoom in)");
  }
  for (const img of document.querySelectorAll("img")) if (!img.hasAttribute("alt")) add("a11y-alt", "Image without alt: " + (img.getAttribute("src") || "").slice(0, 60));
  let last = 0;
  for (const h of document.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
    if (!visible(h)) continue;
    const n = +h.tagName[1];
    if (last && n > last + 1) { add("a11y-headings", "Heading jumps from h" + last + " to h" + n + ": " + describe(h)); break; }
    last = n;
  }
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (el) => {
    let layers = [];
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== "none") return null;
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let base = { r: 255, g: 255, b: 255 };
    for (const c of layers.reverse()) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) };
    return base;
  };
  let fails = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode() && fails < 4) {
    const el = walker.currentNode.parentElement;
    if (!el || seen.has(el) || !walker.currentNode.textContent.trim() || !visible(el) || el.closest("svg,[aria-hidden=true]")) continue;
    seen.add(el);
    const s = getComputedStyle(el);
    if (+s.opacity === 0) continue;
    const fg = parse(s.color); const bg = bgOf(el);
    if (!fg || !bg) continue;
    const a = fg.a; const mix = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
    const L1 = lum(mix), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(s.fontSize); const bold = +s.fontWeight >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (ratio < need) { fails++; add("contrast", describe(el) + " contrast " + ratio.toFixed(2) + ":1, needs " + need + ":1"); }
  }
  return out;
})()`;
