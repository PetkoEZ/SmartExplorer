"use strict";
/* Hotely: mapka s pamiatkami a porovnanie ceny toho istého hotela na viacerých portáloch.
   Mapka je len z vlastných súradníc, bez dlaždíc cudzej služby, preto nikam neposiela, čo si človek pozerá. */
const HM = { on: false, mesto: "", z: 1, pos: null, h: null, p: null };
const cenaPortalu = (c, noci, dane, izieb) => J.pobyt(c, noci, izieb, dane);
/* [[portál, € za pobyt], …] od najlacnejšieho. Poznáme len ceny pre jedného v izbe, inak je zoznam prázdny. */
const portalyHotela = (c, noci, dane, osob, izieb) => { const l = c?.[10], von = []; if (!l || !CENY?.p || izieb < osob) return von; for (let i = 0; i < l.length; i += 2) if (CENY.p[l[i]]) von.push([CENY.p[l[i]], cenaPortalu(l[i + 1], noci, dane, osob)]); return von; };
/* Presná stránka hotela, ak ju poznáme (bookhotel.js), inak null a hľadá sa podľa názvu. Izbu si človek vyberie tam, na ňu sa odkázať nedá. */
const bookPresne = (h, a, b, osoby) => { const s = window.BOOKHOTEL?.[String(h.k).split("-d")[1]]; return s ? `https://www.booking.com/hotel/${s}.${JAZ === "en" ? "en-gb" : "sk"}.html?` + new URLSearchParams({ checkin: a, checkout: b, selected_currency: "EUR" }) + osoby : null; };
const hotelVylet = (h, x) => bookPresne(h, J.prichod(x), x.s.o.slice(0, 10), bookOsoby()) || "https://www.booking.com/searchresults" + (JAZ === "en" ? "" : ".sk") + ".html?" + new URLSearchParams({ ss: `${h.n}, ${J.anglicky(x.m)}`, checkin: J.prichod(x), checkout: x.s.o.slice(0, 10), selected_currency: "EUR" }) + bookOsoby();
function portalyTlac(h, c, noci, dane, x) {
  const L = portalyHotela(c, noci, dane, x ? S.osob : +S.bosob || 1, x ? izieb() : +S.bizby || 1); if (L.length < 2) return null; const naj = L[0], w = el("div", "kup");
  w.append(tlac(T`Porovnať ${L.length} portálov, od ${naj[1]} €`, () => panel(h.n, () => {
    const O = [el("p", "meta", `${sklon(noci, T("noc"), T("noci"), T("nocí"))}, ${T("odhad aj s daňami")}, ${new Date(CENY.kedy).toLocaleDateString(LOC)}`)], k = el("div", "kup stlpec");
    for (const [n, e] of L) { const s = el("span", "", n); if (e === naj[1]) s.append(" ", el("small", "zn", T("najlacnejšie"))); O.push(riadok(s, `${e} €`)); }
    k.append(ext(T("Otvoriť na Bookingu"), x ? hotelVylet(h, x) : kHotelu(h)), ext(T("Ponuky na Tripadvisore"), `https://www.tripadvisor.com/Hotel_Review-${h.k}`, "slabe"));
    return [...O, k, el("p", "meta", T("Priamy odkaz máme len na Booking. K ostatným predajcom sa dostanete cez Tripadvisor, dátumy si tam skontrolujte."))]; }), "", "vaha")); return w;
}
/* Počet ubytovaní a prepínač zoznam / mapa. */
function mapaPrepni(poc, v) {
  const r = el("div", "lista hmp"); poc.style.margin = "0"; r.append(poc);
  if (v.length) r.append(tlac(HM.on ? T("Zoznam") : T("Mapa"), () => { HM.on = !HM.on; kresli(); }, "", HM.on ? "zoz" : "mapa")); return r;
}
/* v = ubytovania v poradí zo zoznamu, V = vybrané k výletu, x = výlet alebo null */
function mapaHotelov(m, M, v, V, x) {
  if (HM.mesto !== m) Object.assign(HM, { mesto: m, z: 1, pos: null, h: null, p: null });
  const sc = v.filter(h => h.suma), hot = [...new Set([...(V ? [V] : []), ...(sc.length > 5 ? sc : v).slice(0, 16)])], pam = M.pamiatky.filter(p => p.y && p.x && (M.ostrov || J.km(M.c, p) <= 4)).slice(0, 12), w = el("div", "hm");
  if (HM.h && !hot.some(h => h.k === HM.h)) HM.h = null; if (!HM.h && !HM.p) HM.h = hot[0].k;
  const kx = Math.cos(M.c.lat * Math.PI / 180) * 111.32, B = [{ y: M.c.lat, x: M.c.lon }, ...hot, ...pam], X = B.map(b => b.x * kx), Y = B.map(b => b.y * 110.57), sx = (Math.min(...X) + Math.max(...X)) / 2, sy = (Math.min(...Y) + Math.max(...Y)) / 2, R = Math.max(0.4, Math.max(...X) - sx, Math.max(...Y) - sy) * 1.18;
  const bx = b => 50 + (b.x * kx - sx) / R * 50, by = b => 50 - (b.y * 110.57 - sy) / R * 50, c = { x: bx({ x: M.c.lon }), y: by({ y: M.c.lat }) };
  const nakresli = fokus => {
    const W = Math.max(280, Math.min(620, w.clientWidth || $("hotely").clientWidth || 340)) * HM.z, o = el("div", "mo"), pl = el("div", "mv"), obs = [], male = [], z = el("div", "mz"), d = el("div", "hmd"); pl.style.width = pl.style.height = W + "px";
    const kr = [0.25, 0.5, 1, 2, 5, 10, 20, 40].filter(k => k > R * 0.2 / HM.z && k < R * 1.3).slice(0, 4); pl.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${kr.map(k => `<circle cx="${c.x}" cy="${c.y}" r="${k / R * 50}"/>`).join("")}</svg>`;
    const str = el("span", "hmc", HM.z > 1 ? T("centrum") : ""); str.style.left = c.x + "%"; str.style.top = c.y + "%"; pl.append(str); obs.push([c.x / 100 * W, c.y / 100 * W, 30, 8]); if (HM.z === 1) obs.push([W - 36, 60, 30, 58]);
    const volne = (a, b, s, v0) => !obs.some(q => Math.abs(q[0] - a) < q[2] + s && Math.abs(q[1] - b) < q[3] + v0);
    const daj = (b, t, a, trieda, vyb, fn) => { const px = bx(b) / 100 * W, py = by(b) / 100 * W, s = t.length * 3.9 + 10, maly = !vyb && (px < s || px > W - s || !volne(px, py, s, 15)); maly ? male.push([px, py, 9, 9]) : obs.push([px, py, s, 15]); const e = tlac(maly ? "" : t, fn, "pin " + trieda + (maly ? " bodka" : "") + (vyb ? " vyb" : "")); e.style.left = px + "px"; e.style.top = py + "px"; e.setAttribute("aria-label", a); e.setAttribute("aria-pressed", vyb); pl.append(e); if (vyb && fokus) setTimeout(() => e.focus({ preventScroll: true })); };
    const vyber = (h, p) => () => { HM.h = h; HM.p = p; nakresli(true); };
    const text = h => (h.suma ? `${h.suma} €` : `★ ${bod(h.r)}`), H1 = hot.map(h => () => daj(h, text(h), `${h.n}, ${text(h)}`, h.suma ? "hmh" : "hmh bez", HM.h === h.k, vyber(h.k, null))), P1 = pam.map(p => () => { const n = pn(p); daj(p, n.length > 15 ? n.slice(0, 14).trim() + "…" : n, n, "hmm", HM.p === p.n, vyber(null, p.n)); });
    /* Vybraný bod, potom striedavo hotely a pamiatky, aby pri zhustení ostali popisy oboch. */
    const iH = hot.findIndex(h => h.k === HM.h), iP = pam.findIndex(p => p.n === HM.p); if (iH >= 0) H1.splice(iH, 1)[0](); if (iP >= 0) P1.splice(iP, 1)[0](); while (H1.length || P1.length) { H1.shift()?.(); H1.shift()?.(); P1.shift()?.(); }
    /* Popis kruhu na prvom voľnom mieste jeho obvodu. */ obs.push(...male);
    for (const k of kr) for (const u of [-90, 90, -60, 60, -120, 120, 0, 180]) { const px = (c.x + k / R * 50 * Math.cos(u * Math.PI / 180)) / 100 * W, py = (c.y + k / R * 50 * Math.sin(u * Math.PI / 180)) / 100 * W; if (px < 26 || px > W - 26 || py < 10 || py > W - 10 || !volne(px, py, 22, 9)) continue; const e = el("span", "hmk", k < 1 ? `${k * 1000} m` : `${k} km`); e.style.left = px + "px"; e.style.top = py + "px"; pl.append(e); break; }
    /* Body sú blízko seba, preto platí ten, ktorý je k prstu najbližšie. */
    pl.addEventListener("click", e => { if (!e.detail) return; let naj = null, dl = 40; for (const b of pl.querySelectorAll(".pin")) { const q = b.getBoundingClientRect(), t = Math.hypot(Math.max(q.left - e.clientX, 0, e.clientX - q.right), Math.max(q.top - e.clientY, 0, e.clientY - q.bottom)) + Math.hypot((q.left + q.right) / 2 - e.clientX, (q.top + q.bottom) / 2 - e.clientY) / 10; if (t < dl) { dl = t; naj = b; } } e.stopPropagation(); naj?.onclick(); }, true);
    const zm = f => { HM.pos = [(o.scrollLeft + o.clientWidth / 2) / W, (o.scrollTop + o.clientHeight / 2) / W]; HM.z = Math.min(6, Math.max(1, HM.z * f)); nakresli(); }, pl1 = kruh("plus", T("Priblížiť"), () => zm(1.6)), mi = kruh("minus", T("Oddialiť"), () => zm(1 / 1.6)); pl1.disabled = HM.z >= 6; mi.disabled = HM.z <= 1; z.append(pl1, mi);
    o.append(pl); o.onscroll = () => { HM.pos = [(o.scrollLeft + o.clientWidth / 2) / W, (o.scrollTop + o.clientHeight / 2) / W]; };
    const h = hot.find(y => y.k === HM.h), p = pam.find(y => y.n === HM.p);
    if (h) {
      const vr = el("div", "vrch"), nz = el("div"), k = el("div", "kup"), u = el("ul"); nz.append(el("h3", "", h.n), el("p", "meta", `${DRUH[h.d]} · ${hodn(h.r)}${M.ostrov ? "" : " · " + T`${kmt(h.km)} od centra`}`)); vr.append(nz); if (h.suma) vr.append(el("div", "cena", T`asi ${h.suma} €`));
      for (const [q, km] of M.pamiatky.map(q => [q, J.km(h, q)]).sort((a, b) => a[1] - b[1]).slice(0, 3)) u.append(el("li", "", `${pn(q)}: ${cestou(km)}`));
      if (x) k.append(tlac(h === V ? T("Vybraný") : T("Vybrať"), () => { vybrany = h.k; kresli(); }, "", h === V ? "ok" : undefined)); k.append(ext("Booking", kHotelu(h)), ext(T("Mapa"), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.n + ", " + m)}`, "slabe")); d.append(vr, u, k);
    } else if (p) {
      d.append(el("h3", "", pn(p)), el("p", "meta", T("Najbližšie ubytovanie")));
      for (const [q, km] of hot.map(q => [q, J.km(p, q)]).sort((a, b) => a[1] - b[1]).slice(0, 4)) { const b = tlac("", vyber(q.k, null), "okno"), L = el("span"); L.append(el("b", "", q.n), el("small", "", cestou(km))); b.append(L, el("b", "", text(q))); d.append(b); }
    }
    w.replaceChildren(o, z, d, el("p", "meta", T("Kruhy ukazujú vzdialenosť od centra vzdušnou čiarou. Hotely sú krúžky, pamiatky štvorčeky. Ťuknite na ne."))); const s = HM.pos || (h || p ? [bx(h || p) / 100, by(h || p) / 100] : [0.5, 0.5]); o.scrollLeft = s[0] * W - o.clientWidth / 2; o.scrollTop = s[1] * W - o.clientHeight / 2;
  };
  nakresli(); requestAnimationFrame(() => { if (w.isConnected) nakresli(); }); return w;
}
