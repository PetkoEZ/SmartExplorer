"use strict";
/* Vlastná cesta z viacerých miest. Poradie miest a počet nocí volí človek, appka nájde najlacnejšie termíny.
   Medzi mestami: vlak, autobus alebo trajekt (J.SPOJE) a priame lety Ryanairu, ktorých ceny sa načítajú naživo.
   Keď Ryanair neodpovie alebo odmietne, vezmú sa lety z poslednej kontroly na serveri (docs/medzi/<mesto>.js). */
const TRV = { kam: new Map(), dni: new Map(), vyb: "", caka: 0, zle: new Set(), zal: new Set(), stop: 0 }, zast = () => (Array.isArray(S.cesta) ? S.cesta : (S.cesta = [])).filter(z => z && typeof z.m === "string").slice(0, 6);
const nastZast = l => { S.cesta = l; TRV.vyb = ""; kresli(); };
const tripOd = () => [J.plus(dnesD(), 1), D.lety.reduce((a, l) => (l.o > a ? l.o : a), "").slice(0, 10)];
const letiskaMesta = m => Object.keys(D.letiska).filter(k => D.letiska[k].m === m);
const frUrl = (c, p) => "https://services-api.ryanair.com/farfnd/v4/oneWayFares" + c + "?" + new URLSearchParams({ ...p, currency: "EUR" });
/* Po odmietnutí sa Ryanairu desať minút nepýtame. */
const tripJson = async u => { if (Date.now() < TRV.stop || D.vypnute?.includes("FR")) throw new Error("stop"); TRV.caka++; try { const r = await fetch(u, { signal: AbortSignal.timeout(9000) }).catch(e => { if (navigator.onLine !== false) TRV.stop = Date.now() + 6e5; throw e; }); if (!r.ok) { if (r.status === 403 || r.status === 429) TRV.stop = Date.now() + 6e5; throw new Error(r.status); } return await r.json(); } finally { TRV.caka--; } };
const tripPrekresli = () => { if (S.typ === "trip" && !TRV.caka) kresli(); };
const medziS = new Map(), medziMesto = m => { if (!medziS.has(m)) { TRV.caka++; medziS.set(m, new Promise((ok, zle) => skript(`medzi/${J.slug(m)}.js`, () => (window.MEDZI?.[m] ? ok(window.MEDZI[m].t) : zle(new Error("prázdne"))), () => zle(new Error("chýba")))).finally(() => { TRV.caka--; })); medziS.get(m).catch(() => medziS.delete(m)); } return medziS.get(m); };
const medziKam = (t, m) => { const V = {}, od = dnesD(); for (const [id, l] of Object.entries(t)) { const [z, k] = id.split("|"), n = D.letiska[k]?.m, c = Math.min(...l.filter(y => y[1].slice(0, 10) > od).map(y => y[3])); if (!n || n === m || D.domov.includes(k) || !(c < Infinity)) continue; const q = V[n] ??= { c, trasy: [] }; q.c = Math.min(q.c, c); q.trasy.push([z, k]); } return V; };
const medziDni = (l, z, k, mes) => Object.fromEntries((l || []).filter(y => y[1].startsWith(mes)).map(([a, o, p, c, n]) => [o.slice(0, 10), { a, z, k, c, o, p, ...(n ? { n } : {}) }]));
/* Kam sa z mesta dá priamo letieť s Ryanairom: {mesto: {c, trasy: [[z, k]]}} */
function kamLetiet(m) {
  if (TRV.kam.has(m)) return TRV.kam.get(m); const V = {}; TRV.kam.set(m, null); const [od, doo] = tripOd();
  Promise.all(letiskaMesta(m).map(async z => { const d = await tripJson(frUrl("", { departureAirportIataCode: z, outboundDepartureDateFrom: od, outboundDepartureDateTo: doo, adultPaxCount: 1, market: "sk-sk", limit: 300 })); for (const f of d.fares || []) { const k = f.outbound.arrivalAirport.iataCode, c = f.outbound.price.value, n = D.letiska[k]?.m; if (!n || n === m || J.DOMACE[k] && D.domov.includes(k)) continue; const q = V[n] ??= { c, trasy: [] }; q.c = Math.min(q.c, c); q.trasy.push([z, k]); } }))
    .then(() => TRV.kam.set(m, V), () => medziMesto(m).then(t => { TRV.zal.add(m); TRV.kam.set(m, medziKam(t, m)); }, () => { TRV.zle.add("kam|" + m); TRV.kam.set(m, { chyba: true }); })).finally(tripPrekresli); return null;
}
/* Čo sa pre výpadok siete nenačítalo, skúsime znova na ťuknutie alebo hneď po návrate siete. */
function tripZnova() { if (!TRV.zle.size) return; for (const k of TRV.zle) { const [d, id] = k.split("|"); TRV[d].delete(id); } TRV.zle.clear(); if (S.typ === "trip") kresli(); }
addEventListener("online", tripZnova);
/* Najlacnejší let trasy na každý deň mesiaca. */
function dniTrasy(z, k, mes) {
  const id = z + k + mes; if (TRV.dni.has(id)) return TRV.dni.get(id); TRV.dni.set(id, null);
  const m = D.letiska[z]?.m, zal = () => medziMesto(m).then(t => { if (!t[`${z}|${k}`]) throw new Error("chýba"); TRV.zal.add(m); TRV.dni.set(id, medziDni(t[`${z}|${k}`], z, k, mes)); }); // z uložených letov sa berie celé mesto, lebo ich trasy lieta aj iná aerolínia
  (TRV.zal.has(m) ? zal() : tripJson(frUrl(`/${z}/${k}/cheapestPerDay`, { outboundMonthOfDate: mes + "-01" })).then(d => TRV.dni.set(id, Object.fromEntries((d.outbound?.fares || []).filter(f => f.price && !f.soldOut && !f.unavailable).map(f => [f.day, { a: "FR", z, k, c: f.price.value, o: f.departureDate.slice(0, 16), p: f.arrivalDate.slice(0, 16) }]))), zal)).catch(() => { TRV.zle.add("dni|" + id); TRV.dni.set(id, {}); }).finally(tripPrekresli); return null;
}
const nocCeny = new Map();
/* Stredná cena izby za noc v meste zo všetkých známych termínov. */
function nocMesta(m) {
  if (S.spanie === "bez") return 0; const id = [m, S.osob, S.deti, S.bhod, S.spanie, CENY?.kedy].join(); if (nocCeny.has(id)) return nocCeny.get(id); if (!CENY) return 0;
  const l = Object.keys(CENY.v).filter(k => k.startsWith(m + "|")).map(k => castHotela(...k.split("|"))).filter(c => c.h && c.noci > 0).map(c => c.hotel / c.noci).sort((a, b) => a - b), v = l.length ? l[Math.floor(l.length / 2)] : 0; nocCeny.set(id, v); return v;
}
/* Hotel na presný termín, ak jeho cenu poznáme, inak stredná cena v meste. */
const nocT = new Map();
function hotelT(m, a, b, n) { if (S.spanie === "bez") return 0; const id = [m, a, b, S.osob, S.deti, S.bhod, S.spanie, CENY?.kedy].join(); if (!nocT.has(id)) { if (nocT.size > 4000) nocT.clear(); nocT.set(id, CENY && castHotela(m, a, b).hotel || 0); } return nocT.get(id) || nocMesta(m) * n; }
const susedia = m => { const q = kamLetiet(m); return new Set([...J.SPOJE.flatMap(s => (s[0] === m ? [s[1]] : s[1] === m ? [s[0]] : [])), ...(q && !q.chyba ? Object.keys(q) : [])]); };
const doMiest = () => { const m = new Map(), dom = new Set(D.domov); for (const l of D.lety) if (dom.has(l.z) && !dom.has(l.k)) { const n = D.letiska[l.k]?.m; if (n && !(m.get(n) <= l.c)) m.set(n, l.c); } return m; };
/* Čím sa dá ísť z a do b. Bez voľby človeka vyhrá pozemná doprava. */
function moznosti(z, i) { const a = z[i].m, b = z[i + 1].m, zem = J.spoj(a, b), q = kamLetiet(a), let0 = q && !q.chyba ? q[b] : null; return { zem, let0, nacitava: q === null, chyba: !!q?.chyba, cim: z[i].cim === "let" && let0 ? "let" : zem ? "zem" : let0 ? "let" : "" }; }
/* Lety z domu do mesta a z mesta domov. Zo vzdialených letísk len v hodinách, keď sa tam dá dostať. */
let ldPre = null, ldM = null;
function letyDomov(m) {
  const id = [D.lety.length, dnesD(), S.casOd, S.casDo].join(); if (ldPre !== D || ldM.id !== id) {
    ldPre = D; ldM = new Map(); ldM.id = id; const dom = new Set(D.domov), dal = D.daleko || {}, od = dnesD(), daj = n => ldM.get(n) || ldM.set(n, { tam: [], spat: [] }).get(n);
    for (const l of D.lety) { if (dom.has(l.z)) { const n = D.letiska[l.k]?.m; if (n && l.o.slice(0, 10) > od && !(S.casOd && l.o.slice(11) < S.casOd) && (!dal[l.z] || l.o.slice(11) >= dal[l.z].od)) daj(n).tam.push(l); } if (dom.has(l.k)) { const n = D.letiska[l.z]?.m; if (n && !(S.casOd && l.o.slice(11) < S.casOd) && !(S.casDo && (l.p.slice(0, 10) !== l.o.slice(0, 10) || l.p.slice(11) > S.casDo)) && (!dal[l.k] || (l.p.slice(11) <= dal[l.k].do && l.p.slice(11) >= "05:00"))) daj(n).spat.push(l); } }
  } return ldM.get(m) || { tam: [], spat: [] };
}
function najdiTrip(z) {
  const dom = new Set(D.domov), M = z.slice(0, -1).map((_, i) => moznosti(z, i)); if (M.some(m => !m.cim)) return M.some(m => m.nacitava) ? null : [];
  const dal = D.daleko || {}, tam = letyDomov(z[0].m).tam, spat = letyDomov(z.at(-1).m).spat;
  let caka = false; const lety = new Map();
  M.forEach((m, i) => { if (m.cim !== "let") return; const posun = z.slice(0, i + 1).reduce((a, y) => a + y.n, 0), mes = new Set(tam.flatMap(t => [0, 1].map(q => J.plus(t.o.slice(0, 10), posun + q).slice(0, 7)))); for (const [a, b] of m.let0.trasy) for (const q of mes) { const d = dniTrasy(a, b, q); if (!d) { caka = true; continue; } for (const [den0, l] of Object.entries(d)) { const id = i + den0, y = lety.get(id); if (!y || l.c < y.c) lety.set(id, l); } } });
  if (caka) return null;
  const bat = a => (+S.bat ? J.batLet(a, +S.bat, S.batv) * (+S.batks || 1) : 0), noc = x => x.Z.reduce((a, c, i) => a + hotelT(c.m, c.a, c.b, z[i].n), 0), cena = x => { const L = [x.t, x.s, ...x.H.filter(h => h.o)], centra = L.reduce((a, l) => a + [l.z, l.k].filter(k => !dom.has(k)).reduce((q, k) => q + (S.vlastne?.[k] ?? J.DOCENTRA[k] ?? 8), 0), 0), domov = [x.t.z, x.s.k].reduce((a, k) => a + (dal[k]?.cena || 0), 0); return Math.round((L.reduce((a, l) => a + l.c, 0) + x.H.filter(h => !h.o).reduce((a, h) => a + h.c, 0) + centra + domov) * S.osob + L.reduce((a, l) => a + bat(l.a) + babaLet(l), 0) + noc(x)); };
  const hop = (i, d) => (M[i].cim === "zem" ? { c: M[i].zem.cena, zem: M[i].zem } : lety.get(i + d)); let v = J.trip(z, tam, spat, hop, cena, S.ine); if (!v.length && !S.ine) v = J.trip(z, tam, spat, hop, cena, true); return v;
}
const bookMesto = (m, a, b) => "https://www.booking.com/searchresults" + (JAZ === "en" ? "" : ".sk") + ".html?" + new URLSearchParams({ ss: J.anglicky(m), checkin: a, checkout: b, selected_currency: "EUR" }) + bookOsoby();
function tripDetail(x) {
  const k = el("section", "karta"), let0 = l => { const w = el("div", "kup"); w.append(odchod(ext(T`Kúpiť ${AERO[l.a] || l.a}`, odkaz(l.a, l.z, l.k, l.o.slice(0, 10)), "hl"), [l])); k.append(listok(l), w); };
  k.append(el("h2", "", T("Celá cesta"))); let0(x.t);
  x.Z.forEach((c, i) => {
    const p = el("div", "jr"), t = el("div"), noc = hotelT(c.m, c.a, c.b, x.Z[i].noci0); t.append(el("b", "", c.m), el("small", "", `${den(c.a)} – ${den(c.b)}${noc ? ` · ${T`hotel asi ${Math.round(noc)} €`}` : ""}`)); p.append(t); if (c.a !== c.b) p.append(ext(T("Hotely"), bookMesto(c.m, c.a, c.b))); k.append(p);
    const h = x.H[i]; if (!h) return; if (h.o) return let0(h); const q = el("div", "jr"), r = el("div"); r.append(el("b", "", `${J.mn(c.m)} → ${J.mn(x.Z[i + 1].m)}`), el("small", "", T`${T(h.zem.cim)} asi ${trva(h.zem.min)}, okolo ${h.c} € na osobu`)); q.append(r, ext(T("Nájsť spojenie"), trasaMiest({ m: c.m }, x.Z[i + 1].m))); k.append(q);
  }); let0(x.s); k.append(taskaRiadok([x.t.a, ...x.H.filter(h => h.o).map(h => h.a), x.s.a]));
  { const L = [x.t, x.s, ...x.H.filter(h => h.o)], l = L.reduce((a, y) => a + y.c, 0) * S.osob, b = L.reduce((a, y) => a + (+S.bat ? J.batLet(y.a, +S.bat, S.batv) * (+S.batks || 1) : 0) + babaLet(y), 0), h = x.Z.reduce((a, c) => a + hotelT(c.m, c.a, c.b, c.noci0), 0), r = (t, v) => riadok(t, T`asi ${Math.round(v)} €`);
    k.append(r(T("Letenky"), l), ...(b ? [r(babatka() ? T("Navyše") : T("Batožina"), b)] : []), ...(h ? [r(T("Hotel"), h)] : []), r(T("Doprava"), x.suma - Math.round(l) - (b ? Math.round(b) : 0) - (h ? Math.round(h) : 0)), r(T("Spolu"), x.suma)); }
  if (x.s.k !== x.t.z) k.append(el("p", "vystraha", T`Vraciate sa na iné letisko (${letisko(x.s.k)}).`));
  k.append(el("p", "meta", T("Sú to samostatné letenky. Ak sa jeden let zruší alebo mešká, ostatné vám nemusia preplatiť. Najprv overte všetky ceny, až potom kupujte."))); return k;
}
function tripKresli() {
  if (!zast().length && !OKR.sam) return okruhKresli();
  const z = zast(), k = el("section", "karta"), O = [k], posl = z.at(-1), dom = doMiest(), spatM = new Set(D.lety.filter(l => D.domov.includes(l.k)).map(l => D.letiska[l.z]?.m));
  k.append(el("h2", "", T("Váš okruh"))); if (!z.length) k.append(el("p", "meta", T("Vyberte mestá v poradí, v akom ich chcete vidieť. Nájdeme najlacnejšie termíny.")));
  z.forEach((c, i) => {
    const r = el("div", "zast"), n = el("span", "nah"), t = el("span"), w = el("div", "krokc"), f = fotka(c.m), zmen = o => nastZast(z.map((y, q) => (q === i ? { ...y, ...o } : y))); if (f) n.append(f); t.append(el("b", "", c.m), el("small", "", sklon(c.n, T("noc"), T("noci"), T("nocí"))));
    const mi = kruh("minus", T`${J.mn(c.m)}: menej nocí`, () => zmen({ n: c.n - 1 }), ""), pl = kruh("plus", T`${J.mn(c.m)}: viac nocí`, () => zmen({ n: c.n + 1 }), ""); mi.disabled = c.n <= 1; pl.disabled = c.n >= 9; w.append(mi, pl, kruh("x", T`Odstrániť ${J.mn(c.m)}`, () => nastZast(z.filter((_, q) => q !== i)), "x")); r.append(n, t, w); k.append(r);
    if (i === z.length - 1) return; const m = moznosti(z, i), d = el("div", "medzi"); if (m.zem && m.let0) { const cp = el("div", "cipy"); cp.style.margin = 0; for (const [h, t0] of [["zem", T`${T(m.zem.cim)}, ${m.zem.cena} €`], ["let", T`letecky od ${Math.round(m.let0.c)} €`]]) { const b = tlac(t0, () => zmen({ cim: h })); b.setAttribute("aria-pressed", m.cim === h); cp.append(b); } d.append(cp); }
    else d.append(m.zem ? T`${T(m.zem.cim)} asi ${trva(m.zem.min)}, ${m.zem.cena} €` : m.let0 ? T`letecky od ${Math.round(m.let0.c)} €` : m.nacitava ? T("Hľadám spojenie…") : m.chyba ? T("Lety sa nepodarilo načítať, skúste neskôr.") : T("Priame spojenie nepoznáme.")); k.append(d);
    if (!m.zem && !m.let0 && !m.nacitava && !m.chyba) { const A = susedia(c.m), B = susedia(z[i + 1].m), L = [...A].filter(y => B.has(y) && !z.some(q => q.m === y) && D.letiska && letiskaMesta(y).length).slice(0, 6); if (kamLetiet(z[i + 1].m) !== null) { d.append(" ", L.length && z.length < 6 ? T("Cez ktoré mesto pôjdete?") : T("Zmeňte poradie alebo jedno mesto odstráňte.")); if (L.length && z.length < 6) { const cp = el("div", "cipy"); for (const y of L) cp.append(tlac(J.mn(y), () => nastZast([...z.slice(0, i + 1), { m: y, n: 1 }, ...z.slice(i + 1)]), "", "plus")); k.append(cp); } } }
  });
  /* výber ďalšieho mesta */
  if (z.length < 6) {
    const V = new Map(), je = new Set(z.map(y => y.m)); let nac = false;
    if (!posl) for (const [m, c] of [...dom].sort((a, b) => a[1] - b[1])) V.set(m, T`${J.mn(m)} od ${Math.round(c)} €`);
    else { const q = kamLetiet(posl.m); nac = q === null; for (const s of J.SPOJE) { const b = s[0] === posl.m ? s[1] : s[1] === posl.m ? s[0] : ""; if (b && !je.has(b)) V.set(b, `${J.mn(b)} · ${T(s[4])} ${s[2]} €`); } if (q && !q.chyba) for (const [m, y] of Object.entries(q).sort((a, b) => a[1].c - b[1].c)) if (!je.has(m) && !V.has(m)) V.set(m, T`${J.mn(m)} letecky od ${Math.round(y.c)} €`); }
    const pridaj = m => nastZast([...z, { m, n: 2 }]), c = el("div", "cipy"), L = [...V]; k.append(el("p", "n", posl ? T`Kam ďalej z mesta ${J.mn(posl.m)}?` : T("Kde začnete?"))); for (const [m, t] of L.slice(0, 6)) c.append(tlac(t, () => pridaj(m))); k.append(c);
    if (L.length > 6) { const p = el("label", "pole"), s = el("select"), o0 = el("option", "", T`Ďalšie mestá (${L.length - 6})`); p.style.margin = "10px 0 0"; o0.value = ""; s.setAttribute("aria-label", o0.textContent); s.append(o0); for (const [m, t] of L.slice(6)) { const o = el("option", "", t); o.value = m; s.append(o); } s.onchange = () => s.value && pridaj(s.value); p.append(s); k.append(p); }
    if (nac) k.append(el("p", "meta", T("Hľadám ďalšie lety…"))); else if (!L.length) k.append(el("p", "meta", T("Odtiaľto už ďalšie priame spojenie nepoznáme.")));
  }
  if (TRV.zle.size) { const w = el("div", "kup"); w.append(tlac(T("Skúsiť znova"), tripZnova, "", "znova")); k.append(el("p", "vystraha", T("Niektoré lety sa nepodarilo načítať.")), w); }
  { const w = el("div", "kup"); w.append(tlac(T("Späť na návrhy"), () => { OKR.sam = false; nastZast([]); scrollTo(0, 0); }, "", "spat"), tlac(T("Zmeniť letiská"), () => letiskaPanel(), "", "let")); k.append(w); }
  if (z.length) {
    O.push(...cestaOdkazu(z));
    if (!spatM.has(posl.m)) O.push(el("p", "vystraha", T`Z mesta ${J.mn(posl.m)} domov priamy let nepoznáme. Pridajte ešte jedno mesto, z ktorého sa vrátite.`));
    else { const v = najdiTrip(z), t = el("section", "karta");
      if (!v) t.append(el("p", "nic", T("Hľadám najlacnejšie termíny…"))); else if (!v.length) t.append(el("p", "nic", T("Pre túto cestu sme nenašli termín. Skúste iný počet nocí alebo poradie miest.")));
      else { for (const x of v) x.Z.forEach((c, i) => { c.noci0 = z[i].n; }); const bez0 = z.some(y => !nocMesta(y.m)), id = x => x.t.o + x.s.o, x = v.find(y => id(y) === TRV.vyb) || v[0]; t.append(el("h2", "", T("Najlacnejšie termíny"))); for (const y of v.slice(0, 5)) { const b = tlac("", () => { TRV.vyb = id(y); kresli(); }, "okno"), L = el("span"), R = el("span"); b.setAttribute("aria-pressed", y === x); L.append(el("b", "", `${den(y.t.o)} – ${den(y.s.o)}`), el("small", "", `${y.t.z} → ${y.t.k} · ${y.s.z} → ${y.s.k}`)); R.append(el("b", "", `${y.suma} €`), el("small", "", pre())); b.append(L, R); t.append(b); }
        t.append(el("p", "meta", S.spanie === "bez" ? T("V cene sú letenky a doprava, bez ubytovania.") : bez0 ? T("V cene sú letenky a doprava. Ceny hotelov pre niektoré mesto ešte nepoznáme.") : T("V cene sú letenky, doprava a približná cena hotelov."))); if (TRV.vyb && id(x) !== TRV.vyb) t.append(el("p", "meta", T("Vybraný termín už nenájdeme, ukazujeme najlacnejší."))); overCesta(x); t.append(...cestaCena(x)); if (z.slice(0, -1).some((y, i) => TRV.zal.has(y.m) && x.H[i]?.o)) t.append(el("p", "meta", T("Ceny letov medzi mestami sú z poslednej kontroly. Overte si ich pri kúpe."))); { const u = okrUsetri(z, x); if (u) t.append(u); } { const q = el("div", "kup"); q.append(okuTlac(z, x), tlac(T("Zdieľať cestu"), () => zdielCestu(z, x), "", "zdiel")); t.append(q); } pamCesta(z); O.push(t, tripDetail(x), ...okpProgram(z, x)); $("trip").replaceChildren(...O); return; }
      O.push(t); }
  }
  $("trip").replaceChildren(...O);
}
