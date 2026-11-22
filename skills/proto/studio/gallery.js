// Gallery: every prototype with its latest version, versions list and zip.
(async () => {
  const { ago, workspace, reloadOnChange } = window.protoStudio;
  workspace();

  async function render() {
    const list = await (await fetch("/__proto/api/prototypes")).json();
    const grid = document.getElementById("grid");
    const tpl = document.getElementById("card");
    grid.replaceChildren();
    document.getElementById("empty").hidden = list.length > 0;
    document.getElementById("count").textContent = list.length
      ? `${list.length} prototype${list.length === 1 ? "" : "s"}. Every saved version stays here.` : "";

    for (const p of list) {
      const card = tpl.content.firstElementChild.cloneNode(true);
      const latest = p.versions[0];
      const link = `/p/${p.slug}`;
      card.querySelector(".thumb").href = link;
      card.querySelector("iframe").src = `/f/${p.slug}/?proto-thumb`;
      const title = card.querySelector(".title");
      title.href = link; title.textContent = p.title;
      const meta = card.querySelector(".meta");
      if (latest) meta.innerHTML = `<span class="v"></span><span></span>`, meta.children[0].textContent = latest.version, meta.children[1].textContent = "saved " + ago(latest.date);
      else meta.textContent = "Not saved yet";
      if (p.unsaved && latest) meta.insertAdjacentHTML("beforeend", `<span class="badge">Unsaved changes</span>`);
      card.querySelector("[data-open]").href = link;
      const zip = card.querySelector("[data-zip]");
      if (latest) zip.href = `/__proto/zip/${p.slug}`; else zip.setAttribute("aria-disabled", "true");

      if (p.versions.length) {
        const details = card.querySelector("details");
        details.hidden = false;
        details.querySelector("summary").textContent = `${p.versions.length} version${p.versions.length === 1 ? "" : "s"}`;
        const ul = details.querySelector("ul");
        for (const v of p.versions) {
          const li = document.createElement("li");
          li.innerHTML = `<span class="v"></span><span class="lab"></span><a>View</a><a download>Zip</a>`;
          li.children[0].textContent = v.version;
          li.children[1].textContent = v.label; li.children[1].title = v.label;
          li.children[2].href = `/p/${p.slug}/${v.version}`;
          li.children[3].href = `/__proto/zip/${p.slug}?v=${v.version}`;
          ul.append(li);
        }
      }
      grid.append(card);
    }
  }

  await render();
  reloadOnChange(render);
})();
