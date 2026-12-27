"use strict";
/* Jazyk appky. Slovenské texty v kóde sú kľúče do slovníka en.js; T`asi ${x} €` hľadá „asi {0} €“. Pri prvom spustení rozhodne jazyk telefónu. */
const T = window.Jadro.T, JAZ = (() => { let j; try { j = JSON.parse(localStorage.getItem("letenky") || "{}").jazyk; } catch {} return ["sk", "en"].includes(j) ? j : /^(sk|cs)\b/i.test(navigator.language || "sk") ? "sk" : "en"; })(), LOC = JAZ === "en" ? "en-GB" : "sk";
window.Jadro.jazyk(JAZ === "en" ? window.EN : null);
if (JAZ === "en") {
  document.documentElement.lang = "en"; document.title = T(document.title);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const t = n.data.trim(); if (t && !["SCRIPT", "STYLE"].includes(n.parentNode.tagName)) n.data = n.data.replace(t, () => T(t)); }
  for (const a of ["placeholder", "aria-label"]) for (const e of document.querySelectorAll(`[${a}]`)) e.setAttribute(a, T(e.getAttribute(a)));
}
