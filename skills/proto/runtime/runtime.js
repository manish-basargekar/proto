/* proto runtime. Runs inside every prototype page; prototypes never include it
   themselves. The studio injects it, and zip exports inline it.

   Inside the studio (framed): exposes window.proto for the studio to drive
   (options, replay, speed, data set, theme, tune values) and reports state
   back with postMessage. Shows no UI of its own.
   On its own (a zip, or the frame opened directly): shows a small floating
   tab bar for the options, with replay.

   Public API (window.proto):
     options            [{ key: "A" | "Now", name, note, pick }]
     option             current key
     select(key)        show one option
     replay()           restart the current option's animations; fires `proto:replay`
     speed(rate)        1, 0.25, 0.1 ... applies to CSS and Web Animations (and GSAP if present)
     data               "demo" | "worst"; set with setData(set), fires `proto:data`
     hasWorst           true when <body data-worst> declares a worst-case set
     theme(name)        sets <html data-theme>
     tune(values, vars) sets CSS variables and fires `proto:tune` */
(() => {
  if (window.proto && window.proto.__runtime) return;

  let framed = false;
  try { framed = window.parent !== window && !!window.parent.__protoStudio; } catch { framed = false; }
  const post = (msg) => { if (framed) window.parent.postMessage({ proto: true, ...msg }, location.origin); };
  const params = new URLSearchParams(location.search);

  const api = {
    __runtime: true,
    framed,
    options: [],
    option: null,
    data: "demo",
    hasWorst: false,
    rate: 1,
    select, replay, speed, setData, theme, tune,
  };
  window.proto = api;

  let els = [];
  const compare = () => document.body && document.body.hasAttribute("data-compare");

  function collect() {
    const byOption = [...document.querySelectorAll("[data-option]")];
    if (byOption.length) {
      els = byOption;
      api.options = byOption.map((el) => ({
        key: el.dataset.option,
        name: el.dataset.name || "",
        note: el.dataset.note || "",
        pick: el.hasAttribute("data-pick"),
      }));
    } else {
      // Older prototypes: data-variant="Name", lettered by order.
      els = [...document.querySelectorAll("[data-variant]")];
      api.options = els.map((el, i) => ({
        key: String.fromCharCode(65 + i),
        name: el.dataset.variant || "",
        note: el.dataset.note || "",
        pick: el.hasAttribute("data-pick"),
      }));
    }
    api.hasWorst = !!(document.body && document.body.hasAttribute("data-worst"));
  }

  function select(key, opts = {}) {
    if (!api.options.length) return;
    let i = api.options.findIndex((o) => o.key.toLowerCase() === String(key || "").toLowerCase());
    if (i < 0) i = 0;
    api.option = api.options[i].key;
    if (!compare()) els.forEach((el, j) => { el.hidden = j !== i; });
    else els[i].scrollIntoView({ block: "nearest", behavior: "instant" });
    const url = new URL(location.href);
    url.searchParams.set("o", api.option.toLowerCase());
    history.replaceState(history.state, "", url);
    if (!opts.silent) window.dispatchEvent(new CustomEvent("proto:option", { detail: { key: api.option } }));
    post({ type: "state" });
    if (bar) bar.update();
  }

  function replay() {
    const i = api.options.findIndex((o) => o.key === api.option);
    const targets = compare() ? els.map((_, j) => j) : [i];
    for (const j of targets) {
      if (j < 0) continue;
      const clone = els[j].cloneNode(true);
      els[j].replaceWith(clone);
      els[j] = clone;
    }
    applyRate();
    window.dispatchEvent(new CustomEvent("proto:replay", { detail: { key: api.option, el: els[i] } }));
  }

  function applyRate() {
    for (const a of document.getAnimations()) a.playbackRate = api.rate;
    if (window.gsap && window.gsap.globalTimeline) window.gsap.globalTimeline.timeScale(api.rate);
  }
  function speed(rate) {
    api.rate = +rate || 1;
    applyRate();
    post({ type: "state" });
  }
  document.addEventListener("animationstart", applyRate, true);
  document.addEventListener("transitionrun", applyRate, true);

  function setData(set) {
    api.data = set === "worst" ? "worst" : "demo";
    window.dispatchEvent(new CustomEvent("proto:data", { detail: { set: api.data } }));
    post({ type: "state" });
  }

  function theme(name) {
    if (name) document.documentElement.dataset.theme = name;
    else delete document.documentElement.dataset.theme;
  }

  function tune(values, vars) {
    const style = document.documentElement.style;
    for (const [k, v] of Object.entries(vars || {})) style.setProperty(k, String(v));
    window.dispatchEvent(new CustomEvent("proto:tune", { detail: { values } }));
  }

  // Keys: inside the studio, forward them; on its own, handle them.
  window.addEventListener("keydown", (e) => {
    const cmd = e.metaKey || e.ctrlKey;
    if (e.altKey || (cmd && e.key !== "\\")) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (framed) { post({ type: "key", key: e.key, shift: e.shiftKey, cmd }); if (cmd || e.shiftKey) e.preventDefault(); return; }
    if (cmd || e.shiftKey) return;
    const n = api.options.length;
    const i = api.options.findIndex((o) => o.key === api.option);
    if (e.key >= "1" && e.key <= "9" && +e.key <= n) select(api.options[+e.key - 1].key);
    else if (e.key === "ArrowRight" && n) select(api.options[(i + 1) % n].key);
    else if (e.key === "ArrowLeft" && n) select(api.options[(i - 1 + n) % n].key);
    else if (e.key === "r" || e.key === "R") replay();
    else return;
    e.preventDefault();
  });

  // Standalone tab bar (zip, or the frame opened on its own).
  let bar = null;
  function mountBar() {
    if (framed || api.options.length < 2 || params.has("proto-bare")) return;
    const host = document.createElement("proto-tabs");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      :host{all:initial}
      nav{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:2px;
        padding:4px;border-radius:12px;background:rgba(20,20,19,.88);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
        box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 8px 24px rgba(0,0,0,.22);max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none;
        font:500 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;color:rgba(255,255,255,.6);user-select:none;-webkit-user-select:none}
      button{all:unset;box-sizing:border-box;cursor:pointer;height:30px;padding:0 12px;border-radius:8px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:color .15s ease,background-color .15s ease}
      button b{font-weight:600;color:rgba(255,255,255,.9)}
      @media (hover:hover){button:hover{color:#fff}}
      button:focus-visible{outline:2px solid rgba(255,255,255,.7);outline-offset:1px}
      button[aria-current="true"]{color:#141413;background:#f4f4f1}
      button[aria-current="true"] b{color:#141413}
      i{width:1px;height:16px;background:rgba(255,255,255,.14);margin:0 4px;flex:none}
    </style>`;
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Options");
    const buttons = api.options.map((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = `<b></b><span></span>`;
      b.querySelector("b").textContent = o.key;
      b.querySelector("span").textContent = o.name;
      if (o.note) b.title = o.note;
      b.addEventListener("click", () => select(o.key));
      nav.append(b);
      return b;
    });
    nav.append(document.createElement("i"));
    const r = document.createElement("button");
    r.type = "button"; r.textContent = "↻"; r.title = "Replay (R)"; r.setAttribute("aria-label", "Replay");
    r.addEventListener("click", replay);
    nav.append(r);
    root.append(nav);
    document.body.append(host);
    bar = { update: () => buttons.forEach((b, j) => b.setAttribute("aria-current", String(api.options[j].key === api.option))) };
    bar.update();
  }

  function init() {
    collect();
    const want = params.get("o");
    if (api.options.length) {
      const pick = want || api.options[0].key;
      select(pick, { silent: true });
    }
    mountBar();
    post({ type: "ready" });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
