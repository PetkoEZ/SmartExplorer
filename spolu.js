/* Spoločné pre zber a pripomienky: dnešný deň a správa správcovi cez ntfy. */
const { execFileSync } = require("child_process");
async function upozorni(nadpis, text, odkaz, akcie = []) {
  if (process.argv.includes("--ticho")) return false;
  let ok = false;
  if (process.env.NTFY_TEMA) await fetch("https://ntfy.sh/", { method: "POST", body: JSON.stringify({ topic: process.env.NTFY_TEMA, title: nadpis, message: text, tags: ["airplane"], ...(process.env.APP_URL && { click: process.env.APP_URL + (odkaz || ""), ...(akcie.length && { actions: akcie.slice(0, 3).map(([label, h]) => ({ action: "view", label, url: process.env.APP_URL + h })) }) }) }), signal: AbortSignal.timeout(15000) })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); ok = true; }).catch(e => console.error("ntfy:", e.message));
  if (process.env.DISPLAY) try { execFileSync("notify-send", ["-a", "Čistý úlet", "-i", "airplane-mode", nadpis, text], { timeout: 10000 }); } catch {}
  return ok;
}
const denSK = t => new Date(t).toLocaleDateString("sv", { timeZone: "Europe/Bratislava" });
module.exports = { upozorni, denSK };
