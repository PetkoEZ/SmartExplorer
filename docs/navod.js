"use strict";
/* Krátky návod pri prvom otvorení, dá sa kedykoľvek preskočiť a neskôr otvoriť v Nastaveniach. */
let navodN = 0;
/* Pridanie na plochu. iPhone to stránke spraviť nedovolí, preto ukážeme kroky; Android a počítač ponúknu tlačidlo, keď prehliadač pošle beforeinstallprompt. */
let plVyzva = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); plVyzva = e; }); addEventListener("appinstalled", () => { plVyzva = null; plVidel(); if ($("navod")?.open) $("navod").close(); uvodna(); });
const plUA = navigator.userAgent, plIos = /iPhone|iPad|iPod/.test(plUA) || (/Macintosh/.test(plUA) && navigator.maxTouchPoints > 1), plAndroid = /Android/.test(plUA), naPloche = () => !!navigator.standalone || matchMedia("(display-mode:standalone)").matches;
const plTreba = () => !OB && !naPloche() && (plIos || plAndroid || !!plVyzva), plVidel = () => { try { localStorage.setItem("letenky-plocha", "1"); } catch {} }, plNevidel = () => { try { return !localStorage.getItem("letenky-plocha"); } catch { return false; } };
const nvKroky = l => { const u = el("ol", "nvk"); for (const [i, n, t] of l) { const q = el("li"), s = el("span"); s.append(el("b", "", n), " ", el("span", "", t)); q.append(ik(i), s); u.append(q); } return u; };
function plochaObsah() {
  const O = [el("p", "", T("Bude mať vlastnú ikonu, otvorí sa na celú obrazovku a pôjde aj bez internetu."))];
  if (/FBAN|FBAV|Instagram|Messenger|\bLine\//.test(plUA)) return [...O, nvKroky([["odkaz", T("Najprv otvorte stránku v prehliadači"), plIos ? T("V ponuke hore alebo dole zvoľte Otvoriť v Safari.") : T("V ponuke ⋮ zvoľte Otvoriť v prehliadači.")]])];
  if (plVyzva) { const b = tlac(T("Pridať na plochu"), async () => { const v = plVyzva; plVyzva = null; v.prompt(); await v.userChoice.catch(() => {}); if ($("navod").open) $("navod").close(); uvodna(); }, "hl", "plus"), w = el("div", "kup"); w.append(b); return [...O, w]; }
  if (plIos) return [...O, nvKroky([["zdiel", T("Ťuknite na Zdieľať"), /CriOS|FxiOS|EdgiOS/.test(plUA) ? T("Štvorček so šípkou nahor, býva pri adrese stránky.") : T("Štvorček so šípkou nahor. Ak ho nevidíte, ťuknite najprv na tri bodky.")], ["plus", T("Zvoľte Pridať na plochu"), T("V ponuke potiahnite nižšie.")], ["ok", T("Potvrďte Pridať"), T("Tlačidlo je vpravo hore.")]]), el("p", "meta", T("Potom appku otvárajte z plochy, len tak fungujú upozornenia. Výlety uložené v Safari sa prenesú cez účet."))];
  return [...O, nvKroky([["zoz", T("Otvorte ponuku prehliadača"), T("Tri bodky ⋮ vpravo hore alebo dole.")], ["plus", T("Zvoľte Pridať na plochu"), T("Niekde sa volá Inštalovať aplikáciu.")], ["ok", T("Potvrďte"), T("Ikona sa objaví na ploche.")]])];
}
function navodStrany() {
  const obr = (...i) => { const w = el("div", "nvo"); w.setAttribute("aria-hidden", "true"); w.append(...i); return w; }, logo = () => { const i = el("img"); i.src = "logo.svg"; i.alt = ""; return i; }, bub = i => { const s = el("span", "nvb"); s.append(ik(i)); return s; };
  const letiska = () => { const O = [], leti = odletov(); for (const [kr, n] of [["SK", T("Slovensko")], ["CZ", T("Česko")], ["AT", T("Rakúsko")], ["HU", T("Maďarsko")]]) { const c = el("div", "cipy"); for (const [k, l] of Object.entries(J.DOMACE).filter(y => y[1].kraj === kr)) { const moje = () => S.letiska || J.PREDVOLENE, b = tlac(l.n, () => { const m = moje(), v = m.includes(k) ? m.filter(y => y !== k) : [...m, k]; if (!v.length) return; zmenLetiska(v); kresli(); b.setAttribute("aria-pressed", v.includes(k)); }); b.setAttribute("aria-pressed", moje().includes(k)); if (D && letovText(leti, k)) b.append(el("small", "", letovText(leti, k))); c.append(b); } O.push(el("small", "n", n), c); } return O; };
  const kde = () => [nvKroky([["let", T("Výlety"), T("najlacnejšie výlety z vašich letísk")], ["kal", T("Kedy"), T("ktorý mesiac a deň je najlacnejší")], ["kocka", T("Prekvap"), T("zadáte sumu, ukážeme tri výlety")], ...(OB ? [] : [["hotel", T("Hotely"), T("ubytovanie v ktoromkoľvek meste")]]), ["srdce", T("Uložené"), T("čo ste si odložili, aj bez internetu")]])];
  const kroky = () => [nvKroky([["let", T("Let"), T("vyberiete, kam a kedy")], ...(OB ? [] : [["hotel", T("Hotel"), T("tri tipy alebo celý zoznam")]]), ["bod", T("Doprava"), T("z letiska do mesta")], ["pam", T("Program"), T("čo pozrieť a kde sa najesť")], ["kosik", T("Súhrn"), T("odkazy, kde všetko kúpite")]])];
  return [
    [T("Vitajte v appke Čistý úlet"), [obr(logo()), el("p", "", OB ? T("Nájdeme vám super lacný výlet lietadlom. Cena je za letenky aj dopravu do mesta.") : T("Nájdeme vám super lacný výlet lietadlom. Cena je vždy za celý výlet: letenky, hotel aj doprava do mesta."))]],
    [T("Odkiaľ lietate?"), [el("p", "", T("Ťuknite na letiská, z ktorých sa vám dobre cestuje.")), ...letiska()]],
    [T("Kde čo nájdete"), kde()],
    [T("Výlet si poskladáte po krokoch"), kroky()],
    [T("Kupujete až na konci"), [obr(bub("srdce"), bub("zvon"), bub("kosik")), el("p", "", T("My nič nepredávame. V súhrne nájdete odkazy priamo k predajcom.")), el("p", "", T("Výlet sa vám páči, ale ešte váhate? Ťuknite na srdce a budeme strážiť jeho cenu."))]],
    ...(plTreba() ? [[T("Majte appku po ruke"), plochaObsah()]] : [])
  ];
}
const navod = () => navodOtvor(navodStrany), plocha = () => navodOtvor(() => [[T("Pridať na plochu"), plochaObsah()]], T("Hotovo"));
function navodOtvor(strany, koniec = T("Poďme na to")) {
  let d = $("navod"); if (!d) { d = el("dialog", "panel"); d.id = "navod"; d.setAttribute("aria-labelledby", "navodn"); document.body.append(d); d.addEventListener("close", uvodHotovo); }
  navodN = 0; const kresliN = () => {
    const S0 = strany(), [n, o] = S0[navodN], h = el("h2", "", n), t = el("div", "pt nvt"), hl = el("div", "nvh"), p = el("div", "pd"), bo = el("div", "nvd"), posl = navodN === S0.length - 1; h.id = "navodn"; h.tabIndex = -1;
    if (n === T("Majte appku po ruke") || n === T("Pridať na plochu")) { plVidel(); uvodna(); } if (S0.length > 1) S0.forEach((_, i) => { const b = el("i", i === navodN ? "a" : ""); bo.append(b); }); bo.setAttribute("role", "img"); bo.setAttribute("aria-label", T`Krok ${navodN + 1} z ${S0.length}`); hl.append(bo, posl ? el("span") : tlac(T("Preskočiť"), () => d.close(), "nvp0")); t.append(h, ...o);
    if (navodN) p.append(tlac(T("Späť"), () => { navodN--; kresliN(); })); p.append(tlac(posl ? koniec : T("Ďalej"), () => { if (posl) return d.close(); navodN++; kresliN(); }, "hl")); d.replaceChildren(hl, t, p); if (d.open) h.focus({ preventScroll: true });
  };
  kresliN(); if (!d.open) d.showModal(); $("navodn").focus({ preventScroll: true });
}
