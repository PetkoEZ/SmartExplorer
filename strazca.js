/* Stráži kúpené lety: Ryanair podľa jeho letového poriadku, Wizz Air podľa dnešnej ponuky. Iné aerolínie overiť nevieme. */
const J = require("./docs/jadro.js"), { json } = require("./zber.js");
async function zmeny(kupene, D, stav, dnes, nacitaj = json) {
  const von = [], ids = new Set(), pam = new Map();
  for (const t of kupene) { const x = J.rozbal(t)?.x; if (!x) continue;
    for (const l of [x.t, x.s]) { const d = l.o.slice(0, 10); if (d < dnes) continue; const id = [l.a, l.z, l.k, l.o].join(); ids.add(id); let z;
      try {
        if (l.a === "FR") { const u = J.poriadokUrl(l); if (!pam.has(u)) pam.set(u, nacitaj(u)); z = J.zmenaLetu(l, J.poriadok(await pam.get(u), d)); }
        else if (l.a === "W6") { const v = D.lety.filter(y => y.a === "W6" && y.z === l.z && y.k === l.k && y.o.slice(0, 10) === d); if (!v.length) continue; z = J.zmenaLetu(l, v); }
        else continue;
      } catch { continue; }
      const p = z ? z.typ + (z.o || "") : ""; if (z && stav[id] !== p) von.push({ x, l, z }); if (z) stav[id] = p; else delete stav[id]; } }
  for (const k of Object.keys(stav)) if (!ids.has(k)) delete stav[k]; return von;
}
module.exports = { zmeny };
