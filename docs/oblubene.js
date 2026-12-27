"use strict";
/* Uložené okruhy a hotely. Okruh sleduje cenu letov z domu a domov, hotel je záložka. S účtom sa prenesú do ďalších zariadení a k priateľovi. */
let OKU = zPamati("letenky-okruhy", []).filter(u => u && u.id && J.ulOkruh(u.t) && Array.isArray(u.h) && u.h.length), HOTU = zPamati("letenky-srdcehotely", []).filter(h => h && /^g\d+-d\d+$/.test(h.k) && h.n && h.m);
const okuUloz = () => { try { localStorage.setItem("letenky-okruhy", JSON.stringify(OKU)); localStorage.setItem("letenky-srdcehotely", JSON.stringify(HOTU)); return true; } catch { return false; } };
const okuZmena = () => { okuUloz() ? uloz() : ulozPov(); pocetUlo(); if (S.typ === "ulo") kresli(); };
/* Krátke číslo okruhu: rovnaké mestá, noci a lety dajú na každom zariadení to isté. */
const okuId = t => { const o = J.ulOkruh(t), s = JSON.stringify([o.z.map(y => [y.m, y.n, y.cim || ""]), idV(o.x)]); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = (a * 33 ^ s.charCodeAt(i)) >>> 0; b = (b * 31 + s.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); };
const okuText = (z, x) => { const l = Math.round((x.t.c + x.s.c) * 100) / 100, v = { m: z[0].m, t: x.t, s: x.s, cena: l }; return J.cestaDoOdkazu(z, x.t.o + x.s.o) + "." + J.zabal(v, 1); };
const srdce = (je, prepni, co) => { const b = kruh("srdce", "", () => { const a = prepni(); stav_(a); if (a) { b.classList.add("tep"); brnk(10); } okuZmena(); }, "hcb srd"), stav_ = a => { b.setAttribute("aria-pressed", a); b.setAttribute("aria-label", a ? T`${co}: odstrániť z uložených` : T`${co}: uložiť`); }; stav_(je); return b; };
function okuTlac(z, x) {
  const t = okuText(z, x), id = okuId(t), je = () => OKU.some(u => u.id === id);
  const b = tlac(je() ? T("Uložený") : T("Uložiť okruh"), () => { if (je()) OKU = OKU.filter(u => u.id !== id); else { OKU.push({ id, t, h: [[dnesna(), Math.round((x.t.c + x.s.c) * 100) / 100]] }); brnk(10); } okuZmena(); kresli(); }, "srdb", "srdce"); b.setAttribute("aria-pressed", je()); return b;
}
const hotSrdce = (m, h) => srdce(HOTU.some(y => y.k === h.k), () => { const je = HOTU.some(y => y.k === h.k); HOTU = je ? HOTU.filter(y => y.k !== h.k) : [...HOTU, { k: h.k, n: h.n, m, r: h.r, f: h.f || "" }]; return !je; }, h.n);
/* Pri nových cenách doplní históriu a zahodí okruhy, ktoré už prebehli. */
function okuSleduj() {
  const den0 = dnesD(); OKU = OKU.filter(u => J.ulOkruh(u.t).x.s.o.slice(0, 10) >= den0);
  for (const u of OKU) { const n = J.najdi(D, J.ulOkruh(u.t).x), p = u.h[u.h.length - 1]; if (!n) continue; if (p[0] === dnesna()) p[1] = n.cena; else if (p[0] < dnesna()) u.h.push([dnesna(), n.cena]); if (u.h.length > 60) u.h.splice(1, 1); } okuUloz();
}
const okuNaStrazenie = () => OKU.filter(u => J.ulOkruh(u.t).x.t.o.slice(0, 10) > dnesD()).slice(-20).map(u => u.t);
function okuRiadky() {
  if (!OKU.length) return []; const O = [el("h2", "odd", T("Uložené okruhy"))];
  for (const u of [...OKU].sort((a, b) => (J.ulOkruh(a.t).x.t.o < J.ulOkruh(b.t).x.t.o ? -1 : 1))) {
    const o = J.ulOkruh(u.t), n = J.najdi(D, o.x), c = n?.cena ?? u.h[u.h.length - 1][1], d = Math.round((c - u.h[0][1]) * S.osob), k = el("div", "ulr"), nah = el("span", "nah"), t = el("span"), cz = el("span", "cz"), f = fotka(o.z[0].m); if (f) nah.append(f);
    t.append(el("b", "", o.z.map(y => J.mn(y.m)).join(" → ")), el("small", "", `${datum(o.x.t.o)} – ${datum(o.x.s.o)}`)); t.append(!n ? el("small", "hore", T("let teraz nie je v ponuke")) : d ? el("small", d < 0 ? "dole" : "hore", T`${d < 0 ? "↓" : "↑"} ${Math.abs(d)} € od uloženia`) : el("small", "", T("cena sa nezmenila")));
    cz.append(el("b", "", `${Math.round(c * S.osob)} €`), el("small", "", T("letenky"))); const b = tlac("", () => { histDalej("vyl"); if (prijmiCestu(u.t.split(".")[0])) { OKR.sam = true; kresli(); scrollTo(0, 0); } }); b.append(nah, t, cz);
    k.append(b, srdce(true, () => { OKU = OKU.filter(y => y.id !== u.id); return false; }, o.z.map(y => J.mn(y.m)).join(" → "))); O.push(k);
  } O.push(el("p", "meta", T("Pri okruhu strážime letenky z domu a domov. Doprava medzi mestami má stálu cenu."))); return O;
}
function hotuRiadky() {
  if (!HOTU.length) return []; const O = [el("h2", "odd", T("Uložené hotely"))];
  for (const h of HOTU) {
    const k = el("div", "ulr"), nah = el("span", "nah"), t = el("span"); if (h.f) nah.append(foto(h.f + "?w=200&h=200&s=1")); t.append(el("b", "", h.n), el("small", "", J.mn(h.m) + (h.r ? ` · ${hodn(h.r)}` : "")));
    const dat = S.bmesto === h.m && S.bod >= dnesD() && S.bdo > S.bod, u = ULO.find(y => y.m === h.m && y.noci && y.t.o.slice(0, 10) > dnesD()), b = tlac("", () => { if (u && !dat) { S.bod = J.prichod(u); S.bdo = u.s.o.slice(0, 10); } else if (!dat) S.bod = S.bdo = ""; S.bmesto = h.m; vylet = null; vybrany = null; navratV = null; formular(); ist("byt"); if (!S.bod) $("bform").open = true; }); b.append(nah, t);
    const w = ext("Booking", (dat || u ? bookPresne(h, dat ? S.bod : J.prichod(u), dat ? S.bdo : u.s.o.slice(0, 10), bookOsoby()) : null) || "https://www.booking.com/searchresults" + (JAZ === "en" ? "" : ".sk") + ".html?" + new URLSearchParams({ ss: `${h.n}, ${J.anglicky(h.m)}`, ...(dat ? { checkin: S.bod, checkout: S.bdo } : u ? { checkin: J.prichod(u), checkout: u.s.o.slice(0, 10) } : {}) }), "hweb");
    k.append(b, w, srdce(true, () => { HOTU = HOTU.filter(y => y.k !== h.k); return false; }, h.n)); O.push(k);
  } return O;
}
/* Spoločný účet: "c|číslo" okruh, "h|kód" hotel. Prijaté hodnoty sa kontrolujú. */
function okuPolozky() { const o = {}; for (const u of OKU) o["c|" + u.id] = [u.t, ...u.h[0]]; for (const h of HOTU) o["h|" + h.k] = [h.n, h.m, h.r || 0, h.f || ""]; return o; }
function okuPrijmi(typ, id, v) {
  if (typ === "c") { OKU = v ? OKU : OKU.filter(u => u.id !== id); if (!Array.isArray(v) || OKU.some(u => u.id === id) || !J.ulOkruh(v[0]) || okuId(v[0]) !== id) return; OKU.push({ id, t: v[0], h: [/^20\d\d-\d\d-\d\d$/.test(v[1]) && v[2] >= 0 ? [v[1], +v[2]] : [dnesna(), J.ulOkruh(v[0]).x.cena]] }); }
  else { HOTU = HOTU.filter(h => h.k !== id); if (!Array.isArray(v) || !/^g\d+-d\d+$/.test(id) || !v[0] || !v[1]) return; HOTU.push({ k: id, n: String(v[0]).slice(0, 120), m: String(v[1]).slice(0, 40), r: v[2] > 0 && v[2] <= 5 ? +v[2] : 0, f: /^https:\/\/dynamic-media-cdn\.tripadvisor\.com\//.test(v[3]) ? String(v[3]).slice(0, 300) : "" }); }
}
