#!/usr/bin/env node
/* Ceny ubytovania (Xotelo) pre najlacnejšie viacdňové výlety. Výsledok: docs/ceny.js
   Kľúč "Mesto|príchod|odchod" -> [[kľúč hotela, názov, druh, hodnotenie, km od centra, € Booking/noc, € najnižšie/noc, kde]] */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { json, vsetky } = require("./zber.js");
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "nastavenia.json"), "utf8")).ubytovanie, CIEL = path.join(__dirname, "docs/ceny.js");
const nacitaj = f => { const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs", f), "utf8"))(w); return w; };
const vaha = h => (h.r * h.c + 4 * 40) / (h.c + 40);

function vylety(D) {
  const od = J.plus(new Date().toLocaleDateString("sv"), 1), m = new Map();
  for (const x of J.kombinuj(D, { typ: "viac", od })) { const k = [x.m, x.t.p.slice(0, 10), x.s.o.slice(0, 10)].join("|"); if (!m.has(k) || m.get(k).cena > x.cena) m.set(k, { k, m: x.m, a: x.t.p.slice(0, 10), b: x.s.o.slice(0, 10), noci: x.noci, cena: x.cena }); }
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
async function main() {
  const D = nacitaj("data.js").DATA; D.lety = D.lety.map(([a, z, k, o, p, c, e]) => ({ a, z, k, o, p, c, e }));
  const V = {}, zapis = x => (V[x.v.k] ??= []).push([x.h.k, x.h.n, x.h.d, x.h.r, +x.h.km.toFixed(1), x.b, x.n, x.kde]);
  const z = vylety(D).map(l => { try { return { l, h: kandidati(Object.values(nacitaj(`mesta/${J.slug(l[0].m)}.js`).MESTO)[0]) }; } catch { return null; } }).filter(x => x?.h.length);
  const r1 = await vsetky(z.flatMap(x => x.h.map(h => ({ v: x.l[0], h }))), cfg.naraz, u => cena(u.v, u.h), 3000); r1.vysl.forEach(zapis);
  // Ďalšie termíny už len pri hoteloch, ktoré v prvom termíne vyšli najvýhodnejšie.
  const u2 = z.flatMap(x => { const n = r1.vysl.filter(y => y.v === x.l[0]).sort((a, b) => a.n / (a.h.r - 2.5) - b.n / (b.h.r - 2.5)).slice(0, 10).map(y => y.h); return x.l.slice(1).flatMap(v => n.map(h => ({ v, h }))); });
  const r2 = await vsetky(u2, cfg.naraz, u => cena(u.v, u.h), 3000); r2.vysl.forEach(zapis);
  if (!Object.keys(V).length) throw new Error("žiadne ceny ubytovania");
  fs.writeFileSync(CIEL + ".tmp", "window.CENY=" + JSON.stringify({ kedy: new Date().toISOString(), dane: cfg.dane_a_poplatky, v: V }) + ";\n"); fs.renameSync(CIEL + ".tmp", CIEL);
  console.log(`Ubytovanie: ${Object.keys(V).length} termínov v ${z.length} mestách, ${r1.vysl.length + r2.vysl.length} cien, ${r1.chyby + r2.chyby} chýb`);
}
if (require.main === module) main().catch(e => { console.error("Ubytovanie: " + e.message); process.exit(1); });
