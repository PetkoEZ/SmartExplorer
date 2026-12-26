#!/bin/bash
# Vloží bezplatný kľúč Travelpayouts (ďalšie aerolínky). Kľúč ostane len v tomto počítači, do repozitára sa nedostane.
cd "$(dirname "$0")" || exit 1
F="${LETENKY_DIR:-$HOME/.config/letenky}/env"
read -rsp "Vložte API token z travelpayouts.com a stlačte Enter (nezobrazí sa): " K; echo
[[ "$K" =~ ^[A-Za-z0-9]{16,64}$ ]] || { echo "To nevyzerá ako token. Nič som neuložil."; exit 1; }
C=$(printf 'header = "X-Access-Token: %s"\n' "$K" | curl -s -m 20 -o /dev/null -w '%{http_code}' -K - "https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=VIE&departure_at=$(date -d '+1 month' +%Y-%m)&one_way=true&direct=true&currency=eur&limit=1")
case "$C" in 200) ;; 401|403) echo "Travelpayouts tento token neprijal. Skontrolujte, či je účet pripojený k programu Aviasales."; exit 1;; *) echo "Token sa nepodarilo overiť (odpoveď $C). Skúste neskôr."; exit 1;; esac
umask 077; mkdir -p "$(dirname "$F")"; touch "$F"; T=$(mktemp "$F.XXXX"); grep -v '^TRAVELPAYOUTS_TOKEN=' "$F" > "$T"; echo "TRAVELPAYOUTS_TOKEN=$K" >> "$T"; mv "$T" "$F"
echo "Kľúč je overený a uložený. Doplním lety ďalších aeroliniek, trvá to asi 5 minút…"
[ "$1" = --len-uloz ] || { systemctl --user start letenky.service && journalctl --user -u letenky.service -n 25 --no-pager -o cat | grep -E 'aerolínie|Spolu|skontrolované'; }
