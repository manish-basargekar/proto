// Gallery: every prototype as a tile (its live preview, name, latest version);
// the … menu holds Open, Download zip and every version.
(async () => {
  const { ago, workspace, reloadOnChange } = window.protoStudio;
  const { svg } = window.protoIcons;
  workspace();

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    n.append(...kids.filter((k) => k != null));
    return n;
  };
  const icon = (name) => { const t = document.createElement("template"); t.innerHTML = svg(name); return t.content.firstChild; };
  const plural = (n, word) => `${n.toLocaleString("en")} ${word}${n === 1 ? "" : "s"}`;

  function fillMenu(menu, p, link) {
    const latest = p.versions[0];
    const item = (href, ...kids) => el("a", { class: "item", role: "menuitem", href }, ...kids);
    const zip = item(latest ? `/__proto/zip/${p.slug}` : null, icon("download"), "Download zip", latest ? el("small", {}, latest.version) : null);
    if (latest) zip.setAttribute("download", ""); else zip.setAttribute("aria-disabled", "true");
    menu.append(item(link, icon("arrow-up-right"), "Open"), zip, el("hr"),
      el("div", { class: "mh" }, p.versions.length ? plural(p.versions.length, "version") : "Versions"));
    if (p.unsaved && latest) menu.append(item(link, el("span", { class: "vn warn" }, "●"), el("span", { class: "lab" }, `Edits since ${latest.version}`)));
    if (!p.versions.length) menu.append(el("p", { class: "note" }, "Not saved yet. Ask your AI to save a version."));
    for (const v of p.versions)
      menu.append(item(`/p/${p.slug}/${v.version}`, el("span", { class: "vn" }, v.version), el("span", { class: "lab", title: v.label }, v.label), el("small", {}, ago(v.date, true))));
  }

  let pending = false;
  async function render() {
    // Don't pull a menu out from under the pointer; redraw when it closes.
    if (document.querySelector(".menu:popover-open")) { pending = true; return; }
    const list = await (await fetch("/__proto/api/prototypes")).json();
    const grid = document.getElementById("grid");
    const tpl = document.getElementById("card");
    grid.replaceChildren();
    document.getElementById("empty").hidden = list.length > 0;
    document.getElementById("count").textContent = list.length ? `${plural(list.length, "prototype")}. Every saved version stays here.` : "";

    list.forEach((p, i) => {
      const card = tpl.content.firstElementChild.cloneNode(true);
      const latest = p.versions[0];
      const link = `/p/${p.slug}`;
      card.querySelector("iframe").src = `/f/${p.slug}/?proto-bare`;
      if (p.unsaved && latest) card.querySelector(".badge").hidden = false;
      const title = card.querySelector(".title");
      title.href = link; title.textContent = p.title;
      card.querySelector(".meta").textContent = latest ? `${latest.version} · ${ago(latest.date, true)}` : "Not saved yet";
      const menu = card.querySelector(".menu"), more = card.querySelector(".more");
      menu.id = `menu-${i}`;
      menu.setAttribute("aria-label", p.title);
      more.setAttribute("popovertarget", menu.id);
      more.setAttribute("aria-label", `More for ${p.title}`);
      more.append(icon("ellipsis"));
      fillMenu(menu, p, link);
      grid.append(card);
    });
  }

  // Menus open under their button, or above it when there's no room below. Placed before they show, so they never jump.
  document.addEventListener("beforetoggle", (e) => {
    const menu = e.target;
    if (!menu.classList?.contains("menu") || e.newState !== "open") return;
    const btn = document.querySelector(`[popovertarget="${menu.id}"]`);
    if (!btn) return;
    const r = btn.getBoundingClientRect(), w = Math.min(320, innerWidth - 16), gap = 6;
    const below = innerHeight - r.bottom, up = below < 260 && r.top > below;
    Object.assign(menu.style, {
      left: Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + "px",
      top: up ? "auto" : r.bottom + gap + "px",
      bottom: up ? innerHeight - r.top + gap + "px" : "auto",
      maxHeight: Math.min(420, (up ? r.top : below) - 16) + "px",
      transformOrigin: `right ${up ? "bottom" : "top"}`,
    });
  }, true);
  document.addEventListener("toggle", (e) => {
    const menu = e.target;
    if (!menu.classList?.contains("menu")) return;
    document.querySelector(`[popovertarget="${menu.id}"]`)?.setAttribute("aria-expanded", String(e.newState === "open"));
    if (e.newState === "closed" && pending) { pending = false; render(); }
  }, true);
  addEventListener("scroll", () => { for (const m of document.querySelectorAll(".menu:popover-open")) m.hidePopover(); }, { passive: true });

  await render();
  reloadOnChange(render);
})();
