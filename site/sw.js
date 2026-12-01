// The homepage's live demo: stands in for proto's local studio server, in the browser.
// Serves the studio as saved by build.mjs (demo/manifest.json), and answers what the server would:
// comments, sketches and Tune values are kept in this browser (Cache Storage), never sent anywhere.
// Only requests from the demo's frames are answered; the homepage itself loads as normal.
const STORE = "proto-demo-data";
let manifest = null;
const getManifest = async () => manifest || (manifest = await (await fetch("/demo/manifest.json", { cache: "no-cache" })).json());

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const text = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
async function read(key, fallback) {
  const r = await (await caches.open(STORE)).match("/__demo/" + key);
  return r ? r.json() : fallback;
}
async function write(key, value) {
  await (await caches.open(STORE)).put("/__demo/" + key, new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } }));
}
async function file(entry, extra = {}) {
  const res = await fetch("/demo/" + entry.file);
  if (!res.ok) return text("Not in the demo.", 404);
  return new Response(res.body, { headers: { "content-type": entry.type, ...extra } });
}

// Which requests are the demo's: the studio's own paths, and the gallery and Brand pages inside a frame.
function demoPath(req, url) {
  if (url.origin !== location.origin) return null;
  const p = url.pathname;
  if (/^\/(__proto|p|f|brand)\//.test(p)) return p;
  if (p === "/favicon.ico") return p;
  if (req.destination === "iframe" && (p === "/" || p === "/index.html")) return "/__gallery";
  if (req.destination === "iframe" && (p === "/styles" || p === "/styles/")) return "/styles";
  return null;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const p = demoPath(e.request, url);
  if (p) e.respondWith(answer(e.request, url, p).catch((err) => text("The demo couldn't answer: " + err.message, 500)));
});

async function answer(req, url, p) {
  const m = await getManifest(), slug = m.slug;

  // Live updates: nothing changes in the demo, but the studio says "stopped" if the connection drops for 3s.
  // Keep it open with a quiet ping; if the browser stops this worker, the studio reconnects within a second.
  if (p === "/__proto/events") {
    const enc = new TextEncoder(); let timer;
    const body = new ReadableStream({
      start(c) { c.enqueue(enc.encode("retry: 1000\n\n")); timer = setInterval(() => { try { c.enqueue(enc.encode(": ping\n\n")); } catch { clearInterval(timer); } }, 15000); },
      cancel() { clearInterval(timer); },
    });
    return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
  }

  // Comments: add, delete, reopen; kept in this browser.
  if (p === `/__proto/api/comments/${slug}`) {
    const list = await read("comments", []);
    if (req.method !== "POST") return json(list);
    const body = await req.json();
    if (body.action === "add") {
      const note = String(body.note || "").trim().slice(0, 4000);
      if (!note || !body.selector) return json({ error: "A comment needs a note and an element." }, 400);
      const c = {
        n: Math.max(0, ...list.map((x) => x.n)) + 1, option: body.option || null, version: body.version || null, latest: !!body.latest,
        selector: String(body.selector).slice(0, 800), label: String(body.label || "").slice(0, 160), html: String(body.html || "").slice(0, 400),
        at: body.at || null, frame: body.frame || { w: 1280, h: 800 }, kind: body.kind === "new" ? "new" : "fix", note, status: "open",
        created: new Date().toISOString(), shot: null,
      };
      list.push(c); await write("comments", list);
      return json(c);
    }
    const c = list.find((x) => x.n === +body.n);
    if (!c) return json({ error: "No such comment." }, 404);
    if (body.action === "delete") list.splice(list.indexOf(c), 1);
    else if (body.action === "reopen") { c.status = "open"; c.reopened = new Date().toISOString(); }
    else return json({ error: "Unknown action." }, 400);
    await write("comments", list);
    return json(c);
  }

  // Sketches: saved, listed and opened from this browser.
  if (p === `/__proto/api/sketch/${slug}` && req.method === "POST") {
    const body = await req.json();
    const clean = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    const name = clean(body.name) || "sketch", from = clean(body.from);
    const list = (await read("sketches", [])).filter((s) => s.name !== name && s.name !== from);
    list.unshift({ name, address: body.address || null, updated: new Date().toISOString() });
    await write("sketches", list);
    await write("sketch-" + name, { scene: { ...body.scene, proto: { address: body.address || null } }, png: body.png || null });
    return json({ name });
  }
  if (p === `/__proto/api/sketches/${slug}`) return json(await read("sketches", []));
  const sk = p.match(new RegExp(`^/f/${slug}/sketches/([a-z0-9-]+)\\.(excalidraw|png)$`));
  if (sk) {
    const s = await read("sketch-" + sk[1], null);
    if (!s) return text("Not found", 404);
    if (sk[2] === "excalidraw") return json(s.scene);
    const bytes = Uint8Array.from(atob(String(s.png).replace(/^data:image\/png;base64,/, "")), (ch) => ch.charCodeAt(0));
    return new Response(bytes, { headers: { "content-type": "image/png" } });
  }

  // Tune: the panel keeps its own values; the server would write tune.json.
  if (p === `/__proto/api/tune/${slug}`) { if (req.method === "POST") await write("tune", await req.json()); return json({}); }
  // Mark up: the saved screenshot of the version and option on screen.
  if (p === `/__proto/api/capture/${slug}`) {
    const v = url.searchParams.get("v") || m.latest, o = (url.searchParams.get("o") || "").toLowerCase();
    const shot = m.captures[`${v}:${o}`] || m.captures[`${v}:${(m.options[v] || [])[0] || ""}`] || m.captures[`${v}:`];
    return shot ? file(shot) : text("No screenshot of that view in the demo.", 404);
  }
  // Zip: the real export of each saved version.
  if (p === `/__proto/zip/${slug}`) {
    const v = url.searchParams.get("v") || m.latest, zip = m.zips[v];
    return zip ? file(zip, { "content-disposition": `attachment; filename="${slug}-${v}.zip"` }) : text("No such version.", 404);
  }
  if (p === `/__proto/api/save/${slug}`) return json({ error: "Every version in the demo is already saved." }, 409);
  if (p === `/__proto/api/share/${slug}`) return json({ error: "Share links are off in the demo." }, 409);
  if (p.startsWith("/__proto/api/goto") || p.startsWith("/__proto/api/claim/")) return json({ won: false, reused: false });

  // The studio page for any address of the prototype (/p/pricing/v2/b), with the version and option in its
  // state, as the server writes them.
  const at = p.match(new RegExp(`^/p/${slug}(?:/(v\\d+))?(?:/([a-z0-9]+))?/?$`, "i"));
  if (at) {
    const res = await file(m.files[`/p/${slug}`]);
    const version = at[1] && m.zips[at[1].toLowerCase()] ? at[1].toLowerCase() : null, option = at[2] ? at[2].toUpperCase() : null;
    const html = (await res.text()).replace('"version":null,"option":null', `"version":${JSON.stringify(version)},"option":${JSON.stringify(option)}`);
    return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
  }
  // Everything else is a saved file; a folder means its index.html.
  const key = p.endsWith("/index.html") ? p.slice(0, -"index.html".length) : p;
  const entry = m.files[key] || m.files[key + "/"];
  return entry ? file(entry) : text("Not in the demo.", 404);
}
