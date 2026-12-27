"use strict";
/* Vrstva pre App Store. Načíta sa pred app.js, verejný web ju nepozná. */
window.OBCHOD = (() => {
  const NAST = {
    data: "https://petkoez.github.io/SmartExplorer/obchod.json", // čerstvé ceny; kým neexistuje, platia pribalené
    prevadzkovatel: "", kontakt: "" // DOPLNIŤ pred odoslaním do App Store
  };
  const Cap = () => window.Capacitor?.Plugins || {}, LN = () => Cap().LocalNotifications;
  /* Počasie: MET Norway (CC BY 4.0), predpoveď asi na 9 dní. */
  const met = async (la, lo) => {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${(+la).toFixed(2)}&lon=${(+lo).toFixed(2)}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status);
    const D = {}; let koniec = "";
    for (const t of (await r.json()).properties.timeseries) { const d = t.time.slice(0, 10), h = t.time.slice(11, 13), x = D[d] ??= { a: 99, b: -99, z: 0, n: 0 }, c = t.data.instant.details.air_temperature; x.a = Math.min(x.a, c); x.b = Math.max(x.b, c); x.n++; if (t.time < koniec) continue; const k = t.data.next_1_hours ? 1 : t.data.next_6_hours ? 6 : 0; if (k) { x.z += (k === 1 ? t.data.next_1_hours : t.data.next_6_hours).details.precipitation_amount || 0; koniec = new Date(Date.parse(t.time) + k * 36e5).toISOString().slice(0, 19) + "Z"; } }
    return Object.fromEntries(Object.entries(D).filter(([, x]) => x.n >= 3));
  };
  const O = {
    data: null, NAST,
    async pocasie(c, od, dd) {
      const lim = new Date(Date.now() + 8 * 864e5).toISOString().slice(0, 10); if (od > lim) return { text: "Predpoveď ukážeme asi 8 dní pred odletom." };
      const D = await met(c.lat, c.lon), v = Object.entries(D).filter(([d]) => d >= od && d <= dd); if (!v.length) return { text: "Predpoveď pre tieto dni ešte nie je." };
      return { dni: Object.fromEntries(v.map(([d, x]) => [d, `${Math.round(x.a)} až ${Math.round(x.b)} °C, ${x.z >= 1 ? "zrážky " + Math.round(x.z) + " mm" : "bez dažďa"}`])) };
    },
    async pocasieMiest(m) {
      const V = {}, q = [...m]; await Promise.all(Array.from({ length: 4 }, async () => { for (let y; (y = q.shift());) try { V[y[0]] = Object.fromEntries(Object.entries(await met(y[1][0], y[1][1])).map(([d, x]) => [d, [x.b, x.z >= 1 ? 80 : 10]])); } catch {} }));
      if (!Object.keys(V).length) throw new Error("počasie"); return V;
    },
    hotely(H) { H.replaceChildren(el("p", "nic", "Vyberte mesto a dátumy. Voľné ubytovanie aj s cenou otvoríme na Bookingu.")); $("byt").querySelector(".riadkova").open = true; if (!S.bmesto || !S.bod || !S.bdo) $("bform").open = true; },
    async obnov() {
      if (O.skusal) return; O.skusal = true;
      try { const r = await fetch(NAST.data, { cache: "no-store", signal: AbortSignal.timeout(20000) }); if (!r.ok) return; const d = await r.json(); if (Array.isArray(d.lety) && d.lety.length > 200 && d.letiska) { O.data = d; nacitaj(); } } catch {}
    },
    oAppke() {
      const w = el("div", "kup"); w.append(...[["Ochrana súkromia", "sukromie.html"], ["Zdroje a licencie", "zdroje.html"]].map(([t, u]) => tlac(t, () => panel(t, () => { const f = el("iframe"); f.src = u; f.title = t; f.style.cssText = "width:100%;height:60vh;border:0;background:#fff;border-radius:12px"; return [f]; })))); return [w];
    },
    /* Pripomienky kúpených letov plánuje priamo telefón, bez servera. */
    zapnute: localStorage.getItem("letenky-pripomienky") === "1", chyba: "",
    async naplanuj() {
      const L = LN(); if (!L) return; const st = (await L.getPending()).notifications; if (st.length) await L.cancel({ notifications: st.map(n => ({ id: n.id })) }); if (!O.zapnute) return 0;
      const N = []; for (const u of ULO.filter(kupa)) for (const p of J.pripomienky(u, pasma())) if (p.od > Date.now()) N.push({ id: N.length + 1, title: p.n, body: p.t, schedule: { at: new Date(p.od), allowWhileIdle: true } });
      N.sort((a, b) => a.schedule.at - b.schedule.at); if (N.length) await L.schedule({ notifications: N.slice(0, 60) }); return N.length;
    },
    /* Údaje pre widget na ploche: najbližší kúpený výlet a najlacnejšie letenky. Počíta sa v telefóne, nič sa neodosiela. */
    widgetData(teraz = Date.now()) {
      const tz = pasma(), u = ULO.filter(y => kupa(y) && J.ms(y.t.o, tz[y.t.z]) > teraz).sort((a, b) => (a.t.o < b.t.o ? -1 : 1))[0], od = J.plus(dnesD(), 1);
      const x = ["den", "viac"].flatMap(typ => J.kombinuj(D, { typ, od }).filter(y => D.letiska[y.t.k]?.kraj !== "SK" && !NAV.includes(y.m)).slice(0, 1)).sort((a, b) => a.cena - b.cena)[0];
      return { verzia: 1, vylet: u ? { mesto: u.m, odlet: Math.round(J.ms(u.t.o, tz[u.t.z]) / 1000), trasa: `${u.t.z} → ${u.t.k}`, cas: u.t.o.slice(11, 16) } : null, tip: x ? { mesto: x.m, cena: Math.round(x.cena * S.osob), osob: +S.osob, termin: termin(x), odlet: Math.round(J.ms(x.t.o, tz[x.t.z]) / 1000) } : null, ceny: Math.round(Date.parse(D.kedy) / 1000) };
    },
    async widget() { const W = Cap().Widget; if (W && D) await W.uloz({ json: JSON.stringify(O.widgetData()) }); },
    async prepni(z) {
      O.chyba = ""; if (z) { const p = await LN().requestPermissions(); if (p.display !== "granted") { O.chyba = "Upozornenia povoľte v Nastaveniach iPhonu pre túto appku."; return kresli(); } }
      O.zapnute = z; localStorage.setItem("letenky-pripomienky", z ? "1" : "0"); await O.naplanuj(); kresli();
    },
    upozornenia() {
      const k = riadkova("zvon", "Pripomienky letov"), w = el("div", "kup"); k.open = O.otv; k.ontoggle = () => { O.otv = k.open; };
      if (!LN()) k.append(el("p", "meta", "Pripomienky fungujú v appke na iPhone.")); else { w.append(tlac(O.zapnute ? "Vypnúť" : "Zapnúť pripomienky", () => O.prepni(!O.zapnute), O.zapnute ? "" : "hl", "zvon")); if (O.zapnute) k.append(el("p", "spolu", "Pripomenieme check-in, večer pred odletom a cestu na letisko")); k.append(w); }
      if (O.chyba) k.append(el("p", "chyba", O.chyba)); return k;
    }
  };
  return O;
})();
/* Náhrada za upozornenia.js: serverové správy na iPhone potrebujú platený účet Apple, zatiaľ sú tu len pripomienky v telefóne. */
let upCas = 0; const upSync = async () => upZmena(), upVypni = async () => {}, upVie = () => false, upKarta = () => {};
const upZmena = () => { clearTimeout(upCas); upCas = setTimeout(() => { OBCHOD.naplanuj().catch(() => {}); OBCHOD.widget().catch(() => {}); }, 800); };
