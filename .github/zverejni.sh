#!/bin/bash
# Uloží obnovené údaje do repozitára. Použitie: zverejni.sh "správa" súbory…
git config user.name "letenky-bot"; git config user.email "letenky-bot@users.noreply.github.com"
m="$1"; shift; for f in "$@"; do [ -e "$f" ] && git add "$f"; done
git diff --cached --quiet && exit 0
git commit -q -m "$m"
for i in 1 2 3 4; do git pull -q --rebase -X theirs && git push -q && exit 0; sleep 5; done; exit 1
