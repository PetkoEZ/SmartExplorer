"use strict";
/* Upozornenia do telefónu cez účet (Web Push). Nastavenie a adresa zariadenia sú v zázname upozornenia/{uid}, číta ho majiteľ a server. */
let upStav = "", upZar = null, upCas = 0, upPosl = "", upHotovo = false; try { upZar = localStorage.getItem("letenky-zariadenie"); } catch {}
const UPL = [["den", "uDen"], ["viac", "uViac"], ["hod", "uHod"], ["pokles", "uPok"]];
const upVie = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window, upIos = () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
const upKluc = () => Uint8Array.from(atob(UK.push.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const upCit = async () => { const d = await ucDoc("/upozornenia/" + UC.uid); try { return d ? { cas: d.cas, ...JSON.parse(d.j) } : null; } catch { return { cas: d.cas }; } };
const upPis = (o, cas) => ucDb(":commit", { method: "POST", body: JSON.stringify({ writes: [{ update: { name: `${UD}/upozornenia/${UC.uid}`, fields: { j: { stringValue: JSON.stringify(o) } } }, currentDocument: cas ? { updateTime: cas } : { exists: false } }] }) });
/* Limity platia pre celý účet: vyhráva naposledy zmenené zariadenie. */
async function upSync() {
  if (!UC || !S.push || !upVie() || Notification.permission !== "granted" || !D) return; const uid = UC.uid;
  try { const sw = await navigator.serviceWorker.ready; let s = await sw.pushManager.getSubscription(); s ??= await Promise.race([sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: upKluc() }), new Promise((_, zle) => setTimeout(() => zle(Object.assign(new Error(), { dlho: 1 })), 30000))]); const j = s.toJSON(), moj = { endpoint: j.endpoint, p: j.keys.p256dh, a: j.keys.auth };
    if (upHotovo && upPosl === JSON.stringify([{ ...nastavenie(), kedy: 0 }, moj])) return;
    const d = await upCit(); if (UC?.uid !== uid) return; if (d?.l > (S.uKedy || 0) && d.n) { for (const [a, b] of UPL) S[b] = d.n[a]; S.uSuh = d.n.suhrn ? "1" : "0"; S.uPrip = d.n.pripom === false ? "0" : "1"; S.uTras = d.n.trasy === false ? "0" : "1"; S.uKedy = d.l; }
    const n = nastavenie(), sig = JSON.stringify([{ ...n, kedy: 0 }, moj]); if (!d || JSON.stringify([{ ...d.n, kedy: 0 }, d.s?.[upZar]]) !== sig) await upPis({ n, l: S.uKedy || 0, s: Object.fromEntries([...Object.entries(d?.s || {}).filter(([k]) => k !== upZar).slice(-5), [upZar, moj]]) }, d?.cas);
    upPosl = sig; upHotovo = true; upStav = ""; } catch (e) { upStav = e.dlho ? T("Služba upozornení neodpovedá, skúste to o chvíľu.") : e.siet ? T("Bez spojenia, uložíme neskôr.") : T("Nastavenie sa zatiaľ neuložilo, skúsime znova."); }
}
const upZmena = () => { if (!S.push) return; clearTimeout(upCas); upCas = setTimeout(upSync, 1500); };
async function upZapni() {
  if (await Notification.requestPermission() !== "granted") throw new Error(T("Upozornenia sú zakázané. Povoľte ich v nastaveniach telefónu pre túto appku."));
  if (!upZar) { upZar = ucHex(crypto.getRandomValues(new Uint8Array(6))); try { localStorage.setItem("letenky-zariadenie", upZar); } catch {} }
  S.push = true; upHotovo = false; await upSync(); if (upStav) { S.push = false; const t = upStav; upStav = ""; throw new Error(t); }
  (await navigator.serviceWorker.ready).showNotification(T("Upozornenia sú zapnuté"), { body: T("Ozveme sa po dennej kontrole, keď bude čo."), icon: "ikona-192.png" });
}
async function upVypni() {
  S.push = false; upHotovo = false; const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); await s?.unsubscribe();
  if (UC) { const d = await upCit(); if (d?.s) { delete d.s[upZar]; if (Object.keys(d.s).length) await upPis({ n: d.n, l: d.l, s: d.s }, d.cas); else await ucDb("/upozornenia/" + UC.uid, { method: "DELETE" }); } }
}
let upChyba = "";
function upKarta(k) {
  const w = el("div", "kup"), akc = (b, f) => { b.disabled = true; upChyba = ""; f().catch(e => { upChyba = e.message || T("Nepodarilo sa, skúste neskôr."); }).finally(() => kresli()); };
  if (!UC) k.append(el("p", "meta", T("Najprv si vyššie vytvorte účet, upozornenia prídu podľa neho."))); else if (!upVie()) k.append(el("p", "vystraha", upIos() ? T("Na iPhone appku najprv pridajte na plochu: Zdieľať → Pridať na plochu. Potom ju otvorte z plochy.") : T("Tento prehliadač upozornenia nevie.")));
  else { const b = S.push ? tlac(T("Vypnúť tu"), () => akc(b, upVypni)) : tlac(T("Zapnúť upozornenia"), () => akc(b, upZapni), "hl", "zvon"); w.append(b); if (S.push) k.append(el("p", "spolu", T("Zapnuté na tomto zariadení"))); k.append(w); }
  if (upChyba || upStav) { const p = el("p", "chyba", upChyba || upStav); p.setAttribute("role", "alert"); k.append(p); }
}
setInterval(() => { if (!document.hidden) upSync(); }, 60000);
