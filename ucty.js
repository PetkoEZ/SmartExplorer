/* Účty so zapnutými upozorneniami. Server sa hlási vlastným účtom, ktorý smie len čítať zbierku „upozornenia“.
   Heslo sa odvodí z NTFY_TEMA a TRAVELPAYOUTS_TOKEN; po ich zmene treba znova spustiť: node ucty.js zaloz */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), P = require("./push.js");
const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "docs/ucet-nastavenie.js"), "utf8"))(w); const U = w.UCET, MAIL = "server@lacne-letenky.example.com";
const auth = async (co, o) => { const r = await fetch(`${U.auth || "https://identitytoolkit.googleapis.com"}/v1/accounts:${co}?key=${U.kluc}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o), signal: AbortSignal.timeout(20000) }), d = await r.json(); if (!r.ok) throw new Error(String(d.error?.message).split(" ")[0]); return d; };
const heslo = () => P.odvod("server", 30).toString("base64url");
/* Záznam píše používateľ, preto sa kontroluje každé pole. */
function over(j) {
  let o; try { o = JSON.parse(j); } catch { return null; } const n = J.nastUpoz(o?.n); if (!n) return null;
  const s = Object.values(o.s || {}).filter(y => y && P.povolene(y.endpoint) && /^[\w-]{80,100}$/.test(y.p) && /^[\w-]{20,30}$/.test(y.a)).slice(0, 6); return s.length ? { n, s } : null;
}
let tok = null; const token = async () => (tok ??= (await auth("signInWithPassword", { email: MAIL, password: heslo(), returnSecureToken: true })).idToken);
/* Konverzácie s podporou a účty vývojárov, len na upozornenia. Text správ server nečíta. */
async function podpora() {
  if (!P.tajne()) return { vlakna: [], spravcovia: [] }; const t = await token(), z = async c => { const r = await fetch(`${U.data || "https://firestore.googleapis.com"}/v1/projects/${U.projekt}/databases/(default)/documents/${c}`, { headers: { Authorization: "Bearer " + t }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("databáza HTTP " + r.status); return (await r.json()).documents || []; }, id = x => x.name.split("/").pop();
  const [v, s] = await Promise.all([z("podpora?pageSize=100&mask.fieldPaths=stav"), z("spravcovia?pageSize=20&mask.fieldPaths=x")]); return { vlakna: v.map(x => ({ id: id(x), stav: x.fields?.stav?.stringValue || "", cas: x.updateTime })), spravcovia: s.map(id) };
}
async function nacitaj() {
  if (!P.tajne()) return []; const t = await token(), von = []; let str = "";
  do {
    const r = await fetch(`${U.data || "https://firestore.googleapis.com"}/v1/projects/${U.projekt}/databases/(default)/documents/upozornenia?pageSize=100${str && "&pageToken=" + encodeURIComponent(str)}`, { headers: { Authorization: "Bearer " + t }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("databáza HTTP " + r.status); const d = await r.json();
    for (const x of d.documents || []) { const o = over(x.fields?.j?.stringValue); if (o) von.push({ id: x.name.split("/").pop(), ...o }); } str = d.nextPageToken || "";
  } while (str && von.length < 300); return von;
}
module.exports = { podpora, nacitaj, over };
if (require.main === module && process.argv[2] === "zaloz") (async () => { if (!P.tajne()) throw new Error("chýba NTFY_TEMA alebo TRAVELPAYOUTS_TOKEN"); const d = await auth("signUp", { email: MAIL, password: heslo(), returnSecureToken: true }).catch(e => { if (e.message !== "EMAIL_EXISTS") throw e; return auth("signInWithPassword", { email: MAIL, password: heslo(), returnSecureToken: true }); }); console.log("uid servera:", d.localId, "\nverejný kľúč:", P.verejny()); })().catch(e => { console.error(e.message); process.exit(1); });
