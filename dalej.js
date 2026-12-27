#!/usr/bin/env node
/* Lety Ryanairu na 4. až 6. mesiac dopredu -> docs/data2.js. Appka ich načíta len na želanie.
   Každý deň sa obnoví tretina trás od najstaršej, preto má cena zvyčajne najviac 3 dni, pri výpadkoch najviac 8. Siedmy údaj letu je deň, z ktorého je cena. Zlyhanie nič nepokazí, ostane predošlý súbor. */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { MESTA, MIESTA_FR: FR, spi, cfg, json, vsetky, denSK, VYP } = require("./zber.js");
const CIEL = path.join(__dirname, "docs/data2.js"), STAV = path.join(__dirname, "stav-dalej.json"), PLATI = 8 * 864e5;
const mesiace = (od, doo) => { const v = []; for (let m = od.slice(0, 7); m <= doo.slice(0, 7); m = J.plus(m + "-28", 5).slice(0, 7)) v.push(m); return v; };
/* Ktoré trasy dnes: najprv nikdy nestiahnuté, potom najstaršie; pri prvom behu všetky. */
const naDnes = (u, casy) => { const nove = u.filter(q => !casy[q.id]), st = u.filter(q => casy[q.id]).sort((a, b) => (casy[a.id] < casy[b.id] ? -1 : 1)); return [...nove, ...st.slice(0, Math.max(0, Math.ceil(u.length / 3) - nove.length))]; };
/* Spojí čerstvé lety s predošlými: trasa obnovená dnes nahradí starú, trasy staršie ako 8 dní vypadnú. */
function spoj(stare, casy, hotove, nove, teraz, od, doo) {
  const plati = l => { const id = [l[1], l[2], l[3].slice(0, 7)].join("|"); return !hotove.has(id) && casy[id] && teraz - Date.parse(casy[id]) < PLATI; };
  return [...stare.filter(plati).map(l => (l[6] ? l : [...l.slice(0, 6), denSK(casy[[l[1], l[2], l[3].slice(0, 7)].join("|")])])), ...nove].filter(l => l[3].slice(0, 10) >= od && l[3].slice(0, 10) <= doo).sort((a, b) => (a[3] < b[3] ? -1 : 1));
}
async function main() {
  if (VYP.includes("FR")) { fs.writeFileSync(CIEL, "window.DATA2=" + JSON.stringify({ kedy: new Date().toISOString(), letiska: {}, lety: [] }) + ";\n"); fs.writeFileSync(STAV, "{}"); return console.log("Ďalšie mesiace: Ryanair je vypnutý."); }
  const dnes = new Date().toLocaleDateString("sv", { timeZone: "Europe/Bratislava" }), od = J.plus(dnes, cfg.dni_dopredu + 1), doo = J.plus(dnes, cfg.dni_dalej || 180), max = cfg.dalej_max_eur || 80;
  let s = { casy: {}, lety: [] }; try { const w = {}; new Function("window", fs.readFileSync(CIEL, "utf8"))(w); s = { ...w.DATA2, casy: JSON.parse(fs.readFileSync(STAV, "utf8")) }; } catch {}
  const A = {}; for (const a of await json(`${FR}/views/locate/5/airports/en/active`)) A[a.code] = { n: a.name, m: MESTA[a.code] || a.name, kraj: a.country.code.toUpperCase(), tz: a.timeZone };
  const u = [], uz = new Set();
  for (const d of cfg.letiska) { const t = await json(`${FR}/views/locate/searchWidget/routes/en/airport/${d}`).catch(e => { if (e.stav === 404) return []; throw e; });
    for (const r of t) for (const m of mesiace(od, doo)) for (const [z, k] of [[d, r.arrivalAirport.code], [r.arrivalAirport.code, d]]) { const id = [z, k, m].join("|"); if (!uz.has(id)) { uz.add(id); u.push({ id, z, k, m }); } } }
  const dnesne = naDnes(u, s.casy), konec = Date.now() + 40 * 6e4, hotove = new Set(), casy = Object.fromEntries(Object.entries(s.casy).filter(([k]) => uz.has(k)));
  const r = await vsetky(dnesne, 3, async q => {
    if (Date.now() > konec) return []; await spi(cfg.ryanair_pauza_ms ?? 400);
    const d = await json(`${FR}/farfnd/v4/oneWayFares/${q.z}/${q.k}/cheapestPerDay?outboundMonthOfDate=${q.m}-01&currency=EUR`); hotove.add(q.id); casy[q.id] = new Date().toISOString();
    return d.outbound.fares.filter(f => f.price && f.price.currencyCode === "EUR" && !f.soldOut && !f.unavailable && f.price.value <= max).map(f => ["FR", q.z, q.k, f.departureDate.slice(0, 16), f.arrivalDate.slice(0, 16), f.price.value, denSK(Date.now())]);
  }, 5000, 0.5);
  const lety = spoj(s.lety, s.casy, hotove, r.vysl, Date.now(), od, doo), pouzite = new Set(lety.flatMap(l => [l[1], l[2]])); if (!lety.length) throw new Error("žiadne lety");
  fs.writeFileSync(CIEL + ".tmp", "window.DATA2=" + JSON.stringify({ kedy: new Date().toISOString(), od, do: doo, letiska: Object.fromEntries([...pouzite].filter(k => A[k]).map(k => [k, A[k]])), lety }) + ";\n"); fs.writeFileSync(STAV, JSON.stringify(casy)); fs.renameSync(CIEL + ".tmp", CIEL);
  console.log(`Ďalšie mesiace: ${lety.length} letov do ${doo}, dnes ${hotove.size} z ${u.length} trás, ${r.chyby} chýb`);
}
module.exports = { main, naDnes, spoj, mesiace };
if (require.main === module) main().catch(e => { console.error("Ďalšie mesiace: " + e.message); process.exit(1); });
