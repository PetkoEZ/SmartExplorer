"use strict";
/* "Mám 150 € a voľno": suma za všetkých a termín, appka vyberie tri hotové výlety z rôznych miest. Cena je tá istá ako v zozname: letenky, doprava a hotel. */
const RZ_SUMY = [100, 150, 200, 300], rzN = () => { const r = S.rozp || {}, den0 = d => (/^20\d\d-\d\d-\d\d$/.test(d || "") ? d : ""), od = den0(r.od), po = den0(r.po); return { e: Math.min(9999, Math.max(20, Math.round(+r.e) || 150)), ...(od > dnesD() && po >= od ? { od, po } : { od: "", po: "" }) }; };
const rzZmen = o => { S.rozp = { ...rzN(), ...o }; kresli(); }; // kresli() prekreslí aj otvorený panel
/* Filtre zo zoznamu sem nepatria, ostáva len to, kto letí, odkiaľ, s čím a kde sa spí. */
const RZ_BEZ = { hladaj: "", nalada: "", sucho: false, max: "", volno: "", kedy: [], dlzka: [], odlet: [], odkial: [], aerolinie: [], zorad: "spolu" };
function rzVylety(o) {
  const zal = {}, na = { ...RZ_BEZ, od: o.od, do: o.po, vecer: !!o.od }; for (const k in na) { zal[k] = S[k]; S[k] = na[k]; }
  try { return vysledky("viac").flat().map(x => ({ x, s: spolu(x) })).filter(y => y.s?.suma); } finally { Object.assign(S, zal); }
}
/* Tri rôzne dôvody a tri rôzne mestá. Každý ďalší výber už predošlé mestá vynechá. */
function rzVyber(l) {
  const v = [], je = y => v.some(q => q.x.m === y.x.m), naj = (nazov, sk, smie = () => true) => { const k = l.filter(y => !je(y) && smie(y)); if (k.length) v.push({ ...k.reduce((a, y) => { const p = sk(y), q = sk(a); return p > q || (p === q && y.s.suma < a.s.suma) ? y : a; }), nazov }); };
  naj(T("Najlacnejší"), y => -y.s.suma); if (S.spanie === "bez") naj(T("Najväčšia zľava na letenkách"), y => J.hodnot(y.x, BEZNE)?.pct || 0, y => (J.hodnot(y.x, BEZNE)?.pct || 0) >= 10); else naj(T("Najlepší hotel"), y => y.s.h?.r || 0, y => y.s.h?.r >= 4); naj(T("Najviac času na mieste"), y => y.x.hodin); return v;
}
const rzKedy = o => (o.od ? `${den(o.od)} – ${den(o.po)}` : T("hocikedy"));
function rzObsah() {
  const o = rzN(), O = [], cip = (w, t, zap, f) => { const b = tlac(t, f); b.setAttribute("aria-pressed", !!zap); w.append(b); }, p = el("label", "pole"), i = el("input"), cs = el("div", "cipy"), ck = el("div", "cipy rzr");
  i.id = "rzsuma"; i.type = "number"; i.inputMode = "numeric"; i.min = 20; i.value = o.e; i.onfocus = () => i.select(); i.onchange = () => rzZmen({ e: i.value }); i.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); i.blur(); } }; p.append(el("span", "n", T`Koľko € chcete minúť ${pre()}`), i);
  for (const s of RZ_SUMY) cip(cs, `${s} €`, o.e === s, () => rzZmen({ e: s }));
  const posl = D.lety.reduce((a, l) => (l.o > a ? l.o : a), "").slice(0, 10), W = J.okna(J.plus(dnesD(), 1), Math.min(75, Math.max(0, Math.round((Date.parse(posl) - Date.parse(dnesD())) / 864e5))), 0, 60).slice(0, 6), vlastny = o.od && !W.some(w => w.od === o.od && w.do === o.po);
  cip(ck, T("Hocikedy"), !o.od, () => rzZmen({ od: "", po: "" })); for (const w of W) cip(ck, `${den(w.od)} – ${den(w.do)}`, w.od === o.od && w.do === o.po, () => rzZmen({ od: w.od, po: w.do }));
  cip(ck, vlastny ? rzKedy(o) : T("Iný termín"), vlastny, () => terminPanel({ nadpis: T("Kedy máte voľno?"), od: o.od, po: o.po, prvy: T("Vyberte prvý voľný deň"), druhy: T("vyberte posledný voľný deň"), hotovo: (a, b) => { S.rozp = { ...o, od: a, po: b }; rzPanel(); } }));
  O.push(p, cs, el("p", "n rzn", T("Kedy máte voľno")), ck);
  if (S.spanie !== "bez" && !CENY) return [...O, el("p", "nic", T("Načítavam hotely…"))];
  const vs = rzVylety(o), v = rzVyber(vs.filter(y => y.s.suma <= o.e)), h = el("h2", "odd", v.length ? sklon(v.length, T("výlet pre vás"), T("výlety pre vás"), T("výletov pre vás")) : T("Za túto sumu nič nemáme")); h.setAttribute("role", "status"); O.push(h);
  if (!v.length) {
    const n = vs.length ? Math.min(...vs.map(y => y.s.suma)) : 0, w = el("div", "kup"), c = Math.ceil(n / 10) * 10; O.push(el("p", "", n ? T`Najlacnejší výlet v tomto termíne vyjde asi na ${n} €.` : T("V tomto termíne nemáme žiadny výlet. Skúste iný."))); if (n) w.append(tlac(T`Ukázať do ${c} €`, () => rzZmen({ e: c }), "hl")); else w.append(tlac(T("Hocikedy"), () => rzZmen({ od: "", po: "" }), "hl")); O.push(w); return O;
  }
  for (const y of v) { const k = karta(y.x); k.querySelector(".vk").onclick = () => { $("panel").close(); kPlanu(y.x); }; O.push(el("p", "n rzn", y.nazov), k); }
  return O;
}
const rzPanel = () => panel(T("Výlet za vaše peniaze"), rzObsah);
/* Vstup nad zoznamom výletov. */
function rzTlac() { const o = rzN(), b = tlac("", rzPanel, "karta dnk rzk"), s = el("span"); s.append(el("b", "", T`Mám ${o.e} € a voľno`), el("small", "", T("Ukážeme tri hotové výlety"))); b.append(ik("kocka"), s, ik("dalej")); return b; }
