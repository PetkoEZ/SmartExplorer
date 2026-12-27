"use strict";
/* Pamäť appky a zdieľanie: naposledy prezreté výlety, posledné hľadania, porovnanie hotelov, odkaz a obrázok do správy.
   História je len v tomto zariadení: neposiela sa do účtu ani do zdieľaných odkazov a dá sa vymazať. */
const PAM = { v: [], h: [], ...(() => { try { const p = JSON.parse(localStorage.getItem("letenky-historia") || "{}"); return { v: Array.isArray(p.v) ? p.v.filter(y => typeof y === "string") : [], h: Array.isArray(p.h) ? p.h.filter(y => y && typeof y === "object") : [] }; } catch { return {}; } })() };
const pamUloz = () => { try { localStorage.setItem("letenky-historia", JSON.stringify(PAM)); } catch {} };
const pamVymaz = () => { PAM.v = []; PAM.h = []; try { localStorage.removeItem("letenky-historia"); } catch {} kresli(); };
function pamVylet(x, hotel) {
  const id = idV(x), z = J.zabal(x, 1, hotel); if (PAM.v[0] === z) return;
  PAM.v = [z, ...PAM.v.filter(y => { const o = J.rozbal(y); return o && idV(o.x) !== id; })].slice(0, 12); pamUloz();
}
/* Hľadanie = filtre odlišné od predvolených. Počet osôb ani batožina doň nepatria, tie platia pre celú appku. */
const PAMK = ["odkial", "aerolinie", "hladaj", "max", "volno", "kedy", "dlzka", "odlet", "nalada", "casOd", "casDo", "ine", "od", "do", "vecer"], PAMB = ["bmesto", "bod", "bdo"];
function pamPridaj(z) { const id = JSON.stringify(z); if (JSON.stringify(PAM.h[0]) === id) return; PAM.h = [z, ...PAM.h.filter(y => JSON.stringify(y) !== id)].slice(0, 10); pamUloz(); }
function pamHladanie() {
  if (!["den", "viac", "dve"].includes(S.typ)) return; const z = { typ: S.typ };
  for (const k of PAMK) if (k !== "vecer" && JSON.stringify(S[k]) !== JSON.stringify(ZAKLAD[k])) z[k] = S[k]; if (z.od && S.vecer) z.vecer = true;
  if (Object.keys(z).length > 1) pamPridaj(z);
}
/* Mesto a dátumy hotela alebo vlastná cesta sa zapíšu, až keď ich človek pár sekúnd nemení. */
let pamCas; const pamNeskor = z => { clearTimeout(pamCas); pamCas = setTimeout(() => pamPridaj(z), 2500); };
const pamHotel = () => pamNeskor({ typ: "byt", ...Object.fromEntries(PAMB.map(k => [k, S[k]])) }), pamCesta = z => pamNeskor({ typ: "trip", cesta: z.map(y => ({ m: y.m, n: y.n, ...(y.cim ? { cim: y.cim } : {}) })) });
function pamPopis(z) {
  if (z.typ === "trip") return z.cesta.map(y => J.mn(y.m)).join(" → "); if (z.typ === "byt") return `${J.mn(z.bmesto)}, ${datum(z.bod)} – ${datum(z.bdo)}`;
  return [z.hladaj || NALADY.find(y => y[0] === z.nalada)?.[2] || T("Hocikam"), { den: T("1 deň"), viac: T("Viac dní"), dve: T("2 mestá") }[z.typ], z.od && z.do ? `${datum(z.od)} – ${datum(z.do)}` : z.od ? T`od ${datum(z.od)}` : z.do ? T`do ${datum(z.do)}` : "", ...(z.odkial || []).map(k => J.mn(J.DOMACE[k]?.n || k)), ...(z.kedy || []).map(k => (k === "vikend" ? T("Víkend") : T("Cez týždeň"))), z.dlzka?.length ? z.dlzka.map(n => +n + 1).sort().join(", ") + " " + T("dní") : "", ...(z.odlet || []).map(n => DNI[n]), z.max ? T`do ${z.max} €` : "", ...(z.aerolinie || []).map(a => AERO[a] || a), z.casOd ? T`odlet od ${z.casOd}` : "", z.casDo ? T`doma do ${z.casDo}` : "", z.volno !== undefined ? T`voľno najviac ${z.volno}` : ""].filter(Boolean).join(" · ");
}
const pamPlati = z => { const d = dnesD(); try { return z.typ === "byt" ? !!z.bmesto && z.bod >= d && !!pamPopis(z) : z.typ === "trip" ? z.cesta.length > 0 && z.cesta.every(y => typeof y.m === "string") : ["den", "viac", "dve"].includes(z.typ) && !((z.do || z.od) < d) && !!pamPopis(z); } catch { return false; } }, pamHladania = () => PAM.h.filter(pamPlati);
function pamOtvor(z) {
  if ($("filtre").open) $("filtre").close(); if ($("panel").open) $("panel").close(); histDalej(z.typ === "byt" ? "byt" : "vyl");
  if (z.typ === "byt") { vylet = null; vybrany = null; navratV = null; for (const k of PAMB) S[k] = z[k]; S.typ = "byt"; $("bform").open = false; }
  else if (z.typ === "trip") { S.cesta = z.cesta.map(y => ({ ...y })); TRV.vyb = ""; S.typ = "trip"; S.pohlad = "zoznam"; }
  else { for (const k of PAMK) S[k] = structuredClone(z[k] ?? ZAKLAD[k]); S.typ = z.typ; S.pohlad = "zoznam"; ukaz = 30; }
  pamPridaj(z); formular(); kresli(); scrollTo(0, 0);
}
function pamKarta() {
  const O = [], d = dnesD(), v = PAM.v.map(y => J.rozbal(y)).filter(o => o && o.x.t.o.slice(0, 10) >= d && D.letiska[o.x.t.k]).slice(0, 10), h = pamHladania().slice(0, 6); if (!v.length && !h.length) return O;
  O.push(el("h2", "odd", T("Naposledy")));
  if (v.length) { const w = el("div", "naposl"); w.setAttribute("role", "group"); w.setAttribute("aria-label", T("Prezreté výlety")); for (const o of v) { const n = J.najdi(D, o.x), x = n ? { ...o.x, t: n.t, s: n.s, cena: n.cena } : o.x, b = tlac("", () => kPlanu(x, o.hotel, !n)), f = el("span", "nf"), i = fotka(x.m), t = el("span", "nt"); if (i) f.append(i); t.append(el("b", "", nazovV(x)), el("small", "", termin(x)), el("small", n ? "" : "hore", n ? T`letenky ${Math.round(letenky(x) * S.osob)} €` : T("už nie je v ponuke"))); b.append(f, t); w.append(b); } O.push(w); }
  const k = el("section", "karta hladk"); if (h.length) { k.append(el("h3", "", T("Posledné hľadania"))); for (const z of h) { const b = tlac("", () => pamOtvor(z), "okno"); b.append(ik({ byt: "hotel", trip: "mapa" }[z.typ] || "lup"), el("span", "hlp", pamPopis(z)), ik("dalej")); k.append(b); } }
  const r = el("div", "kup"); r.append(tlac(T("Vymazať históriu"), pamVymaz, "", "x")); k.append(el("p", "meta", T("História je len v tomto zariadení.")), r); O.push(k); return O;
}
/* Posledné hľadania hneď hore vo filtroch. */
function pamFiltre() {
  let w = $("pamf"); if (!w) { w = el("div", "pole"); w.id = "pamf"; $("filtre").querySelector(".pt").prepend(w); } const h = pamHladania().filter(z => !["byt", "trip"].includes(z.typ)).slice(0, 4), c = el("div", "pamc"); w.hidden = !h.length;
  for (const z of h) c.append(tlac(pamPopis(z), () => pamOtvor(z), "", "cas")); w.replaceChildren(el("span", "n", T("Posledné hľadania")), c);
}
$("filtre").addEventListener("close", () => { if (D) pamHladanie(); });
/* ---------- porovnanie hotelov ---------- */
let hotVymena = "", HOTP = {}; try { HOTP = JSON.parse(localStorage.getItem("letenky-hotely") || "{}") || {}; } catch {}
const hotVyb = m => (Array.isArray(HOTP[m]) ? HOTP[m] : []);
function hotPrepni(m, k) { const l = hotVyb(m); hotVymena = !l.includes(k) && l.length > 2 ? m : ""; const n = l.includes(k) ? l.filter(y => y !== k) : [...l, k].slice(-3), { [m]: _, ...z } = HOTP; HOTP = Object.fromEntries([...Object.entries(z).slice(-11), ...(n.length ? [[m, n]] : [])]); try { localStorage.setItem("letenky-hotely", JSON.stringify(HOTP)); } catch {} kresli(); }
const hotTlac = (m, h) => { const a = hotVyb(m).includes(h.k), b = kruh("vaha", a ? T`${h.n}: zrušiť porovnanie` : T`Porovnať ${h.n}`, () => { hotPrepni(m, h.k); if (!a && hotVyb(m).length > 1) $("hotcmp")?.scrollIntoView({ block: "center", behavior: bezPohybu() ? "auto" : "smooth" }); }, "hcb"); b.setAttribute("aria-pressed", a); return b; };
/* L = všetky hotely mesta s cenou a vzdialenosťou, ponuka = odkaz na predajcu, vyber = zvolenie hotela k výletu */
function hotPorovnaj(m, L, ostrov, ponuka, vyb, vyber) {
  const R = hotVyb(m).map(k => L.find(h => h.k === k)).filter(Boolean); if (!R.length) return null;
  const k = el("section", "karta"), z = el("div", "vrch"); k.id = "hotcmp"; z.append(el("h2", "", T("Porovnanie hotelov")), kruh("x", T("Zavrieť porovnanie"), () => { const { [m]: _, ...q } = HOTP; HOTP = q; try { localStorage.setItem("letenky-hotely", JSON.stringify(HOTP)); } catch {} kresli(); })); k.append(z);
  if (R.length < 2) { k.append(el("p", "", R[0].n), el("p", "meta", T("Vyberte ešte jeden hotel."))); return k; }
  if (hotVymena === m) k.append(el("p", "meta", T("Vedľa seba sa zmestia najviac tri, najstarší výber sme vymenili.")));
  const w = el("div", "cmpw"), t = el("table", "cmp"), th = el("thead"), tb = el("tbody"), hl = el("tr"); w.tabIndex = 0; hl.append(el("td")); for (const h of R) { const q = el("th", "", h.n); q.scope = "col"; hl.append(q); } th.append(hl); t.append(th, tb); w.append(t);
  const rad = (n, f, hod, menej) => { const r = el("tr"), q = el("th", "", n), c = hod ? R.map(hod) : [], naj = c.length && c.every(y => y != null) && new Set(c).size > 1 ? Math[menej ? "min" : "max"](...c) : null; q.scope = "row"; r.append(q); R.forEach((h, i) => { const a = naj != null && c[i] === naj, y = f(h), d = el("td", a ? "naj" : ""); if (a) d.append("✓ "); d.append(typeof y === "string" ? mena(y) : y); r.append(d); }); tb.append(r); };
  if (R.some(h => h.suma)) rad(T("Cena spolu"), h => (h.suma ? T`asi ${h.suma} €` : T("neznáma")), h => h.suma || null, true);
  rad(T("Hodnotenie"), h => hodn(h.r), h => h.r); rad(T("Recenzie"), h => String(h.c), h => h.c); if (!ostrov) rad(T("Od centra"), h => kmt(h.km), h => Math.round(h.km * 10), true);
  rad(T("Druh"), h => `${DRUH[h.d]}${h.s ? ` ${h.s} ★` : ""}`); rad(T("Raňajky"), h => (h.b ? T("ponúka") : T("neuvedené")));
  rad(T("Ponuka"), ponuka); if (vyber) rad(T("K výletu"), h => { const b = tlac(h.k === vyb ? T("Vybraný") : T("Vybrať"), () => vyber(h.k), "cmpb"); b.setAttribute("aria-pressed", h.k === vyb); return b; });
  k.append(w); return k;
}
/* Cena konkrétneho hotela k výletu; bez voľby alebo pri dvoch mestách najlacnejší vyhovujúci. */
function hotelX(x, k) { if (!x.noci) return null; if (!k || druhe(x)) return spolu(x); const c = CENY?.v[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")]?.find(y => y[0] === k); return c ? { h: { n: c[1], r: c[3], k }, hotel: J.pobyt(izbaCena(c), J.hotelNoci(x), 1, CENY.dane) } : null; }
/* ---------- odkazy ---------- */
/* Odkaz z mesta, ku ktorému máme fotku, ukáže v správe jeho náhľad. Stránka mesta hneď otvorí appku. */
const odkazApp = (h, m) => APPKA + (m && window.FOTKY?.[m] ? `m/${JAZ === "en" ? "en/" : ""}${J.slug(m)}.html` : "") + h;
/* Správy niekedy pridajú za odkaz bodku či zátvorku alebo znaky zakódujú. */
const cistyHash = () => { let h = location.hash; try { h = decodeURIComponent(h); } catch {} return (h.match(/^#[a-z]=[\w.-]+/)?.[0] || h).replace(/[^\w=-]+$/, ""); };
let odkazZly = ""; const zlyOdkaz = t => { odkazZly = t; stav(); };
function prijmiCestu(t) {
  const o = J.cestaZOdkazu(t), znam = new Set(Object.values(D.letiska).map(l => l.m)); if (!o || !o.z.every(y => znam.has(y.m))) return false;
  const moja = zast(); if (moja.length) pamPridaj({ typ: "trip", cesta: moja.map(y => ({ ...y })) }); S.cesta = o.z; TRV.vyb = o.vyb; TRV.odkaz = { m: o.z.map(y => y.m).join(), osob: o.osob, kde: o.kde }; S.typ = "trip"; S.pohlad = "zoznam"; return true;
}
/* Odkaz počítaný pre viac ľudí: prijímateľ má ďalej jednu osobu, ale vie o tom a prepne jedným ťuknutím. */
function osobyOdkazu(n, d = []) {
  if (d.length) {
    const sed = d.filter(v => v >= 2).length, dosp = Math.max(1, n - sed); if (n === +S.osob && d.join() === detiOdkaz().join()) return null; const k = el("p", "vystraha zosob"), kto = `${sklon(dosp, T("dospelý"), T("dospelí"), T("dospelých"))} + ${sklon(d.length, T("dieťa"), T("deti"), T("detí"))}`;
    k.append(el("span", "", T`Cena v odkaze bola počítaná pre: ${kto}. Presný vek detí odkaz neprenáša, upravte si ho.`), tlac(T("Zobraziť pre rovnakých cestujúcich"), () => { S.deti = []; S.osob = dosp; detiZmena(d); })); return k;
  }
  if (!(n > 1) || n === S.osob) return null; const k = el("p", "vystraha zosob"); k.append(el("span", "", T`Cena v odkaze bola počítaná pre viac osôb (${n}).`), tlac(T`Zobraziť pre ${n}`, () => { S.osob = S.bosob = Math.max(n, 1 + detiSed().length); S.bizby = izieb(); formular(); kresli(); })); return k;
}
/* Prijatá cesta: pre koľkých a odkiaľ ju odosielateľ počítal, ak to príjemca má inak. */
function cestaOdkazu(z) {
  const o = TRV.odkaz; if (!o || o.m !== z.map(y => y.m).join()) return []; const O = [], q = osobyOdkazu(o.osob); if (q) O.push(q);
  if (o.kde && J.DOMACE[o.kde] && !D.domov.includes(o.kde)) { const k = el("p", "vystraha zosob"); k.append(el("span", "", T`Cesta v odkaze bola počítaná z letiska ${J.mn(J.DOMACE[o.kde].n)}, ktoré nemáte medzi svojimi.`), tlac(T("Pridať letisko"), () => { zmenLetiska([...(S.letiska || J.PREDVOLENE), o.kde]); kresli(); })); O.push(k); } return O;
}
/* ---------- zdieľanie ---------- */
/* o = {nadpis, riadky, hash, mesto, obr}; obr() nakreslí obrázok. V správe je len to, čo človek vidí na obrazovke, nič o ňom. */
function zdielPanel(o) {
  const u = odkazApp(o.hash, o.mesto), text = [o.nadpis, ...o.riadky].join("\n"), url0 = { u: "" }, sys = !!navigator.share; let subor = null, stavO = o.obr ? "caka" : "", nahlad = null;
  const skop = async (b, co) => { try { await navigator.clipboard.writeText(co); b.lastChild.textContent = T("Skopírované ✓"); } catch { const i = el("input", "odkaz"); i.readOnly = true; i.value = co; b.replaceWith(i); i.select(); } };
  const posun = d => navigator.share(d).then(() => true, e => e.name === "AbortError");
  panel(T("Zdieľať"), () => {
    const O = [el("p", "sprava", text)], w = el("div", "kup stlpec zdk"), wa = ext("WhatsApp", "https://wa.me/?text=" + encodeURIComponent(text + "\n" + u), "slabe"); wa.prepend(ik("sprava"));
    if (sys) w.append(tlac(T("Messenger a iné appky"), async e => { const b = e.currentTarget; if (!await posun({ title: o.nadpis, text, url: u })) skop(b, text + "\n" + u); }, "hl", "zdiel"));
    w.append(wa, tlac(el("span", "", T("Kopírovať odkaz")), e => skop(e.currentTarget, u), "", "odkaz")); if (o.tlac) w.append(tlac(T("Uložiť ako PDF alebo vytlačiť"), tlacPlan, "", "tlac")); O.push(w);
    if (o.obr) {
      O.push(el("h3", "", T("Obrázok do správy"))); if (nahlad) O.push(nahlad); else O.push(el("p", "meta", stavO === "zle" ? T("Obrázok sa nepodarilo vytvoriť.") : T("Kreslím obrázok…")));
      if (subor) { const q = el("div", "kup"); if (navigator.canShare?.({ files: [subor] })) q.append(tlac(T("Poslať obrázok"), async e => { const b = e.currentTarget; if (!await posun({ files: [subor], text: text + "\n" + u })) b.lastChild.textContent = T("Nepodarilo sa odoslať"); }, "", "zdiel")); if (!window.OBCHOD) { const a = el("a", "slabe", T("Uložiť obrázok")); a.href = url0.u; a.download = subor.name; q.append(a); } O.push(q); }
    } return O;
  });
  if (!o.obr) return; const moj = PANEL; $("panel").addEventListener("close", () => { if (url0.u) URL.revokeObjectURL(url0.u); }, { once: true });
  o.obr().then(b => { if (PANEL !== moj) return; subor = new File([b], `${J.slug(o.mesto)}.jpg`, { type: "image/jpeg" }); url0.u = URL.createObjectURL(b); nahlad = el("img", "zdobr"); nahlad.src = url0.u; nahlad.alt = text; }, () => { stavO = "zle"; }).finally(() => { if (PANEL === moj && $("panel").open) $("panelt").replaceChildren(...moj()); });
}
/* Obrázok 1080 × 1350: fotka, mesto, termín a cena. Autor fotky musí byť na obrázku. */
async function obrazokVyletu({ mesto, nadpis, riadky, cena, malym }) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), F = '-apple-system,"Segoe UI",system-ui,sans-serif', fo = window.FOTKY?.[mesto], i = fotka(mesto); c.width = 1080; c.height = 1350;
  const l = g.createLinearGradient(0, 0, 1080, 1350); l.addColorStop(0, "#3555c8"); l.addColorStop(1, "#d2361c"); g.fillStyle = l; g.fillRect(0, 0, 1080, 1350); let mam = false;
  if (i) try { i.loading = "eager"; await i.decode(); const m = Math.max(1080 / i.naturalWidth, 1350 / i.naturalHeight), a = i.naturalWidth * m, b = i.naturalHeight * m; g.drawImage(i, (1080 - a) / 2, (1350 - b) / 2, a, b); mam = true; } catch {}
  const t = g.createLinearGradient(0, 520, 0, 1350); t.addColorStop(0, "#070c1600"); t.addColorStop(0.5, "#070c16b8"); t.addColorStop(1, "#070c16f2"); g.fillStyle = t; g.fillRect(0, 520, 1080, 830); g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  const pis = (s, y, v, rez) => { let q = v; do g.font = `${rez} ${q}px ${F}`; while (g.measureText(s).width > 960 && (q -= 2) > 18); g.fillText(s, 60, y); };
  let y = 1350 - 70; if (mam) { pis(T`Foto: ${fo[0]}, ${fo[1]}, orezané, Wikimedia Commons`, 1318, 22, "400"); y -= 20; }
  pis(malym, y, 32, "400"); pis(mena(cena), y - 66, 84, "800"); y -= 176; for (const r of [...riadky].reverse()) { pis(mena(r), y, 42, "500"); y -= 58; } pis(nadpis, y - 14, 104, "800");
  return new Promise((ok, zle) => c.toBlob(b => (b ? ok(b) : zle(new Error("obrázok"))), "image/jpeg", 0.88));
}
const cenaZo = () => T`cena z ${datum(D.kedy)}, môže sa zmeniť`;
/* Zdieľanie výletu aj s vybraným hotelom. Pri kúpenom výlete sa zaplatená suma neposiela, pri lete mimo ponuky cenu nepoznáme. */
function zdielVylet() {
  const x = P.x, h0 = hotelX(x, P.hotel), h = h0?.h ? h0 : null, c = skutocna(x, h?.hotel || 0).suma, hotov = !!kupa(x) || !!P.chyba, cena = T`asi ${c} € ${pre()}`, nad = nazovV(x), riad = [termin(x) + odkial0(x), ...(h ? [T`Ubytovanie: ${h.h.n}`] : [])];
  zdielPanel({ nadpis: `${nad}, ${termin(x)}`, riadky: hotov ? [] : [`${cena}${x.noci && !h ? T(", bez hotela") : ""} (${T("letenky")} ${Math.round(letenky(x) * S.osob)} €), ${cenaZo()}`, ...(h ? [T`Ubytovanie: ${h.h.n}`] : [])].map(mena), hash: "#v=" + J.zabal(x, S.osob, P.hotel || (!druhe(x) && h?.h?.k), P.vyn, detiOdkaz(), prgExtra()) + ".p", tlac: mozeTlacit(), mesto: x.m,
    obr: hotov ? null : () => obrazokVyletu({ mesto: x.m, nadpis: nad, riadky: riad, cena, malym: (x.noci && !h ? T("letenky a doprava, bez hotela") : x.noci ? T("letenky, doprava aj hotel") : T("letenky aj doprava")) + " · " + cenaZo() }) });
}
/* Vlastná cesta: v odkaze sú len mestá, počty nocí, vybraný termín, počet miest v lietadle a letisko odletu. Ceny si appka príjemcu vypočíta z jeho letísk. */
function zdielCestu(z, x) {
  const nad = z.map(y => J.mn(y.m)).join(" → "), ter = `${den(x.t.o)} – ${den(x.s.o)}`, cena = T`asi ${x.suma} € ${pre()}`;
  zdielPanel({ nadpis: nad, riadky: [ter, mena(`${cena}, ${cenaZo()}`)], hash: "#c=" + J.cestaDoOdkazu(z, x.t.o + x.s.o, +S.osob, x.t.z), mesto: z[0].m, obr: () => obrazokVyletu({ mesto: z[0].m, nadpis: nad, riadky: [ter, z.map(y => sklon(y.n, T("noc"), T("noci"), T("nocí"))).join(" + ")], cena, malym: cenaZo() }) });
}
