"use strict";
/* Cesta s deťmi. S.deti = veky detí. Deti od 2 rokov majú vlastné sedadlo a sú zarátané v S.osob, bábätká do 2 rokov letia na kolenách a v S.osob nie sú.
   VYSKY = rozdiel výšok medzi pamiatkami v centre v metroch (10. až 90. percentil, Copernicus DEM cez open-meteo.com, 12/2026), len mestá od 30 m. */
const VYSKY = {};
/* Poplatok za bábätko na kolenách, € za let: Ryanair, easyJet podľa Which? 2025, Wizz Air 27 až 32 podľa tlače, ostatné sú odhad. Klasické aerolínie berú zvyčajne 10 % z ceny. */
const BABA = { FR: 25, W6: 30, U2: 29, VY: 30 }, SIET = ["OS", "LH", "LX", "TK", "AF", "KL", "BA", "IB", "SN", "AY", "A3", "LO"];
const deti = () => (Array.isArray(S.deti) ? S.deti : []).map(v => Math.floor(+v)).filter(v => v >= 0 && v <= 17).slice(0, 5), babatka = () => deti().filter(v => v < 2).length, detiSed = () => deti().filter(v => v >= 2);
const dospeli = () => Math.max(1, +S.osob - detiSed().length), najmladsie = () => (deti().length ? Math.min(...deti()) : null), malicke = () => deti().length > 0 && najmladsie() < 6;
const babaLet = l => babatka() * (SIET.includes(l.a) ? Math.max(10, Math.round((l.c || 0) * 0.1)) : BABA[l.a] ?? 30);
/* Podiel na osobu so sedadlom, aby sa dal pripočítať k cene letenky na osobu ako batožina. */
const babaO = x => (babatka() ? Math.round((babaLet(x.t) + babaLet(x.s)) / S.osob * 100) / 100 : 0);
const cestujuci = () => { const d = deti(); return d.length ? { dosp: dospeli(), deti: d } : +S.osob; };
const izieb = () => J.izieb(dospeli(), detiSed().length), izbaCena = y => (detiSed().length ? J.izbyDeti(y, dospeli(), detiSed().length) : J.izby(y, +S.osob));
/* Booking chce počet detí a vek každého z nich, podľa toho ponúkne postieľku alebo prístelku aj s cenou. */
const bookOsoby = (dosp = dospeli(), izby = izieb()) => { const d = deti(); return "&" + new URLSearchParams([["group_adults", dosp], ["no_rooms", izby], ["group_children", d.length], ...d.map(v => ["age", v])]); };
const detiText = () => sklon(deti().length, T("dieťa"), T("deti"), T("detí"));
const osobyText = () => (deti().length ? T`pre ${sklon(dospeli(), T("dospelého"), T("dospelých"), T("dospelých"))} a ${detiText()}` : "");
const kopec = m => (VYSKY[m] >= 60 ? 2 : VYSKY[m] >= 30 || m === "Benátky" ? 1 : 0);
/* Dôvody, prečo je výlet s dieťaťom náročný: [[závažnosť 1 až 3, text]]. */
function detiPozor(x, PL) {
  const V = [], d = najmladsie(), o = x.t.o.slice(11), p = x.s.p.slice(11), noc = x.s.p.slice(0, 10) > x.s.o.slice(0, 10); if (d == null) return V;
  for (const m of [x.m, x.m2].filter(Boolean)) {
    if (m === "Benátky") V.push([d < 4 ? 3 : 1, T("Benátky: takmer každý most má schody a autá ani autobusy v centre nejazdia. S kočíkom je to náročné, vezmite nosič.")]);
    else if (kopec(m) === 2) V.push([d < 6 ? 3 : 1, T`${J.mn(m)} je do kopca, medzi pamiatkami je rozdiel asi ${VYSKY[m]} výškových metrov. S kočíkom alebo malým dieťaťom rátajte s MHD.`]);
    else if (kopec(m) === 1 && d < 4) V.push([1, T`${J.mn(m)}: časť pamiatok je do kopca, hodí sa nosič.`]);
  }
  if (!x.noci && d < 6) V.push([3, T("Jednodňový výlet znamená dva lety a celý deň na nohách. Pre malé dieťa radšej vyberte aspoň jednu noc.")]);
  if (o < "07:30") V.push([d < 10 ? 2 : 1, T`Odlet je už o ${o}, dieťa budete budiť v noci.`]); if (noc || p >= "22:30" || p < "05:00") V.push([d < 10 ? 2 : 1, T`Domov priletíte až o ${p}.`]);
  const b = (PL || []).flatMap(q => q.body).filter(q => q.p), s = b.filter(q => J.smerDetmi(q.p) === "schody").length; if (s && d < 8) V.push([1, T`V programe je ${sklon(s, T("zastávka"), T("zastávky"), T("zastávok"))} so schodmi, máme ich označené.`]);
  return V.sort((a, c) => c[0] - a[0]);
}
const narocne = x => detiPozor(x).some(v => v[0] === 3);
function detiKarta(x, PL) {
  if (!deti().length) return null; const k = el("section", "karta detik"), V = detiPozor(x, PL), t = V.some(v => v[0] === 3), u = el("ul"), h = el("h2", "", t ? T("S dieťaťom náročné") : V.length ? T("S dieťaťom to pôjde") : T("S dieťaťom v pohode")), b = babatka();
  h.append(info(T("Cesta s dieťaťom"), T("Dieťa od 2 rokov platí v nízkonákladových aerolíniách zvyčajne rovnakú letenku ako dospelý. Do 2 rokov letí na kolenách za poplatok, ktorý je v cene ako odhad."), T("Skladací kočík väčšina aerolínií berie zadarmo, overte si to pri kúpe."), T("Dieťa potrebuje vlastný pas alebo občiansky preukaz. Ak cestuje len s jedným rodičom alebo s niekým iným, vezmite si súhlas rodičov."), T("Náročnosť mesta sme vypočítali z výšok pamiatok nad morom, povrch chodníkov nepoznáme.")));
  for (const [z, q] of V) u.append(el("li", z === 3 ? "tazke" : "", q)); if (b) u.append(el("li", "", T`Bábätko na kolenách je v cene ako odhad ${Math.round(babaLet(x.t) + babaLet(x.s))} € za oba lety.`)); if (!V.length) u.append(el("li", "", T("Časy letov aj mesto sú s dieťaťom v poriadku."))); k.append(h, u); return k;
}
const detiZnak = p => { const s = deti().length ? J.smerDetmi(p) : ""; return s === "schody" ? el("span", "dz sch", T("asi veľa schodov")) : s === "super" ? el("span", "dz sup", T("deti to bude baviť")) : null; };
function detiZmena(nove) {
  const dosp = dospeli(); S.deti = nove; S.osob = Math.min(9, dosp + detiSed().length); S.bosob = S.osob; S.bizby = izieb(); for (const i of ["osob", "bosob", "bizby"]) $(i).value = S[i]; TIP = null; TIPY = []; vybM = null; ukaz = 30; upZmena(); kresli();
}
/* Počet detí a ich veky. */
function detiPanel() {
  panel(T("Cestujete s deťmi?"), () => {
    const O = [el("p", "meta", T("Zohľadníme ich v cene, izbách, odkazoch na kúpu aj v programe a upozorníme na náročné mestá."))], d = deti(), znova = n => { detiZmena(n); detiPanel(); };
    d.forEach((v, i) => { const r = el("div", "zast"), l = el("label", "pole"), s = el("select"); for (let n = 0; n <= 17; n++) { const o = el("option", "", n < 2 ? (n ? T("1 rok (na kolenách)") : T("do 1 roka (na kolenách)")) : sklon(n, T("rok"), T("roky"), T("rokov"))); o.value = n; s.append(o); } s.value = v; s.onchange = () => znova(d.map((y, q) => (q === i ? +s.value : y))); l.append(el("span", "n", T`Vek dieťaťa ${i + 1}`), s); l.style.flex = 1; r.append(l, kruh("x", T`Odstrániť dieťa ${i + 1}`, () => znova(d.filter((_, q) => q !== i)), "x")); O.push(r); });
    const w = el("div", "kup"); if (d.length < 5 && +S.osob < 9) w.append(tlac(d.length ? T("Pridať ďalšie dieťa") : T("Pridať dieťa"), () => znova([...d, 5]), "", "plus")); if (d.length) w.append(tlac(T("Hotovo"), () => $("panel").close(), "hl")); O.push(w);
    if (malicke()) { const l = el("label", "prep"), c = el("input"); c.type = "checkbox"; c.checked = !!S.detiVh; c.onchange = () => { S.detiVh = c.checked; ukaz = 30; kresli(); }; l.append(c, el("span", "", T("Skryť mestá a výlety náročné pre malé dieťa"))); O.push(l); } return O;
  });
}
function detiTlacidlo() { const b = $("detib"), d = deti(); b.textContent = d.length ? T`+ ${detiText()}` : T("S deťmi?"); b.setAttribute("aria-pressed", d.length > 0); }
