/* Súkromné nastavenie upozornení. V repozitári je len zašifrované (zamok.js). */
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process"), J = require("./docs/jadro.js");
const DIR = () => process.env.LETENKY_DIR || path.join(os.homedir(), ".config/letenky");
const citaj = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const zapis = (n, o) => { fs.mkdirSync(DIR(), { recursive: true, mode: 0o700 }); const f = path.join(DIR(), n); fs.writeFileSync(f + ".tmp", JSON.stringify(o, null, 1), { mode: 0o600 }); fs.renameSync(f + ".tmp", f); };
const stiahnute = () => { if (process.env.LETENKY_STIAHNUTE) return process.env.LETENKY_STIAHNUTE; try { return execFileSync("xdg-user-dir", ["DOWNLOAD"], { encoding: "utf8", timeout: 5000 }).trim(); } catch { return path.join(os.homedir(), "Downloads"); } };
/* Najnovšie platné nastavenie zo Stiahnutých súborov; súbory tam nechá tak. */
function preber() {
  let n = J.nastUpoz(citaj(path.join(DIR(), "sukromne.json"))), nove = false, l = []; const d = stiahnute();
  try { l = fs.readdirSync(d).filter(f => /^letenky-upozornenia.*\.json$/.test(f)); } catch {}
  for (const f of l) { const c = path.join(d, f); let o = null; try { if (fs.statSync(c).size < 2e5) o = J.nastUpoz(citaj(c)); } catch {} if (!o) console.log(`Nastavenie ${f} je neplatné, vynechávam.`); else if (!n || o.kedy > n.kedy) { n = o; nove = true; } }
  if (nove) zapis("sukromne.json", n); return { n, nove };
}
/* Zmeny cien uložených výletov oproti cene, ktorú sme oznámili naposledy (alebo pri uložení). */
function straz(D, n, stav, dnes = new Date().toLocaleDateString("sv")) {
  const von = [], ids = new Set();
  for (const t of n.ulozene) { const o = J.rozbal(t), x = o?.x; if (!x || x.t.o.slice(0, 10) <= dnes) continue; const k = J.kluc(x) + "|" + x.t.o + "|" + x.s.o, y = J.najdi(D, x); ids.add(k); stav[k] ??= x.cena; if (!y) continue;
    const r = y.cena - stav[k]; if (Math.abs(r) >= Math.max(3, stav[k] * n.pokles / 100)) { von.push({ x: { ...x, t: y.t, s: y.s, cena: y.cena }, bolo: stav[k], k, hotel: o.hotel }); stav[k] = y.cena; } }
  for (const k of Object.keys(stav)) if (!ids.has(k)) delete stav[k];
  return von.sort((a, b) => a.x.cena / a.bolo - b.x.cena / b.bolo);
}
/* Uložené okruhy: strážia sa letenky z domu a domov, doprava medzi mestami má stálu cenu. */
function strazOkruhy(D, n, stav, dnes) {
  const O = (n.okruhy || []).map(t => ({ ...J.ulOkruh(t), t: t.split(".")[1] })).filter(o => o.x);
  return straz(D, { ulozene: O.map(o => o.t), pokles: n.pokles }, stav, dnes).map(y => { const o = O.find(o => y.k === [J.kluc(o.x), o.x.t.o, o.x.s.o].join("|")); return { ...y, kod: o.kod, z: o.z }; });
}
/* Pokles ceny hotela, ktorý si človek k uloženému výletu vybral. Porovnáva sa s cenou, ktorú sme videli prvý raz alebo ohlásili naposledy; zdraženie neohlasuje.
   cena({m, a, b}, kľúč hotela, osôb) -> [€ na noc bez daní, odkiaľ] alebo null, keď ju dnes nevieme. */
async function strazHotely(D, n, stav, cena, dane, dnes = new Date().toLocaleDateString("sv")) {
  const von = [], ids = [], mesto = k => D.letiska[k]?.m;
  for (const t of n.ulozene) { const o = J.rozbal(t), x = o?.x; if (!x || !o.hotel || !x.noci || x.t.o.slice(0, 10) <= dnes || mesto(x.t.k) !== mesto(x.s.z)) continue;
    const id = [J.prichod(x), x.s.o.slice(0, 10), o.hotel, Math.min(2, n.osob)].join("|"); if (ids.includes(id)) continue; ids.push(id); const c = await cena({ m: x.m, a: J.prichod(x), b: x.s.o.slice(0, 10) }, o.hotel, n.osob); if (!c) continue;
    const k = id + "|" + c[1], je = J.pobyt(c[0], J.hotelNoci(x), 1, dane); stav[k] ??= je; if (stav[k] - je < Math.max(5, stav[k] * n.pokles / 100)) continue;
    const y = J.najdi(D, x); von.push({ x: y ? { ...x, t: y.t, s: y.s, cena: y.cena } : x, hotel: o.hotel, bolo: stav[k], je, k }); stav[k] = je; }
  for (const k of Object.keys(stav)) if (!ids.some(i => k.startsWith(i + "|"))) delete stav[k];
  return von;
}
module.exports = { preber, straz, strazOkruhy, strazHotely, stav: () => ({ tipy: {}, ulozene: {}, okruhy: {}, ...citaj(path.join(DIR(), "stav.json")) }), ulozStav: s => zapis("stav.json", s) };
