"use strict";
/* Prekreslenie nesmie človeku zobrať miesto: vráti zameranie klávesnice a čítačky aj posun pásov, dáta načítané na pozadí neposunú zoznam pod prstom. */
const mPopis = e => e.getAttribute("aria-label") || e.textContent.trim(), mObr = () => S.typ + "/" + S.pohlad;
/* Tlačidlo si pamätáme podľa najbližšieho prvku s id, názvu a poradia; po prekreslení je to už iný prvok. */
function mKluc(e) {
  const r = e && e !== document.body && !e.id && e.matches("button,a,summary,[tabindex]") && e.closest("[id]"); if (!r) return null; const c = []; for (let q = e; q !== r; q = q.parentElement) c.unshift([...q.parentElement.children].indexOf(q));
  return { e, id: r.id, c, tag: e.tagName, n: mPopis(e) };
}
function mNajdi(k) {
  if (k.e.isConnected) return k.e; const r = document.getElementById(k.id); if (!r) return null; const p = k.c.reduce((q, i) => q?.children[i], r), sedi = p?.tagName === k.tag; if (sedi && mPopis(p) === k.n) return p;
  const v = [...r.querySelectorAll(k.tag)].filter(q => mPopis(q) === k.n); return v.length === 1 ? v[0] : sedi ? p : null;
}
const mStratene = () => { const a = document.activeElement; return !a || a === document.body || a.tagName === "DIALOG" || !a.getClientRects().length; }, mZameraj = k => { if (k && mStratene()) mNajdi(k)?.focus({ preventScroll: true }); };
let mOkno = "", mPred = null, mPanel = null, mCas, mDole = 0, mPohyb = -1e9;
function miestoPred() {
  clearTimeout(mCas); mCas = 0; const p = [...document.querySelectorAll("#prevas .naposl,#ulo .naposl,#plan .terminy,.cmpw")].filter(e => e.scrollLeft > 0).map(e => { const r = e.closest("[id]"), t = "." + e.classList[0]; return [r.id, t, [...r.querySelectorAll(t)].indexOf(e), e.scrollLeft]; });
  return { k: mKluc(document.activeElement), o: mOkno, p };
}
function miestoPo(m) {
  const o = mOkno = mObr(), kb = S.typ === "plan" && document.querySelector(".kupbar"); if (kb) document.body.style.setProperty("--kb", kb.offsetHeight + "px"); /* lišta Kúpiť má podľa písma rôznu výšku */
  if (o === m.o) { for (const [id, t, i, x] of m.p) { const e = document.getElementById(id)?.querySelectorAll(t)[i]; if (e && !e.scrollLeft) e.scrollLeft = x; } mZameraj(m.k); return; }
  /* Do detailu výletu a späť na tú istú kartu. */
  if (S.typ === "plan") { mPred = m.k && { k: m.k, o: m.o }; if (m.k && mStratene()) document.querySelector("#plan .hh .kruh")?.focus({ preventScroll: true }); } else if (mPred) { if (mPred.o === o) mZameraj(mPred.k); mPred = null; }
}
/* Panel: po zavretí sa zameranie vráti na tlačidlo, ktoré ho otvorilo, aj keď sa medzitým prekreslilo. */
const panelPred = () => { mPanel = mKluc(document.activeElement); };
document.getElementById("panel").addEventListener("close", () => { const k = mPanel; mPanel = null; setTimeout(() => { if (!document.querySelector("dialog[open]")) mZameraj(k); }); });
/* Prekreslenie, o ktoré si človek nepýtal: viac naraz sa spojí do jedného, počká na zdvihnutý prst a koniec posúvania a karta pod očami ostane, kde bola. */
for (const [u, f] of [["pointerdown", () => { mDole = performance.now(); }], ["pointerup", () => { mDole = 0; mPohyb = performance.now(); }], ["pointercancel", () => { mDole = 0; }], ["scroll", () => { mPohyb = performance.now(); }]]) addEventListener(u, f, { passive: true, capture: true });
const mKusy = () => [...document.querySelectorAll("#prevas>*,#zoznam>*,#okna>*,#ulo>*,#plan>*,#plan .obs>*")], mNazov = e => (e.querySelector("b,h2,h3") || e).textContent.slice(0, 60);
function kotva() {
  if (scrollY < 1) return () => {}; const e = mKusy().find(q => { const r = q.getBoundingClientRect(); return r.height && r.bottom > 60 && !q.classList.contains("obs"); }); if (!e) return () => {}; const n = mNazov(e), y = e.getBoundingClientRect().y;
  return () => { const z = e.isConnected ? e : mKusy().find(q => mNazov(q) === n), d = z ? z.getBoundingClientRect().y - y : 0; if (Math.abs(d) >= 1) scrollBy({ top: d, behavior: "instant" }); };
}
function tichoKresli() {
  clearTimeout(mCas); mCas = setTimeout(() => { const t = performance.now(); if (mDole && t - mDole < 3000 || t - mPohyb < 200) return tichoKresli(); if (!D) return; const k = kotva(); kresli(); k(); }, 60);
}
