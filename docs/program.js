"use strict";
/* Úpravy programu: vlastné miesta, poradie, presun medzi dňami, výmena dní a hotely pre výlet do dvoch miest.
   P.vyn = vynechané z návrhu, P.dni = vlastné poradie [[id, id@minúta pri pevnom čase, alebo [názov, minúta, dĺžka, y, x]]] alebo null (platí návrh), P.hot = [hotel v 1. meste, v 2. meste]. */
const PRG = (J => {
  const pevny = q => q.match(/^(.+)@(\d{1,4})$/), kluc = q => (typeof q === "string" ? pevny(q)?.[1] ?? q : "+" + q[0]), id = p => (p.vl ? "+" + p.n : p.q || p.n), polozka = p => (p.vl ? [p.n, p.cas ?? -1, p.trv, ...(p.y != null ? [p.y, p.x] : [])] : (p.q || p.n) + (p.cas != null ? "@" + p.cas : ""));
  const miesto = (q, M) => (typeof q === "string" ? (k => { const p = (M?.pamiatky || []).find(y => (y.q || y.n) === k), c = pevny(q); return p && c ? { ...p, cas: +c[2] } : p; })(kluc(q)) : { n: q[0], vl: 1, trv: q[2], ...(q[1] >= 0 && { cas: q[1] }), ...(q[3] != null && { y: q[3], x: q[4] }) });
  const zPlanu = dni => dni.map(d => d.body.filter(b => b.p).map(b => polozka(b.p)));
  /* casti = [{x, zac, M, m}], vráti dni ako J.plan, navyše m (mesto), zac (odkiaľ sa vyráža) a i (poradie dňa). */
  function sklad(casti, { vyn = [], dni = null, dieta = null }) {
    const V = []; for (const c of casti) for (const d of dni ? J.dniPobytu(c.x, dieta) : J.plan(c.x, c.zac, c.M.pamiatky, vyn, dieta)) { d.i = V.length; if (c.m) d.m = c.m; d.zac = c.zac; if (dni) d.body = J.rozvrh(d, (dni[d.i] || []).map(q => miesto(q, c.M)).filter(Boolean), c.zac, dieta); V.push(d); }
    return V;
  }
  const kde = (dni, k) => { for (let i = 0; i < dni.length; i++) { const j = dni[i].findIndex(q => kluc(q) === k); if (j >= 0) return [i, j]; } return null; };
  const von = (dni, k) => dni.map(l => l.filter(q => kluc(q) !== k));
  const presun = (dni, k, i, j) => { const o = kde(dni, k); if (!o || !dni[i]) return dni; const q = dni[o[0]][o[1]], v = von(dni, k); v[i] = [...v[i].slice(0, j), q, ...v[i].slice(j)]; return v; };
  const vymen = (dni, a, b) => dni.map((l, i) => (i === a ? dni[b] : i === b ? dni[a] : l));
  /* O jedno miesto skôr alebo neskôr; na kraji dňa prejde do susedného dňa toho istého mesta. null = ďalej sa nedá. */
  function posun(dni, k, o, mesta) { const m = kde(dni, k); if (!m) return null; const [i, j] = m, n = j + o; if (n >= 0 && n < dni[i].length) return presun(dni, k, i, n); const s = i + o; return dni[s] && mesta[s] === mesta[i] ? presun(dni, k, s, o < 0 ? dni[s].length : 0) : null; }
  /* Nové miesto ide v daný deň tam, kde pridá najmenej cesty a nespôsobí problém. Pevný čas má prednosť, radšej nevyjde iné miesto. */
  function vloz(dni, i, q, d, M, dieta) {
    let n = null; for (let j = 0; j <= dni[i].length; j++) { const l = [...dni[i].slice(0, j), q, ...dni[i].slice(j)], b = J.rozvrh(d, l.map(y => miesto(y, M)).filter(Boolean), d.zac, dieta), c = b.reduce((a, y) => a + (y.poz ? (y.p?.cas != null ? 20000 : 1000) : 0) + (y.cesta || 0), (b.at(-1)?.do || 0) / 10); if (!n || c < n.c) n = { c, l }; }
    return dni.map((l, k) => (k === i ? n.l : l));
  }
  /* Pevný čas miesta (c < 0 = bez neho). Miesto sa v dni posunie tam, kde čas vychádza najlepšie. */
  function cas(dni, k, c, d, M, dieta) { const o = kde(dni, k); if (!o) return null; const q = dni[o[0]][o[1]], n = typeof q === "string" ? k + (c >= 0 ? "@" + c : "") : [q[0], c, ...q.slice(2)]; return vloz(von(dni, k), o[0], n, d, M, dieta); }
  return { cas, kluc, id, polozka, miesto, zPlanu, sklad, kde, von, presun, vymen, posun, vloz };
})(typeof window !== "undefined" && window.Jadro ? window.Jadro : require("./jadro.js"));
if (typeof module !== "undefined") module.exports = PRG;

if (typeof document !== "undefined") {
  /* ---------- uloženie v zariadení ---------- */
  /* {id výletu: {v: vynechané, d: dni, h: hotely, k: kedy}}. Uložené výlety ostanú, z ostatných 20 posledných. */
  var PRGU = (() => { const o = {}; for (const [k, r] of Object.entries(zPamati("letenky-programy", {}))) { const y = prgCisti(r); if (y) o[k] = { ...y, k: +r.k || 0 }; } return o; })();
}
function prgCisti(r) { if (!r || typeof r !== "object") return null; const p = J.cistyProgram([r.d, r.h]), v = J.cisteVyn(r.v); return p || v.length ? { v, d: p?.dni || null, h: p?.hot || null } : null; }
function prgZapis() {
  const ine = Object.keys(PRGU).filter(k => !ULO.some(u => u.id === k) && !OKU.some(u => "o|" + u.id === k)).sort((a, b) => PRGU[b].k - PRGU[a].k); for (const k of ine.slice(20)) delete PRGU[k];
  try { localStorage.setItem("letenky-programy", JSON.stringify(PRGU)); return true; } catch { return false; }
}
const prgNacitaj = x => { const r = PRGU[idV(x)]; return { vyn: [...(r?.v || [])], dni: r?.d || null, hot: r?.h || null }; };
const prgExtra = () => (P.dni || P.hot ? { dni: P.dni, hot: P.hot } : null), prgOdkaz = (x = P.x) => "#v=" + J.zabal(x, S.osob, P.hotel, P.vyn, detiOdkaz(), prgExtra());
/* Pod čím sa program ukladá: okruh má vlastný kľúč, aby sa nepomiešal s výletom s rovnakými letmi. */
const prgId = () => P.okr || idV(P.x);
function prgUloz() { const k = prgId(), y = prgCisti({ v: P.vyn, d: P.dni, h: P.hot }); if (y) PRGU[k] = { ...y, k: Date.now() }; else delete PRGU[k]; const ok = prgZapis(); ucZmena(); return ok; }
/* Výlet z odkazu: úpravy z neho majú prednosť. Uložia sa, vlastné skoršie úpravy sa však neprepíšu, kým človek niečo nezmení. */
function prgZOdkazu(o, x) { const k = idV(x); if (!o.vyn.length && !o.pr) return prgNacitaj(x); const y = { vyn: o.vyn, dni: o.pr?.dni || null, hot: o.pr?.hot || null }; if (!PRGU[k]) { PRGU[k] = { v: y.vyn, d: y.dni, h: y.hot, k: Date.now() }; prgZapis(); ucZmena(); } return { ...y, vyn: [...y.vyn] }; }
/* Iný termín alebo čas: program ostane, ak má výlet rovnako dní; zatvorené miesta označí upozornenie. */
function prgTermin(stary, novy) { const r = PRGU[idV(novy)]; P.spatky = []; if (r) return Object.assign(P, prgNacitaj(novy)); const dni = y => Math.round((Date.parse(y.s.o.slice(0, 10)) - Date.parse(y.t.p.slice(0, 10))) / 864e5); if (dni(stary) !== dni(novy)) P.dni = null; if (J.kluc(stary) !== J.kluc(novy)) P.hot = null; if (P.vyn.length || P.dni || P.hot) prgUloz(); }
/* Účet: samostatná položka p|, staršia verzia appky ju nepozná a nechá tak. */
const prgPolozky = () => Object.fromEntries([...ULO.map(u => u.id), ...OKU.map(u => "o|" + u.id)].filter(k => PRGU[k]).map(k => { const r = PRGU[k]; return ["p|" + k, [r.v, r.d || 0, r.h || 0]]; }));
function prgPrijmi(id, v) { const y = Array.isArray(v) && prgCisti({ v: v[0], d: v[1], h: v[2] }); if (y) PRGU[id] = { ...y, k: Date.now() }; else delete PRGU[id]; prgZapis(); if (P?.x && prgId() === id) Object.assign(P, { vyn: [...(y?.v || [])], dni: y?.d || null, hot: y?.h || null, spatky: [] }); }

/* ---------- výpočet ---------- */
let prgPam = ["", null];
function prgDni(casti) {
  const dieta = vekPlanu(), k = JSON.stringify([casti.map(c => [c.x.t.p, c.x.s.o, c.x.t.k, c.x.s.z, c.zac.y ?? c.zac.lat, c.zac.x ?? c.zac.lon, c.M.uplne, c.M.pamiatky.length]), P.x.m, P.vyn, P.dni, dieta]);
  if (prgPam[0] !== k) prgPam = [k, PRG.sklad(casti, { vyn: P.vyn, dni: P.dni, dieta })]; P.casti = casti; return (P.PL = prgPam[1]);
}
const prgM = i => P.casti.find(c => !c.m || c.m === P.PL[i].m).M, prgMesto = i => P.PL[i].m || P.x.m, prgNazov = p => (p.vl ? p.n : pn(p)), prgBod = k => { for (const d of P.PL) { const b = d.body.find(y => y.p && PRG.id(y.p) === k); if (b) return { b, d }; } return null; };
const prgHlas = t => { let e = $("prghlas"); if (!e) { e = el("p", "prghlas"); e.id = "prghlas"; e.setAttribute("role", "status"); document.body.append(e); } e.textContent = ""; setTimeout(() => { e.textContent = t; }, 60); };
/* Každá zmena: zapamätá si predošlý stav, uloží a prekreslí. f dostane kópiu dní a vráti nové alebo null. */
function prgZmen(f, hlas) {
  const pred = { vyn: [...P.vyn], dni: P.dni }, nove = f(P.dni || PRG.zPlanu(P.PL)); if (!nove) return false;
  P.dni = nove; if (nove.some(l => l.length > 20) || prgOdkaz().length > 3800) { Object.assign(P, pred); prgHlas(T("Program je už plný, najprv niečo vynechajte.")); panel(T("Program je plný"), () => [el("p", "", T("Program je už plný, najprv niečo vynechajte."))]); return false; }
  (P.spatky ??= []).push(pred); P.spatky.splice(0, P.spatky.length - 20); prgPoZmene(hlas); return true;
}
function prgPoZmene(hlas) { const ok = prgUloz(); kresli(); if ($("panel").open && PANEL) { const n = mKluc(document.activeElement); $("panelt").replaceChildren(...PANEL()); mZameraj(n); } if (!ok) hlas = T("Zmena sa neuloží natrvalo, v prehliadači nie je miesto."); if (hlas) prgHlas(hlas); }
const prgPopis = k => { const y = prgBod(k); return y ? `${prgNazov(y.b.p)}: ${den(y.d.d)}, ${J.cas(y.b.od)}` : ""; };
function prgVynechaj(p) {
  const k = PRG.id(p); if (P.dni) return prgZmen(d => PRG.von(d, k), T`Vynechané: ${prgNazov(p)}`);
  (P.spatky ??= []).push({ vyn: [...P.vyn], dni: null }); P.vyn.push(k); prgPoZmene(T`Vynechané: ${prgNazov(p)}`);
}
function prgPosun(k, o) { const m = P.PL.map(d => d.m || ""); let ok = prgZmen(d => PRG.posun(d, k, o, m)); if (ok) prgHlas(prgPopis(k)); return ok; }

/* ---------- obrazovka ---------- */
const PRGP = b => ({ zatvorene: T("V tento deň je zatvorené."), zatvoria: T("Zatvoria skôr, ako to stihnete. Dajte to skôr alebo na iný deň."), neskoro: T`O ${J.cas(b.p.cas ?? 0)} to nestihnete, prídete asi o ${J.cas(b.od)}.`, vecer: T("Na toto už v ten deň nezostane čas."), cakanie: T`Otvárajú až o ${J.cas(b.od)}, dovtedy máte voľno.` })[b.poz];
const prgCesta = b => (b.p.y == null ? T("cesta asi 15 min") : `${b.pesi ? T("pešo") : T("dopravou")} ${b.cesta} min`);
/* Cieľ pre navigáciu: vlastné miesto nemusí mať polohu, hľadá sa podľa názvu. */
const prgCiel = (p, m) => (p.y != null ? p : { q: `${p.n}, ${m}`, n: p.n });
const prgMapa = (p, m) => "https://www.google.com/maps/search/?api=1&query=" + (p.vl ? encodeURIComponent(`${p.n}, ${m}`) : `${p.y},${p.x}`);
const prgPoz = b => (b.poz ? [el("small", "pozn", PRGP(b))] : b.p.cas != null && !b.p.vl ? [el("small", "pevny", T`Pevný čas ${J.cas(b.p.cas)}`)] : []);
const prgPrazdny = d => (d.koniec - d.od < 60 ? T("Na pamiatky nezostáva čas.") : P.dni || !prgM(d.i).pamiatky.length ? T("Zatiaľ tu nič nie je. Pridajte si miesto.") : T("Voľný deň: ďalšie známe pamiatky v okolí nemáme alebo sú zatvorené. Pridajte si vlastné miesto."));
/* Pás nad dňami, len keď je čo vrátiť. */
function prgLista() {
  const ma = P.dni || P.vyn.length, sp = P.spatky?.length; if (!ma && !sp) return P.PL.some(d => d.body.length) ? [el("p", "meta prgr", T("Ťuknite na bodky pri mieste a presuňte ho alebo vynechajte."))] : []; const k = el("div", "prgl"), w = el("div", "cipy");
  if (sp) w.append(tlac(T("Vrátiť zmenu"), () => { Object.assign(P, P.spatky.pop()); prgPoZmene(T("Zmena je vrátená.")); }, "", "znova"));
  if (ma) w.append(tlac(T("Pôvodný návrh"), () => { (P.spatky ??= []).push({ vyn: [...P.vyn], dni: P.dni }); P.vyn = []; P.dni = null; prgPoZmene(T("Program je zase podľa nášho návrhu.")); })); k.append(el("span", "meta", ma ? T("Program máte upravený.") : ""), w); return [k];
}
/* Tlačidlo pri mieste: ťuknutie otvorí možnosti, ťahanie presúva, šípky na klávesnici tiež. */
function prgUchop(r, d, b) {
  const k = PRG.id(b.p), n = prgNazov(b.p), h = kruh("uchop", T`Presunúť alebo upraviť: ${n}`, () => { if (h.tahane) { h.tahane = false; return; } prgBodPanel(k, n); }, "uchop"); r.dataset.k = k;
  h.onkeydown = e => { const o = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (o) { e.preventDefault(); prgPosun(k, o); } };
  h.onpointerdown = e => { if (e.button) return; const y0 = e.clientY, r0 = r.getBoundingClientRect(), stred = r0.top + r0.height / 2 - y0; let ide = false, ciel = null, posl = y0, ram = 0; h.tahane = false; h.setPointerCapture(e.pointerId);
    const zmaz = () => document.querySelectorAll(".sem,.semk").forEach(q => q.classList.remove("sem", "semk"));
    const najdi = () => { zmaz(); ciel = null; const K = [...document.querySelectorAll((S.typ === "trip" ? "#trip" : "#plan") + " [data-den]")].filter(q => (P.PL[q.dataset.den].m || "") === (d.m || "")), s = K.find(q => posl + stred <= q.getBoundingClientRect().bottom) || K.at(-1); if (!s) return; const R = [...s.querySelectorAll(".bod[data-k]")].filter(q => q !== r), j = R.findIndex(q => { const c = q.getBoundingClientRect(); return posl + stred < c.top + c.height / 2; }); ciel = [+s.dataset.den, j < 0 ? R.length : j]; if (j < 0) s.classList.add("semk"); else R[j].classList.add("sem"); };
    const krok = () => { if (!ide) return; const v = posl < 90 ? -10 : posl > innerHeight - 150 ? 10 : 0; if (v) { scrollBy(0, v); najdi(); } ram = requestAnimationFrame(krok); };
    h.onpointermove = q => { posl = q.clientY; if (!ide && Math.abs(posl - y0) > 8) { ide = h.tahane = true; r.classList.add("taha"); ram = requestAnimationFrame(krok); } if (ide) { r.style.transform = `translateY(${posl - y0}px)`; najdi(); } };
    const koniec = ok => { cancelAnimationFrame(ram); h.onpointermove = h.onpointerup = h.onpointercancel = null; zmaz(); r.classList.remove("taha"); r.style.transform = ""; if (ide && ok && ciel) { const c = ciel; ide = false; setTimeout(() => { const pred = PRG.kde(P.dni || PRG.zPlanu(P.PL), k); if (!pred || (pred[0] === c[0] && pred[1] === c[1])) { h.tahane = false; return; } prgZmen(q => PRG.presun(q, k, ...c)); prgHlas(prgPopis(k)); }); } ide = false; };
    h.onpointerup = () => koniec(true); h.onpointercancel = () => koniec(false); };
  r.append(h);
}
const prgRovnake = i => P.PL.filter(d => (d.m || "") === (P.PL[i].m || ""));
/* Výber dňa: tlačidlá dní toho istého mesta. */
function prgVyberDna(i, f) { const w = el("div", "cipy"); for (const d of prgRovnake(i)) { const b = tlac(den(d.d), () => f(d.i)); b.setAttribute("aria-pressed", d.i === i); w.append(b); } return w; }
function prgBodPanel(k, nazov) {
  panel(nazov, () => {
    const y = prgBod(k); if (!y) return [el("p", "meta", T("Toto miesto už v programe nie je."))]; const { b, d } = y, m = P.PL.map(q => q.m || ""), L = P.dni || PRG.zPlanu(P.PL), O = [el("p", "", `${den(d.d)}, ${J.cas(b.od)} – ${J.cas(b.do)}`), ...prgPoz(b)], w = el("div", "kup");
    const s = tlac(T("Skôr"), () => prgPosun(k, -1)), n = tlac(T("Neskôr"), () => prgPosun(k, 1)); s.disabled = !PRG.posun(L, k, -1, m); n.disabled = !PRG.posun(L, k, 1, m); w.append(s, n); O.push(w);
    O.push(prgPoleCas(b.p.cas, c => { if (prgZmen(q => PRG.cas(q, k, c, d, prgM(d.i), najmladsie()))) prgHlas(prgPopis(k)); }, b.p.vl ? undefined : T("Máte lístok na presný čas?")));
    if (prgRovnake(d.i).length > 1) O.push(el("span", "n prgn", T("Deň")), prgVyberDna(d.i, i => { if (i === d.i) return; const q = PRG.polozka(b.p); if (prgZmen(z => PRG.vloz(PRG.von(z, k), i, q, P.PL[i], prgM(i), najmladsie()))) prgHlas(prgPopis(k)); }));
    const v = el("div", "kup"); v.append(tlac(T("Vynechať"), () => { $("panel").close(); prgVynechaj(b.p); }, "", "x"), tlac(T("Hotovo"), () => $("panel").close(), "hl")); O.push(v, el("p", "meta", T("Miesto môžete v programe aj potiahnuť za bodky."))); return O;
  });
}
const prgPoleCas = (c, f, n = T("O koľkej (nemusíte vyplniť)")) => { const l = el("label", "pole"), i = el("input"); i.type = "time"; if (c != null && c >= 0) i.value = J.cas(c); i.onchange = () => f(/^\d\d:\d\d$/.test(i.value) ? J.minuty(i.value) : -1); l.append(el("span", "n", n), i); return l; };
/* Pridanie miesta do dňa: pamiatky mesta, ktoré v programe nie sú, a vlastné miesto. */
function prgPridaj(i) {
  const F = { n: "", c: -1, t: 60, z: "" };
  panel(T`Pridať na ${den(P.PL[i].d)}`, () => {
    const d = P.PL[i], M = prgM(i), mam = new Set(P.PL.flatMap(q => q.body).filter(b => b.p).map(b => PRG.id(b.p))), f = el("form", "prgf"), ln = el("label", "pole"), n = el("input"), lt = el("label", "pole"), t = el("select"), dl = el("datalist"), dva = el("div", "dva"), ch = el("p", "vystraha", F.z), O = [];
    const daj = q => { const mesto = prgM(i); return prgZmen(l => PRG.vloz(l, i, q, P.PL[i], mesto, najmladsie())); };
    n.value = F.n; n.maxLength = 60; n.required = true; n.setAttribute("list", "prgdl"); n.autocomplete = "off"; n.placeholder = T("napríklad večera alebo kúpele"); n.oninput = () => { F.n = n.value; }; dl.id = "prgdl"; for (const j of (M.jedla || []).slice(0, 60)) { const o = el("option"); o.value = j.n; dl.append(o); }
    for (const [v, x] of [[30, "30 min"], [60, "1 h"], [90, "1,5 h"], [120, "2 h"], [180, "3 h"], [300, "5 h"]]) { const o = el("option", "", JAZ === "en" ? x.replace(",", ".") : x); o.value = v; t.append(o); } t.value = F.t; t.onchange = () => { F.t = +t.value; };
    ln.append(el("span", "n", T("Vlastné miesto")), n, dl); lt.append(el("span", "n", T("Ako dlho")), t); dva.append(prgPoleCas(F.c, c => { F.c = c; }), lt); const b = tlac(T("Pridať vlastné miesto"), null, "hl", "plus"); b.type = "submit"; b.onclick = null; ch.hidden = !F.z; ch.setAttribute("role", "alert");
    f.onsubmit = e => { e.preventDefault(); const j = (M.jedla || []).find(y => y.n === n.value), q = J.cistyProgram([[[[n.value, F.c, F.t, ...(j ? [j.y, j.x] : [])]]], 0])?.dni[0][0]; F.z = !q ? T("Napíšte názov miesta.") : mam.has(PRG.kluc(q)) ? T("Také miesto už v programe je.") : ""; if (F.z) { ch.textContent = F.z; ch.hidden = false; n.focus(); return; } if (daj(q)) { $("panel").close(); prgHlas(T`Pridané. ${prgPopis(PRG.kluc(q))}`); } };
    f.append(ln, dva, ch, b); O.push(f); const Z = M.pamiatky.filter(p => !mam.has(PRG.id(p))); if (Z.length) O.push(el("h3", "", T("Pamiatky, ktoré v programe nemáte")));
    for (const p of Z) { const h = J.otvorene(p.h, d.d), r = el("div", "jr"), z = el("div"); z.append(el("b", "", pn(p)), el("small", "", [`${kmt(J.km(d.zac, p))}`, kratkyVstup(p)].join(" · "))); if (h && !h.length) z.append(el("small", "pozn", T("V tento deň je zatvorené."))); const q = tlac(T("Pridať"), () => { if (daj(PRG.id(p))) { $("panel").close(); prgHlas(T`Pridané. ${prgPopis(PRG.id(p))}`); } }); q.setAttribute("aria-label", T`Pridať: ${pn(p)}`); r.append(z, q); O.push(r); }
    return O;
  });
}
function prgVymena(i) { panel(T`Vymeniť ${den(P.PL[i].d)}`, () => [el("p", "", T("S ktorým dňom?")), prgVyberDna(i, j => { if (j === i) return; $("panel").close(); prgZmen(d => PRG.vymen(d, i, j), T`Dni ${den(P.PL[i].d)} a ${den(P.PL[j].d)} sú vymenené.`); })]); }
/* Tlačidlá pod dňom. */
function prgDen(k, d) {
  k.dataset.den = d.i; const w = el("div", "kup prgd"), a = tlac(T("Pridať miesto"), () => prgPridaj(d.i), "", "plus"); a.setAttribute("aria-label", T`Pridať miesto na ${den(d.d)}`); w.append(a);
  if (prgRovnake(d.i).length > 1 && prgRovnake(d.i).some(q => q.body.length)) { const v = tlac(T("Vymeniť deň"), () => prgVymena(d.i)); v.setAttribute("aria-label", T`Vymeniť deň ${den(d.d)}`); w.append(v); } k.append(w);
}
/* Karta jedného dňa pri výlete aj okruhu. MD = údaje mesta, m = jeho názov, start = odkiaľ sa vyráža, u = poznámky pod dátumom, jeme = podniky, ktoré už program ponúkol. */
function denKarta(d, { MD, m, start, titul, u, jeme }) {
  const k = el("section", "karta"), t = el("div", "vrch"); let tu = start; t.append(el("h2", "", titul)); if (d === P.PL[0]) t.append(info(T("Ako plánujeme"), T("Blízke miesta dávame do jedného dňa a hľadáme najkratšiu cestu. Časy sú odhad."), T("Z letiska do mesta rátame aspoň 90 minút a na letisko vyrážame aspoň 3 hodiny pred odletom. Pri vzdialenom letisku je to viac."), T("So sviatkami nerátame, tie nájdete v časti Čo bude zatvorené."), T("Vstupné a otváracie hodiny si pred cestou overte."))); k.append(t);
  u = u.filter(Boolean); if (u.length) k.append(el("p", "meta", u.join(" · ")));
  if (!d.body.length) k.append(el("p", "meta", prgPrazdny(d)));
  for (const b of d.body) { const r = el("div", "bod"), z = el("div"), i = el("div"); r.append(el("span", "cas", J.cas(b.od)), z);
    if (b.obed) { const q = najblizsie(MD, tu, jeme)[0]; if (q) { jeme.add(q.n); const o = el("p", "odk"); o.append(navigovat(q), ext(T("Mapa"), mapaJedla(q, m))); i.append(el("b", "", T`Obed: ${q.n}`), el("small", "", popisJedla(q)), o); } else i.append(el("b", "", T("Rýchly obed")), el("small", "", "45 min")); }
    else { const p = b.p; if (p.y != null) tu = p; if (p.f) z.append(foto(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.f)}?width=240`)); const zn = detiZnak(p); i.append(el("b", "", prgNazov(p)), ...(zn ? [zn] : []), el("small", "", [prgCesta(b), kratkyVstup(p)].filter(Boolean).join(" · ")), ...prgPoz(b)); const o = el("p", "odk"); o.append(navigovat(prgCiel(p, m), b.pesi === false ? "transit" : "walking")); if (p.w || p.i) o.append(ext(p.w ? T("Web") : T("Viac"), p.w || p.i)); if (p.f) o.append(ext(T("Foto"), fotoZdroj(p.f))); o.append(tlac(T("Vynechať"), () => prgVynechaj(p), "vyn")); i.append(o); }
    z.append(i); if (b.p) prgUchop(r, d, b); tipDoRiadku(r, b, b === d.body.at(-1) && MD); k.append(r); }
  const Q = d.body.filter(b => b.p?.y != null); if (Q.length > 1) k.append(ext(T("Celá trasa v mape"), "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ origin: `${start.y ?? start.lat},${start.x ?? start.lon}`, destination: `${Q.at(-1).p.y},${Q.at(-1).p.x}`, waypoints: Q.slice(0, -1).map(b => `${b.p.y},${b.p.x}`).join("|"), travelmode: "walking" }), "trasa")); prgDen(k, d); return k;
}
/* Stránka fotky na Commons: autor a licencia, ktoré treba pri fotke uviesť. */
const fotoZdroj = f => "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(f.replace(/ /g, "_"));
const vratVyn = () => tlac(T`Vrátiť vynechané (${P.vyn.length})`, () => { (P.spatky ??= []).push({ vyn: P.vyn, dni: null }); P.vyn = []; prgPoZmene(); }, "dalej");
/* Kedy z mesta vyraziť na letisko. Pri skorom lete to môže byť ešte predošlý deň. */
function prgOdchod(x) { const m = J.minuty(x.s.o.slice(11)) - J.zMesta(x.s.z), d = x.s.o.slice(0, 10); return m < 0 ? { d: J.plus(d, -1), c: J.cas(m + 1440) } : { d, c: J.cas(m) }; }

/* ---------- hotely pri výlete do dvoch miest ---------- */
let navratI = 0;
const prgHot = x => (P?.x && prgId() === idV(x) ? P.hot : PRGU[idV(x)]?.h) || ["", ""];
function prgHotel(k) { const x = navratV, id = idV(x), h = [...prgHot(x)]; h[navratI] = k; if (P?.x && prgId() === id) { P.hot = h; prgUloz(); } else { PRGU[id] = { v: [], d: null, ...PRGU[id], h, k: Date.now() }; prgZapis(); ucZmena(); } vybrany = k; }
/* Výber hotela v zozname aj na mapke. */
const prgVyber = k => { if (navratV) prgHotel(k); else vybrany = k; kresli(); };
/* Karta nad zoznamom hotelov: ktoré mesto, dátumy, vybraný hotel a cesta ďalej. */
function prgHotSumar() {
  const x = navratV, C = castiV(x), c = C[navratI], k = el("div", "karta"), s = el("div", "sum"), t = el("div"), w = el("div", "kup"), i2 = 1 - navratI; t.append(el("h2", "", c.m), el("p", "meta", `${datum(c.a)} – ${datum(c.b)}`)); s.append(t); if (c.hotel) { const q = el("div", "cena", T`asi ${c.hotel} €`); q.append(el("small", "", sklon(c.noci, T("noc"), T("noci"), T("nocí")))); s.append(q); }
  k.append(s); if (c.h) k.append(el("p", "", c.h.n)); w.append(tlac(T("Späť na výlet"), () => { const q = navratV; navratV = null; kPlanu(q); P.sek = "hotel"; kresli(); }, "", "spat"), tlac(T`Hotel: ${J.mn(C[i2].m)}`, () => kHotelom(x, C[i2]), "", "hotel")); k.append(w); return k;
}
