// proto studio: one live-update connection shared by every studio tab.
// Browsers allow 6 connections per server; one per tab would block new pages once 6 tabs are open.
const ports = new Set();
let es = null, state = null;
const send = (msg) => { for (const p of ports) p.postMessage(msg); };

function connect() {
  es = new EventSource("/__proto/events");
  for (const type of ["change", "versions", "goto", "comments"]) es.addEventListener(type, (e) => send({ type, data: e.data }));
  es.onopen = () => { state = "open"; send({ type: "open" }); };
  es.onerror = () => { state = "error"; send({ type: "error" }); };
}

onconnect = (e) => {
  const port = e.ports[0];
  port.onmessage = (m) => {
    if (m.data === "hi") { ports.add(port); if (!es) connect(); else if (state) port.postMessage({ type: state }); }
    if (m.data === "bye") { ports.delete(port); if (!ports.size && es) { es.close(); es = null; state = null; } }
  };
  port.start();
};
