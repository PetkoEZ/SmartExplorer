"use strict";
/* Cesta s deťmi. S.deti = veky detí. Deti od 2 rokov majú vlastné sedadlo a sú zarátané v S.osob, bábätká do 2 rokov letia na kolenách a v S.osob nie sú.
   VYSKY = rozdiel výšok medzi pamiatkami v centre v metroch (10. až 90. percentil, Copernicus DEM cez open-meteo.com, 12/2026), len mestá s aspoň ôsmimi bodmi. Ostatné nepoznáme a povieme to. */
const VYSKY = {"Neapol": 208, "Jerevan": 144, "Lyon": 111, "Baku": 98, "Stuttgart": 93, "Ammán": 74, "Budapešť": 74, "Praha": 73, "Nice": 72, "Marseille": 67, "Lisabon": 66, "Sarajevo": 65, "Porto": 60, "Belehrad": 59, "Solún": 58, "Bratislava": 57, "Malaga": 57, "Bristol": 55, "Newcastle": 53, "Atény": 52, "Edinburgh": 52, "Liverpool": 52, "Brusel": 44, "Göteborg": 44, "Cagliari": 40, "Rím": 38, "Vilnius": 38, "Skopje": 36, "Londýn": 35, "Tallinn": 35, "Madrid": 34, "Izmir": 31, "Oslo": 30, "Štokholm": 28, "Hamburg": 27, "Palermo": 27, "Katánia": 26, "Helsinki": 25, "Manchester": 25, "Paríž": 25, "Istanbul": 21, "Amsterdam": 20, "Girona": 20, "Krakov": 20, "Miláno": 20, "Turín": 20, "Viedeň": 18, "Poznaň": 17, "Toulouse": 15, "Benátky": 14, "Sofia": 14, "Valencia": 14, "Bazilej": 13, "Kodaň": 12, "Dublin": 11, "Gdansk": 11, "Kolín nad Rýnom": 11, "Priština": 11, "Tirana": 11, "Zaragoza": 11, "Berlín": 10, "Sevilla": 10, "Vroclav": 10, "Bologna": 9, "Bukurešť": 9, "Riga": 9, "Marakéš": 8, "Düsseldorf": 7, "Pisa": 6, "Varšava": 6, "Košice": 3, "Rimini": 3};
/* Poplatok za bábätko na kolenách, € za let: Ryanair, easyJet podľa Which? 2025, Wizz Air 27 až 32 podľa tlače, ostatné sú odhad. Klasické aerolínie berú zvyčajne 10 % z ceny. */
const BABA = { FR: 25, W6: 30, U2: 29, VY: 30 }, SIET = ["OS", "LH", "LX", "TK", "AF", "KL", "BA", "IB", "SN", "AY", "A3", "LO"];
const deti = () => (Array.isArray(S.deti) ? S.deti : []).map(v => Math.floor(+v)).filter(v => v >= 0 && v <= 17).slice(0, 5), babatka = () => deti().filter(v => v < 2).length, detiSed = () => deti().filter(v => v >= 2);
const dospeli = () => Math.max(1, +S.osob - detiSed().length), najmladsie = () => (deti().length ? Math.min(...deti()) : null), malicke = () => deti().length > 0 && najmladsie() < 6;
const babaLet = l => babatka() * (SIET.includes(l.a) ? Math.max(10, Math.round((l.c || 0) * 0.1)) : BABA[l.a] ?? 30);
/* Podiel na osobu so sedadlom, aby sa dal pripočítať k cene letenky na osobu ako batožina. */
const babaO = x => (babatka() ? Math.round((babaLet(x.t) + babaLet(x.s)) / S.osob * 100) / 100 : 0);
const cestujuci = () => { const d = deti(); return d.length ? { dosp: dospeli(), deti: d } : +S.osob; };
const izieb = () => J.izieb(dospeli(), detiSed().length), izbaCena = y => (detiSed().length ? J.izbyDeti(y, dospeli(), detiSed().length) : J.izby(y, +S.osob));
/* Každé bábätko na kolenách potrebuje vlastného dospelého, inak aerolínia lety vôbec neukáže (Ryanair overený 27. 12. 2026). */
/* Do odkazu nejde skutočný vek, len skupina, podľa ktorej počítajú aerolínie: do 2, 2 – 11, 12 – 15 a 16 – 17 rokov. */
const detiOdkaz = () => deti().map(v => (v < 2 ? 1 : v < 12 ? 8 : v < 16 ? 14 : 16));
const babaVela = () => babatka() > dospeli();
const babaText = () => T("Na jedného dospelého môže letieť len jedno bábätko na kolenách. Pri tomto počte vám aerolínia lety neukáže, pridajte dospelého.");
/* Viac izieb ako dospelých sa objednať nedá, deti samy v izbe bývať nemôžu. Booking chce počet detí a vek každého z nich, podľa toho ponúkne postieľku alebo prístelku aj s cenou. */
const bookOsoby = (dosp = dospeli(), izby = izieb()) => { const d = deti(); return "&" + new URLSearchParams([["group_adults", dosp], ["no_rooms", Math.min(izby, dosp)], ["group_children", d.length], ...d.map(v => ["age", v])]); };
const detiText = () => sklon(deti().length, T("dieťa"), T("deti"), T("detí"));
const osobyText = () => (deti().length ? T`pre ${sklon(dospeli(), T("dospelého"), T("dospelých"), T("dospelých"))} a ${detiText()}` : "");
const kopec = m => (VYSKY[m] >= 60 ? 2 : VYSKY[m] >= 30 || m === "Benátky" ? 1 : 0);
/* Dôvody, prečo je výlet s dieťaťom náročný: [[závažnosť 1 až 3, text]]. */
function detiPozor(x, PL) {
  const V = [], d = najmladsie(), o = x.t.o.slice(11), p = x.s.p.slice(11), noc = x.s.p.slice(0, 10) > x.s.o.slice(0, 10); if (d == null) return V;
  for (const m of [x.m, x.m2].filter(Boolean)) {
    if (m === "Benátky") V.push([d < 4 ? 3 : 1, T("Benátky: takmer každý most má schody a autá ani autobusy v centre nejazdia. S kočíkom je to náročné, vezmite nosič.")]);
    else if (kopec(m) === 2) V.push([d < 6 ? 3 : 1, T`${J.mn(m)}: časť pamiatok je do kopca, rozdiel je asi ${VYSKY[m]} výškových metrov. S kočíkom alebo malým dieťaťom rátajte s MHD.`]);
    else if (kopec(m) === 1 && d < 4) V.push([1, T`${J.mn(m)}: časť pamiatok je do kopca, hodí sa nosič.`]);
  }
  if (!x.noci && d < 6) V.push([3, T("Jednodňový výlet znamená dva lety a celý deň na nohách. Pre malé dieťa radšej vyberte aspoň jednu noc.")]);
  if (o < "07:30") V.push([d < 10 ? 2 : 1, T`Odlet je už o ${o}, dieťa budete budiť v noci.`]); if (noc || p >= "22:30" || p < "05:00") V.push([d < 10 ? 2 : 1, T`Domov priletíte až o ${p}.`]);
  const b = (PL || []).flatMap(q => q.body).filter(q => q.p), s = b.filter(q => J.smerDetmi(q.p) === "schody").length; if (s && d < 8) V.push([1, T`V programe je ${sklon(s, T("zastávka"), T("zastávky"), T("zastávok"))} zrejme so schodmi, máme ich označené.`]);
  return V.sort((a, c) => c[0] - a[0]);
}
const narocne = x => detiPozor(x).some(v => v[0] === 3);
function detiKarta(x, PL) {
  if (!deti().length) return null; const k = el("section", "karta detik"), V = detiPozor(x, PL), t = V.some(v => v[0] === 3), u = el("ul"), h = el("h2", "", t ? T("S dieťaťom náročné") : V.length ? T("S dieťaťom to pôjde") : [x.m, x.m2].every(m => !m || VYSKY[m] != null) ? T("S dieťaťom v pohode") : T("S dieťaťom: časy letov vyhovujú")), b = babatka();
  h.append(info(T("Cesta s dieťaťom"), T("Dieťa od 2 rokov platí v nízkonákladových aerolíniách zvyčajne rovnakú letenku ako dospelý. Do 2 rokov letí na kolenách za poplatok, ktorý je v cene ako odhad."), T("Skladací kočík väčšina aerolínií berie zadarmo, overte si to pri kúpe."), T("Dieťa potrebuje vlastný pas alebo občiansky preukaz. Ak cestuje len s jedným rodičom alebo s niekým iným, vezmite si súhlas rodičov."), T("Náročnosť mesta sme vypočítali z výšok pamiatok nad morom, povrch chodníkov nepoznáme.")));
  if (babaVela()) { u.append(el("li", "tazke", babaText())); h.firstChild.textContent = T("S dieťaťom náročné"); } for (const [z, q] of V) u.append(el("li", z === 3 ? "tazke" : "", q)); if (b) u.append(el("li", "", T`Bábätko na kolenách je v cene ako odhad ${Math.round(babaLet(x.t) + babaLet(x.s))} € za oba lety.`)); if (!V.length) u.append(el("li", "", [x.m, x.m2].every(m => !m || VYSKY[m] != null) ? T("Časy letov aj mesto sú s dieťaťom v poriadku.") : T("Časy letov sú s dieťaťom v poriadku. Či je mesto kopcovité, zatiaľ nevieme."))); k.append(h, u); return k;
}
const detiZnak = p => { const s = deti().length ? J.smerDetmi(p) : ""; return s === "schody" ? el("span", "dz sch", T("asi veľa schodov")) : s === "super" ? el("span", "dz sup", T("deti to bude baviť")) : null; };
function detiZmena(nove, dosp = dospeli()) {
  S.deti = nove; S.osob = Math.min(9, dosp + detiSed().length); S.bosob = S.osob; S.bizby = izieb(); for (const i of ["osob", "bosob", "bizby"]) $(i).value = S[i]; TIP = null; TIPY = []; vybM = null; ukaz = 30; upZmena(); kresli();
}
/* Kto letí: tri počty s jasným vysvetlením, kto platí sedadlo a kto letí na kolenách. */
const ktoText = () => { const d = deti(), b = babatka(), s = d.length - b; return !d.length ? sklon(dospeli(), T("dospelý"), T("dospelí"), T("dospelých")) : [sklon(dospeli(), T("dospelý"), T("dospelí"), T("dospelých")), s && sklon(s, T("dieťa"), T("deti"), T("detí")), b && sklon(b, T("bábätko"), T("bábätká"), T("bábätiek"))].filter(Boolean).join(", "); };
function ktoPanel() {
  panel(T("Kto letí?"), () => {
    const O = [], d = deti(), b = d.filter(v => v < 2), s = d.filter(v => v >= 2), zmen = (dosp, nove) => { S.osob = dosp + detiSed().length; detiZmena(nove, dosp); ktoPanel(); };
    const r = (n, t, p, min, max, f) => { const w = el("div", "ktor"), l = el("div"), k = el("div", "ktok"), c = el("b", "", String(p)), z = (q, zn) => { const e = tlac(zn, () => f(p + q)); e.setAttribute("aria-label", `${n}: ${q < 0 ? T("menej") : T("viac")}`); e.disabled = p + q < min || p + q > max; return e; }; c.setAttribute("aria-live", "polite"); l.append(el("b", "", n), el("small", "", t)); k.append(z(-1, "−"), c, z(1, "+")); w.append(l, k); return w; };
    const vol = 9 - dospeli() - s.length; O.push(r(T("Dospelí"), T("18 a viac rokov"), dospeli(), 1, dospeli() + vol, n => zmen(n, d)), r(T("Deti"), T("2 až 17 rokov · vlastné sedadlo, letenka zvyčajne ako dospelý"), s.length, 0, Math.min(5 - b.length, s.length + vol), n => zmen(dospeli(), [...(n > s.length ? [...s, 8] : s.slice(0, n)), ...b])), r(T("Bábätká"), T("do 2 rokov · na kolenách, poplatok asi 25 až 30 € za let"), b.length, 0, 5 - s.length, n => zmen(dospeli(), [...s, ...(n > b.length ? [...b, 1] : b.slice(0, n))])));
    if (babaVela()) O.push(el("p", "vystraha", babaText()));
    if (s.length) { const g = el("div", "dva ktov"); s.forEach((v, i) => { const l = el("label", "pole"), q = el("select"); for (let n = 2; n <= 17; n++) { const o = el("option", "", sklon(n, T("rok"), T("roky"), T("rokov"))); o.value = n; q.append(o); } q.value = v; q.onchange = () => zmen(dospeli(), [...s.map((y, j) => (j === i ? +q.value : y)), ...b]); l.append(el("span", "n", s.length > 1 ? T`Vek dieťaťa ${i + 1}` : T("Vek dieťaťa")), q); g.append(l); }); O.push(g); }
    if (d.length) O.push(el("p", "meta", T("Počíta sa vek v deň letu. Ak bude mať bábätko pri spiatočnom lete už 2 roky, zadajte ho ako dieťa.")));
    if (malicke()) { const l = el("label", "prep"), c = el("input"); c.type = "checkbox"; c.checked = !!S.detiVh; c.onchange = () => { S.detiVh = c.checked; ukaz = 30; kresli(); }; l.append(c, el("span", "", T("Skryť mestá a výlety náročné pre malé dieťa"))); O.push(l); }
    O.push(tlac(T("Hotovo"), () => $("panel").close(), "hl")); return O;
  });
}
function detiTlacidlo() { $("detib").replaceChildren(ik("dvaja"), ktoText()); }
