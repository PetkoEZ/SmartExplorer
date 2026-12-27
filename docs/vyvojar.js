"use strict";
/* Oznámenia pre všetkých, podpora a režim vývojára. Práva stráži databáza (firebase/firestore.rules), appka len ukazuje, čo smie. */
let OZN = [], oznKedy = 0, OZNV = [], POD = null, podNove = false, VY = { zal: "ozn", sk: "", en: "", typ: "info", dni: "7", odp: "", chyba: "", vlakna: null, chyby: null, kto: "" }, podText = "", tukov = 0, spravcaOver = "";
try { const y = JSON.parse(localStorage.getItem("letenky-oznamy")), v = JSON.parse(localStorage.getItem("letenky-oznamy-videne")); if (Array.isArray(y)) OZN = y.filter(o => o && typeof o.id === "string" && typeof o.sk === "string"); if (Array.isArray(v)) OZNV = v; } catch {}
const platneOzn = l => (Array.isArray(l) ? l : []).filter(o => o && typeof o.id === "string" && o.id.length < 40 && typeof o.sk === "string" && !isNaN(Date.parse(o.do))).slice(0, 10).map(o => ({ id: o.id, typ: o.typ === "pozor" ? "pozor" : "info", sk: o.sk.slice(0, 600), en: String(o.en || "").slice(0, 600), do: o.do }));
async function nacitajOzn() {
  if (!UK.projekt || Date.now() - oznKedy < 15 * 6e4) return; oznKedy = Date.now();
  try { const r = await fetch(UF + "/verejne/oznamenia", { signal: AbortSignal.timeout(15000) }); if (!r.ok && r.status !== 404) return; OZN = r.ok ? platneOzn(JSON.parse((await r.json()).fields.j.stringValue)) : []; try { localStorage.setItem("letenky-oznamy", JSON.stringify(OZN)); } catch {} oznamy(); } catch {}
}
const videne = id => { OZNV = [...OZNV.filter(y => y !== id), id].slice(-60); try { localStorage.setItem("letenky-oznamy-videne", JSON.stringify(OZNV)); } catch {} oznamy(); };
function oznamy() {
  const w = $("oznamy"), V = window.VERZIA, O = [], karta0 = (id, typ, f) => { const k = el("section", "oznam" + (typ === "pozor" ? " pozor" : "")); f(k); k.append(kruh("x", T("Zavrieť oznámenie"), () => videne(id))); O.push(k); };
  if (S.typ !== "plan") {
    for (const o of OZN) if (Date.parse(o.do) > Date.now() && !OZNV.includes(o.id)) karta0(o.id, o.typ, k => k.append(el("p", "", (JAZ === "en" && o.en) || o.sk)));
    if (podNove) { const k = el("section", "oznam"); k.append(tlac(T("Podpora vám odpovedala"), podporaPanel, "", "dvaja")); O.push(k); }
    let bol = "1"; try { bol = localStorage.getItem("letenky-bol"); } catch {}
    if (bol && !OZNV.includes("v" + V.c)) karta0("v" + V.c, "info", k => k.append(el("b", "", T`Nová verzia ${V.c}`), tlac(T("Čo je nové"), () => { videne("v" + V.c); verziaPanel(); }, "odkazb")));
    else if (!bol) { try { localStorage.setItem("letenky-bol", "1"); } catch {} OZNV.push("v" + V.c); videneTicho(); }
  }
  w.replaceChildren(...O);
}
const videneTicho = () => { try { localStorage.setItem("letenky-oznamy-videne", JSON.stringify(OZNV)); } catch {} };
const sukromie = () => { const p = el("p", "meta"); if (window.OBCHOD) { p.append(tlac(T("Ochrana súkromia"), () => window.OBCHOD.oAppke()[0].querySelector("button").click(), "odkazb")); return p; } const a = el("a", "", T("Ochrana súkromia")); a.href = "sukromie.html" + (JAZ === "en" ? "#en" : ""); a.target = "_blank"; p.append(a); return p; };
const verziaText = () => `${T("Verzia")} ${window.VERZIA.c}`;
function verziaPanel() { panel(T("Čo je nové"), () => { const V = window.VERZIA, u = el("ul"); for (const t of V[JAZ] || V.sk) u.append(el("li", "", t)); return [el("p", "meta", `${verziaText()} · ${datum(V.dna)}`), u]; }); }
/* ---------- podpora ---------- */
const podVlakno = d => { let v = []; try { v = JSON.parse(d.j); } catch {} return (Array.isArray(v) ? v : []).filter(y => y && typeof y.t === "string").slice(-60).map(y => ({ v: y.v ? 1 : 0, t: y.t.slice(0, 2000), k: String(y.k) })); };
const sprava = (y, moja) => { const d = el("div", "sprava" + (moja ? " ja" : "")); d.append(y.t, el("small", "", kedyText(y.k))); return d; };
async function podNacitaj() { if (!UC) return; const uid = UC.uid, d = await ucDoc("/podpora/" + uid); if (UC?.uid !== uid) return; POD = d ? { cas: d.cas, v: podVlakno(d) } : { v: [] }; const n = POD.v.filter(y => y.v).length; podNove = n > +(localStorage.getItem("letenky-podpora-" + uid) || 0); }
const podPrecitane = () => { podNove = false; try { localStorage.setItem("letenky-podpora-" + UC.uid, String(POD.v.filter(y => y.v).length)); } catch {} oznamy(); };
const podInfo = () => [verziaText(), JAZ, (S.letiska || J.PREDVOLENE).join("+"), window.OBCHOD ? "App Store" : navigator.standalone ? T("web na ploche") : "web", navigator.userAgent.slice(0, 160)].join(" | ");
function podporaPanel() {
  POD = null; const f = () => {
    if (!UC) { const m = VYVMAIL, a = el("a", "", m || ""); a.href = "mailto:" + m; a.target = "_blank"; return [el("p", "", T("Na podporu si najprv vytvorte účet, aby sme vám vedeli odpovedať.")), a]; }
    if (!POD) return [el("p", "nic", T("Načítavam…"))];
    if (POD.chyba) return [el("p", "chyba", POD.chyba)];
    const O = POD.v.map(y => sprava(y, !y.v)), g = el("form", "ucf"), t = el("textarea"), b = el("button", "hl", T("Odoslať")); b.type = "submit"; t.required = true; t.maxLength = 2000; t.placeholder = T("Čo nefunguje alebo čo vám chýba?"); t.setAttribute("aria-label", t.placeholder); t.value = podText; t.oninput = () => { podText = t.value; }; g.append(t, b);
    if (VY.chybaP) g.append(el("p", "chyba", VY.chybaP));
    g.onsubmit = async e => { e.preventDefault(); if (!podText.trim()) return; b.disabled = true; VY.chybaP = ""; try { await podNacitaj(); const v = [...POD.v, { v: 0, t: podText.trim(), k: new Date().toISOString() }].slice(-60); await ucDb(":commit", { method: "POST", body: JSON.stringify({ writes: [{ update: { name: `${UD}/podpora/${UC.uid}`, fields: { j: { stringValue: JSON.stringify(v) }, stav: { stringValue: "nove" }, mail: { stringValue: UC.email }, info: { stringValue: podInfo() } } }, currentDocument: POD.cas ? { updateTime: POD.cas } : { exists: false } }] }) }); podText = ""; await podNacitaj(); podPrecitane(); } catch (x) { VY.chybaP = x.message; } if ($("panel").open) panel(T("Podpora"), f); };
    return [...(O.length ? O : [el("p", "", T("Napíšte nám, odpoveď nájdete tu."))]), g, el("p", "meta", T("So správou pošleme aj váš e-mail, verziu appky, letiská a typ prehliadača."))];
  };
  panel(T("Podpora"), f); if (UC) podNacitaj().then(podPrecitane, e => { POD = { chyba: e.message }; }).finally(() => { if ($("panel").open && PANEL === f) panel(T("Podpora"), f); });
}
function podporaKarty() {
  const O = [], r = (i, t, f) => { const b = tlac("", f, "karta dnk"), s = el("span"); s.append(el("b", "", t)); b.append(ik(i), s, ik("dalej")); return b; };
  if (UK.projekt) O.push(r("dvaja", T("Podpora"), podporaPanel)); if (window.OBCHOD) {} else if (UC?.spr) O.push(r("filt", T("Režim vývojára"), vyvojarPanel)); else if (UC?.email === VYVMAIL) O.push(vyvKarta()); if (typeof plTreba === "function" && plTreba()) O.push(r("plus", T("Pridať na plochu"), plocha)); O.push(r("info", T("Ako to funguje"), navod), r("zoz", T("Odkiaľ sú údaje"), zdrojePanel));
  const v = tlac(verziaText(), () => { if (++tukov >= 7) { tukov = 0; if (UC && !UC.spr && !window.OBCHOD) return spravcaPanel(); } clearTimeout(tukCas); tukCas = setTimeout(() => { if (tukov && tukov < 3) verziaPanel(); tukov = 0; }, 600); }, "odkazb"); v.style.cssText = "display:block;margin:8px auto 0;color:var(--m)"; O.push(v); { const s = sukromie(); s.style.textAlign = "center"; O.push(s); } return O;
}
let tukCas = 0;
/* ---------- režim vývojára ---------- */
/* Účet majiteľa appky je vývojár automaticky, ale až po potvrdení e-mailu, inak by sa zaň mohol vydávať ktokoľvek. To isté stráži databáza. */
const VYVMAIL = "peter.horvath258@gmail.com"; let vyvPov = "";
const overeny = t => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email_verified === true; } catch { return false; } };
async function vyvSam(uc) { if (uc.email !== VYVMAIL || !overeny(await ucToken(true)) || UC !== uc) return false; await ucDb("/spravcovia/" + uc.uid, { method: "PATCH", body: ucPolia({ dokaz: "e-mail" }) }); return true; }
function vyvKarta() { const k = el("section", "karta"), b = tlac(T("Poslať potvrdzovací e-mail"), async () => { b.disabled = true; try { await ucAuth("sendOobCode", { requestType: "VERIFY_EMAIL", idToken: await ucToken() }); vyvPov = T("Poslané. Ťuknite na odkaz v e-maile a potom na Už som potvrdil."); } catch (e) { vyvPov = e.message; } kresli(); }), a = tlac(T("Už som potvrdil"), async () => { a.disabled = true; spravcaOver = ""; vyvPov = ""; await spravcaNacitaj(); if (!UC?.spr) vyvPov = vyvPov || T("E-mail ešte nie je potvrdený."); kresli(); }, "hl"), w = el("div", "kup"); w.append(b, a); k.append(el("h3", "", T("Režim vývojára")), el("p", "meta", vyvPov || T("Potvrďte svoj e-mail a režim vývojára sa zapne sám.")), w); return k; }
async function spravcaNacitaj() { if (window.OBCHOD || !UC || spravcaOver === UC.uid) return; const uc = UC; spravcaOver = uc.uid; try { let d = await ucDoc("/spravcovia/" + uc.uid); if (!d) d = await vyvSam(uc); if (UC === uc && !!d !== !!uc.spr) { uc.spr = d ? 1 : 0; ucUloz(); if (D) { stav(); kresli(); } } } catch (e) { spravcaOver = ""; if (uc.email === VYVMAIL) vyvPov = e.kod === 403 ? T("Databáza zatiaľ tento účet ako vývojára nepozná.") : e.message; } }
function spravcaPanel() { let kod = "", ch = ""; const f = () => { const g = el("form", "ucf"), i = el("input", "odkaz"), b = el("button", "hl", T("Zapnúť")); b.type = "submit"; i.placeholder = T("Kód vývojára"); i.autocapitalize = "none"; i.autocomplete = "off"; i.setAttribute("aria-label", i.placeholder); i.value = kod; i.oninput = () => { kod = i.value; }; g.append(i, b); if (ch) g.append(el("p", "chyba", ch)); g.onsubmit = async e => { e.preventDefault(); b.disabled = true; try { await ucDb("/spravcovia/" + UC.uid, { method: "PATCH", body: ucPolia({ dokaz: kod.trim().toLowerCase() }) }); UC.spr = 1; ucUloz(); kresli(); return vyvojarPanel(); } catch (x) { ch = x.kod === 403 ? T("Kód nie je správny.") : x.message; panel(T("Režim vývojára"), f); } }; return [g]; }; panel(T("Režim vývojára"), f); }
const vyObnov = () => { if ($("panel").open) panel(T("Režim vývojára"), vyObsah); };
async function vyAkcia(f) { VY.chyba = ""; try { await f(); } catch (e) { VY.chyba = e.kod === 403 ? T("Na toto nemáte právo.") : e.message; } vyObnov(); }
const vyNacitajVlakna = () => vyAkcia(async () => { const d = await ucDb("/podpora?pageSize=100"); VY.vlakna = (d.documents || []).map(x => { const p = Object.fromEntries(Object.entries(x.fields || {}).map(([k, v]) => [k, v.stringValue ?? ""])); return { id: x.name.split("/").pop(), cas: x.updateTime, stav: p.stav, mail: p.mail, info: p.info, v: podVlakno(p) }; }).sort((a, b) => (b.stav === "nove") - (a.stav === "nove") || (a.cas < b.cas ? 1 : -1)); });
const oznUloz = l => ucDb("/verejne/oznamenia", { method: "PATCH", body: ucPolia({ j: JSON.stringify(l) }) });
/* Pred každou zmenou načíta živý stav, aby sa neprepísalo oznámenie z iného zariadenia. */
const oznZive = async () => { const d = await ucDoc("/verejne/oznamenia"); try { return d ? platneOzn(JSON.parse(d.j)).filter(o => Date.parse(o.do) > Date.now()) : []; } catch { return []; } };
function vyvojarPanel() { VY.vlakna = VY.chyby = null; VY.kto = ""; panel(T("Režim vývojára"), vyObsah); vyNacitajVlakna().then(vyNacitajChyby); }
/* Chyby z telefónov ľudí (docs/chyby.js), rovnaké spolu, najnovšie hore. */
const vyNacitajChyby = async () => { try { const d = await ucDb("/chyby?pageSize=300"), M = new Map(); for (const x of d.documents || []) { const p = Object.fromEntries(Object.entries(x.fields || {}).map(([k, v]) => [k, String(v.stringValue ?? "").slice(0, 300)])), k = [p.v, p.t, p.kde].join("|"), q = M.get(k) || { ...p, S: new Set(), O: new Set(), ids: [] }; q.S.add(p.s); q.O.add(p.o); q.ids.push(x.name.split("/").pop()); if (p.d > q.d) q.d = p.d; M.set(k, q); } VY.chyby = [...M.values()].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.ids.length - a.ids.length)); VY.chybyZle = ""; } catch (e) { VY.chyby = []; VY.chybyZle = e.kod === 403 ? T("Databáza hlásenie chýb zatiaľ nepozná.") : e.message; } vyObnov(); };
const vyZmazChyby = l => vyAkcia(async () => { try { for (const y of l) for (const id of y.ids) await ucDb("/chyby/" + id, { method: "DELETE" }); } finally { await vyNacitajChyby(); } });
function vyObsah() {
  const O = [], sg = el("div", "seg"), nove = (VY.vlakna || []).filter(y => y.stav === "nove").length; for (const [k, t] of [["ozn", T("Oznámenia")], ["pod", T("Podpora") + (nove ? ` (${nove})` : "")], ["chy", T("Chyby") + (VY.chyby?.length ? ` (${VY.chyby.length})` : "")], ["stav", T("Stav")]]) { const b = tlac(t, () => { VY.zal = k; VY.kto = ""; VY.chyba = ""; vyObnov(); }); b.setAttribute("aria-pressed", VY.zal === k); sg.append(b); } sg.style.marginBottom = "16px"; O.push(sg);
  if (VY.chyba) O.push(el("p", "chyba", VY.chyba));
  if (VY.zal === "ozn") {
    const g = el("form", "ucf"), b = el("button", "hl", T("Zverejniť všetkým")), pole = (k, t, req) => { const l = el("label", "pole"), i = el("textarea"); i.value = VY[k]; i.maxLength = 600; i.required = req; i.oninput = () => { VY[k] = i.value; }; l.append(el("span", "n", t), i); return l; }, vyb = (k, t, m) => { const l = el("label", "pole"), q = el("select"); for (const [h, n] of m) { const o = el("option", "", n); o.value = h; q.append(o); } q.value = VY[k]; q.onchange = () => { VY[k] = q.value; }; l.append(el("span", "n", t), q); return l; }, dv = el("div", "dva"); b.type = "submit";
    dv.append(vyb("typ", T("Druh"), [["info", T("Správa")], ["pozor", T("Výstraha")]]), vyb("dni", T("Zobrazovať"), [["1", T("1 deň")], ["3", T("3 dni")], ["7", T("7 dní")], ["30", T("30 dní")]])); g.append(pole("sk", T("Text po slovensky"), true), pole("en", T("Text po anglicky (nepovinné)"), false), dv, b);
    g.onsubmit = e => { e.preventDefault(); if (!VY.sk.trim()) return; b.disabled = true; vyAkcia(async () => { const l = [{ id: ucHex(crypto.getRandomValues(new Uint8Array(6))), typ: VY.typ, sk: VY.sk.trim(), en: VY.en.trim(), do: new Date(Date.now() + VY.dni * 864e5).toISOString() }, ...await oznZive()].slice(0, 10); await oznUloz(l); OZN = l; VY.sk = VY.en = ""; oznamy(); }); }; O.push(g);
    O.push(el("h3", "", T("Zverejnené"))); const z = OZN.filter(o => Date.parse(o.do) > Date.now()); if (!z.length) O.push(el("p", "meta", T("Nič")));
    for (const o of z) { const k = el("div", "oznam" + (o.typ === "pozor" ? " pozor" : "")); k.append(el("p", "", o.sk), el("small", "", T`do ${datum(o.do)}`), kruh("x", T("Stiahnuť oznámenie"), () => vyAkcia(async () => { const l = (await oznZive()).filter(y => y.id !== o.id); await oznUloz(l); OZN = l; oznamy(); }))); O.push(k); }
  } else if (VY.zal === "pod") {
    const v = VY.vlakna?.find(y => y.id === VY.kto);
    if (!VY.vlakna) O.push(el("p", "nic", T("Načítavam…")));
    else if (v) {
      const g = el("form", "ucf"), i = el("textarea"), b = el("button", "hl", T("Odpovedať")); b.type = "submit"; i.required = true; i.maxLength = 2000; i.value = VY.odp; i.setAttribute("aria-label", T("Odpoveď")); i.oninput = () => { VY.odp = i.value; }; g.append(i, b);
      const pis = (stav, vl) => ucDb(":commit", { method: "POST", body: JSON.stringify({ writes: [{ update: { name: `${UD}/podpora/${v.id}`, fields: { j: { stringValue: JSON.stringify(vl) }, stav: { stringValue: stav } } }, updateMask: { fieldPaths: ["j", "stav"] }, currentDocument: { updateTime: v.cas } }] }) }).catch(e => { if ([400, 409].includes(e.kod)) throw new Error(T("Medzitým prišla nová správa, pozrite si ju.")); throw e; });
      const urob = (stav, vl) => vyAkcia(async () => { try { await pis(stav, vl); VY.odp = ""; } finally { await vyNacitajVlakna(); } });
      g.onsubmit = e => { e.preventDefault(); if (!VY.odp.trim()) return; b.disabled = true; urob("odpovedane", [...v.v, { v: 1, t: VY.odp.trim(), k: new Date().toISOString() }].slice(-60)); };
      const w = el("div", "kup"); w.append(tlac(T("Späť"), () => { VY.kto = ""; VY.odp = ""; vyObnov(); }, "", "spat")); if (v.stav === "nove") w.append(tlac(T("Netreba odpovedať"), () => urob("zatvorene", v.v), "", "ok"));
      O.push(el("h3", "", v.mail || "?"), el("p", "meta", v.info || ""), ...v.v.map(y => sprava(y, !!y.v)), g, w);
    } else { if (!VY.vlakna.length) O.push(el("p", "nic", T("Zatiaľ nikto nenapísal."))); for (const y of VY.vlakna) { const b = tlac("", () => { VY.kto = y.id; VY.odp = ""; vyObnov(); }, "karta dnk"), s = el("span"); s.append(el("b", "", y.mail || "?"), el("small", "", `${y.stav === "nove" ? T("nová správa") : y.stav === "zatvorene" ? T("uzavreté") : T("odpovedané")} · ${(y.v.at(-1)?.t || "").slice(0, 60)}`)); b.append(ik(y.stav === "nove" ? "zvon" : "ok"), s, ik("dalej")); O.push(b); } O.push(tlac(T("Obnoviť"), vyNacitajVlakna, "", "znova")); }
  } else if (VY.zal === "chy") {
    if (!VY.chyby) O.push(el("p", "nic", T("Načítavam…"))); else if (VY.chybyZle) O.push(el("p", "chyba", VY.chybyZle)); else if (!VY.chyby.length) O.push(el("p", "nic", T("Zatiaľ žiadne hlásené chyby.")));
    for (const y of VY.chyby || []) { const k = el("div", "oznam pozor"); k.append(el("p", "", y.t), el("small", "", [y.kde, `${T("Verzia")} ${y.v}`, [...y.S].join(" · "), [...y.O].join(", "), datum(y.d) + (y.ids.length > 1 ? ` · ${y.ids.length}×` : "")].join("\n")), kruh("ok", T("Vybavené, zmazať"), () => vyZmazChyby([y]))); k.querySelector("small").style.whiteSpace = "pre-line"; O.push(k); }
    const w = el("div", "kup"); w.append(tlac(T("Obnoviť"), vyNacitajChyby, "", "znova")); O.push(w);
  } else {
    O.push(el("p", "", verziaText())); if (D) { for (const z of zdroje()) O.push(riadok(z.n, z.f === "g" ? "✓" : z.f === "o" ? T("staršie") : T("chýba")), el("p", "meta", [z.t, z.p].filter(Boolean).join(" · ")));
      const n = {}, a = {}; for (const l of VSETKO.lety) { if (J.DOMACE[l.z]) n[l.z] = (n[l.z] || 0) + 1; a[l.a] = (a[l.a] || 0) + 1; } O.push(el("h3", "", T("Odlety podľa letiska"))); for (const k of Object.keys(J.DOMACE)) O.push(riadok(`${J.mn(J.DOMACE[k].n)} (${k})`, String(n[k] || 0))); O.push(el("h3", "", T("Lety podľa aerolínie"))); for (const [k, c] of Object.entries(a).sort((x, y) => y[1] - x[1])) O.push(riadok(AERO[k] || k, String(c))); }
    O.push(ext(T("Behy servera na GitHube"), "https://github.com/PetkoEZ/SmartExplorer/actions", "trasa"));
  }
  return O;
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) nacitajOzn(); });
/* Po štarte appky: oznámenia hneď, odpoveď podpory a práva až s účtom. */
function vyStart() { nacitajOzn(); if (UC) { spravcaNacitaj(); podNacitaj().then(oznamy).catch(() => {}); } }
