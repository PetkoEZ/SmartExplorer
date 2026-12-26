/* Spoločná logika pre appku aj denný zber: sviatky, dni voľna, skladanie letov. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory(); else root.Jadro = factory();
})(this, function () {
  const DEN = 864e5;
  const ts = d => Date.parse(d.slice(0, 10) + "T00:00:00Z");
  const plus = (d, n) => new Date(ts(d) + n * DEN).toISOString().slice(0, 10);
  const dow = d => new Date(ts(d)).getUTCDay(); // 0 = nedeľa

  function velkaNoc(r) {
    const a = r % 19, b = Math.floor(r / 100), c = r % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), x = h + l - 7 * m + 114;
    return `${r}-${String(Math.floor(x / 31)).padStart(2, "0")}-${String(x % 31 + 1).padStart(2, "0")}`;
  }
  const pamat = {};
  /* Slovenské sviatky s pracovným voľnom. 1. 9. a 17. 11. sú sviatky bez voľna, preto tu nie sú. */
  function sviatky(r) {
    if (!pamat[r]) {
      const v = velkaNoc(r);
      pamat[r] = new Set(["01-01", "01-06", "05-01", "05-08", "07-05", "08-29", "09-15", "11-01", "12-24", "12-25", "12-26"]
        .map(x => `${r}-${x}`).concat(plus(v, -2), plus(v, 1)));
    }
    return pamat[r];
  }
  const jeSviatok = d => sviatky(+d.slice(0, 4)).has(d.slice(0, 10));
  const jeVolny = d => [0, 6].includes(dow(d)) || jeSviatok(d);

  /* Koľko pracovných dní treba vziať; deň s odletom od 16:00 sa neráta. */
  function dniVolna(von, spat) {
    let n = 0;
    for (let d = von.slice(0, 10); d <= spat.slice(0, 10); d = plus(d, 1))
      if (!jeVolny(d) && !(d === von.slice(0, 10) && von.slice(11) >= "16:00")) n++;
    return n;
  }
  /* Víkend = obsahuje sobotu aj nedeľu, alebo sviatok v pracovnom týždni. */
  function jeVikend(a, b) {
    let so = false, ne = false, sv = false;
    for (let d = a; d <= b; d = plus(d, 1)) {
      const w = dow(d);
      if (w === 6) so = true; else if (w === 0 && so) ne = true; else if (w && jeSviatok(d)) sv = true;
    }
    return (so && ne) || sv;
  }

  /* typ: "den" | "vikend" | "tyzden" (bez celého víkendu a sviatku) | "viac" (oboje) */
  const sediTyp = (typ, a, b) => typ === "viac" || jeVikend(a, b) === (typ === "vikend");

  /* let = {a: aerolínia, z: odkiaľ, k: kam, o: odlet, p: prílet, c: cena, e: odhad príletu} */
  function kombinuj(data, v) {
    const domov = new Set(data.domov), lety = data.lety, mesto = k => (data.letiska[k] || {}).m || k;
    const spat = new Map(), vysl = [], noci = v.typ === "den" ? [0, 0] : [v.nociOd ?? 1, v.nociDo ?? 4];
    const okL = l => !v.aerolinie || v.aerolinie.includes(l.a);
    for (const l of lety) if (domov.has(l.k) && okL(l)) {
      const key = mesto(l.z) + "|" + l.o.slice(0, 10);
      spat.has(key) ? spat.get(key).push(l) : spat.set(key, [l]);
    }
    for (const t of lety) {
      if (!domov.has(t.z) || !okL(t) || (v.odkial && !v.odkial.includes(t.z))) continue;
      if (v.typ === "den" && t.o.slice(11) > "12:00") continue;
      const d = t.o.slice(0, 10), m = mesto(t.k);
      if (v.od && d < v.od) continue;
      if (v.dniOdletu && !v.dniOdletu.includes(dow(d))) continue;
      for (let n = noci[0]; n <= noci[1]; n++) {
        if (v.noci && !v.noci.includes(n)) continue;
        const dd = plus(d, n), ponuky = spat.get(m + "|" + dd);
        if (!ponuky || (v.typ !== "den" && !sediTyp(v.typ, d, dd))) continue;
        for (const s of ponuky) {
          const ine = s.k !== t.z, ineTam = s.z !== t.k;
          if (ine && !v.ineLetisko) continue;
          if (v.odkial && !v.odkial.includes(s.k)) continue;
          if (v.typ === "den" && s.o.slice(11) < "15:00") continue;
          const h = (Date.parse(s.o + "Z") - Date.parse(t.p + "Z")) / 36e5;
          if (h < (v.minHodin ?? (v.typ === "den" ? 6 : 24))) continue;
          vysl.push({ t, s, m, noci: n, hodin: h, ine, ineTam, volno: dniVolna(t.o, s.o),
            cena: Math.round((t.c + s.c + 2 * (v.batozina || 0)) * 100) / 100 });
        }
      }
    }
    return vysl.sort((x, y) => x.cena - y.cena || (x.t.o < y.t.o ? -1 : 1));
  }
  const kluc = x => [x.m, x.t.z, x.t.o.slice(0, 10), x.s.o.slice(0, 10)].join("|");
  /* Zoskupí kombinácie na rovnaké mesto a dátumy; prvá je najlacnejšia. */
  function zoskup(vysl) {
    const g = new Map();
    for (const x of vysl) { const k = kluc(x); g.has(k) ? g.get(k).push(x) : g.set(k, [x]); }
    return [...g.values()];
  }
  const slug = m => m.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, "-");
  /* Vzdušná vzdialenosť v km; body majú {lat, lon} alebo {y, x}. */
  const km = (a, b) => { const R = Math.PI / 180, y1 = (a.lat ?? a.y) * R, y2 = (b.lat ?? b.y) * R, dx = ((b.lon ?? b.x) - (a.lon ?? a.x)) * R;
    return 12742 * Math.asin(Math.sqrt(Math.sin((y2 - y1) / 2) ** 2 + Math.cos(y1) * Math.cos(y2) * Math.sin(dx / 2) ** 2)); };
  /* Odhad za celý pobyt: cena za noc bez daní × noci × izby × prirážka na dane. */
  const pobyt = (noc, noci, izby, dane) => Math.round(noc * noci * izby * dane);
  return { kombinuj, zoskup, kluc, sviatky, dniVolna, jeVikend, plus, dow, velkaNoc, slug, km, pobyt };
});
