// The scope is restricted to the review folder. Never intercept site navigation or cache decrypted files.
const types = { js:"text/javascript", css:"text/css", webp:"image/webp", png:"image/png", jpg:"image/jpeg", woff2:"font/woff2",
  mp4:"video/mp4", svg:"image/svg+xml", ogg:"audio/ogg", m4a:"audio/mp4", json:"application/json", txt:"text/plain", bin:"application/octet-stream" };
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const req = event.request, root = self.registration.scope;
  if (req.method !== "GET" || req.mode === "navigate" || !req.url.startsWith(root)) return;
  const path = req.url.slice(root.length).split("?")[0];
  const type = types[path.split(".").pop()];
  if (type && !path.startsWith("locked/") && path !== "preview-worker.js")
    event.respondWith(openFile(event.clientId, path, type, req.headers.get("Range")).catch(() => new Response("", {status:403})));
});
async function openFile(id, path, type, range) {
  const client = await self.clients.get(id);
  if (!client || !client.url.startsWith(self.registration.scope)) return new Response("", {status:403});
  const channel = new MessageChannel();
  const granted = new Promise((resolve, reject) => {
    const timer = setTimeout(reject, 5000);
    channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data); };
  });
  client.postMessage("preview-file", [channel.port2]);
  const key = await granted;
  const response = await fetch(new URL("locked/" + path + ".bin", self.registration.scope));
  if (!response.ok) return new Response("", {status:404});
  const data = new Uint8Array(await response.arrayBuffer());
  const raw = await crypto.subtle.decrypt({ name:"AES-GCM", iv:data.slice(0,12), additionalData:new TextEncoder().encode(path) }, key, data.slice(12));
  const headers = { "Content-Type":type, "Cache-Control":"no-store", "Accept-Ranges":"bytes" };
  const bounds = /^bytes=(\d+)-(\d*)$/.exec(range || "");
  if (bounds) {
    const start = Number(bounds[1]), end = Math.min(raw.byteLength - 1, Number(bounds[2] || raw.byteLength - 1));
    if (end < start) return new Response(null, {status:416});
    headers["Content-Range"] = "bytes " + start + "-" + end + "/" + raw.byteLength;
    return new Response(raw.slice(start, end + 1), {status:206, headers});
  }
  return new Response(raw, {headers});
}
