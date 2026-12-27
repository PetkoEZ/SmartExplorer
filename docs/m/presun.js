"use strict";
/* Stránka mesta slúži len na náhľad v správe. Hneď otvorí appku s tým istým výletom (časť adresy za #). */
{ const u = document.currentScript.src.replace(/m\/presun\.js.*$/, "") + location.search + location.hash; location.replace(u); addEventListener("DOMContentLoaded", () => { document.getElementById("dalej").href = u; }); }
