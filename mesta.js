#!/usr/bin/env node
/* Hotely (Xotelo/Tripadvisor + OpenStreetMap) a pamiatky (OpenStreetMap + Wikidata) pre každé mesto.
   node mesta.js [najviac_miest] [diel/spolu] – obnoví mestá staršie ako týždeň. */
const fs = require("fs"), path = require("path"), { json, km } = require("./zber.js");
const MESTA = JSON.parse(fs.readFileSync(path.join(__dirname, "mesta.json"), "utf8")), DIR = path.join(__dirname, "docs/mesta"), NAZVY = JSON.parse(fs.readFileSync(path.join(__dirname, "nazvy.json"), "utf8")), velke = s => s && s[0].toUpperCase() + s.slice(1);
const ANGL = {"Dubrovník": "Dubrovnik", "Dubaj": "Dubai", "Šardžá": "Sharjah", "Norimberg": "Nuremberg", "Londýn": "London", "Miláno": "Milan", "Rím": "Rome", "Benátky": "Venice", "Paríž": "Paris", "Brusel": "Brussels", "Varšava": "Warsaw", "Atény": "Athens", "Neapol": "Naples", "Turín": "Turin", "Solún": "Thessaloniki", "Pafos": "Paphos", "Larnaka": "Larnaca", "Lisabon": "Lisbon", "Kolín nad Rýnom": "Cologne", "Krakov": "Kraków", "Bukurešť": "Bucharest", "Štokholm": "Stockholm", "Berlín": "Berlin", "Katánia": "Catania", "Malaga": "Málaga", "Palma de Mallorca": "Palma de Mallorca", "Bazilej": "Basel", "Priština": "Pristina", "Jerevan": "Yerevan", "Malta": "Valletta", "Kišiňov": "Chișinău", "Praha": "Prague", "Viedeň": "Vienna", "Budapešť": "Budapest", "Kodaň": "Copenhagen", "Gdansk": "Gdańsk", "Göteborg": "Gothenburg", "Sevilla": "Seville", "Terst": "Trieste", "Poznaň": "Poznań", "Belehrad": "Belgrade", "Vroclav": "Wrocław", "Marakéš": "Marrakech", "Ženeva": "Geneva", "Florencia": "Florence", "Ammán": "Amman", "Abú Zabí": "Abu Dhabi", "Frankfurt": "Frankfurt"};
const UA = { "User-Agent": "letenky-mobil/1.0" }, spi = ms => new Promise(r => setTimeout(r, ms));
const { slug } = require("./docs/jadro.js");
const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(hotel|hotels|the|by|ihg|b&b|bb|resort|spa|and)\b/g, "").replace(/[^a-z0-9]+/g, "");
const MENA = { Q4916: "€", Q25224: "£", Q123213: "PLN", Q131016: "Kč", Q47190: "HUF", Q122922: "SEK", Q132643: "NOK", Q131645: "RON" };
const druh = t => /camp/i.test(t) ? "" : /hostel/i.test(t) ? "o" : /condo|villa|apartment|cottage|limited service|vacation|residence/i.test(t) ? "a" : /breakfast|b&b|guest|inn|lodge|pension/i.test(t) ? "p" : "h";

async function hotely(gid, C, ostrov, osm) {
  if (!gid) return [];
  const m = new Map();
  for (const [sort, offset] of [["best_value", 0], ["popularity", 0], ["distance", 0], ["distance", 100]]) {
    const r = await json(`https://data.xotelo.com/api/list?location_key=g${gid}&limit=100&offset=${offset}&sort=${sort}`, { headers: UA });
    for (const h of r.result?.list || []) m.set(h.key, h);
    await spi(250);
  }
  const mapa = osm.map(e => ({ t: e.tags, n: norm(e.tags.name), p: { lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon } })).filter(e => e.p.lat && e.n);
  return [...m.values()].filter(h => h.geo && h.review_summary && druh(h.accommodation_type)).map(h => {
    const p = { lat: h.geo.latitude, lon: h.geo.longitude }, d = km(C, p), n = norm(h.name), k = druh(h.accommodation_type);
    if (d > (ostrov ? 45 : 8) || h.review_summary.rating < 3.7 || h.review_summary.count < (k === "a" ? 3 : 15)) return null;
    const o = mapa.find(e => km(e.p, p) < 0.25 && n.length > 3 && e.n.length > 3 && (e.n.includes(n) || n.includes(e.n)))?.t || {};
    const web = o.website || o["contact:website"], hv = parseInt(o.stars, 10);
    return { k: h.key, n: h.name, d: k, r: h.review_summary.rating, c: h.review_summary.count, y: +p.lat.toFixed(5), x: +p.lon.toFixed(5), f: h.image || undefined,
      s: hv >= 1 && hv <= 5 ? hv : undefined, w: /^https?:\/\//.test(web || "") ? web : undefined, a: o["addr:street"] ? `${o["addr:street"]} ${o["addr:housenumber"] || ""}`.trim() : undefined,
      b: (h.merchandising_labels || []).some(l => /breakfast/i.test(l)) || undefined };
  }).filter(Boolean).sort((a, b) => (b.d === "o") - (a.d === "o") || b.r - a.r || b.c - a.c).slice(0, 220);
}
/* Vo veľkých mestách je objektov vyše tisíc. Najznámejšie majú názov vo veľa jazykoch, preto idú prvé; inak by vypadlo Koloseum aj Sagrada Família. */
const poradie = (m, n = 400) => { const j = new Map([...m].map(([q, e]) => [q, Object.keys(e.tags).filter(k => /^name:/.test(k)).length + (e.tags.wikipedia ? 0.5 : 0)])); return [...m.keys()].sort((a, b) => j.get(b) - j.get(a)).slice(0, n); };
/* Človek, druh zvieraťa alebo rastliny, lietadlo: značka na mape je zle prepojená, navštíviť sa to nedá. */
const nemiesto = w => !!w.claims?.P171 || (w.claims?.P31 || []).some(s => ["Q5", "Q16521", "Q15056993"].includes(s.mainsnak?.datavalue?.value?.id));
async function pamiatky(C, osm, naj = 6) {
  const m = new Map();
  for (const e of osm) { const q = e.tags.wikidata; if (/^Q\d+$/.test(q) && !["hotel", "hostel", "guest_house", "apartment"].includes(e.tags.tourism)) { const s = m.get(q); if (!s || (!s.tags.charge && e.tags.charge) || (!s.tags.fee && e.tags.fee)) m.set(q, e); } }
  const ids = poradie(m), von = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await json("https://www.wikidata.org/w/api.php?" + new URLSearchParams({ action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props: "labels|descriptions|claims|sitelinks", languages: "sk|cs|en", format: "json" }), { headers: UA });
    for (const w of Object.values(r.entities || {})) {
      const e = m.get(w.id), z = Object.keys(w.sitelinks || {}).length, L = x => (w[x]?.sk || w[x]?.cs || w[x]?.en)?.value;
      const y = e?.lat ?? e?.center?.lat, x = e?.lon ?? e?.center?.lon; if (!e || z < naj || NAZVY.vynechat.includes(w.id) || nemiesto(w) || y == null || !(L("labels") || e.tags.name)) continue;
      const c = p => (w.claims?.[p] || []).filter(s => s.rank !== "deprecated" && !s.qualifiers?.P582).map(s => s.mainsnak?.datavalue?.value).filter(Boolean);
      // Vstupné: najprv OpenStreetMap, potom Wikidata; bez údaja nič nevymýšľame.
      const wd = c("P2555").map(v => [+v.amount, MENA[(v.unit || "").split("/").pop()]]).filter(v => v[1]).sort((a, b) => b[0] - a[0])[0];
      const t = e.tags, web = c("P856")[0] || t.website || t["contact:website"], sl = w.sitelinks;
      von.push({ q: w.id, n: velke(NAZVY.sk[w.id] || w.labels?.sk?.value || L("labels") || t.name), e: velke(w.labels?.en?.value), o: L("descriptions"), y: +y.toFixed(5), x: +x.toFixed(5), z, f: c("P18")[0],
        v: t.fee === "no" ? "zdarma" : t.charge ? t.charge.slice(0, 60) : wd ? (wd[0] === 0 ? "zdarma" : `asi ${String(wd[0]).replace(".", ",")} ${wd[1]}`) : t.fee === "yes" ? "platené" : undefined,
        h: t.opening_hours && t.opening_hours.length < 90 ? t.opening_hours : undefined, w: /^https?:\/\//.test(web || "") ? web : undefined,
        i: sl.skwiki ? "https://sk.wikipedia.org/wiki/" + encodeURIComponent(sl.skwiki.title.replace(/ /g, "_")) : sl.enwiki ? "https://en.wikipedia.org/wiki/" + encodeURIComponent(sl.enwiki.title.replace(/ /g, "_")) : undefined });
    }
    await spi(1200);
  }
  return bezMrtvych(von.sort((a, b) => b.z - a.z).filter((p, i, A) => A.findIndex(q => q.n === p.n) === i).slice(0, 30));
}
/* Web, ktorý už neexistuje (404, zrušená doména, neplatný certifikát), vynecháme; appka namiesto neho ponúkne Wikipédiu. Odmietnutie automatu (403) ani pomalý server nie je dôvod. */
const mrtvy = (stav, kod) => [404, 410].includes(stav) || /^(ENOTFOUND|ERR_TLS_CERT_ALTNAME_INVALID|CERT_HAS_EXPIRED)$/.test(kod || "");
/* Adresy pochádzajú z verejne upraviteľných databáz, preto otvárame len verejné weby, aj po každom presmerovaní. */
const NEVEREJNE = new (require("net").BlockList)(); for (const [a, p] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]]) NEVEREJNE.addSubnet(a, p, "ipv4"); for (const [a, p] of [["::", 128], ["::1", 128], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]]) NEVEREJNE.addSubnet(a, p, "ipv6");
async function verejna(u) { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || x.port) return false; const A = await require("dns/promises").lookup(x.hostname.replace(/^\[|\]$/g, ""), { all: true }); return A.length > 0 && A.every(a => !NEVEREJNE.check(a.address, a.family === 6 ? "ipv6" : "ipv4")); }
async function stavWebu(u) {
  try {
    for (let i = 0; i < 6; i++) {
      if (!await verejna(u)) return { neverejna: true };
      const r = await fetch(u, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }, signal: AbortSignal.timeout(12000) }), l = r.headers.get("location"); r.body?.cancel().catch(() => {});
      if (r.status < 300 || r.status > 399 || !l) return { stav: r.status }; u = new URL(l, u).href;
    } return {};
  } catch (e) { return { kod: e.cause?.code || e.code }; }
}
async function bezMrtvych(P) { await Promise.all(P.filter(p => p.w).map(async p => { const s = await stavWebu(p.w); if (s.neverejna || mrtvy(s.stav, s.kod)) delete p.w; })); return P; }
/* Overpass dovolí naraz len málo dotazov; počkáme na voľné miesto podľa jeho stavu. */
async function volno() {
  for (let i = 0; i < 12; i++) {
    const t = await fetch("https://overpass-api.de/api/status", { headers: UA, signal: AbortSignal.timeout(10000) }).then(r => r.text()).catch(() => "");
    if (/slots available now/.test(t)) return;
    await spi(1000 * Math.min(30, Math.max(3, ...[...t.matchAll(/in (\d+) seconds/g)].map(m => +m[1]).sort((a, b) => a - b).slice(0, 1))));
  }
}
/* Vstupné a hodiny z Wikivoyage; páruje sa len podľa Wikidata ID, nie podľa podobného názvu. */
function sablony(txt) {
  const von = {};
  for (const m of txt.matchAll(/\{\{\s*(?:see|do|listing|buy)\s*\|/gi)) {
    let i = m.index + 2, h = 1; while (i < txt.length && h) { if (txt.startsWith("{{", i)) { h++; i += 2; } else if (txt.startsWith("}}", i)) { h--; i += 2; } else i++; }
    const t = txt.slice(m.index, i).replace(/\{\{\s*([A-Z]{3}|€|£)\s*\|\s*([\d.,–-]+)[^{}]*\}\}/g, "$2 $1"), pole = n => t.match(new RegExp(`\\|\\s*${n}\\s*=([^|\\n]*)`, "i"))?.[1].replace(/\{\{[^}]*(\}\}|$)|<[^>]*>|\[\[|\]\]|'{2,}|\}\}$/g, "").replace(/\[https?:\S+\s*([^\]]*)\]?|\(\s*\)/g, "$1").replace(/&nbsp;/g, " ").trim();
    const q = pole("wikidata"), v = pole("price"), rok = pole("lastedit")?.slice(0, 4); if (/^Q\d+$/.test(q || "") && v && v.length > 1) von[q] ??= { v: v.slice(0, 110), rok };
  }
  return von;
}
/* Mestá, kde je v mapách málo pamiatok (Hurghada, Agadir, ostrovy): miesta „See“ z Wikivoyage, ktoré majú polohu. */
function videt(txt, C, naj = 25) {
  const von = [];
  for (const m of txt.matchAll(/\{\{\s*(see|do|listing\s*\|\s*type\s*=\s*see)\s*\|/gi)) {
    let i = m.index + 2, h = 1; while (i < txt.length && h) { if (txt.startsWith("{{", i)) { h++; i += 2; } else if (txt.startsWith("}}", i)) { h--; i += 2; } else i++; }
    const t = txt.slice(m.index, i), pole = n => t.match(new RegExp(`\\|\\s*${n}\\s*=([^|\\n]*)`, "i"))?.[1].replace(/\{\{[^}]*(\}\}|$)|<[^>]*>|\[\[|\]\]|'{2,}|\}\}$/g, "").trim() || "", y = +pole("lat"), x = +pole("long"), n = pole("name").replace(/\s*\(.*\)$/, ""), w = pole("url"), q = pole("wikidata"), f = pole("image");
    if (!n || n.length > 60 || !y || !x || (/^do$/i.test(m[1]) && !/beach|aquarium|museum|mosque|marina|old town|botanic|\bzoo\b/i.test(n)) || km(C, { lat: y, lon: x }) > naj || NAZVY.vynechat.includes(q) || NAZVY.vynechat.includes(n) || von.some(p => p.n === n)) continue;
    von.push({ q: /^Q\d+$/.test(q) ? q : undefined, n: NAZVY.sk[q] || NAZVY.sk[n] || n, e: n, y: +y.toFixed(5), x: +x.toFixed(5), z: 3, f: f || undefined, v: /^free\b[^0-9]*$/i.test(pole("price")) ? "zdarma" : undefined, w: /^https?:\/\//.test(w) ? w : undefined });
  }
  return von;
}
/* Spojí zoznamy bez opakovania: to isté ID, názov alebo miesto do 80 metrov. */
const pridajP = (P, N) => { for (const p of N) if (!P.some(q => (p.q && q.q === p.q) || q.n === p.n || q.e === p.e && p.e || km({ lat: q.y, lon: q.x }, { lat: p.y, lon: p.x }) < 0.08)) P.push(p); return P; };
/* Známe miesta v okolí 20 km priamo z Wikidata: atrakcie, múzeá, chrámy, pláže, parky, pevnosti, zoo, akváriá, staré mestá, majáky a podobne. */
const DRUHY = "Q570116 Q33506 Q207694 Q17431399 Q2087181 Q32815 Q16970 Q2977 Q44613 Q34627 Q16560 Q23413 Q57831 Q1785071 Q40080 Q2281788 Q22698 Q167346 Q839954 Q132510 Q43501 Q194195 Q740326 Q283202 Q174782 Q676050 Q82117 Q39715 Q6017969 Q8072 Q46169 Q54831 Q19757 Q1329623", MALO = 12;
async function okolie(C, r = 20) {
  const q = `SELECT DISTINCT ?i ?c ?s WHERE { SERVICE wikibase:around { ?i wdt:P625 ?c. bd:serviceParam wikibase:center "Point(${C.lon} ${C.lat})"^^geo:wktLiteral; wikibase:radius "${r}". } ?i wikibase:sitelinks ?s; wdt:P31 ?t. FILTER(?s>=2) VALUES ?t { ${DRUHY.split(" ").map(d => "wd:" + d).join(" ")} } FILTER NOT EXISTS { ?i wdt:P576 ?z } } ORDER BY DESC(?s) LIMIT 50`;
  const v = await json("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: { ...UA, Accept: "application/sparql-results+json" }, cas: 30000 });
  return v.results.bindings.map(b => { const m = b.c.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/i); return m && { lat: +m[2], lon: +m[1], tags: { wikidata: b.i.value.split("/").pop() } }; }).filter(Boolean);
}
/* Mestá s málom pamiatok doplní z Wikidata a Wikivoyage; zoznam ostane zoradený podľa známosti. */
async function dopln(nazov, p, C, txt) {
  try { pridajP(p, await pamiatky(C, await okolie(C), 2)); } catch (e) { console.error(`${nazov}: okolie – ${e.message}`); }
  if (txt) pridajP(p, await bezMrtvych(videt(txt, C))); p.sort((a, b) => b.z - a.z).splice(24); return p;
}
/* Podniky z Wikivoyage (lacné a stredné), ktoré ako fungujúce pozná aj OpenStreetMap. t: 1 = lacné, 2 = stredné, 0 = neuvedené. */
function podniky(txt) {
  const von = [], N = [...txt.matchAll(/^={2,6}\s*([^=\n]+?)\s*={2,6}\s*$/gm)].map(m => [m.index, m[1].toLowerCase()]);
  for (const m of txt.matchAll(/\{\{\s*eat\s*\|/gi)) {
    let i = m.index + 2, h = 1; while (i < txt.length && h) { if (txt.startsWith("{{", i)) { h++; i += 2; } else if (txt.startsWith("}}", i)) { h--; i += 2; } else i++; }
    const t = txt.slice(m.index, i), pole = n => t.match(new RegExp(`\\|\\s*${n}\\s*=([^|\\n]*)`, "i"))?.[1].replace(/\{\{[^}]*\}\}|<[^>]*>|\[\[|\]\]|'{2,}|\}\}$/g, "").trim() || "", nad = N.filter(y => y[0] < m.index).at(-1)?.[1] || "", y = +pole("lat"), x = +pole("long"), n = pole("name");
    if (!n || n.length > 60 || !y || !x || /splurge|high.?end|expensive/.test(nad)) continue; von.push({ n, y: +y.toFixed(5), x: +x.toFixed(5), t: /budget|cheap/.test(nad) ? 1 : /mid/.test(nad) ? 2 : 0 });
  }
  return von;
}
async function jedla(txt, C) {
  // Najbližšie k centru; lacné majú miernu prednosť.
  const dal = p => km(C, { lat: p.y, lon: p.x }) * (p.t === 1 ? 1 : 1.3) + 0.2, k = podniky(txt).sort((a, b) => dal(a) - dal(b)).slice(0, 60); if (!k.length) return [];
  const r = await json("https://overpass-api.de/api/interpreter", { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, cas: 60000, body: "data=" + encodeURIComponent(`[out:json][timeout:50];(${k.map(p => `nwr["amenity"~"^(restaurant|cafe|fast_food|pub|bar|food_court|biergarten)$"]["name"](around:150,${p.y},${p.x});`).join("")});out tags center 3000;`) });
  const O = r.elements.map(e => ({ t: e.tags, n: norm(e.tags.name), lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon })).filter(e => e.lat && e.n.length > 2), v = [];
  for (const p of k) { const n = norm(p.n), o = n.length > 2 && O.find(e => km(e, { lat: p.y, lon: p.x }) < 0.15 && (e.n.includes(n) || n.includes(e.n))); if (o && !v.some(q => q.n === p.n)) v.push({ ...p, y: +o.lat.toFixed(5), x: +o.lon.toFixed(5), k: (o.t.cuisine || "").split(";")[0].slice(0, 24) || undefined, h: o.t.opening_hours?.length < 90 ? o.t.opening_hours : undefined }); }
  return v.slice(0, 30);
}
async function voyage(anglicky) {
  const api = "https://en.wikivoyage.org/w/api.php?", z = { action: "query", format: "json", prop: "revisions", rvprop: "content", rvslots: "main" }; let t = "";
  for (const x of [{ titles: anglicky, redirects: 1 }, { generator: "allpages", gapprefix: anglicky + "/", gaplimit: 40 }]) {
    for (let i = 0, dalej = {}; dalej && i < 4; i++) {
      const r = await json(api + new URLSearchParams({ ...z, ...x, ...dalej }), { headers: UA }); await spi(1500); dalej = r.continue;
      for (const s of Object.values(r.query?.pages || {})) t += (s.revisions?.[0]?.slots?.main?.["*"] || "") + "\n";
    }
  }
  return t;
}
const stare = m => { try { const w = {}; new Function("window", fs.readFileSync(path.join(DIR, slug(m) + ".js"), "utf8"))(w); return w.MESTO[m].jedla || []; } catch { return []; } };
async function mesto(nazov, rychlo) {
  if (!rychlo) await volno();
  const [gid, lat, lon, ostrov] = MESTA[nazov], a = `(around:${ostrov ? 20000 : 5000},${lat},${lon})`, C = { lat, lon };
  const q = `[out:json][timeout:50];(nwr["tourism"~"^(hotel|guest_house|apartment)$"]["name"]${a};);out tags center 1500;(nwr["wikidata"]["tourism"~"^(attraction|museum|gallery|viewpoint|zoo|theme_park|aquarium)$"]${a};nwr["wikidata"]["historic"~"^(castle|monument|ruins|archaeological_site|palace|fort|city_gate|church|cathedral|building|tower)$"]${a};nwr["wikidata"]["building"~"^(cathedral|basilica|palace|castle)$"]${a};);out tags center 1500;`;
  const osm = rychlo ? [] : (await json("https://overpass-api.de/api/interpreter", { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), cas: 60000 })).elements.filter(e => e.tags);
  const [h, p] = await Promise.all([hotely(gid, C, ostrov, osm.filter(e => e.tags.tourism && e.tags.name)), pamiatky(C, osm)]);
  const txt = await voyage(ANGL[nazov] || nazov).catch(e => (console.error(`${nazov}: Wikivoyage – ${e.message}`), "")), wv = sablony(txt), je = txt ? await jedla(txt, C).catch(e => (console.error(`${nazov}: jedlo – ${e.message}`), stare(nazov))) : stare(nazov);
  if (!rychlo && p.length < MALO) await dopln(nazov, p, C, txt);
  for (const x of p) { const w = wv[x.q]; if (!w) continue; const zd = /^free\b[^0-9]*$/i.test(w.v) ? "zdarma" : w.v; if (!x.v || x.v === "platené" || x.v.startsWith("asi")) { x.v = zd; x.r = w.rok || undefined; } }
  if (!h.length && !p.length) throw new Error("žiadne údaje");
  const f = path.join(DIR, slug(nazov) + ".js");
  fs.writeFileSync(f + ".tmp", `(window.MESTO??={})[${JSON.stringify(nazov)}]=${JSON.stringify({ kedy: new Date().toISOString(), uplne: !rychlo, c: C, ostrov: !!ostrov, hotely: h, pamiatky: p, jedla: je })};\n`); fs.renameSync(f + ".tmp", f);
  return `${nazov}: ${h.length} ubytovaní (${h.filter(x => x.s).length} s hviezdičkami), ${p.length} pamiatok (${p.filter(x => x.v).length} so vstupným)`;
}
async function obnov(max = 6, diel = 0, spolu = 1, rychlo = false) {
  fs.mkdirSync(DIR, { recursive: true });
  const vek = m => { try { const t = fs.readFileSync(path.join(DIR, slug(m) + ".js"), "utf8"); return /"q":"Q|"uplne":true/.test(t) ? Date.parse(t.match(/"kedy":"([^"]+)"/)[1]) : 1; } catch { return 0; } };
  const z = Object.keys(MESTA).filter((m, i) => i % spolu === diel && (rychlo ? !vek(m) : Date.now() - vek(m) > 6.5 * 864e5)).sort((a, b) => vek(a) - vek(b)).slice(0, max); let zle = 0;
  for (const m of z) { try { console.log(await mesto(m, rychlo)); } catch (e) { console.error(`${m}: ${e.message}`); if (++zle >= 4) break; } await spi(1500); }
}
module.exports = { hotely, mesto, videt, pridajP, dopln, MALO, mrtvy, verejna, stavWebu, voyage, jedla, podniky, poradie, nemiesto, ANGL, sablony, obnov, slug, MESTA };
if (require.main === module) { const [d, s] = (process.argv[3] || "0/1").split("/").map(Number); obnov(+process.argv[2] || 6, d, s, process.argv[4] === "rychlo"); }
