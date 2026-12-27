"use strict";
/* Polia vo formulároch: jeden kalendár na celý termín, mesto s našepkávaním a tlačidlá − a + pri počtoch. Systémové polia sa na počítači správali v každom prehliadači inak. */
const fDen = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), fMes = (m, n) => { const d = new Date(m + "-01T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
/* Výber termínu dvoma ťuknutiami. noci: najmenší počet nocí; zrus: tlačidlo na zrušenie dátumov; hotovo(od, do) sa zavolá po druhom ťuknutí. */
function terminPanel({ nadpis, od, po, noci = 0, zrus, hotovo, prvy, druhy }) {
  const dnes = dnesD(), kon = fMes(dnes.slice(0, 7), 11); let a = od >= dnes ? od : "", b = a && po ? po : "", m = (a || dnes).slice(0, 7), nad = "";
  const w = el("div", "kalp"), hlas = el("p", "kalh"), telo = el("div", "kalm"), dva = () => matchMedia("(min-width:700px)").matches;
  const oznac = () => { const k = b || (a && nad > a ? nad : ""); for (const q of telo.querySelectorAll("[data-d]")) { const d = q.dataset.d; q.classList.toggle("kr", d === a || d === k); q.classList.toggle("v", !!k && d > a && d < k); q.classList.toggle("ka", d === a && !!k); q.classList.toggle("kb", d === k); q.setAttribute("aria-pressed", d === a || d === b); } hlas.textContent = !a ? prvy : !b ? `${den(a)} – … ${druhy}` : `${den(a)} – ${den(b)}`; };
  const klik = d => { if (!a || b || d < a) { a = d; b = ""; } else if (fDen(a, noci) > d) return; else b = d; nad = ""; oznac(); if (b) { $("panel").close(); hotovo(a, b); } };
  const mesiac = M => {
    const k = el("div"), g = el("div", "kalg"), z = (new Date(M + "-01T12:00:00Z").getUTCDay() + 6) % 7, n = new Date(Date.UTC(+M.slice(0, 4), +M.slice(5), 0)).getUTCDate(); k.append(el("b", "kaln", new Date(M + "-15T12:00:00Z").toLocaleDateString(LOC, { month: "long", year: "numeric" })));
    for (const i of [1, 2, 3, 4, 5, 6, 0]) g.append(el("span", "", DNI[i])); for (let i = 1; i <= n; i++) { const d = `${M}-${String(i).padStart(2, "0")}`, q = el("button", "", i); q.type = "button"; q.dataset.d = d; q.setAttribute("aria-label", den(d)); q.disabled = d < dnes; if (i === 1) q.style.gridColumnStart = z + 1; q.onclick = () => klik(d); g.append(q); } k.append(g); return k;
  };
  const kresliM = () => { telo.replaceChildren(mesiac(m), ...(dva() ? [mesiac(fMes(m, 1))] : [])); sp.disabled = m <= dnes.slice(0, 7); da.disabled = m >= kon; oznac(); }, posun = n => { m = fMes(m, n); kresliM(); };
  const sp = kruh("spat", T("Predošlý mesiac"), () => posun(-1)), da = kruh("dalej", T("Ďalší mesiac"), () => posun(1)), h = el("div", "kalv"); h.append(sp, hlas, da); hlas.setAttribute("role", "status");
  telo.onpointerover = e => { const d = e.target.dataset?.d; if (e.pointerType === "mouse" && d && a && !b) { nad = d; oznac(); } };
  telo.onkeydown = e => { const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], d = e.target.dataset?.d; if (!n || !d) return; e.preventDefault(); const c = fDen(d, n); if (c < dnes || c.slice(0, 7) > fMes(kon, 1)) return; if (!telo.querySelector(`[data-d="${c}"]`)) posun(n > 0 ? 1 : -1); telo.querySelector(`[data-d="${c}"]`)?.focus(); };
  w.append(h, telo); if (zrus && (od || po)) { const q = el("div", "kup"); q.append(tlac(T("Zrušiť dátumy"), () => { $("panel").close(); hotovo("", ""); })); w.append(q); } kresliM(); panel(nadpis, () => [w]);
}
const fTermin = (a, b, t, noci) => (!a && !b ? t : `${a ? den(a) : "…"} – ${b ? den(b) : "…"}${noci && a && b > a ? " · " + sklon(Math.round((Date.parse(b) - Date.parse(a)) / 864e5), T("noc"), T("noci"), T("nocí")) : ""}`);
function formyText() { $("bdat").textContent = S.bod && S.bdo ? `${datum(S.bod)} – ${datum(S.bdo)}` : T("Vyberte dátumy"); $("fdat").textContent = fTermin(S.od, S.do, T("Kedykoľvek")); for (const b of document.querySelectorAll("[data-krok]")) { const i = $(b.dataset.krok), n = +b.dataset.n; b.disabled = n < 0 ? +i.value <= fMin(i.id) : +i.value >= 9; } }
$("bdat").onclick = () => terminPanel({ nadpis: T("Termín pobytu"), od: S.bod, po: S.bdo, noci: 1, prvy: T("Vyberte deň príchodu"), druhy: T("vyberte deň odchodu"), hotovo: (a, b) => { S.bod = $("bod").value = a; S.bdo = $("bdo").value = b; vylet = null; vybrany = null; navratV = null; ukazH = 8; kresli(); } });
$("fdat").onclick = () => terminPanel({ nadpis: T("Kedy máte voľno?"), od: S.od, po: S.do, zrus: true, prvy: T("Vyberte prvý voľný deň"), druhy: T("vyberte posledný voľný deň"), hotovo: (a, b) => { S.od = $("od").value = a; S.do = $("do").value = b; S.vecer = false; ukaz = 30; kresli(); } });
/* Počty: − a + pri poli. Pole je v štítku prvé, aby ťuknutie na názov nestlačilo tlačidlo. */
const fMin = id => (id.endsWith("osob") ? 1 + detiSed().length : 1);
for (const id of ["bizby", "batks"]) {
  const i = $(id), w = el("span", "krok2"), nazov = i.closest("label").querySelector(".n").textContent; i.before(w); w.append(i); i.addEventListener("focus", () => i.select());
  for (const [n, t] of [[-1, "−"], [1, "+"]]) { const b = el("button", "", t); b.type = "button"; b.dataset.krok = id; b.dataset.n = n; b.setAttribute("aria-label", `${nazov}: ${n < 0 ? T("menej") : T("viac")}`); b.onclick = e => { e.preventDefault(); i.value = Math.min(9, Math.max(fMin(id), (+i.value || 1) + n)); i.dispatchEvent(new Event("input")); formyText(); }; w.append(b); }
}
/* Mesto s hotelmi: zoznam pod poľom, výber myšou, prstom aj klávesmi. Hotely sa prekreslia až po výbere. */
{ const i = $("bmesto"), u = $("bnas"); let L = [], n = -1;
  const zavri = () => { L = []; n = -1; u.hidden = true; u.replaceChildren(); i.setAttribute("aria-expanded", "false"); i.removeAttribute("aria-activedescendant"); };
  const oznac = () => { [...u.querySelectorAll(".hlr")].forEach((b, k) => { b.setAttribute("aria-selected", k === n); if (k === n) b.scrollIntoView({ block: "nearest" }); }); if (n >= 0) i.setAttribute("aria-activedescendant", "bn" + n); else i.removeAttribute("aria-activedescendant"); };
  const vyber = m => { zavri(); i.value = J.mn(m); if (m === S.bmesto) return; S.bmesto = m; vylet = null; vybrany = null; navratV = null; ukazH = 8; kresli(); };
  const ukazM = vsetko => {
    if (!D) return; const q = vsetko ? "" : hlNorm(i.value), Z = hlZoznam(), zac = m => (Z.get(m).mena.some(y => y.startsWith(q)) ? 0 : 1), abc = (a, b) => J.mn(a).localeCompare(J.mn(b), LOC); if (!q && !hlCeny) hlNaceny();
    L = q ? [...hladMesta(i.value)].sort((a, b) => zac(a) - zac(b) || abc(a, b)).slice(0, 30) : [...hlCeny].sort((a, b) => a[1] - b[1]).map(y => y[0]).slice(0, 12); n = q && L.length ? 0 : -1;
    u.replaceChildren(...(q ? [] : [el("li", "hln", T("Kam sa teraz lacno letí"))]), ...L.map((m, k) => { const b = el("li", "hlr"), t = el("span", "hlt"), z = Z.get(m); b.id = "bn" + k; b.setAttribute("role", "option"); t.append(el("b", "", J.mn(m)), el("small", "", z?.kraj ? krajN(z.kraj) : "")); b.append(ik("hotel"), t); hlTuk(b, () => { vyber(m); i.blur(); }); b.onpointermove = () => { if (n !== k) { n = k; oznac(); } }; return b; }), ...(q && !L.length ? [el("li", "hln", T("Toto mesto nemáme. Skúste väčšie mesto v okolí."))] : []));
    u.hidden = false; u.scrollTop = 0; i.setAttribute("aria-expanded", "true"); oznac();
  };
  i.onfocus = () => { i.select(); ukazM(true); }; i.onclick = () => { if (u.hidden) ukazM(true); }; i.oninput = () => ukazM(false);
  i.onkeydown = e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (u.hidden) return ukazM(true); if (L.length) { n = e.key === "ArrowDown" ? (n + 1) % L.length : (n <= 0 ? L.length : n) - 1; oznac(); } } else if (e.key === "Enter") { e.preventDefault(); if (L[n]) { vyber(L[n]); i.blur(); } } else if (e.key === "Escape" && !u.hidden) { e.preventDefault(); i.value = J.mn(S.bmesto); zavri(); } };
  i.onblur = () => { if (hlDrz) return; const q = D && hlNorm(i.value), z = q && [...hlZoznam().values()].find(y => y.mena.includes(q)); if (z) return vyber(z.m); if (q && q.length > 1 && q !== hlNorm(J.mn(S.bmesto) || "") && L.length) return vyber(L[Math.max(0, n)]); i.value = J.mn(S.bmesto); zavri(); };
}
/* Navštívené mestá: stačí písať. Návrhy sú z miest, ktoré poznáme; Enter pridá aj mesto, ktoré v ponuke nemáme. */
function navPole() {
  const w = el("div", "navp"), o = el("div", "nasw"), i = el("input", "odkaz"), u = el("ul", "nas"), c = el("div", "cipy"), pridaj = m => { const t = m.trim().slice(0, 40); if (!t) return; const z = [...hlZoznam().values()].find(y => y.mena.includes(hlNorm(t))); i.value = ""; i.blur(); navst(z ? z.m : t[0].toUpperCase() + t.slice(1), true); }; let L = [], n = -1;
  i.type = "text"; i.placeholder = T("Napíšte mesto, kde ste boli"); i.autocomplete = "off"; i.spellcheck = false; i.enterKeyHint = "done"; i.maxLength = 40; i.setAttribute("aria-label", i.placeholder); u.hidden = true; u.setAttribute("aria-label", T("Návrhy")); o.append(i, u);
  const ukazN = () => { const q = hlNorm(i.value), zac = m => (hlZoznam().get(m).mena.some(y => y.startsWith(q)) ? 0 : 1); L = q && D ? [...hladMesta(i.value)].filter(m => !NAV.includes(m)).sort((a, b) => zac(a) - zac(b) || J.mn(a).localeCompare(J.mn(b), LOC)).slice(0, 8) : []; const pr = q && [...hlZoznam().values()].some(y => y.mena.includes(q)); if (q && !pr) L.push(null); n = q ? 0 : -1; u.hidden = !L.length;
    u.replaceChildren(...L.map((m, k) => { const b = el("li", "hlr"), t = el("span", "hlt"), kr = m && krajM(m); t.append(el("b", "", m ? J.mn(m) : T`Pridať „${i.value.trim()}“`), el("small", "", kr ? krajN(kr) : "")); b.append(ik(m ? "bod" : "plus"), t); b.setAttribute("aria-selected", k === n); hlTuk(b, () => pridaj(m || i.value)); return b; })); };
  i.oninput = ukazN; i.onfocus = ukazN; i.onblur = () => { if (!hlDrz) u.hidden = true; };
  i.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); if (n >= 0 && L.length) pridaj(L[n] || i.value); } else if (["ArrowDown", "ArrowUp"].includes(e.key) && L.length) { e.preventDefault(); n = (n + (e.key === "ArrowDown" ? 1 : L.length - 1)) % L.length; [...u.children].forEach((b, k) => b.setAttribute("aria-selected", k === n)); } else if (e.key === "Escape" && !u.hidden) { e.preventDefault(); e.stopPropagation(); u.hidden = true; } };
  c.append(...NAV.map(m => { const b = tlac(m, () => navst(m, false), "aktf"); b.append(ik("x")); b.setAttribute("aria-label", T`Odstrániť ${m} z navštívených`); return b; })); w.append(o, c); return w;
}
