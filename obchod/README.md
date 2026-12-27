# Verzia pre App Store (vetva `app-store`)

Skladá sa z tej istej appky ako web: `node zostav.js` vytvorí `www/`, `npx cap sync ios` ju vloží do iOS projektu. Obchodné rozdiely sú v `obchod.js`.

Zber letov: `OBCHOD=1 node ../zber.js` (len Travelpayouts) zapíše `data/data.js`.

| Prekážka | Stav |
|---|---|
| Priame ceny Ryanair a Wizz Air | nahradené zdrojom Travelpayouts; podmienky pre mobilné appky treba potvrdiť |
| Ceny, hodnotenia a fotky hotelov | odstránené, ostal odkaz na Booking |
| Open-Meteo (len nekomerčne) | nahradené MET Norway |
| Len zabalený web (4.2) | widget na ploche, pripomienky v telefóne, doklady offline; výsledok schválenia neistý |
| Súkromie, licencie, zmazanie účtu | v appke; texty sú návrh, chýba prevádzkovateľ a kontakt |

## Čo musí spraviť majiteľ
1. Účet Apple Developer (99 USD ročne) a vyhlásenie obchodníka pre EÚ.
2. Doplniť prevádzkovateľa a kontakt v `sukromie.html`, dať texty skontrolovať.
3. Potvrdiť u Travelpayouts použitie údajov v appke a získať partnerské číslo.
4. Potvrdiť názov a `appId` v `capacitor.config.json`. Widget používa `appId`.widget a App Group `group.sk.lacneletenky.app`, pri zmene treba upraviť oboje.

Potom ostáva podpis, správy zo servera cez APNs, denný zber na serveri (`obchod.json`) a TestFlight.
