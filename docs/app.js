"use strict";
const $ = id => document.getElementById(id), J = window.Jadro;
const AERO = { FR: "Ryanair", W6: "Wizz Air", OS: "Austrian", LH: "Lufthansa", EW: "Eurowings", PC: "Pegasus", VY: "Vueling", U2: "easyJet", QS: "Smartwings", LX: "Swiss",
  TK: "Turkish Airlines", AF: "Air France", KL: "KLM", BA: "British Airways", IB: "Iberia", AZ: "ITA Airways", BT: "airBaltic", DY: "Norwegian", HV: "Transavia", TO: "Transavia", SN: "Brussels Airlines", LO: "LOT", SK: "SAS", AY: "Finnair", A3: "Aegean", TP: "TAP" };
const BYT = ["bmesto", "bod", "bdo", "bosob", "bizby", "bhod", "bkm", "bstrava", "bmax", "bzorad", "bgenius"];
const DNI = ["ne", "po", "ut", "st", "št", "pi", "so"], BAT = [0, 25, 35];
const ZAKLAD = { typ: "den", odkial: [], aerolinie: [], hladaj: "", osob: 2, max: "", volno: "", kedy: [], dlzka: [], odlet: [], bat: 0, batcena: 0, ine: false, zorad: "cena",
  bmesto: "", bod: "", bdo: "", bosob: 2, bizby: 1, bhviezdy: ["3", "4", "5"], bhod: "80", bkm: "3000", bstrava: "0", bmax: "", bzorad: "pomer", bdruh: [], bstorno: true, bkupel: true, bgenius: "0",
  pohlad: "zoznam", navrezim: "skry", uDen: 150, uViac: 180, uHod: 4, uPok: 10, uSuh: "1", jedlo: 20, rozpocet: 200, auto: 0, bus: { BTS: 1.5, VIE: 10 }, park: { BTS: "", VIE: "" }, palivo: { BTS: "", VIE: "" }, vlastne: {} };
let S = { ...ZAKLAD }, D = null, ukaz = 30, vylet = null;
const otvorene = new Set();
try { S = { ...ZAKLAD, ...JSON.parse(localStorage.getItem("letenky") || "{}") }; } catch {}
if (S.typ === "vikend") S.typ = "viac";
if (!S.verzia) { S.bzorad = "pomer"; S.verzia = 8; }

const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const eur = x => x.toFixed(2).replace(".", ",") + " €";
const den = s => `${DNI[J.dow(s)]} ${+s.slice(8, 10)}. ${+s.slice(5, 7)}.`;
const bez = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const sklon = (n, a, b, c) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
const letisko = k => { const l = D.letiska[k]; return l && l.n !== l.m ? `${l.n} (${k})` : `${l ? l.m : k} (${k})`; };

function odkaz(a, z, k, von, spat) {
  if (a === "FR") return "https://www.ryanair.com/sk/sk/trip/flights/select?" + new URLSearchParams({ adults: S.osob, teens: 0, children: 0, infants: 0, dateOut: von, ...(spat && { dateIn: spat }), isConnectedFlight: false, isReturn: !!spat, originIata: z, destinationIata: k });
  if (a === "W6") return `https://www.wizzair.com/en-gb/booking/select-flight/${z}/${k}/${von}/${spat || "null"}/${S.osob}/0/0/null`;
  const d = x => x.slice(8, 10) + x.slice(5, 7);
  return `https://www.aviasales.com/search/${z}${d(von)}${k}${spat ? d(spat) : ""}${S.osob}`;
}
function kupit(x, vByte) {
  const w = el("div", "kup"), a = x.t.o.slice(0, 10), b = x.s.o.slice(0, 10);
  const pridaj = (t, u) => {
    const e = el("a", "", (otvorene.has(u) ? "✓ " : "") + t); e.href = u; e.target = "_blank"; e.rel = "noopener";
    // Letenka sa otvorí v novom okne a appka medzitým ponúkne ubytovanie k tým istým dátumom.
    e.onclick = () => { if (!x.noci) return; otvorene.add(u); setTimeout(() => kLetu(x), 50); };
    w.append(e);
  };
  if (x.t.a === x.s.a && !x.ine && !x.ineTam) pridaj(`Kúpiť – ${AERO[x.t.a] || x.t.a}`, odkaz(x.t.a, x.t.z, x.t.k, a, b));
  else { pridaj(`Tam – ${AERO[x.t.a] || x.t.a}`, odkaz(x.t.a, x.t.z, x.t.k, a)); pridaj(`Späť – ${AERO[x.s.a] || x.s.a}`, odkaz(x.s.a, x.s.z, x.s.k, b)); }
  if (x.noci && !vByte) { const b = el("button", "byt", "Ubytovanie"); b.type = "button"; b.onclick = () => kLetu(x); w.append(b); }
  if (S.typ !== "plan") { const b = el("button", "byt", "Plán"); b.type = "button"; b.onclick = () => kPlanu(x, S.typ === "byt" ? vybrany : null); w.append(b); }
  return w;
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
  return "https://www.booking.com/searchresults.sk.html?" + new URLSearchParams({ ss: S.bmesto.trim(), checkin: S.bod, checkout: S.bdo, group_adults: S.bosob, no_rooms: S.bizby, group_children: 0, selected_currency: "EUR", nflt: f.join(";"), order: S.bzorad === "pomer" ? "bayesian_review_score" : S.bzorad });
}
function byt() {
  const dnes = new Date().toLocaleDateString("sv"), n = S.bod && S.bdo ? Math.round((Date.parse(S.bdo) - Date.parse(S.bod)) / 864e5) : 0;
  const ch = !S.bmesto.trim() ? "Zadajte mesto." : !S.bod || !S.bdo ? "Zadajte dátum príchodu a odchodu." : S.bod < dnes ? "Príchod je v minulosti." : n < 1 ? "Odchod musí byť neskôr ako príchod." : "";
  $("bchyba").hidden = !ch; $("bchyba").textContent = ch;
  for (const [id, t] of [["bhotel", "hotel"], ["bpenzion", "penzion"], ["bapartman", "apartman"]]) { if (ch) $(id).removeAttribute("href"); else $(id).href = booking(t); $(id).setAttribute("aria-disabled", !!ch); }
  for (const b of $("bhviezdy").children) b.setAttribute("aria-pressed", S.bhviezdy.includes(b.dataset.v));
  const x = vylet; $("btrip").hidden = !x;
  if (x) $("btrip").textContent = `K letu: ${x.m}, ${den(x.t.o)} – ${den(x.s.o)}, prílet ${x.t.e ? "asi " : ""}${x.t.p.slice(11)}, letenky pre ${sklon(+S.osob, "osobu", "osoby", "osôb")}.` + (J.prichod(x) < x.t.p.slice(0, 10) ? ` Pristanete po polnoci, preto je hotel už od ${den(J.prichod(x))}` : "") + (x.t.p.slice(11) >= "21:00" || x.t.p.slice(11) < "06:00" ? " Prídete neskoro, overte si nočnú recepciu." : "");
  $("sumar").hidden = !x; $("bletenky").replaceChildren(...(x ? [kupit(x, true)] : []));
  hotely(ch);
  $("bgtext").textContent = "Zľavy Genius uvidíte len po prihlásení na Booking. Prihláste sa raz a tlačidlá nižšie už otvoria vaše ceny."
    + (+S.bgenius ? ` Pri vašej úrovni hľadajte modrý štítok Genius: zľava je najviac ${[0, 10, 15, 20][S.bgenius]} %, napríklad zo 100 € na ${[0, 90, 85, 80][S.bgenius]} €. Platí len v zapojených ubytovaniach${S.bgenius === "3" ? ", niektoré pridajú raňajky alebo lepšiu izbu" : ""}.` : " Úroveň nájdete na Bookingu v profile.");
  $("btip").textContent = "Čistota: Booking podľa nej filtrovať nevie. V detaile ubytovania pozrite „Hodnotenie v kategóriách“ a vyberajte od 8,5 vyššie.\n"
    + "Penzióny a apartmány často nemajú hviezdičky, preto sa pri nich nefiltrujú. Pri apartmánoch sa nefiltruje ani strava. Overte si poplatok za upratovanie a spôsob prevzatia kľúčov.\n"
    + (OSTROVY.includes(S.bmesto.trim()) ? "Pri ostrove sa vzdialenosť od centra nefiltruje, radšej zadajte konkrétne mesto.\n" : "")
    + "Miestna daň z ubytovania sa často platí až na mieste. Ak je výsledkov málo, zrušte najprv stravu alebo vzdialenosť.";
}
function kLetu(x) {
  if (vylet === x && S.typ === "byt") return kresli();
  vylet = x; vybrany = null; ukazH = 8; ukazP = 8; $("bform").open = false; S.typ = "byt"; S.bmesto = x.m; S.bod = J.prichod(x); S.bdo = x.s.o.slice(0, 10); S.bosob = S.osob; S.bizby = Math.ceil(S.osob / 2);
  formular(); kresli(); scrollTo(0, 0);
}
/* ---------- hotely, súčet a pamiatky ---------- */
let CENY = null, vybrany = null, ukazH = 8, ukazP = 8;
let ULO = []; try { ULO = JSON.parse(localStorage.getItem("letenky-ulozene") || "[]"); } catch {}
const uloz = () => { try { localStorage.setItem("letenky-ulozene", JSON.stringify(ULO)); return true; } catch { return false; } };
const idV = x => [x.t.a, x.t.z, x.t.k, x.t.o.slice(0, 10), x.s.a, x.s.z, x.s.k, x.s.o.slice(0, 10)].join("|"), lenLet = l => ({ a: l.a, z: l.z, k: l.k, o: l.o, p: l.p, c: l.c, e: l.e });
const dnesna = () => D.kedy.slice(0, 10);
const pridajUlo = x => { const id = idV(x); if (!ULO.some(u => u.id === id)) ULO.push({ id, m: x.m, t: lenLet(x.t), s: lenLet(x.s), noci: x.noci, hodin: x.hodin, volno: x.volno, ine: x.ine, ineTam: x.ineTam, h: [[dnesna(), Math.round((x.t.c + x.s.c) * 100) / 100]] }); };
function hviezda(x) {
  const id = idV(x), b = el("button", "hv"), stav = () => { const a = ULO.some(u => u.id === id); b.textContent = a ? "★" : "☆"; b.setAttribute("aria-pressed", a); b.setAttribute("aria-label", a ? "Odstrániť z uložených" : "Uložiť výlet"); };
  b.type = "button"; b.onclick = () => { const i = ULO.findIndex(u => u.id === id);
    if (i >= 0) ULO.splice(i, 1); else pridajUlo(x);
    uloz(); stav(); pocetUlo(); }; stav(); return b;
}
let DRUHY = []; try { DRUHY = JSON.parse(localStorage.getItem("letenky-druhy") || "[]"); } catch {}
function prijmi(t) { const v = J.zoznamZOdkazu(t); if (!v.length) return false; DRUHY = v; try { localStorage.setItem("letenky-druhy", JSON.stringify(v)); } catch {} return true; }
function spolocne() {
  const k = el("section", "karta"), w = el("div", "kup"), moje = new Set(ULO.map(u => u.id)), zh = DRUHY.filter(x => moje.has(idV(x))), ine = DRUHY.filter(x => !moje.has(idV(x))); k.append(el("h2", "", "Vyberáme spolu"));
  k.append(el("p", "meta", "Pošlite svoje uložené výlety druhej osobe. Keď vám pošle svoj odkaz späť, appka ukáže, na čom sa zhodnete."));
  if (DRUHY.length) { k.append(el("p", zh.length ? "spolu" : "meta", zh.length ? `Zhoda: ${zh.map(x => `${x.m} ${den(x.t.o)}`).join(", ")}` : "Zatiaľ nemáte spoločný výlet."));
    for (const x of ine) { const b = el("button", "topr"), L = el("span"); b.type = "button"; L.append(el("b", "", x.m), el("small", "", `${den(x.t.o)}${x.noci ? " – " + den(x.s.o) : ""} · návrh druhej osoby`)); b.append(L, el("b", "", eur((J.najdi(D, x)?.cena ?? x.cena) * 1))); b.onclick = () => { const n = J.najdi(D, x); kPlanu(n ? { ...x, t: n.t, s: n.s, cena: n.cena } : x); }; k.append(b); } }
  if (ULO.length) { const b = el("button", "byt", "Poslať moje výlety"); b.type = "button"; b.onclick = () => posli("#u=" + J.zoznamDoOdkazu(ULO.map(u => ({ ...u, t: u.t, s: u.s }))), "Moje výlety", b); w.append(b); }
  const v = el("button", "byt", "Vložiť prijatý odkaz"); v.type = "button"; v.onclick = () => { const i = el("input", "odkaz"); i.placeholder = "Sem vložte odkaz"; i.oninput = () => { const m = i.value.match(/#u=([\w.-]+)/); if (m && prijmi(m[1])) kresli(); }; v.replaceWith(i); i.focus(); }; w.append(v); k.append(w); return k;
}
const pocetUlo = () => { document.querySelector("[data-typ=ulo]").textContent = "Uložené" + (ULO.length ? ` ${ULO.length}` : ""); };
/* Pri nových cenách doplní históriu uložených výletov. */
function sleduj() { for (const u of ULO) { const n = J.najdi(D, u); if (!n) continue; const p = u.h[u.h.length - 1]; if (p[0] === dnesna()) p[1] = n.cena; else if (p[0] < dnesna()) u.h.push([dnesna(), n.cena]); if (u.h.length > 60) u.h.splice(1, 1); } uloz(); pocetUlo(); }
function ulozene() {
  if (!ULO.length) return $("ulo").replaceChildren(...upozornenia(), el("p", "nic", "Zatiaľ tu nič nie je. Pri výlete kliknite na ☆ a appka bude sledovať jeho cenu."), spolocne());
  const dnes = new Date().toLocaleDateString("sv"), z = el("div", "mriezka");
  for (const u of [...ULO].sort((a, b) => (a.t.o < b.t.o ? -1 : 1))) {
    const n = J.najdi(D, u), po = u.t.o.slice(0, 10) < dnes, prva = u.h[0], x = { ...u, t: n?.t || u.t, s: n?.s || u.s, cena: n?.cena ?? u.h[u.h.length - 1][1] }, k = el("article", "karta"), v = el("div", "vrch"), vp = el("div", "vp");
    vp.append(cena(x), hviezda(x)); v.append(el("h2", "", u.m), vp); k.append(v, el("p", "meta", `${den(x.t.o)}${u.noci ? " – " + den(x.s.o) : ""} · ${meta(x)}`));
    const r = n ? Math.round((n.cena - prva[1]) * 100) / 100 : 0, min = Math.min(...u.h.map(y => y[1])), d = s => `${+s.slice(8)}. ${+s.slice(5, 7)}.`;
    if (po) k.append(el("p", "vystraha", "Tento výlet už prebehol."));
    else if (!n) k.append(el("p", "vystraha", "Tento let už v ponuke nevidím. Môže byť vypredaný alebo zrušený, prípadne chýba v dnešnej kontrole. Cena vyššie je posledná známa."));
    else k.append(el("p", r < 0 ? "spolu" : r > 0 ? "vystraha" : "meta", (r ? `${r < 0 ? "Zlacnelo" : "Zdraželo"} o ${eur(Math.abs(r))} na osobu od ${d(prva[0])} (vtedy ${eur(prva[1])}).` : `Cena je rovnaká ako ${d(prva[0])}.`) + (u.h.length > 2 ? ` Najnižšia bola ${eur(min)}.` : "") + (n.posun ? " Pozor, zmenil sa čas letu." : "")));
    if (!po && n) k.append(rozpis(x, spolu(x)), telo(x)); else k.append(let_(x.t), let_(x.s)); const cw = el("div", "kup"); if (po) cw.append(navTlac(u.m)); else if (ULO.length > 1) cw.append(cmpTlac(u)); k.append(cw, rozpocet(x, x.noci && n ? spolu(x) : null)); z.append(k);
  }
  const pv = porovnaj(); $("ulo").replaceChildren(...upozornenia(), ...(pv ? [pv] : ULO.length > 1 ? [el("p", "meta", CMP.length ? "Vyberte ešte jeden výlet na porovnanie." : "Pri 2 až 3 výletoch kliknite na Porovnať.")] : []), z, spolocne(), el("p", "meta", "Uložené výlety a história cien sú len v tomto zariadení."));
}
/* ---------- rozpočet výletu ---------- */
let ROZ = {}; try { ROZ = JSON.parse(localStorage.getItem("letenky-rozpocty") || "{}"); } catch {}
const rozOtv = new Set(), NAVRH = {};
/* PL = denný plán (ak ho máme), s = ubytovanie */
function rozpocet(x, s, PL) {
  const id = idV(x), r = ROZ[id] || { ine: 0, v: [] }, n = +S.osob, dva = n === 2, k = el("details", "karta roz"), V = J.vyrovnaj(r.v);
  const uloz_ = () => { ROZ[id] = r; let ok = true; try { localStorage.setItem("letenky-rozpocty", JSON.stringify(ROZ)); } catch { ok = false; } pridajUlo(x); ok = uloz() && ok; pocetUlo(); kresli(); if (!ok) { $("pozor").hidden = false; $("pozor").textContent = "Výdavok sa nepodarilo uložiť, v prehliadači nie je miesto alebo je zapnutý súkromný režim."; } };
  k.open = rozOtv.has(id); k.ontoggle = () => { if (k.open === rozOtv.has(id)) return; k.open ? rozOtv.add(id) : rozOtv.delete(id); kresli(); };
  k.append(el("summary", "", "Rozpočet a výdavky" + (r.v.length ? `: minuté ${eur(V.spolu)}` : ""))); if (!k.open) return k;
  if (!PL) nacitajMesto(x.m);
  if (!PL && MESTO[x.m]) PL = J.plan(x, MESTO[x.m].c, MESTO[x.m].pamiatky, []);
  const c = skutocna(x, s?.hotel || 0), dni = x.noci + 1, jedlo = S.jedlo * dni * n, ps = (PL || []).flatMap(d => d.body).filter(b => b.p).map(b => J.cenaVstupu(b.p.v)), vst = Math.round(ps.reduce((a, y) => a + (y || 0), 0) * n), nez = ps.filter(y => y == null).length, sp = Math.round(c.suma + jedlo + vst + r.ine);
  const cislo = (t, h, f) => { const l = el("label", "pole"), i = el("input"); i.type = "number"; i.inputMode = "decimal"; i.min = 0; i.value = h; i.onchange = () => f(Math.max(0, +i.value || 0)); l.append(el("span", "n", t), i); return l; };
  k.append(el("h3", "", "Odhad"), riadok(x.noci && !s ? "Letenky a doprava (cena ubytovania chýba)" : x.noci ? "Letenky, doprava a ubytovanie" : "Letenky a doprava", `asi ${c.suma} €`), riadok(`Jedlo (${sklon(dni, "deň", "dni", "dní")}, ${sklon(n, "osoba", "osoby", "osôb")})`, `asi ${Math.round(jedlo)} €`), riadok(PL ? `Vstupy podľa plánu${nez ? ` (${nez} bez známej ceny)` : ""}` : "Vstupy", PL ? `asi ${vst} €` : MESTO[x.m] === false ? "neznáme" : "načítavam…"));
  if (r.ine) k.append(riadok("Nákupy a iné", eur(r.ine))); k.append(riadok("Spolu", `asi ${sp} €`, "sucet"), el("p", "meta", `Na osobu asi ${Math.round(sp / n)} €. Vstupné je z verejných zdrojov a môže byť staršie, cudzie meny sú prepočítané približne.`));
  k.append(cislo("Jedlo na osobu a deň (€)", S.jedlo, v => { S.jedlo = v; kresli(); }), cislo("Nákupy a iné spolu (€)", r.ine, v => { r.ine = v; uloz_(); }));
  k.append(el("h3", "", "Skutočné výdavky")); const kto = y => (y.kto === "ja" ? "platili ste vy" : "platila druhá osoba") + (y.len ? ", nedelí sa" : "");
  r.v.forEach((y, i) => { const b = el("button", "vyn", "Odstrániť"), l = el("span"); b.type = "button"; b.setAttribute("aria-label", `Odstrániť výdavok ${y.t}`); b.onclick = () => { r.v.splice(i, 1); uloz_(); }; l.append(y.t, " ", b); if (dva) l.append(el("small", "", kto(y))); k.append(riadok(l, eur(y.c), "vyd")); });
  if (r.v.length) { const z = sp - V.spolu; k.append(riadok("Minuté spolu", eur(V.spolu), "sucet"), el("p", z < 0 ? "vystraha" : "meta", z < 0 ? `Odhad ste prekročili o ${eur(-z)}.` : `Do odhadu zostáva ${eur(z)}.`)); if (dva) k.append(el("p", "spolu", V.dlh > 0 ? `Druhá osoba vám dá ${eur(V.dlh)}.` : V.dlh < 0 ? `Druhej osobe dáte ${eur(-V.dlh)}.` : "Ste vyrovnaní.")); }
  const N = NAVRH[id] ??= { t: "", c: "", kto: "ja", len: "" }, f = el("form", "vf"), pole = (t, kl, i) => { const l = el("label", "pole"); i.value = N[kl]; i.oninput = i.onchange = () => { N[kl] = i.value; }; l.append(el("span", "n", t), i); return l; }, vyber = m => { const q = el("select"); for (const [v, t] of m) { const o = el("option", "", t); o.value = v; q.append(o); } return q; };
  const it = el("input"), ic = el("input"), b = el("button", "hl", "Pridať výdavok"); it.maxLength = 60; it.placeholder = "napr. obed"; ic.type = "text"; ic.inputMode = "decimal"; ic.placeholder = "0,00"; ic.required = true;
  f.append(pole("Za čo", "t", it), pole("Suma (€)", "c", ic)); if (dva) f.append(pole("Kto platil", "kto", vyber([["ja", "Ja"], ["druha", "Druhá osoba"]])), pole("Pre koho", "len", vyber([["", "Pre oboch"], ["1", "Len pre platiaceho"]]))); f.append(b);
  f.onsubmit = e => { e.preventDefault(); const c2 = /^\s*\d+([.,]\d{1,2})?\s*$/.test(N.c) ? parseFloat(N.c.replace(",", ".")) : 0; if (!(c2 > 0 && c2 < 1e5)) { ic.setCustomValidity("Zadajte sumu, napríklad 12,50."); ic.reportValidity(); ic.oninput = () => { N.c = ic.value; ic.setCustomValidity(""); }; return; } r.v.push({ t: N.t.trim() || "Výdavok", c: c2, kto: dva ? N.kto : "ja", len: dva && !!N.len }); delete NAVRH[id]; uloz_(); };
  k.append(f);
  if (r.v.length) { const w = el("div", "kup"), p = el("button", "byt", "Poslať vyúčtovanie"); p.type = "button"; p.onclick = async () => { const T = [`${x.m}, ${den(x.t.o)}`, ...r.v.map(y => `${y.t}: ${eur(y.c)}${dva ? ` (${y.kto === "ja" ? "platil odosielateľ správy" : "platil príjemca správy"}${y.len ? ", nedelí sa" : ""})` : ""}`), `Spolu: ${eur(V.spolu)}`, ...(dva && V.dlh ? [V.dlh > 0 ? `Vyrovnanie: pošlite mi ${eur(V.dlh)}` : `Vyrovnanie: pošlem vám ${eur(-V.dlh)}`] : [])].join("\n"); try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ text: T }); else { await navigator.clipboard.writeText(T); p.textContent = "Skopírované ✓"; } } catch (e) { if (e.name !== "AbortError") p.textContent = "Nepodarilo sa odoslať"; } }; w.append(p); k.append(w); }
  k.append(el("p", "meta", "Výdavky zostávajú len v tomto zariadení. Zapisujte ich preto na jednom telefóne.")); return k;
}
/* ---------- upozornenia ---------- */
let PRIJATE = null, upOtv = false;
const nastavenie = () => J.nastUpoz({ typ: "letenky-upozornenia", kedy: new Date().toISOString(), osob: +S.osob, den: +S.uDen, viac: +S.uViac, hod: +S.uHod, pokles: +S.uPok, suhrn: S.uSuh === "1", navstivene: NAV, ulozene: ULO.filter(u => u.t.o.slice(0, 10) > new Date().toLocaleDateString("sv")).sort((a, b) => (a.t.o < b.t.o ? -1 : 1)).map(u => J.zabal({ ...u, t: { ...u.t }, s: { ...u.s } }, 2)) });
function prevezmi(n) {
  for (const m of n.navstivene) if (!NAV.includes(m)) NAV.push(m); try { localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {}
  for (const t of n.ulozene) { const x = J.rozbal(t).x, id = idV(x); if (!ULO.some(u => u.id === id)) ULO.push({ ...x, id, t: lenLet(x.t), s: lenLet(x.s), h: [[dnesna(), x.cena]] }); }
  Object.assign(S, { osob: n.osob, uDen: n.den, uViac: n.viac, uHod: n.hod, uPok: n.pokles, uSuh: n.suhrn ? "1" : "0" }); PRIJATE = null; upOtv = true; uloz(); pocetUlo(); navForm(); formular(); kresli();
}
function upozornenia() {
  const O = []; if (PRIJATE) { const n = PRIJATE, k = el("section", "karta"), w = el("div", "kup"), a = el("button", "", "Prevziať"), z = el("button", "", "Zrušiť"); a.type = z.type = "button"; a.onclick = () => prevezmi(n); z.onclick = () => { PRIJATE = null; kresli(); }; w.append(a, z);
    k.append(el("h2", "", "Prevziať nastavenie z iného zariadenia?"), el("p", "meta", `Uložené výlety: ${n.ulozene.length}, navštívené mestá: ${n.navstivene.length}. Pridajú sa k vašim a limity upozornení sa prepíšu.`), w); O.push(k); }
  const k = el("details", "karta"), p = (n, kl, min, max) => { const l = el("label", "pole"), i = el("input"); i.type = "number"; i.inputMode = "numeric"; i.min = min; i.max = max; i.value = S[kl]; i.onchange = () => { S[kl] = Math.min(max, Math.max(min, +i.value || ZAKLAD[kl])); kresli(); }; l.append(el("span", "n", n), i); return l; };
  k.open = upOtv; k.ontoggle = () => { upOtv = k.open; }; k.append(el("summary", "", "Upozornenia do mobilu"));
  const os = sklon(+S.osob, "osobu", "osoby", "osôb"), h = el("label", "pole"), s = el("select"); for (const [v, t] of [[3.7, "aspoň 3,7/5"], [4, "aspoň 4/5"], [4.5, "aspoň 4,5/5"]]) { const o = el("option", "", t); o.value = v; s.append(o); } s.value = String(S.uHod); s.onchange = () => { S.uHod = +s.value; kresli(); }; h.append(el("span", "n", "Hodnotenie hotela (Tripadvisor)"), s);
  k.append(p(`Jednodňový výlet spolu do (€, ${os})`, "uDen", 0, 5000), p(`Viacdňový výlet s hotelom spolu do (€, ${os})`, "uViac", 0, 9000), h, p("Uložený výlet: ohlásiť zmenu ceny aspoň o (%)", "uPok", 1, 90));
  const sl = el("label", "pole"), ss = el("select"); for (const [v, t] of [["1", "posielať 3 najlepšie výlety"], ["0", "neposielať"]]) { const o = el("option", "", t); o.value = v; ss.append(o); } ss.value = S.uSuh; ss.onchange = () => { S.uSuh = ss.value; kresli(); }; sl.append(el("span", "n", "Nedeľný súhrn"), ss); k.append(sl);
  const n = nastavenie(), w = el("div", "kup"), a = el("a", "", "Uložiť pre počítač"), b = el("button", "byt", "Poslať do počítača"); a.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(n)); a.download = "letenky-upozornenia.json"; b.type = "button"; b.onclick = () => posli("#n=" + J.nastDoOdkazu(n), "Nastavenie leteniek", b); w.append(a, b);
  k.append(el("p", "meta", `Strážené výlety: ${n.ulozene.length}. Vynechané navštívené mestá: ${n.navstivene.length}.`), w, el("p", "meta", "Na počítači, ktorý robí dennú kontrolu, kliknite na Uložiť pre počítač a súbor nechajte v Stiahnutých. Platí od najbližšej kontroly, po každej zmene ho uložte znova. Z mobilu si najprv pošlite odkaz a otvorte ho na počítači. Odkaz obsahuje vaše výlety, posielajte ho len sebe."));
  O.push(k); return O;
}
/* ---------- navštívené mestá ---------- */
let NAV = []; try { NAV = JSON.parse(localStorage.getItem("letenky-navstivene") || "[]"); } catch {}
function navst(m, ano) { NAV = ano ? [...new Set([...NAV, m])] : NAV.filter(x => x !== m); try { localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {} navForm(); kresli(); }
function navForm() {
  const p = $("navpridaj"), o = (v, t) => { const e = el("option", "", t); e.value = v; return e; }, l = [...new Set(Object.entries(D.letiska).filter(([k]) => !D.domov.includes(k)).map(([, y]) => y.m))].filter(m => !NAV.includes(m)).sort((a, b) => a.localeCompare(b, "sk"));
  p.replaceChildren(o("", "Pridať mesto…"), ...l.map(m => o(m, m))); p.onchange = () => { if (p.value) navst(p.value, true); };
  $("navst").replaceChildren(...NAV.map(m => { const b = el("button", "", m + " ✕"); b.type = "button"; b.setAttribute("aria-label", `Odstrániť ${m} z navštívených`); b.onclick = () => navst(m, false); return b; }));
  $("navrezim").value = S.navrezim; $("navrezim").onchange = () => { S.navrezim = $("navrezim").value; kresli(); };
}
const navTlac = m => { const b = el("button", "byt", NAV.includes(m) ? "Zrušiť „už sme tam boli“" : "Už sme tam boli"); b.type = "button"; b.onclick = () => navst(m, !NAV.includes(m)); return b; };
/* ---------- prekvap nás ---------- */
let TIP = null, TIPY = [];
function losuj() {
  const g = vysledky().filter(y => D.letiska[y[0].t.k]?.kraj !== "SK"), kand = g.flatMap(y => y.slice(0, 3)).map(x => { const s = x.noci ? spolu(x) : null; return { x, suma: x.noci ? s?.suma : skutocna(x).suma, pct: J.hodnot(x, BEZNE)?.pct }; });
  let t = J.prekvap(kand, +S.rozpocet || 0, Math.random(), [...NAV, ...TIPY]); if (!t && TIPY.length) { TIPY = []; t = J.prekvap(kand, +S.rozpocet || 0, Math.random(), NAV); }
  TIP = t ? { ...t, typ: S.typ } : { nic: true, typ: S.typ, min: Math.min(...kand.filter(k => k.suma != null && !NAV.includes(k.x.m)).map(k => k.suma)) }; if (t) TIPY.push(t.x.m); TIP.osob = S.osob; TIP.roz = S.rozpocet; kresli();
}
function prekvapenie() {
  if (TIP && TIP.osob !== S.osob) { TIP = null; TIPY = []; }
  const k = el("section", "karta"), l = el("label", "pole"), i = el("input"), b = el("button", "hl", TIP?.x && TIP.typ === S.typ ? "Skúsiť iný výlet" : "Prekvap nás"); k.append(el("h2", "", "Kam vyrazíme?"));
  l.append(el("span", "n", `Rozpočet spolu pre ${sklon(+S.osob, "osobu", "osoby", "osôb")} (€): letenky, doprava${S.typ === "viac" ? " a ubytovanie" : ""}`), i); i.type = "number"; i.inputMode = "numeric"; i.min = 0; i.value = S.rozpocet; i.oninput = () => { S.rozpocet = i.value; TIPY = []; }; i.onkeydown = e => { if (e.key === "Enter") losuj(); }; b.type = "button"; b.onclick = losuj; k.append(l, b, el("p", "meta", "Berie do úvahy vaše filtre a vynechá navštívené mestá aj lety po Slovensku.")); const O = [k];
  if (TIP && TIP.typ === S.typ) { if (TIP.nic) k.append(el("p", "vystraha", Number.isFinite(TIP.min) ? `Do tohto rozpočtu nič nie je. Najlacnejší výlet stojí asi ${Math.round(TIP.min)} €.` : "S týmito filtrami nemám výlet so známou celkovou cenou."));
    else { const x = TIP.x, d = [`vojde sa do ${TIP.roz} €`, TIP.pct >= 10 ? `letenky o ${TIP.pct} % pod bežnou cenou` : "", `${Math.floor(x.hodin)} h na mieste`, x.volno ? sklon(x.volno, "deň voľna", "dni voľna", "dní voľna") : "netreba voľno"].filter(Boolean); O.push(el("p", "spolu tipr", `${x.m}: ${d.join(", ")}. Vybrané z ${TIP.moznosti} ${TIP.moznosti === 1 ? "mesta" : "miest"}.`), karta([x])); } }
  $("prek").replaceChildren(...O);
}
/* ---------- porovnanie ---------- */
let CMP = [];
function porovnaj() {
  const V = CMP.map(id => ULO.find(u => u.id === id)).filter(Boolean).map(u => { const n = J.najdi(D, u); return { ...u, t: n?.t || u.t, s: n?.s || u.s, cena: n?.cena ?? u.h[u.h.length - 1][1], je: !!n }; }); if (V.length < 2) return null;
  const T = V.map(x => { nacitajMesto(x.m); const M = MESTO[x.m]; if (M) pocasie(x, M.c); const po = POC.get([x.m, x.t.p.slice(0, 10), x.s.o.slice(0, 10)].join()), s = x.noci ? spolu(x) : null, c = skutocna(x, s?.hotel || 0).suma; return { x, s, c, uplna: !x.noci || !!s, h: J.hodnot(x, BEZNE), po: po?.text || (po?.dni ? Object.values(po.dni)[0] : MESTO[x.m] === false ? "neznáme" : "načítavam…"), pam: M ? M.pamiatky.length : null }; });
  const w = el("div", "cmpw"), t = el("table", "cmp"), hl = el("tr"); hl.append(el("td")); for (const y of T) { const h = el("th", "", y.x.m); h.scope = "col"; hl.append(h); } const th = el("thead"), tb = el("tbody"); th.append(hl); t.append(th, tb);
  const rad = (n, f, hod, menej) => { const r = el("tr"), h = el("th", "", n); h.scope = "row"; r.append(h); const c = hod ? T.map(hod) : [], pl = c.filter(q => q != null), naj = pl.length === T.length && new Set(pl).size > 1 ? (menej ? Math.min(...pl) : Math.max(...pl)) : null; T.forEach((y, i) => { const b = naj != null && c[i] === naj; r.append(el("td", b ? "naj" : "", (b ? "✓ " : "") + f(y))); }); tb.append(r); };
  rad("Termín", y => den(y.x.t.o) + (y.x.noci ? " – " + den(y.x.s.o) : "")); rad("Skutočná cena spolu", y => `asi ${y.c} €${y.uplna ? "" : " bez ubytovania"}`, y => (y.uplna ? y.c : null), true); rad("Letenka na osobu", y => eur(y.x.cena), y => y.x.cena, true);
  rad("Oproti bežnej cene", y => (y.h ? (y.h.pct >= 0 ? `o ${y.h.pct} % menej` : `o ${-y.h.pct} % viac`) : "neznáme"), y => y.h?.pct ?? null); rad("Čas na mieste", y => `${Math.floor(y.x.hodin)} h`, y => Math.floor(y.x.hodin)); rad("Cena za hodinu", y => (y.uplna ? eur(y.c / y.x.hodin) : "neznáma"), y => (y.uplna ? Math.round(y.c / y.x.hodin * 100) : null), true);
  rad("Dni voľna", y => String(y.x.volno), y => y.x.volno, true); rad("Odlet", y => y.x.t.o.slice(11) + " z " + y.x.t.z); rad("Návrat domov", y => (y.x.s.e ? "asi " : "") + y.x.s.p.slice(11) + " do " + y.x.s.k); if (T.some(y => y.x.noci)) rad("Nocľah", y => (!y.x.noci ? "netreba" : y.s ? `${y.s.h.n}, ${hodn(y.s.h.k, y.s.h.r)}` : "cena neznáma")); rad("Počasie", y => y.po); rad("Pamiatky v appke", y => (y.pam == null ? "…" : String(y.pam)));
  if (T.some(y => !y.x.je)) tb.append((() => { const r = el("tr"), d = el("td", "", "Pri niektorom výlete let v ponuke chýba, cena je posledná známa."); d.colSpan = T.length + 1; r.append(d); return r; })());
  const k = el("section", "karta"), z = el("button", "dalej", "Zavrieť porovnanie"); z.type = "button"; z.onclick = () => { CMP = []; kresli(); }; w.append(t); w.tabIndex = 0; k.append(el("h2", "", "Porovnanie"), el("p", "meta", `✓ je v riadku najlepšie. Ceny sú pre ${sklon(+S.osob, "osobu", "osoby", "osôb")}.`), w, z); return k;
}
const cmpTlac = u => { const a = CMP.includes(u.id), b = el("button", "byt", a ? "✓ V porovnaní" : "Porovnať"); b.type = "button"; b.setAttribute("aria-pressed", a); b.disabled = !a && CMP.length >= 3; b.onclick = () => { CMP = a ? CMP.filter(i => i !== u.id) : [...CMP, u.id]; kresli(); }; return b; };
/* ---------- stav kontroly ---------- */
function zdroje() {
  if (!D) return;
  const f = t => { const d = new Date(t), dnes = d.toLocaleDateString("sv") === new Date().toLocaleDateString("sv"); return (dnes ? "dnes " : `${d.getDate()}. ${d.getMonth() + 1}. `) + d.toLocaleTimeString("sk", { hour: "2-digit", minute: "2-digit" }); };
  const v = D.zdroje.map(z => { const h = z.kedy ? (Date.now() - new Date(z.stav === "ciastocne" && z.najstarsie ? z.najstarsie : z.kedy)) / 36e5 : 1e9;
    return { n: z.nazov, f: !z.letov ? "z" : h > 36 || z.stav !== "ok" ? "o" : "g", t: !z.letov ? "žiadne ceny" : z.stav === "ok" ? `ceny ${f(z.kedy)}` : z.stav === "ciastocne" ? `časť cien je staršia${z.najstarsie ? ", najstaršie " + f(z.najstarsie) : ""}` : `dnes sa nepodarilo, ceny ${f(z.kedy)}`, p: `${z.letov} letov` }; });
  const c = CENY?.kedy; v.push({ n: "Ubytovanie", f: !c ? "z" : (Date.now() - new Date(c)) / 36e5 > 36 ? "o" : "g", t: c ? `ceny ${f(c)}` : "žiadne ceny", p: c ? `${Object.keys(CENY.v).length} termínov` : "" });
  const d = el("details"), s = el("summary"); d.open = $("zdroje").firstChild?.open || false;
  for (const z of v) { const i = el("span", "zd"); i.append(el("i", z.f, z.f === "g" ? "✓" : z.f === "o" ? "!" : "✕"), z.n); s.append(i); } d.append(s);
  for (const z of v) d.append(el("p", "meta", `${z.n}: ${z.t}${z.p ? ` (${z.p})` : ""}`)); d.append(el("p", "meta", "✓ čerstvé ceny · ! staršie alebo neúplné, overte pred kúpou · ✕ chýbajú")); $("zdroje").replaceChildren(d);
}
/* ---------- kalendár cien ---------- */
let kalM = null, kalD = null;
function kalendar(g) {
  $("pohlad").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === S.pohlad)); if (S.pohlad !== "kal") { $("kal").replaceChildren(); return g; }
  const real = S.zorad === "spolu", m = J.poDnoch(g, x => real ? (x.noci ? spolu(x)?.suma ?? null : skutocna(x).suma) : x.cena), dni = [...m.keys()].sort(); if (!dni.length) { $("kal").replaceChildren(); return g; }
  const M = [...new Set(dni.map(d => d.slice(0, 7)))]; if (!M.includes(kalM)) kalM = dni.reduce((a, d) => (m.get(d).c < m.get(a).c ? d : a)).slice(0, 7); if (kalD && !m.has(kalD)) kalD = null;
  const c = [...m.values()].map(y => y.c).sort((a, b) => a - b), t1 = c[Math.floor(c.length / 3)], t2 = c[Math.floor(c.length * 2 / 3)], k = el("section", "karta"), v = el("div", "vrch kh"), i = M.indexOf(kalM);
  const sipka = (t, n, a) => { const b = el("button", "", t); b.type = "button"; b.disabled = !M[n]; b.setAttribute("aria-label", a); b.onclick = () => { kalM = M[n]; kalD = null; kresli(); }; return b; };
  v.append(sipka("‹", i - 1, "Predošlý mesiac"), el("h2", "", new Date(kalM + "-15").toLocaleDateString("sk", { month: "long", year: "numeric" })), sipka("›", i + 1, "Ďalší mesiac")); k.append(v);
  const w = el("div", "mk"); for (const n of [1, 2, 3, 4, 5, 6, 0]) w.append(el("small", "", DNI[n])); for (let n = (J.dow(kalM + "-01") + 6) % 7; n--;) w.append(el("span"));
  for (let d = kalM + "-01"; d.startsWith(kalM); d = J.plus(d, 1)) { const y = m.get(d), b = el(y ? "button" : "span", y ? "kd " + (y.c <= t1 ? "c1" : y.c <= t2 ? "c2" : "c3") : "kd"); b.append(el("small", "", +d.slice(8))); if (y) { b.type = "button"; b.append(el("b", "", Math.round(y.c) + "")); b.setAttribute("aria-label", `${den(d)}, od ${Math.round(y.c)} €`); b.setAttribute("aria-pressed", kalD === d); b.onclick = () => { kalD = kalD === d ? null : d; ukaz = 30; kresli(); }; } w.append(b); }
  k.append(w, el("p", "meta", `Najnižšia cena v € ${real ? `spolu pre ${sklon(+S.osob, "osobu", "osoby", "osôb")}${S.typ === "viac" ? " s ubytovaním, len pre termíny so zistenou cenou" : ""}` : "letenky na osobu"} podľa dňa odletu. Najtmavšie dni sú najlacnejšie.`)); $("kal").replaceChildren(k);
  return g.filter(y => { const d = y[0].t.o.slice(0, 10); return kalD ? d === kalD : d.startsWith(kalM); });
}
/* ---------- overenie a hodnotenie ceny ---------- */
let BEZNE = new Map(), HIST = {};
const OVER = new Map(), klucL = l => [l.a, l.z, l.k, l.o].join();
async function zivaCena(l) {
  const d = l.o.slice(0, 10), h = l.o.slice(11), r = await fetch("https://services-api.ryanair.com/farfnd/v4/oneWayFares?" + new URLSearchParams({ departureAirportIataCode: l.z, arrivalAirportIataCode: l.k, outboundDepartureDateFrom: d, outboundDepartureDateTo: d, outboundDepartureTimeFrom: h, outboundDepartureTimeTo: h, currency: "EUR", adultPaxCount: 1, market: "sk-sk" }), { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("HTTP " + r.status); const f = (await r.json()).fares.find(y => y.outbound.departureDate.slice(0, 16) === l.o && y.outbound.price.currencyCode === "EUR"); return f ? f.outbound.price.value : null;
}
async function over(x, b) {
  b.disabled = true; b.textContent = "Overujem…"; const kedy = new Date().toLocaleTimeString("sk", { hour: "2-digit", minute: "2-digit" }); let predtym = x.t.c + x.s.c; const v = [];
  for (const l of [x.t, x.s]) if (l.a !== "FR") v.push(`${AERO[l.a] || l.a} sa odtiaľto overiť nedá, pozrite cenu na jeho webe.`);
    else try { const c = await zivaCena(l); if (c == null) v.push(`Let ${l.z} → ${l.k} sa teraz nedá kúpiť za základnú cenu alebo je vypredaný.`); else { v.push(`${l.z} → ${l.k}: ${eur(c)}${c === l.c ? ", bez zmeny" : `, predtým ${eur(l.c)}`}.`); const o = D.lety.find(y => klucL(y) === klucL(l)); if (o) o.c = c; l.c = c; } } catch { v.push(`Let ${l.z} → ${l.k} sa nepodarilo overiť, skúste neskôr.`); }
  x.cena = Math.round((x.cena + x.t.c + x.s.c - predtym) * 100) / 100; OVER.set(idV(x), `Overené o ${kedy}. ` + v.join(" ")); kresli();
}
function kontrola(x) {
  const f = document.createDocumentFragment(), h = J.hodnot(x, BEZNE);
  if (h) f.append(el("p", "meta", h.pct >= 10 ? `Dobrá cena letenky: o ${h.pct} % nižšia ako bežných ${h.bezna} € na týchto trasách.` : h.pct <= -10 ? `Drahšie ako bežne: na týchto trasách je obvyklých ${h.bezna} €.` : `Bežná cena na týchto trasách (okolo ${h.bezna} €).`));
  const a = HIST[x.t.z + x.t.k], b = HIST[x.s.z + x.s.k]; if (a?.length > 2 && b?.length > 2) { const m = v => Math.min(...v.map(y => y[1])); f.append(el("p", "meta", `Najnižšia cena trás za ${Math.min(a.length, b.length)} dní sledovania: ${eur(m(a) + m(b))}.`)); }
  const o = OVER.get(idV(x)); if (o) f.append(el("p", "vystraha", o));
  const w = el("div", "kup"); if ([x.t.a, x.s.a].includes("FR")) { const t = el("button", "byt", "Overiť cenu teraz"); t.type = "button"; t.onclick = () => over(x, t); w.append(t); }
  const g = ext("Iné aerolínie", "https://www.google.com/travel/flights?" + new URLSearchParams({ q: `Flights from ${x.t.z} to ${x.t.k} on ${x.t.o.slice(0, 10)} through ${x.s.o.slice(0, 10)}`, curr: "EUR", hl: "sk" }), "slabe"); w.append(g, navTlac(x.m)); f.append(w); return f;
}
/* ---------- počasie a zoznam pred cestou ---------- */
const POC = new Map();
async function pocasie(x, c) {
  const od = x.t.p.slice(0, 10), dd = x.s.o.slice(0, 10), k = [x.m, od, dd].join(); if (POC.has(k)) return; POC.set(k, null);
  const j = async (u, p) => { const r = await fetch(u + "?" + new URLSearchParams({ latitude: c.lat, longitude: c.lon, timezone: "auto", start_date: p[0], end_date: p[1], daily: "temperature_2m_max,temperature_2m_min," + p[2] }), { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); return (await r.json()).daily; };
  try {
    if (dd <= J.plus(new Date().toLocaleDateString("sv"), 14)) { const d = await j("https://api.open-meteo.com/v1/forecast", [od, dd, "precipitation_probability_max"]); POC.set(k, { dni: Object.fromEntries(d.time.map((t, i) => [t, `${Math.round(d.temperature_2m_min[i])} až ${Math.round(d.temperature_2m_max[i])} °C, dážď ${d.precipitation_probability_max[i] ?? "?"} %`])) }); }
    else {
      const R = +new Date().getFullYear(), rok = (s, n) => J.plus(`${+s.slice(0, 4) - n}-${s.slice(5) === "02-29" ? "02-28" : s.slice(5)}`, 0), V = [];
      for (let n = 1; V.length < 3 && n < 6; n++) { const a = J.plus(rok(od, n), -2), b = J.plus(rok(dd, n), 2); if (b < J.plus(new Date().toLocaleDateString("sv"), -7)) V.push(await j("https://archive-api.open-meteo.com/v1/archive", [a, b, "precipitation_sum"])); }
      const p = f => { const v = V.flatMap(d => d[f]).filter(y => y != null); return v.reduce((a, b) => a + b, 0) / v.length; }, z = V.flatMap(d => d.precipitation_sum).filter(y => y != null);
      POC.set(k, { text: `Zvyčajne ${Math.round(p("temperature_2m_min"))} až ${Math.round(p("temperature_2m_max"))} °C, pršalo asi ${Math.round(z.filter(y => y >= 1).length / z.length * 100)} % dní (podľa posledných ${V.length} rokov).` });
    }
  } catch { POC.set(k, { text: "Počasie sa nepodarilo načítať." }); }
  if (["plan", "ulo"].includes(S.typ)) kresli();
}
const EU = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE NO IS CH LI".split(" "), EURO = "AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES XK ME".split(" ");
function zoznam(x) {
  const K = D.letiska[x.t.k]?.kraj, id = idV(x), odl = J.cas((J.minuty(x.t.o.slice(11)) - 120 + 1440) % 1440), v = [];
  v.push(EU.includes(K) ? "Občiansky preukaz alebo pas, platný pri oboch letoch" : K === "GB" ? "Pas a cestovné povolenie ETA do Spojeného kráľovstva" : "Doklady: overte na mzv.sk, či stačí občiansky preukaz alebo treba pas");
  v.push("Online check-in na oba lety a palubné lístky v mobile", S.bat ? "Batožina priplatená pri oboch letoch" : "Malý batoh v rozmere, ktorý dovoľuje každá aerolínia"); if (x.t.a !== x.s.a) v.push("Dve rezervácie: skontrolujte obe");
  if (x.noci) v.push("Potvrdenie ubytovania a spôsob prevzatia kľúčov"); v.push(EU.includes(K) ? "Európsky preukaz zdravotného poistenia a cestovné poistenie" : "Cestovné poistenie", "Lístky na pamiatky, ktoré treba kúpiť vopred"); if (!EURO.includes(K)) v.push("Platobná karta, neplatí sa tu eurom"); if (["GB", "IE", "MT", "CY"].includes(K)) v.push("Adaptér do zásuvky typu G"); v.push("Nabíjačka alebo powerbanka", `Na letisku ${x.t.z} byť asi o ${odl}`);
  let H = {}; try { H = JSON.parse(localStorage.getItem("letenky-zoznam") || "{}"); } catch {} const h = new Set(H[id] || []), k = el("details", "karta"), s = el("summary", "zs"), pis = () => s.textContent = `Zoznam pred cestou (${v.filter(t => h.has(t)).length}/${v.length})`; pis(); k.append(s);
  for (const t of v) { const l = el("label", "prep"), i = el("input"); i.type = "checkbox"; i.checked = h.has(t); i.onchange = () => { i.checked ? h.add(t) : h.delete(t); H[id] = [...h]; try { localStorage.setItem("letenky-zoznam", JSON.stringify(H)); } catch {} pis(); }; l.append(i, el("span", "", t)); k.append(l); } return k;
}
/* ---------- plán výletu a zdieľanie ---------- */
const APPKA = "https://petkoez.github.io/SmartExplorer/"; let P = null, spat = "viac";
const hash = h => { try { history.replaceState(null, "", location.pathname + location.search + h); } catch {} };
function nacitajMesto(m) {
  if (MESTO[m] !== undefined) return; MESTO[m] = null;
  if (!Object.values(D.letiska).some(l => l.m === m)) { MESTO[m] = false; return; }
  const h = () => kresli(); skript(`mesta/${J.slug(m)}.js`, () => { MESTO[m] = window.MESTO?.[m] || false; h(); }, () => { MESTO[m] = false; h(); });
}
function kPlanu(x, hotel) { spat = ["plan"].includes(S.typ) ? spat : S.typ; P = { x, hotel: hotel || null, vyn: [] }; S.typ = "plan"; kresli(); scrollTo(0, 0); }
function zOdkazu() {
  const u = location.hash.match(/^#u=([\w.-]+)$/); if (u && D) { const ok = prijmi(u[1]); hash(""); S.typ = "ulo"; kresli(); if (!ok) { $("pozor").hidden = false; $("pozor").textContent = "Odkaz s výletmi je poškodený."; } return; }
  const nn = location.hash.match(/^#n=([\w-]+)$/); if (nn && D) { PRIJATE = J.nastZOdkazu(nn[1]); hash(""); S.typ = "ulo"; kresli(); if (!PRIJATE) { $("pozor").hidden = false; $("pozor").textContent = "Odkaz s nastavením je poškodený."; } return; }
  const m = location.hash.match(/^#v=([\w-]+)$/); if (!m || !D) return;
  const o = J.rozbal(m[1]); if (!o) { $("pozor").hidden = false; $("pozor").textContent = "Odkaz na výlet je poškodený."; return hash(""); }
  S.osob = o.osob; $("osob").value = S.osob; const n = J.najdi(D, o.x); P = { x: n ? { ...o.x, t: n.t, s: n.s, cena: n.cena } : o.x, hotel: o.hotel, vyn: o.vyn, chyba: !n }; spat = "viac"; S.typ = "plan"; kresli();
}
const zdielaj = b => posli("#v=" + J.zabal(P.x, S.osob, P.hotel, P.vyn), `Výlet: ${P.x.m}, ${den(P.x.t.o)}${P.x.noci ? " – " + den(P.x.s.o) : ""}`, b);
async function posli(h, t, b) {
  const u = APPKA + h;
  try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: t, url: u }); else { await navigator.clipboard.writeText(u); b.textContent = "Odkaz skopírovaný ✓"; } }
  catch (e) { if (e.name !== "AbortError") { const i = el("input"); i.readOnly = true; i.value = u; i.className = "odkaz"; b.after(i); i.select(); } }
}
function planuj() {
  if (!P) { S.typ = "viac"; return kresli(); }
  const { x } = P; nacitajMesto(x.m); const M = MESTO[x.m], s = x.noci ? spolu(x) : null, O = [];
  hash("#v=" + J.zabal(x, S.osob, P.hotel, P.vyn));
  const h = M && M.hotely.find(y => y.k === (P.hotel || s?.h.k)) || null, cr = h && CENY?.v[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")]?.find(c => c[0] === h.k);
  const sh = h && cr ? { h: { n: h.n, r: h.r, k: h.k }, hotel: J.pobyt(nocCena(cr), J.hotelNoci(x), Math.ceil(S.osob / 2), CENY.dane) } : null;
  const k = el("section", "karta"), v = el("div", "vrch"), vp = el("div", "vp"); vp.append(cena(x), hviezda(x)); v.append(el("h2", "", "Plán: " + x.m), vp);
  k.append(v, el("p", "meta", `${den(x.t.o)}${x.noci ? " – " + den(x.s.o) : ""} · ${meta(x)}`)); if (P.chyba) k.append(el("p", "vystraha", "Tento let už v dnešnej ponuke nevidím, cena je z odkazu."));
  k.append(rozpis(x, sh), telo(x)); if (h && x.noci) k.append(el("p", "meta", `Plán začína pri: ${h.n}${h.s ? " " + "★".repeat(h.s) : ""}, ${hodn(h.k, h.r)}`));
  const w = el("div", "kup"), b1 = el("button", "byt", "Zdieľať výlet"), b2 = el("button", "byt", "Späť"); b1.type = b2.type = "button"; b1.onclick = () => zdielaj(b1); b2.onclick = () => { S.typ = spat; hash(""); kresli(); }; const b3 = el("a", "slabe", "Do kalendára"); try { if (P.ics) URL.revokeObjectURL(P.ics); P.ics = URL.createObjectURL(new Blob([J.ics(x, { tz: Object.fromEntries(Object.entries(D.letiska).map(([q, l]) => [q, l.tz])), hotel: P.hotel && h ? h.n : "", aero: AERO })], { type: "text/calendar;charset=utf-8" })); b3.href = P.ics; b3.download = `vylet-${J.slug(x.m)}-${x.t.o.slice(0, 10)}.ics`; w.append(b3); } catch {}
  w.append(b1, b2); k.append(w, el("p", "meta", "Do kalendára pridajte výlet až po kúpe leteniek.")); O.push(k);
  O.push(rozpocet(x, sh || s, M ? J.plan(x, x.noci && h ? h : M.c, M.pamiatky, P.vyn) : null), zoznam(x)); if (M) pocasie(x, M.c); const po = POC.get([x.m, x.t.p.slice(0, 10), x.s.o.slice(0, 10)].join()); if (po?.text) k.append(el("p", "meta", "Počasie: " + po.text));
  if (!M) O.push(el("p", "nic", MESTO[x.m] === false ? "Pre toto mesto nemám údaje." : "Načítavam pamiatky…"));
  else if (!M.pamiatky.length) O.push(el("p", "nic", "Pamiatky pre toto mesto sa ešte dopĺňajú, plán pribudne neskôr."));
  else {
    const start = x.noci && h ? h : M.c;
    for (const d of J.plan(x, start, M.pamiatky, P.vyn)) {
      const c = el("section", "karta plan"); c.append(el("h2", "", den(d.d))); if (po?.dni?.[d.d]) c.append(el("p", "meta", "Predpoveď: " + po.dni[d.d]));
      const uvod = d.d === x.t.p.slice(0, 10) ? `Prílet ${x.t.e ? "asi " : ""}${x.t.p.slice(11)}.` : "", kon = d.d === x.s.o.slice(0, 10) ? ` Odlet ${x.s.o.slice(11)}, na letisko vyrazte asi o ${J.cas(Math.max(0, J.minuty(x.s.o.slice(11)) - 180 + 1440) % 1440)}.` : ""; if (uvod || kon) c.append(el("p", "meta", (uvod + kon).trim()));
      if (!d.body.length) c.append(el("p", "meta", "Na pamiatky už v tento deň nie je čas alebo sú zatvorené."));
      for (const b of d.body) { const r = el("div", "bod"), t = el("div"); r.append(el("b", "cas", J.cas(b.od)), t);
        if (b.obed) t.append(el("b", "", "Rýchly obed"), el("small", "", "asi 45 min"));
        else { const p = b.p; t.append(el("b", "", p.n), el("small", "", `${b.pesi ? "Pešo" : "Dopravou"} asi ${b.cesta} min · pobyt asi ${b.do - b.od} min`), el("small", "", "Vstup: " + vstup(p) + (b.hodiny ? "" : " · otváracie hodiny overte")));
          const o = el("p", "odk"); if (p.w) o.append(ext("Web", p.w)); o.append(ext("Mapa", `https://www.google.com/maps/search/?api=1&query=${p.y},${p.x}`)); const vy = el("button", "vyn", "Vynechať"); vy.type = "button"; vy.onclick = () => { P.vyn.push(p.q || p.n); kresli(); }; o.append(vy); t.append(o); }
        c.append(r); }
      const B = d.body.filter(b => b.p); if (B.length > 1) c.append(ext("Celá trasa v mape", "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ origin: `${start.y ?? start.lat},${start.x ?? start.lon}`, destination: `${B.at(-1).p.y},${B.at(-1).p.x}`, waypoints: B.slice(0, -1).map(b => `${b.p.y},${b.p.x}`).join("|"), travelmode: "walking" }), "trasa"));
      O.push(c); }
    if (P.vyn.length) { const b = el("button", "dalej", `Vrátiť vynechané (${P.vyn.length})`); b.type = "button"; b.onclick = () => { P.vyn = []; kresli(); }; O.push(b); }
    O.push(el("p", "meta", "Plán ráta 90 minút z letiska a odchod na letisko 3 hodiny pred odletom. Časy sú odhad, sviatky nepozná."));
  }
  $("plan").replaceChildren(...O);
}
const vstup = p => !p.v ? "neuvedený" : p.v === "platené" ? "platený, cenu pozrite na webe" : p.v.replace(/\s*[([]*https?:\S*/g, "").replace(/\bEUR\b/g, "€") + (p.v.length >= 110 ? "…" : "") + (p.r ? ` (údaj z r. ${p.r})` : "");
/* ---------- skutočná cena ---------- */
const nastDop = () => ({ auto: +S.auto, bus: S.bus, park: S.park, palivo: S.palivo, vlastne: S.vlastne });
function skutocna(x, hotel) { const d = J.doprava(x, S.osob, nastDop()); return { d, suma: Math.round(x.cena * S.osob + d.doma + d.park + d.ciel + (hotel || 0)) }; }
const riadok = (a, b, c) => { const d = el("div", "riad" + (c ? " " + c : "")); d.append(typeof a === "string" ? el("span", "", a) : a, el("b", "", b)); return d; };
function riadkyDopravy(x, d) {
  const o = [], chyba = +S.auto && (S.park[x.t.z] === "" || S.palivo[x.t.z] === "");
  if (+S.auto) o.push(riadok("Palivo na letisko a späť", d.doma ? `asi ${eur(d.doma)}` : "nezadané"), riadok(`Parkovanie (${sklon(x.noci + 1, "deň", "dni", "dní")})`, d.park ? `asi ${eur(d.park)}` : "nezadané"));
  else o.push(riadok(`Na letisko a späť (${x.t.z}${x.s.k !== x.t.z ? "/" + x.s.k : ""})`, `asi ${eur(d.doma)}`));
  o.push(riadok("Z letiska do centra a späť", `asi ${eur(d.ciel)}`));
  if (chyba) o.push(el("p", "meta", "Cenu parkovania a paliva doplňte vo Filtroch."));
  const p = el("details", "uprav"), odh = [...new Set([x.t.k, x.s.z])]; p.append(el("summary", "", odh.every(k => J.OVERENE.includes(k) || S.vlastne[k] != null) ? "Upraviť dopravu do centra" : "Doprava do centra je hrubý odhad, upraviť"));
  for (const k of odh) { const l = el("label", "pole"), i = el("input"); l.append(el("span", "n", `${letisko(k)}: € na osobu, jedna cesta`)); i.type = "number"; i.inputMode = "decimal"; i.min = 0; i.step = "0.5"; i.value = S.vlastne[k] ?? J.DOCENTRA[k] ?? 8;
    i.onchange = () => { if (i.value === "") delete S.vlastne[k]; else S.vlastne[k] = Math.max(0, +i.value || 0); kresli(); }; l.append(i); p.append(l); } o.push(p); return o;
}
function rozpis(x, s) {
  const h = s ? s.hotel : 0, c = skutocna(x, h), d = el("details", "real"), su = el("summary"), ch = x.noci && !s;
  su.append(el("span", "", ch ? "Skutočná cena bez ubytovania" : "Skutočná cena"), el("b", "", `asi ${c.suma} €`)); d.append(su);
  d.append(riadok(`Letenky (${sklon(+S.osob, "osoba", "osoby", "osôb")})`, eur(x.cena * S.osob)), ...riadkyDopravy(x, c.d));
  if (s) d.append(riadok(`${s.h.n}, ${hodn(s.h.k, s.h.r)} (${sklon(J.hotelNoci(x), "noc", "noci", "nocí")})`, `asi ${h} €`)); return d;
}
const MESTO = {}, DRUH = { h: "Hotel", p: "Penzión / B&B", a: "Apartmán" };
const bod = r => r.toFixed(1).replace(".", ","), kmt = k => (k < 0.95 ? `${Math.max(50, Math.round(k * 20) * 50)} m` : `${k.toFixed(1).replace(".", ",")} km`);
const minHod = () => ({ 70: 3.7, 80: 4, 90: 4.5 })[S.bhod] || 4;
let BH = {}; try { BH = JSON.parse(localStorage.getItem("letenky-booking") || "{}"); } catch {}
const ulozBH = (k, v) => { if (v) BH[k] = v; else delete BH[k]; try { localStorage.setItem("letenky-booking", JSON.stringify(BH)); } catch {} };
const hodn = (k, r) => (BH[k] ? `${bod(BH[k])}/10 Booking` : `${bod(r)}/5`);
const nocCena = h => h[5] || h[6]; // cena Bookingu, inak najnižšia iná
function skript(u, ok, zle) { const s = document.createElement("script"); s.src = u + "?t=" + new Date().toISOString().slice(0, 13); s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); zle?.(); }; document.head.append(s); }
function spolu(x) {
  const v = x.noci && CENY?.v[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")]; if (!v) return null;
  const h = v.filter(y => y[5] && J.vyhovuje(y[3], BH[y[0]], +S.bhod)).sort((a, b) => nocCena(a) - nocCena(b))[0]; if (!h) return null;
  const hotel = J.pobyt(nocCena(h), J.hotelNoci(x), Math.ceil(S.osob / 2), CENY.dane); return { h: { n: h[1], r: h[3], k: h[0] }, hotel, suma: skutocna(x, hotel).suma };
}
function najlepsie(g) {
  const v = g.map(y => [y[0], spolu(y[0])]).filter(y => y[1] && !NAV.includes(y[0].m)).sort((a, b) => a[1].suma - b[1].suma), m = new Set(), t = v.filter(([x]) => !m.has(x.m) && m.add(x.m)).slice(0, 3);
  if (!t.length) return $("top").replaceChildren();
  const k = el("section", "karta"); k.append(el("h2", "", "Najvýhodnejšie s ubytovaním"), el("p", "meta", `Letenky, doprava a ubytovanie s hodnotením od ${bod(minHod())}/5, pre ${sklon(+S.osob, "osobu", "osoby", "osôb")}`));
  for (const [x, s] of t) { const b = el("button", "topr"); b.type = "button"; b.onclick = () => kLetu(x); const L = el("span"); L.append(el("b", "", x.m), el("small", "", `${den(x.t.o)} – ${den(x.s.o)} · ${s.h.n}`)); b.append(L, el("b", "", `asi ${s.suma} €`)); k.append(b); }
  $("top").replaceChildren(k);
}
const noci = () => Math.round((Date.parse(S.bdo) - Date.parse(S.bod)) / 864e5);
const kHotelu = h => "https://www.booking.com/searchresults.sk.html?" + new URLSearchParams({ ss: `${h.n}, ${S.bmesto.trim()}`, checkin: S.bod, checkout: S.bdo, group_adults: S.bosob, no_rooms: S.bizby, group_children: 0, selected_currency: "EUR" });
const ext = (t, u, c) => { const a = el("a", c || "", t); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
const foto = u => { const i = el("img"); i.src = u; i.alt = ""; i.loading = "lazy"; i.referrerPolicy = "no-referrer"; i.onerror = () => i.remove(); return i; };
const cestou = k => k * 1.3 < 3.5 ? `${kmt(k)}, asi ${Math.max(1, Math.round(k * 1.3 / 0.08))} min pešo` : `${kmt(k)}, treba dopravu`;
function hodiny(s) { const d = { Mo: "po", Tu: "ut", We: "st", Th: "št", Fr: "pi", Sa: "so", Su: "ne", PH: "sviatky", easter: "Veľká noc", Jan: "jan.", Feb: "feb.", Mar: "mar.", Apr: "apr.", May: "máj", Jun: "jún", Jul: "júl", Aug: "aug.", Sep: "sep.", Oct: "okt.", Nov: "nov.", Dec: "dec.", off: "zatvorené", closed: "zatvorené" }; return s.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|easter|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|off|closed)\b/g, x => d[x]).replace(/;\s*/g, "; "); }
function hotely(ch) {
  const m = S.bmesto.trim(), M = MESTO[m], H = $("hotely"), P = $("pamiatky");
  if (ch) { $("bsuma").replaceChildren(); H.replaceChildren(); P.replaceChildren(); return; }
  if (!Object.values(D.letiska).some(l => l.m === m)) { H.replaceChildren(el("p", "nic", "Pre toto mesto nemám zoznam hotelov. Použite Booking nižšie.")); P.replaceChildren(); return; }
  if (M === undefined) {
    MESTO[m] = null; const hotovo = () => { if (S.typ === "byt" && S.bmesto.trim() === m) kresli(); };
    skript(`mesta/${J.slug(m)}.js`, () => { MESTO[m] = window.MESTO?.[m] || false; hotovo(); }, () => { MESTO[m] = false; hotovo(); });
  }
  if (!M) { H.replaceChildren(el("p", "nic", MESTO[m] === false ? "Hotely pre toto mesto sa nepodarilo načítať. Použite Booking nižšie." : "Načítavam hotely…")); P.replaceChildren(); return; }
  const n = noci(), ceny = new Map((CENY?.v[[m, S.bod, S.bdo].join("|")] || []).map(c => [c[0], c])), dane = CENY?.dane || 1.17;
  let v = M.hotely.map(h => { const c = ceny.get(h.k); return { ...h, km: J.km(M.c, h), noc: c ? nocCena(c) : 0, suma: c ? J.pobyt(nocCena(c), n, +S.bizby, dane) : 0 }; })
    .filter(h => J.vyhovuje(h.r, BH[h.k], +S.bhod) && (!+S.bkm || M.ostrov || h.km <= S.bkm / 1000) && (!S.bdruh.length || S.bdruh.includes(h.d)) && (h.d !== "h" || !h.s || S.bhviezdy.includes(String(h.s))) && (!+S.bmax || !h.noc || h.noc * dane <= +S.bmax) && (S.bstrava !== "1" || h.b));
  const kval = h => J.kvalita(h.r, h.c, BH[h.k]);
  const rad = { price: (a, b) => a.suma - b.suma, distance_from_search: (a, b) => a.km - b.km, bayesian_review_score: (a, b) => kval(b) - kval(a), pomer: (a, b) => a.suma / (kval(a) - 2.5) - b.suma / (kval(b) - 2.5) }[S.bzorad];
  const cenou = ["price", "pomer"].includes(S.bzorad); v.sort((a, b) => (cenou ? !a.suma - !b.suma || (a.suma ? rad(a, b) : kval(b) - kval(a)) : rad(a, b)));
  const x = vylet, V = v.find(h => h.k === vybrany) || v.find(h => ceny.get(h.k)?.[5]) || v[0], sk = x ? skutocna(x) : null, let$ = sk ? sk.suma : 0;
  // súčet
  const R = []; if (x) {
    R.push(riadok(`Letenky (${sklon(+S.osob, "osoba", "osoby", "osôb")})`, eur(x.cena * S.osob)), ...riadkyDopravy(x, sk.d));
    if (V?.suma) { R.push(riadok(`${V.n} (${sklon(n, "noc", "noci", "nocí")}${+S.bizby > 1 ? `, ${S.bizby} izby` : ""})`, `asi ${V.suma} €`), riadok("Spolu", `asi ${Math.round(let$ + V.suma)} €`, "sucet"));
      R.push(el("p", "meta", `Na osobu asi ${Math.round((let$ + V.suma) / S.osob)} €. Bez jedla a vstupov.` + (+S.bgenius ? " Genius môže ubytovanie ešte zlacniť." : "")));
      const s = v.filter(h => h.suma && ceny.get(h.k)[5]), tl = el("div", "cipy tipy");
      const tipy = new Map(); for (const [t, h] of [["Najlacnejšie", [...s].sort((a, b) => a.suma - b.suma)[0]], ["Najlepší pomer", [...s].sort((a, b) => a.suma / (kval(a) - 2.5) - b.suma / (kval(b) - 2.5))[0]], ["Najlepšie hodnotené", [...s].sort((a, b) => kval(b) - kval(a))[0]]]) tipy.set(h, [...(tipy.get(h) || []), t]);
      for (const [h, nazvy] of tipy) {
        const t = nazvy.map((q, i) => (i ? q.toLowerCase() : q)).join(" + "), b = el("button", "", `${t}: ${Math.round(let$ + h.suma)} €`); b.type = "button"; b.setAttribute("aria-pressed", h.k === V.k); b.onclick = () => { vybrany = h.k; kresli(); }; tl.append(b); }
      R.push(tl);
    } else R.push(el("p", "meta", "Pre tento termín ešte nemám ceny ubytovania, zisťujú sa len pre najlacnejšie výlety. Aktuálnu cenu ukáže Booking pri hoteli."));
  }
  $("bsuma").replaceChildren(...R);
  // hotely
  const hl = el("div", "lista"), dr = el("div", "cipy");
  for (const [k, t] of [["h", "Hotely"], ["p", "Penzióny"], ["a", "Apartmány"]]) { const b = el("button", "", t); b.type = "button"; b.dataset.druh = k; b.setAttribute("aria-pressed", S.bdruh.includes(k)); b.onclick = () => { S.bdruh = S.bdruh.includes(k) ? S.bdruh.filter(y => y !== k) : [...S.bdruh, k]; ukazH = 8; kresli(); }; dr.append(b); }
  const rada = el("p", "meta", "Ak Booking v zozname napíše „nedostupné“, kliknite na názov hotela. Pri skúške boli izby aj tak voľné.");
  hl.append(el("span", "", sklon(v.length, "ubytovanie", "ubytovania", "ubytovaní")), dr); const zo = el("div", "mriezka");
  for (const h of v.slice(0, ukazH)) {
    const k = el("article", "karta hotel" + (h === V ? " vyb" : "")), t = el("div", "ht"), vr = el("div", "vrch"), nz = el("div"); if (h.f) k.append(foto(h.f + "?w=500&h=300&s=1"));
    nz.append(el("h3", "", h.n), el("p", "meta", `${DRUH[h.d]}${h.s ? " " + "★".repeat(h.s) : ""}`)); vr.append(nz);
    if (h.suma) { const c = el("div", "cena", `asi ${h.suma} €`); c.append(el("small", "", `${sklon(n, "noc", "noci", "nocí")} · ${Math.round(h.noc * dane)} € za noc${ceny.get(h.k)[5] ? "" : ` · ${ceny.get(h.k)[7]}`}`)); vr.append(c); }
    t.append(vr); const hod = el("p", "hod"); if (BH[h.k]) hod.append(el("b", "bk", bod(BH[h.k])), " Booking (zadané vami) · "); hod.append(el("b", "", bod(h.r) + "/5"), ` Tripadvisor · ${sklon(h.c, "recenzia", "recenzie", "recenzií")}`); t.append(hod);
    t.append(el("p", "meta", [M.ostrov ? "" : `${kmt(h.km)} od centra`, h.b ? "raňajky v ponuke" : ""].filter(Boolean).join(" · ")));
    const d = el("details", "dalsie"); d.append(el("summary", "", "Podrobnosti a okolie")); d.addEventListener("toggle", () => {
      if (!d.open || d.children.length > 1) return; const u = el("ul");
      if (h.a) u.append(el("li", "", "Adresa: " + h.a));
      if (h.suma && ceny.get(h.k)[5] && ceny.get(h.k)[6] < ceny.get(h.k)[5]) u.append(el("li", "", `Najnižšia cena inde: ${ceny.get(h.k)[7]}, asi ${J.pobyt(ceny.get(h.k)[6], n, +S.bizby, dane)} €`));
      for (const p of M.pamiatky.map(p => [p, J.km(h, p)]).sort((a, b) => a[1] - b[1]).slice(0, 5)) u.append(el("li", "", `${p[0].n}: ${cestou(p[1])}`));
      d.append(u); const o = el("p", "odk"); o.append(ext("Mapa", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.n + ", " + m)}`), ext("Recenzie", `https://www.tripadvisor.com/Hotel_Review-${h.k}`)); if (h.w) o.append(ext("Web", h.w)); d.append(o);
    }); t.append(d);
    const bl = el("label", "bz"), bi = el("input"); bi.type = "text"; bi.inputMode = "decimal"; bi.placeholder = "napr. 8,7"; bi.value = BH[h.k] ? bod(BH[h.k]) : "";
    bi.onchange = () => { const n = bi.value.trim() ? J.cisloB(bi.value) : null; if (bi.value.trim() && !n) { bi.setCustomValidity("Zadajte číslo od 1 do 10."); bi.reportValidity(); bi.setCustomValidity(""); return; } ulozBH(h.k, n); kresli(); };
    bl.append(el("span", "", "Hodnotenie na Bookingu"), bi); t.append(bl);
    const w = el("div", "kup"); w.append(ceny.has(h.k) && !ceny.get(h.k)[5] ? ext(`Ponuky (${ceny.get(h.k)[7]})`, `https://www.tripadvisor.com/Hotel_Review-${h.k}`) : ext("Pozrieť na Bookingu", kHotelu(h))); if (h !== V) { const b = el("button", "byt", x ? "Počítať s týmto" : "Merať odtiaľto"); b.type = "button"; b.onclick = () => { vybrany = h.k; kresli(); }; w.append(b); }
    t.append(w); k.append(t); zo.append(k);
  }
  const uz = [hl, rada, zo]; if (!v.length) uz.push(el("p", "nic", "Nič nevyhovuje. Uvoľnite hodnotenie, vzdialenosť alebo hviezdičky."));
  if (v.length > ukazH) { const b = el("button", "dalej", "Zobraziť viac ubytovaní"); b.type = "button"; b.onclick = () => { ukazH += 12; kresli(); }; uz.push(b); }
  for (const h of M.hotely.filter(y => BH[y.k] && !J.vyhovuje(y.r, BH[y.k], +S.bhod))) { const b = el("button", "dalej", `${h.n} je skrytý (Booking ${bod(BH[h.k])}). Zrušiť moje hodnotenie`); b.type = "button"; b.onclick = () => { ulozBH(h.k, null); kresli(); }; uz.push(b); }
  if (ceny.size) uz.push(el("p", "meta", `Ceny z ${new Date(CENY.kedy).toLocaleDateString("sk")} sú odhad pre 2 osoby v izbe vrátane približne ${Math.round((dane - 1) * 100)} % daní. Pri cene bez názvu portálu ide o Booking.com. Presnú cenu a voľné izby ukáže až Booking. Skutočná cena sa môže líšiť asi o 20 % oboma smermi. Hodnotenie je z Tripadvisoru. Booking automatické čítanie nedovoľuje, jeho číslo si môžete k hotelu zapísať a appka ho uprednostní.`));
  H.replaceChildren(...uz);
  // pamiatky
  const zd = V || M.c, pk = el("section", "karta"); pk.append(el("h2", "", "Čo pozrieť"), el("p", "meta", V ? `Vzdialenosti od: ${V.n}` : "Vzdialenosti od centra"));
  for (const p of M.pamiatky.slice(0, ukazP)) { const r = el("div", "pam"); if (p.f) r.append(foto(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.f)}?width=240`));
    const t = el("div"); t.append(el("b", "", p.n), el("small", "", cestou(J.km(zd, p))), el("small", "", "Vstup: " + vstup(p))); if (p.h) t.append(el("small", "", "Otvorené: " + hodiny(p.h)));
    const o = el("p", "odk"); if (p.w) o.append(ext("Web", p.w)); if (p.i) o.append(ext("Viac info", p.i)); o.append(ext("Trasa", "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ origin: `${zd.y ?? zd.lat},${zd.x ?? zd.lon}`, destination: `${p.y},${p.x}`, travelmode: "walking" }))); t.append(o); r.append(t); pk.append(r); }
  if (M.pamiatky.length > ukazP) { const b = el("button", "dalej", "Zobraziť viac pamiatok"); b.type = "button"; b.onclick = () => { ukazP += 12; kresli(); }; pk.append(b); }
  pk.append(el("p", "meta", "Údaje: OpenStreetMap a Wikidata. Vstupné a otváracie hodiny sa menia, pred cestou ich overte. Časy pešo sú odhad."));
  P.replaceChildren(M.pamiatky.length ? pk : el("p", "nic", M.uplne === false ? "Pamiatky pre toto mesto sa ešte dopĺňajú." : "Pre toto mesto nemám údaje o pamiatkach."));
}
function let_(l) {
  const r = el("div", "let"), L = el("div"), P = el("div", "c");
  L.append(el("b", "", `${den(l.o)} ${l.o.slice(11)} → ${l.e ? "asi " : ""}${l.p.slice(11)}`), el("br"), el("small", "", `${letisko(l.z)} → ${letisko(l.k)}`));
  P.append(el("span", "", eur(l.c)), el("br"), ...(l.pred && l.pred !== l.c ? [el("small", l.pred > l.c ? "dole" : "", `${l.pred > l.c ? "↓" : "↑"} predtým ${eur(l.pred)}`), el("br")] : []), el("small", "", AERO[l.a] || l.a)); r.append(L, P); return r;
}
function telo(x) {
  const f = document.createDocumentFragment(), v = [];
  if (x.ine) v.push(`Odlet z ${x.t.z}, ale návrat do ${x.s.k}.`);
  if (x.ineTam) v.push(`Späť sa letí z iného letiska: ${letisko(x.s.z)}.`);
  const noc = t => t.slice(11) > "23:00" || t.slice(11) < "05:00";
  if ((!+S.auto && (x.t.o.slice(11) < "06:30" || noc(x.s.p))) || noc(x.t.p)) v.push("Let je skoro ráno alebo v noci: overte si, či ide verejná doprava. Taxík cenu zvýši.");
  if (x.t.a !== x.s.a) v.push("Dve aerolínie = dve samostatné letenky.");
  if (v.length) f.append(el("p", "vystraha", v.join(" ")));
  if (S.bat && +S.batcena) f.append(el("p", "meta", `V cene je odhad batožiny ${eur(2 * S.batcena)} na osobu.`));
  f.append(let_(x.t), let_(x.s), kupit(x)); if (S.typ === "plan") f.append(kontrola(x)); else { const d = el("details", "dalsie"); d.append(el("summary", "", "Je to dobrá cena?")); d.open = OVER.has(idV(x)); const n = () => { if (d.open && d.children.length < 2) d.append(kontrola(x)); }; d.addEventListener("toggle", n); n(); f.append(d); } return f;
}
const meta = x => [x.noci ? `${sklon(x.noci + 1, "deň", "dni", "dní")} (${sklon(x.noci, "noc", "noci", "nocí")})` : "jeden deň", `${Math.floor(x.hodin)} h na mieste`, x.volno ? sklon(x.volno, "deň voľna", "dni voľna", "dní voľna") : "bez voľna"].join(" · ");
function cena(x) { const c = el("div", "cena", eur(x.cena)); c.append(el("small", "", S.osob > 1 ? `na osobu · spolu ${eur(x.cena * S.osob)}` : "na osobu")); return c; }

function karta(g) {
  const x = g[0], k = el("article", "karta" + (x.cena <= D.limit[S.typ === "den" ? "den" : "vikend"] ? " tip" : "")), v = el("div", "vrch");
  const vp = el("div", "vp"); vp.append(cena(x), hviezda(x)); v.append(el("h2", "", x.m), vp); k.append(v, el("p", "meta", meta(x)));
  k.append(rozpis(x, spolu(x)));
  k.append(telo(x));
  if (g.length > 1) {
    const d = el("details", "dalsie"); d.append(el("summary", "", `Ďalšie kombinácie (${g.length - 1})`));
    d.addEventListener("toggle", () => {
      if (!d.open || d.children.length > 1) return;
      for (const y of g.slice(1)) { const o = el("div", "kombi"), h = el("div", "vrch"); h.append(el("span", "meta", meta(y)), cena(y)); o.append(h, telo(y)); d.append(o); }
    }); k.append(d);
  }
  return k;
}
function vysledky() {
  const q = bez(S.hladaj.trim());
  const v = J.kombinuj(D, { typ: S.typ === "viac" && S.kedy.length === 1 ? S.kedy[0] : S.typ, odkial: S.odkial.length ? S.odkial : null, aerolinie: S.aerolinie.length ? S.aerolinie : null, noci: S.typ === "viac" && S.dlzka.length ? S.dlzka.map(Number) : null, dniOdletu: S.typ === "viac" && S.odlet.length ? S.odlet.map(Number) : null,
    batozina: S.bat ? +S.batcena || 0 : 0, ineLetisko: S.ine, od: new Date().toLocaleDateString("sv") })
    .filter(x => (S.max === "" || x.cena <= +S.max) && (S.volno === "" || x.volno <= +S.volno) && (!q || bez([x.m, x.t.k, x.s.z, D.letiska[x.t.k]?.n].join(" ")).includes(q)));
  const g = J.zoskup(v);
  if (S.zorad === "spolu") { const c = new Map(g.map(y => [y, S.typ === "den" ? skutocna(y[0]).suma : spolu(y[0])?.suma ?? Infinity])); g.sort((a, b) => c.get(a) - c.get(b) || a[0].cena - b[0].cena); }
  if (S.zorad === "datum") g.sort((a, b) => (a[0].t.o < b[0].t.o ? -1 : 1));
  if (S.zorad === "hodin") g.sort((a, b) => b[0].hodin - a[0].hodin);
  return NAV.length ? J.navstivene(g, NAV, S.navrezim) : g;
}
function kresli() {
  if (!D) return;
  try { localStorage.setItem("letenky", JSON.stringify(S)); } catch {}
  document.querySelectorAll("[data-typ]").forEach(b => b.setAttribute("aria-selected", b.dataset.typ === S.typ));
  $("byt").hidden = S.typ !== "byt"; $("lety").hidden = !["den", "viac"].includes(S.typ); $("ulo").hidden = S.typ !== "ulo";
  $("plan").hidden = S.typ !== "plan"; if (S.typ === "plan") return planuj();
  if (S.typ === "ulo") return ulozene();
  if (S.typ === "byt") return byt();
  document.querySelectorAll(".vik").forEach(e => e.hidden = S.typ === "den"); $("batpole").hidden = !S.bat;
  for (const id of ["odkial", "aerolinie", "kedy", "dlzka", "odlet"]) for (const b of $(id).children) b.setAttribute("aria-pressed", S[id].includes(b.dataset.v));
  const n = [S.odkial.length, S.aerolinie.length, S.hladaj, S.max !== "", S.volno !== "", S.bat, S.ine].filter(Boolean).length;
  $("suhrn").textContent = [n ? sklon(n, "filter", "filtre", "filtrov") : "", sklon(+S.osob, "osoba", "osoby", "osôb")].filter(Boolean).join(" · ");
  const g = kalendar(vysledky()); $("pocet").textContent = sklon(g.length, "výlet", "výlety", "výletov");
  $("top").hidden = S.typ !== "viac" || S.pohlad !== "zoznam"; if (!$("top").hidden) najlepsie(g);
  const pr = S.pohlad === "prek"; $("prek").hidden = !pr; $("zoznam").hidden = pr; if (pr) { prekvapenie(); $("viac").hidden = true; return; }
  $("zoznam").replaceChildren(...(g.length ? g.slice(0, ukaz).map(karta) : [el("p", "nic", "Nič nevyhovuje. Skúste zrušiť niektorý filter.")]));
  $("viac").hidden = g.length <= ukaz;
}
function formular() {
  const cipy = (id, v) => $(id).replaceChildren(...v.map(([k, t]) => { const b = el("button", "", t); b.type = "button"; b.dataset.v = k;
    b.onclick = () => { S[id] = S[id].includes(k) ? S[id].filter(x => x !== k) : [...S[id], k]; ukaz = 30; kresli(); }; return b; }));
  const a = [...new Set(D.lety.map(l => l.a))];
  S.aerolinie = S.aerolinie.filter(x => a.includes(x)); S.odkial = S.odkial.filter(x => D.domov.includes(x));
  cipy("odkial", D.domov.map(k => [k, { BTS: "Bratislava", VIE: "Viedeň" }[k] || k])); cipy("aerolinie", a.map(k => [k, AERO[k] || k]));
  cipy("kedy", [["vikend", "Víkend"], ["tyzden", "Cez týždeň"]]);
  cipy("dlzka", [1, 2, 3, 4].map(n => [String(n), sklon(n + 1, "deň", "dni", "dní")]));
  cipy("odlet", [1, 2, 3, 4, 5, 6, 0].map(n => [String(n), DNI[n]]));
  $("auto").value = +S.auto;
  const pole = (o, k, t) => { const l = el("label", "pole"), i = el("input"); l.append(el("span", "n", t), i); i.type = "number"; i.inputMode = "decimal"; i.min = 0; i.value = S[o][k]; i.placeholder = "zadajte"; i.oninput = () => { S[o] = { ...S[o], [k]: i.value }; clearTimeout(cakaj); cakaj = setTimeout(kresli, 200); }; return l; };
  $("dopr").replaceChildren(...D.domov.flatMap(k => { const m = { BTS: "Bratislava", VIE: "Viedeň" }[k] || k; return +S.auto ? [pole("park", k, `${m}: parkovanie €/deň`), pole("palivo", k, `${m}: palivo tam aj späť €`)] : [pole("bus", k, `${m}: € na osobu a cestu`)]; }));
  for (const id of ["hladaj", "osob", "max", "volno", "bat", "batcena", "zorad", ...BYT]) $(id).value = S[id];
  for (const id of ["ine", "bstorno", "bkupel"]) $(id).checked = S[id];
  $("bhviezdy").replaceChildren(...["3", "4", "5"].map(h => { const b = el("button", "", h + " ★"); b.type = "button"; b.dataset.v = h;
    b.onclick = () => { S.bhviezdy = S.bhviezdy.includes(h) ? S.bhviezdy.filter(x => x !== h) : [...S.bhviezdy, h]; kresli(); }; return b; }));
  $("mesta").replaceChildren(...[...new Set(Object.entries(D.letiska).filter(([k]) => !D.domov.includes(k)).map(([, l]) => l.m))].sort((a, b) => a.localeCompare(b, "sk")).map(m => { const o = el("option"); o.value = m; return o; }));
}
function stav() {
  const k = new Date(D.kedy), h = (Date.now() - k) / 36e5;
  $("stav").textContent = "Ceny z " + k.toLocaleString("sk", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  const zle = D.zdroje.filter(z => z.stav === "chyba"), p = [];
  if (h > 36) p.push(`Ceny sú staré ${Math.round(h / 24)} dni, denná kontrola asi nebeží.`);
  for (const z of zle) p.push(`${z.nazov}: posledná kontrola zlyhala${z.letov ? ", vidíte staršie ceny." : ", lety chýbajú."}`);
  $("pozor").hidden = !p.length; $("pozor").textContent = p.join(" ");
  $("pata").replaceChildren(el("p", "", "Zdroje: " + D.zdroje.map(z => `${z.nazov} (${z.letov} letov${z.stav === "ciastocne" ? `, časť cien je staršia${z.najstarsie ? " od " + new Date(z.najstarsie).toLocaleDateString("sk", { day: "numeric", month: "numeric" }) : ""}` : ""})`).join(", ") + "."),
    el("p", "", "Len priame lety. „asi“ pri prílete znamená odhad. Cena batožiny je odhad, aerolínie ju menia podľa letu. Konečnú cenu a časy si overte pri kúpe."),
    el("p", "", "Pri dvoch samostatných letenkách vám pri zrušení jedného letu druhú nemusia preplatiť."));
}
function nacitaj() {
  $("stav").textContent = "Načítavam…";
  const s = document.createElement("script"); s.src = "data.js?t=" + Date.now();
  s.onload = () => { const d = window.DATA; D = { ...d, lety: d.lety.map(([a, z, k, o, p, c, e, pred]) => ({ a, z, k, o, p, c, e, pred })) }; BEZNE = J.bezne(D); sleduj(); zdroje(); stav(); formular(); navForm(); kresli(); s.remove(); if (S.typ === "byt" && !vylet) $("bform").open = true; zOdkazu(); };
  s.onerror = () => { s.remove(); if (D) stav(); else $("stav").textContent = "Ceny sa nepodarilo načítať. Skontrolujte internet a skúste ↻."; };
  document.head.append(s);
  skript("historia.js", () => { HIST = window.HISTORIA || {}; });
  skript("ceny.js", () => { CENY = window.CENY; zdroje(); kresli(); });
}
document.querySelectorAll("[data-typ]").forEach(b => b.onclick = () => { if (S.typ === "plan") hash(""); S.typ = b.dataset.typ; ukaz = 30; kresli(); scrollTo(0, 0); });
let cakaj; for (const id of ["hladaj", "osob", "max", "volno", "batcena", "bat", "zorad"]) $(id).addEventListener("input", () => {
  S[id] = id === "bat" ? +$(id).value : $(id).value;
  if (id === "osob") S.osob = Math.min(9, Math.max(1, Math.floor(+$(id).value) || 1));
  if (id === "bat") $("batcena").value = S.batcena = BAT[S.bat];
  ukaz = 30; clearTimeout(cakaj); cakaj = setTimeout(kresli, 150);
});
for (const id of BYT) $(id).addEventListener("input", () => { S[id] = $(id).value; if (["bmesto", "bod", "bdo"].includes(id)) { vylet = null; vybrany = null; } ukazH = 8; kresli(); });
for (const id of ["bstorno", "bkupel"]) $(id).onchange = () => { S[id] = $(id).checked; kresli(); };
for (const b of $("pohlad").children) b.onclick = () => { S.pohlad = b.dataset.p; kalD = null; TIPY = []; kresli(); };
$("auto").onchange = () => { S.auto = +$("auto").value; formular(); kresli(); };
$("ine").onchange = () => { S.ine = $("ine").checked; kresli(); };
$("reset").onclick = () => { S = { ...S, ...Object.fromEntries(["odkial", "aerolinie", "hladaj", "max", "volno", "bat", "batcena", "ine", "kedy", "dlzka", "odlet"].map(k => [k, ZAKLAD[k]])) }; formular(); kresli(); };
$("viac").onclick = () => { ukaz += 30; kresli(); }; $("obnov").onclick = nacitaj;
addEventListener("hashchange", zOdkazu);
document.addEventListener("visibilitychange", () => { if (!document.hidden && D && Date.now() - new Date(D.kedy) > 12 * 36e5) nacitaj(); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
nacitaj();
