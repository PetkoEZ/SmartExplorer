"use strict";
/* Hľadanie mesta alebo krajiny s našepkávaním. Zoznam výletov sa zmení až po výbere, počas písania nič neposkakuje. */
const hlNorm = t => bez(t).replace(/[^a-z0-9]+/g, " ").trim(); let hlMesta = null, hlD = null;
/* Mesto → krajina a slová, podľa ktorých ho nájdeme: slovenský a anglický názov, krajina, názvy a kódy letísk. */
function hlZoznam() {
  if (hlMesta && hlD === D) return hlMesta; hlD = D; hlMesta = new Map(); const kn = {}, en = new Intl.DisplayNames(["en"], { type: "region" }), sk = new Intl.DisplayNames(["sk"], { type: "region" });
  for (const [k, l] of Object.entries(D.letiska)) { const m = l.m || l.n, z = hlMesta.get(m) || { m, kraj: l.kraj, mena: [hlNorm(m), hlNorm(J.anglicky(m))], slova: "" }; if (l.kraj) try { kn[l.kraj] ??= [hlNorm(sk.of(l.kraj)), hlNorm(en.of(l.kraj))]; } catch {} z.kn = kn[l.kraj] || []; z.slova += ` ${k.toLowerCase()} ${hlNorm(l.n || "")}`; hlMesta.set(m, z); }
  for (const z of hlMesta.values()) z.slova = ` ${[...z.mena, ...z.kn].join(" ")}${z.slova}`; return hlMesta;
}
/* Hľadaný text → množina miest. Celý názov mesta alebo krajiny platí presne (Rím nie je Rimini), inak stačí začiatok slova. Bez textu vráti null. */
function hladMesta(t) {
  const q = hlNorm(t); if (!q) return null; const Z = [...hlZoznam().values()], c = Z.filter(z => z.mena.includes(q) || z.kn.includes(q)); return new Set((c.length ? c : Z.filter(z => z.slova.includes(" " + q))).map(z => z.m));
}
function hlVyber(t) {
  const i = $("hladaj"); hlDrz = 0; i.value = S.hladaj = t; hlZavri(); ukaz = 30; kresli(); if (!t) return;
  /* Na telefóne bývajú výsledky pod okrajom; keď sa zavrie klávesnica, posunieme hľadanie nahor, aby ich bolo vidieť. */
  setTimeout(() => { const y = $("pocet").getBoundingClientRect().top; if (S.hladaj === t && document.activeElement !== i && y > innerHeight * 0.55) scrollBy({ top: $("kam").getBoundingClientRect().top - 12, behavior: bezPohybu() ? "auto" : "smooth" }); }, 350);
}
/* iPhone pri ťuknutí na návrh najprv zavrie klávesnicu (blur) a až potom pošle click. Kým je prst na návrhu, zoznam preto nesmie zmiznúť. */
let hlDrz = 0; // 1 = prst na návrhu, 2 = zoznam sa posúva
/* Riadok návrhu: vyber() sa zavolá pri kliknutí, a keby click neprišiel, chvíľu po zdvihnutí prsta. Posúvanie zoznamu nič nevyberie. */
function hlTuk(b, vyber) {
  b.onpointerdown = e => { e.preventDefault(); hlDrz = 1; }; b.onmousedown = e => e.preventDefault(); b.onpointercancel = () => { hlDrz = 2; };
  b.onpointerup = () => setTimeout(() => { if (hlDrz === 1 && b.isConnected) b.onclick(); }, 350); b.onclick = () => { hlDrz = 0; vyber(); };
}
/* Zoznam, ktorý po posúvaní ostal otvorený bez kurzora v poli, zavrie ťuknutie vedľa. */
addEventListener("pointerdown", e => { hlDrz = 0; for (const [p, u] of [["hladaj", "hlnas"], ["bmesto", "bnas"]]) if (!$(u).hidden && document.activeElement !== $(p) && !$(u).contains(e.target) && e.target !== $(p)) $(p).onblur(); }, true);
let hlPon = [], hlI = -1, hlCeny = null;
function hlZavri() { hlPon = []; hlI = -1; const u = $("hlnas"), i = $("hladaj"); u.hidden = true; u.replaceChildren(); i.setAttribute("aria-expanded", "false"); i.removeAttribute("aria-activedescendant"); $("hlx").hidden = !i.value; }
/* Najlacnejšia letenka do každého mesta pri dnešných filtroch. Ráta sa raz, pri otvorení poľa. */
function hlNaceny() { const s = S.hladaj; S.hladaj = ""; hlCeny = new Map(); try { for (const [x] of vysledky()) for (const m of [x.m, x.m2]) if (m) hlCeny.set(m, Math.min(hlCeny.get(m) ?? Infinity, x.cena + x.bat)); } finally { S.hladaj = s; } }
function hlUkaz() {
  if (!D) return; if (!hlCeny) hlNaceny(); const i = $("hladaj"), u = $("hlnas"), q = hlNorm(i.value), Z = hlZoznam(), cena = l => Math.min(...l.map(m => hlCeny.get(m) ?? Infinity)), lac = (a, b) => cena(a.l) - cena(b.l); let P0 = [];
  if (!q) P0 = [...hlCeny.keys()].map(m => ({ t: J.mn(m), l: [m], k: Z.get(m)?.kraj })).sort(lac).slice(0, 6);
  else {
    const mesta = [...hladMesta(i.value)].filter(m => !J.DOMACE[Object.keys(D.letiska).find(k => D.letiska[k].m === m)] || hlCeny.has(m)), zac = m => Z.get(m).mena.some(n => n.startsWith(q)) ? 0 : 1;
    const kraje = [...new Set(mesta.map(m => Z.get(m)).filter(z => z.kn.some(n => (" " + n).includes(" " + q))).map(z => z.kraj))].map(k => ({ t: krajN(k), l: [...Z.values()].filter(z => z.kraj === k && hlCeny.has(z.m)).map(z => z.m), kr: 1 })).filter(y => y.l.length > 1);
    P0 = [...kraje, ...mesta.map(m => ({ t: J.mn(m), l: [m], k: Z.get(m).kraj })).sort((a, b) => (hlCeny.has(b.l[0]) - hlCeny.has(a.l[0])) || zac(a.l[0]) - zac(b.l[0]) || lac(a, b))].slice(0, 8);
  }
  hlPon = P0; hlI = q && P0.length ? 0 : -1; u.replaceChildren(...(q ? [] : [el("li", "hln", T("Najlacnejšie teraz"))]), ...P0.map((y, n) => {
    const b = el("li", "hlr"), t = el("span", "hlt"), c = cena(y.l); b.id = "hl" + n; b.setAttribute("role", "option"); t.append(el("b", "", y.t), el("small", "", y.kr ? sklon(y.l.length, T("mesto"), T("mestá"), T("miest")) : y.k ? krajN(y.k) : "")); b.append(ik(y.kr ? "mapa" : "let"), t, el("span", "hlc", c < Infinity ? T`od ${Math.round(c)} €` : T("teraz nič lacné")));
    hlTuk(b, () => { hlVyber(y.t); i.blur(); }); b.onpointermove = () => { if (hlI !== n) { hlI = n; hlOznac(); } }; return b; }),
    ...(q && !P0.length ? [el("li", "hln", T("Také mesto ani krajinu v ponuke nemáme."))] : [])); u.hidden = false; i.setAttribute("aria-expanded", "true"); $("hlx").hidden = !i.value; hlOznac();
}
function hlOznac() { const i = $("hladaj"); [...$("hlnas").querySelectorAll(".hlr")].forEach((b, n) => { b.setAttribute("aria-selected", n === hlI); if (n === hlI) b.scrollIntoView({ block: "nearest" }); }); if (hlI >= 0) i.setAttribute("aria-activedescendant", "hl" + hlI); else i.removeAttribute("aria-activedescendant"); }
{ const i = $("hladaj"), x = $("hlx"); $("hlik").append(ik("lup")); x.append(ik("x"));
  i.onfocus = () => { hlCeny = null; i.select(); hlUkaz(); }; i.onclick = () => { if ($("hlnas").hidden) hlUkaz(); };
  i.oninput = () => { if (!i.value && S.hladaj) { S.hladaj = ""; ukaz = 30; kresli(); } hlUkaz(); };
  i.onkeydown = e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if ($("hlnas").hidden) return hlUkaz(); const n = hlPon.length; if (n) { hlI = e.key === "ArrowDown" ? (hlI + 1) % n : (hlI <= 0 ? n : hlI) - 1; hlOznac(); } }
    else if (e.key === "Enter") { e.preventDefault(); const y = hlPon[hlI]; if (y) { hlVyber(y.t); i.blur(); } else if (!i.value) { hlZavri(); i.blur(); } }
    else if (e.key === "Escape") { e.preventDefault(); i.value = S.hladaj; hlZavri(); hlDrz = 0; }
  };
  /* Odchod z poľa bez výberu, na telefóne aj tlačidlom Hotovo: celý názov mesta alebo krajiny platí, inak zvýraznený návrh. Text, ktorý nič nenašiel, sa vráti na poslednú voľbu. */
  i.onblur = () => { if (!D || hlDrz) return; const q = hlNorm(i.value), z = q && [...hlZoznam().values()].find(y => y.mena.includes(q)); const st = q && !z && [...hlZoznam().values()].find(y => y.kn.includes(q)), v = z ? J.mn(z.m) : st ? krajN(st.kraj) : q.length > 1 && q !== hlNorm(S.hladaj) && hlPon[Math.max(0, hlI)]?.t || ""; if (v && v !== S.hladaj) return hlVyber(v); i.value = S.hladaj; hlZavri(); };
  x.onpointerdown = e => e.preventDefault(); x.onclick = () => { hlVyber(""); i.focus(); };
}
