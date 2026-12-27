"use strict";
/* Zloží web do www/ pre App Store: bez hotelov z Tripadvisoru, bez priamych cien Ryanairu a Wizz Airu, bez Open-Meteo. */
const fs = require("fs"), path = require("path"), K = path.join(__dirname, ".."), W = path.join(__dirname, "www"), z = f => fs.readFileSync(f, "utf8");
const nahrad = (s, ...p) => { for (const [a, b] of p) { if (s.split(a).length !== 2) throw new Error("Nenájdené práve raz: " + a.slice(0, 80)); s = s.replace(a, () => b); } return s; };
fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(W + "/mesta", { recursive: true });
for (const f of ["app.js", "jadro.js", "okruh.js", "okruhplan.js", "pamat.js", "hladaj.js", "miesto.js", "formy.js", "program.js", "tlac.js", "naceste.js", "fazy.js", "mapaprogramu.js", "radypam.js", "tipy.js", "doprava.js", "predajca.js", "prevas.js", "more.js", "jazyk.js", "verzia.js", "rady-en.js", "vyvojar.js", "fotky.js", "miesta.js", "rady.js", "sviatky.js", "mapa.js", "ucet.js", "ucet-nastavenie.js", "doklady.js", "styl.css", "ikona-192.png", "logo.svg"]) fs.copyFileSync(`${K}/docs/${f}`, `${W}/${f}`);
fs.writeFileSync(W + "/nove.js", "window.NOVE=[];\n");
fs.writeFileSync(W + "/en.js", z(`${K}/docs/en.js`).split("\n").filter(r => !/tripadvisor|xotelo|open-meteo/i.test(r)).join("\n")); // hotely s cenami v appke nie sú
fs.writeFileSync(W + "/trip.js", nahrad(z(`${K}/docs/trip.js`), ["https://services-api.ryanair.com/farfnd/v4/oneWayFares", ""], ["const r = await fetch(u, { signal: AbortSignal.timeout(20000) });", "const r = { ok: true, json: async () => ({}) };"]));
for (const f of ["hotely.js", "vycuc.js", "deti.js", "odchod.js"]) fs.writeFileSync(`${W}/${f}`, z(`${K}/docs/${f}`).replace(/https:\/\/(www\.tripadvisor|services-api\.ryanair)\.com[^"`?]*/g, "").replace(/Tripadvisor\w*/g, "webe predajcu").replace(/ cez open-meteo\.com/g, "")); // tieto časti sa v appke nevolajú
fs.writeFileSync(W + "/oblubene.js", z(`${K}/docs/oblubene.js`).replace(/\/\^https:[^/]*(?:\\\/[^/]*)*\/\.test\(v\[3\]\)/, "false")); // hotely s fotkami tu nie sú
fs.cpSync(`${K}/docs/fotky`, W + "/fotky", { recursive: true }); for (const f of ["obchod.js", "sukromie.html", "zdroje.html"]) fs.copyFileSync(`${__dirname}/${f}`, `${W}/${f}`);
const w = {}; new Function("window", z(`${K}/docs/fotky.js`))(w); new Function("window", z(__dirname + "/data/data.js"))(w);
if (w.DATA.zdroje.some(x => x.id !== "TP")) throw new Error("V údajoch je iný zdroj letov ako Travelpayouts"); if (w.DATA.lety.length < 200) throw new Error("Málo letov");
fs.copyFileSync(__dirname + "/data/data.js", W + "/data.js"); fs.writeFileSync(__dirname + "/data/obchod.json", JSON.stringify(w.DATA));
for (const f of fs.readdirSync(`${K}/docs/mesta`)) { const m = {}; new Function("window", z(`${K}/docs/mesta/${f}`))(m); for (const x of Object.values(m.MESTO)) x.hotely = []; fs.writeFileSync(`${W}/mesta/${f}`, `window.MESTO=Object.assign(window.MESTO||{},${JSON.stringify(m.MESTO)});\n`); }
const h = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const LIC = l => { const m = /^CC (BY(?:-SA)?) (\d\.\d)( de)?$/.exec(l); return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? "de/" : ""}` : l === "CC0" ? "https://creativecommons.org/publicdomain/zero/1.0/" : l === "FAL" ? "https://artlibre.org/licence/lal/en/" : ""; }, von = (u, t) => `<a target="_blank" rel="noopener" href="${h(u)}">${h(t)}</a>`;
fs.writeFileSync(W + "/zdroje.html", nahrad(z(__dirname + "/zdroje.html"), ["<!--FOTKY-->", Object.entries(w.FOTKY).map(([m, f]) => `<li>${h(m)}: ${von("https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(f[2].replace(/ /g, "_")), f[2])}, ${h(f[0])}, ${LIC(f[1]) ? von(LIC(f[1]), f[1]) : h(f[1])}</li>`).join("\n")]));
fs.writeFileSync(W + "/index.html", nahrad(z(`${K}/docs/index.html`).replace(/\?v=\d+/g, ""),
  [" https://services-api.ryanair.com https://api.open-meteo.com https://archive-api.open-meteo.com https://commons.wikimedia.org https://upload.wikimedia.org", " https://petkoez.github.io https://api.met.no"], ["https://dynamic-media-cdn.tripadvisor.com ", ""], ["frame-src blob:", "frame-src 'self' blob:"],
  ['<link rel="manifest" href="manifest.webmanifest">\n', ""], ['<link rel="apple-touch-icon" href="ikona-180.png">\n', ""], ['<script defer src="upozornenia.js"></script>', '<script defer src="obchod.js"></script>']));
const zle = fs.readdirSync(W, { recursive: true }).filter(f => /\.(js|html)$/.test(f) && f !== "app.js" && /tripadvisor|xotelo|open-meteo\.com|services-api\.ryanair|wizzair\.com/i.test(z(`${W}/${f}`))); if (zle.filter(f => f !== "jadro.js").length) throw new Error("Zakázaný zdroj v " + zle);
console.log(`www hotové: ${w.DATA.lety.length} letov, ${fs.readdirSync(W + "/mesta").length} miest`);
