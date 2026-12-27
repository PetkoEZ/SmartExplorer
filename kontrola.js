#!/usr/bin/env node
/* Kontrola po zbere: chýba niektoré letisko, zdroj, ceny hotelov alebo mesiace dopredu? Problém ohlási správcovi raz za deň, kým trvá.
   stav-kontrola.json si pamätá počty letov z posledných dní, aby sa spoznal náhly prepad. */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { denSK, upozorni, cfg } = require("./zber.js"), STAV = path.join(__dirname, "stav-kontrola.json");
const nacitaj = f => { const w = {}; try { new Function("window", fs.readFileSync(path.join(__dirname, "docs", f), "utf8"))(w); } catch {} return w; };
/* Vráti zoznam viet. pocty = {letisko: [[deň, letov], …]} z minulých dní, dopĺňa sa o dnešok. */
function najdiProblemy({ D, D2, C }, pocty, dnes, letiska = cfg.letiska) {
  const P = [], stare = (k, dni) => !k || Date.parse(dnes) - Date.parse(denSK(k)) > dni * 864e5, n = Object.fromEntries(letiska.map(k => [k, 0])); if (!D) return ["Zoznam letov sa nedá načítať."];
  for (const l of D.lety) if (l[1] in n) n[l[1]]++;
  for (const [k, c] of Object.entries(n)) { const bolo = (pocty[k] || []).filter(y => y[0] < dnes).slice(-7), max = Math.max(0, ...bolo.map(y => y[1])), m = J.DOMACE[k]?.n || k; if (!c) P.push(`${m} (${k}): žiadne lety`); else if (max >= 20 && c < max * 0.4) P.push(`${m} (${k}): len ${c} letov, naposledy ${max}`); pocty[k] = [...bolo, [dnes, c]]; }
  for (const z of D.zdroje) if (z.stav === "chyba" || stare(z.kedy, 1)) P.push(`${z.nazov}: ${z.preco || "neobnovené"}, ceny z ${z.kedy ? denSK(z.kedy) : "neznámeho dňa"}`);
  if (stare(D.kedy, 0)) P.push("Lety nie sú dnešné");
  if (!D2?.lety?.length || stare(D2.kedy, 2)) P.push("Lety na 4. až 6. mesiac sa neobnovili"); else for (const k of ["BTS", "VIE"]) if (letiska.includes(k) && !D2.lety.some(l => l[1] === k)) P.push(`Na 4. až 6. mesiac chýbajú lety z ${k}`);
  if (!C?.v || stare(C.kedy, 1)) P.push("Ceny hotelov nie sú dnešné"); else { const V = Object.values(C.v); if (V.length < 100) P.push(`Ceny hotelov: len ${V.length} termínov`); if (!C.p?.length) P.push("Ceny hotelov: chýba porovnanie portálov"); if (!V.some(v => v.some(h => h[2] === "o"))) P.push("Ceny hotelov: chýbajú hostely"); }
  return P;
}
async function main() {
  const dnes = denSK(Date.now()); let s = { pocty: {}, ohlasene: {} }; try { s = { ...s, ...JSON.parse(fs.readFileSync(STAV, "utf8")) }; } catch {}
  const P = najdiProblemy({ D: nacitaj("data.js").DATA, D2: nacitaj("data2.js").DATA2, C: nacitaj("ceny.js").CENY }, s.pocty, dnes); for (const p of P) console.log("::warning::" + p); if (!P.length) console.log("Kontrola po zbere: všetko v poriadku.");
  const id = P.join("|"); if (P.length && !(s.ohlasene.den === dnes && s.ohlasene.id === id)) {
    const text = P.slice(0, 8).join("\n"), nadpis = `Lovec úletov: ${P.length === 1 ? "problém" : "problémy"} po kontrole`; await upozorni(nadpis, text);
    try { const U = require("./ucty.js"), W = require("./push.js"), [l, { spravcovia }] = await Promise.all([U.nacitaj(), U.podpora()]); for (const u of l.filter(u => spravcovia.includes(u.id))) for (const z of u.s) await W.posli(z, { n: nadpis, t: text, h: "" }).catch(() => false); } catch (e) { console.log("Správcovi do telefónu sa nepodarilo: " + e.message); }
    s.ohlasene = { den: dnes, id };
  }
  fs.writeFileSync(STAV, JSON.stringify(s));
}
module.exports = { najdiProblemy }; if (require.main === module) main().catch(e => { console.error("Kontrola po zbere: " + e.message); process.exit(1); });
