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
  /* Jednodňový výlet má zmysel len s aspoň 7 hodinami medzi príletom a odletom. */
  const MIN_DEN = 7;
  /* Vzdialenejšie domáce letisko: cesta naň stojí peniaze aj čas, preto len výlety s noclehom a s letmi, ktoré sa dajú stihnúť. € na osobu a cestu je hrubý odhad (vlak alebo autobus z Bratislavy a letiskový autobus). */
  const DALEKO = { BUD: { cena: 22, od: "10:30", do: "21:00", n: "Budapešti" } };
  const stihne = (t, s) => (!DALEKO[t.z] || t.o.slice(11) >= DALEKO[t.z].od) && (!DALEKO[s.k] || (s.p.slice(11) <= DALEKO[s.k].do && s.p.slice(11) >= "05:00" && s.p.slice(0, 10) === s.o.slice(0, 10)));
  /* Odhad ceny batožiny za kus a let v €: [kufrík do kabíny, podaný kufor 20 kg]. Skutočná cena sa mení podľa trasy a dátumu. */
  const BATOZINA = { FR: [24, 35], W6: [33, 42], U2: [35, 35], EC: [35, 35], DS: [35, 35], EW: [25, 32], PC: [20, 22] };
  const batLet = (a, druh, vl) => (!druh ? 0 : vl?.[a + druh] ?? (BATOZINA[a] || [30, 38])[druh - 1]);
  /* b = {druh: 0|1|2, kusov, osob, vl}; výsledok je podiel na osobu za oba lety. */
  const batVylet = (t, s, b) => (b?.druh ? Math.round((batLet(t.a, b.druh, b.vl) + batLet(s.a, b.druh, b.vl)) * b.kusov / b.osob * 100) / 100 : 0);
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
      if (v.typ === "den" && (t.o.slice(11) > "12:00" || DALEKO[t.z])) continue;
      const d = t.o.slice(0, 10), m = mesto(t.k);
      if (v.od && d < v.od) continue;
      if (v.dniOdletu && !v.dniOdletu.includes(dow(d))) continue;
      for (let n = noci[0]; n <= noci[1]; n++) {
        if (v.noci && !v.noci.includes(n)) continue;
        const dd = plus(d, n), ponuky = spat.get(m + "|" + dd);
        if (!ponuky || (v.typ !== "den" && !sediTyp(v.typ, d, dd))) continue;
        for (const s of ponuky) {
          const ine = s.k !== t.z, ineTam = s.z !== t.k;
          if ((ine && (!v.ineLetisko || DALEKO[t.z] || DALEKO[s.k])) || !stihne(t, s)) continue;
          if (v.odkial && !v.odkial.includes(s.k)) continue;
          if (v.typ === "den" && s.o.slice(11) < "15:00") continue;
          const h = (Date.parse(s.o + "Z") - Date.parse(t.p + "Z")) / 36e5;
          if (h < (v.minHodin ?? (v.typ === "den" ? MIN_DEN : 24))) continue;
          vysl.push({ t, s, m, noci: n, hodin: h, ine, ineTam, volno: dniVolna(t.o, s.o),
            cena: Math.round((t.c + s.c) * 100) / 100, bat: batVylet(t, s, v.bat) });
        }
      }
    }
    return vysl.sort(podlaCeny);
  }
  const podlaCeny = (x, y) => x.cena + x.bat - y.cena - y.bat || (x.t.o < y.t.o ? -1 : 1);
  /* Dvojice miest, medzi ktorými sa dá prejsť po zemi: [mesto, mesto, € na osobu, minúty, čím]. Hrubé odhady. */
  const SPOJE = [["Rím", "Neapol", 20, 75, "vlakom"], ["Rím", "Bologna", 35, 140, "vlakom"], ["Miláno", "Benátky", 25, 150, "vlakom"], ["Miláno", "Bologna", 25, 70, "vlakom"], ["Miláno", "Turín", 15, 60, "vlakom"], ["Benátky", "Bologna", 15, 95, "vlakom"], ["Turín", "Bologna", 30, 140, "vlakom"],
    ["Bari", "Neapol", 18, 240, "autobusom"], ["Neapol", "Lamezia Terme", 30, 190, "vlakom"], ["Katánia", "Palermo", 15, 165, "autobusom"], ["Palermo", "Trapani", 10, 120, "autobusom"],
    ["Barcelona", "Valencia", 25, 180, "vlakom"], ["Madrid", "Valencia", 30, 115, "vlakom"], ["Madrid", "Barcelona", 45, 165, "vlakom"], ["Madrid", "Malaga", 45, 170, "vlakom"], ["Valencia", "Alicante", 15, 120, "vlakom"], ["Madrid", "Alicante", 30, 155, "vlakom"], ["Lisabon", "Porto", 25, 190, "vlakom"], ["Lisabon", "Faro", 20, 190, "vlakom"],
    ["Londýn", "Manchester", 40, 135, "vlakom"], ["Londýn", "Edinburgh", 60, 270, "vlakom"], ["Manchester", "Edinburgh", 35, 200, "vlakom"], ["Paríž", "Brusel", 45, 90, "vlakom"], ["Brusel", "Eindhoven", 25, 160, "vlakom"], ["Kolín nad Rýnom", "Brusel", 35, 120, "vlakom"], ["Kolín nad Rýnom", "Düsseldorf", 15, 30, "vlakom"], ["Kolín nad Rýnom", "Stuttgart", 35, 145, "vlakom"], ["Hamburg", "Berlín", 30, 125, "vlakom"], ["Hamburg", "Düsseldorf", 35, 230, "vlakom"], ["Stuttgart", "Bazilej", 40, 180, "vlakom"], ["Eindhoven", "Düsseldorf", 25, 140, "vlakom"],
    ["Varšava", "Krakov", 25, 155, "vlakom"], ["Vilnius", "Riga", 20, 250, "autobusom"], ["Riga", "Tallinn", 20, 270, "autobusom"], ["Helsinki", "Tallinn", 25, 130, "trajektom"], ["Priština", "Skopje", 8, 120, "autobusom"], ["Sofia", "Solún", 25, 270, "autobusom"], ["Tirana", "Priština", 15, 270, "autobusom"], ["Pafos", "Larnaka", 10, 130, "autobusom"], ["Sarajevo", "Tuzla", 12, 170, "autobusom"]];
  const spoj = (a, b) => { const s = SPOJE.find(y => (y[0] === a && y[1] === b) || (y[0] === b && y[1] === a)); return s ? { cena: s[2], min: s[3], cim: s[4] } : null; };
  /* Deň presunu: v prvom meste sa spí polovicu nocí (nepárna noc navyše tiež tam). */
  const stred = x => plus(prichod(x), Math.ceil(hotelNoci(x) / 2));
  /* Prílet do jedného mesta, odlet z druhého. Z každej dvojice miest, dní a letiska ostane najlacnejšia. */
  function dveMesta(data, v = {}) {
    const domov = new Set(data.domov), mesto = k => (data.letiska[k] || {}).m || k, okL = l => !v.aerolinie || v.aerolinie.includes(l.a), spat = new Map(), sus = new Map(), naj = new Map();
    for (const [a, b] of SPOJE) for (const [p, q] of [[a, b], [b, a]]) sus.has(p) ? sus.get(p).push(q) : sus.set(p, [q]);
    for (const l of data.lety) if (domov.has(l.k) && okL(l) && sus.has(mesto(l.z))) { const k = mesto(l.z) + "|" + l.o.slice(0, 10); spat.has(k) ? spat.get(k).push(l) : spat.set(k, [l]); }
    for (const t of data.lety) {
      const m = mesto(t.k), d = t.o.slice(0, 10); if (!domov.has(t.z) || !sus.has(m) || !okL(t) || (v.odkial && !v.odkial.includes(t.z)) || (v.od && d < v.od)) continue;
      for (const m2 of sus.get(m)) for (let n = 2; n <= 6; n++) for (const s of spat.get(m2 + "|" + plus(d, n)) || []) {
        const ine = s.k !== t.z; if ((ine && (!v.ineLetisko || DALEKO[t.z] || DALEKO[s.k])) || (v.odkial && !v.odkial.includes(s.k)) || !stihne(t, s)) continue;
        const h = (Date.parse(s.o + "Z") - Date.parse(t.p + "Z")) / 36e5; if (h < 40) continue;
        const x = { t, s, m, m2, noci: n, hodin: h, ine, ineTam: true, volno: 0, cena: Math.round((t.c + s.c) * 100) / 100, bat: batVylet(t, s, v.bat) }, k = kluc(x), y = naj.get(k); if (!y || podlaCeny(x, y) < 0) naj.set(k, x);
      }
    }
    const vysl = [...naj.values()].sort(podlaCeny); for (const x of vysl) x.volno = dniVolna(x.t.o, x.s.o); return vysl;
  }
  /* Zmena kúpeného letu: porovná ho s letmi toho dňa v letovom poriadku. lety = [{o, p}] */
  function zmenaLetu(l, lety) {
    if (!lety.length) return { typ: "chyba" }; if (lety.some(y => y.o === l.o)) return null;
    const y = [...lety].sort((a, b) => Math.abs(Date.parse(a.o) - Date.parse(l.o)) - Math.abs(Date.parse(b.o) - Date.parse(l.o)))[0]; return { typ: "posun", o: y.o, p: y.p };
  }
  const poriadok = (r, d) => (r?.days?.find(y => y.day === +d.slice(8, 10))?.flights || []).filter(f => /^\d\d:\d\d$/.test(f.departureTime)).map(f => ({ o: `${d}T${f.departureTime}`, p: `${f.arrivalTime < f.departureTime ? plus(d, 1) : d}T${f.arrivalTime}` }));
  const poriadokUrl = l => `https://services-api.ryanair.com/timtbl/3/schedules/${l.z}/${l.k}/years/${+l.o.slice(0, 4)}/months/${+l.o.slice(5, 7)}`;
  const kluc = x => [x.m + (x.m2 ? ">" + x.m2 : ""), x.t.z, x.t.o.slice(0, 10), x.s.o.slice(0, 10)].join("|");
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
  /* Doprava z letiska do centra, € na osobu a jednu cestu. o = nájdené na webe 12/2026, ostatné sú hrubý odhad. */
  const DOCENTRA = { BCN: 7.45, FCO: 14, BGY: 8, MXP: 13, DUB: 9, NAP: 5, ATH: 9, WMI: 8, STN: 16, KSC: 1, CIA: 6, AGP: 2, LTN: 14, LIS: 2, CGN: 4, MAN: 6, TSF: 12, ALC: 4, TFS: 4, MLA: 3, CTA: 4, AGA: 10, BVA: 18, MAD: 5, VLC: 5, BRI: 6, OPO: 3, PMO: 7, SOF: 1, SKP: 4, PMI: 5, BLQ: 13, TIA: 4, EDI: 7, CRL: 18, SKG: 2, LPA: 3, HEL: 5, KRK: 5, PFO: 2, BNX: 10, ARN: 15, EVN: 2, PRN: 3, KUT: 2, OTP: 2, HRG: 8, LCA: 2, FAO: 3, SUF: 5, OSL: 12, FUE: 2, BER: 5, VNO: 1, BSL: 5, RMO: 1, ACE: 2, TPS: 5, SJJ: 3, GYD: 1, EIN: 4, TRN: 8, TZL: 10 };
  const OVERENE = ["BCN", "FCO", "BGY", "MXP", "DUB", "NAP", "ATH", "WMI", "STN"];
  /* n = { auto, bus: {BTS, VIE} €/osoba/cesta, park: {..} €/deň, palivo: {..} €/tam aj späť, vlastne: {letisko: €} } */
  function doprava(x, osob, n) {
    const cislo = v => Math.max(0, +v || 0), c = k => (n.vlastne?.[k] != null ? cislo(n.vlastne[k]) : DOCENTRA[k] ?? 8);
    const z = k => (DALEKO[k] ? (n.vlastne?.[k] != null ? cislo(n.vlastne[k]) : DALEKO[k].cena) : 0), medzi = x.m2 ? (spoj(x.m, x.m2)?.cena || 0) * osob : 0;
    return { ciel: (c(x.t.k) + c(x.s.z)) * osob, domov: (z(x.t.z) + z(x.s.k)) * osob, medzi };
  }
  /* Uložený výlet v dnešnej ponuke: rovnaká aerolínia, trasa a deň; čas sa mohol posunúť. */
  function najdi(D, u) {
    const f = l => { const m = D.lety.filter(y => y.a === l.a && y.z === l.z && y.k === l.k && y.o.slice(0, 10) === l.o.slice(0, 10)); return m.find(y => y.o === l.o) || (m.length === 1 ? m[0] : null); };
    const t = f(u.t), s = f(u.s); return t && s ? { t, s, cena: Math.round((t.c + s.c) * 100) / 100, posun: t.o !== u.t.o || s.o !== u.s.o } : null;
  }
  /* Prvá hotelová noc: pri prílete po polnoci treba izbu už od predošlého dňa. */
  const prichod = x => { const d = x.t.p.slice(0, 10); return x.t.p.slice(11) < "05:00" ? plus(d, -1) : d; };
  const hotelNoci = x => Math.round((Date.parse(x.s.o.slice(0, 10)) - Date.parse(prichod(x))) / 864e5);
  const minuty = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), cas = m => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
  /* Otváracie hodiny z OpenStreetMap pre daný deň: [[od, do]] v minútach, [] = zatvorené, null = nevieme prečítať. */
  function otvorene(h, d) {
    if (!h) return null; if (h.trim() === "24/7") return [[0, 1440]];
    const T = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"], dnes = dow(d); let von = null;
    for (const c of h.split(";").map(x => x.trim()).filter(Boolean)) {
      const m = c.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)*)(off|closed|\d{1,2}:\d\d-\d{1,2}:\d\d(?:\s*,\s*\d{1,2}:\d\d-\d{1,2}:\d\d)*)$/); if (!m) continue;
      const dni = m[1].match(/(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?/g);
      if (dni && !dni.some(x => { const [a, b] = x.split("-").map(y => T.indexOf(y)); return a >= 0 && (b == null ? a === dnes : a <= b ? dnes >= a && dnes <= b : dnes >= a || dnes <= b); })) { von ??= []; continue; }
      von = /off|closed/.test(m[2]) ? [] : m[2].split(",").map(x => { const [a, b] = x.trim().split("-").map(y => minuty(y.padStart(5, "0"))); return [a, b <= a ? b + 1440 : b]; });
    }
    return von;
  }
  const trvanie = p => { const t = `${p.n} ${p.o || ""}`.toLowerCase();
    return /múze|muze|musée|muse[ouu]|galér|galler|palác|palace|palazzo|hrad(?![a-zá-ž])|zámok|zámek|castle|castel|tower of|zoo|akvár|aquar/.test(t) ? 90 : /kostol|kostel|katedr|cathedral|bazil|basilic|chrám|church|dóm|kapln|synag|mešit|mosque|kláštor/.test(t) ? 40 : /námest|náměst|square|most\b|bridge|oblúk|arch\b|fontán|fountain|schod|steps|ulica|street|piazza|plaza|socha|statue|brán|gate|pamätník|monument/.test(t) ? 20 : 45; };
  /* Denný plán: známe miesta majú prednosť, ďalej rozhoduje blízkosť a otváracie hodiny. */
  function plan(x, zaciatok, pamiatky, vynechat = []) {
    const zostava = pamiatky.map((p, i) => ({ p, vaha: 1 / (1 + i / 8) })).filter(y => !vynechat.includes(y.p.q || y.p.n)), prvy = x.t.p.slice(0, 10), posledny = x.s.o.slice(0, 10), dni = [];
    for (let d = prvy; d <= posledny; d = plus(d, 1)) {
      const pr = minuty(x.t.p.slice(11)); let t = d === prvy ? (pr < 300 ? 600 : Math.max(540, pr + 90)) : 540; const koniec = d === posledny ? Math.min(1140, minuty(x.s.o.slice(11)) - 180) : 1140;
      const den = { d, od: t, do: koniec, body: [] }; let tu = zaciatok, obed = t > 810;
      while (den.body.filter(b => b.p).length < 7) {
        if (!obed && t >= 720) { if (t + 45 > koniec) break; den.body.push({ obed: true, od: t, do: t + 45 }); t += 45; obed = true; }
        let naj = null;
        for (const y of zostava) {
          const k = km(tu, y.p), pesi = k * 1.3 <= 3, cesta = Math.max(3, Math.round(pesi ? k * 1.3 / 0.08 : 15 + k * 3)), tr = trvanie(y.p), o = otvorene(y.p.h, d); let od = t + cesta;
          if (k > 15) continue;
          if (o) { const okno = o.find(([a, b]) => Math.max(od, a) + tr <= b); if (!okno) continue; od = Math.max(od, okno[0]); }
          if (od + tr > koniec || od - t - cesta > 45) continue;
          const sk = y.vaha / (od - t + 15); if (!naj || sk > naj.sk) naj = { sk, y, od, do: od + tr, cesta, pesi, k, hodiny: !!o };
        }
        if (!naj) { if (!obed && t < 720 && zostava.length) { t = 720; continue; } break; }
        den.body.push({ p: naj.y.p, od: naj.od, do: naj.do, cesta: naj.cesta, pesi: naj.pesi, k: naj.k, hodiny: naj.hodiny }); t = naj.do; tu = naj.y.p; zostava.splice(zostava.indexOf(naj.y), 1);
      }
      if (den.body.length && !den.body.some(b => b.p)) den.body = [];
      dni.push(den);
    }
    return dni;
  }
  /* Odkaz na výlet. Prijatý odkaz je cudzí vstup, preto sa kontroluje každé pole. */
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const zabal = (x, osob, hotel, vyn = []) => b64(JSON.stringify([1, x.m, [x.t, x.s].map(l => [l.a, l.z, l.k, l.o, l.p, l.c, l.e ? 1 : 0]), osob, hotel || "", vyn]));
  function rozbal(t) {
    try {
      if (t.length > 4000) return null;
      const [v, m, L, osob, hotel, vyn] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
      const let_ = l => { const [a, z, k, o, p, c, e] = l; if (!/^[A-Z0-9]{2}$/.test(a) || ![z, k].every(y => /^[A-Z]{3}$/.test(y)) || ![o, p].every(y => /^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(y) && !isNaN(Date.parse(y))) || !(c >= 0 && c < 5000)) throw 0; return { a, z, k, o, p, c: +c, e: e ? 1 : 0 }; };
      if (v !== 1 || typeof m !== "string" || m.length > 40 || L.length !== 2) return null;
      const [t1, s1] = L.map(let_), noci = Math.round((Date.parse(s1.o.slice(0, 10)) - Date.parse(t1.o.slice(0, 10))) / 864e5), hodin = (Date.parse(s1.o + "Z") - Date.parse(t1.p + "Z")) / 36e5; if (noci < 0 || noci > 30 || hodin <= 0) return null;
      return { x: { m, t: t1, s: s1, noci, hodin, volno: dniVolna(t1.o.slice(0, 10), s1.o.slice(0, 10)), cena: Math.round((t1.c + s1.c) * 100) / 100, ine: t1.z !== s1.k, ineTam: t1.k !== s1.z }, osob: Math.min(9, Math.max(1, Math.floor(osob) || 1)), hotel: /^g\d+-d\d+$/.test(hotel) ? hotel : null, vyn: Array.isArray(vyn) ? vyn.filter(q => typeof q === "string" && q.length < 80).slice(0, 40) : [] };
    } catch { return null; }
  }
  /* Bežná cena trasy = medián cien všetkých jej letov v ponuke. */
  function bezne(D) {
    const m = new Map(); for (const l of D.lety) { const k = l.z + l.k; m.has(k) ? m.get(k).push(l.c) : m.set(k, [l.c]); }
    for (const [k, v] of m) { v.sort((a, b) => a - b); m.set(k, v.length >= 8 ? v[Math.floor(v.length / 2)] : null); } return m;
  }
  function hodnot(x, B) { const a = B.get(x.t.z + x.t.k), b = B.get(x.s.z + x.s.k); return a && b ? { bezna: Math.round(a + b), pct: Math.round((1 - (x.t.c + x.s.c) / (a + b)) * 100) } : null; }
  const zoznamDoOdkazu = v => v.slice(0, 15).map(x => zabal(x, 2)).join(".");
  const zoznamZOdkazu = t => t.split(".").slice(0, 15).map(rozbal).filter(Boolean).map(o => o.x);
  /* Vstupné dospelého v € z voľného textu: prvá suma s menou. 0 = zdarma, null = neznáme. Iné meny približným kurzom. */
  const KURZ = [[/^(€|eur)/i, 1], [/^(£|gbp)/i, 1.15], [/^(lei|ron)/i, 0.2], [/^(pln|z[łl])/i, 0.23], [/^sek/i, 0.09], [/^leke?/i, 0.01], [/^лв/i, 0.51]];
  function cenaVstupu(v) {
    if (!v || v === "platené") return null; if (/^(zdarma|free)\b/i.test(v)) return 0;
    const M = "€|eur|£|gbp|lei|ron|pln|z[łl]|sek|leke?|лв", C = "\\d+(?:[.,]\\d{1,2})?", m = v.match(new RegExp(`(${M})\\s?(${C})|(${C})\\s?(${M})`, "i")); if (!m) return null;
    return Math.round(parseFloat((m[2] || m[3]).replace(",", ".")) * KURZ.find(([q]) => q.test(m[1] || m[4]))[1] * 100) / 100;
  }
  const suma = t => { const c = /^\s*\d+([.,]\d{1,2})?\s*€?\s*$/.test(t || "") ? parseFloat(t.replace(",", ".")) : 0; return c > 0 && c < 1e5 ? c : 0; };
  /* Vyúčtovanie dvoch ľudí. v = [{c, kto: "ja"|"druha", len}] (len = výdavok len pre platiaceho); dlh > 0: druhá osoba dá mne. */
  function vyrovnaj(v) { const c = f => v.filter(f).reduce((a, y) => a + Math.round(y.c * 100), 0), ja = c(y => y.kto === "ja" && !y.len), dr = c(y => y.kto !== "ja" && !y.len); return { spolu: c(() => true) / 100, dlh: Math.round((ja - dr) / 2) / 100 }; }
  /* Predĺžené víkendy: súvislé voľno s najviac `dov` dňami dovolenky, od najdlhšieho, bez prekrývania. */
  function okna(od, dni, dov, max = 6) {
    const L = [], koniec = plus(od, dni);
    for (let z = od; z <= koniec; z = plus(z, 1)) { if (z !== od && jeVolny(plus(z, -1))) continue; let w = 0; for (let e = z, n = 1; n <= 12 && e <= koniec; e = plus(e, 1), n++) { if (!jeVolny(e)) w++; if (w > dov) break; if (n >= 2 && !jeVolny(plus(e, 1))) L.push({ od: z, do: e, dni: n, dov: w }); } }
    const v = []; for (const o of L.sort((a, b) => b.dni - a.dni || a.dov - b.dov || (a.od < b.od ? -1 : 1))) if (!v.some(q => o.od <= q.do && o.do >= q.od)) v.push({ ...o, sviatky: [...Array(o.dni).keys()].map(i => plus(o.od, i)).filter(jeSviatok) });
    return v.slice(0, max).sort((a, b) => (a.od < b.od ? -1 : 1));
  }
  /* Priemerná najvyššia teplota a šanca dažďa počas pobytu; null, ak predpoveď nesiaha na všetky dni. p = {deň: [max °C, dážď %]} */
  function predpoved(x, p) { let t = 0, r = 0, n = 0; for (let d = x.t.p.slice(0, 10); d <= x.s.o.slice(0, 10); d = plus(d, 1)) { const q = p?.[d]; if (!q || q[0] == null || q[1] == null) return null; t += q[0]; r += q[1]; n++; } return { t: Math.round(t / n), r: Math.round(r / n) }; }
  /* Kroky výletu v čase. o = miestny čas, u = ms UTC, od/kam slúžia na odkaz do mapy. */
  const ms = (o, tz) => { const u = doUTC(o, tz); return Date.parse(u.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z?$/, "$1-$2-$3T$4:$5:$6Z")); };
  function kroky(x, PL, tz) {
    const min = (o, m) => new Date(Date.parse(o + "Z") + m * 6e4).toISOString().slice(0, 16), K = [], pr = (k, o, z, ...r) => K.push({ k, o, u: ms(o, tz[z]), ...r[0] });
    pr("letisko", min(x.t.o, -120), x.t.z, { z: x.t.z }); pr("let", x.t.o, x.t.z, { l: x.t }); pr("centrum", x.t.p, x.t.k, { z: x.t.k });
    for (const d of PL || []) for (const b of d.body) pr(b.obed ? "obed" : "miesto", `${d.d}T${cas(b.od)}`, x.t.k, { b });
    if (x.m2) pr("presun", stred(x) + "T12:30", x.s.z, {});
    pr("odchod", min(x.s.o, -180), x.s.z, { z: x.s.z }); pr("let", x.s.o, x.s.z, { l: x.s }); pr("doma", x.s.p, x.s.k, {}); return K.sort((a, b) => a.u - b.u);
  }
  /* Denník: uskutočnené výlety po rokoch. ulo = uložené výlety, roz = výdavky, mesta = ručne pridané navštívené mestá. */
  function dennik(ulo, roz, mesta, kraj, dnes) {
    const v = ulo.filter(u => u.kup && u.s.o.slice(0, 10) < dnes).map(u => ({ u, m: u.m, rok: u.t.o.slice(0, 4), dni: u.noci + 1, stal: Math.max((roz[u.id]?.v || []).reduce((a, y) => a + y.c, 0), u.kup.c) })).sort((a, b) => (a.u.t.o < b.u.t.o ? 1 : -1));
    const vsetky = [...new Set([...v.map(y => y.m), ...mesta])], sum = l => ({ vyletov: l.length, dni: l.reduce((a, y) => a + y.dni, 0), stalo: Math.round(l.reduce((a, y) => a + y.stal, 0)) });
    return { vylety: v, mesta: vsetky, krajiny: [...new Set(vsetky.map(kraj).filter(Boolean))], spolu: sum(v), roky: [...new Set(v.map(y => y.rok))].map(r => ({ rok: r, ...sum(v.filter(y => y.rok === r)) })) };
  }
  const kupene = k => (Array.isArray(k) && k[0] >= 0 && k[0] < 1e5 && /^20\d\d-\d\d-\d\d$/.test(k[1]) ? { c: +k[0], d: k[1], i: /^[0-9a-f]{12}$/.test(k[2]) ? k[2] : "" } : null);
  /* Spoločný účet: m = {kľúč: [čas, hodnota alebo null (zmazané)]}. Novšia zmena vyhráva. */
  function zmeny(m, lok, teraz) { let z = false; for (const [k, v] of Object.entries(lok)) { const s = JSON.stringify(v); if (!m[k] || JSON.stringify(m[k][1]) !== s) { m[k] = [Math.max(teraz, (m[k]?.[0] || 0) + 1), v]; z = true; } } for (const k of Object.keys(m)) if (m[k][1] !== null && !(k in lok)) { m[k] = [Math.max(teraz, m[k][0] + 1), null]; z = true; } return z; }
  function zluc(m, r, teraz) { const z = []; for (const [k, v] of Object.entries(r || {})) { if (typeof k !== "string" || k.length > 200 || !/^[univ]\|/.test(k) || !Array.isArray(v) || !Number.isFinite(v[0]) || v[0] > teraz + 864e5) continue; const a = m[k]; if (!a || v[0] > a[0] || (v[0] === a[0] && JSON.stringify(v[1] ?? null) > JSON.stringify(a[1]))) { if (JSON.stringify(a?.[1]) !== JSON.stringify(v[1] ?? null)) z.push(k); m[k] = [v[0], v[1] ?? null]; } } return z; }
  /* Nastavenie upozornení (súbor alebo odkaz). Cudzí vstup, preto sa kontroluje každé pole. */
  function nastUpoz(o) {
    if (!o || o.typ !== "letenky-upozornenia" || !/^20\d\d-\d\d-\d\dT[\d:.]+Z$/.test(o.kedy) || isNaN(Date.parse(o.kedy))) return null;
    const c = (v, a, b, z) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : z), t = (v, max, n) => (Array.isArray(v) ? v.filter(q => typeof q === "string" && q && q.length <= max).slice(0, n) : []);
    return { typ: o.typ, kedy: o.kedy, osob: Math.floor(c(o.osob, 1, 9, 2)), den: c(o.den, 0, 5000, 150), viac: c(o.viac, 0, 9000, 180), hod: c(o.hod, 1, 5, 4), pokles: c(o.pokles, 1, 90, 10), suhrn: o.suhrn !== false, pripom: o.pripom !== false, navstivene: t(o.navstivene, 40, 200), ulozene: t(o.ulozene, 4000, 20).filter(rozbal), kupene: t(o.kupene, 4000, 20).filter(rozbal), bat: [1, 2].includes(o.bat) ? o.bat : 0, batks: Math.floor(c(o.batks, 1, 9, 1)) };
  }
  const nastDoOdkazu = n => b64(JSON.stringify(n));
  const nastZOdkazu = t => { try { return t.length > 60000 ? null : nastUpoz(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))))); } catch { return null; } };
  /* Miestny čas letiska -> UTC; bez známeho pásma ostane miestny čas bez zóny. */
  function doUTC(s, tz) {
    const lok = Date.parse(s + "Z"); if (!tz) return new Date(lok).toISOString().replace(/[-:]|\.\d+Z$/g, "");
    const posun = u => { const p = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(u).map(y => [y.type, +y.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(u / 6e4) * 6e4; };
    return new Date(lok - posun(lok - posun(lok))).toISOString().replace(/[-:]|\.\d+/g, "");
  }
  /* Kalendár (.ics): lety, príchod na letisko a ubytovanie. tz = {letisko: pásmo} */
  function ics(x, { tz = {}, hotel = "", aero = {}, teraz = new Date() } = {}) {
    const esc = s => String(s).replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"), min = (s, m) => new Date(Date.parse(s + "Z") + m * 6e4).toISOString().slice(0, 16), t0 = teraz.toISOString().replace(/[-:]|\.\d+/g, "");
    const lom = r => { const o = []; let a = "", n = 0; for (const c of r) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { o.push(a); a = " "; n = 1; } a += c; n += b; } o.push(a); return o.join("\r\n"); };
    const R = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lacne letenky//SK", "CALSCALE:GREGORIAN"], id = [x.t.a, x.t.z, x.t.k, x.t.o, x.s.o].join("").replace(/[^A-Z0-9]/g, "");
    const udalost = (n, a, b, nazov, popis, miesto, alarm) => { R.push("BEGIN:VEVENT", `UID:${id}-${n}@letenky`, `DTSTAMP:${t0}`, a, b, `SUMMARY:${esc(nazov)}`); if (popis) R.push(`DESCRIPTION:${esc(popis)}`); if (miesto) R.push(`LOCATION:${esc(miesto)}`); if (alarm) R.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(nazov)}`, `TRIGGER:${alarm}`, "END:VALARM"); R.push("END:VEVENT"); };
    const cas_ = (n, a, za, b, zb, ...z) => udalost(n, "DTSTART:" + doUTC(a, tz[za]), "DTEND:" + doUTC(b, tz[zb]), ...z);
    for (const [n, l] of [["tam", x.t], ["spat", x.s]]) {
      cas_(n + "-letisko", min(l.o, -120), l.z, l.o, l.z, `Byť na letisku ${l.z}`, "Check-in a palubný lístok majte pripravený vopred.", "Letisko " + l.z, "-PT1H");
      cas_(n, l.o, l.z, l.p, l.k, `Let ${l.z} → ${l.k} (${aero[l.a] || l.a})`, l.e ? "Čas príletu je odhad. Časy overte v rezervácii." : "Časy overte v rezervácii.", "Letisko " + l.z, "-P1D");
    }
    if (x.m2) for (const [n, m, a, b] of [["hotel1", x.m, prichod(x), stred(x)], ["hotel2", x.m2, stred(x), x.s.o.slice(0, 10)]]) udalost(n, "DTSTART;VALUE=DATE:" + a.replace(/-/g, ""), "DTEND;VALUE=DATE:" + b.replace(/-/g, ""), `Ubytovanie: ${m}`, "Rezerváciu overte v potvrdení.", m);
    else if (x.noci) udalost("hotel", "DTSTART;VALUE=DATE:" + prichod(x).replace(/-/g, ""), "DTEND;VALUE=DATE:" + x.s.o.slice(0, 10).replace(/-/g, ""), hotel ? `Ubytovanie: ${hotel}` : `Ubytovanie: ${x.m}`, "Rezerváciu overte v potvrdení.", hotel ? `${hotel}, ${x.m}` : x.m);
    R.push("END:VCALENDAR"); return R.map(lom).join("\r\n") + "\r\n";
  }
  /* Najlacnejší výlet pre každý deň odletu. */
  function poDnoch(g, cenaF) { const m = new Map(); for (const y of g) { const d = y[0].t.o.slice(0, 10), c = cenaF(y[0]); if (c != null && (!m.has(d) || m.get(d).c > c)) m.set(d, { c, n: 0 }); } for (const y of g) { const z = m.get(y[0].t.o.slice(0, 10)); if (z) z.n++; } return m; }
  /* Hodnotenie z Tripadvisoru (do 5) oproti stupnici Bookingu vo filtri. */
  const vyhovuje = (r, od) => r >= ({ 70: 3.7, 80: 4, 90: 4.5 }[od] || 4);
  const kvalita = (r, c) => (r * c + 160) / (c + 40);
  /* Prekvap nás: z výletov v rozpočte vyberie náhodné mesto; výhodnejšie a dlhšie pobyty majú väčšiu šancu.
     kand = [{x, suma, pct}], nahoda = 0..1, vynechat = mestá, ktoré neponúkať */
  function prekvap(kand, rozpocet, nahoda, vynechat = []) {
    const m = new Map(), v = k => (1 + Math.max(0, k.pct || 0) / 50) * Math.sqrt(k.x.hodin);
    for (const k of kand) if (k.suma != null && k.suma <= rozpocet && !vynechat.includes(k.x.m)) { const y = m.get(k.x.m), s = v(k) / Math.sqrt(k.suma); if (!y || y.s < s) m.set(k.x.m, { k, s }); }
    const l = [...m.values()]; if (!l.length) return null; let t = nahoda * l.reduce((a, y) => a + y.s, 0);
    for (const y of l) if ((t -= y.s) < 0) return { ...y.k, moznosti: l.length }; return { ...l[l.length - 1].k, moznosti: l.length };
  }
  const navstivene = (g, mesta, rezim) => { const je = y => mesta.includes(y[0].m); return rezim === "skry" ? g.filter(y => !je(y)) : [...g.filter(y => !je(y)), ...g.filter(je)]; };
  /* Krajiny, kde sú obchody v nedeľu väčšinou zatvorené. */
  const NEDELA = ["AT", "CH", "DE", "NO", "PL"];
  /* Čo bude počas pobytu zatvorené. SV = sviatky.js, pam = pamiatky mesta podľa významu. nikdy = zatvorené po celý čas, inokedy = [názov, dni]. */
  function zatvorene(x, kraj, SV, pam = []) {
    let dni = []; for (let d = x.t.p.slice(0, 10); d <= x.s.o.slice(0, 10); d = plus(d, 1)) dni.push(d);
    // Deň s príletom po 15:00 a s odletom pred poludním na pamiatky nestačí.
    { const q = dni.filter((d, i) => !(i === 0 && x.t.p.slice(11) > "15:00") && !(i === dni.length - 1 && x.s.o.slice(11) < "12:00")); if (q.length) dni = q; }
    const l = SV?.k?.[kraj], znama = !!l && dni.every(d => SV.roky.includes(+d.slice(0, 4))), sviatky = (l || []).filter(s => dni.includes(s[0])).map(([d, n, c]) => ({ d, n, cast: !!c }));
    const v = pam.slice(0, 10).map(p => ({ n: p.n, z: dni.filter(d => otvorene(p.h, d)?.length === 0) })).filter(p => p.z.length);
    return { znama, sviatky, nedele: NEDELA.includes(kraj) ? dni.filter(d => dow(d) === 0) : [], nikdy: v.filter(p => p.z.length === dni.length).map(p => p.n), inokedy: v.filter(p => p.z.length < dni.length) };
  }
  /* Vývoj cien podobných letov: T[skupina][vedro] = [[deň, počet letov, zdraželo, zlacnelo]]. Vedro = koľko týždňov ostáva do odletu. */
  const skupina = a => (a === "FR" || a === "W6" ? a : "TP"), vedro = n => (n < 7 ? "0" : n < 14 ? "1" : n < 28 ? "2" : n < 56 ? "4" : "8"), doOdletu = (l, dnes) => Math.round((ts(l.o) - ts(dnes)) / DEN);
  function trend(T, stare, lety, dnes, zdroje) {
    const p = new Map(stare.map(l => [[l.a, l.z, l.k, l.o].join(), l.c])), N = {};
    for (const l of lety) { const g = skupina(l.a), c = p.get([l.a, l.z, l.k, l.o].join()), n = doOdletu(l, dnes); if (c == null || n < 0 || !zdroje.includes(g)) continue; const r = ((N[g] ??= {})[vedro(n)] ??= [dnes, 0, 0, 0]); r[1]++; if (l.c >= c + 1) r[2]++; else if (l.c <= c - 1) r[3]++; }
    for (const [g, V] of Object.entries(N)) for (const [v, r] of Object.entries(V)) { T[g] ??= {}; T[g][v] = [...(T[g][v] || []).filter(y => y[0] !== dnes), r].slice(-60); } return T;
  }
  /* Kúpiť teraz alebo počkať. Vývoj cien použijeme až po 7 dňoch merania, dovtedy rozhoduje len bežná cena trasy. */
  function porad(x, B, T, dnes) {
    const n = doOdletu(x.t, dnes); if (n < 0) return null; const pct = hodnot(x, B)?.pct ?? null;
    const R = [x.t, x.s].map(l => (T?.[skupina(l.a)]?.[vedro(doOdletu(l, dnes))] || []).filter(r => r[0] >= plus(dnes, -30) && r[1]).slice(-21)), dni = Math.min(...R.map(r => r.length)), sum = i => R.flat().reduce((a, r) => a + r[i], 0), N = sum(1);
    const dost = dni >= 7 && N >= 200, hore = N ? sum(2) / N : 0, dole = N ? sum(3) / N : 0, v = (co, preco) => ({ co, preco, dost, dni, hore: Math.round(hore * 100), dole: Math.round(dole * 100) });
    if (pct >= 40) return v("kup", "Cena je výrazne pod bežnou cenou trasy.");
    if (dost && hore >= 0.02 && hore >= 1.5 * dole && (pct ?? 0) > -15) return v("kup", "Podobné lety teraz častejšie dražejú.");
    if (dost && n > 21 && dole >= 0.02 && dole >= 1.5 * hore && (pct ?? 0) < 10) return v("cakaj", "Podobné lety teraz častejšie lacnejú a do odletu je čas.");
    if (pct != null && pct <= -15 && n > 21 && !(dost && hore >= 1.5 * dole)) return v("cakaj", "Cena je nad bežnou cenou trasy a do odletu je čas.");
    return pct == null && !dost ? null : v("jedno", pct >= 15 ? "Lepšia ako bežná cena trasy, ale nič výnimočné." : "Blízko bežnej ceny trasy, čakanie zrejme nepomôže.");
  }
  /* Pripomienky kúpeného výletu. od/do = okno v ms, kedy má správa zmysel; server chodí v nepresných intervaloch, preto je v texte vždy presný čas. */
  const NALETISKO = { BTS: 30, VIE: 75, BUD: 180 };
  function pripomienky(x, tz) {
    const min = (o, m) => new Date(Date.parse(o + "Z") + m * 6e4).toISOString().slice(0, 16), V = [], H = 36e5;
    [x.t, x.s].forEach((l, i) => {
      const o = ms(l.o, tz[l.z]), od = min(l.o, -(120 + (i ? 60 : NALETISKO[l.z] ?? 75))), v = ms(od, tz[l.z]), kam = i ? " domov" : `: ${x.m}`, id = [l.a, l.z, l.k, l.o].join(), p = (typ, a, b, n, t) => V.push({ id: typ + "," + id, typ, od: a, do: b, n, t });
      const let_ = `${l.z} → ${l.k}, odlet ${l.o.slice(11)}`;
      p("checkin", o - 24 * H, o - 5 * H, i ? "Check-in na let domov" : `Check-in: ${x.m}`, `${let_}. Ak ho ešte nemáte, spravte ho teraz a palubný lístok si uložte do mobilu.`);
      if (!i || x.t.o.slice(0, 10) !== l.o.slice(0, 10)) { const e = ms(plus(od, -1) + "T18:00", tz[l.z]); p("vecer", e, e + 5 * H, `Zajtra letíte${kam}`, `${let_}. Vyrazte asi o ${od.slice(11)}. Zbaľte doklady, nabíjačku a palubný lístok.`); }
      p("odchod", v - 1.5 * H, v + 0.25 * H, `Na letisko vyrazte o ${od.slice(11)}`, `${let_}. Rátame ${i ? "hodinu" : NALETISKO[l.z] === 30 ? "pol hodiny" : NALETISKO[l.z] === 180 ? "3 hodiny" : "hodinu a štvrť"} na cestu a 2 hodiny na letisku.`);
    }); return V;
  }
<<<<<<< HEAD
  return { ms, zatvorene, trend, porad, pripomienky, DALEKO, BATOZINA, batLet, batVylet, SPOJE, spoj, stred, dveMesta, zmenaLetu, poriadok, poriadokUrl, dennik, kupene, suma, MIN_DEN, okna, predpoved, kroky, zmeny, zluc, jeSviatok, cenaVstupu, vyrovnaj, nastUpoz, nastDoOdkazu, nastZOdkazu, prekvap, navstivene, cisloB, vyhovuje, kvalita, doUTC, ics, poDnoch, bezne, hodnot, zoznamDoOdkazu, zoznamZOdkazu, minuty, cas, otvorene, trvanie, plan, zabal, rozbal, prichod, hotelNoci, DOCENTRA, OVERENE, doprava, najdi, kombinuj, zoskup, kluc, sviatky, dniVolna, jeVikend, plus, dow, velkaNoc, slug, km, pobyt };
=======
  /* Booking pri slovenskom názve mesta hotel často nenájde, preto mu dávame anglický. */
  const ANGL = { "Atény": "Athens", "Bazilej": "Basel", "Benátky": "Venice", "Berlín": "Berlin", "Brusel": "Brussels", "Budapešť": "Budapest", "Bukurešť": "Bucharest", "Jerevan": "Yerevan", "Katánia": "Catania", "Kišiňov": "Chisinau", "Kolín nad Rýnom": "Cologne", "Košice": "Kosice", "Krakov": "Krakow", "Larnaka": "Larnaca", "Lisabon": "Lisbon", "Londýn": "London", "Miláno": "Milan", "Neapol": "Naples", "Pafos": "Paphos", "Paríž": "Paris", "Priština": "Pristina", "Rím": "Rome", "Solún": "Thessaloniki", "Turín": "Turin", "Varšava": "Warsaw", "Viedeň": "Vienna", "Štokholm": "Stockholm" };
  const anglicky = m => ANGL[m.trim()] || m.trim();
  return { anglicky, zatvorene, trend, porad, pripomienky, DALEKO, BATOZINA, batLet, batVylet, SPOJE, spoj, stred, dveMesta, zmenaLetu, poriadok, poriadokUrl, dennik, kupene, suma, MIN_DEN, okna, predpoved, kroky, zmeny, zluc, jeSviatok, cenaVstupu, vyrovnaj, nastUpoz, nastDoOdkazu, nastZOdkazu, prekvap, navstivene, vyhovuje, kvalita, doUTC, ics, poDnoch, bezne, hodnot, zoznamDoOdkazu, zoznamZOdkazu, minuty, cas, otvorene, trvanie, plan, zabal, rozbal, prichod, hotelNoci, DOCENTRA, OVERENE, doprava, najdi, kombinuj, zoskup, kluc, sviatky, dniVolna, jeVikend, plus, dow, velkaNoc, slug, km, pobyt };
>>>>>>> origin/main
});
