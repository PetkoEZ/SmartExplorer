"use strict";
/* Okruh na mieru: človek povie, kam ho to ťahá, na koľko nocí a za koľko, appka prepočíta všetky spojenia miest a ukáže len to, čo sa zmestí do rozpočtu.
   Medzi mestami sa tu ide vlakom, autobusom alebo trajektom, lety medzi mestami si človek môže pridať pri ručnom skladaní. */
const OKR = { viac: false, sam: false, vsetko: false, pamat: new Map() };
const KRAJE = [["", T("Kamkoľvek"), ""], ["it", T("Taliansko"), "IT"], ["es", T("Španielsko a Portugalsko"), "ES PT"], ["bal", T("Balkán a Grécko"), "XK MK BG GR AL BA RS ME HR RO CY"], ["sev", T("Pobaltie, Poľsko a Fínsko"), "PL LT LV EE FI"], ["zap", T("Nemecko, Benelux a Paríž"), "FR BE NL DE CH"], ["gb", T("Británia"), "GB IE"]];
const OKR_NOCI = [["3-4", 3, 4], ["5-6", 5, 6], ["7-9", 7, 9], ["10-12", 10, 12]];
const okrN = () => { const o = S.okr || {}; return { kraj: KRAJE.some(k => k[0] === o.kraj) ? o.kraj : "", mesto: typeof o.mesto === "string" ? o.mesto : "", noci: OKR_NOCI.some(n => n[0] === o.noci) ? o.noci : "5-6", strop: +o.strop || 400, mes: /^20\d\d-\d\d$/.test(o.mes || "") ? o.mes : "" }; };
const okrZmen = o => { S.okr = { ...okrN(), ...o }; OKR.vsetko = false; kresli(); };
/* Výber oblasti alebo mesta: keď sú okruhy pod okrajom obrazovky, posunieme sa na ne, inak by to vyzeralo, že sa nič nestalo. */
const okrKam = o => { okrZmen(o); setTimeout(() => { const e = $("trip").children[1], y = e?.getBoundingClientRect().top; if (S.typ === "trip" && y > innerHeight * 0.55) scrollBy({ top: y - 90, behavior: bezPohybu() ? "auto" : "smooth" }); }, 60); };
const krajMesta = () => { const m = new Map(); for (const l of Object.values(VSETKO.letiska)) if (l.m) m.set(l.m, l.kraj); return m; };
/* Navrhnuté okruhy s presnou cenou ako v detaile, od najlacnejšieho. Vráti [{z, x}]. */
function okruhyNavrh() {
  const o = okrN(), id = JSON.stringify([o.kraj, o.mesto, o.noci, o.mes, S.osob, S.deti, S.bhod, S.spanie, S.bat, S.batv, S.batks, S.ine, S.casOd, S.casDo, S.letiska, S.vlastne, D.lety.length, D.kedy, CENY?.kedy, dnesD()]); if (OKR.pamat.has(id)) return OKR.pamat.get(id);
  const kraje = krajMesta(), kr = KRAJE.find(k => k[0] === o.kraj)[2].split(" "), [, min, max] = OKR_NOCI.find(n => n[0] === o.noci), dom = new Set(D.domov), osob = +S.osob, bat = a => (+S.bat ? J.batLet(a, +S.bat, S.batv) * (+S.batks || 1) : 0) / osob, baba = l => babaLet(l) / osob;
  const mesto = k => D.letiska[k]?.m, prenos = k => S.vlastne?.[k] ?? J.DOCENTRA[k] ?? 8, zDomu = k => (D.daleko || {})[k]?.cena || 0, L = [...new Set(J.SPOJE.flatMap(s => s.slice(0, 2)))].filter(m => (!o.kraj || kr.includes(kraje.get(m))) && !(S.detiVh && malicke() && (kopec(m) === 2 || m === "Benátky")));
  const tam = [], spat = []; for (const m of L) { const q = letyDomov(m); for (const l of q.tam) if (!o.mes || l.o.startsWith(o.mes)) tam.push({ m, d: J.prichod({ t: l }), h: l.z, c: l.c + prenos(l.k) + zDomu(l.z) + bat(l.a) + baba(l) }); for (const l of q.spat) spat.push({ m, d: l.o.slice(0, 10), h: l.k, c: l.c + prenos(l.z) + zDomu(l.k) + bat(l.a) + baba(l) }); }
  const N = J.okruhy({ tam, spat, noc: m => nocMesta(m) / osob, min, max, musi: o.mesto, mesta: new Set(L), ine: S.ine, noci: malicke() ? 2.5 : 1.5 }), R = [];
  for (const z of N.slice(0, 24)) { const v = najdiTrip(z)?.filter(x => !o.mes || x.t.o.startsWith(o.mes)); if (v?.length) R.push({ z, x: v[0] }); }
  R.sort((a, b) => a.x.suma - b.x.suma); if (OKR.pamat.size > 20) OKR.pamat.clear(); OKR.pamat.set(id, R); return R;
}
const okrVyber = (nazov, moznosti0, hodnota, zmena) => { const p = el("label", "pole"), s = el("select"); for (const [h, t] of moznosti0) { const o = el("option", "", t); o.value = h; s.append(o); } s.value = hodnota; s.onchange = () => zmena(s.value); p.append(el("span", "n", nazov), s); return p; };
const okrSpanie = h => { S.spanie = h; $("spanie").value = h; OKR.vsetko = false; kresli(); };
const okrNoci = z => sklon(z.reduce((a, y) => a + y.n, 0), T("noc"), T("noci"), T("nocí"));
function okrKarta({ z, x }) {
  const b = tlac("", () => { S.cesta = z.map(y => ({ ...y })); TRV.vyb = x.t.o + x.s.o; kresli(); scrollTo(0, 0); }, "okrk"), f = el("span", "okrf"), t = el("span", "okrt"), h = Math.round(x.Z.reduce((a, c, i) => a + hotelT(c.m, c.a, c.b, z[i].n), 0) / S.osob), l = Math.round(x.t.c + x.s.c + batO(x)); // batožina a bábätko sú v cene letenky ako v zozname výletov
  for (const y of z) { const q = fotka(y.m), s = el("span"); if (q) s.append(q); f.append(s); }
  const c = el("span", "okrc"); c.append(el("b", "", T`asi ${x.suma} €`), el("small", "", pre() + (+S.bat ? T(" s batožinou") : babatka() ? T(" s bábätkom") : "")), ...(S.osob > 1 ? [el("small", "", T`${Math.round(x.suma / S.osob)} € na osobu`)] : []));
  t.append(el("b", "", z.map(y => J.mn(y.m)).join(" → ")), el("small", "", `${den(x.t.o)} – ${den(x.s.o)} · ${okrNoci(z)}`), el("small", "", (S.spanie === "bez" ? T`letenky ${l} €, zvyšok doprava` : T`letenky ${l} €, hotely ${h} €, zvyšok doprava`) + (S.osob > 1 ? " " + T("na osobu") : ""))); const d = el("span", "okrd"); d.append(t, c); b.append(f, d); return b;
}
/* Najlacnejší okruh na osobu pri inom nastavení, bez jeho zmeny. */
function okrSkus(zmena, spanie = S.spanie) { const a = S.okr, b = S.spanie; try { S.okr = { ...okrN(), ...zmena }; S.spanie = spanie; const r = okruhyNavrh()[0]; return r ? Math.round(r.x.suma / S.osob) : null; } finally { S.okr = a; S.spanie = b; } }
/* Keď sa do rozpočtu nič nezmestí alebo okruh nie je: čo zmeniť. Ponúkneme len to, čo naozaj pomôže, aj s cenou. naj = teraz najlacnejší na osobu. */
function okrRady(o, naj = Infinity) {
  const c = el("div", "cipy okrr"), i = OKR_NOCI.findIndex(n => n[0] === o.noci), daj = (t, zmena, spanie) => { const e = okrSkus(zmena, spanie); if (e != null && e < naj) c.append(tlac(`${t} · ${T`od ${e} €`}`, () => (spanie ? okrSpanie(spanie) : okrZmen(zmena)))); };
  if (i > 0) daj(T`Skrátiť na ${OKR_NOCI[i - 1][1]} – ${OKR_NOCI[i - 1][2]} nocí`, { noci: OKR_NOCI[i - 1][0] }); if (naj === Infinity && OKR_NOCI[i + 1]) daj(T`Predĺžiť na ${OKR_NOCI[i + 1][1]} – ${OKR_NOCI[i + 1][2]} nocí`, { noci: OKR_NOCI[i + 1][0] });
  if (S.spanie === "hotel") daj(T("Aj hostely"), {}, "hostel"); if (S.spanie !== "bez") daj(T("Bez ubytovania"), {}, "bez"); if (o.kraj || o.mesto) daj(T("Kamkoľvek"), { kraj: "", mesto: "" }); if (o.mes) daj(T("Hocikedy"), { mes: "" }); if (S.casOd || S.casDo) c.append(tlac(T("Odlety v každom čase"), () => { S.casOd = S.casDo = $("casOd").value = $("casDo").value = ""; upZmena(); kresli(); })); return c;
}
/* Úvodná obrazovka záložky Okruh. */
function okruhKresli() {
  const o = okrN(), k = el("section", "karta"), O = [k], c = el("div", "cipy"), kraje = krajMesta(), kr = KRAJE.find(y => y[0] === o.kraj)[2].split(" ");
  k.append(el("h2", "", T("Kam vás to ťahá?")), el("p", "meta", T("Zložíme vám cestu cez viac miest tak, aby sa zmestila do rozpočtu.")));
  { const w = el("div", "kup"), b = tlac(deti().length ? T`+ ${detiText()}` : T("S deťmi?"), detiPanel); w.append(b); if (malicke()) k.append(el("p", "meta", T("S malým dieťaťom rátame v každom meste aspoň dve noci."))); OKR.deti = w; }
<<<<<<< HEAD
  for (const [h, t] of KRAJE) { const b = tlac(t, () => okrZmen({ kraj: h, mesto: "" })); b.setAttribute("aria-pressed", o.kraj === h); c.append(b); } k.append(c);
  const M = [...new Set(J.SPOJE.flatMap(s => s.slice(0, 2)))].filter(m => !o.kraj || kr.includes(kraje.get(m))).sort((a, b) => J.mn(a).localeCompare(J.mn(b), LOC)), dnes = dnesD(), mes = [...new Set(D.lety.map(l => l.o.slice(0, 7)))].filter(m => m >= dnes.slice(0, 7)).sort(), g = el("div", "okrg");
  g.append(okrVyber(T("Musí tam byť"), [["", T("je mi to jedno")], ...M.map(m => [m, J.mn(m)])], o.mesto, h => okrZmen({ mesto: h })), okrVyber(T("Počet nocí"), OKR_NOCI.map(n => [n[0], `${n[1]} – ${n[2]}`]), o.noci, h => okrZmen({ noci: h })),
    ...(window.OBCHOD ? [] : [okrVyber(T("Spanie"), [["hotel", T("S hotelom")], ["hostel", T("Aj hostely")], ["bez", T("Bez ubytovania")]], S.spanie, okrSpanie)]), okrVyber(T("Najviac na osobu"), [200, 300, 400, 500, 700, 1000].map(e => [String(e), `${e} €`]), String(o.strop), h => okrZmen({ strop: +h })), okrVyber(T("Kedy"), [["", T("kedykoľvek")], ...mes.map(m => [m, new Date(m + "-15").toLocaleDateString(LOC, { month: "long", year: "numeric" })])], o.mes, h => okrZmen({ mes: h })),
=======
  for (const [h, t] of KRAJE) { const b = tlac(t, () => okrKam({ kraj: h, mesto: "" })); b.setAttribute("aria-pressed", o.kraj === h); c.append(b); } k.append(c);
  const M = [...new Set(J.SPOJE.flatMap(s => s.slice(0, 2)))].filter(m => !o.kraj || kr.includes(kraje.get(m))).sort((a, b) => J.mn(a).localeCompare(J.mn(b), LOC)), dnes = dnesD(), mes = [...new Set(D.lety.map(l => l.o.slice(0, 7)))].filter(m => m >= dnes.slice(0, 7)).sort(), g = el("div", "okrg"), kde0 = okrVyber(T("Musí tam byť"), [["", T("je mi to jedno")], ...M.map(m => [m, J.mn(m)])], o.mesto, h => okrKam({ mesto: h }));
  kde0.classList.add("okrm"); g.append(okrVyber(T("Počet nocí"), OKR_NOCI.map(n => [n[0], `${n[1]} – ${n[2]}`]), o.noci, h => okrZmen({ noci: h })),
    okrVyber(T("Spanie"), [["hotel", T("S hotelom")], ["hostel", T("Aj hostely")], ["bez", T("Bez ubytovania")]], S.spanie, okrSpanie), okrVyber(T("Najviac na osobu"), [200, 300, 400, 500, 700, 1000].map(e => [String(e), `${e} €`]), String(o.strop), h => okrZmen({ strop: +h })), okrVyber(T("Kedy"), [["", T("kedykoľvek")], ...mes.map(m => [m, new Date(m + "-15").toLocaleDateString(LOC, { month: "long", year: "numeric" })])], o.mes, h => okrZmen({ mes: h })),
>>>>>>> main
    ...["casOd", "casDo"].map(i => okrVyber(i === "casOd" ? T("Odlety najskôr") : T("Doma najneskôr"), [...$(i).options].map(q => [q.value, q.textContent]), S[i], h => { S[i] = $(i).value = h; upZmena(); OKR.vsetko = false; kresli(); })));
  { const p = el("div", "pole"); p.append(el("span", "n", T("Deti")), OKR.deti); g.append(p); }
  /* Ostatné nastavenia sú zbalené, aby sa po výbere oblasti alebo mesta hneď ukázali okruhy a nie dlhý formulár. */
  { const v = el("details", "okrv"), s = el("summary"), sp = { hotel: T("S hotelom"), hostel: T("Aj hostely"), bez: T("Bez ubytovania") }[S.spanie], n = OKR_NOCI.find(y => y[0] === o.noci); s.append(el("b", "", T("Upresniť")), el("small", "", [T`${n[1]} – ${n[2]} nocí`, T`do ${o.strop} €`, sp, o.mes ? new Date(o.mes + "-15").toLocaleDateString(LOC, { month: "long" }) : T("kedykoľvek")].join(" · "))); v.append(s, g); v.open = OKR.viac; v.ontoggle = () => { if (v.isConnected) OKR.viac = v.open; }; k.append(kde0, v); }
  if (!majuLety()) k.append(...bezLetov());
  else if (cenyCaka && S.spanie !== "bez") O.push(el("p", "nic", T("Načítavam hotely…")));
  else {
    const R = okruhyNavrh(), do0 = R.filter(r => r.x.suma / S.osob <= o.strop), U = do0.length ? do0 : R.slice(0, 3), kde = OKR.vsetko ? U : U.slice(0, 6);
    if (!R.length) O.push(el("p", "nic", o.mesto ? T`Cez mesto ${J.mn(o.mesto)} sme okruh nenašli. Skúste iný počet nocí alebo mesiac.` : T("Taký okruh sme nenašli. Skúste iný počet nocí, mesiac alebo oblasť.")), okrRady(o));
    else {
      O.push(el("p", do0.length ? "meta" : "vystraha", do0.length ? T`Do ${o.strop} € na osobu: ${sklon(do0.length, T("okruh"), T("okruhy"), T("okruhov"))}` : T`Do ${o.strop} € sa nič nezmestí. Najlacnejšie začínajú na ${Math.round(R[0].x.suma / S.osob)} €:`)); if (!do0.length) O.push(okrRady(o, Math.round(R[0].x.suma / S.osob))); O.push(...kde.map(okrKarta));
      if (U.length > kde.length) O.push(tlac(T("Zobraziť viac"), () => { OKR.vsetko = true; kresli(); }, "dalej"));
      O.push(el("p", "meta", S.spanie === "bez" ? T("V cene sú letenky a doprava, bez ubytovania.") : T("V cene sú letenky, doprava a približná cena hotelov.")));
    }
  }
  const w = el("section", "karta"), a = el("div", "kup"); a.append(tlac(T("Vybrať mestá ručne"), () => { OKR.sam = true; kresli(); scrollTo(0, 0); }, "", "bod"), tlac(T("Zmeniť letiská"), () => letiskaPanel(), "", "let")); w.append(el("h2", "", T("Máte vlastnú predstavu?")), el("p", "meta", T("Poskladajte si mestá v poradí, v akom ich chcete vidieť.")), a); O.push(w);
  $("trip").replaceChildren(...O);
}
/* Na čom sa dá pri hotovej ceste ušetriť: o noc menej, bez jedného mesta alebo opačné poradie. Skúša len to, na čo netreba nové hľadanie letov. */
function okrUsetri(z, x) {
  const V = [], drahe = z.map((y, i) => [i, nocMesta(y.m)]).filter(y => z[y[0]].n > 1).sort((a, b) => b[1] - a[1])[0], pozemna = l => l.every((_, i) => i === l.length - 1 || (l[i].cim !== "let" && J.spoj(l[i].m, l[i + 1].m)));
  if (drahe) V.push([T`O noc menej: ${J.mn(z[drahe[0]].m)}`, z.map((y, i) => (i === drahe[0] ? { ...y, n: y.n - 1 } : y))]);
  if (z.length > 1) { z.forEach((y, i) => { const l = z.filter((_, q) => q !== i); if (pozemna(l)) V.push([T`Bez mesta ${J.mn(y.m)}`, l]); }); const r = [...z].reverse(); if (pozemna(r)) V.push([T("Opačné poradie"), r]); }
  const L = V.map(([t, l]) => { const v = najdiTrip(l); return v?.length ? [t, l, x.suma - v[0].suma] : null; }).filter(y => y && y[2] >= 10).sort((a, b) => b[2] - a[2]).slice(0, 3); if (!L.length) return null;
  const k = el("div", "usetri"), c = el("div", "cipy"); k.append(el("p", "n", T("Ako ušetriť"))); for (const [t, l, e] of L) c.append(tlac(`${t} −${e} €`, () => nastZast(l))); k.append(c); return k;
}
