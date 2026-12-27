"use strict";
/* Skladanie výletu po krokoch: let → hotel → doprava → program → súhrn. Kupuje sa až v súhrne, dovtedy sa len vyberá. */
IK.kosik = '<path d="M3.500 4.500H6l2 10.500h9.500l2-7.500H7"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16" cy="19" r="1.300"/>';
function krokyVyletu(x, ku, ziv) {
  const K = [["lety", "let", T("Let")], ...(x.noci ? [["hotel", "hotel", T("Hotel")]] : []), ["doprava", "bod", T("Doprava")], ["plan", "pam", T("Program")], ["suhrn", "kosik", T("Súhrn")]];
  if (ku) K.unshift(...K.splice(K.findIndex(k => k[0] === "plan"), 1)); return [...(ziv ? [["cesta", "cas", T("Naživo")]] : []), ...K];
}
/* Lišta krokov. Kým sa výlet skladá, má čísla a fajky; kúpený výlet má ikony, lebo tam už na poradí nezáleží. */
function krokyLista(K, akt, ku, chod) {
  const sg = el("div", "seg kroky"), i0 = K.findIndex(k => k[0] === akt); sg.setAttribute("role", "tablist"); sg.setAttribute("aria-label", ku ? T("Časti výletu") : T("Kroky výletu"));
  K.forEach(([k, i, t], n) => { const b = tlac("", () => chod(k)), z = el("span", "kc"); if (ku) z.append(ik(i)); else if (n < i0) z.append(ik("ok")); else z.textContent = String(n + 1); z.setAttribute("aria-hidden", "true"); b.append(z, el("span", "kt", t)); b.dataset.sek = k; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", k === akt); if (!ku && n < i0) b.classList.add("hot"); sg.append(b); });
  return sg;
}
const KROKH = { lety: [T("Vyberte si let"), T("Zatiaľ nič nekupujete, iba si skladáte výlet.")], hotel: [T("Kde budete spať?"), T("Ťuknite na hotel, ktorý sa vám páči. Rezervujete ho až na konci.")], doprava: [T("Ako sa dostanete do mesta?"), T("Z letiska k ubytovaniu a späť.")], plan: [T("Čo budete robiť?"), T("Program sme vám poskladali. Môžete si ho upraviť.")], suhrn: [T("Hotovo, toto je váš výlet"), T("Teraz môžete nakúpiť. Začnite letenkami, tie sa míňajú najrýchlejšie.")] };
const krokHlava = (k, bez) => { const h = el("div", "krokh"); h.append(el("h2", "", KROKH[k][0]), el("p", "", bez ? T("Ubytovanie si vyberiete na Bookingu.") : KROKH[k][1])); return h; };
/* Spodná lišta: cena celého výletu a jedno tlačidlo ďalej. */
function krokBar(K, akt, x, suma, chod, sHotelom) {
  const i = K.findIndex(k => k[0] === akt), d = K[i + 1], ki = el("div"), kc = el("div", "kbc"); if (i > 0) ki.append(kruh("spat", T`Späť: ${K[i - 1][2]}`, () => chod(K[i - 1][0], 1), "kruh kbs"));
  kc.append(el("b", "fc", T`asi ${suma} €`), el("small", "", x.noci && !sHotelom ? T`bez hotela ${pre()}` : T`celý výlet ${pre()}`)); ki.append(kc, tlac(T`Ďalej: ${d[2]}`, () => chod(d[0], 1), "hl")); return ki;
}
/* ---------- hotely ---------- */
const hotSedi = (h, M, dane) => J.vyhovuje(h.r, +S.bhod) && (!+S.bkm || M.ostrov || h.km <= S.bkm / 1000) && (S.bdruh.length ? S.bdruh.includes(h.d) : smieSpat(h.d)) && (h.d !== "h" || !h.s || S.bhviezdy.includes(String(h.s))) && (!+S.bmax || !h.noc || h.noc * dane <= +S.bmax) && (S.bstrava !== "1" || h.b);
/* Genius: Booking dáva 1. úrovni 10 %, vyšším viac, ale len v zapojených hoteloch. Ktoré to sú, zvonku nevieme, preto rátame opatrne najnižšiu zľavu a píšeme „možno“. */
const genius = suma => (+S.bgenius && suma && !OB ? Math.round(suma * 0.9) : 0);
const geniusInfo = () => info(T("Zľava Genius"), T`Máte ${S.bgenius}. úroveň Genius. V hoteloch, ktoré sú v programe, dáva Booking zľavu ${["", "10 %", T("10 až 15 %"), T("10 až 20 %")][S.bgenius]}.`, T("Či je v programe práve tento hotel, zistíte po otvorení na Bookingu po prihlásení. My rátame s najnižšou zľavou 10 %."));
/* Hotel ako karta výletu. akcia = čo urobí ťuknutie, dole = tlačidlá pod kartou */
function hotKarta(h, n, { stitok, vyb, akcia, srdce0, dole } = {}) {
  const k = el("article", "vylet hk" + (vyb ? " vyb" : "")), b = tlac("", akcia, "vk"), f = el("span", "vf0"), v = el("span", "vn"), d = el("span", "vs"), L = el("span"), R = el("span", "fk"), od = el("span", "odz"), g = genius(h.suma), r = (i, t) => { const e = el("span"); if (i) e.append(ik(i)); e.append(t); return e; };
  if (h.f) f.append(foto(h.f + "?w=700&h=400&s=1")); if (vyb) { const e = el("span", "zl"); e.append(ik("ok"), T("Vybraný")); od.append(e); } if (stitok) od.append(el("span", "zl po", stitok)); f.append(od);
  v.append(el("b", "", h.n), el("small", "", [`${DRUH[h.d]}${h.s ? " " + "★".repeat(h.s) : ""}`, h.km != null && !MESTO[h.m]?.ostrov ? T`${kmt(h.km)} od centra` : ""].filter(Boolean).join(" · "))); f.append(v);
  L.append(el("span", "fc", h.suma ? T`asi ${h.suma} €` : T("cena na Bookingu")), el("small", "", h.suma ? `${sklon(n, T("noc"), T("noci"), T("nocí"))} ${pre()}` : sklon(n, T("noc"), T("noci"), T("nocí")))); if (!h.suma) L.firstChild.classList.add("mala"); if (g) L.append(el("small", "gen", T`s Genius možno ${g} €`));
  const zn = el("span", "znam"); zn.append(el("b", "", bod(h.r)), "/5"); R.append(zn, r("", sklon(h.c, T("recenzia"), T("recenzie"), T("recenzií"))), ...(h.b ? [r("jedlo", T("raňajky"))] : [])); d.append(L, R); b.append(f, d); if (vyb != null) b.setAttribute("aria-pressed", !!vyb); k.append(b); if (srdce0) { srdce0.classList.add("hv"); k.append(srdce0); } if (dole) k.append(dole); return k;
}
/* Všetko o hoteli v paneli: výhody, poloha, porovnanie a odkazy. */
function hotDetail(h, { m, M, V, c, n, x, vyber }) {
  panel(h.n, () => {
    const O = [], g = genius(h.suma), w = el("div", "kup stlpec"), hod = el("p", "hod"), dane = CENY?.dane || 1.17, po = el("div", "akcie"); if (h.f) { const i = foto(h.f + "?w=700&h=400&s=1"); i.className = "hdf"; O.push(i); }
    hod.append(el("b", "", bod(h.r) + "/5"), ...[sklon(h.c, T("recenzia"), T("recenzie"), T("recenzií")), M.ostrov ? "" : T`${kmt(h.km)} od centra`, h.b ? T("raňajky") : ""].filter(Boolean).map(y => el("span", "", y))); O.push(hod);
    if (h.suma) { const p = el("p", "hdc"); p.append(el("b", "fc", T`asi ${h.suma} €`), " ", el("small", "", `${sklon(n, T("noc"), T("noci"), T("nocí"))} ${pre()}`)); O.push(p); } if (g) { const p = el("p", "gen", T`S Genius možno ${g} € `); p.append(geniusInfo()); O.push(p); }
    { const vc = vycucKarta(h, V, M); if (vc) O.push(vc); } const u = el("ul", "hdp"); if (h.a) u.append(el("li", "", T("Adresa: ") + h.a)); for (const p of M.pamiatky.map(p => [p, J.km(h, p)]).sort((a, b) => a[1] - b[1]).slice(0, 4)) u.append(el("li", "", `${pn(p[0])}: ${cestou(p[1])}`)); if (u.children.length) O.push(el("h3", "", T("Čo je blízko")), u);
    if (vyber) w.append(tlac(T("Vybrať tento hotel"), () => { $("panel").close(); vyber(h.k); }, "hl")); w.append(ext(T("Otvoriť na Bookingu"), x ? hotelVylet(h, x) : kHotelu(h), vyber ? "slabe" : ""), recenzieLink(h)); O.push(w);
    { const pc = portalyTlac(h, c, n, dane, x); if (pc) O.push(pc); } po.append(ext(T("Mapa"), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.n + ", " + m)}`)); if (h.w && !/booking\.com/.test(h.w)) po.append(ext(T("Web hotela"), h.w)); if (!x) po.append(tlac(hotVyb(m).includes(h.k) ? T("Zrušiť porovnanie") : T("Porovnať"), () => { $("panel").close(); hotPrepni(m, h.k); }, "", "vaha")); O.push(po, el("p", "meta", T("Cena je odhad aj s daňami, presnú ukáže Booking. Hodnotenie je z Tripadvisoru."))); return O;
  });
}
/* Druhý krok: tri tipy a cesta k celému zoznamu. */
function hotelKrok(x, M, h, sh) {
  const n = J.hotelNoci(x), a = J.prichod(x), b = x.s.o.slice(0, 10), O = [];
  if (M == null) return [el("p", "nic", T("Načítavam hotely…"))];
  if (!M || !M.hotely.length) { const k = el("section", "karta"), w = el("div", "kup"); w.append(ext(T("Vybrať na Bookingu"), bookKde(x.m, a, b))); k.append(el("p", "", T("Voľné ubytovanie aj s cenou ukáže Booking pre vaše dátumy. Vrátite sa sem a pokračujete ďalej.")), w); return [k]; }
  const ceny = new Map((CENY?.v[[x.m, a, b].join("|")] || []).map(c => [c[0], c])), dane = CENY?.dane || 1.17, V = M.hotely.map(q => { const c = ceny.get(q.k), i = c ? izbaCena(c) : 0; return { ...q, m: x.m, km: J.km(M.c, q), noc: i, suma: c ? J.pobyt(i, n, 1, dane) : 0, nez: !!c && !c[5] && J.predajca(c[7]) === "neznamy" }; }), v = V.filter(q => hotSedi(q, M, dane)), T0 = vyberHotelov(v, M), vyb = h && V.find(q => q.k === h.k), R = new Map();
  if (vyb && !T0.has(vyb)) R.set(vyb, P.hotel ? T("Váš výber") : T("V cene výletu")); for (const [q, t] of T0) R.set(q, t); if (R.size < 2) for (const q of [...v].sort((p, r) => J.kvalita(r.r, r.c) - J.kvalita(p.r, p.c)).slice(0, 3)) if (!R.has(q)) R.set(q, "");
  const vyber = k => { P.hotel = k; brnk(8); kresli(); }, g = el("div", "mriezka hkg");
  for (const [q, t] of R) { const w = el("div", "hkd"); w.append(tlac(q === vyb ? T("Vybraný") : T("Vybrať"), () => vyber(q.k), q === vyb ? "vybr" : "", q === vyb ? "ok" : undefined), tlac(T("Podrobnosti"), () => hotDetail(q, { m: x.m, M, V, c: ceny.get(q.k), n, x, vyber }))); g.append(hotKarta(q, n, { stitok: t, vyb: q === vyb, akcia: () => vyber(q.k), dole: w })); }
  O.push(g, tlac(T`Všetky hotely (${v.length})`, () => kLetu(x), "dalej", "hotel")); if (+S.bgenius) { const p = el("p", "meta", T("Rátame aj s vaším Genius ")); p.append(geniusInfo()); O.push(p); } return O;
}
const bookKde = (m, a, b) => "https://www.booking.com/searchresults" + (JAZ === "en" ? "" : ".sk") + ".html?" + new URLSearchParams({ ss: J.anglicky(m), checkin: a, checkout: b, selected_currency: "EUR" }) + bookOsoby();
/* Tretí krok: z letiska k hotelu, medzi mestami a z domu na letisko. */
function dopravaKrok(x, h, m2, sp, st0) {
  const O = [listkyKarta(sDruhym(x))], k = el("section", "karta"), d = skutocna(x).d, w = el("div", "kup"), ciel = h || { q: x.m }; w.append(ext(h ? T("Trasa k hotelu") : T("Trasa do centra"), navUrl(ciel, "transit", { q: letisko(x.t.k) }), "slabe")); O[0].append(w); if (m2) O.push(presunKarta(x, m2, sp, st0)); if (window.DOPR) { const q = dopDoma(x); if (q) O.push(q); }
  k.append(el("h3", "", T`Doprava spolu asi ${Math.round(d.ciel + d.domov + d.medzi)} €`), ...riadkyDopravy(x, d)); O.push(k); return O;
}
/* ---------- piaty krok: čo kúpiť a kde ---------- */
function kupRiadok(n, i, nazov, popis, cena, ...o) { const r = el("section", "karta kkr"), h = el("div", "kkh"), t = el("div"), c = el("span", "kkc"); c.append(ik(i)); t.append(el("h3", "", n ? `${n}. ${nazov}` : nazov), ...(popis ? [el("p", "meta", popis)] : [])); h.append(c, t); if (cena) h.append(el("b", "kkp", cena)); r.append(h, ...o.filter(Boolean)); return r; }
function suhrnKrok(x, { h, sh, c, dop, bat0, PL, ku, C, m2, cr }) {
  const O = []; let n = 0; const w = (...a) => { const q = el("div", "kup stlpec"); q.append(...a.filter(Boolean)); return q; }, preslo = x.t.o.slice(0, 10) < dnesD();
  if (ku) O.push(dokKarta(x));
  else if (preslo) O.push(el("p", "vystraha", T("Výlet už prebehol")));
  else {
    const m = mrtve(x).length, q = kupRiadok(++n, "let", T("Letenky"), `${termin(x)}${odkial0(x)} · ${[...new Set([x.t.a, x.s.a])].map(a => AERO[a] || a).join(" + ")}`, `${Math.round(x.cena * S.osob + bat0)} €`, m ? null : w(kupit(x))); q.id = "kupl";
    if (!m) { q.append(naWebe(x)); if (nepriamo(x)) { const p = el("p", "meta predajca", T("Kúpa cez Aviasales: ak je tam aj aerolínia, vyberte ju.")); p.append(sprostredkovatel()); q.append(p); } const z = zmenyCeny(x); if (z.length) q.append(...z); } O.push(q);
  }
  if (x.noci && !preslo) {
    if (m2) for (const q of castiV(x)) O.push(kupRiadok(++n, "hotel", T`Hotel: ${J.mn(q.m)}`, `${datum(q.a)} – ${datum(q.b)}${q.h ? " · " + q.h.n : ""}`, q.hotel ? T`asi ${q.hotel} €` : "", w(ext(T("Rezervovať na Bookingu"), (q.h && bookPresne(q.h, q.a, q.b, bookOsoby())) || bookKde(q.m, q.a, q.b)))));
    else { const g = genius(sh?.hotel), q = kupRiadok(++n, "hotel", T("Hotel"), h ? h.n : T("Vyberiete si priamo na Bookingu"), sh?.hotel ? T`asi ${sh.hotel} €` : "", w(ext(T("Rezervovať na Bookingu"), h ? hotelVylet(h, x) : bookKde(x.m, J.prichod(x), x.s.o.slice(0, 10))))); if (g) { const p = el("p", "gen", T`S Genius možno ${g} € `); p.append(geniusInfo()); q.append(p); } const pc = h && cr && portalyTlac(h, cr, J.hotelNoci(x), CENY.dane, x); if (pc) q.append(pc); O.push(q); }
  }
  if (!preslo) {
    const L = [...new Set([x.t.k, x.s.z])].map(k => [k, listky(k)]), q = kupRiadok(++n, "listok", T("Doprava z letiska"), L.map(([k, l]) => (L.length > 1 ? letisko(k) + ": " : "") + l[0]).join(" · "), dop ? T`asi ${Math.round(dop)} €` : "", ...L.map(([k, l]) => (l[2] ? w(ext(L.length > 1 ? T`Kúpiť lístok (${k})` : T("Kúpiť lístok"), l[2], "slabe")) : el("p", "meta", T("Lístok kúpite na mieste."))))); if (m2) q.append(w(ext(T`Presun: ${m2}`, trasaMiest(x, m2), "slabe"))); O.push(q);
    const V = [], je = new Set(); for (const b of (PL || []).flatMap(d => d.body)) { const p = b.p; if (!p || p.vl || je.has(p.n) || !p.w) continue; const v = J.cenaVstupu(p.v); if (!(v > 0) && p.v !== "platené") continue; je.add(p.n); V.push([p, v]); }
    if (V.length) { const q2 = kupRiadok(++n, "pam", T("Vstupy"), T("Platené miesta z vášho programu."), ""); for (const [p, v] of V.slice(0, 8)) { const r = el("div", "jr"), z = el("div"); z.append(el("b", "", pn(p)), el("small", "", v ? T`asi ${Math.round(v)} €` : T("platený vstup"))); const a = ext(T("Web"), p.w); a.className = "hweb"; r.append(z, a); q2.append(r); } O.push(q2); }
  }
  if (!ku) { if (x.t.o.slice(0, 10) >= dnesD()) O.push(tlac(T("Už mám kúpené letenky"), () => kupPanel(x), "dalej", "ok")); O.push(C); }
  O.push(zoznam(x)); if (!ku) O.push(dokKarta(x)); return O;
}
/* ---------- záložka Hotely bez vybraného mesta ---------- */
let bmPam = { k: "", l: [] };
/* Najlacnejšia noc v každom meste z termínov, ku ktorým máme ceny. */
function mestaHotely() {
  const k = [CENY?.kedy, S.osob, S.deti.join(), S.bhod, S.spanie].join("|"); if (bmPam.k === k) return bmPam.l; const M = new Map(), od = J.plus(dnesD(), 1);
  for (const [t, v] of Object.entries(CENY?.v || {})) { const [m, a, b] = t.split("|"); if (a < od) continue; const n = Math.round((Date.parse(b) - Date.parse(a)) / 864e5); for (const y of v) { if (!y[5] || !smieSpat(y[2]) || !J.vyhovuje(y[3], +S.bhod)) continue; const c = J.pobyt(izbaCena(y), n, 1, CENY.dane) / n, z = M.get(m); if (!z || c < z.c) M.set(m, { m, a, b, n, c }); } }
  bmPam = { k, l: [...M.values()].sort((a, b) => a.c - b.c) }; return bmPam.l;
}
function mestoKarta(y) {
  const k = el("article", "vylet"), b = tlac("", () => { S.bmesto = y.m; S.bod = y.a; S.bdo = y.b; ukazH = 8; formular(); kresli(); scrollTo(0, 0); }, "vk"), f = el("span", "vf0"), v = el("span", "vn"), d = el("span", "vs"), L = el("span"), i = fotka(y.m), kr = krajM(y.m);
  if (i) f.append(i); v.append(el("b", "", J.mn(y.m)), el("small", "", kr ? krajN(kr) : "")); f.append(v); L.append(el("span", "fc", T`od ${Math.round(y.c)} €`), el("small", "", `${T("za noc")} ${pre()}`)); const R = el("span", "fk"), e = el("span"); e.append(ik("kal"), `${datum(y.a)} – ${datum(y.b)}`); R.append(e); d.append(L, R); b.append(f, d); k.append(b); return k;
}
/* Keď je mesto vybrané, ale dátumy nie: termíny, ku ktorým poznáme ceny. */
function terminyMesta(m) {
  const O = [], od = dnesD(), l = Object.keys(CENY?.v || {}).map(t => t.split("|")).filter(t => t[0] === m && t[1] > od).sort((a, b) => (a[1] + a[2] < b[1] + b[2] ? -1 : 1)).slice(0, 8), k = el("section", "karta");
  k.append(el("h2", "", T`Kedy budete v meste ${J.mn(m)}?`), tlac(T("Vybrať dátumy"), () => $("bdat").click(), "hl", "kal")); if (l.length) { const c = el("div", "cipy"); for (const [, a, b] of l) c.append(tlac(`${datum(a)} – ${datum(b)}`, () => { S.bod = a; S.bdo = b; formular(); kresli(); })); k.append(el("p", "meta", T("Ceny už poznáme na tieto termíny:")), c); } O.push(k); return O;
}
/* Z hotelov späť do rozrobeného výletu, na krok Hotel. */
function naVylet(k) {
  const x = vylet || navratV; if (!x) return; navratV = null; vylet = null; if (!P?.x || idV(P.x) !== idV(x)) { kPlanu(x, k); } else { if (k) P.hotel = k; S.typ = "plan"; } P.sek = "hotel"; kresli(); krokHore(1);
}
/* Nový krok sa začína hore, pri lište krokov. */
function krokHore(f) {
  const s = document.querySelector("#plan .obs>.seg"), n = s?.nextElementSibling, h = document.querySelector("#plan .krokh h2") || document.querySelector("#plan .kroky [aria-selected=true]"); if (!n) return;
  scrollTo({ top: Math.max(0, n.getBoundingClientRect().top + scrollY - s.offsetHeight - (parseFloat(getComputedStyle(s).top) || 0) - 18), behavior: "auto" }); if (f && h) { if (h.tagName === "H2") h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
