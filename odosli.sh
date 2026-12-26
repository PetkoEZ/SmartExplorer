#!/bin/sh
# Stiahne zmeny (odosli.sh stiahni) alebo odošle nové ceny z tohto počítača.
cd "$(dirname "$0")" || exit 1
if [ "$1" = stiahni ]; then git pull -q --rebase --autostash -X theirs; exit; fi
git add docs/data.js docs/historia.js docs/ceny.js docs/mesta stav*.json
git diff --cached --quiet && exit 0
git commit -q -m "Ceny $(date -u +%F) (počítač)" && git pull -q --rebase --autostash -X theirs && git push -q
