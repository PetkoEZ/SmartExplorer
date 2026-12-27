"use strict";
/* Pre vás: tipy podľa uložených, kúpených a prezeraných výletov, nové trasy z vašich letísk a teplota mora. Všetko sa počíta v telefóne, nikam sa neposiela. */
const moreT = (m, d) => window.MORE?.[m]?.[+d.slice(5, 7) - 1] ?? null, moreV = x => moreT(x.m, x.t.o) ?? (x.m2 ? moreT(x.m2, x.t.o) : null);
const VKUS = { m: [T("pri mori"), T("radi máte more")], h: [T("príroda"), T("radi máte prírodu")], p: [T("pamiatky"), T("radi máte pamiatky")], j: [T("jedlo"), T("radi máte dobré jedlo")], n: [T("nočný život"), T("radi máte nočný život")] };
/* Čo o vás vieme: kúpené a uložené váži viac než prezreté. */
function signaly() {
  const V = new Map(), daj = (m, v) => m && V.set(m, Math.max(V.get(m) || 0, v)); for (const u of ULO) { daj(u.m, u.kup ? 3 : 2); daj(u.m2, 2); } for (const z of PAM.v) { const o = J.rozbal(z); if (o) daj(o.x.m, 1); } return V;
}
function tipyPre(l) {
  const s = signaly(); if (s.size < 3) return []; const zname = new Set([...s.keys(), ...NAV]);
  return J.tipyPre(l.filter(y => !zname.has(y.x.m)).map(y => ({ x: y.x, m: y.x.m, pct: J.hodnot(y.x, BEZNE)?.pct || 0 })), s, m => window.MIESTA?.[m]?.[4] || "", krajM).slice(0, 5);
}
const tipDovod = t => (t.kraj ? T`ako ${J.mn(t.kraj)}` : VKUS[t.z]?.[1] || T("dobrá cena"));
function tipyPas(l) {
  const t = tipyPre(l); if (t.length < 2) return []; const h = el("h2", "odd prvy", T("Pre vás")), w = el("div", "naposl"); h.append(info(T("Pre vás"), T("Tipy skladáme z výletov, ktoré ste si uložili, kúpili alebo pozreli. Počítame ich priamo v telefóne."), T("Mestá, ktoré už poznáte, sem nedávame."))); w.setAttribute("role", "group"); w.setAttribute("aria-label", T("Pre vás"));
  for (const q of t) { const x = q.x, s = x.noci ? spolu(x) : null, b = tlac("", () => kPlanu(x)), f = el("span", "nf"), i = fotka(x.m), p = el("span", "nt"); if (i) f.append(i); p.append(el("b", "", J.mn(x.m)), el("small", "", termin(x)), el("small", "", T`asi ${skutocna(x, s?.hotel || 0).suma} €`), el("small", "tipd", tipDovod(q))); b.append(f, p); w.append(b); } return [h, w];
}
/* Trasy, ktoré aerolínia pridala za posledných 30 dní (docs/nove.js zo servera). */
const noveTrasy = () => (window.NOVE || []).filter(n => D.domov.includes(n.z) && n.d >= J.plus(dnesD(), -30));
let noveOtv = false; /* zbalené, aby výsledky ostali na prvej obrazovke */
function novePas() {
  const n = noveTrasy(); if (!n.length) return []; const k = el("details", "karta riadkova nove"), h = el("summary"); k.open = noveOtv; k.ontoggle = () => { if (k.isConnected) noveOtv = k.open; }; h.append(ik("let"), el("span", "", T("Nové trasy z vašich letísk")), el("span", "nvp", n.length)); k.append(h);
  for (const y of n.slice(0, 5)) { const c = Math.min(...D.lety.filter(l => l.z === y.z && l.k === y.k).map(l => l.c)), b = tlac("", () => { S.hladaj = $("hladaj").value = J.mn(y.m); S.typ = S.druh = "viac"; S.nalada = ""; ukaz = 30; kresli(); scrollTo(0, 0); }, "okno"), t = el("span"), r = el("span"); t.append(el("b", "", J.mn(y.m)), el("small", "", `${y.z} → ${y.k} · ${AERO[y.a] || y.a}`)); r.append(el("b", "", c < Infinity ? T`od ${Math.round(c)} €` : T("čoskoro"))); b.append(t, r); k.append(b); } return [k];
}
/* Nad zoznamom výletov, len keď človek nič konkrétne nehľadá. */
function preVas(l) { $("prevas").replaceChildren(...(S.hladaj.trim() || S.nalada || S.sucho || S.mapa || !["den", "viac"].includes(S.typ) ? [] : [...novePas(), ...tipyPas(l)])); }
