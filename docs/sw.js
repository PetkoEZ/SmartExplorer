<<<<<<< HEAD
const C = "letenky-42", S = ["./", "index.html", "styl.css", "jadro.js", "en.js", "jazyk.js", "verzia.js", "rady-en.js", "vyvojar.js", "trip.js", "okruh.js", "deti.js", "hotely.js", "formy.js", "oblubene.js", "sukromie.html", "predajca.js", "vycuc.js", "pamat.js", "prevas.js", "hladaj.js", "more.js", "miesto.js", "odchod.js", "app.js", "fotky.js", "miesta.js", "rady.js", "mapa.js", "ucet.js", "ucet-nastavenie.js", "upozornenia.js", "doklady.js", "manifest.webmanifest", "ikona-180.png", "ikona-192.png", "logo.svg"];
=======
const C = "letenky-42", S = ["./", "index.html", "styl.css", "jadro.js", "en.js", "jazyk.js", "verzia.js", "rady-en.js", "vyvojar.js", "trip.js", "okruh.js", "deti.js", "hotely.js", "formy.js", "oblubene.js", "sukromie.html", "predajca.js", "vycuc.js", "tlac.js", "pamat.js", "prevas.js", "hladaj.js", "more.js", "miesto.js", "odchod.js", "app.js", "fotky.js", "miesta.js", "rady.js", "mapa.js", "ucet.js", "ucet-nastavenie.js", "upozornenia.js", "doklady.js", "manifest.webmanifest", "ikona-180.png", "ikona-192.png"];
>>>>>>> agent-d5
const V = C.split("-")[1], DATA = ["data.js", "data2.js", "ceny.js", "historia.js", "sviatky.js", "trend.js", "more.js", "nove.js", "bookhotel.js"];
/* Súbory s ?v= si stránka práve stiahla, preto ich berieme z pamäte prehliadača a nesťahujú sa druhýkrát. */
const uloz = async (c, u, o) => { const r = await fetch(u + (/\.(js|css)$/.test(u) && !DATA.includes(u) ? "?v=" + V : ""), o); if (!r.ok) throw new Error(u); await c.put(new URL(u, location).href, r); };
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(S.map(u => uloz(c, u, /\.(js|css)$/.test(u) ? {} : { cache: "no-cache" }))).then(() => Promise.allSettled(DATA.map(u => uloz(c, u)))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.startsWith("letenky-")).map(x => caches.delete(x)))).then(() => clients.claim())));
/* Súbory appky s rovnakou verziou idú hneď z telefónu. Stránka a ceny idú zo siete; keď sieť do 1,5 s neodpovie, ukáže sa posledná uložená verzia a nová sa doplní, keď príde. */
const cakaj = 1500, stare = h => Date.now() - Date.parse(h.headers.get("date") || 0) > 30 * 36e5;
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const k = u.origin + u.pathname;
  /* Fotky miest sa nemenia, preto najprv z telefónu. */
  if (u.pathname.includes("/fotky/")) return e.respondWith(caches.match(k).then(h => h || fetch(e.request).then(r => { if (r.ok) { const x = r.clone(); e.waitUntil(caches.open("fotky-1").then(c => c.put(k, x))); } return r; })));
  e.respondWith((async () => {
    const h = await caches.match(k); if (h && u.searchParams.get("v") === V) return h;
    let neskoro = false; const siet = fetch(u.searchParams.has("v") ? e.request : new Request(k, { cache: "no-cache" })).then(async r => { if (r.ok) { const x = r.clone(); await (await caches.open(C)).put(k, x); if (neskoro && e.clientId) (await clients.get(e.clientId))?.postMessage({ nove: u.pathname.split("/").pop() }); } return r; });
    if (!h) return siet; e.waitUntil(siet.catch(() => {})); if (stare(h)) return siet.catch(() => h);
    return Promise.race([siet.catch(() => h), new Promise(ok => setTimeout(() => { neskoro = true; ok(h); }, cakaj))]);
  })());
});
/* Upozornenie zo servera: {n: nadpis, t: text, h: časť adresy za #}. */
self.addEventListener("push", e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(String(d.n || "Lovec úletov").slice(0, 120), { body: String(d.t || "").slice(0, 600), icon: "ikona-192.png", data: /^#[a-z]=[\w.-]+$/.test(d.h || "") ? d.h : "" })); });
self.addEventListener("notificationclick", e => { e.notification.close(); const u = self.registration.scope + (e.notification.data || ""); e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const c = l.find(y => y.url.startsWith(self.registration.scope)); return c ? c.focus().then(() => c.navigate(u)).catch(() => clients.openWindow(u)) : clients.openWindow(u); })); });
