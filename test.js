const t = require("node:test"), a = require("node:assert"), J = require("./docs/jadro.js"), Z = require("./zber.js");
const L = (a, z, k, o, p, c) => ({ a, z, k, o, p, c });
const D = { domov: ["BTS", "VIE"], letiska: { STN: { m: "Londýn" }, LTN: { m: "Londýn" } }, lety: [
  L("W6", "BTS", "LTN", "2027-02-27T09:15", "2027-02-27T10:45", 20), L("FR", "BTS", "STN", "2027-02-27T07:05", "2027-02-27T08:25", 60),
  L("FR", "STN", "BTS", "2027-02-27T18:35", "2027-02-27T21:45", 26), L("FR", "STN", "VIE", "2027-02-28T18:00", "2027-02-28T21:00", 10), L("FR", "STN", "BTS", "2027-02-27T09:00", "2027-02-27T12:00", 1)] };
t("Veľká noc a sviatky", () => { a.equal(J.velkaNoc(2027), "2027-03-28"); a.ok(J.sviatky(2027).has("2027-03-26") && J.sviatky(2027).has("2027-03-29")); a.ok(!J.sviatky(2027).has("2027-09-01")); });
t("dni voľna", () => { a.equal(J.dniVolna("2027-01-29T09:00", "2027-01-31T10:00"), 1); a.equal(J.dniVolna("2027-01-29T17:25", "2027-01-31T10:00"), 0); a.equal(J.dniVolna("2027-03-26T09:00", "2027-03-29T10:00"), 0); });
t("víkend", () => { a.ok(J.jeVikend("2027-01-30", "2027-01-31")); a.ok(!J.jeVikend("2027-01-31", "2027-02-02")); a.ok(J.jeVikend("2027-01-05", "2027-01-07")); });
t("jeden deň kombinuje aerolínie, vynechá skorý návrat", () => { const v = J.kombinuj(D, { typ: "den" }); a.deepEqual(v.map(x => x.cena), [46, 86]); a.ok(v[0].ineTam && !v[0].ine); });
t("batožina a filtre", () => { a.equal(J.kombinuj(D, { typ: "den", batozina: 25 })[0].cena, 96); a.equal(J.kombinuj(D, { typ: "den", aerolinie: ["FR"] }).length, 1); });
t("návrat na iné letisko len po povolení", () => { a.equal(J.kombinuj(D, { typ: "vikend" }).length, 0); a.equal(J.kombinuj(D, { typ: "vikend", ineLetisko: true }).length, 2); });
t("cez týždeň, dĺžka a deň odletu", () => { const E = { ...D, lety: [L("FR", "BTS", "STN", "2027-02-01T07:00", "2027-02-01T08:20", 10), L("FR", "STN", "BTS", "2027-02-03T18:00", "2027-02-03T21:00", 10), L("FR", "STN", "BTS", "2027-02-04T18:00", "2027-02-04T21:00", 10)] };
  const n = v => J.kombinuj(E, v).length; a.equal(n({ typ: "tyzden" }), 2); a.equal(n({ typ: "vikend" }), 0); a.equal(n({ typ: "viac" }), 2); a.equal(n({ typ: "viac", noci: [2] }), 1); a.equal(n({ typ: "viac", dniOdletu: [2] }), 0); a.equal(n({ typ: "viac", dniOdletu: [1], noci: [3] }), 1); });
t("tipy sa neopakujú, zlacnenie áno", () => { const c = { upozornit_do_eur: { den: 50, vikend: 50 }, upozornit_pri_zlacneni_o_percent: 15 }, s = {}; a.equal(Z.tipy(D, s, c).length, 1); a.equal(Z.tipy(D, s, c).length, 0);
  const E = { ...D, lety: D.lety.map(l => ({ ...l, c: l.c / 2 })) }; a.equal(Z.tipy(E, s, c)[0].cena, 23); });
t("prílet cez časové pásma", () => { const S = { tz: "Europe/Bratislava" }; a.equal(Z.prilet("2027-01-29T09:15", 150, S, { tz: "Europe/London" }), "2027-01-29T10:45"); a.equal(Z.prilet("2027-01-26T08:20", 205, S, { tz: "Asia/Yerevan" }), "2027-01-26T14:45"); });
t("pri brzdení servera sa prestane pýtať", async () => { const f = global.fetch; let n = 0; global.fetch = async () => { n++; return { ok: false, status: 503 }; };
  try { await a.rejects(Z.vsetky([...Array(50).keys()], 1, () => Z.json("https://test.invalid/x"), 1), /brzdí/); a.equal(n, 6); } finally { global.fetch = f; } });
t("zlyhaná úloha sa zopakuje", async () => { let n = 0; const r = await Z.vsetky([1, 2, 3], 1, async u => { if (u === 2 && !n++) throw new Error("x"); return [u]; }, 1); a.deepEqual(r.vysl, [1, 3, 2]); a.equal(r.chyby, 0); });
t("vstupné z Wikivoyage", () => { const s = require("./mesta.js").sablony("x {{see\n| name=A | wikidata=Q1 | price=€15, {{small|x}} | lastedit=2024-05-01}} {{see|name=B|wikidata=Q2|price=}} {{do|name=C|price=€3}}"); a.deepEqual(Object.keys(s), ["Q1"]); a.equal(s.Q1.rok, "2024"); a.match(s.Q1.v, /^€15/); });
t("odhad pobytu a vzdialenosť", () => { a.equal(J.pobyt(100, 2, 1, 1.17), 234); a.ok(Math.abs(J.km({ lat: 48.1486, lon: 17.1077 }, { y: 48.2082, x: 16.3738 }) - 55) < 1); });
t("doprava autom aj verejnou dopravou", () => { const x = { noci: 2, t: { z: "BTS", k: "BCN" }, s: { z: "BCN", k: "VIE" } };
  a.deepEqual(J.doprava(x, 2, { bus: { BTS: 1.5, VIE: 10 } }), { doma: 23, park: 0, ciel: 29.8 });
  a.deepEqual(J.doprava(x, 2, { auto: 1, park: { BTS: 8 }, palivo: { BTS: "5" }, vlastne: { BCN: 0 } }), { doma: 5, park: 24, ciel: 0 }); });
t("uložený výlet sa nájde aj po posune času", () => { const l = (z, k, o, c) => ({ a: "FR", z, k, o, p: o, c }), u = { t: l("BTS", "BCN", "2027-02-01T07:00", 20), s: l("BCN", "BTS", "2027-02-03T20:00", 20) };
  const D = { lety: [l("BTS", "BCN", "2027-02-01T07:30", 15), l("BCN", "BTS", "2027-02-03T20:00", 12.5)] }; const n = J.najdi(D, u); a.equal(n.cena, 27.5); a.equal(n.posun, true); a.equal(J.najdi({ lety: [] }, u), null); });
t("prílet po polnoci potrebuje hotel od predošlého dňa", () => { const x = p => ({ t: { p }, s: { o: "2027-01-19T20:40" } });
  a.equal(J.prichod(x("2027-01-18T00:20")), "2027-01-17"); a.equal(J.hotelNoci(x("2027-01-18T00:20")), 2); a.equal(J.prichod(x("2027-01-18T08:20")), "2027-01-18"); a.equal(J.hotelNoci(x("2027-01-18T08:20")), 1); });
