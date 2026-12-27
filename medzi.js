#!/usr/bin/env node
/* Lety medzi cudzími mestami (Rím -> Barcelona) pre záložku Okruh -> docs/medzi/<mesto>.js, jeden súbor na mesto odletu.
   Appka si ich živo pýta od Ryanairu; keď neodpovie alebo odmietne, vezme tieto. Zdroj je Travelpayouts: ceny, ktoré našli iní cestujúci, preto má každá svoj deň.
   Zlyhanie nič nepokazí: mesto, ktoré sa nepodarilo, si nechá predošlý súbor. */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { json, vsetky, spi, cfg, prilet, najdene, denSK } = require("./zber.js");
const DIR = path.join(__dirname, "docs/medzi"), API = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates?", WIZZ = ["W6", "W4", "W9"];
const pytaj = async (o, pauza) => { const r = await json(API + new URLSearchParams({ ...o, one_way: true, direct: true, currency: "eur", sorting: "price", limit: 1000 }), { headers: { "X-Access-Token": process.env.TRAVELPAYOUTS_TOKEN } }); await spi(pauza); return r.data || []; };
/* Na každý deň trasy len najlacnejší let nízkonákladovej aerolínie. */
function najlacnejsie(data, L, od, doo, dnes) {
  const dni = new Map(); for (const f of data) {
    const a = WIZZ.includes(f.airline) ? "W6" : f.airline, d = f.departure_at.slice(0, 10), min = f.duration_to || f.duration, A = L[f.origin_airport], B = L[f.destination_airport];
    if (f.transfers || !(f.price > 0) || !min || !A?.tz || !B?.tz || d < od || d > doo || !(a === "FR" || a === "W6" || cfg.dalsie_aerolinie.includes(a)) || dni.get(d)?.[3] <= f.price) continue;
    const o = f.departure_at.slice(0, 16); dni.set(d, [a, o, prilet(o, min, A, B), f.price, najdene(f.link, dnes) || 0]);
  } return [...dni.values()].sort((a, b) => (a[1] < b[1] ? -1 : 1));
}
async function main(pauza = 250) {
  if (!process.env.TRAVELPAYOUTS_TOKEN) return console.log("Lety medzi mestami: chýba kľúč, ostávajú predošlé.");
  const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs/data.js"), "utf8"))(w); const D = w.DATA, L = D.letiska, dnes = denSK(Date.now()), od = J.plus(dnes, 1), doo = J.plus(dnes, cfg.dni_dopredu || 90), cudzie = Object.keys(L).filter(k => !J.DOMACE[k] && L[k].tz);
  // Otázka bez cieľa prezradí, kam sa z letiska lieta, až potom sa pýtame na jednotlivé trasy.
  const r1 = await vsetky(cudzie, 3, async z => [[z, [...new Set((await pytaj({ origin: z }, pauza)).filter(f => !f.transfers).map(f => f.destination_airport))].filter(k => cudzie.includes(k) && L[k].m !== L[z].m)]]);
  const q = r1.vysl.flatMap(([z, l]) => l.map(k => [z, k])), r2 = await vsetky(q, 3, async ([z, k]) => [[z, k, najlacnejsie((await pytaj({ origin: z, destination: k }, pauza)).filter(f => f.origin_airport === z && f.destination_airport === k), L, od, doo, dnes)]]);
  const M = {}, zle = new Set([...r1.zle, ...r2.zle.map(x => x[0])].map(z => L[z].m)); for (const z of cudzie) M[L[z].m] ??= {}; /* aj mesto bez letov má súbor, inak by appka hlásila výpadok */ for (const [z, k, l] of r2.vysl) if (l.length) M[L[z].m][`${z}|${k}`] = l;
  fs.mkdirSync(DIR, { recursive: true }); const nove = Object.keys(M).filter(m => !zle.has(m)), cesta = m => path.join(DIR, J.slug(m) + ".js"); let n = 0;
  for (const m of nove) { n += Object.values(M[m]).flat().length; fs.writeFileSync(cesta(m) + ".tmp", `window.MEDZI=Object.assign(window.MEDZI||{},${JSON.stringify({ [m]: { kedy: new Date().toISOString(), t: M[m] } })});\n`); fs.renameSync(cesta(m) + ".tmp", cesta(m)); }
  // Staršie než týždeň zmažeme, aby appka neukazovala dávno neplatné ceny.
  for (const f of fs.readdirSync(DIR)) { const k = /"kedy":"([^"]+)"/.exec(fs.readFileSync(path.join(DIR, f), "utf8"))?.[1]; if (!(Date.now() - Date.parse(k) < 7 * 864e5)) fs.unlinkSync(path.join(DIR, f)); }
  console.log(`Lety medzi mestami: ${n} letov z ${nove.length} miest, ${q.length} trás, ${r1.chyby + r2.chyby} chýb`);
}
module.exports = { najlacnejsie };
if (require.main === module) main().catch(e => { console.error("Lety medzi mestami: " + e.message); process.exit(1); });
