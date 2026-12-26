"use strict";
/* Účet (e-mail a heslo) a priateľ cez Firebase, bez knižníc. Výlety, výdavky a navštívené mestá sa ukladajú do záznamu majiteľa,
   priateľ ho môže len čítať. Obe zariadenia si zmeny zlúčia (J.zluc). Appka funguje aj bez účtu. */
const UK = window.UCET || {}, UA = (UK.auth || "https://identitytoolkit.googleapis.com") + "/v1/accounts:", UT = (UK.token || "https://securetoken.googleapis.com") + "/v1/token", UD = `projects/${UK.projekt}/databases/(default)/documents`, UF = (UK.data || "https://firestore.googleapis.com") + "/v1/" + UD;
let UC = null, ucTok = null, ucCas = 0, ucAplikujem = false, ucBezi = false, ucEste = false, ucSpr = "", ucForm = { rezim: "novy", email: "", heslo: "", komu: "", zmaz: false }, ucChyba = "";
try { UC = JSON.parse(localStorage.getItem("letenky-ucet") || "null"); if (UC && !UC.uid) UC = null; } catch {}
const ucHex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
const ucUloz = () => { try { UC ? localStorage.setItem("letenky-ucet", JSON.stringify(UC)) : localStorage.removeItem("letenky-ucet"); } catch {} };
/* Kto platil: "uid" = ten človek, "!uid" = ten druhý. */
const ucKto = t => (t === UC.uid || (String(t)[0] === "!" && t !== "!" + UC.uid) ? "ja" : "druha");
const CHYBY = { INVALID_OOB_CODE: "Odkaz už neplatí alebo bol použitý. V appke dajte Poslať znova.", EXPIRED_OOB_CODE: "Odkaz vypršal. V appke dajte Poslať znova.", EMAIL_EXISTS: "Tento e-mail už účet má. Prihláste sa.", INVALID_LOGIN_CREDENTIALS: "Nesprávny e-mail alebo heslo.", INVALID_PASSWORD: "Nesprávny e-mail alebo heslo.", EMAIL_NOT_FOUND: "Nesprávny e-mail alebo heslo.", WEAK_PASSWORD: "Heslo musí mať aspoň 6 znakov.", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "Heslo je príliš slabé.", INVALID_EMAIL: "Skontrolujte e-mail.", MISSING_PASSWORD: "Zadajte heslo.", TOO_MANY_ATTEMPTS_TRY_LATER: "Priveľa pokusov, skúste neskôr.", USER_DISABLED: "Účet je zablokovaný." };
async function ucHttp(u, o = {}) { let r; try { r = await fetch(u, { ...o, signal: AbortSignal.timeout(15000) }); } catch { throw Object.assign(new Error("Bez spojenia, skúste neskôr."), { siet: 1 }); } const d = await r.json().catch(() => ({})); if (!r.ok) { const k = String((Array.isArray(d) ? d[0] : d)?.error?.message || "").split(" ")[0]; throw Object.assign(new Error(CHYBY[k] || "Nepodarilo sa, skúste neskôr."), { kod: r.status, k }); } return d; }
const ucAuth = (c, o) => ucHttp(`${UA}${c}?key=${UK.kluc}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": "sk" }, body: JSON.stringify(o) });
async function ucToken(nanovo) {
  if (ucTok && !nanovo && ucTok.do > Date.now() + 6e4) return ucTok.t; const uc = UC;
  try { const d = await ucHttp(`${UT}?key=${UK.kluc}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: uc.rt }) }); if (UC !== uc) throw new Error("odhlásené"); uc.rt = d.refresh_token; ucTok = { t: d.id_token, do: Date.now() + d.expires_in * 1000 }; ucUloz(); return ucTok.t; }
  catch (e) { if (UC === uc && /TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/.test(e.k || "")) { ucForm = { ...ucForm, rezim: "mam", email: uc.email }; ucChyba = "Prihláste sa znova."; ucPrec(); } throw e; }
}
const ucDb = async (c, o = {}) => ucHttp(UF + c, { ...o, headers: { Authorization: "Bearer " + await ucToken(), ...(o.body && { "Content-Type": "application/json" }) } });
const ucDoc = async c => { try { const d = await ucDb(c); return { cas: d.updateTime, ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, v.stringValue ?? ""])) }; } catch (e) { if (e.kod === 404) return null; throw e; } };
const ucPolia = o => JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }])) });

/* Miestne údaje -> položky. u| výlet, n| navštívené mesto, v| výdavok, i| nákupy a iné */
function ucPolozky() {
  const o = {};
  for (const u of ULO) o["u|" + u.id] = [J.zabal(u, 2, u.hotel), ...u.h[0], ...(u.kup ? [[u.kup.c, u.kup.d, u.kup.i]] : [])]; for (const m of NAV) o["n|" + m] = 1; let nove = false;
  for (const [id, r] of Object.entries(ROZ)) { if (r.ine) o["i|" + id] = r.ine; for (const y of r.v) { if (!y.i) { y.i = ucHex(crypto.getRandomValues(new Uint8Array(6))); nove = true; } const k = `v|${y.i}|${id}`, s = UC.m[k]?.[1]; o[k] = [y.t, y.c, Array.isArray(s) && ucKto(s[2]) === y.kto ? s[2] : (y.kto === "ja" ? "" : "!") + UC.uid, y.len ? 1 : 0]; } }
  if (nove) try { localStorage.setItem("letenky-rozpocty", JSON.stringify(ROZ)); } catch {} return o;
}
/* Prijaté zmeny -> miestne údaje. Každá hodnota sa kontroluje. */
function ucAplikuj(kluce) {
  for (const k of kluce) { const v = UC.m[k][1], z = k.slice(2);
    if (k[0] === "n") { NAV = NAV.filter(x => x !== z); if (v && z.length <= 40) NAV.push(z); }
    else if (k[0] === "u") { const i = ULO.findIndex(u => u.id === z); if (!v) { if (i >= 0) ULO.splice(i, 1); continue; } const r = Array.isArray(v) && J.rozbal(String(v[0])); if (!r || idV(r.x) !== z) continue; const kup = J.kupene(v[3]); if (i >= 0) Object.assign(ULO[i], { hotel: r.hotel, kup }); else ULO.push({ ...r.x, id: z, hotel: r.hotel, kup, h: [/^20\d\d-\d\d-\d\d$/.test(v[1]) && v[2] >= 0 ? [v[1], +v[2]] : [dnesna(), r.x.cena]] }); }
    else if (k[0] === "i") { const r = ROZ[z] ??= { ine: 0, v: [] }; r.ine = v > 0 && v < 1e5 ? +v : 0; }
    else { const n = z.indexOf("|"), i = z.slice(0, n), id = z.slice(n + 1), r = ROZ[id] ??= { ine: 0, v: [] }, j = r.v.findIndex(y => y.i === i); if (!v) { if (j >= 0) r.v.splice(j, 1); continue; } if (!Array.isArray(v) || !(v[1] > 0 && v[1] < 1e5)) continue; const y = { i, t: String(v[0]).slice(0, 60), c: +v[1], kto: ucKto(v[2]), len: !!v[3] }; j >= 0 ? r.v[j] = y : r.v.push(y); } }
  ucAplikujem = true; try { localStorage.setItem("letenky-rozpocty", JSON.stringify(ROZ)); localStorage.setItem("letenky-navstivene", JSON.stringify(NAV)); } catch {} uloz(); ucAplikujem = false; pocetUlo(); navForm();
}
function ucZmena() { if (!UC || ucAplikujem) return; clearTimeout(ucCas); ucCas = setTimeout(ucSync, 700); }
/* Priateľ: moje pozvanie alebo pozvanie pre mňa. */
async function ucPriatel() {
  if (!UC.over) return null; const m = await ucDoc("/spojenia/" + UC.uid), mo = m && { id: UC.uid, uid: m.b, email: m.bEmail, stav: m.stav, moje: 1 }; if (mo?.stav === "ano") return mo;
  const q = await ucDb(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "spojenia" }], where: { fieldFilter: { field: { fieldPath: "bEmail" }, op: "EQUAL", value: { stringValue: UC.email } } }, limit: 20 } }) });
  const v = q.filter(y => y.document).map(y => { const f = y.document.fields, id = y.document.name.split("/").pop(); return { id, uid: id, email: f.aEmail.stringValue, stav: f.stav.stringValue, b: f.b.stringValue }; }); return v.find(y => y.stav === "ano" && y.b === UC.uid) || v.find(y => y.stav === "caka") || mo || null;
}
async function ucSync() {
  if (!UC || !UK.kluc) return; if (ucBezi) { ucEste = true; return; } ucBezi = true; const uc = UC, bolo = JSON.stringify([uc.pr, uc.over]); let zmena = false;
  const lok = () => { J.zmeny(uc.m, ucPolozky(), uc.nove ? 1 : Date.now()); uc.nove = 0; }, cit = d => { try { return d ? JSON.parse(d.j) : {}; } catch { return {}; } };
  try {
    if (!uc.over) { const i = await ucAuth("lookup", { idToken: await ucToken() }); if (i.users?.[0]?.emailVerified) { await ucToken(true); uc.over = 1; } }
    const pr = await ucPriatel(); if (UC !== uc) return; uc.pr = pr; const [mo, pa] = await Promise.all([ucDoc("/ludia/" + uc.uid), pr?.stav === "ano" ? ucDoc("/ludia/" + pr.uid).catch(e => { if (e.kod === 403) return null; throw e; }) : null]); if (UC !== uc) return;
    lok(); const a = cit(mo), zm = [...new Set([...J.zluc(uc.m, a, Date.now()), ...J.zluc(uc.m, cit(pa), Date.now())])]; if (zm.length) { ucAplikuj(zm); zmena = true; }
    if (!mo || Object.keys(uc.m).some(k => JSON.stringify(a[k]) !== JSON.stringify(uc.m[k]))) await ucDb(":commit", { method: "POST", body: JSON.stringify({ writes: [{ update: { name: `${UD}/ludia/${uc.uid}`, fields: { j: { stringValue: JSON.stringify(uc.m) } } }, currentDocument: mo ? { updateTime: mo.cas } : { exists: false } }] }) }).catch(e => { if ([400, 409, 412].includes(e.kod)) ucEste = true; else throw e; });
    ucSpr = "Všetko uložené";
  } catch (e) { ucSpr = e.siet ? "Bez spojenia, uložíme neskôr" : "Ukladanie teraz nefunguje, skúsime znova"; }
  finally { ucBezi = false; if (UC === uc) { ucUloz(); const p = $("ucstav"); if (p) p.textContent = ucSpr; if (D && (zmena || bolo !== JSON.stringify([uc.pr, uc.over])) && !document.activeElement?.matches("input,select") && !$("panel").open) kresli(); } if (ucEste) { ucEste = false; clearTimeout(ucCas); ucCas = setTimeout(ucSync, 900); } }
}
const ucStart = () => ucSync();
setInterval(() => { if (!document.hidden) ucSync(); }, 30000); document.addEventListener("visibilitychange", () => { if (!document.hidden) ucSync(); }); addEventListener("online", ucSync);
function ucPrec() { UC = null; ucTok = null; clearTimeout(ucCas); ucUloz(); kresli(); }
/* Spustí akciu tlačidla, počas nej ho zamkne a chybu ukáže v karte. */
async function ucAkcia(b, f) { b.disabled = true; ucChyba = ""; try { await f(); } catch (e) { ucChyba = e.message; } b.disabled = false; kresli(); }
async function ucVstup() {
  const e = ucForm.email.trim().toLowerCase(), novy = ucForm.rezim === "novy", d = await ucAuth(novy ? "signUp" : "signInWithPassword", { email: e, password: ucForm.heslo, returnSecureToken: true });
  UC = { uid: d.localId, email: (d.email || e).toLowerCase(), rt: d.refreshToken, over: 0, m: {}, pr: null, nove: 1 }; ucTok = { t: d.idToken, do: Date.now() + d.expiresIn * 1000 }; ucForm.heslo = ""; ucUloz(); if (novy) await ucAuth("sendOobCode", { requestType: "VERIFY_EMAIL", idToken: d.idToken }).catch(() => {}); await ucSync();
}
async function ucZmaz() {
  const d = await ucAuth("signInWithPassword", { email: UC.email, password: ucForm.heslo, returnSecureToken: true }); ucTok = { t: d.idToken, do: Date.now() + d.expiresIn * 1000 };
  if (UC.pr && (UC.pr.moje || UC.pr.stav === "ano")) await ucDb("/spojenia/" + UC.pr.id, { method: "DELETE" }); await ucDb("/ludia/" + UC.uid, { method: "DELETE" }); await ucAuth("delete", { idToken: d.idToken }); ucForm = { rezim: "novy", email: "", heslo: "", komu: "", zmaz: false }; ucPrec();
}
function ucPole(k, typ, t, ac) { const i = el("input", "odkaz"); i.type = typ; i.placeholder = t; i.autocomplete = ac; i.setAttribute("aria-label", t); i.value = ucForm[k]; i.oninput = () => { ucForm[k] = i.value; }; return i; }
/* Odkaz z e-mailu: potvrdenie adresy alebo nové heslo. Kód sa použije až po ťuknutí, aby ho nespotrebovala kontrola pošty. */
function ucZMailu() {
  const q = new URLSearchParams(location.search), kod = q.get("oobCode"), mode = q.get("mode"); if (!kod || !UK.kluc || !["verifyEmail", "resetPassword"].includes(mode)) return false;
  history.replaceState(null, "", location.pathname); const over = mode === "verifyEmail"; let hotovo = "", chyba = "", heslo = "";
  const kr = () => panel(over ? "Potvrdenie e-mailu" : "Nové heslo", () => {
    if (hotovo) return [el("p", "spolu", hotovo), el("p", "meta", "Ak používate appku z plochy telefónu, vráťte sa do nej. Toto okno môžete zavrieť."), tlac("Pokračovať", () => { $("panel").close(); ist("ulo"); }, "hl")];
    const f = el("form", "ucf"), b = el("button", "hl", over ? "Potvrdiť e-mail" : "Uložiť heslo"), i = el("input", "odkaz"); b.type = "submit"; if (!over) { i.type = "password"; i.placeholder = "Nové heslo (aspoň 6 znakov)"; i.setAttribute("aria-label", "Nové heslo"); i.autocomplete = "new-password"; i.minLength = 6; i.required = true; i.value = heslo; i.oninput = () => { heslo = i.value; }; f.append(i); } f.append(b);
    f.onsubmit = async e => { e.preventDefault(); b.disabled = true; try { await ucAuth(over ? "update" : "resetPassword", over ? { oobCode: kod } : { oobCode: kod, newPassword: heslo }); hotovo = over ? "Hotovo, e-mail je potvrdený." : "Heslo je zmenené, prihláste sa ním."; if (over && UC) ucSync(); } catch (x) { chyba = x.message; } kr(); };
    const p = el("p", "chyba", chyba); p.setAttribute("role", "alert"); return [...(over ? [el("p", "", "Ešte jedno ťuknutie a účet je pripravený.")] : []), f, ...(chyba ? [p] : [])];
  }); kr(); return true;
}
let ucOtv = null;
function ucetKarta() {
  if (!UK.kluc) return null; const k = riadkova("dvaja", UC ? "Účet a priateľ" : "Účet"), w = el("div", "kup"); k.open = ucOtv ?? (!UC || UC.pr?.stav === "caka"); k.ontoggle = () => { if (k.isConnected) ucOtv = k.open; }; const chy = () => { if (ucChyba) { const p = el("p", "chyba", ucChyba); p.setAttribute("role", "alert"); k.append(p); } };
  if (!UC) {
    const novy = ucForm.rezim === "novy", f = el("form", "ucf"), sg = el("div", "seg"), b = el("button", "hl", novy ? "Vytvoriť účet" : "Prihlásiť sa"); b.type = "submit"; for (const [r, t] of [["novy", "Nový účet"], ["mam", "Mám účet"]]) { const x = tlac(t, () => { ucForm.rezim = r; ucChyba = ""; kresli(); }); x.setAttribute("aria-selected", ucForm.rezim === r); sg.append(x); }
    f.append(ucPole("email", "email", "E-mail", "email"), ucPole("heslo", "password", novy ? "Heslo (aspoň 6 znakov)" : "Heslo", novy ? "new-password" : "current-password"), b); f.onsubmit = e => { e.preventDefault(); ucAkcia(b, ucVstup); }; k.append(el("p", "meta", "Výlety a výdavky vo všetkých zariadeniach, aj spolu s priateľom."), sg, f); chy();
    if (!novy) { const z = tlac("Zabudnuté heslo", () => ucAkcia(z, async () => { if (!ucForm.email.trim()) throw new Error("Najprv napíšte e-mail."); await ucAuth("sendOobCode", { requestType: "PASSWORD_RESET", email: ucForm.email.trim() }).catch(e => { if (e.k !== "EMAIL_NOT_FOUND") throw e; }); ucChyba = "Ak účet existuje, poslali sme vám odkaz na nové heslo."; })); k.append(z); } return k;
  }
  const s = el("p", "meta", ucSpr || "Ukladám…"), p = UC.pr; s.id = "ucstav"; k.append(el("p", "ucm", UC.email), s);
  const zrus = (t, id) => { const b = tlac(t, () => { if (t === "Odobrať" && !b.dataset.i) { b.dataset.i = 1; b.textContent = "Naozaj odobrať?"; return; } ucAkcia(b, async () => { await ucDb("/spojenia/" + id, { method: "DELETE" }); UC.pr = null; await ucSync(); }); }); return b; };
  if (!UC.over) { const b = tlac("Hotovo, potvrdené", () => ucAkcia(b, async () => { await ucSync(); if (!UC.over) throw new Error("E-mail ešte nie je potvrdený."); }), "hl"), z = tlac("Poslať znova", () => ucAkcia(z, async () => { await ucAuth("sendOobCode", { requestType: "VERIFY_EMAIL", idToken: await ucToken() }); ucChyba = "Poslané."; })); w.append(b, z); k.append(el("p", "", "Priateľa pridáte po potvrdení e-mailu. Kliknite na odkaz, ktorý sme vám poslali. Pozrite aj spam."), w); }
  else if (p?.stav === "ano") { w.append(zrus("Odobrať", p.id)); k.append(el("p", "spolu", `Spolu s ${p.email}`), w); }
  else if (p && !p.moje) { const b = tlac("Prijať", () => ucAkcia(b, async () => { await ucDb(`/spojenia/${p.id}?updateMask.fieldPaths=b&updateMask.fieldPaths=stav`, { method: "PATCH", body: ucPolia({ b: UC.uid, stav: "ano" }) }); await ucSync(); }), "hl"); w.append(b, zrus("Odmietnuť", p.id)); k.append(el("p", "", `${p.email} chce s vami zdieľať výlety a výdavky.`), w); }
  else if (p) { const b = tlac("Poslať odkaz na appku", () => posli("", "Lacné letenky", b), "hl", "zdiel"); w.append(b, zrus("Zrušiť", p.id)); k.append(el("p", "", `Čakáme, kým ${p.email} potvrdí pozvanie v appke.`), w); }
  else { const f = el("form", "ucf"), b = el("button", "hl", "Pridať priateľa"); b.type = "submit"; f.append(ucPole("komu", "email", "E-mail priateľa", "off"), b); f.onsubmit = e => { e.preventDefault(); ucAkcia(b, async () => { const t = ucForm.komu.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(t)) throw new Error("Skontrolujte e-mail."); if (t === UC.email) throw new Error("To je váš e-mail."); await ucDb("/spojenia/" + UC.uid, { method: "PATCH", body: ucPolia({ aEmail: UC.email, bEmail: t, b: "", stav: "caka" }) }); ucForm.komu = ""; await ucSync(); }); }; k.append(f); }
  chy(); const d = el("div", "kup ucdole"); d.append(tlac("Odhlásiť", () => { ucChyba = ""; ucPrec(); }), tlac("Zmazať účet", () => { ucForm.zmaz = !ucForm.zmaz; ucForm.heslo = ""; kresli(); })); k.append(d);
  if (ucForm.zmaz) { const f = el("form", "ucf"), b = el("button", "", "Natrvalo zmazať účet"); b.type = "submit"; f.append(ucPole("heslo", "password", "Heslo na potvrdenie", "current-password"), b); f.onsubmit = e => { e.preventDefault(); ucAkcia(b, ucZmaz); }; k.append(f); }
  const h = el("p", "meta", "Čo sa ukladá"); h.append(info("Účet", "Ukladá sa e-mail, uložené výlety, výdavky a navštívené mestá, u služby Firebase od Googlu. Vidíte ich vy, váš priateľ a správca appky.", "Po odobratí priateľa už nové zmeny neuvidí. Čo ste mali spoločné, ostane obom.", "Po odhlásení alebo zmazaní účtu ostanú výlety v tomto zariadení.")); k.append(h); return k;
}
