"use strict";
/* Výcuc o hoteli: čo hovorí pre a čo proti. Skladá sa len z údajov, ktoré naozaj máme (hodnotenie a počet recenzií, cena, poloha, raňajky, jedlo v okolí).
   Texty recenzií z Bookingu nečítame, sú len pre jeho zmluvných partnerov, preto vedľa dávame odkaz priamo na recenzie. */
const median = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
/* Cenu lôžka v hosteli neporovnávame s izbou a cenu, ktorú má len menej známy predajca (nez), nechválime ani neodporúčame.
   h = hotel {r, c, km, suma, nez, b, d, y, x}, V = hotely mesta s cenami, M = mesto. Vráti {za: [[váha, text]], proti: […]} */
function vycuc(h, V, M) {
  const za = [], pr = [], podobne = V.filter(q => q !== h && q.k !== h.k && q.suma && !q.nez && (q.d === "o") === (h.d === "o") && Math.abs(q.r - h.r) <= 0.3), m = podobne.length >= 4 ? median(podobne.map(q => q.suma)) : 0, pct = m && h.suma && !h.nez ? Math.round((1 - h.suma / m) * 100) : 0, lepsich = V.length > 9 ? V.filter(q => J.kvalita(q.r, q.c) > J.kvalita(h.r, h.c)).length / V.length : 1;
  if (h.r >= 4.5 && h.c >= 100) za.push([9, lepsich <= 0.1 ? T("Patrí k najlepšie hodnoteným v meste") : T("Hostia ho hodnotia výborne")]); else if (h.r >= 4.2 && h.c >= 100) za.push([6, T("Hostia sú väčšinou spokojní")]); else if (h.r < 4) pr.push([8, T("Časť hostí spokojná nebola")]);
  if (h.c < 50) pr.push([7, T`Má len ${sklon(h.c, T("recenziu"), T("recenzie"), T("recenzií"))}, hodnotenie je neisté`]); else if (h.c >= 1500) za.push([4, T("Hodnotenie je z veľkého počtu recenzií")]);
  if (pct >= 15) za.push([5 + pct / 10, T`O ${pct} % lacnejší ako podobne hodnotené`]); else if (pct <= -100) pr.push([10, T("Viac ako dvojnásobná cena oproti podobne hodnoteným")]); else if (pct <= -25) pr.push([5 - pct / 20, T`O ${-pct} % drahší ako podobne hodnotené`]);
  if (!M.ostrov) { const pam = M.pamiatky.filter(p => p.y && J.km(h, p) <= 0.9).length; if (h.km <= 0.8) za.push([7, pam >= 3 ? T`V centre, ${sklon(pam, T("pamiatka"), T("pamiatky"), T("pamiatok"))} do 15 minút pešo` : T("V centre, takmer všade dôjdete pešo")]); else if (pam >= 4) za.push([6, T`${sklon(pam, T("pamiatka"), T("pamiatky"), T("pamiatok"))} do 15 minút pešo`]); else if (h.km >= 2.7) pr.push([6, T`Do centra ${kmt(h.km)}, treba rátať s dopravou`]); }
  if (!M.ostrov) { const [b, d] = M.pamiatky.map(p => [p, J.km(h, p)]).sort((a, c) => a[1] - c[1])[0] || []; if (b && d <= 0.5) za.push([8, T`Pár minút pešo: ${pn(b)}`]); }
  const jed = (M.jedla || []).filter(j => j.t === 1 && J.km(h, j) <= 0.6).length; if (jed >= 3) za.push([3, T`${sklon(jed, T("lacný podnik"), T("lacné podniky"), T("lacných podnikov"))} na jedlo do 10 minút pešo`]);
  if (h.d === "o") pr.push([9, T("Hostel: cena môže byť za posteľ v spoločnej izbe")]); if (h.d === "a") pr.push([3, T("Apartmán: overte si prevzatie kľúčov a poplatok za upratovanie")]);
  const zorad = l => l.sort((a, b) => b[0] - a[0]).map(q => q[1]); return { za: zorad(za), proti: zorad(pr) };
}
/* Blok do karty hotela: najviac tri plusy a dve mínusy, pod nimi odkaz na skutočné recenzie. */
function vycucKarta(h, V, M) {
  const v = vycuc(h, V, M), w = el("div", "vycuc"), u = el("ul"); if (!v.za.length && !v.proti.length) return null;
  for (const [t, c, zn, slovo] of [...v.za.slice(0, 3).map(t => [t, "za", "+", T("Výhoda: ")]), ...v.proti.slice(0, 2).map(t => [t, "proti", "−", T("Nevýhoda: ")])]) { const li = el("li", c), z = el("i", "", zn), s = el("span"); z.setAttribute("aria-hidden", "true"); s.append(el("span", "skryte", slovo), t); li.append(z, s); u.append(li); }
  w.append(u); return w;
}
/* Tri odporúčané hotely, každý z iného dôvodu. v = zoznam, ktorý prešiel filtrami. Vráti Map(hotel → štítok) v poradí. */
function vyberHotelov(v, M) {
  const o = new Map(), kv = h => J.kvalita(h.r, h.c), strop = 1.5 * median(v.filter(h => h.suma).map(h => h.suma)), dobre = v.filter(h => h.r >= 4 && h.c >= 50 && !(strop && h.suma > strop)), sc = dobre.filter(h => h.suma && !h.nez), hv = Math.max(...v.map(kv)), hk = Math.min(...v.map(h => h.km)), daj = (h, t) => { if (h && !o.has(h)) o.set(h, t); }, naj = (l, f) => [...l].sort((a, b) => f(a) - f(b))[0]; if (dobre.length < 4) return o;
  daj(naj(sc, h => h.suma / (kv(h) - 2.5)), T("Najlepší pomer ceny a kvality")); { const h = naj(dobre, q => -kv(q)); daj(h, kv(h) >= hv - 1e-9 ? T("Najlepšie hodnotený") : T("Výborne hodnotený za rozumnú cenu")); } daj(naj(sc, h => h.suma), T("Najlacnejší dobre hodnotený")); if (!M.ostrov) { const h = naj(dobre.filter(q => q.r >= 4.3), q => q.km); if (h) daj(h, h.km <= hk + 0.05 ? T("Najbližšie k centru") : T("Dobre hodnotený blízko centra")); }
  return new Map([...o].slice(0, 3));
}
const recenzieLink = h => ext(T`Čítať recenzie (${h.c.toLocaleString(LOC)})`, `https://www.tripadvisor.com/Hotel_Review-${h.k}#REVIEWS`, "slabe");
