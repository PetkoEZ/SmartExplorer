"use strict";
/* Usporiadanie appky: fáza „hľadám“ a „som na ceste“, obrazovka Nastavenia, história záložiek pre tlačidlo späť a krátky úvod pre nového človeka. */
/* Ozubené koleso: osem zubov okolo stredu. */
IK.nast = (() => { const b = []; for (let i = 0; i < 8; i++) for (const [r, u] of [[7, -15], [9.6, -9], [9.6, 9], [7, 15]]) { const a = (i * 45 + u) * Math.PI / 180; b.push(`${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`); } return `<path d="M${b.join("L")}z"/><circle cx="12" cy="12" r="2.8"/>`; })();
Object.assign(NAZOV, { nast: T("Nastavenia"), byt: T("Hotely") });
/* ---------- história: späť vráti predchádzajúcu záložku aj miesto v zozname ---------- */
const tabY = {}; let tabByt = false; try { history.scrollRestoration = "manual"; } catch {}
const cistaAdr = () => location.pathname + location.search;
/* Prvý záznam nemá stav, bez neho by sme po návrate nevedeli, čo ukázať. */
function histKoren() { const o = okno(); if (o !== "plan") tabY[o] = scrollY; if (!history.state) try { history.replaceState(o === "plan" ? { plan: 1, koren: 1 } : { tab: o }, ""); } catch {} }
function histDalej(n) { if (n === "byt") tabByt = true; if (okno() === n) return false; histKoren(); try { history.pushState({ tab: n }, "", cistaAdr()); } catch {} return true; }
function naTab(n) { if (["byt", "ulo", "nast"].includes(n)) S.typ = n; else { S.typ = S.druh || "viac"; S.pohlad = n === "vyl" ? "zoznam" : n; if (n !== "vyl" && S.typ === "trip") S.typ = "viac"; } if (n === "byt") tabByt = true; kresli(); scrollTo(0, tabY[n] || 0); }
/* Vráti true, keď návrat vybavila; inak pokračuje popstate v app.js. */
function histSpat() {
  okpZrus(); const s = history.state, d = [...document.querySelectorAll("dialog[open]")], bytVyletu = S.typ === "byt" && (vylet || navratV) && !tabByt;
  if (d.length) { d.forEach(y => y.close()); if (/^#[vucnpt]=./.test(location.hash)) return true; try { history.pushState(S.typ === "plan" || bytVyletu ? { plan: 1 } : { tab: okno() }, "", cistaAdr() + (S.typ === "plan" ? "#v=" : "")); } catch {} kresli(); return true; }
  if (S.typ === "plan" && s?.tab && !["ulo", "byt", "nast"].includes(s.tab)) S.pohlad = s.tab === "vyl" ? "zoznam" : s.tab;
  if (/^#[vucnpt]=./.test(location.hash) || bytVyletu || S.typ === "plan") return false;
  if (s?.plan && P) { S.typ = "plan"; kresli(); scrollTo(0, 0); return true; } if (s?.tab) { naTab(s.tab); return true; } return false;
}
/* ---------- fáza výletu ---------- */
const poCeste = x => x.s.o.slice(0, 10) < dnesD(), kedyIde = x => (poCeste(x) ? T("Boli ste tu") : x.t.o.slice(0, 10) <= dnesD() ? T("ste na ceste") : zaDni(x.t.o));
/* Kto má letenky, chce najprv program; kto hľadá, lety. */
const prvaSek = x => (aktivny(x) ? "cesta" : kupa(x) ? (poCeste(x) ? "roz" : "plan") : "lety");
const najblizsia = () => ULO.filter(u => u.kup && !poCeste(u)).sort((a, b) => (a.t.o < b.t.o ? -1 : 1))[0];
const zivyVylet = u => ({ ...u, cena: u.kup ? u.kup.c / S.osob : u.t.c + u.s.c, ...(({ t, s } = {}) => (t ? { t, s } : {}))(J.najdi(D, u) || undefined) });
function cestaKarta(x, posun) {
  const k = el("article", "vylet najc"), b = tlac("", () => kPlanu(x, null, false), "vk"), f = el("span", "vf0"), v = el("span", "vn"), i = fotka(x.m), d = el("span", "najd"), o = el("span", "hl"); if (i) f.append(i); f.append(el("span", "zl", kedyIde(x)));
  v.append(el("b", "", nazovV(x)), el("small", "", termin(x) + odkial0(x))); f.append(v); if (posun) d.append(el("span", "vystraha", T("zmenil sa čas letu, overte ho"))); o.append(T("Otvoriť cestu"), ik("dalej")); d.append(o); b.append(f, d); k.append(b); return k;
}
/* Skratky kúpeného výletu: to, čo človek na ceste hľadá najčastejšie. */
function skratky(x) {
  const w = el("div", "skr"), n = (DOK[idV(x)] || []).length, na = sel => { P.sek = "lety"; kresli(); document.querySelector("#plan .obs>" + sel)?.scrollIntoView({ behavior: bezPohybu() ? "auto" : "smooth", block: "start" }); };
  w.append(tlac(n ? T`Doklady (${n})` : T("Doklady"), () => na(".dok"), "", "listok"), tlac(T("Cesta z letiska"), () => { P.sek = "lety"; kresli(); [...document.querySelectorAll("#plan .obs>.lis")].at(-1)?.scrollIntoView({ behavior: bezPohybu() ? "auto" : "smooth", block: "start" }); }, "", "bod")); return w;
}
let dalsieOtv = false, cenaOtv = false;
/* Detail poskladá planuj(); tu sa hotové časti len preusporiadajú podľa fázy. */
function usporiadaj(H, B, kb, x, ku, ziv) {
  const sg = B.querySelector(":scope>.seg"), C = B.querySelector(".pasik")?.closest(".karta"), ak = B.querySelector(":scope>.akcie"), nad = H.querySelector("h2"); nad.setAttribute("aria-level", "1"); $("plan").classList.toggle("ku", !!ku);
  if (ku) {
    H.querySelector(".hn").prepend(el("span", "faza", `${T("Kúpené")} · ${kedyIde(x)}`)); const T1 = [...sg.children], pr = T1.find(b => b.textContent === T("Program")), le = T1.find(b => b.textContent === T("Lety")); if (pr && le) le.before(pr);
    if (!ziv && !poCeste(x)) sg.before(skratky(x)); if (C) { const k = riadkova("info", T("Cena výletu"), ...C.childNodes); k.classList.add("cenav"); k.open = cenaOtv; k.ontoggle = () => { if (k.isConnected) cenaOtv = k.open; }; C.remove(); B.append(k); } kb.hidden = true; return;
  }
  const prva = sg.nextElementSibling; if (P.sek !== "lety" || !prva) return; const te = [...B.querySelectorAll(":scope>.karta")].filter(k => k.querySelector(":scope>.terminy")); prva.after(...te);
  const dok = B.querySelector(":scope>.dok"), von = ak ? [...ak.children].filter(b => b.textContent !== T("Mám letenky")) : [], k = riadkova("plus", T("Ďalšie možnosti")), w = el("div", "akcie"); w.append(...von); k.append(w); if (dok && !(DOK[idV(x)] || []).length && !P.dokChyba) k.append(dok); k.open = dalsieOtv; k.ontoggle = () => { if (k.isConnected) dalsieOtv = k.open; }; B.append(k);
}
/* ---------- nastavenia ---------- */
function nastavenia() {
  const uc = ucetKarta(), w = el("div", "kup nspat"); w.append(tlac(T("Späť"), () => (history.state?.tab === "nast" && history.length > 1 ? history.back() : ist("vyl")), "", "spat"));
  $("nast").replaceChildren(w, ...(uc && ucPoz ? [uc] : []), nastaveniaKarta(), window.OBCHOD ? window.OBCHOD.upozornenia() : upozornenia(), ...(uc && !ucPoz ? [uc] : []), ...podporaKarty());
}
const nastRiadok = () => { const b = tlac("", () => ist("nast"), "karta dnk"), s = el("span"); s.append(el("b", "", T("Nastavenia a účet"))); b.append(ik("nast"), s, ik("dalej")); return b; };
/* ---------- úvod a najbližšia cesta nad zoznamom ---------- */
let UVOD = (() => { try { const u = localStorage.getItem("letenky-uvod"); if (u) return u === "0"; const novy = !localStorage.getItem("letenky"); localStorage.setItem("letenky-uvod", novy ? "0" : "1"); return novy; } catch { return false; } })();
const uvodHotovo = () => { if (!UVOD) return; UVOD = false; try { localStorage.setItem("letenky-uvod", "1"); } catch {} };
function uvodna() {
  const O = [], o = okno(); if (o === "vyl") {
    const n = najblizsia(); if (n && n.t.o.slice(0, 10) <= J.plus(dnesD(), 14)) { const b = tlac("", () => kPlanu(zivyVylet(n)), "karta dnk najr"), s = el("span"); s.append(el("b", "", nazovV(n)), el("small", "", `${T("Vaša cesta")} · ${kedyIde(n)}`)); b.append(ik("let"), s, ik("dalej")); O.push(b); }
    else if (UVOD) { const k = el("section", "oznam uvod"), l = (S.letiska || J.PREDVOLENE).map(q => J.mn(J.DOMACE[q].n)).join(", ");
      const lg = el("img", "uvl"); lg.src = "logo.svg"; lg.alt = ""; k.append(lg, el("b", "", T("Lacné výlety lietadlom")), el("p", "", window.OBCHOD ? T("Cena je za celý výlet: letenky a doprava do centra. Letenky kúpite na webe aerolínie.") : T("Cena je za celý výlet: letenky, doprava do centra a pri viac dňoch aj hotel. Letenky kúpite na webe aerolínie.")), tlac(T`Odlety: ${l}. Zmeniť`, () => letiskaPanel(), "odkazb"), kruh("x", T("Zavrieť úvod"), () => { uvodHotovo(); kresli(); })); O.push(k); }
  } $("uvod").replaceChildren(...O);
  /* V detaile svieti záložka, z ktorej sa prišlo, aby bolo jasné, kde človek je. */
  if (o === "plan" && P) { tabByt = false; const ku = kupa(P.x), z = ku ? "ulo" : ["ulo", "byt"].includes(spat) ? spat : S.pohlad === "zoznam" ? "vyl" : S.pohlad; $("nadpis").textContent = ku ? T("Moja cesta") : T("Vybraný výlet"); $("nav").querySelector(`[data-nav=${z}]`)?.setAttribute("aria-current", "true"); }
  o === "nast" ? $("nastb").setAttribute("aria-current", "page") : $("nastb").removeAttribute("aria-current");
  document.title = (o === "plan" && P ? `${nazovV(P.x)}, ${termin(P.x)}` : NAZOV[o] || "") + " · " + T("Lovec úletov");
}
$("nastb").append(ik("nast")); $("nastb").onclick = () => ist("nast");
/* Šípky medzi záložkami výletu, ako to čakajú ľudia s klávesnicou a čítačkou. */
addEventListener("keydown", e => { const l = e.target.closest?.("[role=tablist]"); if (!l || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return; const T1 = [...l.children], i = T1.indexOf(e.target), n = T1.length, b = T1[e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : n - 1)) % n]; e.preventDefault(); b.focus({ preventScroll: true }); b.click(); });
