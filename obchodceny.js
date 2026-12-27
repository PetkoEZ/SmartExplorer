"use strict";
/* Čerstvé ceny pre verziu z App Store. Z obchod/data/data.js (OBCHOD=1 node zber.js, len Travelpayouts) vytvorí docs/obchod.json,
   ktorý si appka stiahne. Vypnutie: v nastavenia.json "obchod_ceny": false, súbor sa pri ďalšom behu z webu odstráni a appka ostane pri pribalených cenách.
   Ceny staršie ako MAX_DNI (Travelpayouts drží ceny najviac 7 dní) nezverejníme. */
const fs = require("fs"), path = require("path"), MAX_DNI = 7;
function priprav(d, teraz = new Date()) {
  if (!d || !Array.isArray(d.lety) || !d.letiska || !Array.isArray(d.zdroje)) throw new Error("Údaje sú neúplné");
  if (!d.zdroje.length || d.zdroje.some(z => z.id !== "TP")) throw new Error("V údajoch je iný zdroj letov ako Travelpayouts");
  if (!((teraz - new Date(d.kedy)) / 864e5 < MAX_DNI)) throw new Error("Ceny sú staršie ako " + MAX_DNI + " dní");
  const dnes = teraz.toISOString().slice(0, 10), lety = d.lety.filter(l => l[3] >= dnes);
  if (lety.length <= 200) throw new Error("Málo letov: " + lety.length);
  return { ...d, lety };
}
const zapnute = koren => JSON.parse(fs.readFileSync(path.join(koren, "nastavenia.json"), "utf8")).obchod_ceny === true;
function spusti(koren = __dirname) {
  const ciel = path.join(koren, "docs/obchod.json");
  if (!zapnute(koren)) { fs.rmSync(ciel, { force: true }); return "Ceny pre App Store sú vypnuté"; }
  const w = {}; new Function("window", fs.readFileSync(path.join(koren, "obchod/data/data.js"), "utf8"))(w);
  const d = priprav(w.DATA); fs.writeFileSync(ciel + ".tmp", JSON.stringify(d)); fs.renameSync(ciel + ".tmp", ciel);
  return `obchod.json: ${d.lety.length} letov, ceny z ${d.kedy}`;
}
module.exports = { priprav, spusti };
if (require.main === module) try { if (process.argv[2] === "zapnute") process.exit(zapnute(__dirname) ? 0 : 1); console.log(spusti()); } catch (e) { console.error(e.message); process.exit(1); }
