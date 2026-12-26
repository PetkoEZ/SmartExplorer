const C = "letenky-27", S = ["./", "index.html", "styl.css", "jadro.js", "app.js", "fotky.js", "miesta.js", "rady.js", "mapa.js", "ucet.js", "ucet-nastavenie.js", "manifest.webmanifest", "ikona-180.png", "ikona-192.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(S.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.startsWith("letenky-")).map(x => caches.delete(x)))).then(() => clients.claim())));
/* Najprv sieť, bez internetu posledná uložená verzia. */
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const k = u.origin + u.pathname;
  /* Fotky miest sa nemenia, preto najprv z telefónu. */
  if (u.pathname.includes("/fotky/")) return e.respondWith(caches.match(k).then(h => h || fetch(e.request).then(r => { if (r.ok) { const x = r.clone(); e.waitUntil(caches.open("fotky-1").then(c => c.put(k, x))); } return r; })));
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const x = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(k, x))); } return r; })
    .catch(() => caches.match(k).then(r => r || Response.error())));
});
