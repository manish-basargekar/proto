// proto studio: live updates from the server ("change", "versions", "goto", "open", "error").
// Every tab shares one connection through events-worker.js; without SharedWorker, each tab opens its own.
(() => {
  const handlers = {};
  const fire = (type, data) => { for (const fn of handlers[type] || []) fn(data); };
  window.protoEvents = { on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); } };

  // goto: `proto open` asks open tabs to show a page instead of opening a new one. A tab already on that
  // prototype keeps it; otherwise the tab used last goes there. The server lets only the first claim win.
  const tabId = Math.random().toString(36).slice(2);
  const LS = (v) => { try { if (v === undefined) return localStorage.getItem("proto:active-tab"); if (v === null) localStorage.removeItem("proto:active-tab"); else localStorage.setItem("proto:active-tab", v); } catch {} };
  const mark = () => LS(tabId);
  if (document.visibilityState === "visible") mark();
  addEventListener("focus", mark);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") mark(); });
  addEventListener("pagehide", () => { if (LS() === tabId) LS(null); });
  window.protoEvents.on("goto", async (raw) => {
    let d; try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { return; }
    const here = location.pathname.replace(/\/$/, "") || "/", want = d.path;
    // Already showing it: the page itself, or one of its options at the latest version (/p/slug/b).
    const there = here === want || (want.startsWith("/p/") && new RegExp(`^${want}/[a-z]$`).test(here));
    if (!there && LS() !== tabId) return;
    if (!there) await new Promise((r) => setTimeout(r, 150)); // a tab already there wins
    const r = await fetch(`/__proto/api/claim/${d.id}`, { method: "POST" }).then((x) => x.json()).catch(() => ({ won: false }));
    if (!r.won) return;
    if (!there) { location.href = want; return; }
    // Same page: mark the tab so it's easy to spot until it's looked at
    const t = document.title; document.title = "● " + t;
    const back = () => { document.title = t; removeEventListener("focus", back); };
    addEventListener("focus", back); setTimeout(back, 8000);
  });

  if (window.SharedWorker) {
    try {
      const { port } = new SharedWorker("/__proto/studio/events-worker.js", { name: "proto-events" });
      port.onmessage = (e) => fire(e.data.type, e.data.data);
      port.start();
      port.postMessage("hi");
      addEventListener("pagehide", () => port.postMessage("bye"));
      addEventListener("pageshow", (e) => { if (e.persisted) port.postMessage("hi"); });
      return;
    } catch { /* fall through */ }
  }
  if (!window.EventSource) return;
  const es = new EventSource("/__proto/events");
  for (const type of ["change", "versions", "goto", "comments"]) es.addEventListener(type, (e) => fire(type, e.data));
  es.onopen = () => fire("open");
  es.onerror = () => fire("error");
})();
