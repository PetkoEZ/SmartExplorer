"use strict";
/* Na ceste: navigácia, sekcia Naživo a príprava výletu na cestu bez internetu. */

/* ---------- navigácia ---------- */
const jablko = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const NAVAPP = [["google", "Google Mapy"], ["apple", "Apple Mapy"], ["waze", "Waze"]].map(([k, n]) => [k, T(n)]), navApp = () => (NAVAPP.some(y => y[0] === S.nav) ? S.nav : jablko ? "apple" : "google");
/* Vchod do terminálu podľa OpenStreetMap (© prispievatelia OpenStreetMap, 27. 12. 2026). Letiská s viacerými vzdialenými terminálmi tu zámerne nie sú, hľadajú sa podľa názvu. */
const LETPOZ = { BTS: [48.1697, 17.2], ALC: [38.287, -0.553], TIA: [41.4204, 19.7142], BUD: [47.4327, 19.2611], SUF: [38.9094, 16.2454], VCE: [45.5044, 12.3403], VIE: [48.1208, 16.5611], PMO: [38.1863, 13.1057], PFO: [34.7123, 32.4888], TRN: [45.1913, 7.644], VLC: [39.4915, -0.4737], ATH: [37.9361, 23.9475], PMI: [39.5503, 2.7291], PRG: [50.1065, 14.2671], CTA: [37.4702, 15.0671], BGY: [45.6659, 9.6987], BNX: [44.9336, 17.3037], STN: [51.8901, 0.2616], TSF: [45.6546, 12.2046], CHQ: [35.5397, 24.1405], WMI: [52.4463, 20.6513], KSC: [48.6729, 21.2374], OTP: [44.5703, 26.0785], GRO: [41.8981, 2.7659], OSR: [49.6954, 18.1204], BLQ: [44.5294, 11.2938], NAP: [40.8778, 14.2822], CIA: [41.7995, 12.5907], PSA: [43.6985, 10.4006], BRI: [41.1346, 16.7642], MLA: [35.8548, 14.4853], ZAD: [44.0967, 15.3534], SKG: [40.5247, 22.9758], EDI: [55.9479, -3.3618], IBZ: [38.8762, 1.368], GDN: [54.3807, 18.4684], BRS: [51.3863, -2.711], AGA: [30.3301, -9.4105], RAK: [31.6016, -8.0259], BRQ: [49.1545, 16.6919], SNN: [52.6929, -8.9221], DBV: [42.5606, 18.2617], BVA: [49.4593, 2.1121], LPL: [53.3367, -2.8545], VNO: [54.6443, 25.2804], AHO: [40.6311, 8.2957], RIX: [56.9226, 23.9791], KRK: [50.0725, 19.8015], NCL: [55.0373, -1.7098], CAG: [39.2539, 9.0602], LBA: [53.8694, -1.6598], RHO: [36.4026, 28.0909], TRS: [45.8214, 13.4854], OLB: [40.9025, 9.5156], HER: [35.3371, 25.1741], PSR: [42.4301, 14.188], BHX: [52.4514, -1.7349], NUE: [49.4944, 11.0784], FAO: [37.02, -7.9684], TPS: [37.9018, 12.4961], OPO: [41.2365, -8.6715], TFS: [28.0477, -16.5775], RMI: [44.0226, 12.6192], CFU: [39.6068, 19.9147], CDT: [40.2054, 0.0669], SVQ: [37.4234, -5.8993], HEL: [60.3164, 24.9647], ACE: [28.9513, -13.6076], FUE: [28.4521, -13.8694], LPA: [27.9384, -15.389], EMA: [52.8266, -1.3309], ZAZ: [41.6634, -1.0081], ZTH: [37.7544, 20.8867], JMK: [37.434, 25.3463], JSI: [39.1761, 23.5012], EFL: [38.1192, 20.505], KGS: [36.801, 27.0907], PVK: [38.9307, 20.7717], JTR: [36.4036, 25.4731], PUY: [44.8987, 13.9235], EVN: [40.1521, 44.3988], EIN: [51.4583, 5.3915], SEN: [51.5695, 0.7031], SJJ: [43.8261, 18.3363], LTN: [51.8801, -0.3752], TLL: [59.4164, 24.8003], NTE: [47.1579, -1.6018], BIO: [43.3048, -2.9064], BOD: [44.8301, -0.7016], ADB: [38.2932, 27.149], LIN: [45.4613, 9.2794], SCV: [47.6859, 26.3503], RMO: [46.9351, 28.9354], FNC: [32.6933, -16.776], SHJ: [25.3216, 55.5204], KUT: [42.1817, 42.4647], TAT: [49.0687, 20.2479], IST: [41.2627, 28.7425], TZL: [44.4639, 18.7102], BGO: [60.2877, 5.2309], PRN: [42.5746, 21.0299], VAR: [43.2368, 27.8275], PED: [50.0176, 15.7248] };
const letCiel = k => (LETPOZ[k] ? { y: LETPOZ[k][0], x: LETPOZ[k][1] } : { q: `${D.letiska[k]?.n || k} Airport (${k})` });
/* ciel = pamiatka, hotel, podnik alebo zastávka {y, x} či {lat, lon}, {q: názov}, alebo kód letiska. sposob = "walking", "transit" alebo "driving". od = odkiaľ, bez neho sa ide z miesta, kde človek je. */
const navUrl = (ciel, sposob = "walking", od = null) => J.navOdkaz(navApp(), typeof ciel === "string" ? letCiel(ciel) : ciel, sposob, od, jablko ? "apple" : "google");
/* Hotový odkaz „Navigovať“. Popis pre čítačku obsahuje aj názov cieľa. */
function navigovat(ciel, sposob = "walking", text = T("Navigovať"), trieda = "") { const a = ext(text, navUrl(ciel, sposob), trieda), n = typeof ciel === "string" ? letisko(ciel) : pn(ciel) || ciel.q; if (n) a.setAttribute("aria-label", `${text}: ${n}`); return a; }
const navPanel = () => panel(T("Navigácia"), () => { const w = el("div", "kup stlpec"); for (const [k, n] of NAVAPP) { const b = tlac(n, () => { S.nav = k; $("panel").close(); kresli(); }, "", k === navApp() ? "ok" : undefined); b.setAttribute("aria-pressed", k === navApp()); w.append(b); } return [w, el("p", "meta", T("Waze vie len cestu autom. Pešie trasy otvoríme v bežných mapách."))]; });

/* ---------- Naživo ---------- */
const zaKolko = m => (m < 1 ? T("teraz") : m < 60 ? T`o ${m} min` : m < 1440 ? T`o ${Math.floor(m / 60)} h ${m % 60} min` : T`o ${sklon(Math.round(m / 1440), T("deň"), T("dni"), T("dní"))}`);
const T112 = [...EU, "GB", "TR"], casV = (u, tz) => new Date(u).toLocaleTimeString("sv", { hour: "2-digit", minute: "2-digit", ...(tz && { timeZone: tz }) });
const casD = (u, tz) => new Date(u).toLocaleDateString("sv", tz && { timeZone: tz });
function cesta(x, PL, h0) {
  /* Bez vybraného hotela je v pláne len odhad najlacnejšieho, k tomu sa navigovať nesmie. */
  const m2 = druhe(x), h = h0 && (m2 ? P.hot?.[0] : P.hotel) === h0.k ? h0 : null, t = teraz(), K = J.kroky(sDruhym(x), PL, pasma(), D.daleko[x.t.z]?.min), { i, ide } = J.naZivo(K, t), O = [], nasp = k => k.l === x.s;
  const popis = k => ({
    zdomu: () => ["let", T("Vyrazte na letisko"), letisko(k.z), [k.z, "transit"]], letisko: () => ["let", T`Byť na letisku ${k.z}`, letisko(k.z), [k.z, "transit"]],
    let: () => ["let", T`Let ${k.l.z + " → " + k.l.k}`, T`${AERO[k.l.a] || k.l.a}, prílet ${k.l.e ? "~" : ""}${k.l.p.slice(11)}`, t < k.u ? [k.l.z, "transit"] : null],
    centrum: () => ["bod", h ? T("Do hotela") : T("Do centra"), h ? h.n : x.m, [h || (MESTO[x.m]?.c ? { ...MESTO[x.m].c, n: x.m } : { q: x.m }), "transit"]], presun: () => ["let", T`Presun: ${m2}`, "", trasaMiest(x, m2)],
    miesto: () => ["pam", prgNazov(k.b.p), kratkyVstup(k.b.p), [prgCiel(k.b.p, k.m || x.m), k.b.pesi === false ? "transit" : "walking"]], obed: () => ["jedlo", T("Rýchly obed"), "45 min"],
    odchod: () => ["bod", T("Vyrazte na letisko"), letisko(k.z), [k.z, "transit"]], doma: () => ["dom", T("Vitajte doma"), ""] })[k.k]();
  const odk = (n, text, tr) => (typeof n === "string" ? ext(text, n, tr) : navigovat(n[0], n[1], text, tr));
  const k = el("section", "karta teraz"), q = K[i]; if (i < 0) k.append(el("small", "", T("Hotovo")), el("h2", "", T("Výlet je za vami")), el("p", "", T("Nezabudnite dopísať výdavky.")));
  else {
    const [, n, p, u] = popis(q), odl = { odchod: x.s, letisko: x.t, zdomu: x.t }[q.k], min = y => Math.round((y - t) / 6e4), pot = K.slice(i + 1).find(y => y.u > t);
    const kedy = !ide ? T`Ďalej ${zaKolko(min(q.u))} · ${q.o.slice(11)}` : odl ? T`Teraz · odlet ${zaKolko(min(K.find(y => y.l === odl).u))}` : q.k === "let" ? T`Teraz · prílet ${zaKolko(min(q.k1))}` : ["miesto", "obed"].includes(q.k) ? T`Teraz · do ${J.cas(q.b.do)}` : T("Teraz");
    k.append(el("small", "", kedy), el("h2", "", n), el("p", "", p || "")); if (u) { const a = odk(u, T("Navigovať"), "hl"); a.prepend(ik("bod")); k.append(a); }
    if (["centrum", "odchod"].includes(q.k)) { const [n2, t2, u2] = listky(q.z); k.append(el("p", "lisn", `${n2}. ${t2}`)); { const d = window.DOPR && dopStav(q.k === "centrum" ? dopPrilet(q.z, x.t.p.slice(11)) : dopNavrat(q.z, x.s.o.slice(11))); if (d) k.append(d); } if (u2) { const a = ext(T("Kúpiť lístok"), u2, "hl"); a.prepend(ik("listok")); k.append(a); } }
    if (pot && pot !== q) k.append(el("p", "potom", T`Potom ${(pot.o.slice(0, 10) === casD(t, q.tz) ? "" : den(pot.o) + " ") + pot.o.slice(11)} ${popis(pot)[1]}`));
    /* Telefón po pristátí nemusí hneď prepnúť čas, preto ho povieme, keď sa líši. */
    const tu = casV(t, q.tz); if (q.tz && tu !== casV(t)) k.append(el("p", "potom", T`Časy sú miestne, teraz je tam ${tu}.`));
  }
  O.push(k, poruke(x, h, m2), dokKarta(x)); const v = el("section", "karta"), fo = el("form", "rych"), ic = el("input"); ic.inputMode = "decimal"; ic.placeholder = "0,00 €"; ic.setAttribute("aria-label", T("Suma výdavku v eurách")); ic.value = P.sumka || ""; ic.oninput = () => { P.sumka = ic.value; ic.setCustomValidity(""); }; fo.onsubmit = e => e.preventDefault(); const cp = el("div", "cipy");
  for (const [n, q] of [[T("Jedlo"), "jedlo"], [T("Doprava"), "let"], [T("Vstup"), "pam"], [T("Iné"), "plus"]]) { const b = tlac(n, () => { const c = J.suma(ic.value); if (!c) { ic.setCustomValidity(T("Zadajte sumu, napríklad 12,50.")); ic.reportValidity(); return; } const id = idV(x), r = ROZ[id] || { ine: 0, v: [] }; r.v.push({ t: n, c, kto: "ja", len: false }); P.sumka = ""; ulozRoz(id, r, x); }, "", q); cp.append(b); }
  const sp = (ROZ[idV(x)]?.v || []).reduce((a, y) => a + y.c, 0); fo.append(ic, cp); v.append(el("h3", "", T("Zaplatili ste niečo?")), fo); if (sp) v.append(el("p", "meta", T`Zatiaľ minuté ${eur(sp)}`)); O.push(v);
  const l = el("section", "karta os"); l.append(el("h3", "", T("Celý výlet"))); let dn = ""; K.forEach((q, n) => { const [ic2, m, p, u] = popis(q), bolo = n < i || i < 0, r = el("div", "krok" + (bolo ? " bolo" : n === i ? " dalej0" : "")), z = el("div"); if (q.o.slice(0, 10) !== dn) { dn = q.o.slice(0, 10); if (x.noci) l.append(el("p", "meta", den(dn))); } z.append(el("b", "", m), el("small", "", p || "")); r.append(el("span", "cas", q.o.slice(11)), ik(bolo ? "ok" : ic2), z); if (u && n > i && !bolo && !(q.k === "let" && !nasp(q))) { const a = odk(u, T("Navigovať")), lu = ["centrum", "odchod"].includes(q.k) && listky(q.z)[2]; if (lu) { const w = el("span", "dvao"); w.append(ext(T("Lístok"), lu), a); r.append(w); } else r.append(a); } l.append(r); }); O.push(l); return O;
}
/* Čo treba mať poruke aj bez signálu. */
function poruke(x, h, m2) {
  const k = el("section", "karta por"), r = (n, t, a) => { const d = el("div", "jr"), z = el("div"); z.append(el("b", "", n), el("small", "", t)); d.append(z, a); k.append(d); }; k.append(el("h3", "", T("Poruke")));
  if (h) r(h.n, [m2 && x.m, h.a || T("Váš hotel")].filter(Boolean).join(" · "), navigovat(h, "transit"));
  { const h2 = m2 && P.hot?.[1] && MESTO[m2]?.hotely?.find(y => y.k === P.hot[1]); if (h2) r(h2.n, [m2, h2.a || T("Váš hotel")].join(" · "), navigovat(h2, "transit")); }
  r(letisko(x.s.z), T`${den(x.s.o)} vyrazte o ${J.cas((J.minuty(x.s.o.slice(11)) - J.zMesta(x.s.z) + 1440) % 1440)}, odlet ${x.s.o.slice(11)}`, navigovat(x.s.z, "transit"));
  if (T112.includes(D.letiska[x.t.k]?.kraj)) { const a = el("a", "", T("Zavolať")); a.href = "tel:112"; r("112", T("Tiesňové číslo, funguje zadarmo"), a); }
  k.append(tlac(T`Navigácia: ${NAVAPP.find(y => y[0] === navApp())[1]}`, navPanel, "odkazb")); return k;
}

/* ---------- bez internetu ----------
   Uložené výlety si vopred stiahnu mesto (program, hotely, podniky), fotku mesta a fotky pamiatok. Sťahuje sw.js, stránka mu len povie čo a ukáže výsledok. */
const OFF = { stav: null, ide: false, cas: 0 }, offSlug = m => J.slug(m), offMesta = x => [x.m, druhe(x)].filter(Boolean);
const offMoje = () => ULO.filter(u => u.s.o.slice(0, 10) >= dnesD()).sort((a, b) => !!b.kup - !!a.kup || (a.t.o < b.t.o ? -1 : 1));
/* Letiská a vybraný hotel uložených výletov. Keď zmiznú z ponuky, výlet by inak stratil časové pásmo, mesto aj adresu. */
let OFFZ = zPamati("letenky-offline", {});
const offLetiska = () => { for (const [k, l] of Object.entries(OFFZ.let || {})) if (l?.m) VSETKO.letiska[k] ??= l; }, offHotel = k => (k && OFFZ.hot?.[k]) || null;
function offZaloha() {
  const n = { let: {}, hot: {} }; for (const u of offMoje()) { for (const k of [u.t.z, u.t.k, u.s.z, u.s.k]) if (D.letiska[k]) n.let[k] = D.letiska[k]; if (u.hotel) { const h = MESTO[u.m]?.hotely?.find(y => y.k === u.hotel) || offHotel(u.hotel); if (h) n.hot[u.hotel] = h; } }
  if (JSON.stringify(n) === JSON.stringify(OFFZ)) return; OFFZ = n; try { localStorage.setItem("letenky-offline", JSON.stringify(n)); } catch {}
}
const offSw = () => "serviceWorker" in navigator && location.protocol.startsWith("http") && !window.OBCHOD;
function offZmena(cakaj = 1500) { if (!D) return; offZaloha(); if (!offSw()) return; clearTimeout(OFF.cas); OFF.cas = setTimeout(offPriprav, cakaj); }
async function offPriprav() {
  if (OFF.ide) { OFF.znova = true; return; } const L = offMoje(), V = P?.x && !L.some(u => u.id === idV(P.x)) ? [P.x] : [], m = {}; if (!L.length && !V.length && !OFF.stav) return;
  /* Fotky pamiatok len k najbližším ôsmim uloženým výletom, jedno mesto má do 1 MB. */
  L.forEach((u, i) => { for (const q of offMesta(u)) m[offSlug(q)] ||= { foto: !!window.FOTKY?.[q], pam: i < 8 && !navigator.connection?.saveData }; }); for (const q of V.flatMap(offMesta)) m[offSlug(q)] ||= { foto: !!window.FOTKY?.[q], pam: false };
  OFF.ide = true; offObnov();
  try {
    if (L.some(u => u.kup) && !(await navigator.storage?.persisted?.()) && !OFF.trvalo) { OFF.trvalo = true; navigator.storage?.persist?.().catch(() => {}); }
    const r = await navigator.serviceWorker.ready; OFF.stav = await new Promise((ok, zle) => { const c = new MessageChannel(); let cas = setTimeout(zle, 90000); c.port1.onmessage = e => { if (e.data.ide) { clearTimeout(cas); cas = setTimeout(zle, 90000); return; } clearTimeout(cas); ok(e.data); }; r.active.postMessage({ vylety: m, siet: navigator.onLine !== false }, [c.port2]); });
  } catch {}
  OFF.ide = false; offObnov(); if (OFF.znova) { OFF.znova = false; offZmena(); }
}
/* Čo o výlete vieme: null = ešte nič, chyba = čo bude bez internetu chýbať. */
function offVylet(x) {
  const s = OFF.stav, M = s && offMesta(x).map(m => s.mesta[offSlug(m)]); if (!s || M.some(y => !y)) return null; const n = M.reduce((a, y) => a + y.n, 0), z = M.reduce((a, y) => a + y.z, 0), vsetko = f => M.every(f);
  return { apka: s.apka, mesto: vsetko(y => y.mesto), nema: M.some(y => y.nema), foto: vsetko(y => y.foto), n, z, miesto: s.miesto, ok: s.apka && vsetko(y => y.mesto || y.nema) };
}
function offRiadok(x) {
  if (!offSw() || !ULO.some(u => u.id === idV(x)) || x.s.o.slice(0, 10) < dnesD()) return null; const v = offVylet(x); if (!v && !OFF.ide) return null;
  const b = tlac("", () => offPanel(x), "offr" + (v?.ok ? " ma" : ""), v?.ok ? "ok" : v && !OFF.ide ? "pozor" : "znova"); b.id = "offr"; b.append(el("span", "", v?.ok ? T("Pripravené aj bez internetu") : v && !OFF.ide ? T("Bez internetu ešte nie je pripravené") : T("Pripravujem na cestu bez internetu…")), ik("dalej")); return b;
}
function offObnov() { if (S.typ !== "plan" || !P) return; const n = offRiadok(P.x), s = $("offr"); if (s && n) s.replaceWith(n); else if (n) document.querySelector("#plan .obs>.seg")?.before(n); else s?.remove(); if ($("panel").open && $("offp")) $("offp").replaceWith(offObsah(P.x)); }
function offObsah(x) {
  const w = el("div"), v = offVylet(x), r = (n, ok, t) => w.append(riadok(n, ok ? "✓" : t || T("chýba"))); w.id = "offp"; if (!v) { w.append(el("p", "", T("Pripravujem na cestu bez internetu…"))); return w; }
  r(T("Appka, lety a výdavky"), v.apka); r(T("Program, pamiatky, jedlo a hotel"), v.mesto, v.nema ? T("nemáme") : ""); r(T("Fotka mesta"), v.foto); if (v.z) r(T("Fotky pamiatok"), v.n >= v.z, `${v.n}/${v.z}`);
  if (v.miesto) w.append(el("p", "vystraha", T("V telefóne nie je dosť miesta. Uvoľnite ho a skúste znova.")));
  if (!v.ok || v.n < v.z || !v.foto) { const b = tlac(OFF.ide ? T("Sťahujem…") : T("Stiahnuť, čo chýba"), () => { offPriprav(); }, "hl", "znova"); b.disabled = OFF.ide; w.append(b); }
  return w;
}
const offPanel = x => panel(T("Na ceste bez internetu"), () => [offObsah(x), el("p", "meta", T("Navigácia je v inej aplikácii. Stiahnite si v nej mapu mesta vopred, inak bez internetu trasu neukáže.")), ...(typeof upIos === "function" && upIos() ? [el("p", "vystraha", T("Pridajte si appku na plochu. Safari inak uložené údaje po týždni bez otvorenia vymaže."))] : [])]);
/* Keď sa vráti signál, skúsi sa znova, čo sa bez neho nenačítalo. */
addEventListener("online", () => { if (!D) return; for (const m in MESTO) if (MESTO[m] === false) delete MESTO[m]; for (const [k, v] of POC) if (v.text === T("Počasie sa nepodarilo načítať.")) POC.delete(k); offZmena(500); if (["plan", "byt"].includes(S.typ)) tichoKresli(); });
