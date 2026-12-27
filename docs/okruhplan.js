"use strict";
/* Program po dňoch pre okruh. Upravuje sa rovnako ako pri výlete: P je stav otvoreného programu a P.okr jeho kľúč,
   preto sa úpravy ukladajú pod okruh a nepomiešajú sa s výletom, ktorý má tie isté lety. P.pred = výlet otvorený pred okruhom. */
const OKP = { otv: false };
function okpStav(z, x) {
  const k = "o|" + okuId(okuText(z, x)); if (P?.okr !== k) { const r = PRGU[k]; P = { okr: k, pred: P?.okr ? P.pred : P, vyn: [...(r?.v || [])], dni: r?.d || null, hot: null, spatky: [] }; }
  P.x = { m: z.map(y => y.m).join(" → "), t: x.t, s: x.s, noci: x.noci }; return P;
}
const okpZrus = () => { if (P?.okr) P = P.pred; };
/* Kedy je človek v ktorom meste. Vlakom, autobusom a loďou sa ide na poludnie, letecky podľa letu. */
function okpCasti(x) {
  return x.Z.map((c, i) => { const a = x.H[i - 1], b = x.H[i], t = !i ? x.t : a.o ? a : { p: `${c.a}T${J.cas(Math.min(1439, 750 + a.zem.min - J.doMesta()))}` }, s = !b ? x.s : b.o ? b : { o: `${c.b}T15:00` }; return { x: { t, s }, zac: MESTO[c.m].c, M: MESTO[c.m], m: c.m, a, b }; });
}
/* Poznámky pod dátumom: prílet, presun, odchod na letisko. */
function okpPozn(d, c) {
  const L = [], odlet = l => { const q = prgOdchod({ s: l }); if (q.d === d.d) L.push(T`na letisko vyrazte o ${q.c}`); };
  if (d.d === c.x.t.p.slice(0, 10)) L.push(c.a && !c.a.o ? T`príchod: ${T(c.a.zem.cim)}, asi ${trva(c.a.zem.min)}` : T`prílet ${c.x.t.p.slice(11)}`);
  if (!c.b) odlet(c.x.s); else if (c.b.o) odlet(c.b); else if (d.d === c.x.s.o.slice(0, 10)) L.push(T`okolo 12:00 odchod ďalej: ${T(c.b.zem.cim)}, asi ${trva(c.b.zem.min)}`);
  return L;
}
function okpProgram(z, x) {
  const k = el("section", "karta"), M = x.Z.map(c => c.m); k.append(el("h2", "", T("Program po dňoch")));
  if (!OKP.otv) { const w = el("div", "kup"); k.append(el("p", "meta", T("Navrhneme, čo vidieť v každom meste. Program si môžete upraviť."))); w.append(tlac(T("Zobraziť program"), () => { OKP.otv = true; kresli(); }, "hl", "kal")); k.append(w); return [k]; }
  M.forEach(nacitajMesto); if (M.some(m => MESTO[m] === null)) { k.append(el("p", "nic", T("Načítavam…"))); return [k]; }
  if (M.some(m => MESTO[m] === false)) { const w = el("div", "kup"); w.append(tlac(T("Skúsiť znova"), () => { for (const m of M) if (MESTO[m] === false) delete MESTO[m]; kresli(); }, "", "znova")); k.append(el("p", "vystraha", T("Program sa nepodarilo načítať, skontrolujte internet.")), w); return [k]; }
  okpStav(z, x); const C = okpCasti(x), PL = prgDni(C), jeme = new Set(), O = [k], w = el("div", "kup");
  if (mozeTlacit()) w.append(tlac(T("Vytlačiť"), tlacPlan, "", "tlac")); w.append(tlac(T("Skryť program"), () => { OKP.otv = false; okpZrus(); kresli(); }, "slabe")); k.append(el("p", "meta", T("Rátame cestu z centra každého mesta. Časy sú odhad.")), w);
  if (window.TIPY) { const q = vopredKarta(PL); if (q) O.push(q); } O.push(...prgLista());
  for (const d of PL) O.push(denKarta(d, { MD: MESTO[d.m], m: d.m, start: MESTO[d.m].c, titul: `${den(d.d)} · ${J.mn(d.m)}`, u: okpPozn(d, C.find(c => c.m === d.m)), jeme }));
  if (P.vyn.length && !P.dni) O.push(vratVyn()); return O;
}
/* Tlač okruhu: lety, presuny, ubytovanie na dopísanie a program. */
function okpTlac() {
  const x = P.x, C = P.casti, jeme = new Set(), hl = el("div", "tl-hl"), lety = tlLety(x), b = lety[0].querySelector("tbody"), posl = b.lastChild; hl.append(el("h1", "", C.map(c => J.mn(c.m)).join(" → ")), el("p", "", `${tlDen(x.t.o)} – ${tlDen(x.s.o)} ${x.s.o.slice(0, 4)}`));
  for (const c of C) if (c.b) { const r = el("tr"), n = C[C.indexOf(c) + 1]; r.append(el("th", "", T("Presun")), el("td", "", tlDen(c.x.s.o)), el("td", "tl-cas", c.b.o ? `${c.b.o.slice(11)} – ${c.b.p.slice(11)}` : ""), el("td", "", `${J.mn(c.m)} → ${J.mn(n.m)}, ${c.b.o ? AERO[c.b.a] || c.b.a : `${T(c.b.zem.cim)}, ${T`asi ${trva(c.b.zem.min)}`}`}`)); posl.before(r); }
  return [hl, tlCast(T("Lety"), ...lety), tlCast(T("Ubytovanie"), ...C.map((c, i) => tlHotel(c.m, null, c.x.t.p.slice(0, 10), C[i + 1]?.x.t.p.slice(0, 10) || x.s.o.slice(0, 10)))),
    tlCast(T("Program po dňoch"), ...P.PL.map(d => tlDenProgramu(d, { x, m2: d.m, M: MESTO[d.m], M2: MESTO[d.m] }, jeme)), el("p", "tl-m", T("Časy sú odhad. Otváracie hodiny a vstupné si pred cestou overte."))), el("p", "tl-pata", T`Lovec úletov · vytvorené ${datum(dnesD())} · časy letov si overte v rezervácii`)];
}
