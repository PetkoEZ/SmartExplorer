"use strict";
const $ = id => document.getElementById(id), J = window.Jadro;
const AERO = { FR: "Ryanair", W6: "Wizz Air", OS: "Austrian", LH: "Lufthansa", EW: "Eurowings", PC: "Pegasus", VY: "Vueling", U2: "easyJet", EC: "easyJet", DS: "easyJet", VF: "AJet", XQ: "SunExpress", GQ: "Sky Express", D8: "Norwegian", LS: "Jet2", V7: "Volotea", DE: "Condor", X3: "TUI fly", I2: "Iberia Express", QS: "Smartwings", LX: "Swiss",
  TK: "Turkish Airlines", AF: "Air France", KL: "KLM", BA: "British Airways", IB: "Iberia", AZ: "ITA Airways", BT: "airBaltic", DY: "Norwegian", HV: "Transavia", TO: "Transavia", SN: "Brussels Airlines", LO: "LOT", SK: "SAS", AY: "Finnair", A3: "Aegean", TP: "TAP" };
const BYT = ["bmesto", "bod", "bdo", "bosob", "bizby", "bhod", "bkm", "bstrava", "bmax", "bzorad", "bgenius"];
const DNI = [T("ne"), T("po"), T("ut"), T("st"), T("št"), T("pi"), T("so")];
const ZAKLAD = { typ: "den", deti: [], detiVh: false, odkial: [], aerolinie: [], hladaj: "", osob: 1, spanie: "hotel", max: "", volno: "", kedy: [], dlzka: [], odlet: [], bat: 0, batks: 1, batv: {}, push: false, uKedy: 0, ine: false, zorad: "spolu",
  bmesto: "", bod: "", bdo: "", bosob: 1, bizby: 1, bhviezdy: ["3", "4", "5"], bhod: "80", bkm: "3000", bstrava: "0", bmax: "", bzorad: "pomer", bdruh: [], bstorno: true, bkupel: true, bgenius: "0",
  pohlad: "zoznam", navrezim: "skry", uDen: 75, uViac: 130, uHod: 4, uPok: 10, uSuh: "1", uPrip: "1", uTras: "1", letiska: null, vzhlad: "auto", casOd: "", casDo: "", jedlo: 20, rozpocet: 200, vlastne: {}, nalada: "", sucho: false, priamo: false, od: "", do: "", vecer: false, dov: 1, mapa: false };
/* Údaje z telefónu môžu byť poškodené alebo zo starej verzie. Appka sa musí otvoriť vždy, preto sa zlá časť nahradí predvolenou. */
const zPamati = (k, z, ok = y => (Array.isArray(z) ? Array.isArray(y) : y && typeof y === "object" && !Array.isArray(y))) => { try { const y = JSON.parse(localStorage.getItem(k)); return ok(y) ? y : z; } catch { return z; } };
let S = { ...ZAKLAD }, D = null, VSETKO = null, ukaz = 30, vylet = null;
const otvorene = new Set();
S = { ...ZAKLAD, ...zPamati("letenky", {}) }; for (const k in ZAKLAD) if (Array.isArray(ZAKLAD[k]) ? !Array.isArray(S[k]) : S[k] == null) S[k] = ZAKLAD[k];
if (!["den", "viac", "dve", "trip", "byt", "ulo", "plan", "vikend"].includes(S.typ)) S.typ = "den";
/* Od 27. 12. 2026 je predvolená 1 osoba. Staré predvolené hodnoty sa raz prepíšu, vlastné ostanú. */
if (!S.v1os) { if (+S.osob === 2) { S.osob = 1; if (+S.uDen === 150) S.uDen = 75; if (+S.uViac === 180) S.uViac = 130; S.uKedy = Date.now(); } S.v1os = 1; }
if (S.v1os < 2) { S.osob = S.bosob = S.bizby = 1; S.uKedy = Date.now(); S.v1os = 2; }
if (S.typ === "vikend") S.typ = "viac";
if (!S.verzia) { S.bzorad = "pomer"; } if (!(S.verzia >= 9)) { S.zorad = "spolu"; S.verzia = 9; }

/* V angličtine je znak eura pred sumou. */
/* Suma sa nesmie zalomiť medzi číslom a €. */
const mena = t => (!t.includes("€") ? t : JAZ === "en" ? t.replace(/(−?)(\d[\d.,]*) €/g, "$1€$2") : t.replace(/(\d) €/g, "$1\u00a0€"));
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = typeof txt === "string" ? mena(J.mn(txt)) : txt; return e; };
/* ---------- ikony, panely a drobnosti ---------- */
const IK = { uchop: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>', let: '<path d="M10.5 13.5 3 11l1.5-1.5 7 .5L16 5.5c1-1 3-1.5 3.8-.8.7.8.2 2.8-.8 3.8L14.500 13l.5 7L13.500 21.500l-3-8-3.500 3.500v2.500L5.500 21l-1-2.500L2 17.500 3.500 16H6z"/>', kal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', kocka: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01"/>', hotel: '<path d="M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.800"/>', srdce: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 7.500 2.800C19.500 15.400 12 20 12 20z"/>', spat: '<path d="M15 5l-7 7 7 7"/>', zdiel: '<path d="M12 15V4M8 7.500 12 3.500l4 4M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6"/>', filt: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.200"/><circle cx="8.500" cy="17" r="2.200"/>', cas: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', praca: '<rect x="3.500" y="8" width="17" height="11.500" rx="2.500"/><path d="M9 8V6.500A1.500 1.500 0 0 1 10.500 5h3A1.500 1.500 0 0 1 15 6.500V8"/>', slnko: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', dalej: '<path d="M9 5l7 7-7 7"/>', listok: '<path d="M4 7h16v3.500a1.500 1.500 0 0 0 0 3V17H4v-3.500a1.500 1.500 0 0 0 0-3zM14 7v10"/>', pozor: '<path d="M12 4 2.500 20h19zM12 10v4.500M12 17.500h.01"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11.500V16M12 8h.01"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', zvon: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 21h4"/>', dvaja: '<circle cx="9" cy="8.500" r="3"/><path d="M3.500 19c0-3 2.500-5 5.500-5s5.500 2 5.500 5M15.500 5.800a3 3 0 0 1 0 5.400M17.500 14.500c2 .7 3 2.300 3 4.500"/>', sprava: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>', odkaz: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>', vaha: '<path d="M8 4v16M16 4v16M8 8l-4 4 4 4M16 8l4 4-4 4"/>', znova: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 4v4h-4"/>', more: '<path d="M2.500 9c2 0 2 1.500 4.700 1.500S10 9 12 9s2 1.500 4.700 1.500S19.500 9 21.500 9M2.500 15c2 0 2 1.500 4.700 1.500S10 15 12 15s2 1.500 4.700 1.500S19.500 15 21.500 15"/>', hory: '<path d="M2.500 19 9 7l4 7 2.500-3.500 6 8.500z"/>', pam: '<path d="M4 9l8-5 8 5zM5 20h14M6.500 9v8M10.200 9v8M13.800 9v8M17.500 9v8"/>', jedlo: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3z"/>', noc: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', trhy: '<path d="M12 3l5 6h-2.500l4 5H15l3 4H6l3-4H5.500l4-5H7zM12 18v3"/>', mapa: '<path d="M9 4 3.500 6.500v13L9 17l6 3 5.500-2.500v-13L15 7zM9 4v13M15 7v13"/>', zoz: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', bod: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.200"/>', dom: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500"/>', lup: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>' };
const ik = n => { const e = el("span", "ik"); e.setAttribute("aria-hidden", "true"); e.innerHTML = `<svg viewBox="0 0 24 24">${IK[n]}</svg>`; return e; };
const tlac = (t, f, c = "", i) => { const b = el("button", c); b.type = "button"; if (i) b.append(ik(i)); if (t) b.append(typeof t === "string" ? mena(J.mn(t)) : t); b.onclick = f; return b; };
const kruh = (i, popis, f, c = "kruh") => { const b = tlac("", f, c, i); b.setAttribute("aria-label", popis); return b; };
/* Vysúvací panel. f() vráti obsah, pri prekreslení appky sa obnoví. */
let PANEL = null;
function panel(nazov, f) { PANEL = f; $("paneln").textContent = nazov; $("panelt").replaceChildren(...f()); if (!$("panel").open) { panelPred(); $("panel").showModal(); } else if (mStratene()) $("panel").querySelector("[data-zavri]").focus(); $("panelt").scrollTop = 0; }
const info = (nazov, ...t) => kruh("info", T("Vysvetlenie: ") + nazov, e => { e.preventDefault(); e.stopPropagation(); panel(nazov, () => t.map(y => el("p", "", y))); }, "inf");
const fotka = m => { const f = window.FOTKY?.[m]; if (!f) return null; const i = el("img"); i.src = `fotky/${J.slug(m)}.webp`; i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.onerror = () => i.remove(); return i; };
const MES = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), datum = s => (JAZ === "en" ? `${+s.slice(8, 10)} ${MES[+s.slice(5, 7) - 1]}` : `${+s.slice(8, 10)}. ${+s.slice(5, 7)}.`);
const termin = x => !x.noci ? den(x.t.o) : `${DNI[J.dow(x.t.o)]} – ${DNI[J.dow(x.s.o)]}, ${x.t.o.slice(5, 7) === x.s.o.slice(5, 7) ? +x.t.o.slice(8, 10) + (JAZ === "en" ? "" : ".") : datum(x.t.o)} – ${datum(x.s.o)}`;
const pre = () => osobyText() || T`pre ${S.osob === 1 ? T("1 osobu") : S.osob}`;
const desat = t => (JAZ === "en" ? t : t.replace(".", ",")), eur = x => desat(x.toFixed(2)) + " €";
const den = s => `${DNI[J.dow(s)]} ${datum(s)}`;
/* Výlet do dvoch miest: odlet je z iného mesta ako prílet. */
const druhe = x => { const b = D.letiska[x.s.z]?.m; return b && b !== x.m ? b : ""; }, sDruhym = x => { const b = druhe(x); return b ? { ...x, m2: b } : x; }, nazovV = x => (druhe(x) ? T`${x.m} a ${druhe(x)}` : J.mn(x.m));
const batN = () => ({ druh: +S.bat, kusov: Math.min(9, Math.max(1, +S.batks || 1)), osob: +S.osob, vl: S.batv }), batO = x => J.batVylet(x.t, x.s, batN()) + babaO(x), letenky = x => (kupa(x) ? x.cena : x.cena + batO(x)), odkial0 = x => (x.t.z !== D.domov[0] && J.DOMACE[x.t.z] ? ` · ${JAZ === "en" ? "from" : "z"} ${zLet(x.t.z)}` : ""), zLet = k => (JAZ === "en" ? J.mn(J.DOMACE[k].n) : J.DOMACE[k].g);
const bez = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const sklon = (n, a, b, c) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
const letisko = k => { const l = D.letiska[k]; return l && l.n !== l.m ? `${l.n} (${k})` : `${l ? l.m : k} (${k})`; };

const odkaz = (a, z, k, von, spat) => J.odkazLet(a, z, k, von, spat, cestujuci());
const nakup = x => { const a = x.t.o.slice(0, 10), b = x.s.o.slice(0, 10), n = k => AERO[k] || k; return x.t.a === x.s.a && !x.ine && !x.ineTam ? [[n(x.t.a), odkaz(x.t.a, x.t.z, x.t.k, a, b)]] : [[T`Tam: ${n(x.t.a)}`, odkaz(x.t.a, x.t.z, x.t.k, a)], [T`Späť: ${n(x.s.a)}`, odkaz(x.s.a, x.s.z, x.s.k, b)]]; };
/* Letenka sa otvorí v novom okne a appka medzitým ponúkne ubytovanie k tým istým dátumom. */
function kupLink(x, t, u, c) { const e = ext((otvorene.has(u) ? "✓ " : "") + t, u, c), vsetky = nakup(x).map(y => y[1]); e.addEventListener("click", () => { otvorene.add(u); setTimeout(() => { if (x.noci && vsetky.every(y => otvorene.has(y))) { $("panel").close(); kLetu(x); } else kresli(); }, 50); }); return odchod(e, [x.t, x.s].filter(l => vsetky.length === 1 || u === odkaz(l.a, l.z, l.k, l.o.slice(0, 10))), x); }
function kupit(x) {
  const n = nakup(x); if (n.length === 1) return kupLink(x, T("Kúpiť letenky"), n[0][1], "hl");
  return tlac(T("Kúpiť letenky"), () => panel(T("Dve samostatné letenky"), () => { const w = el("div", "kup stlpec"); w.append(...nakup(x).map(([t, u], i) => kupLink(x, `${t}, ${(i ? x.s : x.t).o.slice(11)}, ${eur((i ? x.s : x.t).c)}`, u))); return [...[x.t, x.s].map(l => el("p", "meta", `${l.z} → ${l.k}: ${cezKoho(l)}`)), el("p", "meta", T("Kúpte obe. Ak jeden let zrušia, druhý vám nemusia preplatiť.")), w]; }), "hl");
}
/* Na ostrovoch by filter „od centra“ meral od stredu ostrova. */
const OSTROVY = ["Tenerife", "Malta", "Gran Canaria", "Fuerteventura", "Lanzarote"];
function booking(typ) {
  const f = typ === "penzion" ? ["ht_id=216", "ht_id=208"] : typ === "apartman" ? ["ht_id=201"] : S.bhviezdy.map(h => `class=${h}`);
  f.push(`review_score=${S.bhod}`);
  if (+S.bkm && !OSTROVY.includes(S.bmesto.trim())) f.push(`distance=${S.bkm}`);
  if (+S.bstrava && typ !== "apartman") f.push(`mealplan=${S.bstrava}`);
  if (S.bstorno) f.push("fc=2");
  if (S.bkupel) f.push("roomfacility=38");
  if (+S.bmax) f.push(`price=EUR-min-${Math.floor(+S.bmax)}-1`);
  return "https://www.booking.com/searchresults" + (JAZ === "en" ? "" : ".sk") + ".html?" + new URLSearchParams({ ss: J.anglicky(S.bmesto), checkin: S.bod, checkout: S.bdo, selected_currency: "EUR", nflt: f.join(";"), order: S.bzorad === "pomer" ? "bayesian_review_score" : S.bzorad }) + bookOsoby(Math.max(1, S.bosob - detiSed().length), S.bizby);
}
function byt() {
  const dnes = new Date().toLocaleDateString("sv"), n = S.bod && S.bdo ? Math.round((Date.parse(S.bdo) - Date.parse(S.bod)) / 864e5) : 0;
  const ch = !S.bmesto.trim() ? T("Zadajte mesto.") : !S.bod || !S.bdo ? T("Zadajte dátum príchodu a odchodu.") : S.bod < dnes ? T("Príchod je v minulosti.") : n < 1 ? T("Odchod musí byť neskôr ako príchod.") : "";
  $("bchyba").hidden = !ch || !S.bod && !S.bdo; $("bchyba").textContent = ch;
  for (const [id, t] of [["bhotel", "hotel"], ["bpenzion", "penzion"], ["bapartman", "apartman"]]) { if (ch) $(id).removeAttribute("href"); else $(id).href = booking(t); $(id).setAttribute("aria-disabled", !!ch); }
  for (const b of $("bhviezdy").children) b.setAttribute("aria-pressed", S.bhviezdy.includes(b.dataset.v));
  const x = vylet; $("bsuhrn").textContent = ch ? T("Kam a kedy?") : `${S.bmesto.trim()} · ${datum(S.bod)} – ${datum(S.bdo)}`;
  const poz = !x ? "" : (J.prichod(x) < x.t.p.slice(0, 10) ? T` Pristanete po polnoci, preto je hotel už od ${den(J.prichod(x))}` : "") + (x.t.p.slice(11) >= "21:00" || x.t.p.slice(11) < "06:00" ? T(" Prídete neskoro, overte si nočnú recepciu.") : "");
  if (x) navratV = null; hotely(ch, poz.trim()); if (navratV) $("sumar").replaceChildren(prgHotSumar()); $("sumar").hidden = !x && !navratV;
  $("bgtext").textContent = T("Zľavy Genius uvidíte len po prihlásení na Booking. Prihláste sa raz a tlačidlá nižšie už otvoria vaše ceny.")
    + (+S.bgenius ? T` Pri vašej úrovni hľadajte modrý štítok Genius: zľava je najviac ${[0, 10, 15, 20][S.bgenius]} %, napríklad zo 100 € na ${[0, 90, 85, 80][S.bgenius]} €. Platí len v zapojených ubytovaniach${S.bgenius === "3" ? T(", niektoré pridajú raňajky alebo lepšiu izbu") : ""}.` : T(" Úroveň nájdete na Bookingu v profile."));
  $("btip").textContent = T("Čistota: Booking podľa nej filtrovať nevie. V detaile ubytovania pozrite „Hodnotenie v kategóriách“ a vyberajte od 8,5 vyššie.\n")
    + T("Penzióny a apartmány často nemajú hviezdičky, preto sa pri nich nefiltrujú. Pri apartmánoch sa nefiltruje ani strava. Overte si poplatok za upratovanie a spôsob prevzatia kľúčov.\n")
    + (OSTROVY.includes(S.bmesto.trim()) ? T("Pri ostrove sa vzdialenosť od centra nefiltruje, radšej zadajte konkrétne mesto.\n") : "")
    + T("Miestna daň z ubytovania sa často platí až na mieste. Ak je výsledkov málo, zrušte najprv stravu alebo vzdialenosť.");
}
function kLetu(x) {
  if (vylet === x && S.typ === "byt") return kresli(); if (druhe(x)) return kHotelom(x, castiV(x)[0]);
  if (S.typ === "plan") hash(""); vylet = x; navrhH = spolu(x)?.h?.k || null; vybrany = (P?.x && idV(P.x) === idV(x) ? P.hotel : hotelUlo(x)) || navrhH; ukazH = 8; ukazP = 8; $("bform").open = false; S.typ = "byt"; S.bmesto = x.m; S.bod = J.prichod(x); S.bdo = x.s.o.slice(0, 10); S.bosob = S.osob; S.bizby = izieb();
  formular(); kresli(); scrollTo(0, 0);
}
/* ---------- hotely, súčet a pamiatky ---------- */
let CENY = null, vybrany = null, navrhH = null, ukazH = 8, ukazP = 8;
let ULO = zPamati("letenky-ulozene", []).filter(u => u && u.id && u.m && [u.t, u.s].every(l => l && l.z && l.k && typeof l.o === "string" && typeof l.p === "string")).map(u => (Array.isArray(u.h) && u.h.length ? u : { ...u, h: [[u.t.o.slice(0, 10) < "2026-12-01" ? u.t.o.slice(0, 10) : "2026-12-01", Math.round((u.t.c + u.s.c) * 100) / 100]] }));
const uloz = () => { ucZmena(); upZmena(); try { localStorage.setItem("letenky-ulozene", JSON.stringify(ULO)); return true; } catch { return false; } };
/* Uloženie výletu, keď prehliadač nedovolí zapisovať: povieme to raz, inak by výlet po zatvorení appky potichu zmizol. */
let neulozPov = false; const ulozPov = () => { if (uloz() || neulozPov) return; neulozPov = true; panel(T("Výlet sa neuloží natrvalo"), () => [el("p", "", T("V prehliadači nie je miesto alebo je zapnutý súkromný režim. Uložené výlety zmiznú po zatvorení appky.")), el("p", "meta", T("Výlet si môžete poslať sebe cez tlačidlo Zdieľať."))]); };
const idV = x => [x.t.a, x.t.z, x.t.k, x.t.o.slice(0, 10), x.s.a, x.s.z, x.s.k, x.s.o.slice(0, 10)].join("|"), lenLet = l => ({ a: l.a, z: l.z, k: l.k, o: l.o, p: l.p, c: l.c, e: l.e });
const dnesna = () => D.kedy.slice(0, 10);
const kupa = x => ULO.find(u => u.id === idV(x))?.kup || null, zaDni = d => { const n = Math.round((Date.parse(d.slice(0, 10)) - Date.parse(dnesD())) / 864e5); return n === 0 ? T("dnes") : n === 1 ? T("zajtra") : T`o ${sklon(n, T("deň"), T("dni"), T("dní"))}`; };
/* Kúpené letenky: zapíše cenu ako výdavok a prestane sledovať cenu. */
function kupPanel(x) {
  let c = String(Math.round((x.cena + batO(x)) * S.osob * 100) / 100).replace(".", ","), kto = "ja"; const id = idV(x), dva = +S.osob === 2;
  panel(T`Letenky ${nazovV(x)}`, () => { const f = el("form", "ucf"), l = el("label", "pole"), i = el("input", "odkaz"), b = el("button", "hl", T("Uložiť")); i.inputMode = "decimal"; i.value = c; i.required = true; i.oninput = () => { c = i.value; i.setCustomValidity(""); }; b.type = "submit"; l.append(el("span", "n", T`Koľko stáli spolu (${pre()})?`), i); f.append(l);
    if (dva) { const g = el("div", "seg"); for (const [k, t] of [["ja", T("Ja")], ["druha", T("Druhá osoba")]]) { const e = tlac(t, () => { kto = k; for (const y of g.children) y.setAttribute("aria-selected", y === e); }); e.setAttribute("aria-selected", kto === k); g.append(e); } f.append(el("span", "n", T("Kto platil?")), g); }
    f.append(b); f.onsubmit = e => { e.preventDefault(); const v = J.suma(c); if (!v) { i.setCustomValidity(T("Zadajte sumu, napríklad 120,50.")); i.reportValidity(); return; }
      const r = ROZ[id] || { ine: 0, v: [] }, q = Array.from(crypto.getRandomValues(new Uint8Array(6)), y => y.toString(16).padStart(2, "0")).join(""); pridajUlo(x); const u = ULO.find(y => y.id === id); if (u.kup) r.v = r.v.filter(y => y.i !== u.kup.i); r.v.push({ i: q, t: T("Letenky"), c: v, kto: dva ? kto : "ja", len: false }); u.kup = { c: v, d: dnesD(), i: q }; $("panel").close(); ulozRoz(id, r, x); }; return [f]; });
}
function zrusKupu(x) { const id = idV(x), u = ULO.find(y => y.id === id), r = ROZ[id]; if (!u?.kup) return; if (r) r.v = r.v.filter(y => y.i !== u.kup.i); u.kup = null; ulozRoz(id, r || { ine: 0, v: [] }, x); }
const hotelUlo = x => ULO.find(u => u.id === idV(x))?.hotel || null;
const pridajUlo = x => { const id = idV(x); if (!ULO.some(u => u.id === id)) ULO.push({ id, m: x.m, t: lenLet(x.t), s: lenLet(x.s), noci: x.noci, hodin: x.hodin, volno: x.volno, ine: x.ine, ineTam: x.ineTam, hotel: P?.x && idV(P.x) === id ? P.hotel : null, h: [[dnesna(), Math.round((x.t.c + x.s.c) * 100) / 100]] }); };
function hviezda(x) {
  const id = idV(x), b = kruh("srdce", "", () => { const i = ULO.findIndex(u => u.id === id); if (i >= 0) ULO.splice(i, 1); else pridajUlo(x); i < 0 ? ulozPov() : uloz(); stav_(); pocetUlo(); if (i < 0) { b.classList.remove("tep"); void b.offsetWidth; b.classList.add("tep"); brnk(10); } if (S.typ === "ulo") kresli(); }, "hv"), stav_ = () => { const a = ULO.some(u => u.id === id); b.setAttribute("aria-pressed", a); b.setAttribute("aria-label", a ? T("Odstrániť z uložených") : T("Uložiť výlet")); };
  stav_(); return b;
}
let DRUHY = zPamati("letenky-druhy", []).filter(x => x?.t?.o && x.s?.o), druhyNove = false;
function prijmi(t) { const v = J.zoznamZOdkazu(t); if (!v.length) return false; DRUHY = v; spOtv = druhyNove = true; try { localStorage.setItem("letenky-druhy", JSON.stringify(v)); } catch {} return true; }
const riadkova = (ikona, nazov, ...o) => { const k = el("details", "karta riadkova"), s = el("summary"); s.append(ik(ikona), nazov); k.append(s, ...o); return k; };
let spOtv = false;
function spolocne() {
  const w = el("div", "kup"), moje = new Set(ULO.map(u => u.id)), dnes = dnesD(), plat = DRUHY.filter(x => x.t.o.slice(0, 10) >= dnes), zh = plat.filter(x => moje.has(idV(x))), ine = plat.filter(x => !moje.has(idV(x))), poslat = ULO.filter(u => u.t.o.slice(0, 10) >= dnes).slice(-15), k = riadkova("dvaja", zh.length ? T`Vyberáme spolu: ${sklon(zh.length, T("zhoda"), T("zhody"), T("zhôd"))}` : T("Vyberáme spolu")); k.open = spOtv; k.ontoggle = () => { spOtv = k.open; };
  k.append(el("p", "meta", T("Pošlite si navzájom uložené výlety a appka ukáže zhodu."))); if (druhyNove && !plat.length) k.append(el("p", "vystraha", T("Termíny výletov z odkazu už prešli.")));
  if (zh.length) k.append(el("p", "spolu", T("Zhoda: ") + zh.map(x => `${x.m} ${datum(x.t.o)}`).join(", ")));
  for (const x of ine) { const n = J.najdi(D, x); k.append(riadokVyletu(n ? { ...x, t: n.t, s: n.s, cena: n.cena } : x, T("návrh druhej osoby"))); }
  if (poslat.length) { const b = tlac(T("Poslať moje"), () => posli("#u=" + J.zoznamDoOdkazu(poslat), T("Moje výlety"), b), "", "zdiel"); w.append(b); }
  const v = tlac(T("Vložiť odkaz"), () => { const i = el("input", "odkaz"); i.placeholder = T("Sem vložte odkaz"); i.oninput = () => { const m = i.value.match(/#([uvc])=([\w.-]+)/); if (!m) return; if (m[1] === "u") { if (prijmi(m[2])) kresli(); } else location.hash = m[0]; }; v.replaceWith(i); i.focus(); }); w.append(v); k.append(w); return k;
}
const pocetUlo = () => { const b = document.querySelector("[data-nav=ulo]"), n = ULO.length + OKU.length + HOTU.length; b.querySelector("i")?.remove(); if (n) b.append(el("i", "", n)); };
/* Pri nových cenách doplní históriu uložených výletov. */
function sleduj() { for (const u of ULO) { if (u.kup) { if (!u.nv && u.s.o.slice(0, 10) < dnesD()) { u.nv = 1; for (const m of [u.m, druhe(u)]) if (m && !NAV.includes(m)) { NAV.push(m); try { localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {} } } continue; } const n = J.najdi(D, u); if (!n) continue; const p = u.h[u.h.length - 1]; if (p[0] === dnesna()) p[1] = n.cena; else if (p[0] < dnesna()) u.h.push([dnesna(), n.cena]); if (u.h.length > 60) u.h.splice(1, 1); } okuSleduj(); uloz(); pocetUlo(); }
function riadokVyletu(x, pozn, chyba, ...vpravo) {
  const je = kupa(x), k = el("div", "ulr"), nah = el("span", "nah"), t = el("span"), c = el("span", "cz"), f = fotka(x.m), b = tlac("", () => kPlanu(x, null, chyba)); if (f) nah.append(f);
  t.append(el("b", "", nazovV(x)), el("small", "", termin(x))); if (pozn) t.append(typeof pozn === "string" ? el("small", "", pozn) : pozn); c.append(el("b", "", `${Math.round((je ? x.cena : letenky(x)) * S.osob)} €`), el("small", "", T("letenky"))); b.append(nah, t, c); k.append(b, ...vpravo); return k;
}
function ulozene() {
  const O = [], dnes = new Date().toLocaleDateString("sv"), pv = porovnaj(), bud = [], bole = [], ide = [], pyt = [];
  for (const u of [...ULO].sort((a, b) => (a.t.o < b.t.o ? -1 : 1))) {
    const n = J.najdi(D, u), po = u.s.o.slice(0, 10) < dnes, x = { ...u, t: n?.t || u.t, s: n?.s || u.s, cena: u.kup ? u.kup.c / S.osob : n?.cena ?? u.h[u.h.length - 1][1] }, d = Math.round((x.cena - u.h[0][1]) * S.osob), min = (ROZ[u.id]?.v || []).reduce((a, y) => a + y.c, 0);
    if (u.kup && !po) { const e = el("small", "dole", zaDni(u.t.o) === T("dnes") || u.t.o.slice(0, 10) < dnes ? T("ste na ceste") : zaDni(u.t.o)); const q = riadokVyletu(x, n?.posun ? el("small", "hore", T("zmenil sa čas letu, overte ho")) : e, false); if (n?.posun) q.querySelector("button>span:nth-child(2)").append(e); ide.push(q); continue; }
    if (po && !u.kup) { const w = el("div", "kup"), k = el("section", "karta"); w.append(tlac(T("Áno"), () => kupPanel(x), "hl"), tlac(T("Nie, odstrániť"), () => { ULO = ULO.filter(y => y !== u); uloz(); pocetUlo(); kresli(); })); k.append(el("h3", "", T`Boli ste tam? ${u.m}`), el("p", "meta", termin(u)), w); pyt.push(k); continue; }
    const pozn = po ? (min ? T`minuté ${eur(min)}` : "") : !n ? el("small", "hore", T("let teraz nie je v ponuke")) : n.posun ? el("small", "hore", T("zmenil sa čas letu")) : d ? el("small", d < 0 ? "dole" : "hore", T`${d < 0 ? "↓" : "↑"} ${Math.abs(d)} € od uloženia`) : "";
    const v = [hviezda(x)]; if (!po && ULO.filter(y => !y.kup && y.s.o.slice(0, 10) >= dnes).length > 1) v.unshift(cmpTlac(u)); const r = riadokVyletu(x, pozn, !n, ...v); if (po) r.classList.add("bola"); (po ? bole : bud).push(r);
  }
  const spolu0 = UC?.pr?.stav === "ano" && !druhyNove ? null : spolocne(), hore = spolu0 && druhyNove; if (hore) O.push(spolu0); if (PRIJATE) O.push(prijate()); if (ide.length) O.push(el("h2", "odd prvy", T("Ideme")), ...ide); O.push(...pyt); if (ide.length && bud.length) O.push(el("h2", "odd", T("Sledujeme"))); if (pv) O.push(pv);
  if (!ULO.length && !OKU.length && !HOTU.length) { const p = el("div", "nic"); p.append(ik("srdce"), el("b", "", T("Zatiaľ nič uložené")), T("Ťuknite na srdce pri výlete a budeme sledovať jeho cenu."), el("br"), tlac(T("Nájsť výlet"), () => ist("vyl"))); O.push(p); }
  else if (bud.length > 1 && !pv) { const t = el("p", "meta tip0"); t.append(ik("vaha"), CMP.length ? T("Vyberte ešte jeden výlet") : T("Ťuknite na túto ikonu a porovnáme výlety")); O.push(t); }
  O.push(...bud, ...okuRiadky(), ...hotuRiadky(), ...pamKarta()); if (bole.length || NAV.length) { const b = tlac("", dennikPanel, "karta dnk"), t = el("span"), J0 = J.dennik(ULO, ROZ, NAV, krajM, dnes); t.append(el("b", "", T("Denník ciest")), el("small", "", `${sklon(J0.mesta.length, T("mesto"), T("mestá"), T("miest"))}${J0.krajiny.length ? " · " + sklon(J0.krajiny.length, T("krajina"), T("krajiny"), T("krajín")) : ""}`)); b.append(ik("mapa"), t, ik("dalej")); O.push(b); } O.push(el("h2", "odd", T("Nastavenia")), ...[ucetKarta()].filter(Boolean), nastaveniaKarta(), upozornenia(), ...(spolu0 && !hore ? [spolu0] : []), ...podporaKarty()); $("ulo").replaceChildren(...O);
}
/* ---------- rozpočet výletu ---------- */
let ROZ = zPamati("letenky-rozpocty", {}); for (const k in ROZ) if (!Array.isArray(ROZ[k]?.v)) ROZ[k] = { ine: 0, ...ROZ[k], v: [] };
const NAVRH = {}; let ROZD = false;
function ulozRoz(id, r, x) { ROZ[id] = r; let ok = true; try { localStorage.setItem("letenky-rozpocty", JSON.stringify(ROZ)); } catch { ok = false; } pridajUlo(x); ok = uloz() && ok; pocetUlo(); kresli(); if (!ok) { $("pozor").hidden = false; $("pozor").textContent = T("Výdavok sa nepodarilo uložiť, v prehliadači nie je miesto alebo je zapnutý súkromný režim."); } }
/* PL = denný plán (ak ho máme), s = ubytovanie */
function rozpocet(x, s, PL) {
  const id = idV(x), r = ROZ[id] || { ine: 0, v: [] }, n = +S.osob, dva = n === 2 && !deti().length, k = el("section", "karta roz"), V = J.vyrovnaj(r.v);
  const uloz_ = () => ulozRoz(id, r, x);
  if (!PL) nacitajMesto(x.m);
  if (!PL && MESTO[x.m]) PL = J.plan(x, MESTO[x.m].c, MESTO[x.m].pamiatky, [], najmladsie());
  const c = skutocna(x, s?.hotel || 0), dni = x.noci + 1, jedlo = S.jedlo * dni * (dospeli() + detiSed().reduce((a, v) => a + (v < 12 ? 0.6 : 1), 0)), ps = (PL || []).flatMap(d => d.body).filter(b => b.p && !b.p.vl).map(b => J.cenaVstupu(b.p.v)), vst = Math.round(ps.reduce((a, y) => a + (y || 0), 0) * (dospeli() + detiSed().reduce((a, v) => a + (v < 6 ? 0 : 0.5), 0))), nez = ps.filter(y => y == null).length, sp = Math.round(c.suma + jedlo + vst + r.ine);
  const cislo = (t, h, f) => { const l = el("label", "pole"), i = el("input"); i.type = "number"; i.inputMode = "decimal"; i.min = 0; i.value = h; i.onchange = () => f(Math.max(0, +i.value || 0)); l.append(el("span", "n", t), i); return l; };
  const hl = el("div", "sum"); hl.append(el("h2", "", T("Rozpočet")), el("span", "fc", T`asi ${sp} €`)); k.append(hl);
  if (r.v.length) { const z = sp - V.spolu, m = el("div", "mer" + (z < 0 ? " nad" : "")), i = el("i"); i.style.width = Math.min(100, V.spolu / sp * 100) + "%"; m.append(i); k.append(m, el("p", "meta", z < 0 ? T`Minuté ${eur(V.spolu)}, o ${eur(-z)} viac` : T`Minuté ${eur(V.spolu)}, zostáva ${eur(z)}`)); if (dva) k.append(el("p", "spolu", V.dlh > 0 ? T`Druhá osoba vám dá ${eur(V.dlh)}` : V.dlh < 0 ? T`Druhej osobe dáte ${eur(-V.dlh)}` : T("Ste vyrovnaní"))); }
  const vyd = el("div"), od = el("details", "viacm"), os = el("summary", "", T("Z čoho sa skladá")); od.open = ROZD; od.ontoggle = () => { ROZD = od.open; }; od.append(os);
  od.append(riadok(x.noci && !s ? T("Letenky a doprava (cena ubytovania chýba)") : x.noci ? T("Letenky, doprava a ubytovanie") : T("Letenky a doprava"), T`asi ${c.suma} €`), riadok(T`Jedlo (${sklon(dni, T("deň"), T("dni"), T("dní"))}, ${sklon(n, T("osoba"), T("osoby"), T("osôb"))})`, T`asi ${Math.round(jedlo)} €`), riadok(PL ? T`Vstupy podľa plánu${nez ? T` (${nez} bez známej ceny)` : ""}` : T("Vstupy"), PL ? T`asi ${vst} €` : MESTO[x.m] === false ? T("neznáme") : T("načítavam…")));
  if (r.ine) od.append(riadok(T("Nákupy a iné"), eur(r.ine))); od.append(riadok(T("Na osobu"), T`asi ${Math.round(sp / n)} €`), el("p", "meta", T("Vstupné môže byť staršie, cudzie meny sú prepočítané približne.")), ...(deti().length ? [el("p", "meta", T("Vstup rátame deťom do 6 rokov zadarmo a starším za polovicu, jedlo deťom do 12 rokov o niečo menej. Presné zľavy má každé miesto iné."))] : []));
  const dv = el("div", "dva"); dv.append(cislo(T("Jedlo na osobu a deň (€)"), S.jedlo, v => { S.jedlo = v; kresli(); }), cislo(T("Nákupy a iné spolu (€)"), r.ine, v => { r.ine = v; uloz_(); })); od.append(dv);
  const kto = y => (y.kto === "ja" ? T("platili ste vy") : T("platila druhá osoba")) + (y.len ? T(", nedelí sa") : "");
  r.v.forEach((y, i) => { const b = el("button", "vyn", T("Odstrániť")), l = el("span"); b.type = "button"; b.setAttribute("aria-label", T`Odstrániť výdavok ${y.t}`); b.onclick = () => { r.v.splice(i, 1); uloz_(); }; l.append(y.t, " ", b); if (dva) l.append(el("small", "", kto(y))); vyd.append(riadok(l, eur(y.c), "vyd")); });
  k.append(el("h3", "", T("Výdavky")), vyd);
  const N = NAVRH[id] ??= { t: "", c: "", kto: "ja", len: "" }, f = el("form", "vf"), pole = (t, kl, i) => { const l = el("label", "pole"); i.value = N[kl]; i.oninput = i.onchange = () => { N[kl] = i.value; }; l.append(el("span", "n", t), i); return l; }, vyber = m => { const q = el("select"); for (const [v, t] of m) { const o = el("option", "", t); o.value = v; q.append(o); } return q; };
  const it = el("input"), ic = el("input"), b = el("button", "hl", T("Pridať výdavok")); it.maxLength = 60; it.placeholder = "obed"; ic.type = "text"; ic.inputMode = "decimal"; ic.placeholder = "0,00"; ic.required = true;
  const g = el("div", "dva"); f.append(g); g.append(pole(T("Za čo"), "t", it), pole(T("Suma (€)"), "c", ic)); if (dva) g.append(pole(T("Kto platil"), "kto", vyber([["ja", T("Ja")], ["druha", T("Druhá osoba")]])), pole(T("Pre koho"), "len", vyber([["", T("Pre oboch")], ["1", T("Len pre platiaceho")]]))); f.append(b);
  f.onsubmit = e => { e.preventDefault(); const c2 = J.suma(N.c); if (!c2) { ic.setCustomValidity(T("Zadajte sumu, napríklad 12,50.")); ic.reportValidity(); ic.oninput = () => { N.c = ic.value; ic.setCustomValidity(""); }; return; } r.v.push({ t: N.t.trim() || T("Výdavok"), c: c2, kto: dva ? N.kto : "ja", len: dva && !!N.len }); delete NAVRH[id]; uloz_(); };
  k.append(f); od.style.marginTop = "16px";
  if (r.v.length) { const w = el("div", "kup"), p = el("button", "byt", T("Poslať vyúčtovanie")); p.type = "button"; p.onclick = async () => { const sprava = [`${x.m}, ${den(x.t.o)}`, ...r.v.map(y => `${y.t}: ${eur(y.c)}${dva ? ` (${y.kto === "ja" ? T("platil odosielateľ správy") : T("platil príjemca správy")}${y.len ? T(", nedelí sa") : ""})` : ""}`), T`Spolu: ${eur(V.spolu)}`, ...(dva && V.dlh ? [V.dlh > 0 ? T`Vyrovnanie: pošlite mi ${eur(V.dlh)}` : T`Vyrovnanie: pošlem vám ${eur(-V.dlh)}`] : [])].join("\n"); try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ text: sprava }); else { await navigator.clipboard.writeText(sprava); p.textContent = T("Skopírované ✓"); } } catch (e) { if (e.name !== "AbortError") p.textContent = T("Nepodarilo sa odoslať"); } }; w.append(p); k.append(w); }
  k.append(od, el("p", "meta", UC?.pr?.stav === "ano" ? T("Výdavky vidíte obaja.") : UC ? T("Výdavky sú uložené v účte.") : T("Výdavky sú len v tomto telefóne."))); return k;
}
/* ---------- upozornenia ---------- */
let PRIJATE = null, upOtv = false;
const nastavenie = () => J.nastUpoz({ typ: "letenky-upozornenia", kedy: new Date().toISOString(), osob: +S.osob, den: +S.uDen, viac: +S.uViac, hod: +S.uHod, pokles: +S.uPok, suhrn: S.uSuh === "1", pripom: S.uPrip === "1", trasy: S.uTras === "1", spanie: S.spanie, bat: +S.bat, batks: +S.batks, letiska: S.letiska || J.PREDVOLENE, jazyk: JAZ, casOd: S.casOd, casDo: S.casDo, kupene: ULO.filter(u => u.kup && u.s.o.slice(0, 10) >= new Date().toLocaleDateString("sv")).map(u => J.zabal(u, 2)), navstivene: NAV, okruhy: okuNaStrazenie(), ulozene: ULO.filter(u => !u.kup && u.t.o.slice(0, 10) > new Date().toLocaleDateString("sv")).sort((a, b) => (a.t.o < b.t.o ? -1 : 1)).map(u => J.zabal({ ...u, t: { ...u.t }, s: { ...u.s } }, 2, u.hotel)) });
function prevezmi(n) {
  for (const m of n.navstivene) if (!NAV.includes(m)) NAV.push(m); try { localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {}
  for (const t of n.ulozene) { const x = J.rozbal(t).x, id = idV(x); if (!ULO.some(u => u.id === id)) ULO.push({ ...x, id, t: lenLet(x.t), s: lenLet(x.s), h: [[dnesna(), x.cena]] }); }
  Object.assign(S, { osob: n.osob, uDen: n.den, uViac: n.viac, uHod: n.hod, uPok: n.pokles, uSuh: n.suhrn ? "1" : "0", uPrip: n.pripom ? "1" : "0", uTras: n.trasy ? "1" : "0" }); PRIJATE = null; upOtv = true; uloz(); pocetUlo(); navForm(); formular(); kresli();
}
function prijate() { const n = PRIJATE, k = el("section", "karta"), w = el("div", "kup"); w.append(tlac(T("Prevziať"), () => prevezmi(n), "hl"), tlac(T("Zrušiť"), () => { PRIJATE = null; kresli(); }));
  k.append(el("h2", "", T("Prevziať nastavenie?")), el("p", "meta", T`Uložené výlety: ${n.ulozene.length}, navštívené mestá: ${n.navstivene.length}. Pridajú sa k vašim, limity sa prepíšu.`), w); return k; }
function upozornenia() {
  const k = riadkova("zvon", T("Upozornenia do mobilu")), g = el("div", "dva"), pole = (t, e) => { const l = el("label", "pole"); l.append(el("span", "n", t), e); return l; };
  const p = (n, kl, min, max) => { const i = el("input"); i.type = "number"; i.inputMode = "numeric"; i.min = min; i.max = max; i.value = S[kl]; i.onchange = () => { S[kl] = Math.min(max, Math.max(min, i.value === "" ? ZAKLAD[kl] : +i.value)); S.uKedy = Date.now(); upZmena(); kresli(); }; return pole(n, i); };
  const v = (n, kl, m) => { const q = el("select"); for (const [h, t] of m) { const o = el("option", "", t); o.value = h; q.append(o); } q.value = String(S[kl]); q.onchange = () => { S[kl] = kl === "uHod" ? +q.value : q.value; S.uKedy = Date.now(); upZmena(); kresli(); }; return pole(n, q); };
  k.open = upOtv; k.ontoggle = () => { upOtv = k.open; };
  g.append(p(T("Jeden deň do (€ spolu)"), "uDen", 0, 5000), p(T("Viac dní do (€ spolu)"), "uViac", 0, 9000), v(T("Hotel aspoň"), "uHod", [[3.7, "3,7 / 5"], [4, "4 / 5"], [4.5, "4,5 / 5"]]), p(T("Zmena ceny o (%)"), "uPok", 1, 90));
  const n = nastavenie(), h = el("p", "meta", T`Strážime ${sklon(n.ulozene.length, T("výlet"), T("výlety"), T("výletov"))}${n.kupene.length ? T` a ${sklon(n.kupene.length, T("kúpený"), T("kúpené"), T("kúpených"))}` : ""}`); h.append(info(T("Čo vám pošleme"), T("Raz denne po kontrole: výhodné výlety do vášho limitu, zmenu ceny uložených výletov a v nedeľu tri najlepšie tipy."), T("Ak si k uloženému výletu vyberiete hotel, dáme vedieť, aj keď zlacnie."), T("Pri kúpených letoch Ryanairu a Wizz Airu strážime zmenu času. Pri iných aerolíniách to overiť nevieme. Vždy platí e-mail od aerolínie."), T("Pripomienky prídu ku kúpeným letom: check-in deň vopred, večer pred odletom a pred cestou na letisko. Môžu meškať, preto je v nich vždy presný čas."), T("Limity platia pre celý účet. Priateľ si zapne vlastné upozornenia vo svojom účte.")));
  upKarta(k); k.append(g, v(T("Nedeľný súhrn"), "uSuh", [["1", T("3 najlepšie výlety")], ["0", T("neposielať")]]), v(T("Pripomienky kúpených letov"), "uPrip", [["1", T("check-in, večer vopred, odchod")], ["0", T("neposielať")]]), v(T("Nové trasy z vašich letísk"), "uTras", [["1", T("raz denne po kontrole")], ["0", T("neposielať")]]), h); return k;
}
/* ---------- moje letiská, vzhľad a jazyk ---------- */
/* Prvé vybrané letisko je najbližšie k domovu, od neho sa ráta cesta na ostatné. */
/* Lety na 4. až 6. mesiac sú v zvláštnom súbore (na serveri sa zbierajú inokedy). Načítajú sa súbežne s prvými tromi mesiacmi a appka ukazuje všetko naraz. */
let dalejStav = "";
const pripravD = () => J.preDomov(VSETKO, S.letiska);
function pridajDalej() {
  const d = window.DATA2; if (!d || !VSETKO) return; const je = new Set(VSETKO.lety.map(l => [l.a, l.z, l.k, l.o].join()));
  for (const [k, l] of Object.entries(d.letiska)) VSETKO.letiska[k] ??= l; for (const [a, z, k, o, p, c, n] of d.lety) if (o.slice(0, 10) > dnesD() && !je.has([a, z, k, o].join())) VSETKO.lety.push({ a, z, k, o, p, c, n });
}
function zmenLetiska(l, ucet = true) { S.letiska = J.mojeLetiska(l); S.odkial = []; if (ucet) S.lKedy = Date.now(); if (VSETKO) { D = pripravD(); TIP = null; TIPY = []; vybM = null; formular(); navForm(); } if (ucet) { ucZmena(); S.uKedy = Date.now(); upZmena(); } }
function letiskaPanel(novy) {
  panel(T("Moje letiská"), () => {
    const moje = S.letiska || J.PREDVOLENE, O = [el("p", "", novy ? T("Účet je hotový. Odkiaľ chcete lietať?") : T("Ukážeme len lety z vybraných letísk."))], leti = new Set((VSETKO?.lety || []).filter(l => VSETKO.letiska[l.k]?.kraj !== J.DOMACE[l.z]?.kraj).map(l => l.z));
    for (const [kr, n] of [["SK", T("Slovensko")], ["CZ", T("Česko")], ["AT", T("Rakúsko")], ["HU", T("Maďarsko")]]) { const c = el("div", "cipy"); for (const [k, l] of Object.entries(J.DOMACE).filter(y => y[1].kraj === kr)) { const b = tlac(l.n, () => { const v = moje.includes(k) ? moje.filter(y => y !== k) : [...moje, k]; if (v.length) { zmenLetiska(v); kresli(); } }); b.setAttribute("aria-pressed", moje.includes(k)); if (D && !leti.has(k)) b.append(el("small", "", T(" · zatiaľ bez letov"))); c.append(b); } O.push(el("h3", "", n), c); }
    if (moje.length > 1) { const l = el("label", "pole"), q = el("select"); for (const k of moje) { const o = el("option", "", J.DOMACE[k].n); o.value = k; q.append(o); } q.value = moje[0]; q.onchange = () => { zmenLetiska([q.value, ...moje.filter(k => k !== q.value)]); kresli(); }; l.append(el("span", "n", T("Najbližšie k vám")), q); l.style.marginTop = "18px"; O.push(l); }
    O.push(el("p", "meta", T("Pri vzdialenejšom letisku prirátame cestu naň a ukážeme len výlety s noclehom, ktoré sa dajú stihnúť.")), tlac(T("Hotovo"), () => $("panel").close(), "hl", "ok")); return O;
  });
}
function vzhlad() { const v = S.vzhlad; if (v === "auto") delete document.documentElement.dataset.vzhlad; else document.documentElement.dataset.vzhlad = v; const f = { light: "#f5f6f8", dark: "#0d1218" }; document.querySelectorAll("meta[name=theme-color]").forEach((m, i) => { m.content = f[v] || (i ? f.dark : f.light); }); }
vzhlad();
let nasOtv = false;
function nastaveniaKarta() {
  const k = riadkova("filt", T("Letiská, vzhľad a jazyk")), moje = S.letiska || J.PREDVOLENE; k.open = nasOtv; k.ontoggle = () => { if (k.isConnected) nasOtv = k.open; };
  const volba = (t, m, v, f) => { const g = el("div", "seg"); for (const [h, n] of m) { const b = tlac(n, () => f(h)); b.setAttribute("aria-selected", v === h); g.append(b); } k.append(el("span", "n", t), g); g.style.marginBottom = "16px"; };
  const w = el("div", "kup"); w.append(tlac(T("Zmeniť letiská"), () => letiskaPanel(), "", "let")); k.append(el("span", "n", T("Moje letiská")), el("p", "", moje.map(q => J.mn(J.DOMACE[q].n)).join(", ")), w); w.style.marginBottom = "16px";
  volba(T("Vzhľad"), [["auto", T("Podľa mobilu")], ["light", T("Svetlý")], ["dark", T("Tmavý")]], S.vzhlad, h => { S.vzhlad = h; vzhlad(); kresli(); });
  volba(T("Jazyk"), [["sk", "Slovenčina"], ["en", "English"]], JAZ, h => { if (h === JAZ) return; S.jazyk = h; S.uKedy = Date.now(); try { localStorage.setItem("letenky", JSON.stringify(S)); } catch {} upSync().catch(() => {}).finally(() => location.reload()); }); return k;
}
/* ---------- navštívené mestá ---------- */
let NAV = zPamati("letenky-navstivene", []).filter(m => typeof m === "string");
function navst(m, ano) { NAV = ano ? [...new Set([...NAV, m])] : NAV.filter(x => x !== m); try { localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {} ucZmena(); upZmena(); navForm(); kresli(); }
/* ---------- denník ciest ---------- */
const krajM = m => Object.values(D.letiska).find(l => l.m === m)?.kraj, krajN = k => { try { return new Intl.DisplayNames([JAZ], { type: "region" }).of(k); } catch { return k; } };
let denRok = "";
function dennikPanel() {
  panel(T("Denník ciest"), () => {
    const J0 = J.dennik(ULO, ROZ, NAV, krajM, dnesD()), O = []; if (!J0.roky.some(r => r.rok === denRok)) denRok = "";
    const r = J0.roky.find(y => y.rok === denRok) || J0.spolu, v = J0.vylety.filter(y => !denRok || y.rok === denRok), mesta = denRok ? [...new Set(v.map(y => y.m))] : J0.mesta, kr = denRok ? [...new Set(mesta.map(krajM).filter(Boolean))] : J0.krajiny;
    if (J0.roky.length > 1) { const g = el("div", "seg"); for (const [k, t] of [["", T("Spolu")], ...J0.roky.slice(0, 4).map(y => [y.rok, y.rok])]) { const b = tlac(t, () => { denRok = k; dennikPanel(); }); b.setAttribute("aria-selected", denRok === k); g.append(b); } O.push(g); }
    const f = el("div", "fakty"), q = (i, b, t) => { const e = el("div"); e.append(ik(i), el("b", "", b), t); return e; }; f.append(q("bod", String(mesta.length), mesta.length === 1 ? T("mesto") : mesta.length > 1 && mesta.length < 5 ? T("mestá") : T("miest")), q("let", String(r.vyletov), r.vyletov === 1 ? T("výlet") : r.vyletov > 1 && r.vyletov < 5 ? T("výlety") : T("výletov")), q("kal", String(r.dni), r.dni === 1 ? T("deň") : r.dni > 1 && r.dni < 5 ? T("dni") : T("dní"))); O.push(f);
    const B = mesta.map(m => [m, window.MIESTA?.[m]]).filter(y => y[1]);
    if (!window.MAPA) { O.push(el("p", "nic", T("Načítavam mapu…"))); skript("mapa.js", () => { if ($("panel").open && $("paneln").textContent === T("Denník ciest")) dennikPanel(); }); }
    else if (B.length) { const X = [510, ...B.map(y => y[1][2] * 10)], Y = [MAPA.h * 0.49, ...B.map(y => y[1][3] / 100 * MAPA.h)], x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(380, Math.max(...X) - x0 + 120, (Math.max(...Y) - y0 + 120) * 1.25), h = w / 1.25, cx = (x0 + Math.max(...X)) / 2, cy = (y0 + Math.max(...Y)) / 2, d = el("div", "mv dm"); d.innerHTML = `<svg viewBox="${cx - w / 2} ${cy - h / 2} ${w} ${h}" role="img"><path d="${MAPA.d}"/>${B.map(y => `<circle cx="${y[1][2] * 10}" cy="${y[1][3] / 100 * MAPA.h}" r="${w / 55}"/>`).join("")}</svg>`; d.firstChild.setAttribute("aria-label", T("Navštívené: ") + mesta.map(J.mn).join(", ")); O.push(d); }
    if (r.stalo) O.push(riadok(T("Minuté spolu"), eur(r.stalo))); if (kr.length) O.push(el("p", "meta", kr.map(krajN).sort((a, b) => a.localeCompare(b, "sk")).join(", ")));
    for (const y of v) { const e = riadokVyletu({ ...y.u, cena: y.stal / S.osob }, "", false); e.querySelector(".cz small").textContent = T("spolu"); e.querySelector("button").addEventListener("click", () => $("panel").close()); O.push(e); }
    const bez0 = mesta.filter(m => !v.some(y => y.m === m)); if (bez0.length) O.push(el("p", "meta", T`Aj: ${bez0.map(J.mn).join(", ")}`)); return O;
  });
}
function navForm() {
  const p = $("navpridaj"), o = (v, t) => { const e = el("option", "", t); e.value = v; return e; }, l = [...new Set(Object.entries(D.letiska).filter(([k]) => !D.domov.includes(k)).map(([, y]) => y.m))].filter(m => !NAV.includes(m)).sort((a, b) => a.localeCompare(b, "sk"));
  p.replaceChildren(o("", T("Pridať mesto…")), ...l.map(m => o(m, m))); p.onchange = () => { if (p.value) navst(p.value, true); };
  $("navst").replaceChildren(...NAV.map(m => { const b = el("button", "", m + " ✕"); b.type = "button"; b.setAttribute("aria-label", T`Odstrániť ${m} z navštívených`); b.onclick = () => navst(m, false); return b; }));
  $("navrezim").value = S.navrezim; $("navrezim").onchange = () => { S.navrezim = $("navrezim").value; kresli(); };
}
const navTlac = m => tlac(NAV.includes(m) ? T("Boli sme tu") : T("Už sme tu boli"), () => navst(m, !NAV.includes(m)), "", NAV.includes(m) ? "ok" : undefined);
/* ---------- prekvap nás ---------- */
let TIP = null, TIPY = [], tocim = false;
/* Losovanie: mestá sa pretočia ako na odletovej tabuli, spomalia a lietadlo pristane vo vylosovanom. Kto má v telefóne vypnuté animácie, uvidí výsledok hneď. */
const bezPohybu = () => matchMedia("(prefers-reduced-motion:reduce)").matches, brnk = v => { try { navigator.vibrate?.(v); } catch {} };
function losuj() { if (tocim) return; vylosuj(); if (!TIP?.x || bezPohybu() || !Element.prototype.animate) return kresli(); toc(TIP.x).finally(() => { tocim = false; kresli(); const v = document.querySelector("#prek>.vylet"); if (!v) return; v.classList.add("odhal"); konfety(v); brnk([12, 40, 24]); v.scrollIntoView({ behavior: "smooth", block: "nearest" }); }); }
async function toc(x) {
  tocim = true; const M = [...new Set(vysledky().map(y => y[0].m))].filter(m => window.FOTKY?.[m] && m !== x.m).sort(() => Math.random() - 0.5).slice(0, 11), w = el("section", "karta tocka"), pas = el("div", "tpas"), let0 = el("span", "tlet"), dych = t => new Promise(r => setTimeout(r, t)); M.push(x.m);
  const P = M.map(m => { const d = el("div", "tk"), f = fotka(m); if (f) { f.loading = "eager"; d.append(f); } d.append(el("b", "", m)); return d; }); pas.append(...P); let0.append(ik("let")); w.append(pas, let0); w.setAttribute("aria-hidden", "true"); $("prek").replaceChildren($("prek").firstElementChild, w); $("prek").querySelector(".kocka .hl").disabled = true; w.scrollIntoView({ behavior: "smooth", block: "center" });
  await Promise.race([Promise.all(P.map(p => p.querySelector("img")?.decode().catch(() => {}))), dych(900)]);
  const krok0 = P[0].offsetWidth + 12, ciel = krok0 * (P.length - 1); let posl = 0; const cas0 = performance.now(), T0 = 2300, tik = () => { if (!tocim || !w.isConnected) return; const p = Math.min(1, (performance.now() - cas0) / T0), i = Math.round((1 - (1 - p) ** 4) * (P.length - 1)); if (i !== posl) { posl = i; brnk(6); } if (p < 1) requestAnimationFrame(tik); }; requestAnimationFrame(tik);
  let0.animate([{ transform: "translate(-46vw,60px) rotate(20deg)" }, { transform: "translate(0,-14px) rotate(38deg)", offset: 0.75 }, { transform: "translate(0,0) rotate(45deg)" }], { duration: T0, easing: "ease-in-out", fill: "both" });
  await Promise.race([pas.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-ciel}px)` }], { duration: T0, easing: "cubic-bezier(.12,.75,.15,1)", fill: "both" }).finished, dych(T0 + 400)]); P.at(-1).classList.add("vyhra"); await dych(420);
}
/* Krátky ohňostroj papierikov z karty, zmizne sám. */
function konfety(v) { const w = el("div", "konf"), F = ["#ff7a59", "#ffd166", "#74dfab", "#7aa2ff", "#fff"]; w.setAttribute("aria-hidden", "true"); v.append(w); for (let i = 0; i < 26; i++) { const s = el("i"), u = Math.random() * Math.PI * 2, r = 70 + Math.random() * 130; s.style.background = F[i % F.length]; w.append(s); s.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${Math.cos(u) * r}px,${Math.sin(u) * r - 40}px) rotate(${200 + Math.random() * 400}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(u) * r * 1.1}px,${Math.sin(u) * r + 90}px) rotate(700deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.15,.7,.4,1)", fill: "forwards" }); } setTimeout(() => w.remove(), 1700); }
function vylosuj() {
  const g = vysledky().filter(y => !J.domace(D, y[0])), kand = g.flatMap(y => y.slice(0, 3)).map(x => { const s = x.noci ? spolu(x) : null; return { x, suma: x.noci ? s?.suma : skutocna(x).suma, pct: J.hodnot(x, BEZNE)?.pct }; });
  let t = J.prekvap(kand, +S.rozpocet || 0, Math.random(), [...NAV, ...TIPY]); if (!t && TIPY.length) { TIPY = []; t = J.prekvap(kand, +S.rozpocet || 0, Math.random(), NAV); }
  TIP = t ? { ...t, typ: S.typ } : { nic: true, typ: S.typ, min: Math.min(...kand.filter(k => k.suma != null && !NAV.includes(k.x.m)).map(k => k.suma)) }; if (t) TIPY.push(t.x.m); TIP.osob = S.osob; TIP.roz = S.rozpocet;
}
function prekvapenie() {
  if (tocim) return;
  if (TIP && TIP.osob !== S.osob) { TIP = null; TIPY = []; }
  const k = el("section", "karta kocka"), i = el("input"), c = el("div", "cis", `${S.rozpocet} €`), O = [k], mam = TIP && TIP.typ === S.typ;
  i.type = "range"; i.min = 60; i.max = 800; i.step = 10; i.value = S.rozpocet; i.setAttribute("aria-label", T("Rozpočet v eurách")); i.oninput = () => { S.rozpocet = +i.value; TIPY = []; c.textContent = `${S.rozpocet} €`; };
  k.append(el("h2", "", T("Koľko chcete minúť?")), c, el("p", "", T`spolu ${pre()}, ${S.typ === "den" || S.spanie === "bez" ? T("s dopravou do centra") : T("aj s hotelom")}`), i, tlac(mam && TIP.x ? T("Skúsiť iný") : T("Prekvap nás"), losuj, "hl", "kocka"));
  if (mam && TIP.nic) O.push(el("p", "nic", Number.isFinite(TIP.min) ? T`Do tejto sumy nič nie je. Najlacnejší výlet stojí asi ${Math.round(TIP.min)} €.` : T("S týmito filtrami nič nemáme.")));
  else if (mam) { const x = TIP.x, d = el("div", "dovod"); for (const t of [T`do ${TIP.roz} €`, TIP.pct >= 10 ? T`letenky −${TIP.pct} %` : "", x.volno ? "" : T("netreba voľno"), T`1 z ${TIP.moznosti} ${TIP.moznosti === 1 ? T("mesta") : T("miest")}`].filter(Boolean)) d.append(el("span", "", t)); O.push(d, karta(x)); }
  $("prek").replaceChildren(...O);
}
/* ---------- porovnanie ---------- */
let CMP = [], cmpVymena = false;
function porovnaj() {
  const V = CMP.map(id => ULO.find(u => u.id === id)).filter(Boolean).map(u => { const n = J.najdi(D, u); return { ...u, t: n?.t || u.t, s: n?.s || u.s, cena: n?.cena ?? u.h[u.h.length - 1][1], je: !!n }; }); if (V.length < 2) return null;
  const R = V.map(x => { nacitajMesto(x.m); const M = MESTO[x.m]; if (M) pocasie(x, M.c); const po = POC.get([x.m, x.t.p.slice(0, 10), x.s.o.slice(0, 10)].join()), s = x.noci ? hotelX(x, x.hotel) || spolu(x) : null, c = skutocna(x, s?.hotel || 0).suma; return { x, s, c, uplna: !x.noci || !!s, h: J.hodnot(x, BEZNE), po: po?.text || (po?.dni ? Object.values(po.dni)[0] : MESTO[x.m] === false ? T("neznáme") : T("načítavam…")), pam: M ? M.pamiatky.length : null }; });
  const w = el("div", "cmpw"), t = el("table", "cmp"), hl = el("tr"); hl.append(el("td")); for (const y of R) { const h = el("th", "", y.x.m); h.scope = "col"; hl.append(h); } const th = el("thead"), tb = el("tbody"); th.append(hl); t.append(th, tb);
  const rad = (n, f, hod, menej) => { const r = el("tr"), h = el("th", "", n); h.scope = "row"; r.append(h); const c = hod ? R.map(hod) : [], pl = c.filter(q => q != null), naj = pl.length === R.length && new Set(pl).size > 1 ? (menej ? Math.min(...pl) : Math.max(...pl)) : null; R.forEach((y, i) => { const b = naj != null && c[i] === naj; r.append(el("td", b ? "naj" : "", (b ? "✓ " : "") + f(y))); }); tb.append(r); };
  rad(T("Termín"), y => den(y.x.t.o) + (y.x.noci ? " – " + den(y.x.s.o) : "")); rad(T("Skutočná cena spolu"), y => T`asi ${y.c} €${y.uplna ? "" : T(" bez ubytovania")}`, y => (y.uplna ? y.c : null), true); rad(T("Letenka na osobu"), y => eur(y.x.cena), y => y.x.cena, true);
  rad(T("Oproti bežnej cene"), y => (y.h ? (y.h.pct >= 0 ? T`o ${y.h.pct} % menej` : T`o ${-y.h.pct} % viac`) : T("neznáme")), y => y.h?.pct ?? null); rad(T("Čas na mieste"), y => `${Math.floor(y.x.hodin)} h`, y => Math.floor(y.x.hodin)); rad(T("Cena za hodinu"), y => (y.uplna ? eur(y.c / y.x.hodin) : T("neznáma")), y => (y.uplna ? Math.round(y.c / y.x.hodin * 100) : null), true);
  rad(T("Dni voľna"), y => String(y.x.volno), y => y.x.volno, true); rad(T("Odlet"), y => y.x.t.o.slice(11) + T(" z ") + y.x.t.z); rad(T("Návrat domov"), y => (y.x.s.e ? T("asi ") : "") + y.x.s.p.slice(11) + T(" do ") + y.x.s.k); if (R.some(y => y.x.noci)) rad(T("Nocľah"), y => (!y.x.noci ? T("netreba") : y.s?.bez ? T("bez ubytovania") : y.s ? `${y.s.h.n}, ${hodn(y.s.h.r)}` : T("cena neznáma"))); rad(T("Počasie"), y => (y.po.match(/-?\d+ (až|to) -?\d+ °C/)?.[0] || y.po).replace(/-/g, "−")); rad(T("Pamiatky v appke"), y => (y.pam == null ? "…" : String(y.pam)));
  if (R.some(y => !y.x.je)) tb.append((() => { const r = el("tr"), d = el("td", "", T("Pri niektorom výlete let v ponuke chýba, cena je posledná známa.")); d.colSpan = R.length + 1; r.append(d); return r; })());
  const k = el("section", "karta"), z = el("div", "vrch"); z.append(el("h2", "", T("Porovnanie")), kruh("x", T("Zavrieť porovnanie"), () => { CMP = []; cmpVymena = false; kresli(); })); w.append(t); w.tabIndex = 0; k.append(z, ...(cmpVymena ? [el("p", "meta", T("Vedľa seba sa zmestia najviac tri, najstarší výber sme vymenili."))] : []), w); return k;
}
const cmpTlac = u => { const a = CMP.includes(u.id), b = kruh("vaha", a ? T`${u.m}: zrušiť porovnanie` : T`Porovnať ${u.m}`, () => { cmpVymena = !a && CMP.length > 2; CMP = a ? CMP.filter(i => i !== u.id) : [...CMP, u.id].slice(-3); kresli(); if (CMP.length > 1) scrollTo(0, 0); }, "cb"); b.setAttribute("aria-pressed", a); return b; };
/* ---------- stav kontroly ---------- */
const kedyText = t => { const d = new Date(t), dnes = d.toLocaleDateString("sv") === new Date().toLocaleDateString("sv"); return (dnes ? T("dnes ") : datum(d.toLocaleDateString("sv")) + " ") + d.toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }); };
function zdroje() {
  const f = kedyText;
  const v = D.zdroje.map(z => { const h = z.kedy ? (Date.now() - new Date(z.stav === "ciastocne" && z.najstarsie ? z.najstarsie : z.kedy)) / 36e5 : 1e9;
    return { n: T(z.nazov), f: !z.letov ? "z" : h > 36 || z.stav !== "ok" ? "o" : "g", t: !z.letov ? T("žiadne ceny") : z.stav === "ok" ? T`ceny ${f(z.kedy)}` : z.stav === "ciastocne" ? T`časť cien je staršia${z.najstarsie ? T(", najstaršie ") + f(z.najstarsie) : ""}` : T`dnes sa nepodarilo, ceny ${f(z.kedy)}`, p: T`${z.letov} letov` }; });
  const c = CENY?.kedy; v.push({ n: T("Ubytovanie"), f: !c ? "z" : (Date.now() - new Date(c)) / 36e5 > 36 ? "o" : "g", t: c ? T`ceny ${f(c)}` : T("žiadne ceny"), p: c ? T`${Object.keys(CENY.v).length} termínov` : "" });
  return v;
}
/* ---------- overenie a hodnotenie ceny ---------- */
let BEZNE = new Map(), HIST = {}, TREND = {}, SVI = null;
const OVER = new Map(), klucL = l => [l.a, l.z, l.k, l.o].join();
async function over(x, b) {
  b.disabled = true; b.textContent = T("Overujem…"); await zivo(x, true);
  const v = [x.t, x.s].filter(l => l.a !== "FR").map(l => T`${AERO[l.a] || l.a} sa odtiaľto overiť nedá, pozrite cenu na jeho webe.`); if (v.length) OVER.set(idV(x), v.join(" ")); kresli();
}
function kontrola(x) {
  const O = [], h = J.hodnot(x, BEZNE), a = HIST[x.t.z + x.t.k], b = HIST[x.s.z + x.s.k], m = v => Math.min(...v.map(y => y[1]));
  const r = J.porad(x, BEZNE, TREND, dnesD());
  if (r) { const p = el("div", "rada " + r.co), n = el("b", "", { kup: T("Kúpiť teraz"), cakaj: T("Skôr počkať"), jedno: T("Cena je v poriadku") }[r.co]); n.append(info(T("Kúpiť alebo počkať"), r.dost ? T`Za posledných ${r.dni} dní denne zdraželo asi ${r.hore} % a zlacnelo ${r.dole} % letov s podobným časom do odletu.` : T`Vývoj cien ešte len zbierame${r.dni ? T` (${sklon(r.dni, T("deň"), T("dni"), T("dní"))} zo 7)` : ""}. Rada zatiaľ vychádza len z porovnania s bežnou cenou trasy.`, T("Je to odhad, nie záruka. Aerolínia môže cenu zmeniť kedykoľvek."))); p.append(n, el("span", "", r.preco)); O.push(p); }
  if (h) { const n = Math.min(...[x.t, x.s].map(l => BEZNE.dni?.[l.z + l.k] || 0)), p = el("p", h.pct >= 10 ? "spolu" : "meta", (h.pct >= 10 ? T`Letenky o ${h.pct} % lacnejšie ako bežne` : h.pct <= -10 ? T`Letenky sú drahšie ako bežne (${h.bezna} €)` : T("Letenky za bežnú cenu")) + " "); p.append(info(T("Bežná cena"), n >= 7 ? T`Je to stredná cena letov na tejto trase za posledných ${n} dní, ako ju appka každý deň zapisovala.` : T`Trasu sledujeme ${sklon(n, T("deň"), T("dni"), T("dní"))}. Kým ich nebude aspoň 7, bežnú cenu berieme z dnešnej ponuky na všetky dátumy, takže je to len hrubý odhad.`)); O.push(p); }
  if (a?.length > 2 && b?.length > 2) O.push(el("p", "meta", T`Najnižšia za ${Math.min(a.length, b.length)} dní: ${eur(m(a) + m(b))}`));
  const o = OVER.get(idV(x)); O.push(stavCeny(x)); if (o) O.push(el("p", "vystraha", o));
  const w = el("div", "akcie"); if ([x.t, x.s].some(zivyLet)) { const t = tlac(T("Overiť cenu"), () => over(x, t), "", "znova"); w.append(t); }
  const g = ext(T("Iné aerolínie"), J.odkazGoogle([x.t, x.s], cestujuci(), JAZ)); g.prepend(ik("lup")); w.append(g); O.push(w); return O;
}
/* ---------- počasie a zoznam pred cestou ---------- */
const POC = new Map();
async function pocasie(x, c) {
  const od = x.t.p.slice(0, 10), dd = x.s.o.slice(0, 10), k = [x.m, od, dd].join(); if (POC.has(k)) return; POC.set(k, null);
  const j = async (u, p) => { const r = await fetch(u + "?" + new URLSearchParams({ latitude: c.lat, longitude: c.lon, timezone: "auto", start_date: p[0], end_date: p[1], daily: "temperature_2m_max,temperature_2m_min," + p[2] }), { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); return (await r.json()).daily; };
  try {
    if (dd <= J.plus(new Date().toLocaleDateString("sv"), 14)) { const d = await j("https://api.open-meteo.com/v1/forecast", [od, dd, "precipitation_probability_max"]); POC.set(k, { dni: Object.fromEntries(d.time.map((t, i) => [t, T`${Math.round(d.temperature_2m_min[i])} až ${Math.round(d.temperature_2m_max[i])} °C, dážď ${d.precipitation_probability_max[i] ?? "?"} %`])) }); }
    else {
      const R = +new Date().getFullYear(), rok = (s, n) => J.plus(`${+s.slice(0, 4) - n}-${s.slice(5) === "02-29" ? "02-28" : s.slice(5)}`, 0), V = [];
      for (let n = 1; V.length < 3 && n < 6; n++) { const a = J.plus(rok(od, n), -2), b = J.plus(rok(dd, n), 2); if (b < J.plus(new Date().toLocaleDateString("sv"), -7)) V.push(await j("https://archive-api.open-meteo.com/v1/archive", [a, b, "precipitation_sum"])); }
      const p = f => { const v = V.flatMap(d => d[f]).filter(y => y != null); return v.reduce((a, b) => a + b, 0) / v.length; }, z = V.flatMap(d => d.precipitation_sum).filter(y => y != null);
      POC.set(k, { text: T`Zvyčajne ${Math.round(p("temperature_2m_min"))} až ${Math.round(p("temperature_2m_max"))} °C, pršalo asi ${Math.round(z.filter(y => y >= 1).length / z.length * 100)} % dní (podľa posledných ${V.length} rokov).` });
    }
  } catch { POC.set(k, { text: T("Počasie sa nepodarilo načítať.") }); }
  if (["plan", "ulo"].includes(S.typ)) kresli();
}
const EU = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE NO IS CH LI".split(" "), EURO = "AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES XK ME".split(" ");
function zoznam(x) {
  const K = D.letiska[x.t.k]?.kraj, id = idV(x), odl = J.cas((J.minuty(x.t.o.slice(11)) - 120 + 1440) % 1440), v = [];
  v.push(EU.includes(K) ? T("Občiansky preukaz alebo pas, platný pri oboch letoch") : K === "GB" ? T("Pas a cestovné povolenie ETA do Spojeného kráľovstva") : T("Doklady: overte na mzv.sk, či stačí občiansky preukaz alebo treba pas"));
  v.push(T("Online check-in na oba lety a palubné lístky v mobile"), +S.bat ? T("Batožina priplatená pri oboch letoch") : T("Malý batoh v rozmere, ktorý dovoľuje každá aerolínia")); if (x.t.a !== x.s.a) v.push(T("Dve rezervácie: skontrolujte obe"));
  if (x.noci) v.push(T("Potvrdenie ubytovania a spôsob prevzatia kľúčov")); v.push(EU.includes(K) ? T("Európsky preukaz zdravotného poistenia a cestovné poistenie") : T("Cestovné poistenie"), T("Lístky na pamiatky, ktoré treba kúpiť vopred")); if (!EURO.includes(K)) v.push(T("Platobná karta, neplatí sa tu eurom")); if (["GB", "IE", "MT", "CY"].includes(K)) v.push(T("Adaptér do zásuvky typu G")); v.push(T("Nabíjačka alebo powerbanka"), T`Na letisku ${x.t.z} byť asi o ${odl}`);
  let H = {}; try { H = JSON.parse(localStorage.getItem("letenky-zoznam") || "{}"); } catch {} const h = new Set(H[id] || []), k = el("details", "karta riadkova"), s = el("summary"), pt = el("span"), pis = () => { pt.textContent = T`Pred cestou ${v.filter(t => h.has(t)).length}/${v.length}`; }; pis(); s.append(ik("ok"), pt); k.append(s);
  for (const t of v) { const l = el("label", "prep"), i = el("input"); i.type = "checkbox"; i.checked = h.has(t); i.onchange = () => { i.checked ? h.add(t) : h.delete(t); H[id] = [...h]; try { localStorage.setItem("letenky-zoznam", JSON.stringify(H)); } catch {} pis(); }; l.append(i, el("span", "", t)); k.append(l); } return k;
}
/* ---------- sme na ceste ---------- */
const teraz = () => window.__teraz || Date.now(), pasma = () => Object.fromEntries(Object.entries(D.letiska).map(([q, l]) => [q, l.tz]));
const aktivny = x => { const K = J.kroky(x, [], pasma()), t = teraz(); return ULO.some(u => u.id === idV(x)) && t >= K[0].u - 22 * 36e5 && t <= K.at(-1).u + 3 * 36e5; };
const zaKolko = m => (m < 1 ? T("teraz") : m < 60 ? T`o ${m} min` : m < 1440 ? T`o ${Math.floor(m / 60)} h ${m % 60} min` : T`o ${sklon(Math.round(m / 1440), T("deň"), T("dni"), T("dní"))}`);
function cesta(x, PL, h) {
  const t = teraz(), K = J.kroky(sDruhym(x), PL, pasma()), i = K.findIndex(k => k.u > t), O = [], nav = (a, b, m) => "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ ...(a && { origin: a }), destination: b, travelmode: m }), ciel = h ? `${h.n}, ${x.m}` : T`${x.m} centrum`, let0 = k => `${k.l.z} → ${k.l.k}`;
  const popis = k => ({ letisko: ["let", T`Byť na letisku ${k.z}`, letisko(k.z), nav("", T`Letisko ${letisko(k.z)}`, "transit")], let: ["let", T`Let ${k.l && let0(k)}`, k.l && T`${AERO[k.l.a] || k.l.a}, prílet ${k.l.e ? "~" : ""}${k.l.p.slice(11)}`], centrum: ["bod", h ? T("Do hotela") : T("Do centra"), h ? h.n : x.m, nav("", ciel, "transit")], presun: ["let", T`Presun: ${druhe(x)}`, "", druhe(x) && trasaMiest(x, druhe(x))], miesto: ["pam", k.b?.p && prgNazov(k.b.p), k.b?.p && kratkyVstup(k.b.p), k.b?.p && nav("", k.b.p.vl ? `${k.b.p.n}, ${x.m}` : `${k.b.p.y},${k.b.p.x}`, "walking")], obed: ["jedlo", T("Rýchly obed"), "45 min"], odchod: ["bod", T("Vyrazte na letisko"), k.z && letisko(k.z), k.z && nav("", T`Letisko ${letisko(k.z)}`, "transit")], doma: ["dom", T("Vitajte doma"), ""] })[k.k];
  const k = el("section", "karta teraz"); if (i < 0) k.append(el("small", "", T("Hotovo")), el("h2", "", T("Výlet je za vami")), el("p", "", T("Nezabudnite dopísať výdavky.")));
  else { const [ic, n, p, u] = popis(K[i]); k.append(el("small", "", T`Ďalej ${zaKolko(Math.round((K[i].u - t) / 6e4))} · ${K[i].o.slice(11)}`), el("h2", "", n), el("p", "", p || "")); if (u) { const a = ext(T("Navigovať"), u, "hl"); a.prepend(ik("bod")); k.append(a); } if (["centrum", "odchod"].includes(K[i].k)) { const [n2, t2, u2] = listky(K[i].z); k.append(el("p", "lisn", `${n2}. ${t2}`)); if (u2) { const a = ext(T("Kúpiť lístok"), u2, "hl"); a.prepend(ik("listok")); k.append(a); } } }
  O.push(k, dokKarta(x)); const v = el("section", "karta"), fo = el("form", "rych"), ic = el("input"); ic.inputMode = "decimal"; ic.placeholder = "0,00 €"; ic.setAttribute("aria-label", T("Suma výdavku v eurách")); ic.value = P.sumka || ""; ic.oninput = () => { P.sumka = ic.value; ic.setCustomValidity(""); }; fo.onsubmit = e => e.preventDefault(); const cp = el("div", "cipy");
  for (const [n, q] of [[T("Jedlo"), "jedlo"], [T("Doprava"), "let"], [T("Vstup"), "pam"], [T("Iné"), "plus"]]) { const b = tlac(n, () => { const c = J.suma(ic.value); if (!c) { ic.setCustomValidity(T("Zadajte sumu, napríklad 12,50.")); ic.reportValidity(); return; } const id = idV(x), r = ROZ[id] || { ine: 0, v: [] }; r.v.push({ t: n, c, kto: "ja", len: false }); P.sumka = ""; ulozRoz(id, r, x); }, "", q); cp.append(b); }
  const sp = (ROZ[idV(x)]?.v || []).reduce((a, y) => a + y.c, 0); fo.append(ic, cp); v.append(el("h3", "", T("Zaplatili ste niečo?")), fo); if (sp) v.append(el("p", "meta", T`Zatiaľ minuté ${eur(sp)}`)); O.push(v);
  const l = el("section", "karta os"); l.append(el("h3", "", T("Celý výlet"))); let dn = ""; K.forEach((q, n) => { const [ic2, m, p, u] = popis(q), r = el("div", "krok" + (n < i || i < 0 ? " bolo" : n === i ? " dalej0" : "")), z = el("div"); if (q.o.slice(0, 10) !== dn) { dn = q.o.slice(0, 10); if (x.noci) l.append(el("p", "meta", den(dn))); } z.append(el("b", "", m), el("small", "", p || "")); r.append(el("span", "cas", q.o.slice(11)), ik(n < i || i < 0 ? "ok" : ic2), z); if (u && n > i) { const a = ext(T("Mapa"), u), lu = ["centrum", "odchod"].includes(q.k) && listky(q.z)[2]; if (lu) { const w = el("span", "dvao"); w.append(ext(T("Lístok"), lu), a); r.append(w); } else r.append(a); } l.append(r); }); O.push(l); return O;
}
setInterval(() => { if (D && S.typ === "plan" && P?.sek === "cesta" && !document.hidden && !$("plan").contains(document.activeElement) && !$("panel").open) kresli(); }, 30000);
/* ---------- plán výletu a zdieľanie ---------- */
const APPKA = "https://petkoez.github.io/SmartExplorer/"; let P = null, spat = "viac";
const hash = h => { try { history.replaceState(history.state, "", location.pathname + location.search + h); } catch {} };
function nacitajMesto(m) {
  if (MESTO[m] !== undefined) return; MESTO[m] = null;
  if (!Object.values(D.letiska).some(l => l.m === m)) { MESTO[m] = false; return; }
  const h = () => kresli(); skript(`mesta/${J.slug(m)}.js`, () => { MESTO[m] = window.MESTO?.[m] || false; h(); }, () => { MESTO[m] = false; h(); });
}
let spatY = 0;
function kPlanu(x, hotel, chyba) { pamHladanie(); if (S.typ !== "plan") { spat = S.typ; spatY = scrollY; try { history.pushState({ plan: 1 }, "", location.href.replace(/#.*/, "") + "#v="); } catch {} } P = { x, hotel: hotel || hotelUlo(x), ...prgNacitaj(x), chyba, sek: aktivny(x) ? "cesta" : spat === "byt" ? "hotel" : "lety" }; S.typ = "plan"; kresli(); scrollTo(0, 0); }
const zavriPlan = () => { hash(""); S.typ = spat === "plan" ? "viac" : spat; kresli(); scrollTo(0, spatY); };
const spatZPlanu = () => { if (history.state?.plan) history.back(); else zavriPlan(); };
addEventListener("popstate", () => {
  if ($("panel").open) { $("panel").close(); if (S.typ === "plan") { try { history.pushState({ plan: 1 }, "", location.href.replace(/#.*/, "") + "#v="); } catch {} kresli(); return; } }
  if (S.typ === "byt" && (vylet || navratV)) { const x = vylet || navratV, h = vylet && vybrany !== navrhH ? vybrany : undefined, y = spatY; navratV = null; S.typ = spat === "byt" ? "viac" : spat; kPlanu(x, h); spatY = y; P.sek = "hotel"; kresli(); return; }
  if (S.typ === "plan" && !/^#[vucnpt]=/.test(location.hash)) zavriPlan(); }); // odkaz z upozornenia spracuje zOdkazu
function zOdkazu() {
  if (!D) return; odkazZly = ""; const adr = cistyHash(), dlhy = location.hash.length > 3, cs = adr.match(/^#c=([\w-]+)$/); if (cs) { const ok = prijmiCestu(cs[1]); hash(""); if (S.typ === "plan") S.typ = "viac"; kresli(); if (!ok) zlyOdkaz(T("Odkaz na cestu je poškodený.")); return; }
  const pz = adr.match(/^#p=([\w.-]+)$/); if (pz && D) { const ok = pozvanka(pz[1]); hash(""); S.typ = "ulo"; kresli(); if (!ok) { zlyOdkaz(T("Pozvánka je poškodená.")); } return; }
  const u = adr.match(/^#u=([\w.-]+)$/); if (u && D) { const ok = prijmi(u[1]); hash(""); S.typ = "ulo"; kresli(); if (!ok) { zlyOdkaz(T("Odkaz s výletmi je poškodený.")); } return; }
  const nn = adr.match(/^#n=([\w-]+)$/); if (nn && D) { PRIJATE = J.nastZOdkazu(nn[1]); hash(""); S.typ = "ulo"; kresli(); if (!PRIJATE) { zlyOdkaz(T("Odkaz s nastavením je poškodený.")); } return; }
  const nt = adr.match(/^#t=(?:([A-Z]{3})\.([A-Z]{3})|nove)$/); if (nt) { hash(""); P = null; if ($("panel").open) $("panel").close(); nt[1] ? novaTrasa(nt[1], nt[2]) : ukazNove(); return; }
  const m = adr.match(/^#v=([\w-]+)(\.h)?$/); if (!m) { if (/^#[vucnpt]=/.test(adr) && (prvy || dlhy)) { hash(""); if (S.typ === "plan") S.typ = "viac"; kresli(); if (dlhy) zlyOdkaz(T("Odkaz je poškodený.")); } return; }
  const o = J.rozbal(m[1]); if (!o) { zlyOdkaz(T("Odkaz na výlet je poškodený.")); hash(""); if (S.typ === "plan") { S.typ = "viac"; kresli(); } return; }
  const n = J.najdi(D, o.x); P = { x: n ? { ...o.x, t: n.t, s: n.s, cena: n.cena } : o.x, hotel: o.hotel, ...prgZOdkazu(o, o.x), chyba: !n, sek: m[2] ? "hotel" : "lety", osobO: o.osob, detiO: o.deti }; if (prvy || !history.state?.plan) spat = druhe(o.x) ? "dve" : o.x.noci ? "viac" : "den"; S.typ = "plan"; kresli();
}
async function posli(h, t, b) {
  const u = odkazApp(h);
  try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: t, text: t, url: u }); else { await navigator.clipboard.writeText(u); if (b.classList.contains("kruh")) b.replaceChildren(ik("ok")); else b.textContent = T("Skopírované ✓"); } }
  catch (e) { if (e.name !== "AbortError") { const i = el("input"); i.readOnly = true; i.value = u; i.className = "odkaz"; b.after(i); i.select(); } }
}
/* Ryanair a Wizz Air čítame priamo, Wizz Air z Budapešti a ostatné aerolínie sú z cien, ktoré našli iní cestujúci. */
const odInych = l => !!window.OBCHOD || !(l.a === "FR" || (l.a === "W6" && l.z !== "BUD" && l.k !== "BUD"));
/* Čo sa zmestí do ceny letenky: rozmer malej tašky, pri dvoch aerolíniách ten prísnejší. */
function taskaRiadok(a) {
  const t = J.taska(a), p = el("p", "taska"), n = t.nezname.map(k => AERO[k] || k).join(", "); p.append(ik("praca"));
  p.append(el("span", "", t.cm ? T`Taška v cene: ${t.cm.join(" × ")} cm${t.kg ? T`, do ${t.kg} kg` : ""}` : T("Rozmer tašky v cene si overte u aerolínie.")));
  p.append(info(T("Taška v cene letenky"), T("Najlacnejšia letenka obsahuje len malú tašku pod sedadlo. Za väčšiu si pri nástupe pýtajú doplatok, často viac ako stála letenka."), ...(t.rozne ? [T("Letíte s dvoma aerolíniami, preto platí prísnejší rozmer.")] : []), ...(n && t.cm ? [T`Rozmer nepoznáme pre: ${n}. Overte si ho.`] : []), T("Rozmery sú z decembra 2026 a aerolínie ich menia, pred odletom si ich overte."))); return p;
}
function listok(l) {
  const k = el("div", "listok"), h = el("div", "h"), m = J.minuty(l.p.slice(11)), t = (s, a) => { const e = el("time", "", (a ? "~" : "") + s); return e; }, c = el("div", "let0"); c.append(ik("let"));
  h.append(el("span", "", `${den(l.o)} · ${AERO[l.a] || l.a}`), el("span", "", eur(l.c) + (l.pred > l.c ? " ↓" : l.pred && l.pred < l.c ? " ↑" : "")), el("small", "meta", predajcaText(l)));
  k.append(h, t(l.o.slice(11)), c, t(l.p.slice(11), l.e), el("span", "k", l.z), el("span"), el("span", "k", l.k)); return k;
}
const trva = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
/* Sviatky, nedele a zatvorené pamiatky počas pobytu. */
function zatvoreneKarta(m, x, M) {
  const kraj = Object.values(D.letiska).find(l => l.m === m)?.kraj, z = J.zatvorene(x, kraj, SVI, M?.pamiatky), k = el("section", "karta"), L = [], r = (a, b) => { const p = el("p", "zatv"); p.append(el("b", "", a), " " + b); L.push(p); };
  for (const s of z.sviatky) r(`${den(s.d)} ${T(s.n)}`, s.cast ? T("Sviatok len v časti krajiny, overte si to.") : T("Obchody a múzeá môžu byť zatvorené."));
  if (z.nedele.length) r(z.nedele.map(den).join(", "), T("Obchody sú v nedeľu väčšinou zatvorené."));
  if (z.nikdy.length) r(T("Zatvorené celý čas:"), z.nikdy.join(", "));
  for (const p of z.inokedy.slice(0, 4)) r(p.n, T("zatvorené ") + p.z.map(den).join(", "));
  if (!L.length && !SVI) return null; const h = el("h2", "", T("Čo bude zatvorené")); h.append(info(T("Odkiaľ to vieme"), T("Štátne sviatky sú zo služby Nager.Date, otváracie hodiny z OpenStreetMap. Nemusia byť úplné, dôležité miesta si overte na ich webe."))); k.append(h);
  if (L.length) k.append(...L); else k.append(el("p", "meta", z.znama ? T("O ničom dôležitom nevieme.") : T("Pri známych pamiatkach nič."))); if (!z.znama && SVI) k.append(el("p", "meta", T("Sviatky tejto krajiny nepoznáme."))); return k;
}
function pozory(x) {
  const v = [], noc = t => t.slice(11) > "23:00" || t.slice(11) < "05:00"; if (P.chyba) v.push(x.t.o.slice(0, 10) < dnesD() ? T("Tento termín už prešiel. Pozrite si iné termíny nižšie.") : T("Let už v ponuke nevidíme, cena je posledná známa.")); if (x.ine) v.push(T`Vraciate sa na iné letisko (${x.s.k}).`); if (druhe(x)) { const q = J.spoj(x.m, druhe(x)); v.push(T`Priletíte do mesta ${x.m}, domov letíte z mesta ${druhe(x)}.${q ? T` Medzi nimi ${q.cim} asi ${trva(q.min)}.` : ""}`); } else if (x.ineTam) v.push(T`Späť letíte z iného letiska: ${letisko(x.s.z)}.`);
  if (noc(x.t.p) || x.s.o.slice(11) < "07:00") v.push(T("Letíte v noci alebo skoro ráno, overte si dopravu v cieli.")); if (x.t.a !== x.s.a) v.push(T("Dve aerolínie, dve samostatné letenky.")); if (x.t.e || x.s.e) v.push(T("Čas s ~ je odhad.")); if (D.daleko[x.t.z]) { const c = D.daleko[x.t.z].min; v.push(T`Cestu na letisko ${letisko(x.t.z)} rátajte asi ${trva(c)}, vyrazte okolo ${J.cas((J.minuty(x.t.o.slice(11)) - c - 150 + 2880) % 1440)}.`); } return v;
}
/* Iné termíny toho istého mesta a iné časy v tie isté dni. */
function ine(x) {
  if (!P.ine) { const m2 = druhe(x), g = vysledky(m2 ? "dve" : x.noci ? "viac" : "den", x.m).filter(y => !m2 || y[0].m2 === m2), s = y => (y.noci ? spolu(y)?.suma ?? Infinity : y.cena); P.ine = g.slice().sort((a, b) => s(a[0]) - s(b[0]) || a[0].cena - b[0].cena).slice(0, 14).sort((a, b) => (a[0].t.o < b[0].t.o ? -1 : 1)); P.casy = g.find(y => J.kluc(y[0]) === J.kluc(sDruhym(x)))?.slice(0, 12) || []; }
  const pas = (n, l, f) => { const k = el("section", "karta"), w = el("div", "terminy"); for (const y of l) { const b = tlac("", () => { const bol = P.x; P.x = y; P.chyba = false; prgTermin(sDruhym(bol), sDruhym(y)); if (J.kluc(y) !== J.kluc(sDruhym(x))) { P.hotel = null; P.casy = null; P.ine = null; } kresli(); }); b.append(el("b", "", `${Math.round((y.cena + y.bat) * S.osob)} €`), f(y)); b.setAttribute("aria-pressed", idC(y) === idC(x)); w.append(b); } k.append(el("h3", "", n), w); return k; }, idC = y => y.t.o + y.t.a + y.s.o + y.s.a;
  return [...(P.casy.length > 1 ? [pas(T("Iné časy"), P.casy, y => `${y.t.o.slice(11)} · ${y.s.o.slice(11)}`)] : []), ...(P.ine.length > 1 ? [pas(T("Iné termíny"), P.ine.map(y => y[0]), termin)] : [])];
}
function planuj() {
  if (!P) { if (prvy && /^#v=/.test(location.hash)) return; S.typ = "viac"; hash(""); return kresli(); } // výlet z adresy otvorí zOdkazu
  const ku = kupa(P.x), x = ku ? { ...P.x, cena: ku.c / S.osob } : P.x, O = []; nacitajMesto(x.m); const M = MESTO[x.m], s = x.noci ? spolu(x) : null, m2 = druhe(x), sp = m2 && J.spoj(x.m, m2); if (m2) nacitajMesto(m2); const M2 = m2 ? MESTO[m2] : null;
  hash(prgOdkaz()); pamVylet(P.x, P.hotel);
  const C2 = m2 ? castiV(x) : null, h = M && M.hotely.find(y => y.k === (C2 ? C2[0].h?.k : P.hotel || s?.h?.k)) || null, cr = h && CENY?.v[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")]?.find(c => c[0] === h.k);
  const sh = h && cr ? { h: { n: h.n, r: h.r, k: h.k }, hotel: J.pobyt(izbaCena(cr), J.hotelNoci(x), 1, CENY.dane) } : P.hotel ? null : s, c = skutocna(x, sh?.hotel || 0), dop = c.d.ciel + c.d.domov + c.d.medzi, bat0 = ku ? 0 : batO(x) * S.osob, kup0 = Math.round(x.cena * S.osob);
  { const u = ULO.find(u => u.id === idV(x)); if (u && P.hotel && u.hotel !== P.hotel) { u.hotel = P.hotel; uloz(); } }
  if (M) pocasie(x, M.c); const po = POC.get([x.m, x.t.p.slice(0, 10), x.s.o.slice(0, 10)].join()), pt = po?.text || (po?.dni ? Object.values(po.dni)[0] : ""), tep = pt.match(/(-?\d+) až (-?\d+) °C/);
  // fotka a nadpis
  const H = el("section", "hero"), hh = el("div", "hh"), hn = el("div", "hn"), f = fotka(x.m), zd = kruh("zdiel", T("Zdieľať výlet"), zdielVylet); if (f) { f.loading = "eager"; H.append(f); }
  hh.append(kruh("spat", T("Späť"), spatZPlanu), zd, ...(ku ? [] : [hviezda(x)])); hn.append(el("h2", "", nazovV(x)), el("p", "", termin(x) + odkial0(x))); H.append(hh, hn); const fo = window.FOTKY?.[x.m]; if (f) H.append(ext(T`Foto: ${fo[0]}, ${fo[1]}`, "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(fo[2].replace(/ /g, "_")), "kred"));
  const B = el("div", "obs"), fk = el("div", "fakty"), fakt = (i, b, t) => { const e = el("div"); e.append(ik(i), el("b", "", b), t); return e; };
  fk.append(fakt("cas", `${Math.floor(x.hodin)} h`, T("na mieste")), fakt("praca", String(x.volno), x.volno === 1 ? T("deň voľna") : x.volno > 1 && x.volno < 5 ? T("dni voľna") : T("dní voľna")), fakt("slnko", tep ? T`${tep[1]} až ${tep[2]}°`.replace(/-/g, "−") : "–", po?.dni ? T("predpoveď") : T("zvyčajne")), ...(moreV(x) != null ? [fakt("more", `${moreV(x)}°`, moreText(x))] : [])); B.append(fk); if (!ku) { const q = mrtvaKarta(x, () => sekcia("lety")); if (q) B.append(q); }
  // cena
  const C = el("section", "karta"), su = el("div", "sum"), pa = el("div", "pasik"), lg = el("div", "leg"), hor = el("span", "meta", T`spolu ${pre()}${x.noci && (!sh || sh.bez) ? T(", bez ubytovania") : ""}`); hor.append(info(T("Čo je v cene"), T("Letenky, doprava z letiska do centra a späť") + (x.noci ? T(" a ubytovanie") : "") + (m2 ? T(", aj cesta medzi mestami") : "") + (c.d.domov ? T(". Aj cesta na vzdialenejšie letisko a späť.") : T(". Cesta na blízke letisko v cene nie je.")), T("Ceny ubytovania sú odhad a môžu sa líšiť asi o 20 %. Konečnú cenu uvidíte pri kúpe."))); const fc = el("span", "fc", T`asi ${c.suma} € `); fc.append(el("small", "zat", T`(letenky ${kup0} €)`)); su.append(fc, hor);
  for (const [t, v, b, fn] of [[T("Letenky"), x.cena * S.osob, "--c1", () => sekcia("lety")], ...(x.noci ? [[T("Hotel"), sh?.hotel, "--c2", () => sekcia("hotel")]] : []), ...(bat0 ? [[babatka() ? T("Navyše") : T("Batožina"), bat0, "--c4", () => panel(T("Batožina"), () => batPanel(P.x))]] : []), [T("Doprava"), dop, "--c3", () => panel(T("Doprava"), () => { const d = skutocna(P.x).d; return riadkyDopravy(P.x, d); })]]) { const l = tlac("", fn), n = el("small", "", t); l.style.setProperty("--f", `var(${b})`); l.append(n, el([T("Doprava"), T("Batožina"), T("Navyše")].includes(t) ? "u" : "b", "fcm", v ? `${Math.round(v)} €` : "?")); if ([T("Doprava"), T("Batožina"), T("Navyše")].includes(t)) l.lastChild.style.font = "700 17px var(--fn)"; lg.append(l); if (v) { const i = el("i"); i.style.flex = v; i.style.background = `var(${b})`; pa.append(i); } }
  C.append(su, pa, lg, ...(ku ? [] : zmenyCeny(x))); { const o = osobyOdkazu(P.osobO, P.detiO); if (o) C.append(o); } B.append(C); const detiMiesto = el("div"); B.append(detiMiesto);
  // sekcie
  const ziv = aktivny(x), sek = [...(ziv ? [["cesta", T("Naživo")]] : []), ["lety", T("Lety")], ...(x.noci ? [["hotel", T("Hotel")]] : []), ["plan", T("Program")], ["roz", T("Výdavky")]], sg = el("div", "seg"), sekcia = k => { P.sek = k; kresli(); const y = document.querySelector("#plan .obs>.seg").getBoundingClientRect().top; if (y > innerHeight * 0.3) scrollBy({ top: y - 70, behavior: "smooth" }); }; if (!sek.some(y => y[0] === P.sek)) P.sek = "lety";
  for (const [k, t] of sek) { const b = tlac(t, () => sekcia(k)); b.setAttribute("aria-selected", P.sek === k); sg.append(b); } sg.setAttribute("role", "tablist"); for (const b of sg.children) b.setAttribute("role", "tab"); B.append(sg);
  const st0 = m2 ? J.stred(x) : "", h2 = C2?.[1].h && M2 ? M2.hotely.find(y => y.k === C2[1].h.k) : null;
  const PL = !M || (m2 && !M2) ? null : !m2 ? prgDni([{ x, zac: x.noci && h ? h : M.c, M }]) : prgDni([{ x: { t: x.t, s: { o: st0 + "T15:00" } }, zac: h || M.c, M, m: x.m }, { x: { t: { p: st0 + "T14:30" }, s: x.s }, zac: h2 || M2.c, M: M2, m: m2 }]);
  { const q = detiKarta(x, PL); if (q) detiMiesto.replaceWith(q); else detiMiesto.remove(); }
  if (P.sek === "cesta") B.append(...cesta(x, PL, h));
  else if (P.sek === "lety") {
    const k = el("section", "karta"), v = pozory(x); k.append(listok(x.t), listok(x.s), taskaRiadok([x.t.a, x.s.a])); if (v.length) k.append(el("p", "vystraha", v.join(" "))); if (!ku && nepriamo(x)) { const q = el("p", "meta predajca", T("Kúpa cez Aviasales: ak je tam aj aerolínia, vyberte ju.")); q.append(sprostredkovatel()); k.append(q); } if (!ku && !mrtve(x).length) k.append(...kontrola(x)); B.append(k); if (ku) B.append(dokKarta(x)); if (m2) B.append(presunKarta(x, m2, sp, st0)); { const q = [zatvoreneKarta(x.m, m2 ? { t: x.t, s: { o: st0 + "T15:00" } } : x, M), m2 && zatvoreneKarta(m2, { t: { p: st0 + "T14:30" }, s: x.s }, M2)].filter(Boolean); if (m2) q.forEach((e, i) => { e.querySelector("h2").firstChild.textContent = T`Čo bude zatvorené: ${i ? m2 : x.m}`; }); B.append(...q); } B.append(listkyKarta(x), ...(ku ? [] : [...ine(x), dokKarta(x)]));
    const w = el("div", "akcie"), kl = el("a"); try { if (P.ics) URL.revokeObjectURL(P.ics); P.ics = URL.createObjectURL(new Blob([J.ics(sDruhym(x), { tz: Object.fromEntries(Object.entries(D.letiska).map(([q, l]) => [q, l.tz])), hotel: P.hotel && h ? h.n : "", aero: AERO })], { type: "text/calendar;charset=utf-8" })); kl.href = P.ics; kl.download = `vylet-${J.slug(x.m)}-${x.t.o.slice(0, 10)}.ics`; kl.append(ik("kal"), T("Do kalendára")); w.append(kl); } catch {} if (ku) { const z = tlac(P.zrus === idV(x) ? T("Naozaj zrušiť?") : T("Zrušiť kúpu"), () => { if (P.zrus === idV(x)) { P.zrus = null; return zrusKupu(x); } P.zrus = idV(x); z.textContent = T("Naozaj zrušiť?"); }); w.append(z); } else { const q = tlac(T("Mám letenky"), () => kupPanel(x), "", "ok"); w.append(q, navTlac(x.m)); } B.append(w);
  } else if (P.sek === "hotel" && m2) {
    for (const c of castiV(x)) { const k = el("section", "karta"), v = el("div", "vrch"); v.append(el("h2", "", c.m)); if (c.hotel) { const q = el("div", "cena", T`asi ${c.hotel} €`); q.append(el("small", "", sklon(c.noci, T("noc"), T("noci"), T("nocí")))); v.append(q); }
      k.append(v, el("p", "meta", `${datum(c.a)} – ${datum(c.b)}`), el("p", "", c.h ? `${c.h.n}, ${hodn(c.h.r)}` : T("Cenu pre tento termín ukáže Booking."))); const w = el("div", "kup"); w.append(tlac(T("Pozrieť hotely"), () => kHotelom(x, c), "hl", "hotel")); k.append(w); B.append(k); }
  } else if (P.sek === "hotel") {
    const k = el("article", "karta hotel"), t = el("div", "ht"), v = el("div", "vrch"), w = el("div", "kup"); if (h?.f) k.append(foto(h.f + "?w=700&h=400&s=1"));
    if (h) { v.append(el("h2", "", h.n)); if (sh) { const q = el("div", "cena", T`asi ${sh.hotel} €`); q.append(el("small", "", sklon(J.hotelNoci(x), T("noc"), T("noci"), T("nocí")))); v.append(q); } const hd = el("p", "hod"); hd.append(el("b", "", hodn(h.r)), T`${kmt(J.km(M.c, h))} od centra`); t.append(v, hd); w.append(tlac(T("Vybrať iný hotel"), () => kLetu(x), "hl"), ext("Booking", hotelVylet(h, x), "slabe")); const pc = cr && portalyTlac(h, cr, J.hotelNoci(x), CENY.dane, x); if (pc) t.append(pc); }
    else { t.append(el("h2", "", T("Kde budete spať?")), el("p", "meta", M === null ? T("Načítavam…") : s?.bez ? T("Rátame bez ubytovania. Zmeníte to hore v zozname výletov.") : T("Pre tento termín zatiaľ nemáme ceny hotelov."))); w.append(tlac(T("Pozrieť hotely"), () => kLetu(x), "hl")); } t.append(w); k.append(t); B.append(k);
  } else if (P.sek === "roz") B.append(rozpocet(x, sh, PL));
  else {
    for (const m of [x.m, m2]) { const q = m && pasceKarta(m, !!m2); if (q) B.append(q); } B.append(zoznam(x)); if (M) B.append(jedloKarta(x.m, M, x.noci && h ? h : M.c, !!m2)); if (m2 && M2) B.append(jedloKarta(m2, M2, h2 || M2.c, true)); if (!M || (m2 && M2 === null)) B.append(el("p", "nic", M === false ? T("Pre toto mesto nemáme údaje.") : T("Načítavam…"))); else if (!M.pamiatky.length && !(M2 && M2.pamiatky.length)) B.append(el("p", "nic", T("Pamiatky pre toto mesto ešte dopĺňame. Program si môžete zložiť z vlastných miest.")));
    if (PL) {
      const jeme = new Set(); B.append(...prgLista());
      for (const d of PL || []) { const MD = d.m === m2 && M2 ? M2 : M, start = MD === M2 && m2 ? h2 || M2.c : x.noci && h ? h : M.c; let tu = start;
        const k = el("section", "karta"), t = el("div", "vrch"); t.append(el("h2", "", den(d.d) + (m2 ? ` · ${d.m}` : ""))); if (d === PL[0]) t.append(info(T("Ako plánujeme"), T("Blízke miesta dávame do jedného dňa a hľadáme najkratšiu cestu. Časy sú odhad."), T("Z letiska do mesta rátame aspoň 90 minút a na letisko vyrážame aspoň 3 hodiny pred odletom. Pri vzdialenom letisku je to viac."), T("So sviatkami nerátame, tie nájdete v časti Čo bude zatvorené."), T("Vstupné a otváracie hodiny si pred cestou overte."))); k.append(t);
        const u = [m2 && d.d === st0 && d.m === m2 && sp ? T`presun ${sp.cim} asi ${trva(sp.min)}` : "", d.d === x.t.p.slice(0, 10) ? T`prílet ${x.t.p.slice(11)}` : "", d.d === prgOdchod(x).d && !(m2 && d.m === x.m) ? T`na letisko vyrazte o ${prgOdchod(x).c}` : "", po?.dni?.[d.d] || ""].filter(Boolean); if (u.length) k.append(el("p", "meta", u.join(" · ")));
        if (!d.body.length) k.append(el("p", "meta", prgPrazdny(d)));
        for (const b of d.body) { const r = el("div", "bod"), z = el("div"), i = el("div"); r.append(el("span", "cas", J.cas(b.od)), z);
          if (b.obed) { const q = najblizsie(MD, tu, jeme)[0]; if (q) { jeme.add(q.n); const o = el("p", "odk"); o.append(ext(T("Mapa"), mapaJedla(q, MD === M2 ? m2 : x.m))); i.append(el("b", "", T`Obed: ${q.n}`), el("small", "", popisJedla(q)), o); } else i.append(el("b", "", T("Rýchly obed")), el("small", "", "45 min")); }
          else { const p = b.p; if (p.y != null) tu = p; if (p.f) z.append(foto(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.f)}?width=240`)); const zn = detiZnak(p); i.append(el("b", "", prgNazov(p)), ...(zn ? [zn] : []), el("small", "", [prgCesta(b), kratkyVstup(p)].filter(Boolean).join(" · ")), ...prgPoz(b)); const o = el("p", "odk"); o.append(ext(T("Mapa"), prgMapa(p, d.m || x.m))); if (p.w || p.i) o.append(ext(p.w ? T("Web") : T("Viac"), p.w || p.i)); o.append(tlac(T("Vynechať"), () => prgVynechaj(p), "vyn")); i.append(o); }
          z.append(i); if (b.p) prgUchop(r, d, b); k.append(r); }
        const Q = d.body.filter(b => b.p?.y != null); if (Q.length > 1) k.append(ext(T("Celá trasa v mape"), "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ origin: `${start.y ?? start.lat},${start.x ?? start.lon}`, destination: `${Q.at(-1).p.y},${Q.at(-1).p.x}`, waypoints: Q.slice(0, -1).map(b => `${b.p.y},${b.p.x}`).join("|"), travelmode: "walking" }), "trasa")); prgDen(k, d); B.append(k); }
      if (P.vyn.length && !P.dni) B.append(tlac(T`Vrátiť vynechané (${P.vyn.length})`, () => { (P.spatky ??= []).push({ vyn: P.vyn, dni: null }); P.vyn = []; prgPoZmene(); }, "dalej"));
    }
  }
  const kb = el("div", "kupbar"), ki = el("div"), kc = el("div"); kc.append(el("b", "fc", `${Math.round(x.cena * S.osob + bat0)} €`), el("small", "", T`letenky ${pre()}`)); if (!ku) kc.append(el("small", nepriamo(x) ? "cez" : "", mrtve(x).length ? T("posledná známa cena") : uKupy(x))); if (ku) { const e = el("span", "zakup"); e.append(ik("ok"), x.s.o.slice(0, 10) < dnesD() ? T("Boli ste tu") : T`Kúpené · ${x.t.o.slice(0, 10) < dnesD() ? T("ste na ceste") : zaDni(x.t.o)}`); ki.append(kc, e); } else ki.append(kc, x.t.o.slice(0, 10) < new Date().toLocaleDateString("sv") ? el("span", "meta", T("Výlet už prebehol")) : mrtve(x).length ? tlac(T("Iné termíny"), () => sekcia("lety"), "hl", "kal") : kupit(x)); kb.append(ki);  if (!ku && x.t.o.slice(0, 10) >= dnesD()) { if (!mrtve(x).length) kb.append(naWebe(x)); overPlan(x); }
  kb.hidden = ziv || x.s.o.slice(0, 10) < dnesD(); $("plan").classList.toggle("ziv", ziv); $("plan").replaceChildren(H, B, kb);
}
const kratkyVstup = p => { if (p.vl) return ""; const c = J.cenaVstupu(p.v); return c === 0 ? T("zdarma") : c ? T`asi ${Math.round(c)} €` : p.v === "platené" ? T("platený vstup") : T("vstup overte"); };
/* ---------- skutočná cena ---------- */
function skutocna(x, hotel) { const d = J.doprava(sDruhym(x), S.osob, { vlastne: S.vlastne, daleko: D.daleko }); return { d, suma: Math.round(letenky(x) * S.osob + d.ciel + d.domov + d.medzi + (hotel || 0)) }; }
const riadok = (a, b, c) => { const d = el("div", "riad" + (c ? " " + c : "")); d.append(typeof a === "string" ? el("span", "", a) : a, el("b", "", b)); return d; };
function riadkyDopravy(x, d) {
  const m2 = druhe(x), sp = m2 && J.spoj(x.m, m2), o = [riadok(T`Z letiska do centra a späť, asi ${J.doCentra(x.t.k)} min`, T`asi ${eur(d.ciel)}`), ...(d.medzi ? [riadok(`${x.m} – ${m2}, ${sp.cim}`, T`asi ${eur(d.medzi)}`)] : []), ...(d.domov ? [riadok(T`Na letisko ${letisko(x.t.z)} a späť`, T`asi ${eur(d.domov)}`)] : [])];
  if (d.medzi || d.domov) o.push(el("p", "meta", T("Ceny vlakov a autobusov sú hrubý odhad.")));
  const p = el("details", "uprav"), odh = [...new Set([x.t.k, x.s.z, ...[x.t.z, x.s.k].filter(k => D.daleko[k])])]; p.append(el("summary", "", odh.every(k => J.OVERENE.includes(k) || S.vlastne[k] != null) ? T("Upraviť dopravu") : T("Doprava je hrubý odhad, upraviť")));
  for (const k of odh) { const l = el("label", "pole"), i = el("input"); l.append(el("span", "n", T`${letisko(k)}: € na osobu, jedna cesta`)); i.type = "number"; i.inputMode = "decimal"; i.min = 0; i.step = "0.5"; i.value = S.vlastne[k] ?? D.daleko[k]?.cena ?? J.DOCENTRA[k] ?? 8;
    i.onchange = () => { if (i.value === "") delete S.vlastne[k]; else S.vlastne[k] = Math.max(0, +i.value || 0); kresli(); }; l.append(i); p.append(l); } o.push(p); return o;
}
/* Lístok z letiska do centra: odkaz na dopravcu alebo rada, kde ho kúpiť. */
const listky = k => (JAZ === "en" && window.LISTKY_EN?.[k]) || window.LISTKY?.[k] || [T("Doprava do centra"), T("Lístok kúpte priamo na letisku: v automate, pri informáciách alebo u vodiča."), ""];
function listkyKarta(x) {
  const k = el("section", "karta lis"), l = [...new Set([x.t.k, x.s.z])]; k.append(el("h3", "", l.length > 1 ? T("Doprava z letiska a na letisko") : T("Z letiska a späť")));
  for (const q of l) { const [n, t, u] = listky(q), r = el("div", "lisr"), z = el("div"); z.append(el("b", "", n), el("small", "", (l.length > 1 ? letisko(q) + ". " : "") + t)); r.append(ik("listok"), z); k.append(r); if (u) { const w = el("div", "kup"), a = ext(T("Kúpiť lístok"), u, "hl2"); a.prepend(ik("listok")); w.append(a); k.append(w); } else k.append(el("p", "spolu", T("Kúpte priamo na mieste"))); }
  return k;
}
let PASO = false;
/* Batožina: odhad podľa aerolínie, ktorý sa dá prepísať skutočnou cenou. */
function batPanel(x) {
  const N = batN(), O = [], druh = ["", T("Kufrík do kabíny, 10 kg"), T("Podaný kufor, 20 kg")][N.druh]; if (!N.druh) return [el("p", "", T("Rátame len s malou taškou, ktorá je v cene."))];
  O.push(el("p", "", T`${druh}, spolu ${sklon(N.kusov, T("kus"), T("kusy"), T("kusov"))}`)); for (const l of [x.t, x.s]) O.push(riadok(`${l.z} → ${l.k}, ${AERO[l.a] || l.a}`, T`asi ${eur(J.batLet(l.a, N.druh, S.batv) * N.kusov)}`));
  for (const a of new Set([x.t.a, x.s.a])) { const l = el("label", "pole"), i = el("input"); i.type = "number"; i.inputMode = "decimal"; i.min = 0; i.value = J.batLet(a, N.druh, S.batv); i.onchange = () => { const k = a + N.druh; if (i.value === "") delete S.batv[k]; else S.batv[k] = Math.max(0, +i.value || 0); kresli(); }; l.append(el("span", "n", T`${AERO[a] || a}: € za kus a let`), i); O.push(l); }
  O.push(el("p", "meta", T("Je to odhad. Aerolínia mení cenu podľa trasy a dátumu, presnú uvidíte pri kúpe a môžete ju sem prepísať. Najviac stojí batožina kúpená až na letisku."))); return O;
}
/* Presun medzi dvoma mestami. */
function presunKarta(x, m2, sp, d) {
  const k = el("section", "karta lis"), r = el("div", "lisr"), z = el("div"), w = el("div", "kup"), a = ext(T("Nájsť spojenie"), trasaMiest(x, m2), "hl2"); a.prepend(ik("lup")); z.append(el("b", "", `${x.m} → ${m2}`), el("small", "", T`${den(d)}${sp ? T`, ${sp.cim} asi ${trva(sp.min)}, okolo ${sp.cena} € na osobu` : ""}. Lístok kúpte vopred, býva lacnejší.`)); r.append(ik("listok"), z); w.append(a); k.append(el("h3", "", T("Presun medzi mestami")), r, w); return k;
}
const trasaMiest = (x, m2) => "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ origin: x.m, destination: m2, travelmode: "transit" });
/* Hotely pre jednu časť výletu do dvoch miest. */
let navratV = null;
function kHotelom(x, c) { hash(""); navratV = x; navratI = c.m === x.m ? 0 : 1; vylet = null; vybrany = c.h?.k || null; ukazH = 8; ukazP = 8; $("bform").open = false; S.typ = "byt"; S.bmesto = c.m; S.bod = c.a; S.bdo = c.b; S.bosob = S.osob; S.bizby = izieb(); formular(); kresli(); scrollTo(0, 0); }
/* Kde sa najesť: podniky z Wikivoyage, ktoré pozná aj OpenStreetMap. */
const KUCH = { italian: T("talianska"), pizza: T("pizza"), spanish: T("španielska"), tapas: T("tapas"), portuguese: T("portugalská"), greek: T("grécka"), french: T("francúzska"), regional: T("miestna"), local: T("miestna"), turkish: T("turecká"), kebab: T("kebab"), burger: T("burgre"), sandwich: T("sendviče"), coffee_shop: T("kaviareň"), seafood: T("ryby"), fish: T("ryby"), fish_and_chips: T("ryby a hranolky"), indian: T("indická"), chinese: T("čínska"), japanese: T("japonská"), sushi: T("sushi"), vietnamese: T("vietnamská"), thai: T("thajská"), asian: T("ázijská"), vegetarian: T("vegetariánska"), vegan: T("vegánska"), mexican: T("mexická"), polish: T("poľská"), german: T("nemecká"), british: T("britská"), irish: T("írska"), steak_house: T("steaky"), international: T("medzinárodná"), mediterranean: T("stredomorská"), lebanese: T("libanonská"), ice_cream: T("zmrzlina"), bakery: T("pekáreň"), breakfast: T("raňajky"), georgian: T("gruzínska"), armenian: T("arménska"), balkan: T("balkánska"), bosnian: T("bosnianska"), swedish: T("švédska"), finnish: T("fínska"), norwegian: T("nórska"), scottish: T("škótska") };
const najblizsie = (M, od, von = new Set(), do_ = 1.2) => (M?.jedla || []).filter(j => !von.has(j.n)).map(j => ({ ...j, km: J.km(od, j) })).filter(j => j.km <= do_).sort((a, b) => a.km * (a.t === 1 ? 1 : 1.4) - b.km * (b.t === 1 ? 1 : 1.4));
const popisJedla = j => [T`${kmt(j.km)} odtiaľ`, { 1: T("lacné"), 2: T("stredné ceny") }[j.t], KUCH[j.k]].filter(Boolean).join(" · "), mapaJedla = (j, m) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.n + ", " + m)}`;
let JEDO = false;
function jedloKarta(m, M, od, dve) {
  const k = riadkova("jedlo", dve ? T`Kde sa najesť: ${m}` : T("Kde sa najesť")), l = najblizsie(M, od, new Set(), 4).slice(0, 8); k.open = JEDO; k.ontoggle = () => { if (k.isConnected) JEDO = k.open; };
  for (const j of l) { const r = el("div", "jr"), z = el("div"); z.append(el("b", "", j.n), el("small", "", popisJedla(j).replace(T(" odtiaľ"), ""))); r.append(z, ext(T("Mapa"), mapaJedla(j, m))); k.append(r); }
  const w = el("div", "kup"); w.append(ext(T("Ďalšie podniky v okolí"), `https://www.google.com/maps/search/${encodeURIComponent("restaurants")}/@${od.y ?? od.lat},${od.x ?? od.lon},16z`)); k.append(w);
  const p = el("p", "meta", l.length ? T("Vzdialenosť od centra alebo hotela ") : T("Tu nemáme overený tip ")); p.append(info(T("Odkiaľ sú tipy"), T("Z cestovateľského sprievodcu Wikivoyage. Ukazujeme len lacné a stredne drahé podniky, ktoré pozná aj mapa OpenStreetMap."), T("Hodnotenie, otváracie hodiny a aktuálne ceny uvidíte po otvorení v mape."))); k.append(p); return k;
}
function pasceKarta(m, dve) { const l = (JAZ === "en" && window.PASCE_EN?.[m]) || window.PASCE?.[m]; if (!l) return null; const k = riadkova("pozor", dve ? T`Na čo si dať pozor: ${m}` : T("Na čo si dať pozor")), u = el("ul", "pas0"); k.open = PASO; k.ontoggle = () => { if (k.isConnected) PASO = k.open; }; for (const t of l) u.append(el("li", "", t)); const p = el("p", "meta", T("Tiesňové číslo")); p.textContent = T("Všeobecné rady "); p.append(info(T("Odkiaľ sú rady"), T("Vychádzajú z cestovateľského sprievodcu Wikivoyage a bežných skúseností cestujúcich. Situácia sa mení, berte ich ako pomôcku."), T("V EÚ aj v Turecku funguje tiesňové číslo 112."))); k.append(u, p); return k; }
/* Názov pamiatky v jazyku appky; e je anglický názov z Wikidata. */
const pn = p => (JAZ === "en" && p.e) || p.n;
const MESTO = {}, DRUH = { h: T("Hotel"), p: T("Penzión / B&B"), a: T("Apartmán"), o: T("Hostel") };
const bod = r => desat(r.toFixed(1)), kmt = k => (k < 0.95 ? `${Math.max(50, Math.round(k * 20) * 50)} m` : `${desat(k.toFixed(1))} km`);
const minHod = () => ({ 70: 3.7, 80: 4, 90: 4.5 })[S.bhod] || 4;
const hodn = r => `${bod(r)}/5`;
/* Spolu za všetky izby na noc. Vlastný počet izieb: každá ako pre dvoch, ak sa v nej nedá počítať s jedným. */
const izbyS = c => { const o = +S.bosob || 1, i = +S.bizby || 1; if (detiSed().length && o === +S.osob && i === izieb()) return izbaCena(c); return i >= o ? i * J.izby(c, 1) : i === Math.ceil(o / 2) ? J.izby(c, o) : i * J.izby(c, 2); };
function skript(u, ok, zle) { const s = document.createElement("script"); s.src = u; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); zle?.(); }; document.head.append(s); }
/* k = vybraný hotel, bez neho najlacnejší vyhovujúci. Vybraný ostane, aj keď preň cenu nepoznáme. */
function castHotela(m, a, b, k) {
  const V = CENY?.v[[m, a, b].join("|")], mam = k && MESTO[m]?.hotely?.find(h => h.k === k), v = k && V?.some(y => y[0] === k && (y[5] || y[6])) ? V.find(y => y[0] === k) : mam ? null : V?.filter(y => y[5] && smieSpat(y[2]) && J.vyhovuje(y[3], +S.bhod)).sort((p, q) => izbaCena(p) - izbaCena(q))[0], noci = Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  return { m, a, b, noci, h: v ? { n: v[1], r: v[3], k: v[0] } : mam ? { n: mam.n, r: mam.r, k } : undefined, hotel: v ? J.pobyt(izbaCena(v), noci, 1, CENY.dane) : 0 };
}
const castiV = x => { const s = J.stred(x), k = prgHot(x); return [castHotela(x.m, J.prichod(x), s, k[0]), castHotela(druhe(x), s, x.s.o.slice(0, 10), k[1])]; };
/* Kde sa spí: "hotel" (bez hostelov), "hostel" (aj hostely) alebo "bez" (ubytovanie sa neráta). */
const smieSpat = d => d !== "o" || S.spanie === "hostel";
function spolu(x) {
  if (x.noci && S.spanie === "bez") return { h: null, hotel: 0, suma: skutocna(x, 0).suma, bez: true };
  if (x.noci && druhe(x)) { if (!CENY) return null; const c = castiV(x); if (!c.every(y => y.h && y.hotel)) return null; const hotel = c[0].hotel + c[1].hotel; return { h: c[0].h, casti: c, hotel, suma: skutocna(x, hotel).suma }; }
  const v = x.noci && CENY?.v[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")]; if (!v) return null;
  const h = v.filter(y => y[5] && smieSpat(y[2]) && J.vyhovuje(y[3], +S.bhod)).sort((a, b) => izbaCena(a) - izbaCena(b))[0]; if (!h) return null;
  const hotel = J.pobyt(izbaCena(h), J.hotelNoci(x), 1, CENY.dane); return { h: { n: h[1], r: h[3], k: h[0] }, hotel, suma: skutocna(x, hotel).suma };
}
const noci = () => Math.round((Date.parse(S.bdo) - Date.parse(S.bod)) / 864e5);
const kHotelu = h => bookPresne(h, S.bod, S.bdo, bookOsoby(Math.max(1, S.bosob - detiSed().length), S.bizby)) || "https://www.booking.com/searchresults" + (JAZ === "en" ? "" : ".sk") + ".html?" + new URLSearchParams({ ss: `${h.n}, ${J.anglicky(S.bmesto)}`, checkin: S.bod, checkout: S.bdo, selected_currency: "EUR" }) + bookOsoby(Math.max(1, S.bosob - detiSed().length), S.bizby);
const ext = (t, u, c) => { const a = el("a", c || "", t); a.href = J.bezZnaciek(u); a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
const foto = u => { const i = el("img"); i.src = u; i.alt = ""; i.loading = "lazy"; i.referrerPolicy = "no-referrer"; i.onerror = () => i.remove(); return i; };
const cestou = k => k * 1.3 < 3.5 ? T`${kmt(k)}, asi ${Math.max(1, Math.round(k * 1.3 / 0.08))} min pešo` : T`${kmt(k)}, treba dopravu`;
function hodiny(s) { const d = { Mo: T("po"), Tu: T("ut"), We: T("st"), Th: T("št"), Fr: T("pi"), Sa: T("so"), Su: T("ne"), PH: T("sviatky"), easter: T("Veľká noc"), Jan: T("jan."), Feb: T("feb."), Mar: T("mar."), Apr: T("apr."), May: T("máj"), Jun: T("jún"), Jul: T("júl"), Aug: T("aug."), Sep: T("sep."), Oct: T("okt."), Nov: T("nov."), Dec: T("dec."), off: T("zatvorené"), closed: T("zatvorené") }; return s.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|easter|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|off|closed)\b/g, x => d[x]).replace(/;\s*/g, "; "); }
function hotely(ch, poz = "") {
  const m = S.bmesto.trim(), M = MESTO[m], H = $("hotely"), P = $("pamiatky");
  if (ch) { $("sumar").replaceChildren(); H.replaceChildren(); P.replaceChildren(); return; }
  if (!Object.values(D.letiska).some(l => l.m === m)) { H.replaceChildren(el("p", "nic", T("Pre toto mesto nemám zoznam hotelov. Použite Booking nižšie."))); P.replaceChildren(); return; }
  if (M === undefined) {
    MESTO[m] = null; const hotovo = () => { if (S.typ === "byt" && S.bmesto.trim() === m) kresli(); };
    skript(`mesta/${J.slug(m)}.js`, () => { MESTO[m] = window.MESTO?.[m] || false; hotovo(); }, () => { MESTO[m] = false; hotovo(); });
  }
  if (!M) { H.replaceChildren(el("p", "nic", MESTO[m] === false ? T("Hotely pre toto mesto sa nepodarilo načítať. Použite Booking nižšie.") : T("Načítavam hotely…"))); P.replaceChildren(); return; }
  const n = noci(), ceny = new Map((CENY?.v[[m, S.bod, S.bdo].join("|")] || []).map(c => [c[0], c])), dane = CENY?.dane || 1.17;
  const ponuka = h => (ceny.has(h.k) && !ceny.get(h.k)[5] ? ext(T`Ponuky (${ceny.get(h.k)[7]})`, `https://www.tripadvisor.com/Hotel_Review-${h.k}`) : ext("Booking", kHotelu(h))), VH = M.hotely.map(h => { const c = ceny.get(h.k); return { ...h, km: J.km(M.c, h), noc: c ? izbyS(c) / S.bizby : 0, suma: c ? J.pobyt(izbyS(c), n, 1, dane) : 0, nez: !!c && !c[5] && J.predajca(c[7]) === "neznamy" }; });
  let v = VH.filter(h => J.vyhovuje(h.r, +S.bhod) && (!+S.bkm || M.ostrov || h.km <= S.bkm / 1000) && (S.bdruh.length ? S.bdruh.includes(h.d) : smieSpat(h.d)) && (h.d !== "h" || !h.s || S.bhviezdy.includes(String(h.s))) && (!+S.bmax || !h.noc || h.noc * dane <= +S.bmax) && (S.bstrava !== "1" || h.b));
  const kval = h => J.kvalita(h.r, h.c);
  const rad = { price: (a, b) => a.suma - b.suma, distance_from_search: (a, b) => a.km - b.km, bayesian_review_score: (a, b) => kval(b) - kval(a), pomer: (a, b) => a.suma / (kval(a) - 2.5) - b.suma / (kval(b) - 2.5) }[S.bzorad];
  const cenou = ["price", "pomer"].includes(S.bzorad); const rada0 = h => (!h.suma ? 2 : !ceny.get(h.k)[5] && J.predajca(ceny.get(h.k)[7]) === "neznamy" ? 1 : 0); // cenu len od menej známeho predajcu neukazujeme prvú
  v.sort((a, b) => (cenou ? rada0(a) - rada0(b) || (a.suma ? rad(a, b) : kval(b) - kval(a)) : rad(a, b)));
  const vyb3 = S.bzorad === "pomer" ? vyberHotelov(v, M) : new Map(); if (vyb3.size) v = [...vyb3.keys(), ...v.filter(h => !vyb3.has(h))];
  const x = vylet, vyb0 = x || navratV, V = v.find(h => h.k === vybrany) || v.find(h => ceny.get(h.k)?.[5]) || v[0], sk = x ? skutocna(x) : null, let$ = sk ? sk.suma : 0;
  // súčet
  const R = []; if (x) {
    const zp = el("div", "karta"), su = el("div", "sum"), t = el("div"); t.append(el("h2", "", x.m), el("p", "meta", termin(x))); su.append(t);
    if (V?.suma) { const c = el("div", "cena", T`asi ${Math.round(let$ + V.suma)} €`); c.append(el("small", "", T`všetko ${pre()}`)); su.append(c); } zp.append(su);
    if (V?.suma) {
      const s = v.filter(h => h.suma && ceny.get(h.k)[5]), tl = el("div", "cipy"), tipy = new Map(); tl.style.marginTop = "14px";
      for (const [t, h] of [[T("Najlacnejší"), [...s].sort((a, b) => a.suma - b.suma)[0]], [T("Najlepší pomer"), [...s].sort((a, b) => a.suma / (kval(a) - 2.5) - b.suma / (kval(b) - 2.5))[0]], [T("Najlepší"), [...s].sort((a, b) => kval(b) - kval(a))[0]]]) if (h && !tipy.has(h)) tipy.set(h, t);
      for (const [h, t] of tipy) { const b = tlac(`${t} ${h.suma} €`, () => { vybrany = h.k; kresli(); }); b.setAttribute("aria-pressed", h.k === V.k); tl.append(b); } zp.append(tl);
    } else zp.append(el("p", "meta", T("Ceny pre tento termín ukáže Booking.")));
    if (poz) zp.append(el("p", "vystraha", poz)); const w = el("div", "kup"); w.append(tlac(T("Späť na výlet"), () => { kPlanu(x, vybrany === navrhH ? null : vybrany || (V?.suma ? V.k : null)); P.sek = "hotel"; kresli(); }, "", "spat")); zp.append(w); R.push(zp);
  }
  $("sumar").replaceChildren(...R);
  // hotely
  const hl = el("div", "lista"), dr = el("div", "cipy"), pocp = el("p", "meta", sklon(v.length, T("ubytovanie"), T("ubytovania"), T("ubytovaní"))); pocp.style.margin = "0 0 10px";
  for (const [k, t] of [["h", T("Hotely")], ["p", T("Penzióny")], ["a", T("Apartmány")], ["o", T("Hostely")]]) { const b = el("button", "", t); b.type = "button"; b.dataset.druh = k; b.setAttribute("aria-pressed", S.bdruh.includes(k)); b.onclick = () => { S.bdruh = S.bdruh.includes(k) ? S.bdruh.filter(y => y !== k) : [...S.bdruh, k]; ukazH = 8; kresli(); }; dr.append(b); }
  hl.append(dr, info(T("O cenách a hodnotení"), T`Ceny${ceny.size ? T` z ${new Date(CENY.kedy).toLocaleDateString(LOC)}` : ""} sú odhad pre zvolený počet osôb aj s daňami. Skutočná cena sa môže líšiť asi o 20 %. Presnú ukáže Booking.`, T("Hodnotenie je z Tripadvisoru. Booking má vlastné, uvidíte ho po otvorení hotela."), T("Výhody a nevýhody skladáme z hodnotenia, počtu recenzií, ceny a polohy. Čo píšu hostia, si prečítate cez tlačidlo Čítať recenzie."), T("Ak Booking v zozname napíše „nedostupné“, kliknite na názov hotela. Pri skúške boli izby aj tak voľné."))); const zo = el("div", "mriezka");
  for (const h of v.slice(0, ukazH)) {
    const k = el("article", "karta hotel" + (h === V ? " vyb" : "")), t = el("div", "ht"), vr = el("div", "vrch"), nz = el("div"); if (h.f) k.append(foto(h.f + "?w=500&h=300&s=1"));
    if (vyb3.has(h)) nz.append(el("span", "stitok", vyb3.get(h))); nz.append(el("h3", "", h.n), el("p", "meta", `${DRUH[h.d]}${h.s ? " " + "★".repeat(h.s) : ""}`)); vr.append(nz);
    if (h.suma) { const c = el("div", "cena", T`asi ${h.suma} €`); c.append(el("small", "", `${sklon(n, T("noc"), T("noci"), T("nocí"))}${ceny.get(h.k)[5] ? "" : ` · ${ceny.get(h.k)[7]}`}`)); vr.append(c); }
    t.append(vr); const hod = el("p", "hod"); hod.append(el("b", "", bod(h.r) + "/5"));
    hod.append(...[sklon(h.c, T("recenzia"), T("recenzie"), T("recenzií")), M.ostrov ? "" : T`${kmt(h.km)} od centra`, h.b ? T("raňajky") : ""].filter(Boolean).map(y => el("span", "", y))); t.append(hod); { const vc = vycucKarta(h, VH, M); if (vc) t.append(vc); }
    const d = el("details", "dalsie"); d.append(el("summary", "", T("Podrobnosti"))); d.addEventListener("toggle", () => {
      if (!d.open || d.children.length > 1) return; const u = el("ul");
      if (h.a) u.append(el("li", "", T("Adresa: ") + h.a));
      if (h.suma && ceny.get(h.k)[5] && ceny.get(h.k)[6] < ceny.get(h.k)[5]) u.append(el("li", "", T`Najnižšia cena inde: ${ceny.get(h.k)[7]}, asi ${J.pobyt(izbyS(ceny.get(h.k).map((c, i) => (i === 5 ? 0 : c))), n, 1, dane)} €` + (J.predajca(ceny.get(h.k)[7]) === "neznamy" ? ". " + T("Menej známy predajca, pred platbou si pozrite recenzie.") : "")));
      for (const p of M.pamiatky.map(p => [p, J.km(h, p)]).sort((a, b) => a[1] - b[1]).slice(0, 5)) u.append(el("li", "", `${pn(p[0])}: ${cestou(p[1])}`));
      d.append(u); const o = el("p", "odk"); o.append(ext(T("Mapa"), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.n + ", " + m)}`)); d.append(o);
    });
    const w = el("div", "kup"); w.append(ponuka(h), recenzieLink(h)); if (vyb0) { const b = tlac(h === V ? T("Vybraný") : T("Vybrať"), () => prgVyber(h.k), "", h === V ? "ok" : undefined); w.prepend(b); }
    const pc = portalyTlac(h, ceny.get(h.k), n, dane); if (pc) t.append(pc); const dl = el("div", "hdol"); dl.append(d); if (h.w && !/booking\.com/.test(h.w)) dl.append(ext(T("Web hotela"), h.w, "hweb")); dl.append(hotSrdce(m, h), hotTlac(m, h)); t.append(w, dl); k.append(t); zo.append(k);
  }
  const hp = hotPorovnaj(m, VH, M.ostrov, ponuka, V?.k, vyb0 && prgVyber), uz = [hl, mapaPrepni(pocp, v), ...(hp ? [hp] : []), HM.on && v.length ? mapaHotelov(m, M, v, V, vyb0) : zo]; if (!x) pamHotel(); if (!v.length) uz.push(el("p", "nic", T("Nič nevyhovuje. Uvoľnite hodnotenie, vzdialenosť alebo hviezdičky.")));
  if (v.length > ukazH && !HM.on) { const b = el("button", "dalej", T("Zobraziť viac ubytovaní")); b.type = "button"; b.onclick = () => { ukazH += 12; kresli(); }; uz.push(b); }
  H.replaceChildren(...uz);
  // pamiatky
  const zd = V || M.c, pk = el("div", "pamy"), nd = el("div", "vrch"); nd.append(el("h2", "odd", T("Čo pozrieť")));
  for (const p of M.pamiatky) { const r = el("div", "pam"), t = el("div"), o = el("p", "odk"), f = el("span"); if (p.f) f.append(foto(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.f)}?width=330`));
    t.append(el("b", "", pn(p)), el("small", "", `${kmt(J.km(zd, p))} · ${kratkyVstup(p)}`)); o.append(ext(T("Trasa"), "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ origin: `${zd.y ?? zd.lat},${zd.x ?? zd.lon}`, destination: `${p.y},${p.x}`, travelmode: "walking" }))); if (p.w || p.i) o.append(ext(T("Viac"), p.w || p.i)); if (p.h) o.append(tlac(T("Hodiny"), () => panel(pn(p), () => [el("p", "", hodiny(p.h)), el("p", "meta", T("Pred cestou si ich overte."))]), "vyn")); t.append(o); r.append(f, t); pk.append(r); }
  P.replaceChildren(...(M.pamiatky.length ? [nd, pk] : []));
}
/* Karta výletu: fotka, cena spolu a tri fakty. */
function karta(x, n = 1) {
  const s = x.noci ? spolu(x) : null, c = skutocna(x, s?.hotel || 0).suma, h = J.hodnot(x, BEZNE), k = el("article", "vylet"), b = tlac("", () => kPlanu(x), "vk"), f = el("span", "vf0"), v = el("span", "vn"), d = el("span", "vs"), L = el("span"), R = el("span", "fk"), i = fotka(x.m), fk = (q, t) => { const e = el("span"); e.append(ik(q), t); return e; };
  if (i) f.append(i); const od = el("span", "odz"), pp = POCM && J.predpoved(x, POCM[x.m]); if (h?.pct >= 20) od.append(el("span", "zl", T`o ${h.pct} % pod bežnou cenou`)); if (pp) { const e = el("span", "zl po"); e.append(ik("slnko"), T`${pp.t}° · dážď ${pp.r} %`.replace("-", "−")); od.append(e); } if (SVI && J.zatvorene(x, D.letiska[x.t.k]?.kraj, SVI).sviatky.some(q => !q.cast)) { const e = el("span", "zl po"); e.append(ik("kal"), T("sviatok")); od.append(e); } if (["m", "w"].includes(S.nalada) && moreV(x) != null) { const e = el("span", "zl po"); e.append(ik("more"), T`voda zvyčajne ${moreV(x)}°`); od.append(e); } if (deti().length && narocne(x)) od.append(el("span", "zl po", T("s dieťaťom náročné"))); f.append(od); v.append(el("b", "", nazovV(x)), el("small", "", termin(x) + odkial0(x))); f.append(v);
  const fc = el("span", "fc", T`asi ${c} € `); fc.append(el("small", "zat", T`(letenky ${Math.round(letenky(x) * S.osob)} €${+S.bat ? T(" s batožinou") : babatka() ? T(" s bábätkom") : ""})`)); L.append(fc, el("small", "", `${pre()} · ${!x.noci ? T`do centra asi ${J.doCentra(x.t.k)} min` : s?.bez ? T("bez ubytovania") : s ? (s.h && S.spanie === "hostel" ? T("aj s nocľahom") : T("aj s hotelom")) : T("bez hotela")}`)); R.append(fk("cas", T`${Math.floor(x.hodin)} h na mieste`), n > 1 ? fk("kal", sklon(n, T("termín"), T("termíny"), T("termínov"))) : fk("praca", x.volno ? sklon(x.volno, T("deň voľna"), T("dni voľna"), T("dní voľna")) : T("bez voľna"))); d.append(L, R);
  b.append(f, d); k.append(b, hviezda(x)); return k;
}
/* Každé mesto len raz s najlepším termínom; pri hľadaní a radení podľa dátumu všetky termíny. */
function poMestach(g) { const m = new Map(); for (const y of g) { const q = y[0].m + (y[0].m2 ? ">" + y[0].m2 : ""), z = m.get(q); if (z) z.n++; else m.set(q, { x: y[0], n: 1 }); } return [...m.values()]; }
const PRED = new WeakMap(), trhy = d => d.slice(5, 10) >= "11-20" && d.slice(5, 10) <= "12-23", dnesD = () => new Date().toLocaleDateString("sv");
/* Voľno od – do; pri predĺžených víkendoch sa dá vyraziť už deň predtým po 16:00. */
let vecerOd = ["", ""]; const vecerPred = o => (vecerOd[0] === o ? vecerOd : (vecerOd = [o, J.plus(o, -1) + "T16:00"]))[1];
const vObdobi = x => (!S.od || x.t.o.slice(0, 10) >= S.od || (S.vecer && x.t.o >= vecerPred(S.od))) && (!S.do || x.s.o.slice(0, 10) <= S.do);
let POCM = null, pocB = false;
async function pocasieMiest() {
  if (POCM || pocB) return; pocB = true; const m = Object.entries(window.MIESTA || {});
  try { const r = await fetch("https://api.open-meteo.com/v1/forecast?" + new URLSearchParams({ latitude: m.map(y => y[1][0]).join(), longitude: m.map(y => y[1][1]).join(), timezone: "auto", forecast_days: 16, daily: "temperature_2m_max,precipitation_probability_max" }), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); const d = await r.json();
    POCM = Object.fromEntries(m.map(([n], i) => [n, Object.fromEntries(d[i].daily.time.map((t, k) => [t, [d[i].daily.temperature_2m_max[k], d[i].daily.precipitation_probability_max[k]]]))])); }
  catch { S.sucho = false; $("pozor").hidden = false; $("pozor").textContent = T("Predpoveď sa nepodarilo načítať, skúste neskôr."); } pocB = false; kresli();
}
const NALADY = [["m", "more", T("More")], ["h", "hory", T("Príroda")], ["p", "pam", T("Pamiatky")], ["j", "jedlo", T("Jedlo")], ["n", "noc", T("Nočný život")], ["w", "more", T("Teplé more")], ["t", "trhy", T("Vianočné trhy")]];
let trhyD = [null, false]; const majuTrhy = () => (trhyD[0] === D ? trhyD : (trhyD = [D, D.lety.some(l => trhy(l.o))]))[1];
function nalady() {
  const b = [tlac(T("Teplo a sucho"), () => { S.sucho = !S.sucho; if (S.sucho) pocasieMiest(); ukaz = 30; kresli(); }, "", "slnko")]; b[0].setAttribute("aria-pressed", S.sucho);
  if (S.nalada === "t" && !majuTrhy()) S.nalada = "";
  for (const [k, i, t] of NALADY) { if (k === "t" && !majuTrhy() || k === "w" && !window.MORE) continue; const e = tlac(t, () => { S.nalada = S.nalada === k ? "" : k; ukaz = 30; kresli(); }, "", i); e.setAttribute("aria-pressed", S.nalada === k); b.push(e); }
  const w = $("nalady"), x = w.scrollLeft; w.replaceChildren(...b); w.scrollLeft = x;
}
/* ---------- kedy vyraziť: voľné termíny s najlacnejším výletom ---------- */
/* Z vybraných letísk nejde žiadny let do zahraničia: poradíme letisko, nie filtre. */
const majuLety = () => D.lety.some(l => D.domov.includes(l.z) && D.letiska[l.k] && D.letiska[l.k].kraj !== J.DOMACE[l.z]?.kraj);
const bezLetov = () => [el("p", "nic", T("Z vybraných letísk teraz lacné lety nemáme. Pridajte ďalšie letisko.")), tlac(T("Zmeniť letiská"), () => letiskaPanel(), "hl", "let")];
function terminyKarta() {
  const k = el("section", "karta"), sg = el("div", "seg"), dnes = dnesD(), konec = D.lety.reduce((a, l) => (l.o > a ? l.o : a), "").slice(0, 10), dni = Math.max(0, Math.round((Date.parse(konec) - Date.parse(dnes)) / 864e5));
  k.append(el("h2", "", T("Koľko dní dovolenky si vezmete?")), el("p", "meta", T("Ukážeme víkendy a sviatky, kedy máte voľno, a najlacnejší výlet na každý z nich.")), sg); for (const n of [0, 1, 2, 3]) { const b = tlac(String(n), () => { S.dov = n; kresli(); }); b.setAttribute("aria-selected", S.dov === n); b.setAttribute("aria-pressed", S.dov === n); sg.append(b); } sg.style.margin = "12px 0 0";
  if (!konec || !majuLety()) { k.append(...bezLetov()); return [k]; }
  const zal = [S.od, S.do, S.vecer], suma = x => spolu(x)?.suma, R = []; S.od = S.do = ""; const vs = vysledky("viac").flat();
  for (const o of J.okna(J.plus(dnes, 1), dni, S.dov, 60)) { [S.od, S.do, S.vecer] = [o.od, o.do, true]; const v = vs.filter(vObdobi); if (!v.length) continue; const h = v.filter(suma), x = h.length ? h.reduce((a, y) => (suma(y) < suma(a) ? y : a)) : v[0]; R.push({ o, x, hotel: h.length > 0, n: h.length ? suma(x) : skutocna(x).suma, miest: new Set(v.map(y => y.m)).size }); }
  [S.od, S.do, S.vecer] = zal; if (!R.length) { k.append(el("p", "nic", T("V tomto období nič nemáme."))); return [k]; }
  const naj = Math.min(...R.filter(y => y.hotel).map(y => y.n)), O = [k]; let mes = "", w = null;
  for (const { o, x, hotel, n, miest } of R) {
    if (o.od.slice(0, 7) !== mes) { mes = o.od.slice(0, 7); w = el("section", "karta term"); w.append(el("h2", "", new Date(mes + "-15").toLocaleDateString(LOC, { month: "long", year: "numeric" }))); O.push(w); }
    const b = tlac("", () => { S.od = o.od; S.do = o.do; S.vecer = true; $("od").value = S.od; $("do").value = S.do; S.typ = S.druh = "viac"; S.pohlad = "zoznam"; S.mapa = false; ukaz = 30; kresli(); scrollTo(0, 0); }, "okno"), nah = el("span", "nah"), L = el("span"), P = el("span"), f = fotka(x.m); if (f) nah.append(f);
    L.append(el("b", "", `${den(o.od)} – ${den(o.do)}`), el("small", "", nazovV(x) + (miest > 1 ? T` a ďalšie (${miest - 1})` : "")), ...(o.sviatky.length ? [el("small", "zn", T("sviatok"))] : [])); P.append(el("b", "", `${n} €`), el("small", hotel && n === naj ? "zn" : "", hotel && n === naj ? T("najlacnejšie") : hotel && S.spanie === "bez" ? T("bez ubytovania") : hotel ? T("s hotelom") : T("bez hotela"))); b.append(nah, L, P); w.append(b);
  }
  O.push(el("p", "meta", S.spanie === "bez" ? T`Cena spolu ${pre()}: letenky a doprava.` : T`Cena spolu ${pre()}: letenky, doprava a hotel.`)); return O;
}
/* ---------- mapa ---------- */
let ZOOM = 2.6, vybM = null, mapaPos = null;
function mapa(l) {
  const M = $("mapa"); if (!window.MAPA) { if (!M.dataset.n) { M.dataset.n = 1; M.replaceChildren(el("p", "nic", T("Načítavam mapu…"))); skript("mapa.js", kresli, () => { delete M.dataset.n; M.replaceChildren(el("p", "nic", T("Mapu sa nepodarilo načítať."))); }); } return; }
  const o = el("div", "mo"), v = el("div", "mv"), W = Math.max(320, M.clientWidth || 360) * ZOOM, H = W * MAPA.h / 1000; v.style.width = W + "px"; v.style.height = H + "px"; v.innerHTML = `<svg viewBox="0 0 1000 ${MAPA.h}" aria-hidden="true"><path d="${MAPA.d}"/></svg>`;
  const obs = [], c = x => { const s = x.noci ? spolu(x) : null; return x.noci && !s ? null : skutocna(x, s?.hotel || 0).suma; }, B = l.map(y => ({ ...y, c: c(y.x), g: MIESTA[y.x.m] })).filter(y => y.g).sort((a, b) => (a.c ?? 1e6 + a.x.cena) - (b.c ?? 1e6 + b.x.cena)); if (vybM && !B.some(y => y.x.m === vybM)) vybM = null;
  B.forEach((y, i) => { const X = y.g[2] / 100 * W, Y = y.g[3] / 100 * H, w = 62, h = 34, vyb = vybM === y.x.m, kol = !vyb && obs.some(q => Math.abs(q[0] - X) < w && Math.abs(q[1] - Y) < h); if (!kol) obs.push([X, Y]);
    const b = tlac(kol ? "" : `${y.c ?? Math.round(y.x.cena * S.osob)} €`, () => { vybM = y.x.m; kresli(); }, "pin" + (kol ? " bodka" : "") + (i < 5 ? " top" : "") + (vyb ? " vyb" : "")); b.style.left = X + "px"; b.style.top = Y + "px"; b.setAttribute("aria-label", `${y.x.m}, ${y.c ? "" : T("letenky ")}${y.c ?? Math.round(y.x.cena * S.osob)} €`); v.append(b); });
  const z = el("div", "mz"), zm = f => { const p = [(o.scrollLeft + o.clientWidth / 2) / W, (o.scrollTop + o.clientHeight / 2) / H]; ZOOM = Math.min(9, Math.max(1, ZOOM * f)); mapaPos = p; kresli(); }; z.append(kruh("plus", T("Priblížiť"), () => zm(1.5)), kruh("minus", T("Oddialiť"), () => zm(1 / 1.5)));
  o.append(v); o.onscroll = () => { mapaPos = [(o.scrollLeft + o.clientWidth / 2) / W, (o.scrollTop + o.clientHeight / 2) / H]; }; M.replaceChildren(o, z); const p = mapaPos || [0.46, 0.47]; o.scrollLeft = p[0] * W - o.clientWidth / 2; o.scrollTop = p[1] * H - o.clientHeight / 2;
  const q = vybM && B.find(y => y.x.m === vybM); if (q) { const d = el("div", "mk0"); d.append(karta(q.x, q.n)); M.append(d); }
}
function vysledky(typ = S.typ, mesto) {
  const q = hladMesta(S.hladaj);
  const v = J.zPamate(typ === "dve" ? J.dveMesta : J.kombinuj)(D, { typ: typ === "viac" && S.kedy.length === 1 ? S.kedy[0] : typ, odkial: S.odkial.length ? S.odkial : null, aerolinie: S.priamo ? (S.aerolinie.length ? S.aerolinie : Object.keys(AERO)).filter(J.priamo) : S.aerolinie.length ? S.aerolinie : null, noci: typ === "viac" && S.dlzka.length ? S.dlzka.map(Number) : null, dniOdletu: typ === "viac" && S.odlet.length ? S.odlet.map(Number) : null,
    bat: batN(), casOd: S.casOd, casDo: S.casDo, ineLetisko: S.ine, od: new Date().toLocaleDateString("sv") })
    .filter(x => mesto ? x.m === mesto : vObdobi(x) && (!S.nalada || S.nalada === "w" && moreV(x) >= 20 || ((window.MIESTA?.[x.m]?.[4] || "") + (window.MIESTA?.[x.m2]?.[4] || "")).includes(S.nalada) && (S.nalada !== "t" || trhy(x.t.o))) && (!S.sucho || (PRED.get(x) ?? PRED.set(x, J.predpoved(x, POCM?.[x.m])).get(x))?.r <= 35) && (q || !J.domace(D, x)) && (S.max === "" || x.cena + x.bat <= +S.max) && (S.volno === "" || x.volno <= +S.volno) && (!q || q.has(x.m) || q.has(x.m2)));
  const g = J.zoskup(S.detiVh && malicke() ? v.filter(y => !narocne(y)) : v).map(y => J.najprvPriamo(y));
  if (S.zorad === "spolu") { const c = new Map(g.map(y => [y, typ === "den" ? skutocna(y[0]).suma : spolu(y[0])?.suma ?? Infinity])); g.sort((a, b) => c.get(a) - c.get(b) || a[0].cena + a[0].bat - b[0].cena - b[0].bat); }
  if (S.zorad === "datum") g.sort((a, b) => (a[0].t.o < b[0].t.o ? -1 : 1));
  if (S.zorad === "hodin") g.sort((a, b) => b[0].hodin - a[0].hodin);
  return NAV.length && !mesto ? J.navstivene(g, NAV, S.navrezim) : g;
}
const NAZOV = { vyl: T("Kam vyrazíme?"), kal: T("Kedy vyraziť?"), prek: T("Prekvap nás"), byt: T("Ubytovanie"), ulo: T("Uložené") };
const okno = () => (["den", "viac", "dve", "trip"].includes(S.typ) ? { zoznam: "vyl" }[S.pohlad] || S.pohlad : S.typ);
function ist(n) { if (S.typ === "plan") hash(""); if (n === "byt" || n === "ulo") S.typ = n; else { S.typ = S.druh || "den"; S.pohlad = n === "vyl" ? "zoznam" : n; } if (n === "byt" && !vylet && !S.bmesto) $("bform").open = true; if (n !== "vyl" && S.typ === "trip") S.typ = "viac"; TIPY = []; ukaz = 30; kresli(); scrollTo(0, 0); for (const i of ["zoznam", "okna", "trip", "prek", "ulo", "byt"]) { const e = $(i); e.classList.add("nabeh"); setTimeout(() => e.classList.remove("nabeh"), 600); } }
/* Prekreslenie môže políčku zobrať kurzor a jeho zmena si vypýta ďalšie; to počká na koniec prvého. */
let kreslim = false, kresliZnova = false;
function kresli() {
  if (kreslim) { kresliZnova = true; return; } kreslim = true;
  try { const m = miestoPred(); kresliRaz(); miestoPo(m); } finally { kreslim = false; } if (kresliZnova) { kresliZnova = false; kresli(); }
}
function kresliRaz() {
  if (!D) return; formyText(); const lety = ["den", "viac", "dve", "trip"].includes(S.typ); if (lety) S.druh = S.typ;
  try { localStorage.setItem("letenky", JSON.stringify(S)); } catch {}
  const o = okno(); document.body.dataset.okno = o; oznamy(); $("nadpis").textContent = NAZOV[o] || ""; for (const b of $("nav").children) b.dataset.nav === o ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  document.querySelectorAll("[data-typ]").forEach(b => { b.setAttribute("aria-selected", b.dataset.typ === S.typ); b.setAttribute("aria-pressed", b.dataset.typ === S.typ); });
  $("byt").hidden = S.typ !== "byt"; $("lety").hidden = !lety; $("ulo").hidden = S.typ !== "ulo"; $("plan").hidden = S.typ !== "plan"; if (S.typ !== "plan") $("plan").replaceChildren();
  if ($("panel").open && PANEL) $("panelt").replaceChildren(...PANEL());
  if (S.typ === "plan") return planuj(); if (S.typ === "ulo") return ulozene(); if (S.typ === "byt") return byt();
  const kal = lety && S.pohlad === "kal", trip = lety && !kal && S.typ === "trip"; $("druh").hidden = kal; $("rychle").hidden = $("nalady").hidden = trip || kal; $("kam").hidden = trip || kal || S.pohlad === "prek"; $("trip").hidden = !trip; $("okna").replaceChildren(...(kal ? terminyKarta() : []));
  if (trip || kal) { $("prevas").replaceChildren(); for (const id of ["prek", "mapa", "pocet", "zoznam", "prepni", "viac"]) $(id).hidden = true; if (trip) tripKresli(); return; }
  document.querySelectorAll(".vik").forEach(e => e.hidden = S.typ !== "viac"); $("batpole").hidden = !+S.bat; $("spanie").hidden = S.typ === "den";
  for (const id of ["odkial", "aerolinie", "kedy", "dlzka", "odlet"]) for (const b of $(id).children) b.setAttribute("aria-pressed", S[id].includes(b.dataset.v));
  detiTlacidlo();
  const n = [S.odkial.length, S.aerolinie.length, S.max !== "", S.volno !== "", S.ine, S.priamo, S.casOd, S.casDo, S.typ === "viac" && S.odlet.length].filter(Boolean).length, vyl = S.pohlad === "zoznam"; nalady(); if (S.sucho && !POCM) pocasieMiest(); if (S.do && S.do < dnesD()) S.od = S.do = $("od").value = $("do").value = ""; { const b = $("obdobie"); b.hidden = !S.od && !S.do; b.replaceChildren(`${S.od ? datum(S.od) : "…"} – ${S.do ? datum(S.do) : "…"} ✕`); } $("filtreb").replaceChildren(ik("filt"), T("Filtre"), ...(n ? [el("i", "", n)] : []));
  const g = vysledky(), po = hladMesta(S.hladaj)?.size === 1 || S.zorad === "datum", naMape = vyl && S.mapa && S.typ !== "dve", l = po && !naMape ? g.map(y => ({ x: y[0], n: 1 })) : poMestach(g), pr = S.pohlad === "prek"; if (S.sucho && POCM) l.sort((a, b) => PRED.get(b.x).t - PRED.get(a.x).t);
  $("prepni").hidden = !vyl || !l.length || S.typ === "dve"; $("prepni").replaceChildren(ik(naMape ? "zoz" : "mapa"), naMape ? T("Zoznam") : T("Mapa")); $("mapa").hidden = !naMape;
  $("ukazb").textContent = l.length ? T`Zobraziť ${po || S.typ === "dve" ? sklon(l.length, T("výlet"), T("výlety"), T("výletov")) : sklon(l.length, T("mesto"), T("mestá"), T("miest"))}` : T("Nič nevyhovuje");
  $("pocet").hidden = $("zoznam").hidden = pr; $("prek").hidden = !pr; $("zorad").hidden = pr; if (!pr) { tocim = false; $("prek").replaceChildren(); } if (pr) { prekvapenie(); $("viac").hidden = true; $("prevas").replaceChildren(); return; }
  if (cenyCaka && l.length && S.zorad === "spolu" && S.typ !== "den") { $("zoznam").replaceChildren(el("p", "nic", T("Načítavam hotely…"))); $("pocet").hidden = $("prepni").hidden = $("viac").hidden = $("mapa").hidden = true; return; }
  $("pocet").textContent = po || S.typ === "dve" ? sklon(l.length, T("výlet"), T("výlety"), T("výletov")) : sklon(l.length, T("mesto"), T("mestá"), T("miest")); $("pocet").hidden = !l.length;
  if (vyl) preVas(l);
  const nic = el("div", "nic"); nic.append(ik("lup"), el("b", "", S.sucho && !POCM ? T("Pozerám predpoveď…") : T("Nič sme nenašli")), S.sucho && !POCM ? "" : S.sucho ? T("V najbližších dvoch týždňoch nikde nesedí termín a počasie.") : S.hladaj ? T`Pre „${S.hladaj}“ pri týchto filtroch nič nemáme.` : T("Skúste menej filtrov."), el("br"), tlac(S.hladaj ? T("Zrušiť hľadanie aj filtre") : T("Zrušiť filtre"), () => $("reset").click()));
  $("zoznam").replaceChildren(...(l.length ? l.slice(0, ukaz).map(y => karta(y.x, y.n)) : majuLety() ? [nic] : bezLetov())); $("viac").hidden = l.length <= ukaz; $("zoznam").hidden = naMape && l.length > 0; if (naMape) { $("viac").hidden = true; if (l.length) mapa(l); }
}
function formular() {
  const cipy = (id, v) => $(id).replaceChildren(...v.map(([k, t]) => { const b = el("button", "", t); b.type = "button"; b.dataset.v = k;
    b.onclick = () => { S[id] = S[id].includes(k) ? S[id].filter(x => x !== k) : [...S[id], k]; ukaz = 30; kresli(); }; return b; }));
  const a = [...new Set(D.lety.map(l => l.a))];
  S.aerolinie = S.aerolinie.filter(x => a.includes(x)); S.odkial = S.odkial.filter(x => D.domov.includes(x)); $("ulet").onclick = () => { $("filtre").close(); letiskaPanel(); };
  cipy("odkial", D.domov.map(k => [k, J.mn(J.DOMACE[k].n)])); cipy("aerolinie", a.map(k => [k, AERO[k] || k]));
  cipy("kedy", [["vikend", T("Víkend")], ["tyzden", T("Cez týždeň")]]);
  cipy("dlzka", [1, 2, 3, 4].map(n => [String(n), sklon(n + 1, T("deň"), T("dni"), T("dní"))]));
  cipy("odlet", [1, 2, 3, 4, 5, 6, 0].map(n => [String(n), DNI[n]]));
  if (document.activeElement !== $("hladaj")) { $("hladaj").value = S.hladaj; $("hlx").hidden = !S.hladaj; } for (const id of ["osob", "max", "volno", "bat", "batks", "zorad", "od", "do", "casOd", "casDo", "spanie", ...BYT]) $(id).value = S[id]; $("bmesto").value = J.mn(S.bmesto);
  for (const id of ["ine", "priamo", "bstorno", "bkupel"]) $(id).checked = S[id];
  $("bhviezdy").replaceChildren(...["3", "4", "5"].map(h => { const b = el("button", "", h + " ★"); b.type = "button"; b.dataset.v = h;
    b.onclick = () => { S.bhviezdy = S.bhviezdy.includes(h) ? S.bhviezdy.filter(x => x !== h) : [...S.bhviezdy, h]; kresli(); }; return b; }));
}
function stav() {
  const h = (Date.now() - new Date(D.kedy)) / 36e5, v = zdroje(), p = []; $("stav").textContent = kedyText(D.kedy); $("stav").className = v.every(z => z.f === "g") ? "g" : "o"; $("stav").setAttribute("aria-label", T`Ceny ${kedyText(D.kedy)}, zobraziť podrobnosti`);
  if (h > 36) p.push(T`Ceny sú staré ${sklon(Math.round(h / 24), T("deň"), T("dni"), T("dní"))}.`); for (const z of D.zdroje) if (z.stav === "chyba" && !z.letov) p.push(T`${z.nazov}: lety teraz chýbajú.`);
  if (odkazZly) p.push(odkazZly); $("pozor").hidden = !p.length; $("pozor").textContent = p.join(" ");
}
const stavPanel = () => panel(T("Aktuálnosť cien"), () => [...zdroje().map(z => { const n = el("span"); n.append(el("b", "", z.n), el("br"), el("small", "meta", z.t)); return riadok(n, z.f === "g" ? "✓" : z.f === "o" ? T("staršie") : T("chýba")); }), tlac(T("Obnoviť"), () => { $("panel").close(); nacitaj(); }, "hl", "znova"), el("p", "meta", T("Hľadáme len priame lety. Ceny iných aerolínií ako Ryanair a Wizz Air, a tiež Wizz Air z Budapešti, našli iní cestujúci v posledných dňoch. Cenu si vždy overte pri kúpe.")), el("p", "meta", T("Počasie: Open-Meteo, CC BY 4.0. Teplota mora: 30-ročný priemer NOAA. Pamiatky: OpenStreetMap a Wikidata."))]);
/* Poradie „spolu“ závisí od cien hotelov. Kým sa pri štarte načítajú (najviac 2,5 s), zoznam počká, aby sa výlety nepresunuli pod prstom. */
let cenyCaka = false; const cenyHotovo = () => { if (cenyCaka) { cenyCaka = false; if (D) kresli(); } };
let prvy = true;
function nacitaj() {
  $("stav").textContent = T("Načítavam…");
  /* Prvé vykreslenie počká aj na ďalšie mesiace, aby zoznam potom neposkočil. Keď meškajú vyše 1,5 s, doplnia sa neskôr. */
  const s = document.createElement("script"); let mame = false, zacate = false; s.src = "data.js"; dalejStav = window.OBCHOD ? "ok" : "caka";
  const zacni = () => { if (zacate) return; zacate = true; const d = window.DATA; VSETKO = { ...d, lety: d.lety.map(([a, z, k, o, p, c, e, pred, n]) => ({ a, z, k, o, p, c, e, pred, n })) }; bezMrtvych(); BEZNE = J.bezne(pripravD(), HIST); if (dalejStav === "ok") { pridajDalej(); bezMrtvych(); } D = pripravD(); sleduj(); stav(); formular(); navForm(); kresli(); s.remove(); if (S.typ === "byt" && !vylet) $("bform").open = true; const sAdr = location.hash; zOdkazu(); if (prvy && !sAdr && S.typ !== "plan") { const u = ULO.find(aktivny); if (u) kPlanu({ ...u, cena: u.t.c + u.s.c, ...(J.najdi(D, u) || {}) }, u.hotel); } if (prvy) { ucStart(); upSync(); vyStart(); } prvy = false; document.body.classList.add("hotovo"); };
  s.onload = () => { mame = true; if (dalejStav === "caka") setTimeout(zacni, 1500); else zacni(); };
  if (!window.OBCHOD) skript("data2.js", () => { dalejStav = "ok"; if (!mame) return; if (!zacate) return zacni(); pridajDalej(); bezMrtvych(); D = pripravD(); if (P?.chyba && /^#v=/.test(location.hash)) zOdkazu(); else { formular(); navForm(); tichoKresli(); } }, () => { dalejStav = "chyba"; if (mame) zacni(); });
  s.onerror = () => { s.remove(); if (D) stav(); else $("stav").textContent = T("Ceny sa nepodarilo načítať. Ťuknite a skúste znova."); };
  document.head.append(s);
  skript("historia.js", () => { HIST = window.HISTORIA || {}; if (D) { BEZNE = J.bezne(pripravD(), HIST); tichoKresli(); } });
  skript("bookhotel.js", tichoKresli); skript("more.js", tichoKresli); skript("nove.js", () => { if (window.NOVE?.length) tichoKresli(); }); skript("trend.js", () => { TREND = window.TREND || {}; tichoKresli(); }); skript("sviatky.js", () => { SVI = window.SVIATKY || null; tichoKresli(); });
  if (!CENY) { cenyCaka = true; setTimeout(cenyHotovo, 2500); }
  skript("ceny.js", () => { const c = cenyCaka; CENY = window.CENY; cenyCaka = false; if (D) stav(); c ? kresli() : tichoKresli(); }, cenyHotovo);
}
$("nav").append(...[["vyl", "let", T("Výlety")], ["kal", "kal", T("Kedy")], ["prek", "kocka", T("Prekvap")], ["byt", "hotel", T("Hotely")], ["ulo", "srdce", T("Uložené")]].map(([n, i, t]) => { const b = tlac(t, () => ist(n), "", i); b.dataset.nav = n; return b; }));
document.querySelectorAll("[data-typ]").forEach(b => b.onclick = () => { S.typ = b.dataset.typ; ukaz = 30; kresli(); });
for (const d of document.querySelectorAll("dialog")) { let von = false; d.onpointerdown = e => { const r = d.getBoundingClientRect(); von = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }; d.onclick = e => { if (e.target === d && von) d.close(); }; d.querySelectorAll("[data-zavri]").forEach(b => { if (b.classList.contains("kruh")) b.append(ik("x")); b.onclick = () => d.close(); }); } $("panel").addEventListener("close", () => { PANEL = null; });
$("prepni").onclick = () => { S.mapa = !S.mapa; vybM = null; kresli(); scrollTo(0, 0); }; $("obdobie").onclick = () => { S.od = S.do = $("od").value = $("do").value = ""; S.vecer = false; kresli(); };
$("detib").onclick = detiPanel; $("filtreb").onclick = () => { pamFiltre(); $("filtre").showModal(); }; $("stav").onclick = () => (D ? stavPanel() : nacitaj());
let cakaj; for (const id of ["osob", "max", "volno", "batks", "bat", "zorad", "spanie"]) $(id).addEventListener("input", () => {
  S[id] = id === "bat" ? +$(id).value : $(id).value;
  if (id === "osob") S.osob = Math.min(9, Math.max(1 + detiSed().length, Math.floor(+$(id).value) || 1));
  if (id === "batks") S.batks = Math.min(9, Math.max(1, Math.floor(+$(id).value) || 1)); if (id.startsWith("bat") || id === "spanie") upZmena(); if (id === "spanie") { TIP = null; TIPY = []; }
  if (id === "osob") { S.bosob = S.osob; S.bizby = izieb(); $("bosob").value = S.bosob; $("bizby").value = S.bizby; }
  ukaz = 30; clearTimeout(cakaj); cakaj = setTimeout(kresli, 150);
});
for (const id of ["osob", "bosob", "batks", "bizby"]) $(id).addEventListener("change", () => { $(id).value = S[id] = Math.min(9, Math.max(id.endsWith("osob") ? 1 + detiSed().length : 1, Math.floor(+S[id]) || 1)); kresli(); });
for (const id of BYT) if (!["bmesto", "bod", "bdo"].includes(id)) $(id).addEventListener("input", () => { S[id] = $(id).value; navratV = null; if (id === "bosob") { S.bosob = Math.min(9, Math.max(1 + detiSed().length, Math.floor(+$(id).value) || 1)); S.bizby = J.izieb(S.bosob - detiSed().length, detiSed().length); $("bizby").value = S.bizby; if (vylet) { S.osob = S.bosob; $("osob").value = S.osob; } } ukazH = 8; kresli(); });
for (const id of ["bstorno", "bkupel"]) $(id).onchange = () => { S[id] = $(id).checked; kresli(); };
for (const id of ["casOd", "casDo"]) $(id).onchange = () => { S[id] = $(id).value; upZmena(); ukaz = 30; kresli(); };
$("priamo").onchange = () => { S.priamo = $("priamo").checked; kresli(); };
$("ine").onchange = () => { S.ine = $("ine").checked; kresli(); };
$("reset").onclick = () => { S = { ...S, ...Object.fromEntries(["odkial", "aerolinie", "hladaj", "max", "volno", "bat", "batks", "ine", "priamo", "casOd", "casDo", "kedy", "dlzka", "odlet", "nalada", "sucho", "od", "do", "vecer"].map(k => [k, ZAKLAD[k]])) }; formular(); kresli(); };
$("viac").onclick = () => { ukaz += 30; kresli(); };
/* Návrat z panela alebo z hotela adresu detailu len obnoví; otvorený výlet sa vtedy nesmie načítať odznova. */
addEventListener("hashchange", () => { if (D && P && S.typ === "plan" && location.hash === prgOdkaz()) return; zOdkazu(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && D && Date.now() - new Date(D.kedy) > 12 * 36e5) nacitaj(); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  /* Až po načítaní, aby neuberal rýchlosť prvému otvoreniu. Pri pomalej sieti pošle správu, keď dorazia novšie ceny; obnovíme ich najviac raz. */
  const reg = () => navigator.serviceWorker.register("sw.js"); document.readyState === "complete" ? reg() : addEventListener("load", reg); let obn = false;
  navigator.serviceWorker.addEventListener("message", e => { if (e.data?.nove !== "data.js" || obn) return; obn = true; setTimeout(nacitaj, 300); });
}
/* Až po všetkých skriptoch: ceny sa na rýchlej sieti načítajú skôr ako pamat.js a prevas.js a appka by sa neotvorila. */
if (document.readyState === "loading") addEventListener("DOMContentLoaded", () => nacitaj(), { once: true }); else nacitaj();
