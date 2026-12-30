#!/bin/bash
# The one way to put the site live (only when the owner says so): raises the version shown with the opening's dots (the date and which push of that day: V20261230.4, .5, then .1 again the next day), commits it, pushes master, waits until the new
# version is really out there, and checks that the pages answer. Everything else must be committed first. "bash tools/push.sh check" does everything but change, commit and push.
set -e
cd "$(dirname "$0")/.."
SRC=pluto/index.html; OUT=public/pluto/index.html; RE='const VERSION = "[0-9.]*"'
num() { grep -o "$RE" | grep -o '[0-9.]*[0-9]'; }
[ "$(git branch --show-current)" = master ] || { echo "not on master"; exit 1; }
git fetch -q origin
[ -z "$(git log --oneline HEAD..origin/master)" ] || { echo "origin has commits this copy hasn't"; exit 1; }
LEFT="$(git status --porcelain | grep -vE '^ M CLAUDE\.md$|^\?\? ' || true)"; [ -z "$LEFT" ] || { echo "not committed yet:"; echo "$LEFT"; exit 1; }
for f in $SRC $OUT; do [ "$(grep -c "$RE" $f)" = 1 ] || { echo "no version number in $f (build Pluto?)"; exit 1; }; done
TODAY="$(date +%Y%m%d)"; LIVE="$(git show origin/master:$OUT | num || true)"
if [ "${LIVE%.*}" = "$TODAY" ]; then N="$TODAY.$(( ${LIVE##*.} + 1 ))"; else N="$TODAY.$(( $(git reflog show origin/master --date=format:%Y%m%d | grep -c "{$TODAY}: update by push" || true) + 1 ))"; fi # (the live one's number and one more; its day over, or none yet: counted from today's pushes)
echo "live: V${LIVE:- none}, next: V$N"; git log --oneline origin/master..HEAD
[ "$1" = check ] && exit 0
sed -i "s/$RE/const VERSION = \"$N\"/" $SRC $OUT
git add $SRC $OUT
git diff --cached --quiet || git commit -q -m "V$N"
git push origin master
for i in $(seq 1 40); do H="$(curl -s "https://booze-elroy.com/pluto/index.html?c=$i" | num || true)"; if [ "$H" = "$N" ]; then echo "V$N is live after about $((i * 3)) s"; break; fi; [ $i = 40 ] && { echo "V$N NOT seen live after 2 minutes"; exit 1; }; sleep 3; done
for u in https://booze-elroy.com/ https://game.booze-elroy.com/ https://booze-elroy.com/pluto/beach.html "https://booze-elroy.com/pluto/$(grep -o 'assets/index-[A-Za-z0-9_-]*\.js' $OUT | head -1)"; do curl -s -o /dev/null -w "%{http_code} %{size_download} $u\n" "$u" & done; wait
