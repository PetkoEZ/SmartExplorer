#!/usr/bin/env node
/* Súkromný stav upozornení na serveri: v repozitári je len zašifrovaný súbor stav-sukromny.enc (AES-256-GCM, kľúč z NTFY_TEMA).
   node zamok.js otvor | zamkni   Priečinok určuje LETENKY_DIR, nastavenie z appky je v tajnej hodnote UPOZORNENIA. */
const fs = require("fs"), path = require("path"), C = require("crypto"), SUBOR = process.env.STAV_SUKROMNY || path.join(__dirname, "stav-sukromny.enc"), CO = ["stav.json", "sukromne.json"];
const kluc = (h, s) => C.scryptSync(h, s, 32);
function zasifruj(t, h) { const s = C.randomBytes(16), iv = C.randomBytes(12), c = C.createCipheriv("aes-256-gcm", kluc(h, s), iv), d = Buffer.concat([c.update(t, "utf8"), c.final()]); return Buffer.concat([s, iv, c.getAuthTag(), d]).toString("base64"); }
function desifruj(b, h) { const x = Buffer.from(b, "base64"), c = C.createDecipheriv("aes-256-gcm", kluc(h, x.subarray(0, 16)), x.subarray(16, 28)); c.setAuthTag(x.subarray(28, 44)); return Buffer.concat([c.update(x.subarray(44)), c.final()]).toString("utf8"); }
const precitaj = d => Object.fromEntries(CO.filter(f => fs.existsSync(path.join(d, f))).map(f => [f, JSON.parse(fs.readFileSync(path.join(d, f), "utf8"))]));
function otvor(d, h, subor = SUBOR, nast = "") {
  fs.mkdirSync(d, { recursive: true, mode: 0o700 }); const dl = path.join(d, "stiahnute"); fs.mkdirSync(dl, { recursive: true });
  if (nast.trim()) fs.writeFileSync(path.join(dl, "letenky-upozornenia.json"), nast, { mode: 0o600 });
  if (!fs.existsSync(subor)) return; let o; try { o = JSON.parse(desifruj(fs.readFileSync(subor, "utf8"), h)); } catch { return console.error("Stav upozornení sa nedá otvoriť (zmenená NTFY_TEMA?), začínam odznova."); }
  for (const f of CO) if (o[f]) fs.writeFileSync(path.join(d, f), JSON.stringify(o[f]), { mode: 0o600 });
}
function zamkni(d, h, subor = SUBOR) {
  const n = JSON.stringify(precitaj(d)); if (n === "{}") return false; try { if (desifruj(fs.readFileSync(subor, "utf8"), h) === n) return false; } catch {}
  fs.writeFileSync(subor, zasifruj(n, h) + "\n"); return true;
}
module.exports = { zasifruj, desifruj, otvor, zamkni };
if (require.main === module) { const h = process.env.NTFY_TEMA, d = process.env.LETENKY_DIR; if (!h || !d) console.log("Upozornenia nie sú na serveri zapnuté."); else if (process.argv[2] === "otvor") otvor(d, h, SUBOR, process.env.UPOZORNENIA || ""); else if (process.argv[2] === "zamkni") console.log(zamkni(d, h) ? "Stav upozornení uložený." : "Stav upozornení bez zmeny."); }
