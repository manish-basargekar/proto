/* proto runtime: the chrome around a prototype.
   Injected by the proto server (and inlined into zip exports); prototypes never
   include it themselves. Everything lives in a shadow root so it can't touch the
   prototype's styles, and the prototype can't touch it.

   Config (set before this script runs): window.__PROTO__ = {
     mode: "serve" | "zip",
     gallery: "/",            // serve only: link back to all prototypes
     version: "v2" | null,    // serve only: set when viewing a saved version
     latest: "/p/slug/",      // serve only: the working copy
     events: "/__proto/events", slug: "slug"
   }

   Features:
   - Variant picker: 2+ elements with [data-variant="Name"] get a pill to flip
     between them (keys 1-9, left/right arrows). Choice kept in ?v= and per page.
   - Replay (R): restarts the active variant's CSS animations and fires
     `proto:replay` on window for scripted motion.
   - Serve mode: a link back to the gallery, a banner on old versions, live reload. */
(() => {
  if (window.__protoRuntime) return;
  window.__protoRuntime = true;
  const cfg = Object.assign({ mode: "zip" }, window.__PROTO__ || {});

  const css = `
  :host{all:initial}
  .bar{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;
    display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;
    background:rgba(16,16,18,.84);-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4);
    box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 8px 24px rgba(0,0,0,.24),0 2px 6px rgba(0,0,0,.12);
    font:500 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;
    color:rgba(255,255,255,.62);user-select:none;-webkit-user-select:none;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}
  .bar::-webkit-scrollbar{display:none}
  button,a{all:unset;box-sizing:border-box;cursor:pointer;height:28px;padding:0 12px;border-radius:999px;
    display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:inherit;transition:color .15s ease,background-color .15s ease}
  @media (hover:hover){button:hover,a:hover{color:#fff}}
  button:focus-visible,a:focus-visible{outline:2px solid rgba(255,255,255,.7);outline-offset:1px}
  [aria-current="true"]{color:#fff;background:rgba(255,255,255,.14)}
  .icon{padding:0 9px}
  .sep{width:1px;height:16px;background:rgba(255,255,255,.14);margin:0 4px;flex:none}
  kbd{font:inherit;font-size:11px;opacity:.5}
  .banner{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;
    padding:8px 8px 8px 14px;border-radius:999px;display:flex;align-items:center;gap:10px;
    background:#fff6d6;color:#3d3000;box-shadow:0 0 0 1px rgba(61,48,0,.15),0 6px 18px rgba(0,0,0,.12);
    font:500 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
  .banner a{height:24px;padding:0 10px;background:#3d3000;color:#fff6d6}
  @media (prefers-reduced-motion:reduce){button,a{transition:none}}`;

  function mount() {
    const variants = [...document.querySelectorAll("[data-variant]")];
    const hasPicker = variants.length > 1;
    const serve = cfg.mode === "serve";
    if (!hasPicker && !serve) return;

    const host = document.createElement("proto-chrome");
    host.setAttribute("aria-label", "Prototype controls");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${css}</style>`;
    const bar = document.createElement("nav");
    bar.className = "bar";
    bar.setAttribute("aria-label", "Prototype controls");
    root.append(bar);

    if (serve && cfg.gallery) {
      const home = document.createElement("a");
      home.className = "icon";
      home.href = cfg.gallery;
      home.title = "All prototypes";
      home.setAttribute("aria-label", "All prototypes");
      home.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="5" height="5" rx="1.2"/><rect x="8" y="1" width="5" height="5" rx="1.2"/><rect x="1" y="8" width="5" height="5" rx="1.2"/><rect x="8" y="8" width="5" height="5" rx="1.2"/></svg>`;
      bar.append(home);
    }

    let active = 0;
    const buttons = [];
    if (hasPicker) {
      if (bar.childElementCount) bar.append(Object.assign(document.createElement("span"), { className: "sep" }));
      const key = "proto:variant:" + location.pathname;
      const names = variants.map((el, i) => el.dataset.variant || `Variant ${i + 1}`);
      const fromUrl = new URLSearchParams(location.search).get("v");
      let saved = null;
      try { saved = localStorage.getItem(key); } catch {}
      const want = (fromUrl || saved || "").toLowerCase();
      const found = names.findIndex((n) => n.toLowerCase() === want);
      active = found >= 0 ? found : 0;

      names.forEach((name, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = name;
        b.title = `${name} (${i + 1})`;
        b.addEventListener("click", () => select(i));
        buttons.push(b);
        bar.append(b);
      });

      const select = (i, opts = {}) => {
        active = (i + variants.length) % variants.length;
        variants.forEach((el, j) => { el.hidden = j !== active; });
        buttons.forEach((b, j) => b.setAttribute("aria-current", String(j === active)));
        const url = new URL(location.href);
        url.searchParams.set("v", names[active].toLowerCase());
        history.replaceState(history.state, "", url);
        try { localStorage.setItem(key, names[active]); } catch {}
        if (!opts.silent) window.dispatchEvent(new CustomEvent("proto:variant", { detail: { name: names[active], index: active } }));
      };
      select(active, { silent: true });

      const replay = () => {
        const el = variants[active];
        const clone = el.cloneNode(true);
        el.replaceWith(clone);
        variants[active] = clone;
        window.dispatchEvent(new CustomEvent("proto:replay", { detail: { name: names[active], el: clone } }));
      };
      bar.append(Object.assign(document.createElement("span"), { className: "sep" }));
      const r = document.createElement("button");
      r.type = "button";
      r.className = "icon";
      r.title = "Replay (R)";
      r.setAttribute("aria-label", "Replay animation (R)");
      r.textContent = "↻";
      r.addEventListener("click", replay);
      bar.append(r);

      window.addEventListener("keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        if (e.key >= "1" && e.key <= "9" && +e.key <= variants.length) { select(+e.key - 1); e.preventDefault(); }
        else if (e.key === "ArrowRight") { select(active + 1); e.preventDefault(); }
        else if (e.key === "ArrowLeft") { select(active - 1); e.preventDefault(); }
        else if (e.key === "r" || e.key === "R") replay();
      });
    }

    if (serve && cfg.version) {
      const banner = document.createElement("div");
      banner.className = "banner";
      banner.setAttribute("role", "status");
      banner.innerHTML = `<span>Viewing saved version ${cfg.version}</span>`;
      const back = document.createElement("a");
      back.href = cfg.latest || "./";
      back.textContent = "Back to latest";
      banner.append(back);
      root.append(banner);
    }

    if (bar.childElementCount) document.body.append(host);
  }

  function liveReload() {
    if (cfg.mode !== "serve" || cfg.version || !cfg.events || !window.EventSource) return;
    const es = new EventSource(cfg.events);
    es.addEventListener("change", (e) => {
      let d = {};
      try { d = JSON.parse(e.data); } catch {}
      if (!d.path || d.path.startsWith("brand/") || d.path.startsWith(`prototypes/${cfg.slug}/`)) location.reload();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { mount(); liveReload(); });
  else { mount(); liveReload(); }
})();
