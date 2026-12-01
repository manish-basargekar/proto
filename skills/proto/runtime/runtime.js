/* proto runtime. Runs inside every prototype page; prototypes never include it
   themselves. The studio injects it, and zip exports inline it.

   Inside the studio (framed): exposes window.proto for the studio to drive
   (options, replay, speed, data set, theme, tune values) and reports state
   back with postMessage. Shows no UI of its own.
   On its own (a zip, a share link, or the frame opened directly): shows the
   studio's options row: the version, then the options 5 at a time.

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

  // Standalone bar (a zip or a share link, or the frame opened on its own): the studio's options row.
  // The version, then the options 5 at a time (4 on phones, where only the current one shows its name);
  // with more, ‹ › glide the row and the window eases to the new width. R still replays; there's no button.
  let bar = null;
  function mountBar() {
    if (framed || api.options.length < 2 || params.has("proto-bare")) return;
    const cfg = window.__PROTO__ || {};
    const host = document.createElement("proto-tabs");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      :host{all:initial}
      nav{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:2px;
        padding:6px;border-radius:18px;background:#0a0a0a;max-width:calc(100vw - 32px);box-sizing:border-box;
        box-shadow:0 0 0 1px rgba(255,255,255,.12),0 2px 2px rgba(0,0,0,.32),0 8px 16px -4px rgba(0,0,0,.32);
        font:500 13px/1 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;
        font-variant-numeric:tabular-nums;color:#ededed;user-select:none;-webkit-user-select:none}
      button{all:unset;box-sizing:border-box;cursor:pointer;height:32px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;
        white-space:nowrap;flex:none;transition:background-color .15s ease,color .15s ease}
      @media (hover:hover){button:hover{background:#1a1a1a}}
      button:active{transform:scale(.97)}
      button:focus-visible{outline:2px solid #ededed;outline-offset:2px}
      .k{font:500 12px/1 "IBM Plex Mono",ui-monospace,"SF Mono",Menlo,monospace;color:#8a8a8a}
      .n{max-width:200px;min-width:0;overflow:hidden;text-overflow:ellipsis}
      .dot{width:5px;height:5px;border-radius:50%;background:#7c9bff}
      .tab[aria-current="true"]{background:#ededed;color:#0a0a0a}
      .tab[aria-current="true"] .k{color:#0a0a0a;opacity:.55}
      .ver{font:500 12px/1 "IBM Plex Mono",ui-monospace,"SF Mono",Menlo,monospace;padding:0 6px 0 8px;white-space:nowrap;flex:none;cursor:default}
      .vr{width:1px;height:16px;background:#333;margin:0 4px;flex:none}
      .view{position:relative;flex:none;overflow:hidden;padding:3px;margin:-3px 0;transition:width .3s cubic-bezier(.23,1,.32,1)}
      .row{display:flex;align-items:center;gap:2px;width:max-content;transition:transform .3s cubic-bezier(.23,1,.32,1)}
      nav:not(.paged) .view{flex:0 1 auto;min-width:0}
      nav:not(.paged) .row{width:auto;max-width:100%}
      nav:not(.paged) .row .tab{flex:0 1 auto;min-width:0}
      nav.paged .n{max-width:80px}
      .arrow{width:24px;padding:0;justify-content:center;color:#a1a1a1}
      .arrow[aria-disabled="true"]{opacity:.3;cursor:default}
      @media (hover:hover){.arrow[aria-disabled="true"]:hover{background:none}}
      svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
      @media (max-width:720px){.tab:not([aria-current="true"]) .n{display:none}.tab[aria-current="true"] .n{max-width:72px}}
      @media (prefers-reduced-motion:reduce){.view,.row{transition:none}}
    </style>`;
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Options");
    if (cfg.version) {
      const v = document.createElement("span");
      v.className = "ver"; v.textContent = cfg.version;
      if (cfg.label) v.title = `${cfg.version}: ${cfg.label}`;
      const vr = document.createElement("i"); vr.className = "vr";
      nav.append(v, vr);
    }
    const chevron = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    const arrow = (dir) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "arrow";
      b.innerHTML = chevron(dir < 0 ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6");
      b.setAttribute("aria-label", dir < 0 ? "Show the previous options" : "Show the next options");
      b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; page += dir; layout(true); });
      return b;
    };
    const view = document.createElement("div"), row = document.createElement("div");
    view.className = "view"; row.className = "row"; view.append(row);
    const tabs = api.options.map((o, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tab";
      b.innerHTML = `<span class="k"></span><span class="n"></span>`;
      b.querySelector(".k").textContent = o.key;
      b.querySelector(".n").textContent = o.name;
      if (o.pick) b.insertAdjacentHTML("beforeend", `<span class="dot" title="My pick"></span>`);
      b.title = [`${o.key} · ${o.name}${o.pick ? " (my pick)" : ""}`, o.note, i < 9 ? `Key ${i + 1}` : ""].filter(Boolean).join("\n");
      b.addEventListener("click", () => select(o.key));
      return b;
    });
    row.append(...tabs);
    const prev = arrow(-1), next = arrow(1);
    nav.append(prev, view, next);
    root.append(nav);
    document.body.append(host);

    const shown = () => (innerWidth <= 720 ? 4 : innerWidth < 1180 ? 3 : 5);
    let page = 0, shownWas = shown();
    const n = tabs.length;
    function layout(animate) {
      const SHOWN = shown(), paged = n > SHOWN, pages = Math.ceil(n / SHOWN);
      nav.classList.toggle("paged", paged);
      prev.hidden = next.hidden = !paged;
      page = paged ? Math.min(Math.max(0, page), pages - 1) : 0;
      // The last group is the final SHOWN options, so the window stays the same size all the way along.
      const from = paged ? Math.min(page * SHOWN, n - SHOWN) : 0, to = paged ? from + SHOWN : n;
      tabs.forEach((b, i) => { b.inert = i < from || i >= to; });
      if (!animate) view.style.transition = row.style.transition = "none";
      if (paged) {
        const pad = 3, first = tabs[from], last = tabs[to - 1];
        view.style.width = last.offsetLeft + last.offsetWidth - first.offsetLeft + pad * 2 + "px";
        row.style.transform = `translateX(${pad - first.offsetLeft}px)`;
        prev.setAttribute("aria-disabled", String(page === 0));
        next.setAttribute("aria-disabled", String(page === pages - 1));
      } else { view.style.width = ""; row.style.transform = ""; }
      if (!animate) requestAnimationFrame(() => { view.style.transition = row.style.transition = ""; });
    }
    let lastCur = -1;
    bar = {
      update() {
        const cur = Math.max(0, api.options.findIndex((o) => o.key === api.option));
        tabs.forEach((b, j) => b.setAttribute("aria-current", String(j === cur)));
        // When the current option changes to one that isn't showing (keys, a link), the row follows it.
        const SHOWN = shown();
        const changed = cur !== lastCur;
        if (n > SHOWN && changed && Math.floor(cur / SHOWN) !== page) page = Math.floor(cur / SHOWN);
        layout(lastCur >= 0 && changed);
        lastCur = cur;
      },
    };
    addEventListener("resize", () => { if (shown() !== shownWas) { shownWas = shown(); lastCur = -1; } bar.update(); });
    document.fonts && document.fonts.ready.then(() => layout(false));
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
