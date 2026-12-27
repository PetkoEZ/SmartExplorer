/* Spoločná logika pre appku aj denný zber: sviatky, dni voľna, skladanie letov. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory(); else root.Jadro = factory();
})(this, function () {
  const DEN = 864e5;
  /* Jazyk: kľúčom slovníka je slovenský text, {0} je vložená hodnota. T`asi ${x} €` aj T("text"). Bez slovníka ostane slovenčina. */
  let SL = null; const jazyk = s => { SL = s || null; }, mn = m => (SL && ANGL[m]) || m;
  function T(k, ...a) { const kl = Array.isArray(k) ? k.reduce((x, y, i) => x + (i ? `{${i - 1}}` : "") + y, "") : k; const t = SL?.[kl] ?? kl; return a.length ? t.replace(/\{(\d+)\}/g, (_, i) => (typeof a[i] === "string" ? mn(a[i]) : a[i])) : t; }
  const ts = d => Date.parse(d.slice(0, 10) + "T00:00:00Z");
  /* Pri skladaní výletov sa tie isté dni a časy počítajú stotisíckrát, preto si ich pamätáme. */
  const pamataj = (f, max, M = new Map()) => k => { let v = M.get(k); if (v === undefined) { if (M.size >= max) M.clear(); M.set(k, v = f(k)); } return v; };
  const plusK = pamataj(k => new Date(ts(k) + k.slice(10) * DEN).toISOString().slice(0, 10), 2e4), plus = (d, n) => plusK(d.slice(0, 10) + n), naMs = pamataj(s => Date.parse(s + "Z"), 5e4);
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
  const VOLNA = new Map();
  function dniVolna(von, spat) {
    const k = von.slice(0, 10) + (von.slice(11) >= "16:00" ? "v" : "r") + spat.slice(0, 10); if (VOLNA.has(k)) return VOLNA.get(k); let n = 0;
    for (let d = von.slice(0, 10); d <= spat.slice(0, 10); d = plus(d, 1))
      if (!jeVolny(d) && !(d === von.slice(0, 10) && von.slice(11) >= "16:00")) n++;
    if (VOLNA.size > 5000) VOLNA.clear(); VOLNA.set(k, n); return n;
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
  /* Domáce letiská s pravidelnými letmi, z ktorých si každý vyberie. g = názov v spojení „z Bratislavy“. */
  const DOMACE = { BTS: { n: "Bratislava", g: "Bratislavy", kraj: "SK", y: 48.17, x: 17.21 }, KSC: { n: "Košice", g: "Košíc", kraj: "SK", y: 48.66, x: 21.24 }, TAT: { n: "Poprad", g: "Popradu", kraj: "SK", y: 49.07, x: 20.24 }, PRG: { n: "Praha", g: "Prahy", kraj: "CZ", y: 50.10, x: 14.26 }, BRQ: { n: "Brno", g: "Brna", kraj: "CZ", y: 49.15, x: 16.69 }, OSR: { n: "Ostrava", g: "Ostravy", kraj: "CZ", y: 49.70, x: 18.11 }, PED: { n: "Pardubice", g: "Pardubíc", kraj: "CZ", y: 50.01, x: 15.74 }, VIE: { n: "Viedeň", g: "Viedne", kraj: "AT", y: 48.11, x: 16.57 }, BUD: { n: "Budapešť", g: "Budapešti", kraj: "HU", y: 47.44, x: 19.26 } };
  const PREDVOLENE = ["BTS", "VIE", "BUD"], mojeLetiska = l => { const v = Array.isArray(l) ? [...new Set(l)].filter(k => DOMACE[k]) : []; return v.length ? v : [...PREDVOLENE]; };
  /* Cesta z domu na letisko: prvé vybrané letisko je najbližšie. Nad 80 km je letisko ďaleko: cesta stojí peniaze aj čas, preto len výlety s noclehom a s letmi, ktoré sa dajú stihnúť. € na osobu a cestu aj minúty sú hrubý odhad. */
  function cestaNa(domov, k) { const a = DOMACE[domov] || DOMACE.BTS, b = DOMACE[k]; if (!b || a === b) return { min: b ? 30 : 75, cena: 0, daleko: false }; const d = km(a, b), daleko = d > 80; return { min: Math.round((daleko ? 45 + d * 0.8 : 30 + d * 0.94) / 15) * 15, cena: daleko ? Math.round(d * 0.13) : 0, daleko }; }
  function daleke(domov) { const V = {}; for (const k of Object.keys(DOMACE)) { const c = cestaNa(domov, k); if (c.daleko) V[k] = { cena: c.cena, min: c.min, od: cas(Math.min(1380, 450 + c.min)), do: cas(Math.max(720, 1440 - c.min)) }; } return V; }
  /* Ponuka pre jedného človeka: len lety z jeho letísk. vsetky = celá ponuka, potrebná na uložené výlety. */
  function preDomov(D, letiska) { const domov = mojeLetiska(letiska), s = new Set(domov), vsetky = D.vsetky || D.lety; return { ...D, domov, vsetky, daleko: daleke(domov[0]), lety: vsetky.filter(l => s.has(l.z) || s.has(l.k)) }; }
  const domace = (D, x) => { const k = D.letiska[x.t.k]?.kraj; return !!k && k === (D.letiska[x.t.z]?.kraj || DOMACE[x.t.z]?.kraj); };
  const stihne = (t, s, DALEKO) => (!DALEKO[t.z] || t.o.slice(11) >= DALEKO[t.z].od) && (!DALEKO[s.k] || (s.p.slice(11) <= DALEKO[s.k].do && s.p.slice(11) >= "05:00" && s.p.slice(0, 10) === s.o.slice(0, 10)));
  /* Odhad ceny batožiny za kus a let v €: [kufrík do kabíny, podaný kufor 20 kg]. Skutočná cena sa mení podľa trasy a dátumu. */
  const BATOZINA = { FR: [24, 35], W6: [33, 42], U2: [35, 35], EC: [35, 35], DS: [35, 35], EW: [25, 32], PC: [20, 22] };
  /* Najväčšia taška zadarmo v najlacnejšej letenke: [cm, cm, cm, kg]. Stav 12/2026 z webov aerolínií a prehľadov; kde sa zdroje líšili, je tu menší rozmer. */
  const TASKA = { FR: [40, 30, 20], W6: [40, 30, 20, 10], U2: [45, 36, 20, 15], EC: [45, 36, 20, 15], DS: [45, 36, 20, 15], EW: [40, 30, 25], VY: [40, 30, 15], PC: [40, 30, 15, 3], HV: [40, 30, 20], TO: [40, 30, 20], DY: [40, 30, 20], D8: [40, 30, 20], BT: [40, 30, 15, 8], XQ: [40, 30, 20, 4], DE: [40, 30, 15], "4Y": [40, 30, 15], FZ: [33, 25, 20], G9: [33, 25, 20] };
  /* Taška, ktorá prejde na všetkých letoch cesty: z každého rozmeru ten menší. nezname = aerolínie, ktorých rozmer nepoznáme. */
  function taska(a) { const l = [...new Set(a)], z = l.map(k => TASKA[k]).filter(Boolean), kg = z.map(y => y[3]).filter(Boolean); return { cm: z.length ? [0, 1, 2].map(i => Math.min(...z.map(y => y[i]))) : null, kg: kg.length ? Math.min(...kg) : 0, nezname: l.filter(k => !TASKA[k]), rozne: new Set(z.map(y => y.slice(0, 3).join())).size > 1 }; }
  const batLet = (a, druh, vl) => (!druh ? 0 : vl?.[a + druh] ?? (BATOZINA[a] || [30, 38])[druh - 1]);
  /* b = {druh: 0|1|2, kusov, osob, vl}; výsledok je podiel na osobu za oba lety. */
  const batVylet = (t, s, b) => (b?.druh ? Math.round((batLet(t.a, b.druh, b.vl) + batLet(s.a, b.druh, b.vl)) * b.kusov / b.osob * 100) / 100 : 0);
  function kombinuj(data, v) {
    const DALEKO = data.daleko || {}, okC = (t, s) => (!v.casOd || (t.o.slice(11) >= v.casOd && s.o.slice(11) >= v.casOd)) && (!v.casDo || (s.p.slice(0, 10) === s.o.slice(0, 10) && s.p.slice(11) <= v.casDo));
    const domov = new Set(data.domov), lety = data.lety, mesto = k => (data.letiska[k] || {}).m || k;
    const spat = new Map(), vysl = [], noci = v.typ === "den" ? [0, 0] : [v.nociOd ?? 1, v.nociDo ?? 4];
    const okL = l => !v.aerolinie || v.aerolinie.includes(l.a);
    for (const l of lety) if (domov.has(l.k) && okL(l)) {
      const key = mesto(l.z) + "|" + l.o.slice(0, 10);
      spat.has(key) ? spat.get(key).push(l) : spat.set(key, [l]);
    }
    for (const t of lety) {
      if (!domov.has(t.z) || !okL(t) || (v.odkial && !v.odkial.includes(t.z))) continue;
      if (v.typ === "den" && (t.o.slice(11) > "12:00" || DALEKO[t.z] || doCentra(t.k) > DEN_CENTRUM)) continue;
      const d = t.o.slice(0, 10), m = mesto(t.k);
      if (v.od && d < v.od) continue;
      if (v.dniOdletu && !v.dniOdletu.includes(dow(d))) continue;
      for (let n = noci[0]; n <= noci[1]; n++) {
        if (v.noci && !v.noci.includes(n)) continue;
        const dd = plus(d, n), ponuky = spat.get(m + "|" + dd);
        if (!ponuky || (v.typ !== "den" && !sediTyp(v.typ, d, dd))) continue;
        for (const s of ponuky) {
          const ine = s.k !== t.z, ineTam = s.z !== t.k;
          if ((ine && (!v.ineLetisko || DALEKO[t.z] || DALEKO[s.k])) || !stihne(t, s, DALEKO) || !okC(t, s)) continue;
          if (v.odkial && !v.odkial.includes(s.k)) continue;
          if (v.typ === "den" && (s.o.slice(11) < "15:00" || doCentra(s.z) > DEN_CENTRUM)) continue;
          const h = (naMs(s.o) - naMs(t.p)) / 36e5;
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
    const DALEKO = data.daleko || {}, okC = (t, s) => (!v.casOd || (t.o.slice(11) >= v.casOd && s.o.slice(11) >= v.casOd)) && (!v.casDo || (s.p.slice(0, 10) === s.o.slice(0, 10) && s.p.slice(11) <= v.casDo));
    const domov = new Set(data.domov), mesto = k => (data.letiska[k] || {}).m || k, okL = l => !v.aerolinie || v.aerolinie.includes(l.a), spat = new Map(), sus = new Map(), naj = new Map();
    for (const [a, b] of SPOJE) for (const [p, q] of [[a, b], [b, a]]) sus.has(p) ? sus.get(p).push(q) : sus.set(p, [q]);
    for (const l of data.lety) if (domov.has(l.k) && okL(l) && sus.has(mesto(l.z))) { const k = mesto(l.z) + "|" + l.o.slice(0, 10); spat.has(k) ? spat.get(k).push(l) : spat.set(k, [l]); }
    for (const t of data.lety) {
      const m = mesto(t.k), d = t.o.slice(0, 10); if (!domov.has(t.z) || !sus.has(m) || !okL(t) || (v.odkial && !v.odkial.includes(t.z)) || (v.od && d < v.od)) continue;
      for (const m2 of sus.get(m)) for (let n = 2; n <= 6; n++) for (const s of spat.get(m2 + "|" + plus(d, n)) || []) {
        const ine = s.k !== t.z; if ((ine && (!v.ineLetisko || DALEKO[t.z] || DALEKO[s.k])) || (v.odkial && !v.odkial.includes(s.k)) || !stihne(t, s, DALEKO) || !okC(t, s)) continue;
        const h = (naMs(s.o) - naMs(t.p)) / 36e5; if (h < 40) continue;
        const x = { t, s, m, m2, noci: n, hodin: h, ine, ineTam: true, volno: 0, cena: Math.round((t.c + s.c) * 100) / 100, bat: batVylet(t, s, v.bat) }, k = kluc(x), y = naj.get(k); if (!y || podlaCeny(x, y) < 0) naj.set(k, x);
      }
    }
    const vysl = [...naj.values()].sort(podlaCeny); for (const x of vysl) x.volno = dniVolna(x.t.o, x.s.o); return vysl;
  }
  /* Prepínanie záložiek skladá stále tie isté výlety. zPamate(kombinuj)(D, v) vráti posledné výsledky, kým sa nezmení ponuka, filter ani cena žiadneho letu (overenie ceny ju mení priamo v lete, preto odtlačok cien pri každom volaní). Vrátené pole nemeňte, len filtrujte. */
  const VYSL = new WeakMap(), odtlacok = L => { let h = L.length; for (const l of L) h = (Math.imul(h, 31) + Math.round(l.c * 100)) | 0; return h; };
  const zPamate = f => (D, v) => {
    const h = odtlacok(D.lety), k = f.name + JSON.stringify(v); let p = VYSL.get(D); if (!p || p.h !== h || p.lety !== D.lety) VYSL.set(D, p = { h, lety: D.lety, m: new Map() });
    let r = p.m.get(k); if (!r) { r = f(D, v); if (p.m.size >= 4) p.m.delete(p.m.keys().next().value); p.m.set(k, r); } return r;
  };
  /* Vlastná cesta: domov -> mestá v poradí -> domov. z = [{m, n: noci}], tam/spat = lety z domova a domov, hop(i, deň) = najlacnejší presun z mesta i do i+1 {c, o?, p?}, cena(x) = spolu za všetko. Pre každý deň odletu vráti najlacnejšiu možnosť. */
  /* Okruhy cez 2 až 4 mestá spojené po zemi (SPOJE), najlacnejší termín pre každý. tam = [{m, d: deň príchodu, h: domáce letisko, c}], spat = [{m, d: deň odletu, h, c}], noc(mesto) = cena noci na osobu.
     Z rovnakých miest ostane len najlacnejšie poradie. Vráti [[{m, n}], …] od najlacnejšieho, z jedného začiatku najviac šesť. */
  function okruhy({ tam, spat, noc, min, max, musi = "", mesta, ine = false, noci = 1.5 }) {
    const sus = new Map(), T1 = new Map(), S1 = new Map(), naj = new Map(), daj = (M, k, h, c) => { const q = M.get(k) || M.set(k, new Map()).get(k); for (const y of ine ? [h, ""] : [h]) if (!(q.get(y) <= c)) q.set(y, c); };
    for (const s of SPOJE) for (const [p, q] of [[s[0], s[1]], [s[1], s[0]]]) if (mesta.has(p) && mesta.has(q)) (sus.get(p) || sus.set(p, []).get(p)).push([q, s[2]]);
    for (const t of tam) { const q = T1.get(t.m) || T1.set(t.m, new Map()).get(t.m); daj(q, t.d, t.h, t.c); } for (const s of spat) daj(S1, s.m + "|" + s.d, s.h, s.c);
    const skus = (p, zem) => {
      if (musi && !p.includes(musi)) return; const ceny = p.map(m => noc(m)), rad = p.map((_, i) => i).sort((a, b) => ceny[a] - ceny[b]), id = [...p].sort().join("|");
      for (let N = Math.max(min, Math.ceil(p.length * noci)); N <= max; N++) {
        const n = p.map(() => Math.floor(N / p.length)); for (let i = 0; i < N % p.length; i++) n[rad[i]]++; const pevne = zem + n.reduce((a, y, i) => a + y * ceny[i], 0);
        for (const [d, H] of T1.get(p[0])) { const q = S1.get(p.at(-1) + "|" + plus(d, N)); if (q) for (const [h, c] of H) if (q.has(h)) { const s = pevne + c + q.get(h); if (!(naj.get(id)?.s <= s)) naj.set(id, { s, z: p.map((m, i) => ({ m, n: n[i] })) }); } }
      }
    };
    const chod = (p, zem) => { if (p.length > 1) skus(p, zem); if (p.length < 4 && max >= (p.length + 1) * noci) for (const [q, c] of sus.get(p.at(-1)) || []) if (!p.includes(q)) chod([...p, q], zem + c); }; for (const m of T1.keys()) chod([m], 0);
    const kolko = {}; return [...naj.values()].sort((a, b) => a.s - b.s).filter(y => (kolko[y.z[0].m] = (kolko[y.z[0].m] || 0) + 1) <= 6).map(y => y.z);
  }
  function trip(z, tam, spat, hop, cena, ine) {
    const V = new Map(), sp = new Map(); for (const s of spat) { const d = s.o.slice(0, 10); sp.has(d) ? sp.get(d).push(s) : sp.set(d, [s]); }
    for (const t of tam) { let d = prichod({ t }), ok = true; const H = [], Z = []; for (let i = 0; i < z.length && ok; i++) { const e = plus(d, z[i].n); Z.push({ m: z[i].m, a: d, b: e }); if (i < z.length - 1) { const h = hop(i, e); if (!h || (h.o && z[i].n < 1)) ok = false; else { H.push({ ...h, d: e }); d = h.p ? prichod({ t: h }) : e; } } else d = e; } if (!ok) continue;
      for (const s of sp.get(d) || []) { if (!ine && s.k !== t.z) continue; const x = { t, s, H, Z }; x.suma = cena(x); const k = t.o.slice(0, 10), y = V.get(k); if (!y || x.suma < y.suma) V.set(k, x); } }
    return [...V.values()].sort((a, b) => a.suma - b.suma);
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
  /* Cena izieb za noc bez daní. y = riadok z ceny.js: [5] a [6] sú ceny pre dvoch, [8] a [9] pre jedného. Jeden človek platí menej, ak to vieme; nepárny počet má jednu izbu pre jedného. */
  const izby = (y, osob) => { const dvaja = y[5] || y[6], jeden = (y[5] ? y[8] : y[9]) || dvaja; return Math.floor(osob / 2) * dvaja + (osob % 2) * Math.min(jeden, dvaja); };
  /* S deťmi (od 2 rokov) sa zmestia v izbe najviac dvaja dospelí a spolu štyria. Tretí a štvrtý človek v izbe pridá asi pätinu ceny dvojlôžkovej. */
  const izieb = (dosp, deti) => Math.max(Math.ceil(dosp / 2), Math.ceil((dosp + deti) / 4)), izbyDeti = (y, dosp, deti) => { const r = izieb(dosp, deti), dvaja = y[5] || y[6]; return Math.round(dvaja * (r + Math.max(0, dosp + deti - 2 * r) * 0.2) * 100) / 100; };
  /* Miesto s dieťaťom: "schody" (veže, hrady, vyhliadky), "super" (zoo, akvárium, park, zábavné múzeá), inak "". Odhad z názvu a opisu. */
  const D_SCHODY = /(^|[^a-zá-ž])(vež[aey]|zvonic|věž|torre|tower|turm|campanile|kupol|cupola|vyhliad|vyhlídk|viewpoint|mirador|miradouro|hradb|city wall|katakomb|catacomb|hrad(?![bcč])|castle|castell|castelo|castillo|pevnos|fort(ress|ezza)?($|[^a-z])|citadel|akropol[ai]($|[^a-z])|acropolis($|[^a-z])|maják|lighthouse|schod(y|isko)|steps|stairs|minaret|podzemi|jaskyň|cave|rozhľad)/i, D_VYTAH = /televíz|televiz|tv tower|telecommunic|mrakodrap|skyscraper|eiffel|tower bridge|hodinov|clock tower|múzeum|museum|za hradbami|brána|gate/i;
  const D_SUPER = /(zoo($|[^a-z])|zoolog|akvári|akvaristic|aquari|oceanár|zábavn|amusement|theme park|lunapark|planetár|planetari|prírodovedn|natural history|science (museum|cent)|technick(é|ý) múze|transport museum|dopravy|railway museum|železničné múzeum|detská železnic|hračiek|toy museum|čokolád|chocolate|dinosaur|children|park($|[^a-z])|záhrad|zahrad|garden|jardin|giardin|pláž|beach|lanovk|cable car|funicular|ruské kolo|ferris)/i, D_NIE = /stanic|nádraž|station|memorial|cintorín|cemetery/i;
  const smerDetmi = p => { const n = `${p.n}|${p.e || ""}`, t = `${n}|${p.o || ""}`; return D_SUPER.test(t) && !D_NIE.test(t) && !D_SCHODY.test(n) ? "super" : D_SCHODY.test(t) && !D_VYTAH.test(t) ? "schody" : ""; };
  /* Doprava z letiska do centra, € na osobu a jednu cestu. o = nájdené na webe 12/2026, ostatné sú hrubý odhad. */
  const DOCENTRA = { BCN: 7.75, FCO: 14, BGY: 8, MXP: 15, DUB: 9, NAP: 5, ATH: 5.5, WMI: 5.02, STN: 16, KSC: 1.2, CIA: 6, AGP: 1.8, LTN: 14, LIS: 1.9, CGN: 4, MAN: 6, TSF: 14, ALC: 4.7, TFS: 3.7, MLA: 3, CTA: 4, AGA: 10, BVA: 18, MAD: 5, VLC: 4.8, BRI: 5.3, OPO: 2.3, PMO: 6.5, SOF: 0.8, SKP: 4, PMI: 5, BLQ: 13, TIA: 4.12, EDI: 6.9, CRL: 18, SKG: 2, LPA: 2.3, HEL: 5, KRK: 4.48, PFO: 2, BNX: 10, ARN: 12, EVN: 2, PRN: 3, KUT: 2, OTP: 1.31, HRG: 8, LCA: 2.7, FAO: 3, SUF: 5, OSL: 12, FUE: 2, BER: 5, VNO: 1, BSL: 5, RMO: 1, ACE: 2, TPS: 5, SJJ: 3, GYD: 1, EIN: 4, TRN: 3.8, TZL: 10, VCE: 10, PSA: 5, ORY: 15, CPH: 4.02, SAW: 0.84, WAW: 1.08, GDN: 1.08, ZAD: 5, RIX: 1.5 };
  /* Približný čas verejnou dopravou z letiska do centra v minútach. Neznáme letisko rátame 45. */
  const MIN_CENTRUM = { BCN: 35, FCO: 32, BGY: 50, MXP: 50, DUB: 35, NAP: 20, ATH: 45, WMI: 60, STN: 50, KSC: 20, CIA: 40, AGP: 12, LTN: 45, LIS: 25, CGN: 14, MAN: 20, TSF: 40, ALC: 25, TFS: 40, MLA: 20, CTA: 15, AGA: 45, BVA: 75, MAD: 35, VLC: 20, BRI: 18, OPO: 30, PMO: 50, SOF: 20, SKP: 40, PMI: 25, BLQ: 7, TIA: 35, EDI: 30, CRL: 55, SKG: 45, LPA: 20, HEL: 30, KRK: 17, PFO: 35, BNX: 40, ARN: 40, EVN: 35, PRN: 35, KUT: 35, OTP: 20, HRG: 20, LCA: 25, FAO: 20, SUF: 25, OSL: 25, FUE: 15, BER: 23, VNO: 20, BSL: 20, RMO: 35, ACE: 20, TPS: 35, SJJ: 35, GYD: 35, EIN: 25, TRN: 30, TZL: 20, LGW: 35, LHR: 35, LCY: 25, SEN: 60, ORY: 25, CDG: 40, VCE: 20, LIN: 15, HAM: 25, DUS: 15, STR: 30, WAW: 20, RIX: 40, TLL: 20, SAW: 80, IST: 65, AYT: 35, ADB: 40, TLV: 20, VAR: 30, BRU: 20, GVA: 10, NCE: 30, AMS: 17, CPH: 15, PSA: 10, NYO: 80, SKV: 80, TRF: 110, HHN: 110, FMM: 100, NRN: 80, GRO: 80, REU: 90, BTS: 25, VIE: 20, BUD: 40, PRG: 40, GDN: 40, ZAD: 20 };
  const DEN_CENTRUM = 60, doCentra = k => MIN_CENTRUM[k] ?? 45;
  const OVERENE = ["BCN", "FCO", "BGY", "MXP", "DUB", "NAP", "ATH", "WMI", "STN", "CIA", "BRI", "PMO", "CTA", "BLQ", "BVA", "TSF", "VCE", "TRN", "PSA", "ORY", "BTS", "BUD", "VIE", "PRG", "KSC", "AGP", "MLA", "ALC", "MAD", "SKG", "PMI", "VLC", "PFO", "LIS", "TFS", "LCA", "OPO", "LPA", "CRL", "LTN", "EDI", "CPH", "BER", "ARN", "CGN", "VNO", "OSL", "TIA", "KRK", "SAW", "WAW", "GDN", "SOF", "ZAD", "OTP", "RIX"];
  /* n = { auto, bus: {BTS, VIE} €/osoba/cesta, park: {..} €/deň, palivo: {..} €/tam aj späť, vlastne: {letisko: €} } */
  function doprava(x, osob, n) {
    const cislo = v => Math.max(0, +v || 0), c = k => (n.vlastne?.[k] != null ? cislo(n.vlastne[k]) : DOCENTRA[k] ?? 8);
    const DALEKO = n.daleko || {}, z = k => (DALEKO[k] ? (n.vlastne?.[k] != null ? cislo(n.vlastne[k]) : DALEKO[k].cena) : 0), medzi = x.m2 ? (spoj(x.m, x.m2)?.cena || 0) * osob : 0;
    return { ciel: (c(x.t.k) + c(x.s.z)) * osob, domov: (z(x.t.z) + z(x.s.k)) * osob, medzi };
  }
  /* Uložený výlet v dnešnej ponuke: rovnaká aerolínia, trasa a deň; čas sa mohol posunúť. */
  function najdi(D, u) {
    const f = l => { const m = (D.vsetky || D.lety).filter(y => y.a === l.a && y.z === l.z && y.k === l.k && y.o.slice(0, 10) === l.o.slice(0, 10)); return m.find(y => y.o === l.o) || (m.length === 1 ? m[0] : null); };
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
  const trvanie = p => { if (p.min) return p.min; const t = `${p.n} ${p.o || ""}`.toLowerCase();
    if (/shopping (mall|gallery)/.test(t)) return 30;
    return /múze|muze|musée|muse[ouu]|galér|galler|palác|palace|palazzo|hrad(?![a-zá-ž])|zámok|zámek|castle|castel|tower of|zoo|akvár|aquar/.test(t) ? 90 : /kostol|kostel|katedr|cathedral|bazil|basilic|chrám|church|dóm|kapln|synag|mešit|mosque|kláštor/.test(t) ? 40 : /námest|náměst|square|most\b|bridge|oblúk|arch\b|fontán|fountain|schod|steps|ulica|street|piazza|plaza|socha|statue|brán|gate|pamätník|monument/.test(t) ? 20 : 45; };
  /* Koľko minút po pristátí je človek v meste a koľko pred odletom má z mesta vyraziť. Pri vzdialených letiskách (Beauvais, Hahn) viac. */
  const po15 = m => Math.ceil(m / 15) * 15, doMesta = k => Math.max(90, po15(45 + doCentra(k))), zMesta = k => Math.max(180, po15(120 + doCentra(k)));
  /* S malým dieťaťom: pomalšia chôdza, menej zastávok, koniec o šiestej. */
  const tempo = dieta => { const male = dieta != null && dieta < 7; return { male, chodza: male ? 0.055 : 0.08, naj: male ? 4 : dieta != null && dieta < 13 ? 5 : 7, vecer: male ? 1080 : 1140 }; };
  /* Časy pre miesta v danom poradí. den = {d, od, do}, miesta = [p]; p.cas je pevný čas, p.trv vlastná dĺžka v minútach, miesto bez polohy má cestu 15 min.
     prisne = pri zatvorenom alebo nestihnuteľnom mieste vráti null, inak ho nechá a pridá poz: zatvorene, zatvoria, neskoro, vecer, cakanie. */
  function rozvrh(den, miesta, zaciatok, dieta = null, prisne = false, hod = p => otvorene(p.h, den.d)) {
    const { male, chodza } = tempo(dieta), body = []; let t = den.od, tu = zaciatok, obed = t > 810;
    const jedz = () => { body.push({ obed: true, od: t, do: t + 45 }); t += 45; obed = true; };
    for (const p of miesta) {
      const k = p.y != null ? km(tu, p) : null, pesi = k == null || k * 1.3 <= (male ? 1.5 : 3), cesta = k == null ? 15 : Math.max(3, Math.round(pesi ? k * 1.3 / chodza : 15 + k * 3)), tr = p.trv || trvanie(p), h = hod(p);
      const skus = () => { const pr = t + cesta; if (p.cas != null) return { od: Math.max(pr, p.cas), poz: pr > p.cas + 5 ? "neskoro" : h && !h.some(([a, b]) => a <= p.cas && p.cas + tr <= b) ? "zatvorene" : "" }; if (!h) return { od: pr, poz: "" }; if (!h.length) return { od: pr, poz: "zatvorene" }; const o = h.find(([a, b]) => Math.max(pr, a) + tr <= b); return o ? { od: Math.max(pr, o[0]), poz: "" } : { od: pr, poz: "zatvoria" }; };
      let y = skus(); if (!obed && (t >= 720 || (y.od + tr > 840 && (t >= 660 || y.od >= 780))) && Math.max(t, 690) + 45 <= den.do) { const s = t; t = Math.max(t, 690); jedz(); const z = skus(); if (z.poz && !y.poz) { body.pop(); t = s; obed = false; } else y = z; }
      if (!y.poz && y.od + tr > (prisne ? den.do : Math.min(den.koniec ?? 1440, p.vl || p.cas != null ? 1440 : 1260))) y.poz = "vecer"; if (!y.poz && p.cas == null && body.some(b => b.p) && y.od - t - cesta > 45) y.poz = "cakanie"; if (prisne && y.poz) return null;
      body.push({ p, od: y.od, do: y.od + tr, cesta, pesi, k, hodiny: !!h, ...(y.poz && { poz: y.poz }) }); t = y.od + tr; if (p.y != null) tu = p;
    }
    if (!obed && miesta.length && Math.max(t, 720) + 45 <= den.do) { t = Math.max(t, 720); jedz(); } return body;
  }
  /* Cena dňa v minútach: presuny, čakanie a cesta späť na začiatok. */
  const cenaDna = (body, zaciatok, chodza) => { let c = 0, t = null, tu = zaciatok; for (const b of body) { if (b.p) { c += b.cesta + (t == null ? 0 : Math.max(0, b.od - t - b.cesta) / 2); if (b.p.y != null) tu = b.p; } t = b.do; } const k = km(tu, zaciatok) * 1.3; return c + (k <= 3 ? k / chodza : 15 + k * 2.3); };
  const dniPobytu = (x, dieta = null) => {
    const { vecer } = tempo(dieta), prvy = x.t.p.slice(0, 10), posledny = x.s.o.slice(0, 10), pr = minuty(x.t.p.slice(11)), dni = [], von = minuty(x.s.o.slice(11)) - zMesta(x.s.z);
    for (let d = prvy; d <= posledny; d = plus(d, 1)) dni.push({ d, od: d === prvy ? (pr < 300 ? 600 : Math.max(540, pr + doMesta(x.t.k))) : 540, do: d === posledny ? Math.min(vecer, von) : d === plus(posledny, -1) ? Math.min(vecer, von + 1440) : vecer, koniec: d === posledny ? von : d === plus(posledny, -1) ? von + 1440 : 1440, body: [] });
    return dni;
  };
  /* Program po dňoch. Miesta sa berú od najznámejších a každé ide do dňa a na miesto v poradí, kde pridá najmenej cesty; potom sa skúša presúvať, kým sa cesta kráti.
     Blízke miesta sa tak zídu v jednom dni a pri dlhom pobyte neostanú dni prázdne. */
  function plan(x, zaciatok, pamiatky, vynechat = [], dieta = null) {
    const { male, chodza, naj } = tempo(dieta), VAHY = { super: 2.5, schody: male ? 0.15 : 0.6 }, dni = dniPobytu(x, dieta), Z = new Map(), H = new Map(), vyn = new Set(vynechat);
    /* Prázdny dlhší deň niečo stojí, preto sa mesto radšej rozdelí na časti po dňoch, ako by sa všetko natlačilo do jedného. */
    const hod = i => p => { const k = i + "|" + p.h; if (!H.has(k)) H.set(k, otvorene(p.h, dni[i].d)); return H.get(k); }, cena = (i, l) => { if (!l.length) return dni[i].do - dni[i].od >= 180 ? 25 : 0; const b = rozvrh(dni[i], l, zaciatok, dieta, true, hod(i)); return b ? cenaDna(b, zaciatok, chodza) + l.length * l.length : Infinity; };
    const zost = pamiatky.map((p, i) => ({ p, v: (dieta != null && dieta < 13 ? VAHY[smerDetmi(p)] ?? 1 : 1) / (1 + i / 8) })).filter(y => !vyn.has(y.p.q || y.p.n) && km(zaciatok, y.p) <= 15).sort((a, b) => b.v - a.v), L = dni.map(() => []), C = dni.map((d, i) => cena(i, []));
    const naj1 = p => { let n = null; L.forEach((l, i) => { if (l.length >= naj) return; for (let j = 0; j <= l.length; j++) { const c = cena(i, [...l.slice(0, j), p, ...l.slice(j)]) - C[i]; if (c < Infinity && (!n || c < n.c)) n = { i, j, c, prazdny: !l.length }; } }); return n; };
    const vloz = (p, n) => { L[n.i].splice(n.j, 0, p); C[n.i] = cena(n.i, L[n.i]); };
    const hranica = (n, v) => (n.prazdny ? 150 : 15 + 60 * v), pridaj = () => { for (const y of zost) if (!y.ok) { const n = naj1(y.p); if (n && n.c <= hranica(n, y.v)) { vloz(y.p, n); y.ok = true; } } };
    const zlepsi = () => { for (let kolo = 0, zmena = true; zmena && kolo < 4; kolo++) { zmena = false;
      for (const y of zost) if (y.ok) { const i = L.findIndex(l => l.includes(y.p)), j = L[i].indexOf(y.p), s = C[i]; L[i].splice(j, 1); const bez = cena(i, L[i]); if (bez === Infinity) { L[i].splice(j, 0, y.p); continue; } C[i] = bez; const n = naj1(y.p);
        if (n && n.c < s - bez - 0.5) { vloz(y.p, n); zmena = true; } else { L[i].splice(j, 0, y.p); C[i] = s; } }
      for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) for (let j = 0; j < L[i].length; j++) for (let l = 0; l < L[k].length; l++) { const a = [...L[i]], b = [...L[k]]; [a[j], b[l]] = [b[l], a[j]]; const ca = cena(i, a), cb = ca < C[i] + C[k] ? cena(k, b) : Infinity; if (ca + cb < C[i] + C[k] - 0.5) { L[i] = a; L[k] = b; C[i] = ca; C[k] = cb; zmena = true; } } } };
    pridaj(); zlepsi(); /* menej známe miesto, pre ktoré by sa šlo ďaleko, vypadne a skúsi sa iné bližšie */
    for (const y of [...zost].reverse()) if (y.ok) { const i = L.findIndex(l => l.includes(y.p)); if (L[i].length < 2) continue; const bez = L[i].filter(q => q !== y.p), c = cena(i, bez); if (C[i] - c > 15 + 60 * y.v) { L[i] = bez; C[i] = c; y.ok = false; } }
    pridaj(); zlepsi();
    dni.forEach((d, i) => { if (L[i].length) d.body = rozvrh(d, L[i], zaciatok, dieta, true, hod(i)); }); return dni;
  }
  /* Odkaz na výlet. Prijatý odkaz je cudzí vstup, preto sa kontroluje každé pole. */
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  /* deti = veky detí, pr = {dni, hot} úpravy programu; v odkaze sú len keď nejaké sú, preto staré odkazy platia ďalej a stará appka nový odkaz otvorí bez úprav. */
  const zabal = (x, osob, hotel, vyn = [], deti = [], pr = null) => b64(JSON.stringify([1, x.m, [x.t, x.s].map(l => [l.a, l.z, l.k, l.o, l.p, l.c, l.e ? 1 : 0]), osob, hotel || "", vyn, ...(deti.length || pr ? [deti] : []), ...(pr ? [[pr.dni || 0, pr.hot || 0]] : [])]));
  /* Upravený program: dni = [[id pamiatky alebo [názov, minúta alebo -1, dĺžka, y, x]]], hot = hotely pre dve mestá. Prichádza aj z odkazu a účtu, preto sa kontroluje všetko. */
  const HOT = /^g\d+-d\d+$/, celeC = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, text = (s, n) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").trim().slice(0, n) : "");
  function cistyProgram(v) {
    if (!Array.isArray(v)) return null; const [d, h] = v, mam = new Set();
    const bod = q => { if (typeof q === "string") { const c = q.match(/^(.+)@(\d{1,4})$/), k = c ? c[1] : q; return q && q.length < 80 && !mam.has(k) && !(c && +c[2] > 1439) ? (mam.add(k), q) : null; } if (!Array.isArray(q)) return null; const n = text(q[0], 60); if (!n || mam.has("+" + n)) return null; mam.add("+" + n); const miesto = Number.isFinite(q[3]) && Number.isFinite(q[4]) && Math.abs(q[3]) <= 90 && Math.abs(q[4]) <= 180; return [n, celeC(q[1], 0, 1439) ? q[1] : -1, celeC(q[2], 10, 720) ? q[2] : 60, ...(miesto ? [q[3], q[4]] : [])]; };
    const dni = Array.isArray(d) && d.length && d.length <= 32 && d.every(Array.isArray) ? d.map(l => l.slice(0, 20).map(bod).filter(Boolean)) : null, hot = Array.isArray(h) && h.length === 2 ? h.map(k => (HOT.test(k) ? k : "")) : null;
    return dni || hot?.some(Boolean) ? { dni, hot: hot?.some(Boolean) ? hot : null } : null;
  }
  const cisteVyn = v => (Array.isArray(v) ? v.filter(q => typeof q === "string" && q.length < 80).slice(0, 40) : []);
  function rozbal(t) {
    try {
      if (t.length > 4000) return null;
      const [v, m, L, osob, hotel, vyn, deti, pr] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
      const let_ = l => { const [a, z, k, o, p, c, e] = l; if (!/^[A-Z0-9]{2}$/.test(a) || ![z, k].every(y => /^[A-Z]{3}$/.test(y)) || ![o, p].every(y => /^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(y) && !isNaN(Date.parse(y))) || !(c >= 0 && c < 5000)) throw 0; return { a, z, k, o, p, c: +c, e: e ? 1 : 0 }; };
      if (v !== 1 || typeof m !== "string" || m.length > 40 || L.length !== 2) return null;
      const [t1, s1] = L.map(let_), noci = Math.round((Date.parse(s1.o.slice(0, 10)) - Date.parse(t1.o.slice(0, 10))) / 864e5), hodin = (Date.parse(s1.o + "Z") - Date.parse(t1.p + "Z")) / 36e5; if (noci < 0 || noci > 30 || hodin <= 0) return null;
      return { x: { m, t: t1, s: s1, noci, hodin, volno: dniVolna(t1.o.slice(0, 10), s1.o.slice(0, 10)), cena: Math.round((t1.c + s1.c) * 100) / 100, ine: t1.z !== s1.k, ineTam: t1.k !== s1.z }, osob: Math.min(9, Math.max(1, Math.floor(osob) || 1)), hotel: /^g\d+-d\d+$/.test(hotel) ? hotel : null, vyn: cisteVyn(vyn), pr: cistyProgram(pr), deti: Array.isArray(deti) ? deti.filter(q => Number.isInteger(q) && q >= 0 && q <= 17).slice(0, 5) : [] };
    } catch { return null; }
  }
  /* Vlastná cesta v odkaze: [verzia, [[mesto, noci, 1 = letecky]], vybraný termín, počet osôb, letisko odletu]. Posledné dve v starších odkazoch nie sú. */
  const cestaDoOdkazu = (z, vyb, osob, kde) => b64(JSON.stringify([1, z.slice(0, 6).map(y => [y.m, y.n, y.cim === "let" ? 1 : 0]), vyb || "", ...(osob ? [osob, kde || ""] : [])]));
  function cestaZOdkazu(t) {
    try {
      if (t.length > 1000) return null; const [v, z, vyb, osob, kde] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
      if (v !== 1 || !Array.isArray(z) || !z.length || z.length > 6 || !z.every(y => Array.isArray(y) && typeof y[0] === "string" && y[0] && y[0].length <= 40 && Number.isInteger(y[1]) && y[1] >= 1 && y[1] <= 9) || new Set(z.map(y => y[0])).size !== z.length) return null;
      return { z: z.map(([m, n, l]) => (l === 1 ? { m, n, cim: "let" } : { m, n })), vyb: /^(20\d\d-\d\d-\d\dT\d\d:\d\d){2}$/.test(vyb) ? vyb : "", ...(Number.isInteger(osob) && osob > 1 && osob <= 9 && { osob }), ...(typeof kde === "string" && /^[A-Z]{3}$/.test(kde) && { kde }) };
    } catch { return null; }
  }
  /* Bežná cena trasy = medián denných mediánov z histórie H, kým jej nie je aspoň min dní, medián dnešnej ponuky. B.dni = {trasa: dní histórie}. */
  function bezne(D, H = {}, min = 7) {
    const m = new Map(); for (const l of D.vsetky || D.lety) { const k = l.z + l.k; m.has(k) ? m.get(k).push(l.c) : m.set(k, [l.c]); }
    for (const [k, v] of m) { v.sort((a, b) => a - b); m.set(k, v.length >= 8 ? v[Math.floor(v.length / 2)] : null); }
    m.dni = {}; for (const k of m.keys()) { const h = (H[k] || []).map(y => y[2]).filter(c => c > 0).sort((a, b) => a - b); m.dni[k] = h.length; if (h.length >= min) m.set(k, h[Math.floor(h.length / 2)]); } return m;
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
  /* Kroky výletu v čase. o = miestny čas, u = začiatok a k1 = koniec v ms UTC, zdomu = minúty cesty na vzdialené letisko odletu. */
  const ms = (o, tz) => { const u = doUTC(o, tz); return Date.parse(u.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z?$/, "$1-$2-$3T$4:$5:$6Z")); };
  function kroky(x, PL, tz, zdomu = 0) {
    const min = (o, m) => new Date(Date.parse(o + "Z") + m * 6e4).toISOString().slice(0, 16), K = [], pr = (k, o, z, dlzka, r) => { const u = ms(o, tz[z]); K.push({ k, o, u, k1: u + dlzka * 6e4, tz: tz[z], ...r }); };
    if (zdomu) pr("zdomu", min(x.t.o, -zdomu - 150), x.t.z, zdomu, { z: x.t.z });
    const let_ = l => pr("let", l.o, l.z, (ms(l.p, tz[l.k]) - ms(l.o, tz[l.z])) / 6e4, { l });
    pr("letisko", min(x.t.o, -120), x.t.z, 60, { z: x.t.z }); let_(x.t); pr("centrum", x.t.p, x.t.k, doMesta(x.t.k), { z: x.t.k });
    /* V druhom meste platí čas druhého mesta, môže byť v inom pásme. */
    for (const d of PL || []) for (const b of d.body) pr(b.obed ? "obed" : "miesto", `${d.d}T${cas(b.od)}`, x.m2 && d.m === x.m2 ? x.s.z : x.t.k, Math.max(5, (b.do ?? b.od + 60) - b.od), { b, m: d.m });
    if (x.m2) pr("presun", stred(x) + "T12:30", x.s.z, 120, {});
    pr("odchod", min(x.s.o, -zMesta(x.s.z)), x.s.z, zMesta(x.s.z) - 60, { z: x.s.z }); let_(x.s); pr("doma", x.s.p, x.s.k, 180, {}); return K.sort((a, b) => a.u - b.u);
  }
  /* Čo ukázať teraz: i = krok, ktorý práve trvá alebo nasleduje (-1 = koniec), ide = práve trvá. Pri pamiatke sa včas prepne na ďalšiu, aby zostal čas na cestu. */
  function naZivo(K, t) {
    const n = K.findIndex(k => k.u > t); let c = -1; K.forEach((k, i) => { if (k.u <= t && t < k.k1) c = i; }); if (c < 0) return { i: n, ide: false };
    if (n >= 0 && ["miesto", "obed"].includes(K[c].k) && t >= K[n].u - ((K[n].b?.cesta || 5) + 5) * 6e4) return { i: n, ide: false };
    return { i: c, ide: true };
  }
  /* Odkaz do máp. ciel a od = {y, x} alebo {lat, lon}, prípadne {q: názov}. Waze vie len autom, pešo a trasu odinakiaľ preto otvorí zaloha. */
  function navOdkaz(app, ciel, sposob = "walking", od = null, zaloha = "google") {
    const b = c => (c.y ?? c.lat) != null ? `${c.y ?? c.lat},${c.x ?? c.lon}` : c.q; if (app === "waze" && (sposob === "walking" || od)) app = zaloha;
    if (app === "waze") return "https://waze.com/ul?" + new URLSearchParams({ [(ciel.y ?? ciel.lat) != null ? "ll" : "q"]: b(ciel), navigate: "yes" });
    if (app === "apple") return "https://maps.apple.com/?" + new URLSearchParams({ ...(od && { saddr: b(od) }), daddr: b(ciel), dirflg: { walking: "w", transit: "r" }[sposob] || "d" });
    return "https://www.google.com/maps/dir/?api=1&" + new URLSearchParams({ ...(od && { origin: b(od) }), destination: b(ciel), travelmode: sposob });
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
  function zluc(m, r, teraz) { const z = []; for (const [k, v] of Object.entries(r || {})) { if (typeof k !== "string" || k.length > 200 || !/^[univschp]\|/.test(k) || !Array.isArray(v) || !Number.isFinite(v[0]) || v[0] > teraz + 864e5) continue; const a = m[k]; if (!a || v[0] > a[0] || (v[0] === a[0] && JSON.stringify(v[1] ?? null) > JSON.stringify(a[1]))) { if (JSON.stringify(a?.[1]) !== JSON.stringify(v[1] ?? null)) z.push(k); m[k] = [v[0], v[1] ?? null]; } } return z; }
  /* Nastavenie upozornení (súbor alebo odkaz). Cudzí vstup, preto sa kontroluje každé pole. */
  const CAS = /^([01]\d|2[0-3]):[0-5]\d$/;
  function nastUpoz(o) {
    if (!o || o.typ !== "letenky-upozornenia" || !/^20\d\d-\d\d-\d\dT[\d:.]+Z$/.test(o.kedy) || isNaN(Date.parse(o.kedy))) return null;
    const c = (v, a, b, z) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : z), t = (v, max, n) => (Array.isArray(v) ? v.filter(q => typeof q === "string" && q && q.length <= max).slice(0, n) : []);
    return { typ: o.typ, kedy: o.kedy, osob: Math.floor(c(o.osob, 1, 9, 1)), den: c(o.den, 0, 5000, 75), viac: c(o.viac, 0, 9000, 130), hod: c(o.hod, 1, 5, 4), pokles: c(o.pokles, 1, 90, 10), suhrn: o.suhrn !== false, pripom: o.pripom !== false, trasy: o.trasy !== false, navstivene: t(o.navstivene, 40, 200), ulozene: t(o.ulozene, 4000, 20).filter(rozbal), kupene: t(o.kupene, 4000, 20).filter(rozbal), okruhy: t(o.okruhy, 5000, 20).filter(ulOkruh), bat: [1, 2].includes(o.bat) ? o.bat : 0, batks: Math.floor(c(o.batks, 1, 9, 1)), letiska: mojeLetiska(o.letiska), spanie: ["hostel", "bez"].includes(o.spanie) ? o.spanie : "hotel", jazyk: o.jazyk === "en" ? "en" : "sk", casOd: CAS.test(o.casOd) ? o.casOd : "", casDo: CAS.test(o.casDo) ? o.casDo : "" };
  }
  /* Uložený okruh ako text: odkaz na cestu, bodka, lety z domu a domov. */
  function ulOkruh(t) { const [kod, x, ...z] = String(t).split("."), c = !z.length && x && cestaZOdkazu(kod), o = c && rozbal(x); return o ? { kod, z: c.z, x: o.x } : null; }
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
      cas_(n + "-letisko", min(l.o, -120), l.z, l.o, l.z, T`Byť na letisku ${l.z}`, T("Check-in a palubný lístok majte pripravený vopred."), T`Letisko ${l.z}`, "-PT1H");
      cas_(n, l.o, l.z, l.p, l.k, T`Let ${l.z} → ${l.k} (${aero[l.a] || l.a})`, l.e ? T("Čas príletu je odhad. Časy overte v rezervácii.") : T("Časy overte v rezervácii."), T`Letisko ${l.z}`, "-P1D");
    }
    if (x.m2) for (const [n, m, a, b] of [["hotel1", x.m, prichod(x), stred(x)], ["hotel2", x.m2, stred(x), x.s.o.slice(0, 10)]]) udalost(n, "DTSTART;VALUE=DATE:" + a.replace(/-/g, ""), "DTEND;VALUE=DATE:" + b.replace(/-/g, ""), T`Ubytovanie: ${m}`, T("Rezerváciu overte v potvrdení."), mn(m));
    else if (x.noci) udalost("hotel", "DTSTART;VALUE=DATE:" + prichod(x).replace(/-/g, ""), "DTEND;VALUE=DATE:" + x.s.o.slice(0, 10).replace(/-/g, ""), T`Ubytovanie: ${hotel || x.m}`, T("Rezerváciu overte v potvrdení."), hotel ? `${hotel}, ${mn(x.m)}` : mn(x.m));
    R.push("END:VCALENDAR"); return R.map(lom).join("\r\n") + "\r\n";
  }
  /* Najlacnejší výlet pre každý deň odletu. */
  /* Hodnotenie z Tripadvisoru (do 5) oproti stupnici Bookingu vo filtri. */
  const vyhovuje = (r, od) => r >= ({ 70: 3.7, 80: 4, 90: 4.5 }[od] || 4);
  const kvalita = (r, c) => (r * c + 160) / (c + 40);
  /* Prekvap nás: z výletov v rozpočte vyberie náhodné mesto; výhodnejšie a dlhšie pobyty majú väčšiu šancu.
     kand = [{x, suma, pct}], nahoda = 0..1, vynechat = mestá, ktoré neponúkať */
  /* Tipy podľa vkusu. kand = [{m, pct, …}], sig = Map(mesto → váha), znacky(mesto) = písmená z miesta.js, kraj(mesto).
     Vkus = o koľko častejšie sa značka opakuje v známych mestách než v celej ponuke. Vráti kandidátov s dôvodom {z: značka} alebo {kraj: známe mesto v tej istej krajine}. */
  /* Odkazy z mapových údajov nesú cudzie partnerské a meracie značky; do appky nepatria. Ostatné odkazy ostávajú, ako sú. */
  function bezZnaciek(u) {
    if (!/[?&#](utm_|gclid|fbclid|affiliate|aid=)/i.test(u)) return u; try { const x = new URL(u), b = /(^|\.)booking\.com$/.test(x.hostname); for (const k of [...x.searchParams.keys()]) if (/^(utm_.*|gclid|fbclid|affiliate(_?id)?)$/i.test(k) || b && k === "aid") x.searchParams.delete(k); if (/^#?.*[?&]utm_/.test(x.hash)) x.hash = x.hash.replace(/[?&]utm_.*$/, ""); return x.href; } catch { return u; }
  }
  function tipyPre(kand, sig, znacky, kraj) {
    const spolu = [...sig.values()].reduce((a, b) => a + b, 0); if (!spolu || !kand.length) return []; const Z = [..."mhpjn"], podiel = z => [...sig].reduce((a, [m, v]) => a + (znacky(m).includes(z) ? v : 0), 0) / spolu, bezne0 = z => kand.filter(k => znacky(k.m).includes(z)).length / kand.length;
    const vkus = Object.fromEntries(Z.map(z => [z, Math.max(0, podiel(z) - bezne0(z))]));
    return kand.map(k => { const zn = Z.filter(z => znacky(k.m).includes(z) && vkus[z] > 0.05).sort((a, b) => vkus[b] - vkus[a]), kr = kraj(k.m), rovnaky = kr && [...sig].filter(([m, v]) => v >= 2 && kraj(m) === kr).sort((a, b) => b[1] - a[1])[0]?.[0], a = zn.slice(0, 2).reduce((q, z) => q + vkus[z], 0), b = rovnaky ? 0.3 : 0; return { ...k, sk: a + b + Math.max(-20, k.pct) / 100, z: zn[0] && a >= b ? zn[0] : "", kraj: rovnaky && b > a ? rovnaky : "", ma: a + b > 0 }; }).filter(k => k.ma).sort((a, b) => b.sk - a.sk);
  }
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
    const v = pam.slice(0, 10).map(p => ({ n: (SL && p.e) || p.n, z: dni.filter(d => otvorene(p.h, d)?.length === 0) })).filter(p => p.z.length);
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
  function porad(x, B, TR, dnes) {
    const n = doOdletu(x.t, dnes); if (n < 0) return null; const pct = hodnot(x, B)?.pct ?? null;
    const R = [x.t, x.s].map(l => (TR?.[skupina(l.a)]?.[vedro(doOdletu(l, dnes))] || []).filter(r => r[0] >= plus(dnes, -30) && r[1]).slice(-21)), dni = Math.min(...R.map(r => r.length)), sum = i => R.flat().reduce((a, r) => a + r[i], 0), N = sum(1);
    const dost = dni >= 7 && N >= 200, hore = N ? sum(2) / N : 0, dole = N ? sum(3) / N : 0, v = (co, preco) => ({ co, preco, dost, dni, hore: Math.round(hore * 100), dole: Math.round(dole * 100) });
    if (pct >= 40) return v("kup", T("Cena je výrazne pod bežnou cenou trasy."));
    if (dost && hore >= 0.02 && hore >= 1.5 * dole && (pct ?? 0) > -15) return v("kup", T("Podobné lety teraz častejšie dražejú."));
    if (dost && n > 21 && dole >= 0.02 && dole >= 1.5 * hore && (pct ?? 0) < 10) return v("cakaj", T("Podobné lety teraz častejšie lacnejú a do odletu je čas."));
    if (pct != null && pct <= -15 && n > 21 && !(dost && hore >= 1.5 * dole)) return v("cakaj", T("Cena je nad bežnou cenou trasy a do odletu je čas."));
    return pct == null && !dost ? null : v("jedno", pct >= 15 ? T("Lepšia ako bežná cena trasy, ale nič výnimočné.") : T("Blízko bežnej ceny trasy, čakanie zrejme nepomôže."));
  }
  /* Pripomienky kúpeného výletu. od/do = okno v ms, kedy má správa zmysel; server chodí v nepresných intervaloch, preto je v texte vždy presný čas. */
  const trva = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
  function pripomienky(x, tz, domov = "BTS") {
    const min = (o, m) => new Date(Date.parse(o + "Z") + m * 6e4).toISOString().slice(0, 16), V = [], H = 36e5;
    [x.t, x.s].forEach((l, i) => {
      const o = ms(l.o, tz[l.z]), cesta = i ? 60 : cestaNa(domov, l.z).min, od = min(l.o, -(120 + cesta)), v = ms(od, tz[l.z]), id = [l.a, l.z, l.k, l.o].join(), p = (typ, a, b, n, t) => V.push({ id: typ + "," + id, typ, od: a, do: b, n, t });
      const let_ = T`${l.z} → ${l.k}, odlet ${l.o.slice(11)}`;
      p("checkin", o - 24 * H, o - 5 * H, i ? T("Check-in na let domov") : T`Check-in: ${x.m}`, T`${let_}. Ak ho ešte nemáte, spravte ho teraz a palubný lístok si uložte do mobilu.`);
      if (!i || x.t.o.slice(0, 10) !== l.o.slice(0, 10)) { const e = ms(plus(od, -1) + "T18:00", tz[l.z]); p("vecer", e, e + 5 * H, i ? T("Zajtra letíte domov") : T`Zajtra letíte: ${x.m}`, T`${let_}. Vyrazte asi o ${od.slice(11)}. Zbaľte doklady, nabíjačku a palubný lístok.`); }
      p("odchod", v - 1.5 * H, v + 0.25 * H, T`Na letisko vyrazte o ${od.slice(11)}`, T`${let_}. Rátame ${trva(cesta)} na cestu a 2 hodiny na letisku.`);
    }); return V;
  }
  /* Aerolínie, na ktorých web vieme poslať aj s trasou a dátumom. Ostatné idú cez Aviasales. */
  const PRIAMO = ["FR", "W6", "BT"], priamo = a => PRIAMO.includes(a), priamyVylet = x => priamo(x.t.a) && priamo(x.s.a);
  /* Ak ten istý výlet predáva priamo aerolínia najviac o pár eur drahšie, ukážeme najprv ju. */
  function najprvPriamo(g, rozdiel = 5) {
    const c = x => x.cena + (x.bat || 0); if (!g.length || priamyVylet(g[0])) return g;
    const i = g.findIndex(x => priamyVylet(x) && c(x) <= c(g[0]) + rozdiel); return i < 1 ? g : [g[i], ...g.slice(0, i), ...g.slice(i + 1)];
  }
  /* Predajca izby: veľký portál (skupiny Booking, Expedia, Trip.com), samotný hotel, alebo menej známy. */
  const PORTALY = ["Booking.com", "Agoda.com", "Priceline", "Expedia.com", "Hotels.com", "Trip.com"];
  const predajca = n => (PORTALY.includes(n) ? "portal" : /^official|^hotel website/i.test(n || "") ? "hotel" : "neznamy");
  /* Odkaz na kúpu letu u aerolínie. */
  /* osob = počet dospelých alebo {dosp, deti: [veky]}. Hranice veku má každá aerolínia iné. */
  function odkazLet(a, z, k, von, spat, osob) {
    const V = osob?.deti || []; osob = osob?.dosp ?? osob; const vek = (od, do0) => V.filter(v => v >= od && v < do0).length;
    // Slovenskú verziu webu (/sk/sk) Ryanair zrušil, anglická pre Slovensko funguje len s úplným zoznamom údajov.
    if (a === "FR") return "https://www.ryanair.com/sk/en/trip/flights/select?" + new URLSearchParams({ adults: osob + vek(16, 99), teens: vek(12, 16), children: vek(2, 12), infants: vek(0, 2), dateOut: von, dateIn: spat || "", isConnectedFlight: false, discount: 0, promoCode: "", isReturn: !!spat, originIata: z, destinationIata: k });
    if (a === "W6") return `https://www.wizzair.com/en-gb/booking/select-flight/${z}/${k}/${von}/${spat || "null"}/${osob + vek(14, 99)}/${vek(2, 14)}/${vek(0, 2)}/null`;
    // airBaltic otvorí vyplnený formulár, stačí ťuknúť na hľadanie (overené 27. 12. 2026).
    if (a === "BT") return "https://www.airbaltic.com/en/book-flight?" + new URLSearchParams({ originCode: z, destinCode: k, tripType: spat ? "return" : "oneway", numAdt: osob + vek(12, 99), numChd: vek(2, 12), numInf: vek(0, 2), departureDate: von, ...(spat && { returnDate: spat }) });
    const d = x => x.slice(8, 10) + x.slice(5, 7); return `https://www.aviasales.com/search/${z}${d(von)}${k}${spat ? d(spat) : ""}${osob + vek(12, 99)}${V.some(v => v < 12) ? `${vek(2, 12)}${vek(0, 2)}` : ""}`;
  }
  /* Google Flights s presnými letiskami, dátumami a počtom osôb. Údaje sú v parametri tfs (protobuf v base64); textový dopyt q počet osôb a iné letisko späť nevie. */
  function odkazGoogle(lety, osob, hl) {
    const V = osob?.deti || []; osob = osob?.dosp ?? osob; /* 1 dospelý, 2 dieťa, 4 bábätko na kolenách */ const LUDIA = [...Array(osob + V.filter(v => v >= 12).length).fill(1), ...V.filter(v => v < 12).map(v => (v < 2 ? 4 : 2))], obal = (p, b) => [p, b.length, ...b], txt = (p, s) => obal(p, [...s].map(c => c.charCodeAt(0))), letisko = (p, k) => obal(p, [8, 1, ...txt(18, k)]), [a, b] = lety, typ = !b ? 2 : a.z === b.k && a.k === b.z ? 1 : 3;
    const B = [8, 28, 16, 2, ...lety.flatMap(l => obal(26, [...txt(18, l.o.slice(0, 10)), ...letisko(106, l.z), ...letisko(114, l.k)])), ...LUDIA.flatMap(l => [64, l]), 72, 1, 152, 1, typ];
    return "https://www.google.com/travel/flights/search?" + new URLSearchParams({ tfs: btoa(String.fromCharCode(...B)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), curr: "EUR", hl });
  }
  /* Booking pri slovenskom názve mesta hotel často nenájde, preto mu dávame anglický. */
  const ANGL = {"Atény": "Athens", "Bazilej": "Basel", "Benátky": "Venice", "Berlín": "Berlin", "Brusel": "Brussels", "Budapešť": "Budapest", "Bukurešť": "Bucharest", "Jerevan": "Yerevan", "Katánia": "Catania", "Kišiňov": "Chisinau", "Kolín nad Rýnom": "Cologne", "Košice": "Kosice", "Krakov": "Krakow", "Larnaka": "Larnaca", "Lisabon": "Lisbon", "Londýn": "London", "Miláno": "Milan", "Neapol": "Naples", "Pafos": "Paphos", "Paríž": "Paris", "Priština": "Pristina", "Rím": "Rome", "Solún": "Thessaloniki", "Turín": "Turin", "Varšava": "Warsaw", "Viedeň": "Vienna", "Štokholm": "Stockholm", "Praha": "Prague", "Mníchov": "Munich", "Ženeva": "Geneva", "Zürich": "Zurich", "Kodaň": "Copenhagen", "Belehrad": "Belgrade", "Korfu": "Corfu", "Luxemburg": "Luxembourg", "Poznaň": "Poznan", "Rodos": "Rhodes", "Sevilla": "Seville", "Terst": "Trieste", "Dubrovník": "Dubrovnik", "Göteborg": "Gothenburg", "Norimberg": "Nuremberg", "Marakéš": "Marrakesh", "Jasy": "Iasi", "Temešvár": "Timisoara", "Vroclav": "Wroclaw", "Dubaj": "Dubai", "Abú Zabí": "Abu Dhabi", "Ammán": "Amman", "Káhira": "Cairo", "Šarm aš-Šajch": "Sharm El Sheikh", "Lipsko": "Leipzig", "Brašov": "Brasov", "Šardžá": "Sharjah", "Kuvajt": "Kuwait City", "Džidda": "Jeddah"};
  const anglicky = m => ANGL[m.trim()] || m.trim(), SLOV = Object.fromEntries(Object.entries(ANGL).map(([a, b]) => [b.toLowerCase(), a])), slovensky = m => SLOV[m.trim().toLowerCase()] || m;
  return { ms, ulOkruh, izieb, izbyDeti, smerDetmi, okruhy, taska, priamo, priamyVylet, najprvPriamo, predajca, cestaDoOdkazu, cestaZOdkazu, zPamate, bezZnaciek, tipyPre, trip, doCentra, stihne, odkazLet, odkazGoogle, T, jazyk, mn, anglicky, slovensky, DOMACE, PREDVOLENE, mojeLetiska, cestaNa, preDomov, domace, izby, zatvorene, trend, porad, pripomienky, BATOZINA, batLet, batVylet, SPOJE, spoj, stred, dveMesta, zmenaLetu, poriadok, poriadokUrl, dennik, kupene, suma, MIN_DEN, okna, predpoved, kroky, naZivo, navOdkaz, zmeny, zluc, jeSviatok, cenaVstupu, vyrovnaj, nastUpoz, nastDoOdkazu, nastZOdkazu, prekvap, navstivene, vyhovuje, kvalita, doUTC, ics, bezne, hodnot, zoznamDoOdkazu, zoznamZOdkazu, minuty, cas, otvorene, trvanie, plan, rozvrh, dniPobytu, doMesta, zMesta, cistyProgram, cisteVyn, zabal, rozbal, prichod, hotelNoci, DOCENTRA, OVERENE, doprava, najdi, kombinuj, zoskup, kluc, sviatky, dniVolna, jeVikend, plus, dow, velkaNoc, slug, km, pobyt };
});
