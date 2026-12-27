"use strict";
/* Prekvap nás: suma za všetkých a termín, appka hneď ukáže tri hotové výlety z rôznych miest. Cena je tá istá ako v zozname: letenky, doprava a hotel.
   Filtre zo zoznamu platia aj tu, len hľadané mesto nie, lebo pole na hľadanie tu nie je vidieť. */
const rzHot = () => S.typ !== "den" && S.spanie !== "bez" && !D.vypnute?.includes("HOT"); // s vypnutými hotelmi rátame len letenky a dopravu
function rzKand() {
  const h = S.hladaj; S.hladaj = "";
  try { return vysledky().filter(g => !J.domace(D, g[0]) && !NAV.includes(g[0].m)).flat().map(x => { const s = x.noci ? spolu(x) : null; return { x, s, suma: s ? s.suma : x.noci && rzHot() ? null : skutocna(x).suma }; }).filter(y => y.suma); } finally { S.hladaj = h; }
}
/* Tri rôzne dôvody a tri rôzne mestá: cena, hotel (bez hotela zľava na letenkách) a čas. Mestá z TIPY už boli ukázané. */
function rzTri(l) {
  const v = [], dal = TIPY.length > 0, zl = y => J.hodnot(y.x, BEZNE)?.pct || 0, pridaj = (nazov, sk, smie = () => true) => { const k = l.filter(y => !TIPY.includes(y.x.m) && !v.some(q => q.x.m === y.x.m) && smie(y)); if (k.length) v.push({ ...k.reduce((a, y) => { const p = sk(y), q = sk(a); return p > q || (p === q && y.suma < a.suma) ? y : a; }), nazov }); };
  pridaj(dal ? T("Ďalší lacný výlet") : T("Najlacnejší"), y => -y.suma);
  if (!rzHot()) pridaj(T("Veľká zľava na letenkách"), zl, y => zl(y) >= 10); else pridaj(dal ? T("Ďalší s dobrým hotelom") : T("Najlepší hotel"), y => y.s?.h?.r || 0, y => y.s?.h?.r >= 4);
  pridaj(dal ? T("Ďalší s dlhým pobytom") : T("Najviac času na mieste"), y => y.x.hodin); return v;
}
const rzDo = () => rzKand().filter(y => y.suma <= S.rozpocet);
/* Ďalšia trojica s losovaním. Keď sa mestá minú, ide sa odznova. */
function losuj() {
  if (tocim) return; const l = rzDo(); TIPY.push(...rzTri(l).map(y => y.x.m)); let v = rzTri(l); if (!v.length) { TIPY = []; v = rzTri(l); }
  if (!v.length || bezPohybu() || !Element.prototype.animate) return kresli();
  toc(v[0].x).finally(() => { tocim = false; kresli(); const k = document.querySelector("#prek>.vylet"); if (!k) return; k.classList.add("odhal"); konfety(k); brnk([12, 40, 24]); k.scrollIntoView({ behavior: "smooth", block: "nearest" }); });
}
const rzDni = (od, po, vecer) => { S.od = $("od").value = od; S.do = $("do").value = po; S.vecer = vecer; TIPY = []; kresli(); };
/* Najbližšie voľné víkendy a sviatky, hocikedy alebo vlastný termín. */
function rzTerminy() {
  const c = el("div", "cipy rzr"), cip = (t, zap, f) => { const b = tlac(t, f); b.setAttribute("aria-pressed", !!zap); c.append(b); }, posl = D.lety.reduce((a, l) => (l.o > a ? l.o : a), "").slice(0, 10), dni = posl ? Math.min(75, Math.max(0, Math.round((Date.parse(posl) - Date.parse(dnesD())) / 864e5))) : 0;
  const W = J.okna(J.plus(dnesD(), 1), dni, 0, 60).slice(0, 6), ina = (S.od || S.do) && !W.some(w => w.od === S.od && w.do === S.do); c.setAttribute("role", "group"); c.setAttribute("aria-label", T("Kedy máte voľno"));
  cip(T("Hocikedy"), !S.od && !S.do, () => rzDni("", "", false)); if (ina) cip(fTermin(S.od, S.do, ""), true, () => {}); for (const w of W) cip(`${den(w.od)} – ${den(w.do)}`, w.od === S.od && w.do === S.do, () => rzDni(w.od, w.do, true));
  cip(T("Iný termín"), false, () => terminPanel({ nadpis: T("Kedy máte voľno?"), od: S.od, po: S.do, prvy: T("Vyberte prvý voľný deň"), druhy: T("vyberte posledný voľný deň"), hotovo: (a, b) => rzDni(a, b, false) })); return c;
}
function prekvapenie() {
  if (tocim) return; const k = el("section", "karta kocka"), i = el("input"), c = el("div", "cis", `${S.rozpocet} €`), O = [k], hotel = rzHot();
  i.type = "range"; i.min = 60; i.max = 800; i.step = 10; i.value = S.rozpocet; i.setAttribute("aria-label", T("Rozpočet v eurách")); i.oninput = () => { c.textContent = mena(`${i.value} €`); }; i.onchange = () => { S.rozpocet = +i.value; TIPY = []; kresli(); };
  k.append(el("h2", "", T("Koľko chcete minúť?")), c, el("p", "", T`spolu ${pre()}, ${hotel ? T("aj s hotelom") : T("s dopravou do centra")}`), i); O.push(rzTerminy());
  if (hotel && !CENY) { O.push(el("p", "nic", T("Načítavam hotely…"))); return $("prek").replaceChildren(...O); }
  const l = rzKand(), v = rzTri(l.filter(y => y.suma <= S.rozpocet));
  if (v.length) { k.append(tlac(T("Ukázať iné"), losuj, "hl", "kocka")); for (const y of v) O.push(el("p", "n rzn", y.nazov), karta(y.x)); }
  else {
    const n = l.length ? Math.min(...l.map(y => y.suma)) : 0, w = el("div", "kup"), h = Math.ceil(n / 10) * 10; O.push(el("p", "nic", n ? T`Do tejto sumy nič nie je. Najlacnejší výlet stojí asi ${Math.round(n)} €.` : T("S týmito filtrami nič nemáme.")));
    if (n) w.append(tlac(T`Ukázať do ${h} €`, () => { S.rozpocet = h; TIPY = []; kresli(); }, "hl")); else if (S.od || S.do) w.append(tlac(T("Hocikedy"), () => rzDni("", "", false), "hl")); O.push(w);
  }
  $("prek").replaceChildren(...O);
}
