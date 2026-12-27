"use strict";
/* Kto letenku predáva, aká stará je jej cena a či sa ešte dá kúpiť. Pri otvorení výletu potichu overí lety Ryanairu naživo;
   let, ktorý sa už kúpiť nedá, označí a do obnovenia údajov vyradí z ponuky. */
/* Výsledok živého overenia z odchod.js: {prec: vypredané, c: cena, o: čas} alebo null. */
const naZivo = l => { const z = ZIVE.get(klucL(l)); return z && !z.chyba ? { prec: z.c == null, c: z.c, o: new Date(z.kedy).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }) } : null; };
const cezKoho = l => (J.priamo(l.a) ? T("kúpa priamo u aerolínie") : T("kúpa cez Aviasales"));
function vekCeny(l) {
  const z = naZivo(l); if (z?.c != null) return T`cena overená o ${z.o}`; if (z?.prec) return T("už sa nedá kúpiť");
  if (odInych(l)) return l.n ? T`cenu našli iní cestujúci ${datum(l.n)}` : T("cenu našli iní cestujúci"); return l.n ? T`cena z ${datum(l.n)}` : "";
}
const predajcaText = l => [vekCeny(l), !naZivo(l)?.prec && cezKoho(l)].filter(Boolean).join(" · ");
/* Krátko pri tlačidle na kúpu. */
const nepriamo = x => [x.t, x.s].some(l => !J.priamo(l.a));
const uKupy = x => (nepriamo(x) ? T("cez sprostredkovateľa") : T("priamo u aerolínie"));
const sprostredkovatel = () => info(T("Kúpa cez Aviasales"), T("Aviasales letenky nepredáva, porovná predajcov a pošle vás k tomu, ktorého si vyberiete. Môže to byť aerolínia aj cestovná agentúra."), T("Ak je v ponuke priamo aerolínia, vyberte ju, aj keď je o pár eur drahšia. Zmeny a vrátenie peňazí potom riešite s ňou, nie s agentúrou."), T("Pri neznámej agentúre si pred platbou pozrite recenzie a konečnú cenu."));
/* Vypredaný let (zistí ho odchod.js) do obnovenia údajov vyradíme z ponuky. */
function vyradLet(l) { const k = klucL(l); for (const q of [D, VSETKO]) if (q) q.lety = q.lety.filter(y => klucL(y) !== k); if (D.vsetky) D.vsetky = VSETKO.lety; }
const mrtve = x => [x.t, x.s].filter(l => naZivo(l)?.prec);
/* Karta nad cenou, keď sa niektorý let už nedá kúpiť. */
function mrtvaKarta(x, naLety) {
  const v = mrtve(x); if (!v.length) return null; const k = el("section", "karta mrtva"), w = el("div", "akcie");
  k.append(el("h2", "", T("Tento výlet už takto nekúpite")), el("p", "", T`Let ${v.map(l => `${l.z} → ${l.k}`).join(", ")} je vypredaný alebo sa nepredáva za základnú cenu. Z ponuky sme ho vyradili.`)); w.append(tlac(T("Pozrieť iné termíny"), naLety, "hl", "kal")); k.append(w); return k;
}
