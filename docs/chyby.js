"use strict";
/* Chyby appky pre režim vývojára. Pošle sa len text chyby, miesto v kóde, obrazovka, verzia a typ telefónu; bez účtu, adresy stránky a toho, čo človek hľadal.
   Skript je prvý, aby zachytil aj chybu pri štarte. Rovnaká chyba sa z toho istého typu telefónu uloží raz za deň. */
(() => {
  const U = navigator.userAgent, poslane = new Set();
  const system = () => { const m = /iPhone OS (\d+)/.exec(U) || /CPU OS (\d+)/.exec(U), a = /Android (\d+)/.exec(U), p = /EdgA?\/|EdgiOS/.test(U) ? "Edge" : /SamsungBrowser/.test(U) ? "Samsung" : /Firefox|FxiOS/.test(U) ? "Firefox" : /Chrome|CriOS/.test(U) ? "Chrome" : /Safari/.test(U) ? "Safari" : "iný"; return `${m ? "iOS " + m[1] : a ? "Android " + a[1] : /Windows/.test(U) ? "Windows" : /Mac/.test(U) ? "Mac" : "Linux"}, ${p}`; };
  // Text môže obsahovať adresu alebo e-mail, tie nikdy neposielame.
  const cisty = t => String(t || "").replace(/https?:\/\/\S+/g, "…").replace(/\S+@\S+/g, "…").replace(/["'„“`][^"'„“`]{25,}["'„“`]/g, "…").replace(/\d{5,}/g, "…").slice(0, 200);
  const miesto = s => [...String(s || "").matchAll(/([\w-]+\.js)(?:\?v=\d+)?:(\d+):(\d+)/g)].slice(0, 3).map(m => `${m[1]}:${m[2]}:${m[3]}`).join(" < ");
  const odtlacok = t => { let a = 2166136261, b = 5381; for (const c of t) { a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; b = (Math.imul(b, 33) + c.codePointAt(0)) >>> 0; } return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0"); };
  window.chybaPosli = (e, kde0 = "") => {
    try {
      const K = window.UCET, t = cisty(e?.message || e), kde = miesto(e?.stack) || miesto(kde0);
      // Výpadok siete a cudzie doplnky prehliadača nie sú chyba appky.
      if (!K?.projekt || !kde || !t || poslane.size >= 3 || /Script error|AbortError|TimeoutError|NetworkError|Failed to fetch|Load failed|QuotaExceeded|ResizeObserver/i.test(`${e?.name} ${t}`)) return;
      const den = new Date().toISOString().slice(0, 10), v = window.VERZIA?.c || "?", s = system(), id = den + "-" + odtlacok([v, s, t, kde].join("|")); if (poslane.has(id)) return; poslane.add(id);
      const f = { t, kde, v, s, o: String(document.body?.dataset.okno || "štart").slice(0, 20), d: den };
      fetch(`${K.data || "https://firestore.googleapis.com"}/v1/projects/${K.projekt}/databases/(default)/documents/chyby?documentId=${id}`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(f).map(([k, h]) => [k, { stringValue: h }])) }) }).catch(() => {});
    } catch {}
  };
  addEventListener("error", e => { if (e.message) window.chybaPosli(e.error || e.message, `${e.filename}:${e.lineno}:${e.colno}`); });
  addEventListener("unhandledrejection", e => window.chybaPosli(e.reason));
})();
