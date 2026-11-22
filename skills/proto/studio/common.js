// Shared by the gallery and the Brand tab.
try { document.documentElement.dataset.ui = localStorage.getItem("proto:ui") || "dark"; } catch {}
window.protoStudio = {
  ago(iso) {
    if (!iso) return "";
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "just now";
    const units = [[60, "minute"], [3600, "hour"], [86400, "day"], [604800, "week"], [2629800, "month"], [31557600, "year"]];
    let [div, name] = units[0];
    for (const u of units) if (s >= u[0]) [div, name] = u;
    const n = Math.floor(s / div);
    return `${n} ${name}${n === 1 ? "" : "s"} ago`;
  },
  async workspace() {
    const w = await (await fetch("/__proto/api/workspace")).json();
    for (const el of document.querySelectorAll("[data-workspace]")) { el.textContent = w.short; el.title = w.path; }
    for (const el of document.querySelectorAll("[data-footer]")) el.textContent = `proto ${w.version} · by Alt Carbon Design`;
    return w;
  },
  reloadOnChange(fn, wait = 400) {
    if (!window.EventSource) return;
    let t;
    const es = new EventSource("/__proto/events");
    const go = () => { clearTimeout(t); t = setTimeout(fn, wait); };
    es.addEventListener("change", go);
    es.addEventListener("versions", go);
  },
};
