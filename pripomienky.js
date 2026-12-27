#!/usr/bin/env node
/* Beží niekoľkokrát za hodinu (.github/workflows/pripomienky.yml): pripomienky kúpených letov a strážca dennej kontroly.
   node pripomienky.js            pošle, čo je na rade, a ak denná kontrola chýba, spustí ju
   node pripomienky.js poistka    odloží varovanie na ntfy.sh na zajtra; ak ho ďalšia kontrola neodloží znova, ntfy ho doručí aj bez GitHubu */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), P = require("./push.js"), UCTY = require("./ucty.js"), Z = require("./zamok.js"), { denSK, upozorni } = require("./zber.js");
const SUBOR = path.join(__dirname, "stav-pripomienky.enc");
const hodinaSK = t => +new Date(t).toLocaleString("en-GB", { timeZone: "Europe/Bratislava", hour: "2-digit", hourCycle: "h23" });
/* Pošle pripomienky, ktoré sú na rade. stav = {id: kedy sa dá zabudnúť}; zapíše sa až po prijatí správy, inak sa skúsi znova. */
async function pripomen(ucty, tz, stav, teraz, posli) {
  let ok = 0, zle = 0;
  for (const u of ucty) if (u.n.pripom) for (const t of u.n.kupene) { const x = J.rozbal(t)?.x; if (!x) continue;
    for (const p of (J.jazyk(u.n.jazyk === "en" ? require("./docs/en.js") : null), J.pripomienky(x, tz, u.n.letiska[0]))) { const id = u.id + "|" + p.id; if (teraz < p.od || teraz > p.do || stav[id]) continue;
      const r = await Promise.all(u.s.map(s => posli(s, { n: p.n, t: p.t, h: "#v=" + J.zabal(x, u.n.osob) }, Math.max(60, Math.round((p.do - teraz) / 1000))).catch(e => (console.error("Telefón: " + e.message), false))));
      if (r.some(Boolean)) { stav[id] = p.do + 864e5; ok++; } else zle++; } }
  for (const [k, v] of Object.entries(stav)) if (v < teraz) delete stav[k];
  return { ok, zle };
}
/* Nová správa pre podporu ide vývojárom, odpoveď používateľovi. Každú zmenu konverzácie ohlási raz. */
async function podpora(ucty, stav, teraz, { vlakna, spravcovia }, posli, ntfy) {
  for (const v of vlakna) {
    const id = `podpora|${v.id}|${v.stav}|${v.cas}`, komu = v.stav === "nove" ? ucty.filter(u => spravcovia.includes(u.id)) : v.stav === "odpovedane" ? ucty.filter(u => u.id === v.id) : [];
    if (stav[id] || teraz - Date.parse(v.cas) > 3 * 864e5 || v.stav === "zatvorene") continue; let ok = false;
    for (const u of komu) { J.jazyk(u.n.jazyk === "en" ? require("./docs/en.js") : null); const s = v.stav === "nove" ? { n: J.T("Nová správa pre podporu"), t: J.T("Otvorte Režim vývojára v appke."), h: "" } : { n: J.T("Podpora vám odpovedala"), t: J.T("Odpoveď nájdete v appke v časti Podpora."), h: "" }; ok = (await Promise.all(u.s.map(z => posli(z, s).catch(() => false)))).some(Boolean) || ok; }
    if (!ok && v.stav === "nove") ok = await ntfy("Lovec úletov: nová správa pre podporu", "Otvorte Režim vývojára v appke.");
    if (ok || !komu.length) stav[id] = teraz + 4 * 864e5;
  }
}
/* Čo spraviť, keď dnešné ceny chýbajú. behy = posledné behy dennej kontroly z GitHubu. */
function strazca(kedy, behy, teraz) {
  const h = hodinaSK(teraz); if (denSK(kedy) === denSK(teraz) || h < 8) return { spusti: false, varuj: false };
  if (behy.some(b => b.status !== "completed")) return { spusti: false, varuj: false };
  return { spusti: !behy.some(b => teraz - Date.parse(b.created_at) < 90 * 6e4), varuj: h >= 12 };
}
const gh = async (u, o = {}) => { const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/denne.yml/${u}`, { ...o, headers: { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("GitHub HTTP " + r.status); return r.status === 204 ? null : r.json(); };
const data = () => { const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs/data.js"), "utf8"))(w); return w.DATA; };
async function poistka(D, teraz) {
  if (!process.env.NTFY_TEMA) return console.log("Poistka: chýba NTFY_TEMA."); if (denSK(D.kedy) !== denSK(teraz)) return console.log("Poistka: ceny nie sú dnešné, varovanie neodkladám.");
  const kedy = Date.parse(J.doUTC(J.plus(denSK(teraz), 1) + "T14:00", "Europe/Bratislava").replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, "$1-$2-$3T$4:$5:$6Z")) / 1000;
  const r = await fetch("https://ntfy.sh/", { method: "POST", body: JSON.stringify({ topic: process.env.NTFY_TEMA, sequence_id: "strazca", delay: String(kedy), title: "Lovec úletov: kontrola dnes neprebehla", message: "Od včera sa neobnovili ceny. Pozrite záložku Actions v repozitári na GitHube.", tags: ["warning"], click: process.env.APP_URL }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("ntfy HTTP " + r.status); console.log("Poistka: varovanie odložené na zajtra 14:00.");
}
async function main() {
  const D = data(), teraz = Date.now(), h = process.env.NTFY_TEMA; if (process.argv[2] === "poistka") return poistka(D, teraz);
  if (!h) return console.log("Pripomienky: chýba NTFY_TEMA.");
  let stav = {}; if (fs.existsSync(SUBOR)) try { stav = JSON.parse(Z.desifruj(fs.readFileSync(SUBOR, "utf8"), h)); } catch { console.error("Stav pripomienok sa nedá otvoriť, začínam odznova."); }
  const pred = JSON.stringify(stav), chyby = []; let ucty = [];
  try { ucty = await UCTY.nacitaj(); } catch (e) { chyby.push("účty: " + e.message); }
  const r = await pripomen(ucty, Object.fromEntries(Object.entries(D.letiska).map(([k, l]) => [k, l.tz])), stav, teraz, P.posli);
  console.log(`Pripomienky: ${ucty.length} účtov, ${r.ok} odoslaných, ${r.zle} zlyhalo`);
  try { await podpora(ucty, stav, teraz, await UCTY.podpora(), P.posli, upozorni); } catch (e) { chyby.push("podpora: " + e.message); }
  if (process.env.GITHUB_TOKEN) try {
    const s = strazca(D.kedy, (await gh("runs?per_page=5")).workflow_runs, teraz), id = "strazca|" + denSK(teraz);
    if (s.spusti) { await gh("dispatches", { method: "POST", body: JSON.stringify({ ref: "main" }) }); console.log("::notice::Denná kontrola chýbala, spustil som ju."); }
    if (s.varuj && !stav[id]) { const v = await Promise.all(ucty.flatMap(u => u.s).map(z => P.posli(z, { n: "Lovec úletov: dnešná kontrola chýba", t: "Ceny sú zo včerajška alebo staršie. Skúšame ju spustiť znova.", h: "" }).catch(() => false))); if (v.some(Boolean)) stav[id] = teraz + 2 * 864e5; }
  } catch (e) { chyby.push("strážca: " + e.message); }
  if (JSON.stringify(stav) !== pred) fs.writeFileSync(SUBOR, Z.zasifruj(JSON.stringify(stav), h) + "\n");
  for (const c of chyby) console.log("::warning::" + c);
}
module.exports = { podpora, pripomen, strazca };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
