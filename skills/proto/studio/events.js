// proto studio: live updates from the server ("change", "versions", "open", "error").
// Every tab shares one connection through events-worker.js; without SharedWorker, each tab opens its own.
(() => {
  const handlers = {};
  const fire = (type, data) => { for (const fn of handlers[type] || []) fn(data); };
  window.protoEvents = { on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); } };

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
  for (const type of ["change", "versions"]) es.addEventListener(type, (e) => fire(type, e.data));
  es.onopen = () => fire("open");
  es.onerror = () => fire("error");
})();
