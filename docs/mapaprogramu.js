"use strict";
/* Mapa programu: hotel, letisko, pamiatky a obed na jednej mapke podľa dní. Len z vlastných súradníc, bez dlaždíc cudzej služby,
   preto funguje bez internetu a nikam neposiela polohu. */
/* Poloha letísk [šírka, dĺžka], OurAirports (voľné dielo), 27. 12. 2026. */
const LETSUR = {GOT:[57.663,12.28],KEF:[63.985,-22.606],PRN:[42.573,21.036],BRU:[50.901,4.484],CRL:[50.462,4.46],BER:[52.362,13.502],HAM:[53.63,9.988],CGN:[50.866,7.143],DUS:[51.29,6.767],NUE:[49.499,11.078],STR:[48.69,9.222],TLL:[59.413,24.833],HEL:[60.318,24.963],BHX:[52.454,-1.748],MAN:[53.349,-2.28],BRS:[51.382,-2.716],LPL:[53.335,-2.85],LTN:[51.875,-0.368],LGW:[51.149,-0.186],SEN:[51.571,0.694],LBA:[53.866,-1.661],NCL:[55.038,-1.69],EMA:[52.831,-1.328],EDI:[55.95,-3.372],STN:[51.885,0.235],AMS:[52.309,4.764],EIN:[51.45,5.375],DUB:[53.429,-6.262],SNN:[52.702,-8.925],CPH:[55.618,12.656],BGO:[60.293,5.218],OSL:[60.194,11.1],GDN:[54.378,18.466],KRK:[50.078,19.785],WMI:[52.451,20.652],WAW:[52.166,20.967],ARN:[59.648,17.929],RIX:[56.921,23.971],VNO:[54.634,25.286],FUE:[28.453,-13.864],LPA:[27.932,-15.387],ACE:[28.945,-13.605],TFS:[28.044,-16.573],AGA:[30.322,-9.412],RAK:[31.605,-8.036],HRG:[27.177,33.797],TIA:[41.415,19.721],BOJ:[42.57,27.515],SOF:[42.696,23.418],VAR:[43.232,27.825],LCA:[34.875,33.625],PFO:[34.718,32.486],DBV:[42.562,18.266],PUY:[44.894,13.922],ZAD:[44.097,15.354],ALC:[38.282,-0.558],BIO:[43.301,-2.911],BCN:[41.297,2.078],CDT:[40.214,0.073],GRO:[41.905,2.762],IBZ:[38.873,1.373],MAD:[40.493,-3.572],AGP:[36.678,-4.5],PMI:[39.552,2.739],VLC:[39.489,-0.481],ZAZ:[41.666,-1.042],SVQ:[37.418,-5.893],BOD:[44.829,-0.715],TLS:[43.629,1.364],LYS:[45.726,5.09],MRS:[43.438,5.213],NCE:[43.658,7.216],BVA:[49.454,2.113],CDG:[49.009,2.554],ORY:[48.729,2.359],NTE:[47.153,-1.611],BSL:[47.601,7.521],ATH:[37.936,23.945],HER:[35.34,25.18],EFL:[38.12,20.5],KGS:[36.795,27.091],CFU:[39.601,19.912],JMK:[37.435,25.348],PVK:[38.925,20.765],RHO:[36.405,28.086],CHQ:[35.531,24.151],JSI:[39.177,23.504],JTR:[36.4,25.479],SKG:[40.519,22.97],ZTH:[37.751,20.884],BUD:[47.43,19.262],BRI:[41.139,16.761],PSR:[42.431,14.183],SUF:[38.906,16.246],CTA:[37.467,15.066],PMO:[38.176,13.091],TPS:[37.911,12.488],AHO:[40.632,8.291],CAG:[39.251,9.054],OLB:[40.899,9.518],MXP:[45.631,8.728],BGY:[45.669,9.709],TRN:[45.201,7.65],LIN:[45.445,9.277],BLQ:[44.535,11.289],TSF:[45.648,12.194],TRS:[45.828,13.467],RMI:[44.02,12.612],VCE:[45.505,12.352],CIA:[41.799,12.595],FCO:[41.805,12.252],NAP:[40.886,14.291],PSA:[43.684,10.393],OSR:[49.696,18.111],PRG:[50.101,14.26],BRQ:[49.151,16.694],TLV:[32.011,34.887],MLA:[35.846,14.492],VIE:[48.11,16.57],FAO:[37.016,-7.971],FNC:[32.698,-16.775],OPO:[41.248,-8.681],LIS:[38.781,-9.136],BNX:[44.941,17.298],SJJ:[43.825,18.331],TZL:[44.46,18.724],OTP:[44.572,26.103],SCV:[47.688,26.354],GVA:[46.238,6.109],AYT:[36.899,30.801],ADB:[38.292,27.157],SAW:[40.899,29.309],IST:[41.275,28.732],RMO:[46.928,28.932],SKP:[41.958,21.623],BTS:[48.17,17.213],KSC:[48.663,21.241],TAT:[49.071,20.241],DXB:[25.25,55.371],SHJ:[25.329,55.517],GYD:[40.473,50.051],EVN:[40.149,44.398],KUT:[42.177,42.485],
  PED: [50.013, 15.739], DTM: [51.515, 7.613], OHD: [41.18, 20.743], PDV: [42.3, 24.717], TGD: [42.368, 19.246], AMM: [31.723, 35.989], AUH: [24.427, 54.646], BBU: [44.496, 26.081], BJV: [37.244, 27.673], BLL: [55.747, 9.148], ESB: [40.115, 32.993], FMM: [47.989, 10.239], GHV: [45.702, 25.52], JED: [21.664, 39.174], KLX: [37.07, 22.028], MAH: [39.865, 4.224], MST: [50.916, 5.769], QSR: [40.62, 14.921], RMF: [25.556, 34.593], SPU: [43.536, 16.3], SPX: [30.11, 30.894], SSH: [27.979, 34.385], TGM: [46.533, 24.533], WRO: [51.105, 16.899], IAS: [47.177, 27.617], TSR: [45.81, 21.32], AOK: [35.421, 27.147], POZ: [52.414, 16.829], LUX: [49.631, 6.209], TIV: [42.404, 18.726], VST: [59.589, 16.631], ZAG: [45.733, 16.062], FRA: [50.049, 8.574], NRN: [51.599, 6.15], HHN: [49.948, 7.264], ZRH: [47.451, 8.562], NYO: [58.784, 16.923], LHR: [51.47, -0.454], INN: [47.257, 11.351], HAJ: [52.459, 9.695], TRF: [59.178, 10.252], TBS: [41.674, 44.959], XFW: [53.538, 9.823], ADJ: [31.975, 35.983], KWI: [29.24, 47.971], DWC: [24.893, 55.163], FLR: [43.802, 11.202], LBC: [53.805, 10.701], GNB: [45.36, 5.332], MUC: [48.353, 11.79], BEG: [44.82, 20.307], CMN: [33.367, -7.587], RTM: [51.949, 4.434], TUN: [36.848, 10.217], BMA: [59.356, 17.946], LCY: [51.504, 0.049] };
const MP = { id: "", den: "", z: 1, pos: null, vyb: "" };
const MPIK = { obed: IK.jedlo, spim: IK.dom, smer: '<path d="M12 20V5M6 11l6-6 6 6"/>' };
/* Body programu. v = { start(d): miesto spania alebo centrum, letiska: [tam, späť], obedy(d): [miesto obeda, …], mesta: [mesto, …] }.
   Pamiatky sa číslujú priebežne cez celý výlet, aby číslo platilo len pre jednu. Číslo sa zapíše aj do programu (b.c). */
function bodyProgramu(PL, v) {
  let c = 0; const von = [], bez = [];
  PL.forEach((d, i) => {
    const m = d.m || v.mesta[0], s = v.start(d), ob = [...(v.obedy?.(d) || [])], y = s.y ?? s.lat, x = s.x ?? s.lon;
    if (!von.some(q => q.typ === "spim" && q.m === m)) von.push({ typ: "spim", id: "h" + m, m, y, x, n: s.n || "", dni: [] });
    von.find(q => q.typ === "spim" && q.m === m).dni.push(i);
    for (const b of d.body) {
      if (b.obed) { const j = b.j || ob.shift(); if (j?.y != null && j.x != null) von.push({ typ: "obed", id: "o" + i, m, i, y: j.y, x: j.x, n: j.n, od: b.od }); continue; }
      const p = b.p; b.c = ++c; b.den = i; if (p.y == null || p.x == null) { bez.push({ c, n: p.n, p, i, m }); continue; } von.push({ typ: "pam", id: "p" + c, c, m, i, y: p.y, x: p.x, n: p.n, p, od: b.od, do: b.do });
    }
  });
  const [t, s] = v.letiska || [], poz = k => LETSUR[k] && { y: LETSUR[k][0], x: LETSUR[k][1] };
  if (PL.length) for (const [k, i] of [[t, 0], [s, PL.length - 1]]) { const m = PL[i].m || v.mesta[0], q = von.find(b => b.typ === "let" && b.k === k && b.m === m); if (!poz(k)) continue; q ? q.dni.push(i) : von.push({ typ: "let", id: "l" + k + m, k, m, dni: [i], ...poz(k) }); }
  return { body: von, bez };
}
/* Rozostúpi značky, ktoré by sa prekrývali; r = najmenšia vzdialenosť stredov, W a H = rozmery mapky. */
function rozostup(B, r, W, H) {
  for (let k = 0; k < 80; k++) { let hyb = false; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; let dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy); if (d >= r) continue; if (d < 0.01) { dx = Math.cos(j); dy = Math.sin(j); d = 1; } const s = (r - Math.min(d, r)) / 2 + 0.2; a.px -= dx / d * s; a.py -= dy / d * s; b.px += dx / d * s; b.py += dy / d * s; hyb = true; }
    for (const b of B) { b.px = Math.min(W - 20, Math.max(20, b.px)); b.py = Math.min(H - 20, Math.max(20, b.py)); } if (!hyb) break; } return B;
}
function mapaProgramu(PL, v) {
  const id = v.id || "", w = el("section", "mprog"); if (!PL?.length) return w; const { body, bez } = bodyProgramu(PL, v), mesta = [...new Set(PL.map(d => d.m || v.mesta[0]))], farba = i => `var(--d${i % 7 + 1})`;
  if (MP.id !== id) Object.assign(MP, { id, den: "", z: 1, pos: null, vyb: "" });
  const vsetky = m => "m" + m; if (!(MP.den.startsWith("m") && mesta.includes(MP.den.slice(1))) && !PL[MP.den]) MP.den = vsetky(mesta[0]);
  const cipy = el("div", "cipy mpc"), o = el("div", "mo"), z = el("div", "mz"), dt = el("div", "mpd"), prep = k => () => { Object.assign(MP, { den: k, z: 1, pos: null, vyb: "" }); nakresli(); };
  const nazov = b => (b.typ === "spim" ? b.n || T("Centrum mesta") : b.typ === "let" ? T`Letisko ${b.k}` : b.p ? pn(b.p) : b.n);
  const nakresli = fokus => {
    const cely = MP.den.startsWith("m"), di = cely ? -1 : +MP.den, m = cely ? MP.den.slice(1) : PL[di].m || v.mesta[0], jeho = b => b.m === m && (cely || (b.dni ? b.dni.includes(di) : b.i === di)), V = body.filter(b => jeho(b) && !(cely && b.typ === "obed" && PL.length > 1)).map(b => ({ ...b }));
    /* prepínač dní */
    cipy.replaceChildren(); const cip = (k, t, i) => { const b = tlac("", prep(k)); if (i != null) { const f = el("i", "mpf"); f.style.background = farba(i); b.append(f); } b.append(el("span", "", t)); b.setAttribute("aria-pressed", MP.den === k); cipy.append(b); return b; };
    if (PL.length > 1) { for (const q of mesta) { cip(vsetky(q), mesta.length > 1 ? q : T("Všetky dni")); PL.forEach((d, i) => { if ((d.m || v.mesta[0]) === q) cip(String(i), den(d.d), i); }); } const a = cipy.querySelector("[aria-pressed=true]"); if (a && a.offsetParent) cipy.scrollLeft = a.offsetLeft - cipy.offsetLeft - 40; } cipy.hidden = PL.length < 2;
    /* mierka: blízke letisko sa zmestí, vzdialené je šípka na okraji */
    const W0 = Math.max(280, w.clientWidth || $("plan")?.clientWidth || 340), H0 = Math.round(Math.min(400, Math.max(300, W0 * 0.8))), W = W0 * MP.z, H = H0 * MP.z, st = V.find(b => b.typ === "spim"), kx = Math.cos(st.y * Math.PI / 180) * 111.32, X = b => b.x * kx, Y = b => b.y * 110.57, blizke = V.filter(b => b.typ !== "let");
    const ram = B => { const xs = B.map(X), ys = B.map(Y); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, s: Math.max(0.5, Math.max(...xs) - Math.min(...xs)) / (W0 - 120), v: Math.max(0.5, Math.max(...ys) - Math.min(...ys)) / (H0 - 90) }; };
    let R = ram(blizke); for (const l of V.filter(b => b.typ === "let")) { const q = ram([...blizke, l]); if (Math.max(q.s, q.v) <= Math.max(R.s, R.v) * 1.5) { R = q; blizke.push(l); } }
    const km1 = Math.max(R.s, R.v) / MP.z, px = b => W / 2 - 22 + (X(b) - R.x) / km1, py = b => H / 2 - (Y(b) - R.y) / km1;
    for (const b of V) { b.kx = b.px = px(b); b.ky = b.py = py(b); if (!blizke.includes(b)) { const a = b.px - W / 2, c = b.py - H / 2, t = Math.min((W / 2 - 42) / Math.abs(a || 1e-9), (H / 2 - 24) / Math.abs(c || 1e-9)); b.kx = b.px = W / 2 + a * t; b.ky = b.py = H / 2 + c * t; if (MP.z === 1 && b.px > W - 100 && b.py < 135) b.ky = b.py = 140; b.okraj = true; b.uhol = Math.atan2(a, -c) * 180 / Math.PI; } }
    /* v prehľade celého výletu sú značky menšie a bez obedov */ const male = cely && V.length > 12 && MP.z < 3; rozostup(V, male ? 25 : 34, W, H);
    const pl = el("div", "mv" + (male ? " male" : "")); pl.style.width = W + "px"; pl.style.height = H + "px"; let svg = "";
    /* trasa dňa: farba aj druh čiary podľa dňa, body v poradí návštevy */
    PL.forEach((d, i) => { if ((d.m || v.mesta[0]) !== m || (!cely && i !== di)) return; const t = [st, ...V.filter(b => b.i === i)]; if (t.length > 1) svg += `<polyline points="${t.map(b => `${b.px.toFixed(1)},${b.py.toFixed(1)}`).join(" ")}" style="stroke:${farba(i)}" stroke-dasharray="${["none", "9 5", "2 5", "14 4 2 4"][i % 4]}"/>`; });
    for (const b of V) if (Math.hypot(b.px - b.kx, b.py - b.ky) > 9) svg += `<path class="mpv" d="M${b.kx.toFixed(1)} ${b.ky.toFixed(1)}L${b.px.toFixed(1)} ${b.py.toFixed(1)}"/><circle cx="${b.kx.toFixed(1)}" cy="${b.ky.toFixed(1)}" r="2.5"/>`;
    pl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>`;
    const obs = V.map(b => [b.px, b.py, b.okraj ? 38 : 16, 16]); obs.push([W - 36, 60, 30, 58]);
    for (const b of V) {
      const vyb = MP.vyb === b.id, e = tlac("", () => { MP.vyb = vyb ? "" : b.id; nakresli(true); }, "pin mpb " + b.typ + (vyb ? " vyb" : ""));
      if (b.typ === "pam") e.append(String(b.c)); else { const q = el("span", "ik"); q.innerHTML = `<svg viewBox="0 0 24 24">${b.typ === "let" ? (b.okraj ? MPIK.smer : IK.let) : MPIK[b.typ]}</svg>`; if (b.okraj) q.style.transform = `rotate(${Math.round(b.uhol)}deg)`; e.append(q); if (b.typ === "let") e.append(b.k); }
      if (b.i != null) e.style.setProperty("--f", farba(b.i)); e.style.left = b.px + "px"; e.style.top = b.py + "px"; e.dataset.b = b.id; e.setAttribute("aria-pressed", vyb);
      e.setAttribute("aria-label", b.typ === "pam" ? `${b.c}. ${nazov(b)}, ${den(PL[b.i].d)}, ${J.cas(b.od)}` : b.typ === "obed" ? T`Obed: ${b.n}` : nazov(b)); pl.append(e); if (vyb && fokus) setTimeout(() => e.focus({ preventScroll: true }));
    }
    /* názvy len tam, kde je voľné miesto */
    for (const b of V.filter(b => b.typ === "pam").sort((a, b) => (b.id === MP.vyb) - (a.id === MP.vyb) || b.p.z - a.p.z)) { const n = nazov(b), t = n.length > 18 ? n.slice(0, 17).trim() + "…" : n, s = t.length * 3.4 + 3; for (const [x, y] of [[b.px + 19 + s, b.py], [b.px - 19 - s, b.py], [b.px, b.py + 25], [b.px, b.py - 25]]) { if (x < s + 2 || x > W - s - 2 || y < 9 || y > H - 9 || obs.some(q => Math.abs(q[0] - x) < q[2] + s && Math.abs(q[1] - y) < q[3] + 8)) continue; const e = el("span", "mpn", t); e.style.left = x + "px"; e.style.top = y + "px"; pl.append(e); obs.push([x, y, s, 8]); break; } }
    /* mierka v rohu */
    const uk = [0.1, 0.2, 0.5, 1, 2, 5, 10].filter(k => k / km1 <= 110).at(-1) || 0.1, mier = el("div", "mpm", uk < 1 ? `${uk * 1000} m` : `${uk} km`); mier.style.width = uk / km1 + "px";
    /* platí bod najbližší k prstu */
    pl.addEventListener("click", e => { if (!e.detail) return; let naj = null, dl = 30; for (const b of pl.querySelectorAll(".pin")) { const q = b.getBoundingClientRect(), t = Math.hypot((q.left + q.right) / 2 - e.clientX, (q.top + q.bottom) / 2 - e.clientY); if (t < dl) { dl = t; naj = b; } } e.stopPropagation(); if (naj) naj.onclick(); else if (MP.vyb) { MP.vyb = ""; nakresli(); } }, true);
    const zapis = () => { MP.pos = [(o.scrollLeft + o.clientWidth / 2) / W, (o.scrollTop + o.clientHeight / 2) / H]; }, zm = f => { const q = V.find(b => b.id === MP.vyb && !b.okraj); if (q) MP.pos = [q.kx / W, q.ky / H]; else zapis(); MP.z = Math.min(12, Math.max(1, MP.z * f)); nakresli(); };
    const pl1 = kruh("plus", T("Priblížiť"), () => zm(1.7)), mi = kruh("minus", T("Oddialiť"), () => zm(1 / 1.7)); pl1.disabled = MP.z >= 12; mi.disabled = MP.z <= 1; z.replaceChildren(pl1, mi);
    const s = MP.pos || [0.5, 0.5]; o.onscroll = null; o.style.height = H0 + "px"; o.replaceChildren(pl); o.scrollLeft = s[0] * W - o.clientWidth / 2; o.scrollTop = s[1] * H - o.clientHeight / 2; o.onscroll = zapis;
    const ob = w.querySelector(".mpo"); ob.querySelector(".mpm")?.remove(); ob.append(mier);
    /* podrobnosti */
    const b = V.find(q => q.id === MP.vyb); dt.replaceChildren();
    if (b) {
      const k = el("div", "kup"), info1 = b.typ === "pam" ? `${b.c}. · ${den(PL[b.i].d)}, ${J.cas(b.od)} – ${J.cas(b.do)}` : b.typ === "obed" ? `${T("Obed")} · ${den(PL[b.i].d)}, ${J.cas(b.od)}` : b.typ === "let" ? T`${kmt(J.km(st, b))} vzdušnou čiarou` : st.n ? T("Tu spíte") : T("Odtiaľto rátame cestu");
      dt.append(el("h3", "", nazov(b)), el("p", "meta", info1)); if (b.p && window.TIPY && typeof tipRiadok === "function") { const t = tipRiadok(b.p); if (t) dt.append(t); }
      k.append(navigovat(b.typ === "let" ? b.k : { y: b.y, x: b.x, n: nazov(b) }, b.typ === "let" ? "transit" : "walking")); dt.append(k);
    } else dt.append(el("p", "meta", !cely && !PL[di].body.length ? T("Na pamiatky nezostáva čas.") : T("Čísla sú poradie návštev. Ťuknite na bod.")));
    const B = bez.filter(q => q.m === m && (cely || q.i === di)); if (B.length) dt.append(el("p", "meta", T`Bez polohy na mape: ${B.map(q => `${q.c}. ${pn(q.p)}`).join(", ")}`));
  };
  const obal = el("div", "mpo"); obal.append(o, z); w.append(el("h2", "", T("Mapa programu")), cipy, obal, dt); nakresli();
  let sir = 0; new ResizeObserver(() => { if (w.isConnected && w.clientWidth && w.clientWidth !== sir) { sir = w.clientWidth; nakresli(); } }).observe(w); return w;
}
/* Údaje pre mapu z otvoreného výletu. Obedy vyberá rovnako ako zoznam dní. */
function mapaVyletu(PL, x, m2, M, M2, h, h2) {
  const MD = d => (m2 && d.m === m2 ? M2 : M), start = d => (MD(d) === M2 && m2 ? h2 || M2.c : x.noci && h ? h : M.c), jeme = new Set(), O = new Map();
  for (const d of PL) { let tu = start(d); const l = []; for (const b of d.body) if (b.obed) { const q = b.j || najblizsie(MD(d), tu, jeme)[0]; if (q) jeme.add(q.n); l.push(q); } else if (b.p.y != null) tu = b.p; O.set(d, l); }
  return mapaProgramu(PL, { id: idV(x), mesta: [x.m, m2].filter(Boolean), letiska: [x.t.k, x.s.z], start, obedy: d => O.get(d) });
}
