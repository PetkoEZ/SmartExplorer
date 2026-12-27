/* Upozornenia priamo do telefónu (Web Push, RFC 8291 a 8292) bez knižníc. Kľúč servera sa odvodí z tajných hodnôt na GitHube. */
const C = require("crypto"), b = x => Buffer.from(x).toString("base64url");
const tajne = () => { const t = (process.env.NTFY_TEMA || "").trim(), k = (process.env.TRAVELPAYOUTS_TOKEN || "").trim(); return t && k ? t + "|" + k : ""; };
const odvod = (ucel, n = 32) => C.scryptSync(tajne(), "letenky-" + ucel, n);
function kluce() { const e = C.createECDH("prime256v1"); for (let i = 0; ; i++) try { e.setPrivateKey(odvod("vapid" + i)); break; } catch { if (i > 9) throw new Error("kľúč"); } return e; }
const verejny = () => b(kluce().getPublicKey());
/* Adresu dodáva používateľ, preto púšťame len známe služby výrobcov prehliadačov. */
const povolene = u => { try { const x = new URL(u); return x.protocol === "https:" && !x.port && (x.hostname === "fcm.googleapis.com" || x.hostname === "updates.push.services.mozilla.com" || /^[a-z0-9-]+\.(push\.apple\.com|notify\.windows\.com)$/.test(x.hostname)); } catch { return false; } };
function sifruj(text, p256dh, auth, e = null, sol = C.randomBytes(16)) {
  const uk = Buffer.from(p256dh, "base64url"), au = Buffer.from(auth, "base64url"); if (uk.length !== 65 || au.length !== 16) throw new Error("zlý kľúč zariadenia");
  if (!e) { e = C.createECDH("prime256v1"); e.generateKeys(); } const pk = e.getPublicKey(), h = (ikm, s, i, n) => Buffer.from(C.hkdfSync("sha256", ikm, s, i, n));
  const ikm = h(e.computeSecret(uk), au, Buffer.concat([Buffer.from("WebPush: info\0"), uk, pk]), 32), c = C.createCipheriv("aes-128-gcm", h(ikm, sol, "Content-Encoding: aes128gcm\0", 16), h(ikm, sol, "Content-Encoding: nonce\0", 12));
  const d = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]), rs = Buffer.alloc(4); rs.writeUInt32BE(4096); return Buffer.concat([sol, rs, Buffer.from([pk.length]), pk, d]);
}
function vapid(endpoint) {
  const e = kluce(), pub = e.getPublicKey(), t = b(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." + b(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: process.env.APP_URL || "https://petkoez.github.io/SmartExplorer/" }));
  const k = C.createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: b(pub.subarray(1, 33)), y: b(pub.subarray(33)), d: b(e.getPrivateKey().length === 32 ? e.getPrivateKey() : Buffer.concat([Buffer.alloc(32 - e.getPrivateKey().length), e.getPrivateKey()])) } });
  return `vapid t=${t}.${b(C.sign("sha256", Buffer.from(t), { key: k, dsaEncoding: "ieee-p1363" }))}, k=${b(pub)}`;
}
/* Pošle správu na zariadenie. true = služba ju prijala. */
async function posli(sub, o, ttl = 0) {
  if (!povolene(sub?.endpoint)) return false;
  const r = await fetch(sub.endpoint, { method: "POST", redirect: "error", headers: { Authorization: vapid(sub.endpoint), TTL: String(ttl || 86400), Urgency: ttl ? "high" : "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" }, body: sifruj(JSON.stringify(o), sub.p, sub.a), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("push HTTP " + r.status); return true;
}
module.exports = { tajne, odvod, verejny, povolene, sifruj, posli };
