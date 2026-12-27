"use strict";
/* Praktické rady k pamiatkam: koľko času, či treba lístok vopred, kedy je menej ľudí. Údaje sú v tipy.js a načítajú sa až s mestom. */
let tipyStav = 0; const tipyCaka = [];
/* Zavolá ok(), keď sú rady načítané; bez nich ide appka ďalej tak ako doteraz. */
function tipyNacitaj(ok) {
  if (tipyStav === 2) return ok(); tipyCaka.push(ok); if (tipyStav) return; tipyStav = 1;
  const h = () => { tipyStav = 2; tipyCaka.splice(0).forEach(f => f()); }; skript("tipy.js?v=" + (document.querySelector("script[src*='radypam.js']")?.src.split("v=")[1] || ""), h, h);
}
/* Opravy údajov mesta: slovenské názvy, preč s tým, čo sa navštíviť nedá, doplnené známe miesta, čas návštevy a zatvorené miesta. */
function upravMesto(m, M, X = window.TIPY) {
  if (!M || !X || M.upr) return M; const von = new Set(X.von), P0 = M.pamiatky.filter(p => !von.has(p.q)), mame = new Set(P0.map(p => p.q)); P0.push(...(X.d[m] || []).filter(p => !mame.has(p.q)).map(p => ({ ...p })));
  for (const p of P0) { if (X.n[p.q]) p.n = X.n[p.q]; if (/\{\{/.test(p.v || "")) p.v = "platené"; const t = X.t[p.q]; if (!t) continue; p.tip = t; if (t[0]) p.min = t[0]; if (t[2] === 4) p.h = "off"; }
  P0.sort((a, b) => b.z - a.z); return Object.assign(M, { pamiatky: P0, meno: m, upr: true });
}
const TIPL = ["", "", "Lístok radšej vopred", "Treba vybaviť vopred", "Zatvorené"], tipLis = t => (TIPL[t[2]] ? T(TIPL[t[2]]) : ""), tipCas = p => (p.tip?.[0] ? (p.tip[1] ? T`návšteva ${p.tip[0]} min` : T`návšteva asi ${p.tip[0]} min (odhad)`) : "");
/* Rada k jednej pamiatke; M = mesto, ak chceme aj lacné jedlo v okolí. */
function tipRiadok(p, M) {
  const t = p.tip, von = []; if (t) { const r = el("p"), s = [tipLis(t), tipCas(p)].filter(Boolean).join(" · "); if (s) r.append(el("b", t[2] > 1 ? "poz" : "", s.replace(/^./, c => c.toUpperCase()) + ". ")); r.append(t[JAZ === "en" ? 4 : 3] + " ", ext(t[2] === 2 || t[2] === 3 ? T("Oficiálne lístky") : T("Oficiálny web"), t[5])); von.push(r); }
  const j = M && p.y && t && najblizsie(M, p, new Set(), 0.7).find(q => q.t === 1); if (j) { const r = el("p", "", T("Lacné jedlo blízko: ")); r.append(ext(j.n, mapaJedla(j, M.meno || "")), `, ${kmt(j.km)}`); von.push(r); }
  if (!von.length) return null; const w = el("div", "tip"); w.append(...von); return w;
}
/* Doplní riadok programu: číslo z mapy, dĺžku návštevy a radu; M len pri poslednej pamiatke dňa, aby poradil aj večeru. */
function tipDoRiadku(r, b, M) {
  if (!b.p) return; if (b.c) { const c = el("span", "cis", String(b.c)); c.style.setProperty("--f", `var(--d${b.den % 7 + 1})`); c.setAttribute("aria-label", T`na mape číslo ${b.c}`); r.querySelector(".cas")?.append(c); }
  if (!b.p.tip?.[0] && b.do > b.od) r.querySelector("small")?.append(` · ${T`na mieste asi ${b.do - b.od} min`}`); const t = tipRiadok(b.p, M); if (t) r.append(t);
}
const tipTlac = (p, M) => (p.tip ? tlac(T("Rada"), () => panel(pn(p), () => [tipRiadok(p, M), tipZdroj()].filter(Boolean)), "vyn") : "");
const tipZdroj = () => el("p", "meta", T`Rady sme overili na oficiálnych weboch ${new Date(window.TIPY.kedy).toLocaleDateString(LOC)}. Pred cestou si ich pozrite znova.`);
/* Čo z programu treba vybaviť pred cestou. */
function vopredKarta(PL) {
  const l = PL.flatMap(d => d.body).filter(b => b.p?.tip && (b.p.tip[2] === 2 || b.p.tip[2] === 3)).map(b => b.p).filter((p, i, A) => A.findIndex(q => q.tip[5] === p.tip[5]) === i).sort((a, b) => b.tip[2] - a.tip[2]); if (!l.length) return null;
  const k = riadkova("listok", T`Lístky vopred: ${l.length}`); k.open = VOPO; k.ontoggle = () => { if (k.isConnected) VOPO = k.open; };
  for (const p of l) { const r = el("div", "jr"), z = el("div"); z.append(el("b", "", pn(p)), el("small", "", tipLis(p.tip))); r.append(z, ext(T("Lístky"), p.tip[5])); k.append(r); } k.append(tipZdroj()); return k;
}
let VOPO = false;
/* Vrch sekcie Program: lístky vopred a mapa. */
const programHore = (PL, ...z) => [window.TIPY && vopredKarta(PL), mapaVyletu(PL, ...z)].filter(Boolean);
