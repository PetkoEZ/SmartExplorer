"use strict";
/* Účet (e-mail a heslo) a priateľ cez Firebase, bez knižníc. Výlety, výdavky a navštívené mestá sa ukladajú do záznamu majiteľa,
   priateľ ho môže len čítať. Obe zariadenia si zmeny zlúčia (J.zluc). Appka funguje aj bez účtu. */
const UK = window.UCET || {}, UA = (UK.auth || "https://identitytoolkit.googleapis.com") + "/v1/accounts:", UT = (UK.token || "https://securetoken.googleapis.com") + "/v1/token", UD = `projects/${UK.projekt}/databases/(default)/documents`, UF = (UK.data || "https://firestore.googleapis.com") + "/v1/" + UD;
let UC = null, ucTok = null, ucCas = 0, ucAplikujem = false, ucBezi = false, ucEste = false, ucSpr = "", ucForm = { rezim: "novy", email: "", heslo: "", komu: "", zmaz: false }, ucChyba = "", ucPoz = null, ucVloz = false;
try { ucPoz = JSON.parse(localStorage.getItem("letenky-pozvanka") || "null"); } catch {}
const ucNastPoz = p => { ucPoz = p; try { p ? localStorage.setItem("letenky-pozvanka", JSON.stringify(p)) : localStorage.removeItem("letenky-pozvanka"); } catch {} };
/* Pozvánka z odkazu alebo vloženého textu: id pozývajúceho a tajný kód. */
function pozvanka(t) { const m = String(t).match(/([\w-]{20,40})\.([\w-]{22})\s*$/); if (!m) return false; ucNastPoz({ id: m[1], kod: m[2] }); ucOtv = true; ucChyba = ""; return true; }
try { UC = JSON.parse(localStorage.getItem("letenky-ucet") || "null"); if (UC && !UC.uid) UC = null; } catch {}
const ucHex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
/* V iPhone appke je prihlasovací token v Kľúčenke, nie v úložisku webu. Kým sa tam neuloží, ostáva tu, aby sa človek neodhlásil. */
let ucTrez = ""; const ucKlucenka = () => window.OBCHOD?.telefon();
const ucUloz = () => {
  try { UC ? localStorage.setItem("letenky-ucet", JSON.stringify(UC.rt && UC.rt === ucTrez ? { ...UC, rt: "" } : UC)) : localStorage.removeItem("letenky-ucet"); } catch {}
  const K = ucKlucenka(); if (!K) return; if (!UC) { ucTrez = ""; K.klucZmaz().catch(() => {}); return; }
  const rt = UC.rt; if (rt && rt !== ucTrez) K.klucUloz({ hodnota: rt }).then(() => { if (UC?.rt === rt && ucTrez !== rt) { ucTrez = rt; ucUloz(); } }, () => {});
};
/* Kto platil: "uid" = ten človek, "!uid" = ten druhý. */
const ucKto = t => (t === UC.uid || (String(t)[0] === "!" && t !== "!" + UC.uid) ? "ja" : "druha");
const CHYBY = { EMAIL_EXISTS: T("Tento e-mail už účet má. Prihláste sa."), INVALID_LOGIN_CREDENTIALS: T("Nesprávny e-mail alebo heslo."), INVALID_PASSWORD: T("Nesprávny e-mail alebo heslo."), EMAIL_NOT_FOUND: T("Nesprávny e-mail alebo heslo."), WEAK_PASSWORD: T("Heslo musí mať aspoň 6 znakov."), PASSWORD_DOES_NOT_MEET_REQUIREMENTS: T("Heslo je príliš slabé."), INVALID_EMAIL: T("Skontrolujte e-mail."), MISSING_PASSWORD: T("Zadajte heslo."), TOO_MANY_ATTEMPTS_TRY_LATER: T("Priveľa pokusov, skúste neskôr."), USER_DISABLED: T("Účet je zablokovaný.") };
async function ucHttp(u, o = {}) { let r; try { r = await fetch(u, { ...o, signal: AbortSignal.timeout(15000) }); } catch { throw Object.assign(new Error(T("Bez spojenia, skúste neskôr.")), { siet: 1 }); } const d = await r.json().catch(() => ({})); if (!r.ok) { const k = String((Array.isArray(d) ? d[0] : d)?.error?.message || "").split(" ")[0]; throw Object.assign(new Error(CHYBY[k] || T("Nepodarilo sa, skúste neskôr.")), { kod: r.status, k }); } return d; }
const ucAuth = (c, o) => ucHttp(`${UA}${c}?key=${UK.kluc}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": JAZ }, body: JSON.stringify(o) });
async function ucToken(nanovo) {
  if (ucTok && !nanovo && ucTok.do > Date.now() + 6e4) return ucTok.t; const uc = UC;
  if (!uc.rt) { const h = (await ucKlucenka()?.klucDaj().catch(() => null))?.hodnota; if (UC !== uc) throw new Error("odhlásené"); if (h) uc.rt = ucTrez = h; }
  try { const d = await ucHttp(`${UT}?key=${UK.kluc}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: uc.rt }) }); if (UC !== uc) throw new Error("odhlásené"); uc.rt = d.refresh_token; ucTok = { t: d.id_token, do: Date.now() + d.expires_in * 1000 }; ucUloz(); return ucTok.t; }
  catch (e) { if (UC === uc && /TOKEN_EXPIRED|MISSING_REFRESH_TOKEN|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/.test(e.k || "")) { ucForm = { ...ucForm, rezim: "mam", email: uc.email }; ucChyba = T("Prihláste sa znova."); ucPrec(); } throw e; }
}
const ucDb = async (c, o = {}) => ucHttp(UF + c, { ...o, headers: { Authorization: "Bearer " + await ucToken(), ...(o.body && { "Content-Type": "application/json" }) } });
const ucDoc = async c => { try { const d = await ucDb(c); return { cas: d.updateTime, ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, v.stringValue ?? ""])) }; } catch (e) { if (e.kod === 404) return null; throw e; } };
const ucPolia = o => JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }])) });

const UCL = () => `s|${UC.uid}|letiska`, UCG = () => `s|${UC.uid}|genius`;
/* Miestne údaje -> položky. s| osobné nastavenie, priateľove sa nepreberajú. u| výlet, n| navštívené mesto, v| výdavok, i| nákupy a iné */
function ucPolozky() {
  const o = {};
  for (const u of ULO) o["u|" + u.id] = [J.zabal(u, 2, u.hotel), ...u.h[0], ...(u.kup ? [[u.kup.c, u.kup.d, u.kup.i]] : [])]; for (const m of NAV) o["n|" + m] = 1; Object.assign(o, okuPolozky(), prgPolozky()); if (S.letiska) o[UCL()] = S.letiska; if (!window.OBCHOD) o[UCG()] = String(S.bgenius || 0); let nove = false;
  for (const [id, r] of Object.entries(ROZ)) { if (r.ine) o["i|" + id] = r.ine; for (const y of r.v) { if (!y.i) { y.i = ucHex(crypto.getRandomValues(new Uint8Array(6))); nove = true; } const k = `v|${y.i}|${id}`, s = UC.m[k]?.[1]; o[k] = [y.t, y.c, Array.isArray(s) && ucKto(s[2]) === y.kto ? s[2] : (y.kto === "ja" ? "" : "!") + UC.uid, y.len ? 1 : 0]; } }
  if (nove) try { localStorage.setItem("letenky-rozpocty", JSON.stringify(ROZ)); } catch {} return o;
}
/* Prijaté zmeny -> miestne údaje. Každá hodnota sa kontroluje. */
function ucAplikuj(kluce) {
  for (const k of kluce) { const v = UC.m[k][1], z = k.slice(2);
    if (k[0] === "s") { if (k === UCL() && Array.isArray(v)) zmenLetiska(v, false); if (k === UCG() && ["0", "1", "2", "3"].includes(v)) S.bgenius = v; continue; }
    if (k[0] === "p") { prgPrijmi(z, v); continue; }
    if (k[0] === "c" || k[0] === "h") { okuPrijmi(k[0], z, v); continue; }
    if (k[0] === "n") { NAV = NAV.filter(x => x !== z); if (v && z.length <= 40) NAV.push(z); }
    else if (k[0] === "u") { const i = ULO.findIndex(u => u.id === z); if (!v) { if (i >= 0) ULO.splice(i, 1); continue; } const r = Array.isArray(v) && J.rozbal(String(v[0])); if (!r || idV(r.x) !== z) continue; const kup = J.kupene(v[3]); if (i >= 0) Object.assign(ULO[i], { hotel: r.hotel, kup }); else ULO.push({ ...r.x, id: z, hotel: r.hotel, kup, h: [/^20\d\d-\d\d-\d\d$/.test(v[1]) && v[2] >= 0 ? [v[1], +v[2]] : [dnesna(), r.x.cena]] }); }
    else if (k[0] === "i") { const r = ROZ[z] ??= { ine: 0, v: [] }; r.ine = v > 0 && v < 1e5 ? +v : 0; }
    else { const n = z.indexOf("|"), i = z.slice(0, n), id = z.slice(n + 1), r = ROZ[id] ??= { ine: 0, v: [] }, j = r.v.findIndex(y => y.i === i); if (!v) { if (j >= 0) r.v.splice(j, 1); continue; } if (!Array.isArray(v) || !(v[1] > 0 && v[1] < 1e5)) continue; const y = { i, t: String(v[0]).slice(0, 60), c: +v[1], kto: ucKto(v[2]), len: !!v[3] }; j >= 0 ? r.v[j] = y : r.v.push(y); } }
  ucAplikujem = true; try { localStorage.setItem("letenky-rozpocty", JSON.stringify(ROZ)); localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {} okuUloz(); uloz(); ucAplikujem = false; pocetUlo(); navForm();
}
function ucZmena() { if (!UC || ucAplikujem) return; clearTimeout(ucCas); ucCas = setTimeout(ucSync, 700); }
/* Priateľ: moja pozvánka alebo prijatá pozvánka od niekoho. */
async function ucPriatel() {
  const m = await ucDoc("/spojenia/" + UC.uid), mo = m && { id: UC.uid, uid: m.b, email: m.bEmail, stav: m.stav, kod: m.kod, moje: 1 }; if (mo?.stav === "ano") return mo;
  const q = await ucDb(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "spojenia" }], where: { fieldFilter: { field: { fieldPath: "b" }, op: "EQUAL", value: { stringValue: UC.uid } } }, limit: 5 } }) }), y = q.find(y => y.document);
  if (!y) return mo || null; const id = y.document.name.split("/").pop(); return { id, uid: id, email: y.document.fields.aEmail.stringValue, stav: "ano" };
}
async function ucPrijmi() {
  await ucLenOvereny();
  const p = ucPoz; if (p.id === UC.uid) { ucNastPoz(null); throw new Error(T("Toto je vaša vlastná pozvánka, pošlite ju priateľovi.")); }
  try { await ucDb(`/spojenia/${p.id}?updateMask.fieldPaths=b&updateMask.fieldPaths=bEmail&updateMask.fieldPaths=dokaz&updateMask.fieldPaths=stav&currentDocument.exists=true`, { method: "PATCH", body: ucPolia({ b: UC.uid, bEmail: UC.email, dokaz: p.kod, stav: "ano" }) }); } catch (e) { if (e.siet) throw e; ucNastPoz(null); throw new Error(T("Pozvánka už neplatí, vypýtajte si novú.")); }
  ucNastPoz(null); if (UC.pr?.moje && UC.pr.stav === "caka") await ucDb("/spojenia/" + UC.uid, { method: "DELETE" }).catch(() => {}); await ucSync();
}
async function ucSync() {
  if (!UC || !UK.kluc) return; if (ucBezi) { ucEste = true; return; } ucBezi = true; const uc = UC, bolo = JSON.stringify(uc.pr); let zmena = false;
  const lok = () => { J.zmeny(uc.m, ucPolozky(), uc.nove ? 1 : Date.now()); uc.nove = 0; }, cit = d => { try { return d ? JSON.parse(d.j) : {}; } catch { return {}; } };
  try {
    const pr = await ucPriatel(); if (UC !== uc) return; uc.pr = pr; const [mo, pa] = await Promise.all([ucDoc("/ludia/" + uc.uid), pr?.stav === "ano" ? ucDoc("/ludia/" + pr.uid).catch(e => { if (e.kod === 403) return null; throw e; }) : null]); if (UC !== uc) return;
    lok(); const a = cit(mo), zm = [...new Set([...J.zluc(uc.m, a, Date.now()), ...J.zluc(uc.m, Object.fromEntries(Object.entries(cit(pa)).filter(([k]) => k[0] !== "s")), Date.now())])]; if (zm.length) { ucAplikuj(zm); zmena = true; }
    if (!mo || Object.keys(uc.m).some(k => JSON.stringify(a[k]) !== JSON.stringify(uc.m[k]))) await ucDb(":commit", { method: "POST", body: JSON.stringify({ writes: [{ update: { name: `${UD}/ludia/${uc.uid}`, fields: { j: { stringValue: JSON.stringify(uc.m) } } }, currentDocument: mo ? { updateTime: mo.cas } : { exists: false } }] }) }).catch(e => { if ([400, 409, 412].includes(e.kod)) ucEste = true; else throw e; });
    ucSpr = T("Všetko uložené");
  } catch (e) { ucSpr = e.siet ? T("Bez spojenia, uložíme neskôr") : T("Ukladanie teraz nefunguje, skúsime znova"); }
  finally { ucBezi = false; if (UC === uc) { ucUloz(); const p = $("ucstav"); if (p) p.textContent = ucSpr; if (D && (zmena || bolo !== JSON.stringify(uc.pr)) && !document.activeElement?.matches("input,select") && !$("panel").open) kresli(); } if (ucEste) { ucEste = false; clearTimeout(ucCas); ucCas = setTimeout(ucSync, 900); } }
}
const ucStart = () => ucSync();
setInterval(() => { if (!document.hidden) ucSync(); }, 30000); document.addEventListener("visibilitychange", () => { if (!document.hidden) ucSync(); }); addEventListener("online", ucSync);
function ucPrec() { UC = null; ucTok = null; clearTimeout(ucCas); ucUloz(); kresli(); }
/* Spustí akciu tlačidla, počas nej ho zamkne a chybu ukáže v karte. */
async function ucAkcia(b, f) { b.disabled = true; ucChyba = ""; try { await f(); } catch (e) { ucChyba = e.message; } b.disabled = false; kresli(); }
async function ucVstup() {
  const e = ucForm.email.trim().toLowerCase(), novy = ucForm.rezim === "novy", d = await ucAuth(novy ? "signUp" : "signInWithPassword", { email: e, password: ucForm.heslo, returnSecureToken: true });
  UC = { uid: d.localId, email: (d.email || e).toLowerCase(), rt: d.refreshToken, m: {}, pr: null, nove: 1 }; ucTok = { t: d.idToken, do: Date.now() + d.expiresIn * 1000 }; ucForm.heslo = ""; ucUloz(); if (novy) ucOverMail().catch(() => {}); await ucSync(); vyStart(); if (novy) letiskaPanel(true); else ucOvereny().then(o => { if (!o) kresli(); }, () => {});
}
/* Overenie e-mailu: bez neho by priateľ mohol v pozvánke vidieť cudziu adresu. Ostatné funguje aj bez overenia. */
let ucOvPosl = 0; const ucOverMail = async () => { await ucAuth("sendOobCode", { requestType: "VERIFY_EMAIL", idToken: await ucToken() }); ucOvPosl = Date.now(); };
async function ucOvereny() { if (UC.ov) return true; const uc = UC, u = (await ucAuth("lookup", { idToken: await ucToken() })).users?.[0]; if (UC === uc && u) { uc.ov = u.emailVerified ? 1 : 0; if (uc.ov) await ucToken(true).catch(() => {}); ucUloz(); } return !!uc.ov; }
async function ucLenOvereny() { if (await ucOvereny()) return; if (Date.now() - ucOvPosl > 6e4) await ucOverMail().catch(e => { if (e.k !== "TOO_MANY_ATTEMPTS_TRY_LATER") throw e; }); throw new Error(T("Najprv potvrďte svoj e-mail. Odkaz sme vám poslali, pozrite aj spam.")); }
/* Po návrate z e-mailu sa stav obnoví sám. */
document.addEventListener("visibilitychange", () => { if (document.hidden || !UC || UC.ov !== 0) return; ucOvereny().then(o => { if (o) kresli(); }, () => {}); });
function ucOvKarta() {
  const w = el("div", "ucov"), a = el("div", "kup"), b = tlac(T("Poslať znova"), () => ucAkcia(b, async () => { if (Date.now() - ucOvPosl < 6e4) throw new Error(T("E-mail sme práve poslali. Skúste to znova o minútu.")); await ucOverMail(); ucChyba = T("Poslané. Pozrite aj spam."); })), c = tlac(T("Hotovo, potvrdené"), () => ucAkcia(c, async () => { if (!await ucOvereny()) throw new Error(T("Zatiaľ nepotvrdené. Ťuknite na odkaz v e-maile.")); }), "hl");
  a.append(c, b); w.append(el("b", "", T("Potvrďte svoj e-mail")), el("p", "", T`Ťuknite na odkaz v e-maile pre ${UC.email}. Ak neprišiel, pošlite ho znova. Bez potvrdenia nemôžete pozvať priateľa.`), a); return w;
}
/* Každý krok sa dá zopakovať: ak niečo zlyhá, účet ostane a ďalšie ťuknutie pokračuje. Dvojica a správca sa druhýkrát nemažú, 403 pri podpore znamená, že tam nič nie je. */
async function ucZmaz() {
  const d = await ucAuth("signInWithPassword", { email: UC.email, password: ucForm.heslo, returnSecureToken: true }); ucTok = { t: d.idToken, do: Date.now() + d.expiresIn * 1000 };
  if (UC.pr && (UC.pr.moje || UC.pr.stav === "ano")) { await ucDb("/spojenia/" + UC.pr.id, { method: "DELETE" }); UC.pr = null; } await ucDb("/upozornenia/" + UC.uid, { method: "DELETE" }); S.push = false; await ucDb("/podpora/" + UC.uid, { method: "DELETE" }).catch(e => { if (e.kod !== 403) throw e; }); if (UC.spr) { await ucDb("/spravcovia/" + UC.uid, { method: "DELETE" }); UC.spr = 0; } await ucDb("/ludia/" + UC.uid, { method: "DELETE" }); await ucAuth("delete", { idToken: d.idToken }); ucForm = { rezim: "novy", email: "", heslo: "", komu: "", zmaz: false }; ucPrec();
}
function ucPole(k, typ, t, ac) { const i = el("input", "odkaz"); i.type = typ; i.placeholder = t; i.autocomplete = ac; i.setAttribute("aria-label", t); i.value = ucForm[k]; i.oninput = () => { ucForm[k] = i.value; }; return i; }
/* Pri registrácii sa raz spýtame na Genius, aby sa pri hoteloch rátalo so zľavou. */
function ucGenius() { const l = el("label", "pole"), q = el("select"); for (const [h, t] of [["0", T("Nemám alebo neviem")], ["1", T("1. úroveň")], ["2", T("2. úroveň")], ["3", T("3. úroveň")]]) { const o = el("option", "", t); o.value = h; q.append(o); } q.value = String(S.bgenius || 0); q.onchange = () => { S.bgenius = q.value; }; l.append(el("span", "n", T("Máte na Bookingu program Genius?")), q); return l; }
let ucOtv = null;
function ucetKarta() {
  if (!UK.kluc) return null; const k = riadkova("dvaja", UC ? T("Účet a priateľ") : T("Účet")), w = el("div", "kup"); k.open = ucOtv ?? !!ucPoz; k.ontoggle = () => { if (!k.isConnected) return; ucOtv = k.open; if (k.open && UC && UC.ov === undefined) ucOvereny().then(o => { if (!o) kresli(); }, () => {}); }; const chy = () => { if (ucChyba) { const p = el("p", "chyba", ucChyba); p.setAttribute("role", "alert"); k.append(p); } };
  if (!UC) {
    const novy = ucForm.rezim === "novy", f = el("form", "ucf"), sg = el("div", "seg"), b = el("button", "hl", novy ? T("Vytvoriť účet") : T("Prihlásiť sa")); b.type = "submit"; for (const [r, t] of [["novy", T("Nový účet")], ["mam", T("Mám účet")]]) { const x = tlac(t, () => { ucForm.rezim = r; ucChyba = ""; kresli(); }); x.setAttribute("aria-pressed", ucForm.rezim === r); sg.append(x); }
    f.append(ucPole("email", "email", "E-mail", "email"), ucPole("heslo", "password", novy ? T("Heslo (aspoň 6 znakov)") : T("Heslo"), novy ? "new-password" : "current-password"), ...(novy && !window.OBCHOD ? [ucGenius()] : []), b); f.onsubmit = e => { e.preventDefault(); ucAkcia(b, ucVstup); }; k.append(el("p", ucPoz ? "spolu" : "meta", ucPoz ? T("Máte pozvánku. Vytvorte si účet a prijmite ju.") : T("Výlety vo všetkých zariadeniach, aj spolu s priateľom.")), sg, f); chy();
    if (!novy) { const z = tlac(T("Zabudnuté heslo"), () => ucAkcia(z, async () => { if (!ucForm.email.trim()) throw new Error(T("Najprv napíšte e-mail.")); await ucAuth("sendOobCode", { requestType: "PASSWORD_RESET", email: ucForm.email.trim() }).catch(e => { if (e.k !== "EMAIL_NOT_FOUND") throw e; }); ucChyba = T("Ak účet existuje, poslali sme vám odkaz na nové heslo."); })); k.append(z); } k.append(sukromie()); return k;
  }
  const s = el("p", "meta", ucSpr || T("Ukladám…")), p = UC.pr; s.id = "ucstav"; k.append(el("p", "ucm", UC.email), s); if (UC.ov === 0) k.append(ucOvKarta());
  const zrus = (t, id) => { const b = tlac(t, () => { if (t === T("Odobrať") && !b.dataset.i) { b.dataset.i = 1; b.textContent = T("Naozaj odobrať?"); return; } ucAkcia(b, async () => { await ucDb("/spojenia/" + id, { method: "DELETE" }); UC.pr = null; await ucSync(); }); }); return b; };
  const posliPoz = b => posli(`#p=${UC.uid}.${UC.pr.kod}`, T("Pozvánka: spoločné výlety"), b);
  if (p?.stav === "ano") { w.append(zrus(T("Odobrať"), p.id)); k.append(el("p", "spolu", T`Spolu s ${p.email}`), w); if (ucPoz) ucNastPoz(null); }
  else if (ucPoz) { const b = tlac(T("Prijať"), () => ucAkcia(b, ucPrijmi), "hl"); w.append(b, tlac(T("Odmietnuť"), () => { ucNastPoz(null); kresli(); })); k.append(el("p", "", T("Máte pozvánku na spoločné výlety.")), w); }
  else {
    if (p) { const b = tlac(T("Poslať pozvánku"), () => posliPoz(b), "hl", "zdiel"); w.append(b, zrus(T("Zrušiť"), p.id)); k.append(el("p", "", T("Pošlite pozvánku priateľovi. Platí pre jedného človeka.")), w); }
    else { const b = tlac(T("Pozvať priateľa"), () => ucAkcia(b, async () => { await ucLenOvereny(); const kod = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); await ucDb("/spojenia/" + UC.uid, { method: "PATCH", body: ucPolia({ aEmail: UC.email, kod, b: "", stav: "caka" }) }); await ucSync(); }), "hl", "zdiel"); w.append(b); k.append(w); }
    if (ucVloz) { const i = el("input", "odkaz"); i.placeholder = T("Sem vložte pozvánku"); i.setAttribute("aria-label", T("Pozvánka")); i.oninput = () => { if (pozvanka(i.value)) { ucVloz = false; i.blur(); kresli(); } }; k.append(i); } else w.append(tlac(T("Mám pozvánku"), () => { ucVloz = true; kresli(); }));
    k.append(el("p", "meta", T("Na iPhone odkaz z pozvánky skopírujte a vložte sem.")));
  }
  chy(); const d = el("div", "kup ucdole"); d.append(tlac(T("Odhlásiť"), async () => { ucChyba = ""; if (S.push) await upVypni().catch(() => {}); ucPrec(); }), tlac(T("Zmazať účet"), () => { ucForm.zmaz = !ucForm.zmaz; ucForm.heslo = ""; kresli(); })); k.append(d);
  if (ucForm.zmaz) { const f = el("form", "ucf"), b = el("button", "", T("Natrvalo zmazať účet")); b.type = "submit"; f.append(ucPole("heslo", "password", T("Heslo na potvrdenie"), "current-password"), b); f.onsubmit = e => { e.preventDefault(); ucAkcia(b, ucZmaz); }; k.append(f); }
  const h = el("p", "meta", T("Čo sa ukladá")); h.append(info(T("Účet"), T("Ukladá sa e-mail, uložené výlety, okruhy a hotely, navštívené mestá, letiská, úroveň Genius, správy podpore a nastavenie upozornení, u služby Firebase od Googlu. Vidíte ich vy, váš priateľ a správca appky."), T("Po odobratí priateľa už nové zmeny neuvidí. Čo ste mali spoločné, ostane obom."), T("Po odhlásení alebo zmazaní účtu ostanú výlety v tomto zariadení."))); k.append(h, sukromie()); return k;
}
