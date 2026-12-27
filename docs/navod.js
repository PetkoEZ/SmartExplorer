"use strict";
/* Krátky návod pri prvom otvorení: štyri obrazovky, dá sa kedykoľvek preskočiť a neskôr otvoriť v Nastaveniach. */
let navodN = 0;
function navodStrany() {
  const obr = (...i) => { const w = el("div", "nvo"); w.setAttribute("aria-hidden", "true"); w.append(...i); return w; }, logo = () => { const i = el("img"); i.src = "logo.svg"; i.alt = ""; return i; }, bub = i => { const s = el("span", "nvb"); s.append(ik(i)); return s; };
  const letiska = () => { const O = [], leti = odletov(); for (const [kr, n] of [["SK", T("Slovensko")], ["CZ", T("Česko")], ["AT", T("Rakúsko")], ["HU", T("Maďarsko")]]) { const c = el("div", "cipy"); for (const [k, l] of Object.entries(J.DOMACE).filter(y => y[1].kraj === kr)) { const moje = () => S.letiska || J.PREDVOLENE, b = tlac(l.n, () => { const m = moje(), v = m.includes(k) ? m.filter(y => y !== k) : [...m, k]; if (!v.length) return; zmenLetiska(v); kresli(); b.setAttribute("aria-pressed", v.includes(k)); }); b.setAttribute("aria-pressed", moje().includes(k)); if (D && letovText(leti, k)) b.append(el("small", "", letovText(leti, k))); c.append(b); } O.push(el("small", "n", n), c); } return O; };
  const kroky = () => { const u = el("ol", "nvk"); for (const [i, n, t] of [["let", T("Let"), T("vyberiete, kam a kedy")], ...(OB ? [] : [["hotel", T("Hotel"), T("tri tipy alebo celý zoznam")]]), ["bod", T("Doprava"), T("z letiska do mesta")], ["pam", T("Program"), T("čo pozrieť a kde sa najesť")], ["kosik", T("Súhrn"), T("odkazy, kde všetko kúpite")]]) { const l = el("li"), s = el("span"); s.append(el("b", "", n), " ", t); l.append(ik(i), s); u.append(l); } return [u]; };
  return [
    [T("Vitajte v appke Čistý úlet"), [obr(logo()), el("p", "", OB ? T("Nájdeme vám super lacný výlet lietadlom. Cena je za letenky aj dopravu do mesta.") : T("Nájdeme vám super lacný výlet lietadlom. Cena je vždy za celý výlet: letenky, hotel aj doprava do mesta."))]],
    [T("Odkiaľ lietate?"), [el("p", "", T("Ťuknite na letiská, z ktorých sa vám dobre cestuje.")), ...letiska()]],
    [T("Výlet si poskladáte po krokoch"), kroky()],
    [T("Kupujete až na konci"), [obr(bub("srdce"), bub("zvon"), bub("kosik")), el("p", "", T("My nič nepredávame. V súhrne nájdete odkazy priamo k predajcom.")), el("p", "", T("Výlet sa vám páči, ale ešte váhate? Ťuknite na srdce a budeme strážiť jeho cenu."))]]
  ];
}
function navod() {
  let d = $("navod"); if (!d) { d = el("dialog", "panel"); d.id = "navod"; d.setAttribute("aria-labelledby", "navodn"); document.body.append(d); d.addEventListener("close", uvodHotovo); }
  navodN = 0; const kresliN = () => {
    const S0 = navodStrany(), [n, o] = S0[navodN], h = el("h2", "", n), t = el("div", "pt nvt"), hl = el("div", "nvh"), p = el("div", "pd"), bo = el("div", "nvd"), posl = navodN === S0.length - 1; h.id = "navodn"; h.tabIndex = -1;
    S0.forEach((_, i) => { const b = el("i", i === navodN ? "a" : ""); bo.append(b); }); bo.setAttribute("role", "img"); bo.setAttribute("aria-label", T`Krok ${navodN + 1} z ${S0.length}`); hl.append(bo, posl ? el("span") : tlac(T("Preskočiť"), () => d.close(), "nvp0")); t.append(h, ...o);
    if (navodN) p.append(tlac(T("Späť"), () => { navodN--; kresliN(); })); p.append(tlac(posl ? T("Poďme na to") : T("Ďalej"), () => { if (posl) return d.close(); navodN++; kresliN(); }, "hl")); d.replaceChildren(hl, t, p); if (d.open) h.focus({ preventScroll: true });
  };
  kresliN(); if (!d.open) d.showModal(); $("navodn").focus({ preventScroll: true });
}
