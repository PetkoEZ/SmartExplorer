#!/usr/bin/env node
/* Denný zber letov: Ryanair + Wizz Air + (voliteľne) Travelpayouts. Výsledok ukladá do docs/data.js. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const J = require("./docs/jadro.js");
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "nastavenia.json"), "utf8"));
/* OBCHOD=1: verzia pre App Store berie lety len z partnerského zdroja Travelpayouts. Mená miest má z hlavnej verzie. */
const OBCHOD = process.env.OBCHOD === "1", NAZVY = {}; if (OBCHOD) { const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs/data.js"), "utf8"))(w); for (const [k, l] of Object.entries(w.DATA.letiska)) NAZVY[k] = l.m; }
const DATA = path.join(__dirname, OBCHOD ? "obchod/data/data.js" : "docs/data.js"), STAV = path.join(__dirname, OBCHOD ? "obchod/data/stav.json" : "stav.json");
/* Z Budapešti berieme Wizz Air len z cien iných cestujúcich: má tam vyše sto trás a pri toľkých dopytoch by nás brzdil. */
const CEZ_TP = cfg.wizz_len_travelpayouts || [], zDaleka = l => CEZ_TP.includes(l.z) || CEZ_TP.includes(l.k), WIZZ = ["W6", "W4", "W9"], zdrojLetu = l => (OBCHOD ? "TP" : l.a === "FR" ? "FR" : l.a === "W6" && !zDaleka(l) ? "W6" : "TP");
const DOMOV = cfg.letiska, FR = "https://services-api.ryanair.com";
const dnes = new Date().toLocaleDateString("sv", { timeZone: "Europe/Bratislava" });
const OD = J.plus(dnes, 1), DO = J.plus(dnes, cfg.dni_dopredu);
const spi = ms => new Promise(r => setTimeout(r, ms));

const MESTA = { STN: "Londýn", LTN: "Londýn", LGW: "Londýn", LHR: "Londýn", LCY: "Londýn", SEN: "Londýn", MXP: "Miláno", BGY: "Miláno", LIN: "Miláno",
  CIA: "Rím", FCO: "Rím", TSF: "Benátky", VCE: "Benátky", BVA: "Paríž", CDG: "Paríž", ORY: "Paríž", CRL: "Brusel", BRU: "Brusel", WMI: "Varšava", WAW: "Varšava",
  ATH: "Atény", NAP: "Neapol", TRN: "Turín", SKG: "Solún", PFO: "Pafos", LCA: "Larnaka", SUF: "Lamezia Terme", BRI: "Bari", TPS: "Trapani", TIA: "Tirana",
  DUB: "Dublin", EIN: "Eindhoven", LIS: "Lisabon", OPO: "Porto", CGN: "Kolín nad Rýnom", KRK: "Krakov", OTP: "Bukurešť", BBU: "Bukurešť", SOF: "Sofia", CPH: "Kodaň",
  ARN: "Štokholm", NYO: "Štokholm", HEL: "Helsinki", BER: "Berlín", BLQ: "Bologna", CTA: "Katánia", AGP: "Malaga", PMI: "Palma de Mallorca", FAO: "Faro",
  BSL: "Bazilej", MLH: "Bazilej", KSC: "Košice", SKP: "Skopje", PRN: "Priština", SJJ: "Sarajevo", EVN: "Jerevan", GYD: "Baku", TLV: "Tel Aviv", TGD: "Podgorica",
  KUT: "Kutaisi", RMO: "Kišiňov", VIE: "Viedeň", BUD: "Budapešť", VAR: "Varna", BEG: "Belehrad", NCE: "Nice", VNO: "Vilnius", IST: "Istanbul", SAW: "Istanbul", LPA: "Gran Canaria", TFS: "Tenerife", TFN: "Tenerife", EDI: "Edinburgh",
  FRA: "Frankfurt", HHN: "Frankfurt", MUC: "Mníchov", AMS: "Amsterdam", OSL: "Oslo", TRF: "Oslo", GVA: "Ženeva", ZRH: "Zürich", HAM: "Hamburg", LUX: "Luxemburg", PRG: "Praha", CFU: "Korfu", DUS: "Düsseldorf", STR: "Stuttgart", RIX: "Riga", TLL: "Tallinn", AYT: "Antalya", ADB: "Izmir",
  GDN: "Gdansk", POZ: "Poznaň", GRO: "Girona", LPL: "Liverpool", BRS: "Bristol", GOT: "Göteborg", MRS: "Marseille", PSA: "Pisa", PSR: "Pescara", RHO: "Rodos", RMI: "Rimini", SVQ: "Sevilla", TRS: "Terst", JSI: "Skiathos", ZAD: "Zadar", AHO: "Alghero", LBA: "Leeds", BOJ: "Burgas", CHQ: "Chania", ZAZ: "Zaragoza", DBV: "Dubrovník", CAG: "Cagliari", OLB: "Olbia", HER: "Heraklion", JMK: "Mykonos", JTR: "Santorini", KGS: "Kos", ZTH: "Zakynthos", IBZ: "Ibiza", EFL: "Kefalonia", PVK: "Preveza", PUY: "Pula", AMM: "Ammán", AOK: "Karpathos", BHX: "Birmingham", CDT: "Castellón", EMA: "Nottingham", NCL: "Newcastle", NUE: "Norimberg", RAK: "Marakéš", SNN: "Shannon", TLS: "Toulouse", IAS: "Jasy", SCV: "Suceava", TSR: "Temešvár", TAT: "Poprad", BTS: "Bratislava", BRQ: "Brno", OSR: "Ostrava", PED: "Pardubice", SPU: "Split", OHD: "Ohrid", PDV: "Plovdiv", WRO: "Vroclav", BLL: "Billund", BGO: "Bergen", RTM: "Rotterdam", NTE: "Nantes", LYS: "Lyon", BOD: "Bordeaux", HAJ: "Hannover", BIO: "Bilbao", KEF: "Reykjavík", SSH: "Šarm aš-Šajch", DXB: "Dubaj", DWC: "Dubaj", SHJ: "Šardžá", AUH: "Abú Zabí", KWI: "Kuvajt", JED: "Džidda", DTM: "Dortmund", FNC: "Madeira", MAH: "Menorca", LEJ: "Lipsko", GHV: "Brašov", FLR: "Florencia", VRN: "Verona", MMX: "Malmö", AAR: "Aarhus", SPX: "Káhira", CAI: "Káhira", QSR: "Salerno", KLX: "Kalamata", TGM: "Târgu Mureș", FMM: "Memmingen", MST: "Maastricht", ESB: "Ankara", ESU: "Essaouira", CMN: "Casablanca" };
const TZ = { AL: "Europe/Tirane", AM: "Asia/Yerevan", AZ: "Asia/Baku", BA: "Europe/Sarajevo", XK: "Europe/Belgrade", RS: "Europe/Belgrade", ME: "Europe/Podgorica", MK: "Europe/Skopje",
  GE: "Asia/Tbilisi", IL: "Asia/Jerusalem", EG: "Africa/Cairo", MA: "Africa/Casablanca", MD: "Europe/Chisinau", GB: "Europe/London", IE: "Europe/Dublin", PT: "Europe/Lisbon", GR: "Europe/Athens",
  CY: "Asia/Nicosia", BG: "Europe/Sofia", RO: "Europe/Bucharest", TR: "Europe/Istanbul", FI: "Europe/Helsinki", LT: "Europe/Vilnius", LV: "Europe/Riga", EE: "Europe/Tallinn", IS: "Atlantic/Reykjavik",
  AE: "Asia/Dubai", SA: "Asia/Riyadh", JO: "Asia/Amman", KW: "Asia/Kuwait", UZ: "Asia/Tashkent", KZ: "Asia/Almaty", MV: "Indian/Maldives" };

const brzda = {};
/* Vypínač zdroja: "vypnute" v nastavenia.json. FR a W6 nahradí Travelpayouts, HOT vypne ceny a hodnotenia hotelov. Vypnutého zdroja sa nepýta žiadny skript ani appka v telefóne. */
const VYP = cfg.vypnute || [], vypnuty = u => { const h = new URL(u).host; return VYP.some(z => ({ FR: /(^|\.)ryanair\.com$/, W6: /(^|\.)wizzair\.com$/, HOT: /(^|\.)xotelo\.com$/ })[z]?.test(h)); };
class Http extends Error {}
async function json(url, opt = {}, typ = "json") {
  if (vypnuty(url)) throw new Error(`zdroj je vypnutý (${new URL(url).host})`);
  for (let i = 0; ; i++) {
    // Keď nás server opakovane brzdí, prestaneme sa ho v tejto kontrole pýtať.
    if (brzda[new URL(url).host] >= 6) throw new Error(`server nás dočasne brzdí (${new URL(url).host})`);
    try {
      const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(opt.cas || 20000) });
      if (!r.ok) { const e = new Http(`HTTP ${r.status} (${new URL(url).host})`); e.stav = r.status; e.cakaj = Math.min(60, +r.headers?.get("retry-after") || 0); throw e; }
      const v = await r[typ](); brzda[new URL(url).host] = 0; return v; // ráta sa len brzdenie za sebou
    } catch (e) {
      // Odmietnutie (401/403) neopakujeme ani neobchádzame.
      if (e.stav === 429 || e.stav === 503) { const h = new URL(url).host; if ((brzda[h] = (brzda[h] || 0) + 1) >= 6) throw e; }
      if (i >= 2 || [400, 401, 403, 404].includes(e.stav)) throw e;
      await spi(1000 * Math.max(e.cakaj || 0, 2 ** i));
    }
  }
}
/* Lety vypnutého zdroja len z Travelpayouts. */
const nahrada = id => async L => { if (!process.env.TRAVELPAYOUTS_TOKEN) throw new Error("zdroj je vypnutý a chýba kľúč Travelpayouts"); return { vysl: await zaloha(id, L), zle: [], chyby: 0, posledna: "" }; };
/* Spustí úlohy, zlyhané skúsi ešte raz po prestávke a vráti aj zoznam tých, čo nevyšli. */
async function vsetky(ulohy, naraz, fn, prestavka = 5000, strop = 0.2, predDruhym) {
  const vysl = []; let posledna = "";
  const kolo = async zoznam => {
    const zle = []; let i = 0;
    await Promise.all(Array.from({ length: naraz }, async () => {
      while (i < zoznam.length) { const u = zoznam[i++]; try { vysl.push(...await fn(u)); } catch (e) { zle.push(u); posledna = e.message; } }
    }));
    return zle;
  };
  let zle = await kolo(ulohy);
  if (zle.length && zle.length <= ulohy.length * 0.5) { await spi(prestavka); predDruhym?.(); zle = await kolo(zle); }
  if (!ulohy.length || zle.length > ulohy.length * strop) throw new Error(`zlyhalo ${zle.length} z ${ulohy.length} požiadaviek (${posledna})`);
  return { vysl, zle, chyby: zle.length, posledna };
}
const vRozsahu = l => l.o.slice(0, 10) >= OD && l.o.slice(0, 10) <= DO;
const cas = s => s.slice(0, 16);

function posun(tz, utc) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
    .formatToParts(utc).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(utc / 6e4) * 6e4;
}
function km(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
/* Prílet z miestneho odletu a trvania v minútach, vrátane časových pásiem. */
function prilet(odlet, minut, a, b) {
  const lok = Date.parse(odlet + "Z"), utc = lok - posun(a.tz, lok - posun(a.tz, lok)), p = utc + minut * 6e4;
  return new Date(p + posun(b.tz, p)).toISOString().slice(0, 16);
}

/* Trasy z domácich letísk, ako ich dnes uvádza aerolínia. Prvý raz pre aerolínie a letisko sa len zapamätajú, potom je každá neznáma nová. Zrušenú a obnovenú sezónnu trasu neohlasujeme.
   Keď naraz pribudne vyše 8 trás a viac než polovica známych, prvý zoznam bol zrejme neúplný: zapamätáme si ich bez ohlásenia. Trasu, ktorú aerolínia medzitým stiahla, neukazujeme. */
const STAV_T = path.join(__dirname, "stav-trasy.json"), TRASY = new Map();
const zapisTrasy = (a, z, l) => { if (l.length) TRASY.set(`${a}|${z}`, l); };
function noveTrasy(stav, trasy, dnes) {
  const von = []; for (const [id, l] of trasy) { const zn = (stav[id] ??= {}), znamych = Object.keys(zn).length, pribudlo = l.filter(k => !(k in zn)), ticho = !znamych || (pribudlo.length > 8 && pribudlo.length > znamych / 2); if (ticho && znamych) console.log(`${id}: naraz ${pribudlo.length} neznámych trás, neohlasujem`); for (const k of pribudlo) zn[k] = ticho ? "" : dnes; }
  for (const [id, zn] of Object.entries(stav)) for (const [k, d] of Object.entries(zn)) if (d && d >= J.plus(dnes, -30) && (!trasy.has(id) || trasy.get(id).includes(k))) { const [a, z] = id.split("|"); von.push({ a, z, k, d }); } return von.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
}
/* Ryanair nás po množstve dopytov začne brzdiť, preto idú najprv letiská s najmenej trasami (Brno, Ostrava, Pardubice) a doplnkové dvojice na jeden deň až na konci. */
const poradieFR = u => { const n = {}; for (const q of u) if (q.m) n[q.d] = (n[q.d] || 0) + 1; return u.map((q, i) => ({ q, i })).sort((a, b) => !!a.q.x - !!b.q.x || (n[a.q.d] || 0) - (n[b.q.d] || 0) || a.i - b.i).map(y => y.q); };
async function ryanair(letiska) {
  for (const a of await json(`${FR}/views/locate/5/airports/en/active`))
    letiska[a.code] = { n: a.name, tz: a.timeZone, lat: a.coordinates.latitude, lon: a.coordinates.longitude, kraj: a.country.code.toUpperCase() };
  const mesiace = []; for (let m = OD.slice(0, 7); m <= DO.slice(0, 7); m = J.plus(m + "-28", 5).slice(0, 7)) mesiace.push(m);
  const u = [], uz = new Set();
  for (const d of DOMOV) {
    // Letisko, z ktorého Ryanair nelieta (napríklad Poprad), nesmie zhodiť celú kontrolu.
    const trasy = await json(`${FR}/views/locate/searchWidget/routes/en/airport/${d}`).catch(e => { if (e.stav === 404) return []; throw e; }); if (!trasy.length) continue; zapisTrasy("FR", d, trasy.map(r => r.arrivalAirport.code));
    for (const r of trasy)
      for (const m of mesiace) for (const [z, k] of [[d, r.arrivalAirport.code], [r.arrivalAirport.code, d]]) if (!uz.has(z + k + m)) { uz.add(z + k + m); u.push({ z, k, m, d }); }
    // Kalendár dáva na deň len najlacnejší let; tu doplníme dvojice ráno tam – večer späť.
    for (let x = OD; x <= DO; x = J.plus(x, 1)) u.push({ d, x });
  }
  const jeden = (a, z, k, c) => ({ a: "FR", z, k, o: cas(a.departureDate), p: cas(a.arrivalDate), c: a.price.value });
  return vsetky(poradieFR(u), 3, async q => {
    await spi(cfg.ryanair_pauza_ms ?? 400); // pri rýchlom sťahovaní nás server na čas odmietne
    if (q.x) {
      const p = new URLSearchParams({ departureAirportIataCode: q.d, currency: "EUR", market: "sk-sk", adultPaxCount: 1, durationFrom: 0, durationTo: 0,
        outboundDepartureDateFrom: q.x, outboundDepartureDateTo: q.x, inboundDepartureDateFrom: q.x, inboundDepartureDateTo: q.x,
        outboundDepartureTimeFrom: "00:00", outboundDepartureTimeTo: "12:00", inboundDepartureTimeFrom: "15:00", inboundDepartureTimeTo: "23:59" });
      return (await json(`${FR}/farfnd/v4/roundTripFares?${p}`)).fares.flatMap(f => [f.outbound, f.inbound].filter(l => l.price.currencyCode === "EUR")
        .map(l => jeden(l, l.departureAirport.iataCode, l.arrivalAirport.iataCode)));
    }
    const r = await json(`${FR}/farfnd/v4/oneWayFares/${q.z}/${q.k}/cheapestPerDay?outboundMonthOfDate=${q.m}-01&currency=EUR`);
    return r.outbound.fares.filter(f => f.price && f.price.currencyCode === "EUR" && !f.soldOut && !f.unavailable).map(f => jeden(f, q.z, q.k));
  }, cfg.ryanair_oddych_ms ?? 180000, 0.5, () => { delete brzda[new URL(FR).host]; }); // po troch minútach pokoja raz skúsime, čo chýba
}

/* Wizz Air po istom počte dotazov brzdí. Pri každej trase si preto pamätáme, kedy sa naposledy podarila:
   začíname najstaršími a čo nestihneme, doplní sa z predošlej kontroly (najviac 3 dni staré). */
const STAV_W = path.join(__dirname, "stav-wizz.json"), CERSTVE = 3 * 864e5;
const poradie = (u, casy) => u.map((q, i) => ({ q, i, t: casy[q.id] || "" })).sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.i - b.i)).map(x => x.q);
function doplnTrasy(stareLety, zle, casy, teraz) {
  const c = zle.filter(q => casy[q.id] && Date.parse(teraz) - Date.parse(casy[q.id]) < CERSTVE);
  return stareLety.flatMap(l => { const q = c.find(q => l.o.slice(0, 10) >= q.a && l.o.slice(0, 10) <= q.b && ((l.z === q.d && l.k === q.k) || (l.z === q.k && l.k === q.d))); return q ? [{ ...l, n: denSK(casy[q.id]) }] : []; });
}
/* pasma: časové pásma letísk z predošlej kontroly, presnejšie než podľa krajiny (Kanárske ostrovy). */
async function wizz(letiska, znameTrvania, casy, vyber, pasma = {}) {
  // Verzia je v nastavenia.json; úvodná stránka Wizz Airu má kontrolu proti robotom, preto ju nečítame.
  const API = `https://be.wizzair.com/${cfg.wizz_verzia}/Api`, mapa = await json(`${API}/asset/map?languageCode=en-gb`)
    .catch(e => { throw new Error(`${e.message}, možno treba novú wizz_verzia v nastavenia.json`); });
  const kurzy = (await json("https://open.er-api.com/v6/latest/EUR")).rates;
  const maci = new Set(mapa.cities.map(c => c.mac).filter(m => m && !mapa.cities.some(c => c.iata === m && c.mac === m)));
  for (const c of mapa.cities) if (!letiska[c.iata])
    letiska[c.iata] = { n: c.shortName, lat: c.latitude, lon: c.longitude, kraj: c.countryCode, tz: pasma[c.iata]?.tz || TZ[c.countryCode] || "Europe/Vienna" };
  for (const d of DOMOV) zapisTrasy("W6", d, (mapa.cities.find(c => c.iata === d)?.connections || []).map(s => s.iata).filter(k => !maci.has(k)));
  const u = [];
  for (const d of DOMOV.filter(k => !CEZ_TP.includes(k))) for (const s of mapa.cities.find(c => c.iata === d)?.connections || []) {
    if (u.some(q => q.d === s.iata && q.k === d) || maci.has(s.iata) || ["LON", "ROM", "MIL", "PAR"].includes(s.iata)) continue;
    let i = 0; for (let a = OD; a <= DO; a = J.plus(a, 31)) u.push({ id: `${d}|${s.iata}|${i++}`, d, k: s.iata, a, b: J.plus(a, 30) < DO ? J.plus(a, 30) : DO });
  }
  for (const k of Object.keys(casy)) if (!u.some(q => q.id === k)) delete casy[k];
  const vys = await vsetky(vyber ? vyber(u) : poradie(u, casy), 1, async q => {
    let r;
    try {
      r = await json(`${API}/search/timetable`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        flightList: [[q.d, q.k], [q.k, q.d]].map(([z, k]) => ({ departureStation: z, arrivalStation: k, from: q.a, to: q.b })), priceType: "regular", adultCount: 1, childCount: 0, infantCount: 0 }) });
    } catch (e) { if (e.stav === 400 || e.stav === 404) { casy[q.id] = new Date().toISOString(); return []; } throw e; } // trasa sa v tomto období nelieta
    casy[q.id] = new Date().toISOString(); await spi(cfg.wizz_pauza_ms ?? 4000);
    return [...r.outboundFlights || [], ...r.returnFlights || []].filter(f => f.priceType === "price" && f.price?.amount > 0 && kurzy[f.price.currencyCode]).flatMap(f => {
      const z = f.departureStation, k = f.arrivalStation, A = letiska[z], B = letiska[k];
      if (!A || !B) return [];
      const min = znameTrvania[z + k] || Math.round((km(A, B) / 760 * 60 + 35) / 5) * 5;
      return f.departureDates.map(o => ({ a: "W6", z, k, o: cas(o), p: prilet(cas(o), min, A, B), c: Math.round(f.price.amount / kurzy[f.price.currencyCode] * 100) / 100, e: 1 }));
    });
  }, 5000, 1);
  return { ...vys, trasy: true, najstarsie: u.map(q => casy[q.id] || "").sort()[0] };
}

/* Ďalšie aerolínie: ceny, ktoré za posledné dni našli iní cestujúci. Treba bezplatný kľúč TRAVELPAYOUTS_TOKEN. */
/* Doplní letiská, na ktoré Ryanair ani Wizz Air nelietajú. */
function doplnLetiska(letiska, zoznam) {
  for (const l of zoznam) if (l.iata_type === "airport" && l.coordinates && l.time_zone) { const s = letiska[l.code]; if (!s) letiska[l.code] = { n: l.name_translations?.en?.replace(/ (International )?Airport$/, "") || l.code, lat: l.coordinates.lat, lon: l.coordinates.lon, kraj: l.country_code, tz: l.time_zone }; else { s.lat ??= l.coordinates.lat; s.lon ??= l.coordinates.lon; s.tz ??= l.time_zone; } }
}
/* Deň, keď cestujúci cenu našiel, je v odkaze na let (search_date=DDMMRRRR). Keď chýba alebo je nezmyselný, vek neuvádzame. */
function najdene(link, dnes0 = dnes) { const m = /[?&]search_date=(\d\d)(\d\d)(20\d\d)(?:&|$)/.exec(link || ""), d = m && `${m[3]}-${m[2]}-${m[1]}`; return d && !isNaN(Date.parse(d)) && d < dnes0 && d >= J.plus(dnes0, -30) ? d : undefined; }
/* Travelpayouts má limit otázok za minútu, preto sa ho zdroje pýtajú po jednom, nie naraz. */
let tpRad = Promise.resolve();
const tpLety = (...a) => { const p = tpRad.then(() => tpNaraz(...a)); tpRad = p.catch(() => {}); return p; };
/* Lety z Travelpayouts pre otázky [odkiaľ, kam, trh]; smie(let) vyberie aerolínie. */
async function tpNaraz(letiska, q, smie, pauza) {
  doplnLetiska(letiska, await json("https://api.travelpayouts.com/data/en/airports.json"));
  // Bez mesiaca vráti API naraz všetky mesiace, preto stačí jedna otázka na trasu, smer a trh. Slovenský trh pozná aj lety, ktoré predvolený nemá.
  const pytaj = (z, k, market) => json(`https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${new URLSearchParams({ origin: z, destination: k, ...(market && { market }), one_way: true, direct: true, currency: "eur", sorting: "price", limit: 1000 })}`,
    { headers: { "X-Access-Token": process.env.TRAVELPAYOUTS_TOKEN } });
  const preved = r => (r.data || []).filter(f => f.transfers === 0 && f.price > 0 && smie(f)).flatMap(f => {
    const z = f.origin_airport, k = f.destination_airport, A = letiska[z], B = letiska[k], min = f.duration_to || f.duration;
    return A && B && min ? [{ a: WIZZ.includes(f.airline) ? "W6" : f.airline, z, k, o: cas(f.departure_at), p: prilet(cas(f.departure_at), min, A, B), c: f.price, n: najdene(f.link) }] : [];
  });
  const r = await vsetky(q, 3, async ([z, k, m]) => { const v = preved(await pytaj(z, k, m)); await spi(pauza); return v; });
  return { vysl: novsie(r.vysl), zle: [], chyby: r.chyby, posledna: r.posledna };
}
/* Ten istý let viackrát: platí cena nájdená neskôr, pri rovnakom dni nižšia. Bez dňa je dnešná. */
function novsie(l0) { const naj = new Map(), n = y => y.n || "9"; for (const l of l0) { const k = [l.a, l.z, l.k, l.o].join(), s = naj.get(k); if (!s || n(l) > n(s) || (n(l) === n(s) && l.c < s.c)) naj.set(k, l); } return [...naj.values()]; }
function travelpayouts(letiska, pauza = 250) {
  // Bez cieľa vráti API len najlacnejší let dňa (väčšinou Ryanair), preto sa pýtame na každé mesto zvlášť. Limit je 600 dopytov za minútu.
  const q = DOMOV.flatMap(d => [...new Set([...(cfg.dalsie_ciele[d] || []), ...(OBCHOD ? cfg.obchod_ciele[d] || [] : [])])].flatMap(c => ["", "sk"].flatMap(t => [[d, c, t], [c, d, t]])));
  return tpLety(letiska, q, f => OBCHOD ? [...WIZZ, "FR", ...cfg.dalsie_aerolinie].includes(f.airline) : cfg.dalsie_aerolinie.includes(f.airline) || (WIZZ.includes(f.airline) && zDaleka({ z: f.origin_airport, k: f.destination_airport })), pauza);
}
/* Záloha, keď Ryanair alebo Wizz Air vypadne: ich známe trasy sa opýtame Travelpayouts. Letov je menej, ale máme na ne súhlas a appka neostane prázdna. */
const trasyZalohy = (stav, id) => Object.entries(stav).filter(([k]) => k.startsWith(id + "|") && DOMOV.includes(k.split("|")[1])).flatMap(([k, c]) => Object.keys(c).flatMap(m => { const d = k.split("|")[1]; return ["", "sk"].flatMap(t => [[d, m, t], [m, d, t]]); }));
async function zaloha(id, letiska, pauza = 250) {
  let stav = {}; try { stav = JSON.parse(fs.readFileSync(STAV_T, "utf8")); } catch {} const q = trasyZalohy(stav, id); if (!q.length) return [];
  return (await tpLety(letiska, q, f => (id === "FR" ? f.airline === "FR" : WIZZ.includes(f.airline)), pauza)).vysl.filter(l => vRozsahu(l) && zdrojLetu(l) === id);
}

function nacitajStare() {
  try { return JSON.parse(fs.readFileSync(DATA, "utf8").replace(/^window\.DATA=/, "").replace(/;\s*$/, "")); } catch { return null; }
}
const rozbal = d => d.lety.map(([a, z, k, o, p, c, e, , n]) => ({ a, z, k, o, p, c, e, ...(n && { n }) }));
/* Ceny prevzaté zo staršej kontroly si pamätajú deň, z ktorého sú. */
const zoDna = (l, kedy) => { const d = denSK(kedy); return l.map(y => ({ ...y, n: y.n || d })); };
/* Z predošlej kontroly berieme len ceny najviac 3 dni staré, aj keď zdroj vypadáva viac dní po sebe. */
const doplnky = (l, kedy, teraz) => zoDna(l, kedy).filter(y => y.n > J.plus(denSK(teraz), -4));
/* Zdroj odpovedal bez chyby, ale letov je menej než polovica: odpoveď je zrejme neúplná. Po 3 dňoch ju prijmeme, vtedy je zmena skutočná. */
const podozrivo = (n, s, teraz) => !!s?.kedy && s.letov >= 200 && n < s.letov / 2 && Date.parse(teraz) - Date.parse(s.kedy) < 3 * 864e5;
function uloz(f, t) { fs.writeFileSync(f + ".tmp", t); fs.renameSync(f + ".tmp", f); }

/* Vyberie nové tipy: lacné a ešte neohlásené, alebo citeľne zlacnené. */
function tipy(data, stav, cfg) {
  const nove = [];
  for (const typ of ["den", "vikend", "tyzden"]) if (cfg.upozornit_do_eur[typ]) for (const g of J.zoskup(J.kombinuj(data, { typ }))) {
    const x = g[0], k = typ + "|" + J.kluc(x);
    if (x.cena > cfg.upozornit_do_eur[typ]) continue;
    if (stav[k] == null || x.cena <= stav[k] * (1 - cfg.upozornit_pri_zlacneni_o_percent / 100)) { stav[k] = x.cena; nove.push({ ...x, typ }); }
  }
  for (const k of Object.keys(stav)) if (k.split("|")[3] < OD) delete stav[k];
  return nove.sort((a, b) => a.cena - b.cena);
}
async function upozorni(nadpis, text, odkaz, akcie = []) {
  if (process.argv.includes("--ticho")) return false;
  let ok = false;
  if (process.env.NTFY_TEMA) await fetch("https://ntfy.sh/", { method: "POST", body: JSON.stringify({ topic: process.env.NTFY_TEMA, title: nadpis, message: text, tags: ["airplane"], ...(process.env.APP_URL && { click: process.env.APP_URL + (odkaz || ""), ...(akcie.length && { actions: akcie.slice(0, 3).map(([label, h]) => ({ action: "view", label, url: process.env.APP_URL + h })) }) }) }), signal: AbortSignal.timeout(15000) })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); ok = true; }).catch(e => console.error("ntfy:", e.message));
  if (process.env.DISPLAY) try { execFileSync("notify-send", ["-a", "Čistý úlet", "-i", "airplane-mode", nadpis, text], { timeout: 10000 }); } catch {}
  return ok;
}

function historia(lety, dnes) {
  const f = path.join(path.dirname(DATA), "historia.js"), w = {}; try { new Function("window", fs.readFileSync(f, "utf8"))(w); } catch {}
  const H = w.HISTORIA || {}, m = {}; for (const l of lety) (m[l.z + l.k] ??= []).push(l.c);
  for (const [k, v] of Object.entries(m)) { v.sort((a, b) => a - b); H[k] = [...(H[k] || []).filter(x => x[0] !== dnes), [dnes, v[0], v[Math.floor(v.length / 2)]]].slice(-60); }
  uloz(f, "window.HISTORIA=" + JSON.stringify(H) + ";\n");
}
/* Raz denne stačí: čo už dnes stiahol počítač, GitHub neopakuje a naopak. Neúspešný Ryanair sa skúsi znova. */
const denSK = t => new Date(t).toLocaleDateString("sv", { timeZone: "Europe/Bratislava" });
const zdrojDnes = (d, id, teraz) => !!d?.zdroje.some(z => z.id === id && z.stav !== "chyba" && z.kedy && denSK(z.kedy) === denSK(teraz));
const dnesHotovo = (d, teraz, kluc = !!process.env.TRAVELPAYOUTS_TOKEN) => !!d?.kedy && denSK(d.kedy) === denSK(teraz) && (OBCHOD || zdrojDnes(d, "FR", teraz)) && (!kluc || zdrojDnes(d, "TP", teraz));
async function main() {
  if (!process.argv.some(p => p.startsWith("--znova")) && dnesHotovo(nacitajStare(), Date.now())) return console.log("Lety sú dnes už skontrolované.");
  const stare = nacitajStare(), LETISKA = {}, ZDROJE = [], teraz = new Date().toISOString(); let LETY = [];
  let casyW = {}; try { casyW = JSON.parse(fs.readFileSync(STAV_W, "utf8")); } catch {}
  /* Každý zdroj má vlastné lety a letiská, preto môžu bežať naraz. Spájajú sa v pevnom poradí, údaje o letisku platia od prvého zdroja. */
  const nacitaj = async (id, nazov, fn) => {
    const letiska = {}, lety = [], zdroje = [];
    try {
      // Zdroj, ktorý sa dnes už podaril, sa znova nepýtame.
      if (!process.argv.some(p => p === "--znova" || p === "--znova=" + id) && zdrojDnes(stare, id, teraz)) { const l = rozbal(stare).filter(l => vRozsahu(l) && zdrojLetu(l) === id); for (const [k, v] of Object.entries(stare.letiska)) letiska[k] ??= { ...v }; lety.push(...l); zdroje.push(stare.zdroje.find(z => z.id === id)); return console.log(`${nazov}: dnes už skontrolované, ${l.length} letov`); }
      const { vysl, chyby, zle, posledna, trasy, najstarsie } = await fn(letiska), ok = vysl.filter(vRozsahu);
      if (!ok.length) throw new Error("žiadne lety");
      const s = stare?.zdroje.find(z => z.id === id);
      if (!process.argv.some(p => p === "--znova" || p === "--znova=" + id) && !(chyby && trasy) && !VYP.includes(id) && podozrivo(ok.length, s, teraz)) throw new Error(`podozrivo málo letov: ${ok.length}, naposledy ${s.letov}`);
      if (chyby && trasy) {
        const dopln = stare ? doplnTrasy(rozbal(stare).filter(l => vRozsahu(l) && zdrojLetu(l) === id && letiska[l.z] && letiska[l.k]), zle, casyW, teraz) : [];
        ok.push(...dopln); console.log(`${nazov}: ${dopln.length} letov doplnených z predošlých kontrol (${posledna})`);
      } else if (chyby && s?.kedy && Date.parse(teraz) - Date.parse(s.kedy) < 3 * 864e5) {
        const chyba = l => zle.some(u => { const x = l.o.slice(0, 10);
          return u.a ? x >= u.a && x <= u.b && [l.z, l.k].includes(u.d) && [l.z, l.k].includes(u.k) : u.m && u.z === l.z && u.k === l.k && x.startsWith(u.m); });
        const dopln = rozbal(stare).filter(l => vRozsahu(l) && zdrojLetu(l) === id && chyba(l) && letiska[l.z] && letiska[l.k]);
        const d0 = doplnky(dopln, s.kedy, teraz); ok.push(...d0); console.log(`${nazov}: ${d0.length} letov doplnených z predošlej kontroly (${posledna})`);
      }
      lety.push(...ok); zdroje.push({ id, nazov, stav: chyby ? "ciastocne" : "ok", chyby, kedy: teraz, letov: ok.length, ...(VYP.includes(id) && { vypnuty: true }), ...(trasy && chyby && { najstarsie }) });
      console.log(`${nazov}: ${ok.length} letov, ${chyby} chýb`);
    } catch (e) {
      const s = stare?.zdroje.find(z => z.id === id), cerstve = !VYP.includes(id) && s?.kedy && Date.parse(teraz) - Date.parse(s.kedy) < 3 * 864e5;
      const zal = cerstve ? doplnky(rozbal(stare).filter(l => vRozsahu(l) && zdrojLetu(l) === id), s.kedy, teraz) : [];
      for (const [k, v] of Object.entries(stare?.letiska || {})) letiska[k] ??= { ...v };
      lety.push(...zal); zdroje.push({ id, nazov, stav: "chyba", kedy: s?.kedy || null, letov: zal.length, preco: String(e.message).slice(0, 160) });
      console.error(`${nazov}: zlyhalo – ${e.message}; použitých ${zal.length} starších letov`);
    }
    return { letiska, lety, zdroj: zdroje[0] };
  };
  const spoj = v => { LETY.push(...v.lety); ZDROJE.push(v.zdroj); for (const [k, l] of Object.entries(v.letiska)) { const s = (LETISKA[k] ??= {}); for (const [n, h] of Object.entries(l)) s[n] ??= h; } };
  // Trvanie letov Wizz Airu poznáme z predošlých letov Ryanairu na tej istej trase, inak sa odhadne zo vzdialenosti.
  const trv = {}, znameL = stare?.letiska || {};
  for (const l of stare ? rozbal(stare).filter(l => l.a === "FR") : []) if (znameL[l.z]?.tz && znameL[l.k]?.tz) {
    const a = Date.parse(l.o + "Z"), b = Date.parse(l.p + "Z");
    trv[l.z + l.k] ??= Math.round((b - posun(znameL[l.k].tz, b) - a + posun(znameL[l.z].tz, a)) / 6e4);
  }
  const tpStare = stare?.zdroje.find(z => z.id === "TP");
  const BEH = OBCHOD ? [] : [nacitaj("FR", "Ryanair", VYP.includes("FR") ? nahrada("FR") : ryanair), nacitaj("W6", "Wizz Air", VYP.includes("W6") ? nahrada("W6") : L => wizz(L, trv, casyW, undefined, znameL))];
  if (process.env.TRAVELPAYOUTS_TOKEN) BEH.push(nacitaj("TP", "Ďalšie aerolínie", L => travelpayouts(L)));
  else if (tpStare?.kedy && Date.parse(teraz) - Date.parse(tpStare.kedy) < 3 * 864e5) BEH.push(nacitaj("TP", "Ďalšie aerolínie", () => { throw new Error("tu nie je kľúč"); })); // bez kľúča ostanú najviac 3 dni staré ceny
  for (const v of await Promise.all(BEH)) spoj(v);
  if (!OBCHOD) uloz(STAV_W, JSON.stringify(casyW));
  // Ryanair je najväčší zdroj: keď zlyhal, po ostatných zdrojoch to skúsime ešte raz.
  const frZle = ZDROJE.findIndex(z => z.id === "FR" && z.stav === "chyba" && !VYP.includes("FR"));
  if (frZle >= 0) { const zal = LETY.filter(l => zdrojLetu(l) === "FR"), z0 = ZDROJE.splice(frZle, 1)[0]; LETY = LETY.filter(l => zdrojLetu(l) !== "FR"); for (const h in brzda) brzda[h] = 0; await spi(cfg.ryanair_znova_ms ?? 60000);
    spoj(await nacitaj("FR", "Ryanair", ryanair)); const i = ZDROJE.findIndex(z => z.id === "FR"), z = ZDROJE.splice(i, 1)[0]; ZDROJE.unshift(z); if (z.stav === "chyba" && z.letov < z0.letov) { LETY = [...LETY.filter(l => zdrojLetu(l) !== "FR"), ...zal]; ZDROJE[0] = z0; } }
  if (!OBCHOD && process.env.TRAVELPAYOUTS_TOKEN) for (const z of ZDROJE.filter(z => ["FR", "W6"].includes(z.id) && z.stav === "chyba" && !VYP.includes(z.id))) try {
    const moje = LETY.filter(l => zdrojLetu(l) === z.id), v = novsie([...moje, ...await zaloha(z.id, LETISKA)]); LETY = [...LETY.filter(l => zdrojLetu(l) !== z.id), ...v]; z.zaloha = v.length - moje.length; z.letov = v.length; console.log(`${z.nazov}: ${z.zaloha} letov navyše zo zálohy Travelpayouts`);
  } catch (e) { console.error(`Záloha ${z.nazov}: ${e.message}`); }
  if (!LETY.length) { await upozorni("Kontrola leteniek zlyhala", "Zostáva posledný prehľad."); process.exit(1); }

  const uniq = new Map();
  for (const l of LETY) { const k = [l.a, l.z, l.k, l.o].join(); if (!uniq.has(k) || uniq.get(k).c > l.c) uniq.set(k, l); }
  LETY = [...uniq.values()].sort((a, b) => (a.o < b.o ? -1 : a.o > b.o ? 1 : 0));
  // Predošlá cena letu (ak sa zmenila) a denná história najnižšej a bežnej ceny trasy.
  if (stare) { const p = new Map(stare.lety.map(l => [[l[0], l[1], l[2], l[3]].join(), l])); for (const l of LETY) { const s = p.get([l.a, l.z, l.k, l.o].join()); const c = s && (s[5] !== l.c ? s[5] : s[7]); if (c) l.pred = c; } }
  if (!OBCHOD) historia(LETY, teraz.slice(0, 10));
  // Koľko letov od včera zdraželo a zlacnelo; len zdroje, ktoré sa dnes aj naposledy načítali celé.
  if (!OBCHOD && stare && denSK(stare.kedy) !== denSK(teraz)) { const f = path.join(path.dirname(DATA), "trend.js"), w = {}; try { new Function("window", fs.readFileSync(f, "utf8"))(w); } catch {}
    const cele = d => d.zdroje.filter(z => z.stav === "ok" && z.kedy).map(z => z.id), vcera = cele(stare); uloz(f, "window.TREND=" + JSON.stringify(J.trend(w.TREND || {}, rozbal(stare), LETY, denSK(teraz), cele({ zdroje: ZDROJE }).filter(z => vcera.includes(z)))) + ";\n"); }
  const pouzite = new Set(LETY.flatMap(l => [l.z, l.k]));
  const L = Object.fromEntries([...pouzite].map(k => [k, { n: LETISKA[k]?.n || k, m: MESTA[k] || NAZVY[k] || LETISKA[k]?.m || LETISKA[k]?.n || k, kraj: LETISKA[k]?.kraj, tz: LETISKA[k]?.tz || stare?.letiska[k]?.tz }]));
  const data = { kedy: teraz, domov: DOMOV, limit: cfg.upozornit_do_eur, zdroje: ZDROJE, ...(VYP.length && { vypnute: VYP }), letiska: L, lety: LETY };
  const prvy = !fs.existsSync(STAV), stav = prvy ? {} : JSON.parse(fs.readFileSync(STAV, "utf8")), znamyTyp = new Set(Object.keys(stav).map(k => k.split("|")[0])),
    nove = tipy(data, stav, cfg).filter(x => znamyTyp.has(x.typ)); // nový druh výletov prvýkrát neohlasujeme
  uloz(DATA, "window.DATA=" + JSON.stringify({ ...data, lety: LETY.map(l => [l.a, l.z, l.k, l.o, l.p, l.c, l.e || 0, ...(l.n && l.n < denSK(teraz) ? [l.pred || 0, l.n] : l.pred ? [l.pred] : [])]) }) + ";\n");
  uloz(STAV, JSON.stringify(stav, null, 0));
  if (TRASY.size) { let t = {}; try { t = JSON.parse(fs.readFileSync(STAV_T, "utf8")); } catch {} const N = noveTrasy(t, TRASY, denSK(teraz)).filter(n => LETISKA[n.k] && !J.DOMACE[n.k]).map(n => ({ ...n, m: MESTA[n.k] || LETISKA[n.k].m || LETISKA[n.k].n, kraj: LETISKA[n.k].kraj }));
    uloz(STAV_T, JSON.stringify(t)); uloz(path.join(path.dirname(DATA), "nove.js"), "window.NOVE=" + JSON.stringify(N) + ";\n"); console.log(`Nové trasy za 30 dní: ${N.length}`); }
  console.log(`Spolu ${LETY.length} letov, ${nove.length} nových tipov.`);
  const zle = ZDROJE.filter(z => z.stav === "chyba" && !(z.kedy && Date.now() - Date.parse(z.kedy) < 2 * 864e5)); // krátky výpadok nehlásime
  if (zle.length) await upozorni("Čistý úlet: výpadok zdroja", zle.map(z => z.nazov).join(", ") + " – ceny nemusia byť aktuálne.");
  if (nove.length && !prvy && !cfg.upozornit_spolu) await upozorni(`Čistý úlet: ${nove.length} nových tipov`, nove.slice(0, 5)
    .map(x => `${x.m} z ${x.t.z}, ${x.t.o.slice(8, 10)}.${x.t.o.slice(5, 7)}.${x.noci ? ` – ${x.s.o.slice(8, 10)}.${x.s.o.slice(5, 7)}.` : ""}: ${x.cena.toFixed(2).replace(".", ",")} €`).join("\n"));
}
module.exports = { VYP, vypnuty, trasyZalohy, novsie, poradieFR, wizz, noveTrasy, doplnky, podozrivo, najdene, zoDna, MESTA, MIESTA_FR: FR, spi, cfg, travelpayouts, doplnLetiska, dnesHotovo, denSK, doplnTrasy, poradie, upozorni, tipy, prilet, km, json, vsetky };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
