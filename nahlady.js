/* Náhľady odkazov do správ (WhatsApp, Messenger). Časť adresy za # sa serveru neposiela, preto má každé mesto vlastnú stránku
   docs/m/<mesto>.html (anglicky docs/m/en/) s fotkou a názvom, ktorá hneď otvorí appku. Spúšťa sa ručne, keď pribudne fotka mesta:
   node nahlady.js            vytvorí stránky
   node nahlady.js obrazky    vytvorí aj chýbajúce obrázky, potrebuje playwright a voliteľne CHROME=cesta k prehliadaču */
const fs = require("fs"), path = require("path"), J = require("./docs/jadro.js"), KDE = path.join(__dirname, "docs"), WEB = "https://petkoez.github.io/SmartExplorer/";
const fotky = () => { const w = {}; new Function("window", fs.readFileSync(path.join(KDE, "fotky.js"), "utf8"))(w); return w.FOTKY; };
const h = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function stranka(m, f, en) {
  const n = en ? J.anglicky(m) : m, s = J.slug(m), hore = en ? "../../" : "../", nad = en ? `Trip idea: ${n}` : `Tip na výlet: ${n}`, pop = en ? "Low-cost flights, hotel and programme with a price for the whole trip." : "Lacné letenky, hotel aj program s cenou za celý výlet.";
  return `<!doctype html>
<html lang="${en ? "en" : "sk"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'">
<meta name="robots" content="noindex">
<title>${h(nad)}</title>
<meta name="description" content="${h(pop)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${en ? "en_GB" : "sk_SK"}">
<meta property="og:title" content="${h(nad)}">
<meta property="og:description" content="${h(pop)}">
<meta property="og:url" content="${WEB}m/${en ? "en/" : ""}${s}.html">
<meta property="og:image" content="${WEB}m/${s}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="315">
<meta property="og:image:alt" content="${h(n)}">
<meta name="twitter:card" content="summary_large_image">
<script src="${hore}m/presun.js"></script>
</head>
<body>
<p><a id="dalej" href="${hore}">${en ? "Open the trip" : "Otvoriť výlet"}</a></p>
<p><small>${en ? "Photo" : "Foto"}: ${h(f[0])}, ${h(f[1])}, ${en ? "cropped" : "orezané"}, Wikimedia Commons</small></p>
</body>
</html>
`;
}
async function obrazky(F) {
  const { chromium } = require(process.env.PLAYWRIGHT || "playwright"), b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), p = await b.newPage({ viewport: { width: 800, height: 420 }, deviceScaleFactor: 0.75 });
  const u = f => `data:image/webp;base64,${fs.readFileSync(path.join(KDE, "fotky", f + ".webp")).toString("base64")}`, snim = async (html, kam) => { await p.setContent(html); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); await p.screenshot({ path: kam, type: "jpeg", quality: 72 }); };
  const styl = "<style>*{margin:0;box-sizing:border-box}body{width:800px;height:420px;overflow:hidden;font-family:sans-serif;color:#fff}img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}small{position:absolute;right:0;bottom:0;background:#070c16b3;padding:4px 10px;font-size:13px;max-width:100%}</style>";
  for (const [m, f] of Object.entries(F)) { const kam = path.join(KDE, "m", J.slug(m) + ".jpg"); if (!fs.existsSync(kam)) await snim(`${styl}<img src="${u(J.slug(m))}"><small>Foto: ${h(f[0])}, ${h(f[1])}, Wikimedia Commons</small>`, kam); }
  const uvod = path.join(KDE, "nahlad.jpg"); if (!fs.existsSync(uvod)) await snim(`${styl}<style>body{background:linear-gradient(140deg,#3555c8,#8b2f6b 60%,#d2361c);display:flex;flex-direction:column;justify-content:center;padding:0 60px}h1{font-size:64px;line-height:1.1}p{font-size:28px;margin-top:18px}svg{width:84px;margin-bottom:18px}</style><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"><g transform="rotate(45 12 12)"><path d="M10.5 13.5 3 11l1.5-1.5 7 .5L16 5.5c1-1 3-1.5 3.800-.8.7.8.2 2.800-.8 3.800L14.500 13l.5 7L13.500 21.500l-3-8-3.500 3.500v2.500L5.500 21l-1-2.500L2 17.500 3.500 16H6z"/></g></svg><h1>Kam vyrazíme?</h1><p>Super lacné výlety letecky zo Slovenska a okolia</p>`, uvod);
  await b.close();
}
function vsetko() {
  const F = fotky(); fs.mkdirSync(path.join(KDE, "m", "en"), { recursive: true });
  for (const [m, f] of Object.entries(F)) for (const en of [false, true]) fs.writeFileSync(path.join(KDE, "m", en ? "en" : "", J.slug(m) + ".html"), stranka(m, f, en));
  return F;
}
module.exports = { stranka, fotky };
if (require.main === module) { const F = vsetko(); if (process.argv[2] === "obrazky") obrazky(F).catch(e => { console.error(e); process.exitCode = 1; }); }
