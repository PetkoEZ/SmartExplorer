#!/usr/bin/env node
/* Popoludňajšie obnovenie najlacnejších letov Wizz Airu (.github/workflows/popoludni.yml). Ich ceny sa z telefónu overiť nedajú, preto ich server skontroluje viackrát denne.
   Pýta sa len na trasy s najlacnejšími letmi, rovnako pomaly ako ranná kontrola. */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), Z = require("./zber.js");
const DATA = path.join(__dirname, "docs/data.js"), STAV = path.join(__dirname, "stav-wizz.json"), KOLKO = 45;
const naTrase = (q, l) => l[0] === "W6" && l[3].slice(0, 10) >= q.a && l[3].slice(0, 10) <= q.b && ((l[1] === q.d && l[2] === q.k) || (l[1] === q.k && l[2] === q.d));
/* Trasy zoradené podľa najlacnejšej cesty tam aj späť v danom mesiaci. */
function vyber(u, lety, n = KOLKO) {
  const m = new Map(); for (const l of lety) if (l[0] === "W6") { const k = l[1] + l[2]; (m.get(k) || m.set(k, []).get(k)).push(l); }
  const min = (q, z, k) => (m.get(z + k) || []).reduce((a, l) => (l[3].slice(0, 10) >= q.a && l[3].slice(0, 10) <= q.b && l[5] < a ? l[5] : a), Infinity);
  return u.map(q => ({ q, c: min(q, q.d, q.k) + min(q, q.k, q.d) })).filter(y => y.c < Infinity).sort((a, b) => a.c - b.c).slice(0, n).map(y => y.q);
}
/* Obnovené trasy nahradia staré lety; zmena ceny sa zapamätá ako predošlá cena. */
function vymen(lety, hotove, nove) {
  const kl = l => [l[0], l[1], l[2], l[3]].join(), stare = new Map(lety.map(l => [kl(l), l])), ost = lety.filter(l => !hotove.some(q => naTrase(q, l)));
  return [...ost, ...nove.map(l => { const s = stare.get(kl(l)), p = s && (s[5] !== l[5] ? s[5] : s[7]); return p ? [...l, p] : l; })].sort((a, b) => (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0));
}
async function main() {
  if (Z.VYP.includes("W6")) return console.log("Wizz Air je vypnutý.");
  const w = {}; new Function("window", fs.readFileSync(DATA, "utf8"))(w); const D = w.DATA; if (Z.denSK(D.kedy) !== Z.denSK(Date.now())) return console.log("Wizz Air: ranná kontrola dnes ešte nebola, nič neobnovujem.");
  const casy = JSON.parse(fs.readFileSync(STAV, "utf8")), pred = { ...casy }, trv = {}, tz = k => D.letiska[k]?.tz;
  for (const [, z, k, o, p] of D.lety) if (!trv[z + k] && tz(z) && tz(k)) trv[z + k] = Math.round((Date.parse(J.doUTC(p, tz(k)).replace(/^(....)(..)(..)T(..)(..)(..)Z$/, "$1-$2-$3T$4:$5:$6Z")) - Date.parse(J.doUTC(o, tz(z)).replace(/^(....)(..)(..)T(..)(..)(..)Z$/, "$1-$2-$3T$4:$5:$6Z"))) / 6e4);
  let u = []; const r = await Z.wizz({}, trv, casy, l => (u = vyber(l, D.lety))), hotove = u.filter(q => casy[q.id] !== pred[q.id]); if (!hotove.length) throw new Error("žiadna trasa sa neobnovila (" + r.posledna + ")");
  const nove = r.vysl.filter(l => tz(l.z) && tz(l.k)).map(l => [l.a, l.z, l.k, l.o, l.p, l.c, 1]), bolo = D.lety.length, stare = new Map(D.lety.map(l => [l.slice(0, 4).join(), l[5]])), zmien = nove.filter(l => stare.has(l.slice(0, 4).join()) && stare.get(l.slice(0, 4).join()) !== l[5]).length;
  D.lety = vymen(D.lety, hotove, nove); if (D.lety.length < bolo * 0.9) throw new Error("podozrivo veľa letov by zmizlo"); D.wz = { kedy: new Date().toISOString(), trasy: hotove.map(q => [q.d, q.k, q.a, q.b]) };
  fs.writeFileSync(DATA + ".tmp", "window.DATA=" + JSON.stringify(D) + ";\n"); fs.renameSync(DATA + ".tmp", DATA); fs.writeFileSync(STAV, JSON.stringify(casy));
  console.log(`Wizz Air: obnovených ${hotove.length} z ${u.length} trás, ${nove.length} letov, ${zmien} zmenilo cenu`);
}
module.exports = { vyber, vymen }; if (require.main === module) main().catch(e => { console.error("Wizz Air: " + e.message); process.exit(1); });
