"use strict";
/* Kto letenku predáva, aká stará je jej cena a či sa ešte dá kúpiť. Pri otvorení výletu potichu overí lety Ryanairu naživo;
   let, ktorý sa už kúpiť nedá, označí a do obnovenia údajov vyradí z ponuky. */
/* Výsledok živého overenia z odchod.js: {prec: vypredané, c: cena} alebo null. */
const naZivo = l => { const z = ZIVE.get(klucL(l)); return z && !z.chyba ? { prec: z.c == null, c: z.c } : null; };
const cezKoho = l => (J.priamo(l.a) ? T("kúpa priamo u aerolínie") : T("kúpa cez Aviasales"));
/* Let bez vlastného dátumu je z poslednej kontroly svojho zdroja. Pri letoch na ďalšie mesiace bez dátumu vek nepoznáme. */
const denCeny = l => { const t = !l.dalej && D.zdroje.find(z => z.id === l.a)?.kedy; return t ? new Date(t).toLocaleDateString("sv") : ""; };
/* Wizz Air server obnovuje aj popoludní; D.wz hovorí, ktoré trasy a kedy. */
const casWizz = l => (l.a === "W6" && D.wz?.trasy?.some(([d, k, a, b]) => ((l.z === d && l.k === k) || (l.z === k && l.k === d)) && l.o.slice(0, 10) >= a && l.o.slice(0, 10) <= b) ? D.wz.kedy : l.a === "W6" && !l.dalej && D.zdroje.find(z => z.id === "W6")?.kedy) || "";
function vekCeny(l) {
  const z = naZivo(l); if (z?.c != null) return ""; /* čas overenia je pod letmi */ if (z?.prec) return T("už sa nedá kúpiť");
  if (!jeVyv()) return odInych(l) ? T("cenu našli iní cestujúci") : ""; if (odInych(l)) return l.n ? T`cenu našli iní cestujúci ${datum(l.n)}` : T("cenu našli iní cestujúci"); const w = casWizz(l); if (w) return T`cena: ${kedyText(w)}`; const d = l.n || denCeny(l); return d ? T`cena z ${datum(d)}` : "";
}
const predajcaText = l => [vekCeny(l), !naZivo(l)?.prec && cezKoho(l)].filter(Boolean).join(" · ");
/* Krátko pri tlačidle na kúpu. */
const nepriamo = x => [x.t, x.s].some(l => !J.priamo(l.a));
const uKupy = x => { const v = [x.t, x.s].filter(l => l.a !== "FR").map(vekCeny).find(Boolean); return (nepriamo(x) ? T("cez sprostredkovateľa") : T("priamo u aerolínie")) + (v ? " · " + v : ""); };
const sprostredkovatel = () => info(T("Kúpa cez Aviasales"), T("Aviasales letenky nepredáva, porovná predajcov a pošle vás k tomu, ktorého si vyberiete. Môže to byť aerolínia aj cestovná agentúra."), T("Ak je v ponuke priamo aerolínia, vyberte ju, aj keď je o pár eur drahšia. Zmeny a vrátenie peňazí potom riešite s ňou, nie s agentúrou."), T("Pri neznámej agentúre si pred platbou pozrite recenzie a konečnú cenu."));
/* Vypredané lety si telefón pamätá aj po zatvorení appky, inak by sa do ďalšej kontroly vrátili do ponuky. Platí len pre údaje staršie ako zistenie, najviac dva dni. */
const citajMrtve = () => { try { return JSON.parse(localStorage.getItem("mrtve")) || {}; } catch { return {}; } };
function zapisMrtve(fn) { const m = citajMrtve(); fn(m); for (const k of Object.keys(m)) if (!(Date.now() - m[k] < 2 * 864e5)) delete m[k]; try { localStorage.setItem("mrtve", JSON.stringify(m)); } catch {} }
function bezMrtvych() { const m = citajMrtve(), t = Date.parse(VSETKO.kedy); if (Object.values(m).some(d => d > t)) VSETKO.lety = VSETKO.lety.filter(l => !(m[klucL(l)] > t)); }
/* Vypredaný let (zistí ho odchod.js) do obnovenia údajov vyradíme z ponuky. */
function vyradLet(l) { const k = klucL(l); zapisMrtve(m => { m[k] = Date.now(); }); for (const q of [D, VSETKO]) if (q) q.lety = q.lety.filter(y => klucL(y) !== k); if (D.vsetky) D.vsetky = VSETKO.lety; }
const mrtve = x => [x.t, x.s].filter(l => naZivo(l)?.prec);
/* Karta nad cenou, keď sa niektorý let už nedá kúpiť. */
function mrtvaKarta(x, naLety) {
  const v = mrtve(x); if (!v.length) return null; const k = el("section", "karta mrtva"), w = el("div", "akcie");
  k.append(el("h2", "", T("Tento výlet už takto nekúpite")), el("p", "", T`Let ${v.map(l => `${l.z} → ${l.k}`).join(", ")} je vypredaný alebo sa nepredáva za základnú cenu. Z ponuky sme ho vyradili.`)); w.append(tlac(T("Pozrieť iné termíny"), naLety, "hl", "kal")); k.append(w); return k;
}
