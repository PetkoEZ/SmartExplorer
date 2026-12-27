"use strict";
/* Hotový plán pre druhých: pohľad príjemcu odkazu a tlač celého plánu (PDF robí prehliadač).
   P.zdiel = plán prišiel v odkaze (značka .p za #v=…): true, po uložení "ulozene". P.tl = podklady z planuj(), aby tlač nerátala program druhýkrát. */

/* ---------- príjemca odkazu ---------- */
/* Hash prijatého plánu ostane, ako ho poslal odosielateľ, aby po obnovení stránky platilo to isté. */
const hashPlanu = () => (P.zdiel === true ? "#v=" + J.zabal(P.x, P.osobO || S.osob, P.hotel, P.vyn, P.detiO || [], prgExtra()) + ".p" : prgOdkaz());
/* Program ráta s najmladším dieťaťom odosielateľa, inak by príjemca videl iný plán. */
const vekPlanu = () => (P.zdiel && P.detiO?.length ? Math.min(...P.detiO) : najmladsie());
function prijatyPlan(x) {
  const id = idV(x), mam = ULO.some(u => u.id === id), k = el("section", "karta prijp"), w = el("div", "kup"), preslo = x.s.o.slice(0, 10) < dnesD();
  k.append(el("h2", "", T("Poslali vám plán cesty")), el("p", "meta", preslo ? T("Táto cesta už prebehla.") : P.chyba || mrtve(x).length ? T("Lety z plánu teraz v ponuke nie sú. Program aj rady platia ďalej.") : T("Program, lety aj ubytovanie máte nižšie. Účet netreba.")));
  if (mam) w.append(tlac(T("Uložené, pozrieť v Uložených"), () => ist("ulo"), "", "ok"));
  else w.append(tlac(T("Uložiť plán"), () => { pridajUlo(x); prgUloz(); P.zdiel = "ulozene"; ulozPov(); pocetUlo(); brnk(10); kresli(); }, "hl", "srdce"));
  if (mozeTlacit()) w.append(tlac(T("Vytlačiť"), tlacPlan, "", "tlac")); k.append(w); return k;
}

/* ---------- tlač a PDF ---------- */
/* V appke z App Store ani v prehliadačoch bez tlače tlačidlo neukážeme. */
const mozeTlacit = () => !window.OBCHOD && typeof window.print === "function";
IK.tlac = '<path d="M7 8V3.500h10V8M7 17H4.500V10a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7H17M7 14h10v6.500H7z"/>';
const TL_DNI = ["nedeľa", "pondelok", "utorok", "streda", "štvrtok", "piatok", "sobota"], tlDen = d => `${T(TL_DNI[J.dow(d)])} ${datum(d)}`, tlMapa = p => `https://www.google.com/maps/search/?api=1&query=${p.y},${p.x}`;
const tlPole = t => { const p = el("p", "tl-pole"); p.append(el("span", "", t), el("i")); return p; };
const tlCast = (n, ...o) => { const s = el("section"); s.append(el("h2", "", n), ...o.filter(Boolean)); return s; };
function tlLety(x) {
  const t = el("table", "tl-lety"), b = el("tbody"); t.append(b);
  for (const [n, l] of [[T("Tam"), x.t], [T("Späť"), x.s]]) { const r = el("tr"), kde = el("td"); kde.append(el("b", "", `${letisko(l.z)} → ${letisko(l.k)}`), el("small", "", `${AERO[l.a] || l.a} · ${T`na letisku buďte o ${J.cas((J.minuty(l.o.slice(11)) - 120 + 1440) % 1440)}`}`)); r.append(el("th", "", n), el("td", "", tlDen(l.o)), el("td", "tl-cas", `${l.o.slice(11)} – ${l.e ? "~" : ""}${l.p.slice(11)}`), kde); b.append(r); }
  return [t, tlPole(T("Číslo rezervácie"))];
}
function tlHotel(m, h, od, doo, vybrany) {
  const d = el("div", "tl-hotel"); d.append(el("p", "", `${J.mn(m)}, ${datum(od)} – ${datum(doo)}`));
  if (h) { const p = el("p"), a = ext(h.n, tlMapa(h)); a.className = "tl-b"; p.append(...(vybrany ? [] : [T("Náš tip: ")]), a, h.a ? `, ${h.a}` : ""); d.append(p); if (!h.a) d.append(tlPole(T("Adresa"))); }
  else d.append(tlPole(T("Názov a adresa"))); return d;
}
function tlDoprava(x, m2, sp, st0) {
  const O = []; for (const q of new Set([x.t.k, x.s.z])) { const [n, t, w] = listky(q), u = w || window.LISTKY?.[q]?.[2], p = el("p"); p.append(el("b", "", `${letisko(q)}: ${n}`), ` (${T`asi ${J.doCentra(q)} min`}). ${t}`); if (u) { const a = ext(u.replace(/^https?:\/\/(www\.)?|\/$/g, ""), u); p.append(" ", a); } O.push(p); }
  if (m2) O.push(el("p", "", `${tlDen(st0)}: ${x.m} → ${J.mn(m2)}${sp ? T`, ${sp.cim} asi ${trva(sp.min)}` : ""}`));
  O.push(el("p", "", T`Cestou domov vyrazte na letisko ${tlDen(x.s.o)} o ${J.cas((J.minuty(x.s.o.slice(11)) - J.zMesta(x.s.z) + 1440) % 1440)}.`)); return O;
}
/* Obed ako na obrazovke: najbližší podnik k miestu, kde človek práve je. */
function tlDenProgramu(d, { x, m2, M, M2, h, h2 }, jeme) {
  const MD = m2 && d.m === m2 && M2 ? M2 : M; let tu = MD === M2 && m2 ? h2 || M2.c : x.noci && h ? h : M.c;
  const s = el("div", "tl-den"), t = el("table"), b = el("tbody"), z = []; s.append(el("h3", "", tlDen(d.d) + (d.m && m2 ? ` · ${J.mn(d.m)}` : "")));
  if (d.d === x.t.p.slice(0, 10)) z.push(T`prílet ${x.t.p.slice(11)}`); if (d.d === x.s.o.slice(0, 10)) z.push(T`odlet ${x.s.o.slice(11)}`); if (z.length) s.append(el("p", "tl-m", z.join(" · ")));
  if (!d.body.length) { s.append(el("p", "", T("Na pamiatky nezostáva čas."))); return s; }
  for (const q of d.body) { const r = el("tr"), k = el("td"); r.append(el("td", "tl-cas", J.cas(q.od)), k);
    if (q.obed || !q.p) { const j = najblizsie(MD, tu, jeme)[0]; if (j) jeme.add(j.n); k.append(...(j ? [el("b", "", T`Obed: ${j.n}`), el("small", "", popisJedla(j))] : [el("b", "", T("Rýchly obed"))])); }
    else { const p = q.p, hod = p.h ? hodiny(p.h) : "", a = p.y != null ? ext(prgNazov(p), tlMapa(p)) : el("b", "", prgNazov(p)); if (p.y != null) tu = p; a.className = "tl-b"; k.append(a, el("small", "", [prgCesta(q), q.do > q.od ? T`na mieste asi ${trva(Math.round(q.do - q.od))}` : "", kratkyVstup(p), hod && hod.length < 70 ? T`otvorené ${hod}` : ""].filter(Boolean).join(" · "))); }
    b.append(r); }
  t.append(b); s.append(t); return s;
}
/* Rady berieme z kariet, ktoré človek vidí v appke, aby sa na papieri nelíšili. */
function tlRady({ x, m2, st0, M, M2 }) {
  const chyba = P.chyba, O = [], zoz = L => { const u = el("ul"); u.append(...L.map(t => el("li", "", t))); return u; }; let v = []; P.chyba = false; try { v = pozory(x); } finally { P.chyba = chyba; } if (v.length) O.push(zoz(v));
  for (const [m, y, Q] of m2 ? [[x.m, { t: x.t, s: { o: st0 + "T15:00" } }, M], [m2, { t: { p: st0 + "T14:30" }, s: x.s }, M2]] : [[x.m, x, M]]) {
    const z = [...(zatvoreneKarta(m, y, Q)?.querySelectorAll(".zatv") || [])].map(e => (e.querySelector("b").textContent + ": " + [...e.childNodes].slice(1).map(q => q.textContent).join("").trim()).replace("::", ":")), r = (JAZ === "en" && window.PASCE_EN?.[m]) || window.PASCE?.[m] || [], dod = m2 ? `: ${J.mn(m)}` : "";
    if (z.length) O.push(el("h3", "", T("Čo bude zatvorené") + dod), zoz(z)); if (r.length) O.push(el("h3", "", T("Na čo si dať pozor") + dod), zoz(r)); }
  O.push(el("p", "", T("V EÚ aj v Turecku funguje tiesňové číslo 112."))); return O;
}
function tlacObsah() {
  const L = P.tl, { x, PL, h, h2, m2, st0, sp } = L, O = [], hl = el("div", "tl-hl"), cely = (s, r) => `${datum(s)}${r ? (JAZ === "en" ? " " : " ") + s.slice(0, 4) : ""}`;
  hl.append(el("h1", "", nazovV(x)), el("p", "", x.noci ? `${tlDen(x.t.o)} – ${tlDen(x.s.o)} ${x.s.o.slice(0, 4)}, ${sklon(x.noci, T("noc"), T("noci"), T("nocí"))}` : `${T(TL_DNI[J.dow(x.t.o)])} ${cely(x.t.o, true)}`)); O.push(hl, tlCast(T("Lety"), ...tlLety(x)));
  if (x.noci) O.push(tlCast(T("Ubytovanie"), ...(m2 ? [tlHotel(x.m, h, J.prichod(x), st0, false), tlHotel(m2, h2, st0, x.s.o.slice(0, 10), false)] : [tlHotel(x.m, h, J.prichod(x), x.s.o.slice(0, 10), !!P.hotel)])));
  O.push(tlCast(T("Doprava z letiska a na letisko"), ...tlDoprava(x, m2, sp, st0)));
  const jeme = new Set(), dni = (PL || []).filter(d => d.body.length || d.d <= x.s.o.slice(0, 10)); if (dni.some(d => d.body.length)) O.push(tlCast(T("Program po dňoch"), ...dni.map(d => tlDenProgramu(d, L, jeme)), el("p", "tl-m", T("Časy sú odhad. Otváracie hodiny a vstupné si pred cestou overte."))));
  O.push(tlCast(T("Dôležité rady"), ...tlRady(L))); const uz = [...zoznam(x).querySelectorAll("label span")].map(e => e.textContent), u = el("ul", "tl-zos"); u.append(...uz.map(t => el("li", "", t))); O.push(tlCast(T("Pred cestou"), u));
  const pz = tlCast(T("Poznámky")), r = el("div", "tl-riadky"); for (let i = 0; i < 7; i++) r.append(el("i")); pz.className = "tl-pozn"; pz.append(r); O.push(pz, el("p", "tl-pata", T`Lovec úletov · vytvorené ${cely(dnesD(), true)} · časy letov si overte v rezervácii`)); return O;
}
function tlacPriprav() {
  let w = $("tlacp"); const okr = D && S.typ === "trip" && P?.okr && P.PL, ano = okr || (D && S.typ === "plan" && P?.tl); if (!ano) return w?.remove(); if (!w) { w = el("article"); w.id = "tlacp"; document.body.append(w); } w.replaceChildren(...(okr ? okpTlac() : tlacObsah()));
}
/* Názov stránky je zároveň názov súboru PDF. */
let tlNazov = "";
function tlacPlan() { $("panel").close(); setTimeout(() => window.print(), 60); }
addEventListener("beforeprint", () => { tlacPriprav(); if ($("tlacp") && !tlNazov) { tlNazov = document.title; document.title = `${P.okr ? P.casti.map(c => J.mn(c.m)).join(" - ") : nazovV(P.x)} ${P.x.t.o.slice(0, 10)}`; } });
addEventListener("afterprint", () => { if (tlNazov) document.title = tlNazov; tlNazov = ""; });
