"use strict";
/* Provízie: jediné miesto na nastavenie. Prázdne = provízie sú vypnuté, odkazy aj obrazovky sú presne ako bez nich.
   Hodnota je číslo partnera (pridá sa do odkazu: Aviasales marker, Booking aid) alebo celý partnerský odkaz zo siete, v ktorom {odkaz} nahradí cieľovú adresu, napr. "https://…/r?marker=…&u={odkaz}".
   Čísla sú verejné, tajný kľúč (token) sem nikdy nedávajte. Provízia sa týka len cieľa odkazu: do cien, poradia ani výberu ponúk nevstupuje (stráži to test). */
window.PROVIZIA = { aviasales: "", booking: "" };
const provLink = u => J.provizia(u, window.PROVIZIA);
/* Označenie pri odkazoch, z ktorých províziu naozaj máme; inak null. */
function provInfo(...adresy) {
  const kto = [["Aviasales", "aviasales.com"], ["Booking", "booking.com"]].filter(([, w]) => adresy.some(u => new URL(u).hostname.endsWith(w) && provLink(u) !== u)).map(y => y[0]).join(", "); if (!kto) return null;
  const p = el("p", "meta prov", T`Partnerský odkaz: za nákup cez ${kto} môžeme dostať províziu.`);
  p.append(info(T("Provízie"), T("Appka nič nepredáva. Ak nakúpite cez partnerský odkaz, predajca nám môže dať províziu."), T("Poradie, výber ani ceny v appke to neovplyvňuje. Výsledky radíme len podľa toho, čo si zvolíte."), T("Predajca uvidí, že ste prišli z appky. Vaše meno ani e-mail mu neposielame."))); return p;
}
