"use strict";
/* Doklady k výletu (palubné lístky, rezervácie, vstupenky). Sú len v tomto zariadení (IndexedDB), nikam sa neposielajú. */
let dokDb = null; const DOK = {}, MAXDOK = 15e6;
const dokOtvor = () => dokDb ??= new Promise((ok, zle) => { const r = indexedDB.open("letenky", 1); r.onupgradeneeded = () => r.result.createObjectStore("doklady", { keyPath: "i" }).createIndex("v", "v"); r.onsuccess = () => ok(r.result); r.onerror = () => { dokDb = null; zle(r.error); }; });
const dokAkcia = async (m, f) => { const db = await dokOtvor(); return new Promise((ok, zle) => { const t = db.transaction("doklady", m), r = f(t.objectStore("doklady")); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => zle(t.error); }); };
async function dokNacitaj(id) { if (DOK[id]) return; DOK[id] = []; try { DOK[id] = (await dokAkcia("readonly", s => s.index("v").getAll(id))).map(({ i, n, t, k }) => ({ i, n, t, k })).sort((a, b) => a.k - b.k); } catch { DOK[id] = []; } if (DOK[id].length) kresli(); }
async function dokPridaj(x, subory) {
  const id = idV(x); let zle = "";
  for (const f of subory) { if (!/^image\/|^application\/pdf$/.test(f.type)) { zle = T("Pridať sa dá obrázok alebo PDF."); continue; } if (f.size > MAXDOK) { zle = T("Súbor je priveľký, najviac 15 MB."); continue; }
    try { const d = { i: ucHex(crypto.getRandomValues(new Uint8Array(8))), v: id, n: f.name.slice(0, 80), t: f.type, k: Date.now(), d: await f.arrayBuffer() }; await dokAkcia("readwrite", s => s.put(d)); (DOK[id] ??= []).push({ i: d.i, n: d.n, t: d.t, k: d.k }); } catch { zle = T("Súbor sa nepodarilo uložiť, v telefóne asi nie je miesto."); } }
  navigator.storage?.persist?.().catch(() => {}); if (!ULO.some(u => u.id === id)) { pridajUlo(x); uloz(); pocetUlo(); } P.dokChyba = zle; kresli();
}
async function dokUkaz(x, d) {
  const z = await dokAkcia("readonly", s => s.get(d.i)).catch(() => null); if (!z) return; const b = new Blob([z.d], { type: z.t }), u = URL.createObjectURL(b), obr = z.t.startsWith("image/"), TF = window.OBCHOD?.telefon(), b64 = TF && !obr ? await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ok(""); r.readAsDataURL(b); }) : "";
  panel(d.n, () => { const O = []; if (obr) { const i = el("img", "dokobr"); i.src = u; i.alt = d.n; O.push(i); } else O.push(el("p", "", T("PDF sa otvorí na celú obrazovku.")));
    const w = el("div", "kup"), o = ext(T("Otvoriť"), u, "hl"); if (!obr) w.append(TF ? tlac(T("Otvoriť"), () => TF.ukaz({ meno: d.n, data: b64 }).catch(() => zlyOdkaz(T("Súbor sa nepodarilo otvoriť."))), "hl") : o); const f = new File([b], d.n, { type: z.t }); if (navigator.canShare?.({ files: [f] })) w.append(tlac(T("Poslať alebo uložiť"), () => navigator.share({ files: [f] }).catch(() => {}), "", "zdiel"));
    const m = tlac(T("Odstrániť"), async () => { if (!m.dataset.i) { m.dataset.i = 1; m.textContent = T("Naozaj odstrániť?"); return; } await dokAkcia("readwrite", s => s.delete(d.i)); DOK[idV(x)] = DOK[idV(x)].filter(y => y.i !== d.i); $("panel").close(); kresli(); }); w.append(m); O.push(w); return O; });
  $("panel").addEventListener("close", () => setTimeout(() => URL.revokeObjectURL(u), 60000), { once: true });
}
function dokKarta(x) {
  const id = idV(x); dokNacitaj(id); const l = DOK[id] || [], k = el("section", "karta dok"), h = el("div", "vrch"), i = el("input"), p = el("label", "dokp"); h.append(el("h3", "", T("Letenky a doklady")), info(T("Kde sú uložené"), T("Len v tomto telefóne, preto fungujú aj bez internetu. Nikam sa neposielajú a priateľ ich nevidí."), T("Originál si nechajte aj v e-maile. Ak vymažete údaje prehliadača, doklady zmiznú."))); k.append(h);
  for (const d of l) { const b = tlac("", () => dokUkaz(x, d), "dokr"); b.append(ik(d.t.startsWith("image/") ? "listok" : "zoz"), el("span", "", d.n), ik("dalej")); k.append(b); }
  i.type = "file"; i.accept = "image/*,application/pdf"; i.multiple = true; i.onchange = () => dokPridaj(x, [...i.files]); p.append(ik("plus"), l.length ? T("Pridať ďalší") : T("Pridať palubný lístok alebo rezerváciu"), i); k.append(p); if (P.dokChyba) k.append(el("p", "chyba", P.dokChyba)); return k;
}
