#!/usr/bin/env node
/* Presné stránky hotelov na Bookingu -> docs/bookhotel.js {číslo hotela na Tripadvisore: "krajina/nazov"}.
   Zdroj je Wikidata (CC0), kde má hotel oba kódy, a weby hotelov z OpenStreetMap, ktoré vedú na Booking. Booking sám nečítame. Beží raz týždenne. */
const fs = require("fs"), path = require("path"), DIR = path.join(__dirname, "docs");
const cisti = b => /(?:^|booking\.com\/hotel\/)([a-z]{2}\/[a-z0-9_-]+)(?:[.?/#]|$)/i.exec(b || "")?.[1].toLowerCase() || "";
function spoj(riadky, hotely) { const T = new Map(riadky.map(r => [String(r.t).replace(/^.*d/, ""), cisti(r.b)]).filter(y => y[1])), V = {}; for (const h of hotely) { const d = h.k.split("-d")[1], s = T.get(d) || (/booking\.com\/hotel\//.test(h.w || "") ? cisti(h.w) : ""); if (s) V[d] = s; } return V; }
async function main() {
  const q = "SELECT ?t ?b WHERE { ?h wdt:P3607 ?b; wdt:P3134 ?t }", r = await fetch("https://query.wikidata.org/sparql?" + new URLSearchParams({ query: q }), { headers: { Accept: "application/json", "User-Agent": "hotel-link-check/1.0" }, signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error("Wikidata HTTP " + r.status);
  const w = {}; for (const f of fs.readdirSync(path.join(DIR, "mesta")).filter(f => f.endsWith(".js"))) new Function("window", fs.readFileSync(path.join(DIR, "mesta", f), "utf8"))(w);
  const V = spoj((await r.json()).results.bindings.map(x => ({ t: x.t.value, b: x.b.value })), Object.values(w.MESTO).flatMap(m => m.hotely || [])), n = Object.keys(V).length; if (n < 50) throw new Error("podozrivo málo hotelov: " + n);
  fs.writeFileSync(path.join(DIR, "bookhotel.js"), "window.BOOKHOTEL=" + JSON.stringify(V) + ";\n"); console.log("Presné stránky na Bookingu: " + n);
}
module.exports = { cisti, spoj }; if (require.main === module) main().catch(e => { console.error("Hotely na Bookingu: " + e.message); process.exit(1); });
