"use strict";
/* Pre vás: tipy podľa uložených, kúpených a prezeraných výletov, nové trasy z vašich letísk a teplota mora. Všetko sa počíta v telefóne, nikam sa neposiela. */
const moreT = (m, d) => window.MORE?.[m]?.[+d.slice(5, 7) - 1] ?? null, moreV = x => moreT(x.m, x.t.o) ?? (x.m2 ? moreT(x.m2, x.t.o) : null);
const moreText = x => T("more zvyčajne") + (moreT(x.m, x.t.o) == null && x.m2 ? ` (${J.mn(x.m2)})` : "");
const VKUS = { m: [T("pri mori"), T("radi máte more")], h: [T("príroda"), T("radi máte prírodu")], p: [T("pamiatky"), T("radi máte pamiatky")], j: [T("jedlo"), T("radi máte dobré jedlo")], n: [T("nočný život"), T("radi máte nočný život")] };
/* Čo o vás vieme: kúpené a uložené váži viac než prezreté. */
function signaly() {
  const V = new Map(), daj = (m, v) => m && V.set(m, Math.max(V.get(m) || 0, v)); for (const u of ULO) { daj(u.m, u.kup ? 3 : 2); daj(u.m2, 2); } for (const z of PAM.v) { const o = J.rozbal(z); if (o) daj(o.x.m, 1); } return V;
}
function tipyPre(l) {
  const s = signaly(); if (s.size < 3) return []; const zname = new Set([...s.keys(), ...NAV]);
  return J.tipyPre(l.filter(y => !zname.has(y.x.m)).map(y => ({ x: y.x, m: y.x.m, pct: J.hodnot(y.x, BEZNE)?.pct || 0 })), s, m => window.MIESTA?.[m]?.[4] || "", krajM).slice(0, 5);
}
const tipDovod = t => (t.kraj ? T`rovnaká krajina ako ${J.mn(t.kraj)}` : VKUS[t.z]?.[1] || T("dobrá cena"));
function tipyPas(l) {
  const t = tipyPre(l); if (t.length < 2) return []; const h = el("h2", "odd prvy", T("Pre vás")), w = el("div", "naposl"); h.append(info(T("Pre vás"), T("Tipy skladáme z výletov, ktoré ste si uložili, kúpili alebo pozreli. Nič z toho neopúšťa telefón."), T("Mestá, ktoré už poznáte, sem nedávame."))); w.setAttribute("role", "group"); w.setAttribute("aria-label", T("Pre vás"));
  for (const q of t) { const x = q.x, s = x.noci ? spolu(x) : null, b = tlac("", () => kPlanu(x)), f = el("span", "nf"), i = fotka(x.m), p = el("span", "nt"); if (i) f.append(i); p.append(el("b", "", J.mn(x.m)), el("small", "", termin(x)), el("small", "", T`asi ${skutocna(x, s?.hotel || 0).suma} €`), el("small", "tipd", tipDovod(q))); b.append(f, p); w.append(b); } return [h, w];
}
/* Trasy, ktoré aerolínia pridala za posledných 30 dní (docs/nove.js zo servera). */
const noveTrasy = () => (window.NOVE || []).filter(n => D.domov.includes(n.z) && n.d >= J.plus(dnesD(), -30));
const ukazNove = (h = "") => { Object.assign(S, { hladaj: h, typ: "viac", druh: "viac", pohlad: "zoznam", nalada: "", sucho: false, mapa: false, od: "", do: "", vecer: false }); for (const i of ["hladaj", "od", "do"]) $(i).value = S[i]; ukaz = 30; kresli(); scrollTo(0, 0); };
/* Ťuknutie na novú trasu (v appke aj v upozornení). Letenky na novú trasu sa často začnú predávať až na neskoršie mesiace, preto namiesto prázdneho zoznamu povieme, čo ďalej. */
function novaTrasa(z, k) {
  const n = (window.NOVE || []).find(y => y.z === z && y.k === k), m = D.letiska[k]?.m || n?.m, je = (a, b) => D.lety.some(l => l.z === a && l.k === b); if (!m) return ukazNove(); if (je(z, k) && je(k, z)) return ukazNove(J.mn(m)); ukazNove();
  panel(T`Nová trasa: ${z} → ${J.mn(m)}`, () => [el("p", "", S.dlho || window.OBCHOD ? T("Lacné letenky na túto trasu zatiaľ nemáme. Ceny hľadáme každý deň.") : T("V najbližších 3 mesiacoch na túto trasu lacné letenky nemáme. Nové trasy často začínajú až neskôr.")),
    ...(S.dlho || window.OBCHOD ? [] : [tlac(T("Ukázať aj ďalšie 3 mesiace"), () => { S.dlho = true; $("panel").close(); nacitajDalej(); D = pripravD(); ukazNove(J.mn(m)); }, "hl", "kal")])]);
}
function novePas() {
  const n = noveTrasy(); if (!n.length) return []; const k = el("section", "karta nove"), h = el("h2", "", T("Nové trasy z vašich letísk")); k.append(h);
  for (const y of n.slice(0, 5)) { const c = Math.min(...D.lety.filter(l => l.a === y.a && l.z === y.z && l.k === y.k).map(l => l.c)), b = tlac("", () => novaTrasa(y.z, y.k), "okno"), t = el("span"), r = el("span"); t.append(el("b", "", J.mn(y.m)), el("small", "", `${y.z} → ${y.k} · ${AERO[y.a] || y.a}`)); r.append(el("b", "", c < Infinity ? T`od ${Math.round(c)} €` : T("zatiaľ bez ceny"))); b.append(t, r); k.append(b); } return [k];
}
/* Nad zoznamom výletov, len keď človek nič konkrétne nehľadá. */
function preVas(l) { $("prevas").replaceChildren(...(S.hladaj.trim() || S.nalada || S.sucho || S.mapa || !["den", "viac"].includes(S.typ) ? [] : [...novePas(), ...tipyPas(l)])); }
