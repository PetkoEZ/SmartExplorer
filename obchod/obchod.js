"use strict";
/* Vrstva pre App Store. Načíta sa pred app.js, verejný web ju nepozná. */
if (JAZ === "en") Object.assign(window.EN, {
  "Predpoveď ukážeme asi 8 dní pred odletom.": "The forecast appears about 8 days before departure.", "Predpoveď pre tieto dni ešte nie je.": "No forecast for these days yet.", "{0} až {1} °C, {2}": "{0} to {1} °C, {2}", "zrážky {0} mm": "rain {0} mm", "bez dažďa": "no rain",
  "Vyberte mesto a dátumy. Voľné ubytovanie aj s cenou otvoríme na Bookingu.": "Choose a city and dates. We will open available stays with prices on Booking.", "Ochrana súkromia": "Privacy", "Zdroje a licencie": "Sources and licences", "Upozornenia povoľte v Nastaveniach iPhonu pre túto appku.": "Allow notifications for this app in iPhone Settings.",
  "Pripomienky letov": "Flight reminders", "Pripomienky fungujú v appke na iPhone.": "Reminders work in the iPhone app.", "Vypnúť": "Turn off", "Zapnúť pripomienky": "Turn on reminders", "Pripomenieme check-in, večer pred odletom a cestu na letisko": "We remind you about check-in, the evening before and the trip to the airport",
  "Hľadáme len priame lety. Ceny našli iní cestujúci v posledných dňoch. Cenu si vždy overte pri kúpe.": "We only look for direct flights. Prices were found by other travellers in recent days. Always check the price when buying."
});
window.OBCHOD = (() => {
  const NAST = {
    data: "https://petkoez.github.io/SmartExplorer/obchod.json", // čerstvé ceny; kým neexistuje, platia pribalené
    prevadzkovatel: "Peter Horváth", kontakt: "peter.horvath258@gmail.com"
  };
  const Cap = () => window.Capacitor?.Plugins || {}, LN = () => Cap().LocalNotifications;
  /* Počasie: MET Norway (CC BY 4.0), predpoveď asi na 9 dní. */
  /* MET Norway žiada nepýtať sa znova pred časom z hlavičky Expires, preto si predpoveď pamätáme. */
  let POCP = {}; try { POCP = JSON.parse(localStorage.getItem("letenky-met") || "{}") || {}; } catch {}
  const met = async (la, lo) => {
    const kl = `${(+la).toFixed(2)},${(+lo).toFixed(2)}`; if (POCP[kl]?.do > Date.now()) return POCP[kl].D; const D = await metSiet(...kl.split(","), z => { POCP[kl] = { do: z }; });
    POCP[kl].D = D; for (const k in POCP) if (!(POCP[k]?.do > Date.now()) || !POCP[k].D) delete POCP[k]; try { localStorage.setItem("letenky-met", JSON.stringify(POCP)); } catch {} return D;
  };
  const metSiet = async (la, lo, platiDo) => {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${la}&lon=${lo}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); platiDo(Math.min(Date.now() + 6 * 36e5, Math.max(Date.now() + 18e5, Date.parse(r.headers.get("expires")) || 0)));
    const D = {}; let koniec = "";
    for (const t of (await r.json()).properties.timeseries) { const d = t.time.slice(0, 10), h = t.time.slice(11, 13), x = D[d] ??= { a: 99, b: -99, z: 0, n: 0 }, c = t.data.instant.details.air_temperature; x.a = Math.min(x.a, c); x.b = Math.max(x.b, c); x.n++; if (t.time < koniec) continue; const k = t.data.next_1_hours ? 1 : t.data.next_6_hours ? 6 : 0; if (k) { x.z += (k === 1 ? t.data.next_1_hours : t.data.next_6_hours).details.precipitation_amount || 0; koniec = new Date(Date.parse(t.time) + k * 36e5).toISOString().slice(0, 19) + "Z"; } }
    return Object.fromEntries(Object.entries(D).filter(([, x]) => x.n >= 3));
  };
  const O = {
    data: null, NAST,
    async pocasie(c, od, dd) {
      const lim = new Date(Date.now() + 8 * 864e5).toISOString().slice(0, 10); if (od > lim) return { text: T("Predpoveď ukážeme asi 8 dní pred odletom.") };
      const D = await met(c.lat, c.lon), v = Object.entries(D).filter(([d]) => d >= od && d <= dd); if (!v.length) return { text: T("Predpoveď pre tieto dni ešte nie je.") };
      return { dni: Object.fromEntries(v.map(([d, x]) => [d, T`${Math.round(x.a)} až ${Math.round(x.b)} °C, ${x.z >= 1 ? T`zrážky ${Math.round(x.z)} mm` : T("bez dažďa")}`])) };
    },
    async pocasieMiest(m) {
      const V = {}, q = [...m]; await Promise.all(Array.from({ length: 4 }, async () => { for (let y; (y = q.shift());) try { V[y[0]] = Object.fromEntries(Object.entries(await met(y[1][0], y[1][1])).map(([d, x]) => [d, [x.b, x.z >= 1 ? 80 : 10]])); } catch {} }));
      if (!Object.keys(V).length) throw new Error("počasie"); return V;
    },
    hotely(H, ch) { H.replaceChildren(el("p", "nic", ch ? T("Vyberte mesto a dátumy. Voľné ubytovanie aj s cenou otvoríme na Bookingu.") : T("Voľné ubytovanie aj s cenou ukáže Booking pre vaše dátumy.")), ...(ch === "datum" ? [tlac(T("Vybrať dátumy"), () => $("bdat").click(), "dalej", "kal")] : [])); },
    async obnov() {
      if (Date.now() - (O.skusal || 0) < 6e4) return; O.skusal = Date.now();
      try { const r = await fetch(NAST.data, { cache: "no-store", signal: AbortSignal.timeout(20000) }); if (!r.ok) throw 0; const d = await r.json(); if (!Array.isArray(d.lety) || d.lety.length <= 200 || !d.letiska || !d.lety.every(l => Array.isArray(l) && typeof l[3] === "string" && l[5] > 0)) throw 0; O.zlyhalo = false; O.data = d; nacitaj(); } catch { O.zlyhalo = true; if (D) stav(); }
    },
    oAppke() {
      const w = el("div", "kup"); w.append(...[[T("Ochrana súkromia"), "sukromie.html"], [T("Zdroje a licencie"), "zdroje.html"]].map(([t, u]) => tlac(t, () => panel(t, () => { const f = el("iframe"); f.src = u + (JAZ === "en" ? "#en" : ""); f.title = t; f.style.cssText = "width:100%;height:60vh;border:0;background:#fff;border-radius:12px"; return [f]; })))); return [w];
    },
    /* Natívny doplnok TelefonPlugin (WidgetPlugin.swift). V prehliadači nie je, vtedy ostáva webové správanie. */
    telefon: () => Cap().Telefon || null,
    doKalendara(x, h) {
      const tz = pasma(), l = y => `${y.a}: ${y.z} ${y.o.slice(11, 16)} → ${y.k} ${y.p.slice(11, 16)}`; return Cap().Telefon.kalendar({ nazov: T`Výlet: ${J.mn(x.m)}`, od: J.ms(x.t.o, tz[x.t.z]), do: J.ms(x.s.p, tz[x.s.k]), miesto: J.mn(x.m), poznamka: [l(x.t), l(x.s), P.hotel && h ? h.n : ""].filter(Boolean).join("\n") }).catch(() => zlyOdkaz(T("Kalendár sa nepodarilo otvoriť.")));
    },
    /* Pripomienky kúpených letov plánuje priamo telefón, bez servera. */
    zapnute: localStorage.getItem("letenky-pripomienky") === "1", chyba: "",
    async naplanuj() {
      const L = LN(); if (!L) return; const st = (await L.getPending()).notifications; if (st.length) await L.cancel({ notifications: st.map(n => ({ id: n.id })) }); if (!O.zapnute) return 0;
      const N = []; for (const u of ULO.filter(kupa)) for (const p of J.pripomienky(u, pasma(), (S.letiska || J.PREDVOLENE)[0])) if (p.od > Date.now()) N.push({ id: N.length + 1, title: p.n, body: p.t, schedule: { at: new Date(p.od), allowWhileIdle: true } });
      N.sort((a, b) => a.schedule.at - b.schedule.at); if (N.length) await L.schedule({ notifications: N.slice(0, 60) }); return N.length;
    },
    /* Údaje pre widget na ploche: najbližší kúpený výlet a najlacnejšie letenky. Počíta sa v telefóne, nič sa neodosiela. */
    widgetData(teraz = Date.now()) {
      const tz = pasma(), u = ULO.filter(y => kupa(y) && J.ms(y.t.o, tz[y.t.z]) > teraz).sort((a, b) => (a.t.o < b.t.o ? -1 : 1))[0], od = J.plus(dnesD(), 1);
      const x = ["den", "viac"].flatMap(typ => J.kombinuj(D, { typ, od }).filter(y => !J.domace(D, y) && !NAV.includes(y.m)).slice(0, 1)).sort((a, b) => a.cena - b.cena)[0];
      return { verzia: 1, jazyk: JAZ, vylet: u ? { mesto: J.mn(u.m), odlet: Math.round(J.ms(u.t.o, tz[u.t.z]) / 1000), trasa: `${u.t.z} → ${u.t.k}`, cas: u.t.o.slice(11, 16) } : null, tip: x ? { mesto: J.mn(x.m), cena: Math.round(x.cena * S.osob), osob: +S.osob, termin: termin(x), odlet: Math.round(J.ms(x.t.o, tz[x.t.z]) / 1000) } : null, ceny: Math.round(Date.parse(D.kedy) / 1000) };
    },
    async widget() { const W = Cap().Widget; if (W && D) await W.uloz({ json: JSON.stringify(O.widgetData()) }); },
    async prepni(z) {
      O.chyba = ""; if (z) { const p = await LN().requestPermissions().catch(() => ({})); if (p.display !== "granted") { O.chyba = T("Upozornenia povoľte v Nastaveniach iPhonu pre túto appku."); return kresli(); } }
      O.zapnute = z; localStorage.setItem("letenky-pripomienky", z ? "1" : "0"); await O.naplanuj(); kresli();
    },
    upozornenia() {
      const k = riadkova("zvon", T("Pripomienky letov")), w = el("div", "kup"); k.open = O.otv; k.ontoggle = () => { O.otv = k.open; };
      if (!LN()) k.append(el("p", "meta", T("Pripomienky fungujú v appke na iPhone."))); else { w.append(tlac(O.zapnute ? T("Vypnúť") : T("Zapnúť pripomienky"), () => O.prepni(!O.zapnute), O.zapnute ? "" : "hl", "zvon")); k.append(el("p", O.zapnute ? "spolu" : "meta", T("Pripomenieme check-in, večer pred odletom a cestu na letisko"))); k.append(w); }
      if (O.chyba) k.append(el("p", "chyba", O.chyba)); return k;
    }
  };
  return O;
})();
/* Náhrada za upozornenia.js: serverové správy na iPhone potrebujú platený účet Apple, zatiaľ sú tu len pripomienky v telefóne. */
let upCas = 0; const upSync = async () => upZmena(), upVypni = async () => {}, upVie = () => false, upKarta = () => {};
const upZmena = () => { clearTimeout(upCas); upCas = setTimeout(() => { OBCHOD.naplanuj().catch(() => {}); OBCHOD.widget().catch(() => {}); }, 800); };
