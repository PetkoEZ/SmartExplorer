/* Súkromné nastavenie upozornení. Žije len v tomto počítači (~/.config/letenky), do repozitára sa nedostane. */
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
  for (const t of n.ulozene) { const x = J.rozbal(t)?.x; if (!x || x.t.o.slice(0, 10) <= dnes) continue; const k = J.kluc(x) + "|" + x.t.o + "|" + x.s.o, y = J.najdi(D, x); ids.add(k); stav[k] ??= x.cena; if (!y) continue;
    const r = y.cena - stav[k]; if (Math.abs(r) >= Math.max(3, stav[k] * n.pokles / 100)) { von.push({ x: { ...x, t: y.t, s: y.s, cena: y.cena }, bolo: stav[k] }); stav[k] = y.cena; } }
  for (const k of Object.keys(stav)) if (!ids.has(k)) delete stav[k];
  return von.sort((a, b) => a.x.cena / a.bolo - b.x.cena / b.bolo);
}
module.exports = { preber, straz, stav: () => ({ tipy: {}, ulozene: {}, ...citaj(path.join(DIR(), "stav.json")) }), ulozStav: s => zapis("stav.json", s) };
