const C = "letenky-55", S = ["./", "index.html", "chyby.js", "rozpocet.js", "styl.css", "jadro.js", "en.js", "jazyk.js", "verzia.js", "rady-en.js", "vyvojar.js", "trip.js", "okruh.js", "deti.js", "hotely.js", "formy.js", "oblubene.js", "sukromie.html", "predajca.js", "vycuc.js", "tlac.js", "program.js", "okruhplan.js", "pamat.js", "prevas.js", "hladaj.js", "more.js", "miesto.js", "odchod.js", "app.js", "fotky.js", "miesta.js", "rady.js", "mapa.js", "ucet.js", "ucet-nastavenie.js", "upozornenia.js", "doklady.js", "naceste.js", "fazy.js", "kroky.js", "navod.js", "mapaprogramu.js", "radypam.js", "tipy.js", "doprava.js", "manifest.webmanifest", "ikona-180.png", "ikona-192.png", "logo.svg"];
const V = C.split("-")[1], DATA = ["data.js", "data2.js", "ceny.js", "historia.js", "sviatky.js", "trend.js", "more.js", "nove.js", "bookhotel.js"];
/* Mestá a fotky majú vlastné zásobníky bez čísla verzie, aby ich nová verzia appky nezahodila. */
const MESTA = "mesta-1", FOTKY = "fotky-1", PAM = "pamiatky-1", kam = p => (p.includes("/mesta/") ? MESTA : C), adr = u => new URL(u, location).href;
/* Pri plnom telefóne sa uložiť nedá, stránka však odpoveď zo siete dostať musí. */
let miesto = false; const daj = async (z, k, r) => { try { await (await caches.open(z)).put(k, r); return true; } catch (e) { if (e.name === "QuotaExceededError") miesto = true; return false; } };
/* Súbory s ?v= si stránka práve stiahla, preto ich berieme z pamäte prehliadača a nesťahujú sa druhýkrát. */
const uloz = async (c, u, o) => { const r = await fetch(u + (/\.(js|css)$/.test(u) && !DATA.includes(u) ? "?v=" + V : ""), o); if (!r.ok) throw new Error(u); await c.put(adr(u), r); };
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(S.map(u => uloz(c, u, /\.(js|css)$/.test(u) ? {} : { cache: "no-cache" }))).then(() => Promise.allSettled(DATA.map(u => uloz(c, u)))))); });
/* Zo starej verzie sa pred zmazaním prevezmú mestá a údaje, ktoré sa novej nepodarilo stiahnuť. */
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const z of (await caches.keys()).filter(x => x !== C && x.startsWith("letenky-"))) {
    const c = await caches.open(z); for (const q of await c.keys()) { const p = new URL(q.url).pathname; if ((p.includes("/mesta/") || DATA.includes(p.split("/").pop())) && !(await (await caches.open(kam(p))).match(q))) await daj(kam(p), q, await c.match(q)); }
    await caches.delete(z);
  }
  await clients.claim();
})()));
/* Súbory appky s rovnakou verziou idú hneď z telefónu. Stránka a ceny idú zo siete; keď sieť včas neodpovie, ukáže sa posledná uložená verzia a nová sa doplní, keď príde.
   Ceny staršie ako 30 hodín počkajú dlhšie, ale nie donekonečna: po pristátí býva signál, ktorý nič neprenesie. Keď už raz sieť nestihla, ďalšie súbory čakajú kratšie. */
const cakaj = 1500, dlho = 4000; let pomale = 0; const stare = h => Date.now() - Date.parse(h.headers.get("date") || 0) > 30 * 36e5;
const FILE = "/wiki/Special:FilePath/", pamKluc = n => "https://commons.wikimedia.org" + FILE + encodeURIComponent(n);
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  /* Fotka pamiatky uložená k výletu; inak bežná cesta na Wikimedia Commons. */
  if (u.hostname === "commons.wikimedia.org" && u.pathname.startsWith(FILE)) return e.respondWith(caches.open(PAM).then(c => c.match(u.origin + u.pathname)).catch(() => null).then(h => h || fetch(e.request)));
  if (u.origin !== location.origin) return; const k = u.origin + u.pathname;
  /* Fotky miest sa nemenia, preto najprv z telefónu. */
  if (u.pathname.includes("/fotky/")) return e.respondWith(caches.match(k).then(h => h || fetch(e.request).then(r => { if (r.ok) e.waitUntil(daj(FOTKY, k, r.clone())); return r; })));
  e.respondWith((async () => {
    const z = kam(u.pathname), v = u.searchParams.get("v"), h = await (await caches.open(z)).match(k) || await caches.match(k); if (h && v === V) return h;
    let neskoro = false; const siet = fetch(v ? e.request : new Request(k, { cache: "no-cache" })).then(r => {
      if (!r.ok) return r; const x = r.clone();
      e.waitUntil((async () => {
        /* Stránka a skripty inej verzie sem nepatria, uloží si ich nový sw.js. Zmiešané verzie by sa bez internetu neotvorili. */
        if (v && v !== V) return; if (e.request.mode === "navigate" && /(\/|index\.html)$/.test(u.pathname)) { if (!(await x.clone().text()).includes(`app.js?v=${V}"`)) return; } await daj(z, k, x);
        if (neskoro && e.clientId) (await clients.get(e.clientId))?.postMessage({ nove: u.pathname.split("/").pop() });
      })().catch(() => {})); return r;
    });
    /* Odkaz zo správy (m/mesto.html) len presmeruje do appky, bez internetu to spravíme tu. */
    if (!h) return /\/m\/[\w-]+\.html$/.test(u.pathname) ? siet.catch(() => Response.redirect(self.registration.scope)) : siet;
    e.waitUntil(siet.catch(() => {})); if (v) return siet.catch(() => h);
    const ms = Date.now() - pomale < 3e4 ? 300 : DATA.includes(u.pathname.split("/").pop()) && stare(h) ? dlho : cakaj;
    return Promise.race([siet.then(r => (r.ok ? r : h), () => h), new Promise(ok => setTimeout(() => { neskoro = true; pomale = Date.now(); ok(h); }, ms))]);
  })());
});
/* ---------- výlety pripravené na cestu bez internetu ----------
   Stránka pošle {vylety: {mesto: {foto, pam}}, siet}. Stiahne sa, čo chýba, a odpoveď povie, čo v telefóne naozaj je. */
const stiahni = async (z, u, o) => { const r = await fetch(u, { signal: AbortSignal.timeout(30000), ...o }); if (r.status === 404) return null; if (!r.ok) throw new Error(u); return daj(z, adr(u), r); };
/* Mená fotiek pamiatok sú v súbore mesta; hotely majú pod f celú adresu, tie neukladáme. */
const menaFotiek = t => [...new Set([...t.matchAll(/"f":("(?:[^"\\]|\\.)*")/g)].map(m => JSON.parse(m[1])).filter(n => !/^https?:/.test(n)))];
/* Priamy odkaz na fotku sa presmeruje bez súhlasu na čítanie a uložila by sa nečitateľná odpoveď, ktorej prehliadač zaráta megabajty. Rozhranie Commons vráti adresy zmenšenín, ktoré sa čítať dajú. */
async function fotkyPamiatok(n0, hlas) {
  const c = await caches.open(PAM), n = []; for (const n1 of n0) if (!(await c.match(pamKluc(n1)))) n.push(n1);
  for (let i = 0; i < n.length && !miesto; i += 40) {
    const cast = n.slice(i, i + 40), r = await fetch("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url", iiurlwidth: 330, format: "json", formatversion: 2, origin: "*", titles: cast.map(y => "File:" + y).join("|") }), { signal: AbortSignal.timeout(20000) }), q = (await r.json()).query;
    const po = new Map((q.normalized || []).map(y => [y.from, y.to])), url = new Map(q.pages.map(y => [y.title, y.imageinfo?.[0]?.thumburl])), fronta = [...cast];
    await Promise.all([0, 1, 2, 3].map(async () => { for (let y; !miesto && (y = fronta.shift());) { const f = "File:" + y, a = url.get(po.get(f) || f); if (a) try { const o = await fetch(a, { signal: AbortSignal.timeout(20000) }); if (o.ok) await daj(PAM, pamKluc(y), o); } catch {} hlas(); } }));
  }
}
async function priprav({ vylety, siet }, hlas) {
  miesto = false; const c = await caches.open(C), mesta = {}, chce = new Set(), ma = async u => !!(await c.match(adr(u)));
  if (siet) for (const u of [...S, ...DATA]) if (!(await ma(u))) await uloz(c, u).catch(() => {});
  const apka = (await Promise.all([...S, "data.js", "ceny.js"].map(ma))).every(Boolean);
  for (const [s, { foto, pam }] of Object.entries(vylety)) {
    const m = `mesta/${s}.js`, f = `fotky/${s}.webp`, y = mesta[s] = { mesto: false, foto: !foto, nema: false, n: 0, z: 0 }, najdi = () => caches.match(adr(m));
    try { if (!(await najdi()) && siet) y.nema = await stiahni(MESTA, m) === null; } catch {} hlas();
    try { if (foto && !(await caches.match(adr(f))) && siet) await stiahni(FOTKY, f); } catch {} if (foto) y.foto = !!(await caches.match(adr(f)));
    const h = await najdi(); y.mesto = !!h; if (!h || !pam) continue; const n = menaFotiek(await h.text()), p = await caches.open(PAM); for (const q of n) chce.add(pamKluc(q));
    if (siet) try { await fotkyPamiatok(n, hlas); } catch {} y.z = n.length; for (const q of n) if (await p.match(pamKluc(q))) y.n++;
  }
  /* Fotky pamiatok z odstránených a starých výletov uvoľnia miesto. */
  const p = await caches.open(PAM); for (const q of await p.keys()) if (!chce.has(q.url)) await p.delete(q);
  return { apka, mesta, miesto };
}
self.addEventListener("message", e => { const o = e.ports[0]; if (!o || !e.data?.vylety) return; e.waitUntil(priprav(e.data, () => o.postMessage({ ide: 1 })).then(v => o.postMessage(v), () => o.postMessage({ apka: false, mesta: {}, miesto }))); });
/* Upozornenie zo servera: {n: nadpis, t: text, h: časť adresy za #}. */
self.addEventListener("push", e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(String(d.n || "Čistý úlet").slice(0, 120), { body: String(d.t || "").slice(0, 600), icon: "ikona-192.png", data: /^#[a-z]=[\w.-]+$/.test(d.h || "") ? d.h : "" })); });
self.addEventListener("notificationclick", e => { e.notification.close(); const u = self.registration.scope + (e.notification.data || ""); e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const c = l.find(y => y.url.startsWith(self.registration.scope)); return c ? c.focus().then(() => c.navigate(u)).catch(() => clients.openWindow(u)) : clients.openWindow(u); })); });
