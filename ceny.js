#!/usr/bin/env node
/* Ceny ubytovania (Xotelo) pre najlacnejšie viacdňové výlety. Výsledok: docs/ceny.js
   Kľúč "Mesto|príchod|odchod" -> [[kľúč hotela, názov, druh, hodnotenie, km od centra, € Booking/noc, € najnižšie/noc, kde, € Booking pre 1, € najnižšie pre 1, [číslo portálu v CENY.p, € pre 1, …]]] */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { json, vsetky, upozorni, VYP } = require("./zber.js"), { T } = J, EN = require("./docs/en.js"), SUK = require("./sukromne.js"), STR = require("./strazca.js"), UCTY = require("./ucty.js"), PUSH = require("./push.js");
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, "nastavenia.json"), "utf8")), cfg = CFG.ubytovanie, CIEL = path.join(__dirname, "docs/ceny.js");
const nacitaj = f => { const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs", f), "utf8"))(w); return w; };
const vaha = h => (h.r * h.c + 4 * 40) / (h.c + 40);

/* Termíny, ku ktorým zistíme ceny hotelov: najlacnejšie výlety zvlášť pre každú skupinu letísk, aby ich mal každý. Prvý termín mesta je celkovo najlacnejší. */
function vylety(D) {
  const od = J.plus(new Date().toLocaleDateString("sv"), 1), mesta = new Map();
  for (const { z, terminov } of cfg.skupiny) {
    const m = new Map(), n = new Map();
    for (const x of J.kombinuj({ ...J.preDomov(D, z), daleko: {} }, { typ: "viac", od })) { if (J.domace(D, x)) continue; const k = [x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|"); if (!m.has(k) || m.get(k).cena > x.cena) m.set(k, { k, m: x.m, a: J.prichod(x), b: x.s.o.slice(0, 10), noci: J.hotelNoci(x), cena: x.cena }); }
    for (const v of [...m.values()].sort((a, b) => a.cena - b.cena)) { const l = n.get(v.m) || []; if (l.length >= terminov || l.some(y => y.noci === v.noci)) continue; l.push(v); n.set(v.m, l); const M = mesta.get(v.m) || []; if (!M.some(y => y.k === v.k)) M.push(v); mesta.set(v.m, M); }
  }
  return [...mesta.values()].map(l => l.sort((a, b) => a.cena - b.cena)).sort((a, b) => a[0].cena - b[0].cena).slice(0, cfg.miest);
}
/* Najlacnejšie výlety do dvoch miest: pre každé mesto jeho časť pobytu. */
function dvojice(D) {
  const naj = new Map(), von = new Map(); for (const x of J.dveMesta(D, { od: J.plus(new Date().toLocaleDateString("sv"), 1) })) { const k = [x.m, x.m2].sort().join("|"), l = naj.get(k) || []; if (l.length < 3 && !l.some(y => y.noci === x.noci)) l.push(x); naj.set(k, l); }
  for (const x of [...naj.values()].flat()) { const s = J.stred(x); for (const [m, a, b] of [[x.m, J.prichod(x), s], [x.m2, s, x.s.o.slice(0, 10)]]) von.set([m, a, b].join("|"), { k: [m, a, b].join("|"), m, a, b }); } return [...von.values()];
}
const kandidati = M => { const v = M.hotely.map(h => ({ ...h, km: J.km(M.c, h) })).filter(h => h.r >= 3.9 && h.km <= (M.ostrov ? 45 : 3.5)).sort((a, b) => vaha(b) - vaha(a));
  const p = Math.ceil(cfg.hotelov / 4); return [...v.filter(h => h.d === "h").slice(0, cfg.hotelov - 2 * p), ...v.filter(h => h.d === "p").slice(0, p), ...v.filter(h => h.d === "a").slice(0, p), ...v.filter(h => h.d === "o").slice(0, cfg.hostelov ?? 3)]; };
/* Ceny toho istého hotela na rôznych portáloch: Booking a sedem najlacnejších, od najnižšej. */
const portaly = s => { const m = new Map(); for (const x of s) if (x.name && !(m.get(x.name)?.rate <= x.rate)) m.set(x.name, x); const l = [...m.values()].sort((a, b) => a.rate - b.rate), b = l.find(x => x.code === "BookingCom"); return [...new Set([...l.slice(0, b ? 7 : 8), ...(b ? [b] : [])])].sort((a, b) => a.rate - b.rate).map(x => [x.name, x.rate]); };
/* Najnižšiu cenu berieme od veľkých portálov alebo priamo od hotela. Menej známeho predajcu len vtedy, keď nikto iný izbu nemá. */
const najnizsia = s => { const d = s.filter(x => J.predajca(x.name) !== "neznamy"); return (d.length ? d : s).reduce((a, x) => (x.rate < a.rate ? x : a)); };
const cena = (v, h, osob = 1) => json("https://data.xotelo.com/api/rates?" + new URLSearchParams({ hotel_key: h.k, chk_in: v.a, chk_out: v.b, currency: "EUR", adults: osob, rooms: 1 }), { headers: { "User-Agent": "letenky-mobil/1.0" } }).then(r => {
  const s = (r.result?.rates || []).filter(x => x.rate > 5); if (!s.length) return [];
  const b = s.find(x => x.code === "BookingCom"), n = najnizsia(s);
  return [{ v, h, b: b?.rate || 0, n: n.rate, kde: n.name, p: portaly(s) }];
});
/* Výlety, ktorých skutočná cena (letenky, doprava, ubytovanie) je pod limitom a sú nové alebo aspoň o X % lacnejšie. */
function moznosti(D0, V, u, vynechat = []) {
  const D = J.preDomov(D0, u.letiska), cas = { casOd: u.casOd, casDo: u.casDo };
  const zajtra = J.plus(new Date().toLocaleDateString("sv"), 1), von = [], bat = { druh: u.bat, kusov: u.batks || 1, osob: u.osob }, dop = x => { const q = J.doprava(x, u.osob, { daleko: D.daleko }); return (x.cena + x.bat) * u.osob + q.ciel + q.domov; };
  const skus = (typ, x, suma, h) => { if (!J.domace(D, x) && !vynechat.includes(x.m)) von.push({ typ, x, suma, h }); };
  for (const x of J.kombinuj(D, { typ: "den", od: zajtra, bat, ...cas })) skus("den", x, dop(x));
  for (const x of J.kombinuj(D, { typ: "viac", od: zajtra, bat, ...cas })) {
    if (u.spanie === "bez") { skus("viac", x, dop(x)); continue; }
    const h = (V[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")] || []).filter(y => y[5] && y[3] >= u.hodnotenie_od && (y[2] !== "o" || u.spanie === "hostel")).sort((a, b) => J.izby(a, u.osob) - J.izby(b, u.osob))[0];
    if (h) skus("viac", x, dop(x) + J.pobyt(J.izby(h, u.osob), J.hotelNoci(x), 1, cfg.dane_a_poplatky), h);
  }
  return von;
}
function vyhodne(D, V, stav, u = CFG.upozornit_spolu, pokles = CFG.upozornit_pri_zlacneni_o_percent, vynechat = []) {
  const dnes = new Date().toLocaleDateString("sv"), von = [], naj = new Map();
  for (const y of moznosti(D, V, u, vynechat)) { const k = [y.typ, J.kluc(y.x)].join("|"); if (y.suma <= u[y.typ + "_do_eur"] && (!naj.has(k) || naj.get(k).suma > y.suma)) naj.set(k, y); }
  for (const [k, y] of naj) if (stav[k] == null || y.suma <= stav[k] * (1 - pokles / 100)) { stav[k] = Math.round(y.suma); von.push(y); }
  for (const k of Object.keys(stav)) if (k.split("|")[3] <= dnes) delete stav[k];
  return von.sort((a, b) => a.suma - b.suma);
}
/* Nedeľný súhrn: najlepší jednodňový a dva viacdňové výlety z rôznych miest (cena, čas na mieste, zľava oproti bežnej cene). */
function suhrn(D, V, u, vynechat = []) {
  const B = J.bezne(D, D.hist), l = moznosti(D, V, u, vynechat).map(y => ({ ...y, pct: J.hodnot(y.x, B)?.pct || 0 })).map(y => ({ ...y, s: (1 + Math.max(0, y.pct) / 50) * Math.sqrt(y.x.hodin) / y.suma })).sort((a, b) => b.s - a.s), von = [];
  const ber = (typ, n) => { for (const y of l) { if (von.length >= n) return; if ((!typ || y.typ === typ) && !von.some(z => z.x.m === y.x.m)) von.push(y); } };
  ber("den", 1); ber("viac", 3); ber(null, 3); return von;
}
/* Nedeľa, za ktorú treba poslať súhrn, alebo null. Zmeškanú nedeľu dobehne pri ďalšej kontrole. */
const nedela = (dnes, posledna) => { const n = J.plus(dnes, -J.dow(dnes)); return posledna === n || (!posledna && n !== dnes) ? null : n; };
/* Lety na 4. až 6. mesiac (docs/data2.js) len na stráženie uložených výletov, do tipov nejdú. */
const sDalsimi = D => { try { const d = nacitaj("data2.js").DATA2, posl = D.lety.reduce((a, l) => (l.o > a ? l.o : a), "").slice(0, 10); return { ...D, dalsie: { letiska: d.letiska, lety: d.lety.filter(l => l[3].slice(0, 10) > posl).map(([a, z, k, o, p, c]) => ({ a, z, k, o, p, c })) } }; } catch { return D; } };
/* Tesne pred správou overí ceny letov Ryanairu. Do každého mesta skúša termíny od najlacnejšieho, kým overený nie je lacnejší ako zvyšok. Tip, ktorý medzitým zdražel nad limit alebo sa vypredal, neposiela; dá sa ohlásiť neskôr. Keď sa cena overiť nedá, tip nevynechá. */
const pamat = new Map();
async function over(v, u, tipy, P, ziva = zivaCena) {
  const von = [], mesta = new Map(); let n = 0;
  for (const y of v) {
    if (mesta.get(y.typ + y.x.m) <= y.suma || n >= 10) { von.push(y); continue; } n++;
    const x = { ...y.x, t: { ...y.x.t }, s: { ...y.x.s } }; let zmena = 0, von_ = false;
    for (const l of [x.t, x.s]) if (l.a === "FR") { const k = [l.z, l.k, l.o].join(); try { if (!P.has(k)) P.set(k, await ziva(l)); const c = P.get(k); if (c == null) von_ = true; else { zmena += c - l.c; l.c = c; } } catch {} }
    const suma = y.suma + zmena * u.osob, kl = [y.typ, J.kluc(y.x)].join("|");
    if (von_ || suma > u[y.typ + "_do_eur"]) { delete tipy[kl]; continue; }
    x.cena = Math.round((x.t.c + x.s.c) * 100) / 100; tipy[kl] = Math.round(suma); mesta.set(y.typ + y.x.m, Math.min(suma, mesta.get(y.typ + y.x.m) ?? Infinity)); von.push({ ...y, x, suma });
  }
  return von.sort((a, b) => a.suma - b.suma);
}
async function zivaCena(l) {
  const d = l.o.slice(0, 10), h = l.o.slice(11), r = await json("https://services-api.ryanair.com/farfnd/v4/oneWayFares?" + new URLSearchParams({ departureAirportIataCode: l.z, arrivalAirportIataCode: l.k, outboundDepartureDateFrom: d, outboundDepartureDateTo: d, outboundDepartureTimeFrom: h, outboundDepartureTimeTo: h, currency: "EUR", adultPaxCount: 1, market: "sk-sk" }));
  const f = r.fares.find(y => y.outbound.departureDate.slice(0, 16) === l.o && y.outbound.price.currencyCode === "EUR"); return f ? f.outbound.price.value : null;
}
/* Dnešná cena vybraného hotela na noc bez daní: z dennej kontroly, inak jedným dopytom za deň. Vráti [cena, "B" Booking | "N" najnižšia inde] alebo null. */
const hotPam = new Map();
function cenaHotela(V, v, k, osob) {
  const o = Math.min(2, osob), f = (b, n) => (b ? [b, "B"] : n ? [n, "N"] : null), r = o === 1 && V[[v.m, v.a, v.b].join("|")]?.find(y => y[0] === k); if (r) return f(r[8], r[9]);
  const id = [k, v.a, v.b, o].join(); if (!hotPam.has(id)) { if (hotPam.size >= 150) return null; hotPam.set(id, cena(v, { k }, o).then(l => (l[0] ? f(l[0].b, l[0].n) : null), () => null)); } return hotPam.get(id);
}
const menoHotela = (m, k) => { try { return Object.values(nacitaj(`mesta/${J.slug(m)}.js`).MESTO)[0].hotely.find(h => h.k === k)?.n || ""; } catch { return ""; } };
/* Všetky správy pre jedného človeka. st = čo sme mu už poslali, posli = kam; stav sa uloží až po prijatí správy, inak sa skúsi znova nabudúce. */
const citajNove = () => { const w = {}; try { new Function("window", fs.readFileSync(path.join(__dirname, "docs/nove.js"), "utf8"))(w); } catch {} return w.NOVE || []; };
async function spravy(D, V, dnes, n, st, posli, uloz, hotel = cenaHotela, noveT = citajNove()) {
  const u = n ? { ...CFG.upozornit_spolu, osob: n.osob, den_do_eur: n.den, viac_do_eur: n.viac, hodnotenie_od: n.hod, bat: n.bat, batks: n.batks, letiska: n.letiska, casOd: n.casOd, casDo: n.casDo, spanie: n.spanie } : CFG.upozornit_spolu, von = { zmien: 0, strazene: 0, tipov: 0, suhrn: 0, hotely: 0 }; J.jazyk(n?.jazyk === "en" ? EN : null);
  const MES = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), en = n?.jazyk === "en", d = s => (en ? `${+s.slice(8, 10)} ${MES[+s.slice(5, 7) - 1]}` : `${+s.slice(8, 10)}. ${+s.slice(5, 7)}.`), kedy = x => d(x.t.o) + (x.noci ? " – " + d(x.s.o) : ""), dalsie = k => (k > 0 ? "\n" + T`Ďalšie v appke: ${k}` : ""), e = c => (en ? c.toFixed(2) : c.toFixed(2).replace(".", ",")) + " €", doma = J.mojeLetiska(u.letiska)[0], odk = x => (x.t.z !== doma && J.DOMACE[x.t.z] ? " " + (en ? `from ${J.mn(J.DOMACE[x.t.z].n)}` : `z ${J.DOMACE[x.t.z].g}`) : "");
  // Text sa skladá naraz pred odoslaním, lebo jazyk je spoločné nastavenie.
  if (n?.kupene?.length) { const z0 = { ...st.zmeny }, z = await STR.zmeny(n.kupene, D, z0, dnes); von.zmien = z.length;
    if (!z.length || await posli(T`Zmena letu: ${z[0].x.m}`, z.slice(0, 4).map(y => T`${y.l.z} → ${y.l.k} ${d(y.l.o)} o ${y.l.o.slice(11)}` + ": " + (y.z.typ === "posun" ? T`nový čas je asi ${y.z.o.slice(11)}` : T("let nie je v letovom poriadku"))).join("\n") + "\n" + T("Overte si to v e-maile od aerolínie."), "#v=" + J.zabal(z[0].x, u.osob))) { st.zmeny = z0; uloz(); } }
  if (n) { const DS = D.dalsie ? { ...D, letiska: { ...D.dalsie.letiska, ...D.letiska }, vsetky: [...D.lety, ...D.dalsie.lety] } : D, s = { ...st.ulozene }, z = SUK.straz(DS, n, s, dnes); von.strazene = z.length;
    // Do troch zmien príde každá zvlášť, aby ťuknutie otvorilo práve ten výlet.
    let ok = !z.length; for (const g of z.length > 3 ? [z] : z.map(y => [y])) if (await posli(g[0].x.cena < g[0].bolo ? T`Uložený výlet ${g[0].x.m} zlacnel: ${e(g[0].x.cena)}` : T`Uložený výlet ${g[0].x.m} zdražel: ${e(g[0].x.cena)}`, g.slice(0, 5).map(y => T`${y.x.m}, ${kedy(y.x)}: ${e(y.bolo)} → ${e(y.x.cena)} na osobu`).join("\n") + dalsie(g.length - 5), "#v=" + J.zabal(g[0].x, u.osob, g[0].hotel))) ok = true; else for (const y of g) s[y.k] = y.bolo;
    if (ok) { st.ulozene = s; uloz(); }
    const so = { ...st.okruhy }, zo = SUK.strazOkruhy(DS, n, so, dnes); von.okruhov = zo.length; let oko = !zo.length;
    for (const y of zo.slice(0, 3)) { const m = y.z.map(q => J.mn(q.m)).join(" → "); if (await posli(y.x.cena < y.bolo ? T`Uložený okruh ${m} zlacnel` : T`Uložený okruh ${m} zdražel`, T`Letenky ${kedy(y.x)}: ${e(y.bolo)} → ${e(y.x.cena)} na osobu`, "#c=" + y.kod)) oko = true; else so[y.k] = y.bolo; }
    if (oko && (n.okruhy?.length || Object.keys(st.okruhy || {}).length)) { st.okruhy = so; uloz(); }
    const h = { ...st.hotely }, w = await SUK.strazHotely(DS, n, h, (v, k, o) => hotel(V, v, k, o), cfg.dane_a_poplatky, dnes); von.hotely = w.length;
    for (const y of w) if (!await posli(T`Hotel pri výlete ${y.x.m} zlacnel: asi ${y.je} €`, `${menoHotela(y.x.m, y.hotel) || J.mn(y.x.m)}, ${kedy(y.x)}: ${y.bolo} € → ${y.je} €\n` + (u.osob > 1 ? T("Odhad za izbu pre dvoch na celý pobyt aj s daňami.") : T("Odhad za celý pobyt aj s daňami.")), "#v=" + J.zabal(y.x, u.osob, y.hotel) + ".h")) h[y.k] = y.bolo;
    if (JSON.stringify(h) !== JSON.stringify(st.hotely || {})) { st.hotely = h; uloz(); } }
  if (n && n.trasy !== false) { const moje = J.mojeLetiska(u.letiska), bolo = new Set(st.trasy || []), kl = y => [y.a, y.z, y.k].join("|"), w = noveT.filter(y => moje.includes(y.z) && y.d >= J.plus(dnes, -4) && !bolo.has(kl(y))); von.trasy = w.length;
    if (w.length && await posli(w.length === 1 ? T`Nová trasa: ${w[0].z} → ${J.mn(w[0].m)}` : T`Nové trasy z vašich letísk: ${w.length}`, w.slice(0, 5).map(y => `${y.z} → ${J.mn(y.m)} (${{ FR: "Ryanair", W6: "Wizz Air" }[y.a] || y.a})`).join("\n"), w.length === 1 ? `#t=${w[0].z}.${w[0].k}` : "#t=nove")) { st.trasy = [...bolo, ...w.map(kl)].slice(-60); uloz(); } }
  const tipy = { ...st.tipy }, prve = y => y.typ + y.x.m, v = await over(vyhodne(D, V, tipy, u, undefined, n?.navstivene), u, tipy, pamat), m = new Set(), t = v.filter(y => !m.has(prve(y)) && m.add(prve(y))).slice(0, 5); von.tipov = v.length;
  const sumy = y => { const a = Math.round(y.suma), l = Math.round(y.x.cena * u.osob); return y.h ? T`asi ${a} € spolu, letenky ${l} € (hotel ${y.h[1]}, ${y.h[3]}/5)` : y.x.noci ? T`asi ${a} € spolu, letenky ${l} € (bez ubytovania)` : T`asi ${a} € spolu, letenky ${l} € (jeden deň)`; };
  if (!t.length || await posli(T`Výhodné výlety pre ${u.osob}: ${t[0].x.m} asi ${Math.round(t[0].suma)} €`, t.map(y => `${J.mn(y.x.m)}${odk(y.x)}, ${kedy(y.x)}: ${sumy(y)}`).join("\n") + dalsie(v.length - t.length), "#v=" + J.zabal(t[0].x, u.osob, t[0].h?.[0]))) { st.tipy = tipy; uloz(); }
  else console.log("Upozornenia: správu sa nepodarilo odoslať, skúsim znova nabudúce.");
  const ned = n?.suhrn === false ? null : nedela(dnes, st.suhrn);
  if (ned) { const w = suhrn(D, V, u, n?.navstivene); von.suhrn = w.length;
    if (w.length && await posli(T`Nedeľný súhrn: ${w.map(y => J.mn(y.x.m)).join(", ")}`, w.map((y, i) => `${i + 1}. ${J.mn(y.x.m)}${odk(y.x)}, ${kedy(y.x)}: ${sumy(y)}, ${T`${Math.floor(y.x.hodin)} h na mieste`}${y.pct >= 10 ? ", " + T`letenky o ${y.pct} % pod bežnou cenou` : ""}`).join("\n"), "#v=" + J.zabal(w[0].x, u.osob, w[0].h?.[0]), w.map(y => [J.mn(y.x.m), "#v=" + J.zabal(y.x, u.osob, y.h?.[0])]))) { st.suhrn = ned; uloz(); } }
  return von;
}
/* Kto má upozornenia zapnuté v účte, dostane ich do telefónu podľa svojho nastavenia. ntfy ostáva, len keď ich nemá zapnuté nikto. */
async function oznam(D, V, dnes = new Date().toLocaleDateString("sv")) {
  if (!CFG.upozornit_spolu || process.argv.includes("--ticho")) return;
  const stav = SUK.stav(), uloz = () => SUK.ulozStav(stav); let ucty = []; D = sDalsimi(D);
  try { ucty = await UCTY.nacitaj(); } catch (e) { console.error("Účty: " + e.message); await upozorni("Čistý úlet: účty nedostupné", "Server sa nevie prihlásiť k účtom, upozornenia do telefónu dnes neprídu."); }
  if (ucty.length) { const U = (stav.ucty ??= {}), S = { zmien: 0, strazene: 0, tipov: 0, suhrn: 0, hotely: 0 }; let ok = 0, zle = 0;
    for (const u of ucty) { const st = (U[u.id] ??= {}), von = await spravy(D, V, dnes, u.n, st, async (nadpis, text, h) => { const r = await Promise.all(u.s.map(s => PUSH.posli(s, { n: nadpis, t: text, h: h || "" }).catch(e => (console.error("Telefón: " + e.message), false)))); r.some(Boolean) ? ok++ : zle++; return r.some(Boolean); }, uloz); for (const k of Object.keys(S)) S[k] += von[k]; }
    for (const k of Object.keys(U)) if (!ucty.some(u => u.id === k)) delete U[k]; uloz();
    return console.log(`Upozornenia do telefónu: ${ucty.length} účtov, ${ok} správ odoslaných, ${zle} zlyhalo, ${S.zmien} zmien letov, ${S.tipov} výhodných výletov, ${S.hotely} lacnejších hotelov`); }
  if (!process.env.NTFY_TEMA) return console.log("Upozornenia: chýba NTFY_TEMA, nič neposielam ani neoznačujem.");
  const { n, nove } = SUK.preber();
  if (nove) await upozorni("Čistý úlet: nastavenie prevzaté", `Uložené výlety: ${n.ulozene.length}, vynechané mestá: ${n.navstivene.length}. Limit pre ${n.osob}: jeden deň ${n.den} €, viac dní ${n.viac} €.`);
  const v = await spravy(D, V, dnes, n, stav, upozorni, uloz); console.log(`Upozornenia cez ntfy: ${v.tipov} výhodných výletov, ${v.strazene} zmien ceny`);
}
async function main() {
  const D = nacitaj("data.js").DATA; D.lety = D.lety.map(([a, z, k, o, p, c, e]) => ({ a, z, k, o, p, c, e })); try { D.hist = nacitaj("historia.js").HISTORIA; } catch {}
  let S = null; try { S = nacitaj("ceny.js").CENY; } catch {}
  if (!process.argv.includes("--znova") && S?.kedy && S.kedy >= D.kedy) { console.log("Ubytovanie je k dnešným letom už skontrolované."); return oznam(D, S.v); }
  if (VYP.includes("HOT")) { fs.writeFileSync(CIEL, "window.CENY=" + JSON.stringify({ kedy: new Date().toISOString(), dane: cfg.dane_a_poplatky, p: [], v: {} }) + ";\n"); console.log("Ubytovanie: zdroj je vypnutý."); return oznam(D, {}); }
  /* Ceny zisťujeme pre jedného človeka. Izba pre dvoch je do overenia odhad: cena pre jedného + 20 %. */
  const V = {}, zapis = x => (V[x.v.k] ??= []).push([x.h.k, x.h.n, x.h.d, x.h.r, +x.h.km.toFixed(1), dva(x.b), dva(x.n), x.kde, x.b, x.n, x.p.flatMap(([k, c]) => [cislo(k), c])]), PO = [], cislo = k => { const i = PO.indexOf(k); return i < 0 ? PO.push(k) - 1 : i; }, dva = c => Math.round(c * 1.2);
  const vh = y => y.n / (y.h.r - 2.5);
  const z = vylety(D).map(l => { try { return { l, h: kandidati(Object.values(nacitaj(`mesta/${J.slug(l[0].m)}.js`).MESTO)[0]) }; } catch { return null; } }).filter(x => x?.h.length);
  const r1 = await vsetky(z.flatMap(x => x.h.map(h => ({ v: x.l[0], h }))), cfg.naraz, u => cena(u.v, u.h), 3000); r1.vysl.forEach(zapis);
  // Ďalšie termíny už len pri hoteloch, ktoré v prvom termíne vyšli najvýhodnejšie.
  const u2 = z.flatMap(x => { const n = r1.vysl.filter(y => y.v === x.l[0]).sort((a, b) => vh(a) - vh(b)).slice(0, 10).map(y => y.h); n.push(...r1.vysl.filter(y => y.v === x.l[0] && y.h.d === "o" && !n.includes(y.h)).map(y => y.h)); return x.l.slice(1).flatMap(v => n.map(h => ({ v, h }))); });
  const r2 = await vsetky(u2, cfg.naraz, u => cena(u.v, u.h), 3000); r2.vysl.forEach(zapis);
  // Dve mestá v jednom výlete: šesť najlepších hotelov na každú časť pobytu, ktorú ešte nemáme.
  const h6 = {}, u3 = dvojice(D).filter(v => !V[v.k]).flatMap(v => { try { h6[v.m] ??= kandidati(Object.values(nacitaj(`mesta/${J.slug(v.m)}.js`).MESTO)[0]).filter(h => h.d !== "o").slice(0, 6).concat(kandidati(Object.values(nacitaj(`mesta/${J.slug(v.m)}.js`).MESTO)[0]).filter(h => h.d === "o").slice(0, 1)); } catch { h6[v.m] = []; } return h6[v.m].map(h => ({ v, h })); });
  if (u3.length) try { const r3 = await vsetky(u3, cfg.naraz, u => cena(u.v, u.h), 3000); r3.vysl.forEach(zapis); console.log(`Dve mestá: ${r3.vysl.length} cien pre ${u3.length} dopytov`); } catch (e) { console.error("Dve mestá: " + e.message); }
  if (!Object.keys(V).length) throw new Error("žiadne ceny ubytovania");
  // Izba pre dvoch: skutočnú cenu zistíme len pri štyroch najvýhodnejších hoteloch termínu.
  const T1 = new Map(); for (const y of [...r1.vysl, ...r2.vysl]) { const l = T1.get(y.v.k) || []; l.push(y); T1.set(y.v.k, l); }
  const u4 = [...T1.values()].flatMap(l => [...new Set([...l.filter(y => y.b).sort((a, b) => a.b - b.b).slice(0, 2), ...l.filter(y => y.b).sort((a, b) => vh(a) - vh(b)).slice(0, 4)])].slice(0, 4).map(y => ({ v: y.v, h: y.h })));
  try { const r4 = await vsetky(u4, cfg.naraz, u => cena(u.v, u.h, 2), 3000); for (const y of r4.vysl) { const q = V[y.v.k]?.find(c => c[0] === y.h.k); if (q) { if (y.b && q[5]) q[5] = y.b; q[6] = y.n; } } console.log(`Pre dvoch: ${r4.vysl.length} cien pre ${u4.length} dopytov`); } catch (e) { console.error("Pre dvoch: " + e.message); }
  fs.writeFileSync(CIEL + ".tmp", "window.CENY=" + JSON.stringify({ kedy: new Date().toISOString(), dane: cfg.dane_a_poplatky, p: PO, v: V }) + ";\n"); fs.renameSync(CIEL + ".tmp", CIEL);
  console.log(`Ubytovanie: ${Object.keys(V).length} termínov v ${z.length} mestách, ${r1.vysl.length + r2.vysl.length} cien, ${r1.chyby + r2.chyby} chýb`);
  await oznam(D, V);
}
module.exports = { sDalsimi, najnizsia, portaly, vylety, over, spravy, dvojice, vyhodne, oznam, suhrn, nedela };
if (require.main === module && process.argv.includes("--len-oznam")) { const D = nacitaj("data.js").DATA; D.lety = D.lety.map(([a, z, k, o, p, c, e]) => ({ a, z, k, o, p, c, e })); oznam(D, nacitaj("ceny.js").CENY.v); }
else if (require.main === module) main().catch(e => { console.error("Ubytovanie: " + e.message); process.exit(1); });
