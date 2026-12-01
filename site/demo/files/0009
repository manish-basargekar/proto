// Shared by the gallery and the Brand tab.
try { document.documentElement.dataset.ui = localStorage.getItem("proto:ui") || "dark"; } catch {}
window.protoStudio = {
  // "45 minutes ago"; short: "45 min ago".
  ago(iso, short) {
    if (!iso) return "";
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "just now";
    const units = [[60, "minute", "min"], [3600, "hour", "hr"], [86400, "day", "day"], [604800, "week", "wk"], [2629800, "month", "mo"], [31557600, "year", "yr"]];
    let [div, name, abbr] = units[0];
    for (const u of units) if (s >= u[0]) [div, name, abbr] = u;
    const n = Math.floor(s / div);
    if (short && abbr !== name) return `${n} ${abbr} ago`;
    return `${n} ${name}${n === 1 ? "" : "s"} ago`;
  },
  async workspace() {
    const w = await (await fetch("/__proto/api/workspace")).json();
    for (const el of document.querySelectorAll("[data-workspace]")) { el.textContent = w.short; el.title = w.path; }
    for (const el of document.querySelectorAll("[data-footer]")) el.textContent = `proto ${w.version}`;
    return w;
  },
  reloadOnChange(fn, wait = 400) {
    if (!window.protoEvents) return;
    let t;
    const go = () => { clearTimeout(t); t = setTimeout(fn, wait); };
    window.protoEvents.on("change", go);
    window.protoEvents.on("versions", go);
  },
};
