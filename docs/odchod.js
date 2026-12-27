/* Odchod na web predajcu: živá cena Ryanairu ešte pred kúpou, čo tam treba vybrať a oznámenie, keď sa cena líši.
   Cena v ponuke je z rannej kontroly. Okno sa vždy otvára priamo ťuknutím na odkaz, overenie naň nikdy nečaká. */
const ZIVE = new Map(), ZIVO = new Map(), ZIVE_MS = 10 * 6e4;
const zivyLet = l => l.a === "FR" && !window.OBCHOD && !D.vypnute?.includes("FR") && l.o.slice(0, 10) >= dnesD(), zivaL = l => { const z = ZIVE.get(klucL(l)); return z && z.osob === +S.osob ? z : null; };
/* Po chybe skúsime znova už o minútu. */
const cerstva = l => { const z = zivaL(l); return !!z && Date.now() - z.kedy < (z.chyba ? 6e4 : ZIVE_MS); };
/* Cena na osobu. Ryanair vracia súčet za všetkých; keď za túto cenu nie je dosť miest, nevráti nič. Bez meny odpovie v mene krajiny odletu, tú ukáže aj jeho web. */
async function cenaFR(l, osob, m) {
  const d = l.o.slice(0, 10), h = l.o.slice(11), r = await fetch("https://services-api.ryanair.com/farfnd/v4/oneWayFares?" + new URLSearchParams({ departureAirportIataCode: l.z, arrivalAirportIataCode: l.k, outboundDepartureDateFrom: d, outboundDepartureDateTo: d, outboundDepartureTimeFrom: h, outboundDepartureTimeTo: h, adultPaxCount: osob, market: "sk-sk", ...(m && { currency: m }) }), { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("HTTP " + r.status); const p = (await r.json()).fares.find(y => y.outbound.departureDate.slice(0, 16) === l.o)?.outbound.price; return p ? { c: Math.round(p.value / osob * 100) / 100, m: p.currencyCode } : null;
}
/* m = mena, v ktorej predajca ukáže celú rezerváciu; prázdna, ak sa let kupuje sám. Vráti menu pre ďalší let tej istej rezervácie. */
async function overLet(l, m = "") {
  const osob = +S.osob, bolo = l.c, z = { kedy: Date.now(), osob, bolo };
  try {
    let n = osob, w = await cenaFR(l, n, m); if (!w && n > 1) { n = 1; w = await cenaFR(l, 1, m); z.malo = !!w; }
    /* Prázdna odpoveď môže byť chvíľková, let vyradíme až po druhej. */ if (!w) { await new Promise(r => setTimeout(r, 1200)); w = await cenaFR(l, 1, m); z.malo = !!w && osob > 1; if (w) n = 1; }
    const e = !w || w.m === "EUR" ? w : await cenaFR(l, n, "EUR"); if (w && e?.m !== "EUR") throw new Error("mena");
    z.c = e ? e.c : null; if (!e) vyradLet(l); else if (citajMrtve()[klucL(l)]) zapisMrtve(q => { delete q[klucL(l)]; }); if (w && w.m !== "EUR") z.web = w; m = w?.m || m;
    if (e) { l.c = e.c; const o = D.lety.find(y => klucL(y) === klucL(l)); if (o) o.c = e.c; }
  } catch { z.chyba = true; }
  ZIVE.set(klucL(l), z); return m;
}
const jednaRez = x => nakup(x).length === 1;
/* Overí lety výletu. Druhé volanie počas behu dostane ten istý výsledok. */
function zivo(x, znova) {
  const id = idV(x) + S.osob, L = [x.t, x.s].filter(zivyLet); if (ZIVO.has(id)) return ZIVO.get(id);
  if (!L.length || (!znova && L.every(cerstva))) return Promise.resolve();
  const p = (async () => { let m = ""; for (const l of L) { const w = await overLet(l, m); m = jednaRez(x) ? w : ""; } x.cena = Math.round((x.t.c + x.s.c) * 100) / 100; })().finally(() => ZIVO.delete(id)); ZIVO.set(id, p); return p;
}
/* Čo sa zmenilo oproti cene, ktorú mal človek pred očami. */
function zmenaLetu0(l, bolo) {
  const z = zivaL(l), n = `${l.z} → ${l.k}`; if (!z || z.chyba) return null;
  if (z.c == null) return el("p", "vystraha", T`Let ${l.z} → ${l.k} sa teraz nedá kúpiť za základnú cenu alebo je vypredaný.`);
  if (z.malo) return el("p", "vystraha", T`Let ${n}: za ${eur(z.c)} už nie je dosť miest pre ${z.osob}, na webe bude drahší.`);
  return Math.abs(z.c - bolo) < 0.01 ? null : z.c > bolo ? el("p", "vystraha", T`Let ${n} medzitým zdražel: ${eur(bolo)} → ${eur(z.c)} na osobu.`) : el("p", "spolu", T`Let ${n} medzitým zlacnel: ${eur(bolo)} → ${eur(z.c)} na osobu.`);
}
const zmenyCeny = x => [x.t, x.s].filter(l => zivyLet(l) && zivaL(l)?.c != null).map(l => zmenaLetu0(l, zivaL(l).bolo)).filter(Boolean); // vypredaný let má vlastnú kartu
/* Riadok o overení pod letmi. Keď sa cena nezmenila, vymení sa len on, nie celá obrazovka. */
function stavCeny(x) {
  const L = [x.t, x.s].filter(zivyLet), p = el("p", "meta"); p.id = "zivo"; p.setAttribute("role", "status"); if (!L.length) { p.hidden = true; return p; }
  const Z = L.map(zivaL), mena0 = z => new Intl.NumberFormat(LOC, { style: "currency", currency: z.web.m }).format(z.web.c);
  if (ZIVO.has(idV(x) + S.osob) || Z.some(z => !z)) p.textContent = T("Overujem cenu u Ryanairu…");
  else if (Z.some(z => z.chyba)) p.textContent = T("Cenu sa teraz nepodarilo overiť u Ryanairu, je z poslednej kontroly.");
  else { p.textContent = T`Cena u Ryanairu overená o ${new Date(Math.min(...Z.map(z => z.kedy))).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" })}.`; const w = L.map((l, i) => Z[i].web && `${l.z} → ${l.k} ${mena0(Z[i])}`).filter(Boolean); if (w.length) p.textContent += " " + T`Jeho web ju ukáže v inej mene: ${w.join(", ")}.`; }
  return p;
}
/* Pri otvorení výletu cenu overíme sami, aby pri kúpe neprekvapila. */
function overPlan(x) {
  const L = [x.t, x.s].filter(zivyLet); if (!L.length || L.every(cerstva) || ZIVO.has(idV(x) + S.osob) || navigator.onLine === false) return;
  const pred = x.cena; zivo(x).then(() => { if (S.typ !== "plan" || P?.x !== x) return; if (x.cena !== pred || zmenyCeny(x).length || mrtve(x).length) { P.ine = P.casy = null; kresli(); } else document.getElementById("zivo")?.replaceWith(stavCeny(x)); });
}
/* Okruh: po otvorení cesty overíme všetky jej lety Ryanairu. Termín ostane vybraný, aj keď sa jeho cena zmení. */
/* Keď je let vypredaný, nastúpi ďalší termín; najviac trikrát za sebou, aby výpadok u Ryanairu nevyradil celú ponuku. */
let cestaIde = false, cestaKol = { id: "", n: 0 }; const letyCesty = x => [x.t, ...x.H.filter(h => h.o), x.s].filter(zivyLet);
function cestaCena(x) {
  const L = letyCesty(x), O = L.filter(l => zivaL(l)?.c != null).map(l => zmenaLetu0(l, zivaL(l).bolo)).filter(Boolean), p = el("p", "meta"), Z = L.map(zivaL); p.id = "zivoc"; p.setAttribute("role", "status"); if (!L.length) return O;
  p.textContent = cestaIde ? T("Overujem cenu u Ryanairu…") : Z.some(z => !z || z.chyba) ? T("Cenu sa teraz nepodarilo overiť u Ryanairu, je z poslednej kontroly.") : T`Cena u Ryanairu overená o ${new Date(Math.min(...Z.map(z => z.kedy))).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" })}.`; return [...O, p];
}
function overCesta(x) {
  const L = letyCesty(x).filter(l => !cerstva(l)); if (cestaIde || !L.length || navigator.onLine === false) return; const kde = zast().map(y => y.m + y.n).join(); if (cestaKol.id !== kde || Date.now() - cestaKol.kedy > ZIVE_MS) cestaKol = { id: kde, n: 0, kedy: Date.now() }; if (cestaKol.n >= 3) return; cestaIde = true;
  Promise.all(L.map(l => overLet(l))).finally(() => {
    cestaIde = false; const Z = L.map(zivaL); cestaKol.n = Z.some(z => z?.c === null) ? cestaKol.n + 1 : 0; for (const l of L) if (zivaL(l)?.c === null) for (const d of TRV.dni.values()) for (const k in d) if (klucL(d[k]) === klucL(l)) delete d[k];
    if (Z.some(z => z && !z.chyba && z.c !== z.bolo)) { OKR.pamat.clear(); if (!TRV.vyb) TRV.vyb = x.t.o + x.s.o; } if (S.typ === "trip") kresli();
  });
}
/* Odkaz na kúpu: pri ťuknutí cenu overíme na pozadí. Ak sa líši, správa čaká v appke po návrate. */
function odchod(e, lety, x) {
  const L = lety.filter(zivyLet); if (L.length) e.addEventListener("click", () => {
    if (L.every(cerstva)) return; const bolo = L.map(l => l.c), over0 = () => (x ? zivo(x) : Promise.all(L.map(l => overLet(l))));
    const hotovo = async () => { await new Promise(r => setTimeout(r, 150)); /* najprv nech sa otvoria hotely, tie panel zatvárajú */ const V = () => L.map((l, i) => zmenaLetu0(l, bolo[i])).filter(Boolean); if (V().length) { kresli(); panel(T("Cena sa medzitým zmenila"), () => [...V(), el("p", "meta", T("Skontrolujte cenu na webe Ryanairu, kým zaplatíte."))]); } };
    over0().then(() => { if (!L.some(l => zivaL(l)?.chyba) || !document.hidden) return hotovo(); document.addEventListener("visibilitychange", () => { for (const l of L) if (zivaL(l)?.chyba) ZIVE.delete(klucL(l)); over0().then(hotovo); }, { once: true }); }); // telefón appku na pozadí uspí
  }); return e;
}
/* V jeden deň môže letieť viac spojov s celkom inou cenou, deň vyplní odkaz, čas si treba vybrať. */
const naWebe = x => el("small", "naweb", T`Na webe vyberte odlet ${x.t.o.slice(11)} a späť ${x.s.o.slice(11)}`);
