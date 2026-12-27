#!/usr/bin/env node
/* Týždenná kontrola odkazov (.github/workflows/linky.yml). Skúsi odkazy na kúpu, dopravcov z rady.js a weby pamiatok.
   Mŕtve weby pamiatok odstráni, appka namiesto nich ponúkne Wikipédiu. O ostatných pošle správu správcovi. */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), { json, upozorni } = require("./zber.js"), { stavWebu, mrtvy } = require("./mesta.js"), CFG = require("./nastavenia.json");
const nacitaj = f => { const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs", f), "utf8"))(w); return w; };
/* Odkazy na kúpu pre skutočné lety z ponuky. 403 a 405 znamenajú ochranu pred robotmi, tie sa z servera overiť nedajú. */
function vzorky(D, rady) {
  const l = a => D.lety.filter(y => y[0] === a && y[3].slice(0, 10) > J.plus(new Date().toISOString(), 7)), V = [];
  for (const [a, n] of [["FR", "Ryanair"], ["W6", "Wizz Air"], ["U2", "Aviasales"]]) { const y = l(a)[0]; if (y) V.push([`Kúpa: ${n}`, J.odkazLet(a, y[1], y[2], y[3].slice(0, 10), "", 1)]); }
  V.push(["Booking", "https://www.booking.com/searchresults.sk.html?ss=Rome&group_adults=1&no_rooms=1"], ["Google Mapy", "https://www.google.com/maps/search/?api=1&query=Rome"], ["Google Flights", J.odkazGoogle([{ z: "VIE", k: "BCN", o: J.plus(new Date().toISOString(), 30) }], 1, "sk")]);
  for (const [k, r] of Object.entries(rady)) if (r[2]) V.push([`Lístok z letiska ${k}`, r[2]]); return V;
}
const naraz = async (l, n, f) => { const q = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
async function main() {
  const D = nacitaj("data.js").DATA, zle = []; let over = 0, neover = 0, pam = 0, pamZle = 0;
  await naraz(vzorky(D, nacitaj("rady.js").LISTKY), 6, async ([n, u]) => { let s = await stavWebu(u); if (mrtvy(s.stav, s.kod)) { await new Promise(r => setTimeout(r, 4000)); s = await stavWebu(u); } if (mrtvy(s.stav, s.kod)) zle.push(`${n}: ${s.stav || s.kod}`); else if (s.stav === 200) over++; else neover++; });
  const fr = D.lety.find(y => y[0] === "FR"), d = J.plus(new Date().toISOString(), 30);
  for (const [n, f] of [["Ceny Ryanairu", () => json(`https://services-api.ryanair.com/farfnd/v4/oneWayFares/${fr[1]}/${fr[2]}/cheapestPerDay?outboundMonthOfDate=${d.slice(0, 7)}-01&currency=EUR`)], ["Letový poriadok Ryanairu", () => json(J.poriadokUrl({ z: fr[1], k: fr[2], o: fr[3] }))], ["Ceny Wizz Airu (wizz_verzia v nastavenia.json)", () => json(`https://be.wizzair.com/${CFG.wizz_verzia}/Api/asset/map?languageCode=en-gb`)]]) try { await f(); over++; } catch (e) { zle.push(`${n}: ${e.message}`); }
  const M = fs.readdirSync(path.join(__dirname, "docs/mesta")).filter(f => f.endsWith(".js")).map(f => { const m = nacitaj("mesta/" + f).MESTO; return { f, n: Object.keys(m)[0], m: Object.values(m)[0], zmena: false }; });
  await naraz(M.flatMap(x => x.m.pamiatky.filter(p => p.w).map(p => [x, p])), 12, async ([x, p]) => { pam++; const s = await stavWebu(p.w); if (s.neverejna || mrtvy(s.stav, s.kod)) { delete p.w; x.zmena = true; pamZle++; } });
  // Výpadok siete na serveri by vyzeral ako hromadné zlyhanie, vtedy nič nemažeme.
  if (pamZle > Math.max(20, pam * 0.2)) zle.push(`Weby pamiatok: naraz zlyhalo ${pamZle} z ${pam}, nič som neodstránil`);
  else for (const x of M.filter(y => y.zmena)) { const f = path.join(__dirname, "docs/mesta", x.f), s = fs.readFileSync(f, "utf8"), i = s.indexOf("]=") + 2; fs.writeFileSync(f, s.slice(0, i) + JSON.stringify(x.m) + ";\n"); }
  const t = `Odkazy: ${over} v poriadku, ${neover} sa zo servera overiť nedá, ${zle.length} nefunguje. Weby pamiatok: ${pam}, mŕtvych ${pamZle}.`; console.log("::notice::" + t); for (const z of zle) console.log("::warning::" + z);
  if (zle.length) await upozorni("Lovec úletov: nefunkčné odkazy", zle.slice(0, 12).join("\n"));
}
module.exports = { vzorky };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
