"use strict";
/* Stránka, na ktorú vedú odkazy z e-mailov účtu: potvrdenie e-mailu, nové heslo a vrátenie zmeneného e-mailu. */
(() => {
  const q = new URLSearchParams(location.search), rezim = q.get("mode"), kod = q.get("oobCode"), U = window.UCET, m = document.getElementById("m");
  const sk = (q.get("lang") || "").slice(0, 2) === "sk" || /^(sk|cs)/.test(navigator.language), t = (a, b) => (sk ? a : b); document.documentElement.lang = sk ? "sk" : "en";
  try { history.replaceState(null, "", location.pathname); } catch {} // jednorazový kód nenechávame v adrese ani v histórii
  const el = (n, x, o = {}) => Object.assign(document.createElement(n), x ? { textContent: x } : {}, o);
  const volaj = async (co, o) => { let r; try { r = await fetch(`${U.auth || "https://identitytoolkit.googleapis.com"}/v1/accounts:${co}?key=${U.kluc}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o) }); } catch { throw new Error("SIET"); } const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(String(d.error?.message || "").split(" ")[0]); return d; };
  const ukaz = (n, p, ...dalej) => { document.title = n + " · Čistý úlet"; m.replaceChildren(el("img", "", { src: "logo.svg", alt: "" }), el("h1", n), el("p", p), ...dalej); };
  const domov = () => el("a", t("Otvoriť appku", "Open the app"), { href: "./", className: "hl" }), naPloche = t("Appku na ploche telefónu otvorte jej ikonou.", "If the app is on your home screen, open it with its icon.");
  const chyba = e => {
    if (e.message === "SIET") return ukaz(t("Bez spojenia", "No connection"), t("Skontrolujte internet a otvorte odkaz z e-mailu znova.", "Check your internet and open the link from the e-mail again."));
    ukaz(t("Odkaz už neplatí", "This link no longer works"), rezim === "resetPassword" ? t("Buď ste ho už použili, alebo vypršal. V appke ťuknite na Zabudnuté heslo a pošleme nový.", "It was already used or has expired. Tap Forgotten password in the app and we will send a new one.") : t("Buď ste ho už použili, alebo vypršal. Nový si pošlete v appke: Nastavenia, Účet.", "It was already used or has expired. Send a new one in the app: Settings, Account."), domov());
  };
  const heslo = async () => {
    const { email } = await volaj("resetPassword", { oobCode: kod }), f = el("form"), l = el("label", t("Nové heslo (aspoň 6 znakov)", "New password (at least 6 characters)")), i = el("input", "", { type: "password", autocomplete: "new-password", minLength: 6, required: true }), b = el("button", t("Uložiť heslo", "Save password"), { type: "submit" }), c = el("p"), u = el("input", "", { type: "email", autocomplete: "username", value: email, hidden: true, readOnly: true });
    c.setAttribute("role", "alert"); l.append(i); f.append(u, l, c, b);
    f.onsubmit = async e => { e.preventDefault(); b.disabled = true; c.textContent = ""; try { await volaj("resetPassword", { oobCode: kod, newPassword: i.value }); ukaz(t("Heslo je zmenené", "Password changed"), t("Prihláste sa v appke novým heslom. ", "Sign in to the app with your new password. ") + naPloche, domov()); } catch (x) { if (/WEAK_PASSWORD|PASSWORD_DOES/.test(x.message)) c.textContent = t("Heslo je príliš slabé, skúste dlhšie.", "The password is too weak, try a longer one."); else if (x.message === "SIET") c.textContent = t("Bez spojenia, skúste znova.", "No connection, try again."); else return chyba(x); b.disabled = false; } };
    ukaz(t("Nastavte si nové heslo", "Set a new password"), email, f); i.focus();
  };
  (async () => {
    if (!kod || !U?.kluc) throw new Error("CHYBA");
    if (rezim === "resetPassword") return heslo();
    if (rezim === "verifyEmail" || rezim === "verifyAndChangeEmail") { await volaj("update", { oobCode: kod }); return ukaz(t("E-mail je potvrdený", "Your e-mail is confirmed"), t("Ďakujeme. Teraz môžete pozvať priateľa a plánovať spolu. ", "Thank you. You can now invite a friend and plan together. ") + naPloche, domov()); }
    if (rezim === "recoverEmail") { await volaj("update", { oobCode: kod }); return ukaz(t("Pôvodný e-mail je späť", "Your previous e-mail is back"), t("Ak ste zmenu nerobili vy, nastavte si v appke aj nové heslo cez Zabudnuté heslo.", "If you did not make the change, also set a new password in the app with Forgotten password."), domov()); }
    throw new Error("CHYBA");
  })().catch(chyba);
})();
