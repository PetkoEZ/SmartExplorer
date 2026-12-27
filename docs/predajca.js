"use strict";
/* Kto letenku predáva, aká stará je jej cena a či sa ešte dá kúpiť. Pri otvorení výletu potichu overí lety Ryanairu naživo;
   let, ktorý sa už kúpiť nedá, označí a do obnovenia údajov vyradí z ponuky. */
const NAZIVO = new Map(), OVER_MIN = 10 * 60e3;
const cezKoho = l => (J.priamo(l.a) ? T("kúpa priamo u aerolínie") : T("kúpa cez Aviasales"));
function vekCeny(l) {
  const z = NAZIVO.get(klucL(l)); if (z?.c != null) return T`cena overená o ${z.o}`; if (z?.prec) return T("už sa nedá kúpiť");
  if (odInych(l)) return l.n ? T`cenu našli iní cestujúci ${datum(l.n)}` : T("cenu našli iní cestujúci"); return l.n ? T`cena z ${datum(l.n)}` : "";
}
const predajcaText = l => [vekCeny(l), !NAZIVO.get(klucL(l))?.prec && cezKoho(l)].filter(Boolean).join(" · ");
/* Krátko pri tlačidle na kúpu. */
const nepriamo = x => [x.t, x.s].some(l => !J.priamo(l.a));
const uKupy = x => (nepriamo(x) ? T("cez sprostredkovateľa") : T("priamo u aerolínie"));
const sprostredkovatel = () => info(T("Kúpa cez Aviasales"), T("Aviasales letenky nepredáva, porovná predajcov a pošle vás k tomu, ktorého si vyberiete. Môže to byť aerolínia aj cestovná agentúra."), T("Ak je v ponuke priamo aerolínia, vyberte ju, aj keď je o pár eur drahšia. Zmeny a vrátenie peňazí potom riešite s ňou, nie s agentúrou."), T("Pri neznámej agentúre si pred platbou pozrite recenzie a konečnú cenu."));
/* Overenie je tiché: keď sa nepodarí, ostane cena z rannej kontroly. */
async function overNazivo(x) {
  if (window.OBCHOD || !navigator.onLine || x.t.o.slice(0, 10) < dnesD()) return;
  const L = [x.t, x.s].filter(l => l.a === "FR" && !(Date.now() - NAZIVO.get(klucL(l))?.t < OVER_MIN)); if (!L.length) return;
  for (const l of L) NAZIVO.set(klucL(l), { ...NAZIVO.get(klucL(l)), t: Date.now() }); let ine0 = false;
  await Promise.all(L.map(async l => { const k = klucL(l), kedy = () => ({ t: Date.now(), o: new Date().toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }) });
    try { const c = await zivaCena(l); if (c == null) { NAZIVO.set(k, { ...kedy(), prec: true }); for (const q of [D, VSETKO]) q.lety = q.lety.filter(y => klucL(y) !== k); if (D.vsetky) D.vsetky = VSETKO.lety; ine0 = true; }
      else { NAZIVO.set(k, { ...kedy(), c }); if (c !== l.c) { ine0 = true; for (const y of new Set([l, ...VSETKO.lety.filter(q => klucL(q) === k)])) { y.pred = y.c; y.c = c; } } } } catch { NAZIVO.delete(k); } }));
  if (S.typ !== "plan" || !P || idV(P.x) !== idV(x)) return; if (ine0) { P.x.cena = Math.round((P.x.t.c + P.x.s.c) * 100) / 100; P.ine = P.casy = null; }
  if (!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || "")) kresli();
}
const mrtve = x => [x.t, x.s].filter(l => NAZIVO.get(klucL(l))?.prec);
/* Karta nad cenou, keď sa niektorý let už nedá kúpiť. */
function mrtvaKarta(x, naLety) {
  const v = mrtve(x); if (!v.length) return null; const k = el("section", "karta mrtva"), w = el("div", "akcie");
  k.append(el("h2", "", T("Tento výlet už takto nekúpite")), el("p", "", T`Let ${v.map(l => `${l.z} → ${l.k}`).join(", ")} je vypredaný alebo sa nepredáva za základnú cenu. Z ponuky sme ho vyradili.`)); w.append(tlac(T("Pozrieť iné termíny"), naLety, "hl", "kal")); k.append(w); return k;
}
