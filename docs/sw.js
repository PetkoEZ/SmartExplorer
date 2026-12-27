const C = "letenky-41", S = ["./", "index.html", "styl.css", "jadro.js", "en.js", "jazyk.js", "verzia.js", "rady-en.js", "vyvojar.js", "trip.js", "okruh.js", "deti.js", "hotely.js", "predajca.js", "vycuc.js", "pamat.js", "prevas.js", "hladaj.js", "more.js", "miesto.js", "odchod.js", "app.js", "fotky.js", "miesta.js", "rady.js", "mapa.js", "ucet.js", "ucet-nastavenie.js", "upozornenia.js", "doklady.js", "manifest.webmanifest", "ikona-180.png", "ikona-192.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(S.map(u => new Request(u, { cache: "reload" }))).then(() => c.addAll(["data.js", "ceny.js", "sviatky.js"]).catch(() => {})))); });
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
/* Upozornenie zo servera: {n: nadpis, t: text, h: časť adresy za #}. */
self.addEventListener("push", e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(String(d.n || "Lovec úletov").slice(0, 120), { body: String(d.t || "").slice(0, 600), icon: "ikona-192.png", data: /^#[a-z]=[\w.-]+$/.test(d.h || "") ? d.h : "" })); });
self.addEventListener("notificationclick", e => { e.notification.close(); const u = self.registration.scope + (e.notification.data || ""); e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const c = l.find(y => y.url.startsWith(self.registration.scope)); return c ? c.focus().then(() => c.navigate(u)).catch(() => clients.openWindow(u)) : clients.openWindow(u); })); });
