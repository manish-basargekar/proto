// Brand tab: the guide (BRAND.md) beside live specimens of tokens.css.
(async () => {
  const { workspace, reloadOnChange } = window.protoStudio;
  workspace();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const live = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  async function render() {
    const b = await (await fetch("/__proto/api/brand")).json();
    document.getElementById("guide").innerHTML = b.html || "<p>No brand guide yet.</p>";
    const pick = (prefix) => b.tokens.filter((t) => t.name.startsWith(prefix));
    const show = (id, items, fill) => {
      const box = document.getElementById(id);
      box.hidden = !items.length;
      const target = box.querySelector("div");
      target.replaceChildren(...items.map(fill));
    };
    show("colour", pick("--color-"), (t) => {
      const sw = el("div", "sw"); const i = el("i"); i.style.background = `var(${t.name})`;
      const d = el("div"); d.append(el("b", "", t.name.replace("--color-", "")), el("span", "", live(t.name) || t.value));
      sw.append(i, d); return sw;
    });
    show("type", pick("--fs-"), (t) => {
      const row = el("div"); const s = el("span", "", "The quick brown fox"); s.style.fontSize = `var(${t.name})`;
      row.append(el("code", "", `${t.name} ${t.value}`), s); return row;
    });
    show("space", pick("--space-"), (t) => {
      const row = el("div"); const i = el("i"); i.style.width = `var(${t.name})`;
      row.append(i, document.createTextNode(`${t.name} ${t.value}`)); return row;
    });
    show("radius", pick("--radius-"), (t) => {
      const row = el("div"); const i = el("i"); i.style.borderRadius = `var(${t.name})`;
      row.append(i, document.createTextNode(t.name.replace("--radius-", ""))); return row;
    });
  }

  await render();
  reloadOnChange(() => location.reload(), 300);
})();
