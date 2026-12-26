#!/usr/bin/env node
/* Ceny ubytovania (Xotelo) pre najlacnejšie viacdňové výlety. Výsledok: docs/ceny.js
   Kľúč "Mesto|príchod|odchod" -> [[kľúč hotela, názov, druh, hodnotenie, km od centra, € Booking/noc, € najnižšie/noc, kde]] */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { json, vsetky, upozorni } = require("./zber.js"), SUK = require("./sukromne.js");
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, "nastavenia.json"), "utf8")), cfg = CFG.ubytovanie, CIEL = path.join(__dirname, "docs/ceny.js");
const nacitaj = f => { const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs", f), "utf8"))(w); return w; };
const vaha = h => (h.r * h.c + 4 * 40) / (h.c + 40);

function vylety(D) {
  const od = J.plus(new Date().toLocaleDateString("sv"), 1), m = new Map();
  for (const x of J.kombinuj(D, { typ: "viac", od })) { const k = [x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|"); if (!m.has(k) || m.get(k).cena > x.cena) m.set(k, { k, m: x.m, a: J.prichod(x), b: x.s.o.slice(0, 10), noci: J.hotelNoci(x), cena: x.cena }); }
  const mesta = new Map();
  for (const v of [...m.values()].sort((a, b) => a.cena - b.cena)) { const l = mesta.get(v.m) || []; if (l.length < cfg.terminov_na_mesto && !l.some(y => y.noci === v.noci)) l.push(v); mesta.set(v.m, l); }
  return [...mesta.values()].slice(0, cfg.miest);
}
const kandidati = M => { const v = M.hotely.map(h => ({ ...h, km: J.km(M.c, h) })).filter(h => h.r >= 3.9 && h.km <= (M.ostrov ? 45 : 3.5)).sort((a, b) => vaha(b) - vaha(a));
  const p = Math.ceil(cfg.hotelov / 4); return [...v.filter(h => h.d === "h").slice(0, cfg.hotelov - 2 * p), ...v.filter(h => h.d === "p").slice(0, p), ...v.filter(h => h.d === "a").slice(0, p)]; };
const cena = (v, h) => json("https://data.xotelo.com/api/rates?" + new URLSearchParams({ hotel_key: h.k, chk_in: v.a, chk_out: v.b, currency: "EUR", adults: 2, rooms: 1 }), { headers: { "User-Agent": "letenky-mobil/1.0" } }).then(r => {
  const s = (r.result?.rates || []).filter(x => x.rate > 5); if (!s.length) return [];
  const b = s.find(x => x.code === "BookingCom"), n = s.reduce((a, x) => (x.rate < a.rate ? x : a));
  return [{ v, h, b: b?.rate || 0, n: n.rate, kde: n.name }];
});
/* Výlety, ktorých skutočná cena (letenky, doprava, ubytovanie) je pod limitom a sú nové alebo aspoň o X % lacnejšie. */
function moznosti(D, V, u, vynechat = []) {
  const zajtra = J.plus(new Date().toLocaleDateString("sv"), 1), von = [], dop = x => x.cena * u.osob + J.doprava(x, u.osob, {}).ciel;
  const skus = (typ, x, suma, h) => { if (D.letiska[x.t.k]?.kraj !== "SK" && !vynechat.includes(x.m)) von.push({ typ, x, suma, h }); };
  for (const x of J.kombinuj(D, { typ: "den", od: zajtra })) skus("den", x, dop(x));
  for (const x of J.kombinuj(D, { typ: "viac", od: zajtra })) {
    const h = (V[[x.m, J.prichod(x), x.s.o.slice(0, 10)].join("|")] || []).filter(y => y[5] && y[3] >= u.hodnotenie_od).sort((a, b) => a[5] - b[5])[0];
    if (h) skus("viac", x, dop(x) + J.pobyt(h[5], J.hotelNoci(x), Math.ceil(u.osob / 2), cfg.dane_a_poplatky), h);
  }
  return von;
}
function vyhodne(D, V, stav, u = CFG.upozornit_spolu, pokles = CFG.upozornit_pri_zlacneni_o_percent, vynechat = []) {
  const dnes = new Date().toLocaleDateString("sv"), von = [], naj = new Map();
  for (const y of moznosti(D, V, u, vynechat)) { const k = [y.typ, J.kluc(y.x)].join("|"); if (y.suma <= u[y.typ + "_do_eur"] && (!naj.has(k) || naj.get(k).suma > y.suma)) naj.set(k, y); }
  for (const [k, y] of naj) if (stav[k] == null || y.suma <= stav[k] * (1 - pokles / 100)) { stav[k] = Math.round(y.suma); von.push(y); }
  for (const k of Object.keys(stav)) if (k.split("|")[3] <= dnes) delete stav[k];
  return von.sort((a, b) => a.suma - b.suma);
}
/* Nedeľný súhrn: najlepší jednodňový a dva viacdňové výlety z rôznych miest (cena, čas na mieste, zľava oproti bežnej cene). */
function suhrn(D, V, u, vynechat = []) {
  const B = J.bezne(D), l = moznosti(D, V, u, vynechat).map(y => ({ ...y, pct: J.hodnot(y.x, B)?.pct || 0 })).map(y => ({ ...y, s: (1 + Math.max(0, y.pct) / 50) * Math.sqrt(y.x.hodin) / y.suma })).sort((a, b) => b.s - a.s), von = [];
  const ber = (typ, n) => { for (const y of l) { if (von.length >= n) return; if ((!typ || y.typ === typ) && !von.some(z => z.x.m === y.x.m)) von.push(y); } };
  ber("den", 1); ber("viac", 3); ber(null, 3); return von;
}
/* Nedeľa, za ktorú treba poslať súhrn, alebo null. Zmeškanú nedeľu dobehne pri ďalšej kontrole. */
const nedela = (dnes, posledna) => { const n = J.plus(dnes, -J.dow(dnes)); return posledna === n || (!posledna && n !== dnes) ? null : n; };
async function oznam(D, V, dnes = new Date().toLocaleDateString("sv")) {
  if (!CFG.upozornit_spolu || process.argv.includes("--ticho")) return;
  if (!process.env.NTFY_TEMA) return console.log("Upozornenia: chýba NTFY_TEMA, nič neposielam ani neoznačujem.");
  const { n, nove } = SUK.preber(), stav = SUK.stav(), u = n ? { ...CFG.upozornit_spolu, osob: n.osob, den_do_eur: n.den, viac_do_eur: n.viac, hodnotenie_od: n.hod } : CFG.upozornit_spolu;
  const d = s => `${+s.slice(8, 10)}. ${+s.slice(5, 7)}.`, kedy = x => d(x.t.o) + (x.noci ? " – " + d(x.s.o) : ""), dalsie = k => (k > 0 ? `\nĎalšie v appke: ${k}` : ""), e = c => c.toFixed(2).replace(".", ",") + " €";
  // Stav sa uloží až po prijatí správy serverom, inak sa skúsi znova pri ďalšej kontrole.
  if (nove) await upozorni("Letenky: nastavenie prevzaté", `Uložené výlety: ${n.ulozene.length}, vynechané mestá: ${n.navstivene.length}. Limit pre ${n.osob}: jeden deň ${n.den} €, viac dní ${n.viac} €.`);
  if (n) { const s = { ...stav.ulozene }, z = SUK.straz(D, n, s);
    if (!z.length || await upozorni(`Uložený výlet ${z[0].x.m} ${z[0].x.cena < z[0].bolo ? "zlacnel" : "zdražel"}: ${e(z[0].x.cena)}`, z.slice(0, 5).map(y => `${y.x.m}, ${kedy(y.x)}: ${e(y.bolo)} → ${e(y.x.cena)} na osobu`).join("\n") + dalsie(z.length - 5), "#v=" + J.zabal(z[0].x, u.osob))) { stav.ulozene = s; SUK.ulozStav(stav); }
    console.log(`Uložené výlety: ${n.ulozene.length} strážených, ${z.length} zmien ceny`); }
  const tipy = { ...stav.tipy }, v = vyhodne(D, V, tipy, u, undefined, n?.navstivene), m = new Set(), t = v.filter(y => !m.has(y.typ + y.x.m) && m.add(y.typ + y.x.m)).slice(0, 5);
  if (!t.length || await upozorni(`Výhodné výlety pre ${u.osob}: ${t[0].x.m} asi ${Math.round(t[0].suma)} €`, t.map(y => `${y.x.m}, ${kedy(y.x)}: asi ${Math.round(y.suma)} € spolu, letenky ${Math.round(y.x.cena * u.osob)} €${y.h ? ` (hotel ${y.h[1]}, ${y.h[3]}/5)` : " (jeden deň)"}`).join("\n") + dalsie(v.length - t.length), "#v=" + J.zabal(t[0].x, u.osob, t[0].h?.[0]))) { stav.tipy = tipy; SUK.ulozStav(stav); }
  else console.log("Upozornenia: správu sa nepodarilo odoslať, skúsim znova nabudúce.");
  const ned = n?.suhrn === false ? null : nedela(dnes, stav.suhrn);
  if (ned) { const w = suhrn(D, V, u, n?.navstivene);
    if (w.length && await upozorni(`Nedeľný súhrn: ${w.map(y => y.x.m).join(", ")}`, w.map((y, i) => `${i + 1}. ${y.x.m}, ${kedy(y.x)}: asi ${Math.round(y.suma)} € pre ${u.osob} (letenky ${Math.round(y.x.cena * u.osob)} €)${y.h ? ` aj s hotelom ${y.h[1]}` : ", jeden deň"}, ${Math.floor(y.x.hodin)} h na mieste${y.pct >= 10 ? `, letenky o ${y.pct} % pod bežnou cenou` : ""}`).join("\n"), "#v=" + J.zabal(w[0].x, u.osob, w[0].h?.[0]), w.map(y => [y.x.m, "#v=" + J.zabal(y.x, u.osob, y.h?.[0])]))) { stav.suhrn = ned; SUK.ulozStav(stav); }
    console.log(`Nedeľný súhrn: ${w.map(y => `${y.x.m} ${Math.round(y.suma)} €`).join(", ")}`); }
  console.log(`Upozornenia: ${v.length} výhodných výletov, v správe ${t.length}`);
}
async function main() {
  const D = nacitaj("data.js").DATA; D.lety = D.lety.map(([a, z, k, o, p, c, e]) => ({ a, z, k, o, p, c, e }));
  let S = null; try { S = nacitaj("ceny.js").CENY; } catch {}
  if (!process.argv.includes("--znova") && S?.kedy && S.kedy >= D.kedy) { console.log("Ubytovanie je k dnešným letom už skontrolované."); return oznam(D, S.v); }
  const V = {}, zapis = x => (V[x.v.k] ??= []).push([x.h.k, x.h.n, x.h.d, x.h.r, +x.h.km.toFixed(1), x.b, x.n, x.kde]);
  const z = vylety(D).map(l => { try { return { l, h: kandidati(Object.values(nacitaj(`mesta/${J.slug(l[0].m)}.js`).MESTO)[0]) }; } catch { return null; } }).filter(x => x?.h.length);
  const r1 = await vsetky(z.flatMap(x => x.h.map(h => ({ v: x.l[0], h }))), cfg.naraz, u => cena(u.v, u.h), 3000); r1.vysl.forEach(zapis);
  // Ďalšie termíny už len pri hoteloch, ktoré v prvom termíne vyšli najvýhodnejšie.
  const u2 = z.flatMap(x => { const n = r1.vysl.filter(y => y.v === x.l[0]).sort((a, b) => a.n / (a.h.r - 2.5) - b.n / (b.h.r - 2.5)).slice(0, 10).map(y => y.h); return x.l.slice(1).flatMap(v => n.map(h => ({ v, h }))); });
  const r2 = await vsetky(u2, cfg.naraz, u => cena(u.v, u.h), 3000); r2.vysl.forEach(zapis);
  if (!Object.keys(V).length) throw new Error("žiadne ceny ubytovania");
  fs.writeFileSync(CIEL + ".tmp", "window.CENY=" + JSON.stringify({ kedy: new Date().toISOString(), dane: cfg.dane_a_poplatky, v: V }) + ";\n"); fs.renameSync(CIEL + ".tmp", CIEL);
  console.log(`Ubytovanie: ${Object.keys(V).length} termínov v ${z.length} mestách, ${r1.vysl.length + r2.vysl.length} cien, ${r1.chyby + r2.chyby} chýb`);
  await oznam(D, V);
}
module.exports = { vyhodne, oznam, suhrn, nedela };
if (require.main === module && process.argv.includes("--len-oznam")) { const D = nacitaj("data.js").DATA; D.lety = D.lety.map(([a, z, k, o, p, c, e]) => ({ a, z, k, o, p, c, e })); oznam(D, nacitaj("ceny.js").CENY.v); }
else if (require.main === module) main().catch(e => { console.error("Ubytovanie: " + e.message); process.exit(1); });
