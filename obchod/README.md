# Verzia pre App Store (vetva `app-store`)

Skladá sa z tej istej appky ako web: `node zostav.js` vytvorí `www/`, `npx cap sync ios` ju vloží do iOS projektu. Obchodné rozdiely sú v `obchod.js`.

Zber letov: `OBCHOD=1 node ../zber.js` (len Travelpayouts) zapíše `data/data.js`.

| Prekážka | Stav |
|---|---|
| Priame ceny Ryanair a Wizz Air | nahradené zdrojom Travelpayouts; podmienky pre mobilné appky treba potvrdiť |
| Ceny, hodnotenia a fotky hotelov | odstránené, ostal odkaz na Booking |
| Open-Meteo (len nekomerčne) | nahradené MET Norway |
| Len zabalený web (4.2) | widget na ploche, pripomienky v telefóne, doklady offline; výsledok schválenia neistý |
| Súkromie, licencie, zmazanie účtu | v appke po slovensky aj anglicky, podpora na webe v `podpora.html` |

Natívne doplnky sú v `ios/App/App/WidgetPlugin.swift`: údaje pre widget, náhľad PDF dokladu, udalosť v kalendári a prihlásenie v Kľúčenke. Najstarší iOS je 17.5, staršie nepoznajú farby `light-dark()`. Režim vývojára je len na webe.

Čerstvé ceny pripravuje každý deň `.github/workflows/obchod-ceny.yml` do `docs/obchod.json`.

## Čo musí spraviť majiteľ
1. Účet Apple Developer (99 USD ročne) a vyhlásenie obchodníka pre EÚ.
2. Písomný súhlas Travelpayouts s použitím údajov v appke.
3. Názov a `appId` v `capacitor.config.json` nechať potvrdiť právnikovi. Widget používa `appId`.widget a App Group `group.sk.cistyulet.app`, pri zmene treba upraviť oboje.
4. Podmienky používania od právnika.

Potom ostáva podpis, správy zo servera cez APNs a TestFlight.
