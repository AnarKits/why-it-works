#!/bin/bash
# Every check, in small pieces, each result kept on disk. usage: tools/check.sh [site] [other] [browser] [again]
#   no word: all three kinds. "again": only the browser tests that have not passed yet (after a failure or a restart).
# Results go to $WIW_CHECK (default /tmp/wiw-check). The last lines say how many passed and name what failed.
cd "$(dirname "$0")/.." || exit 1
O=${WIW_CHECK:-/tmp/wiw-check}; mkdir -p "$O/site" "$O/page"; export NODE_PATH=$(npm root -g)
want() { [ $# -eq 0 ] && return 0; for a in "$@"; do [ "$a" = "$K" ] && return 0; done; return 1; }
ARGS=(); AGAIN=; for a in "$@"; do [ "$a" = again ] && AGAIN=1 || ARGS+=("$a"); done; [ -n "$AGAIN" ] && [ ${#ARGS[@]} -eq 0 ] && ARGS=(browser)
BAD=0
K=site; if want "${ARGS[@]}"; then
  rm -f "$O"/site/*; seq 0 11 | xargs -P4 -I{} sh -c "SHARD={}/12 timeout 300 node --require ./tools/dev/shard.js site/test/index.js > $O/site/{}.txt 2>&1"
  n=$(cat "$O"/site/*.txt | grep -c "^ok"); f=$(cat "$O"/site/*.txt | grep -c "^not ok"); echo "site: $n passed, $f failed"; cat "$O"/site/*.txt | grep "^not ok"; BAD=$((BAD + f))
fi
K=other; if want "${ARGS[@]}"; then
  ls site/checks/*.test.js | grep -v page | xargs timeout 300 node --test > "$O/other.txt" 2>&1
  n=$(grep -c "^ok\|^# pass [1-9]" "$O/other.txt"); p=$(sed -n 's/^# pass //p' "$O/other.txt"); f=$(sed -n 's/^# fail //p' "$O/other.txt"); echo "other: ${p:-0} passed, ${f:-?} failed"; grep "^not ok" "$O/other.txt"; BAD=$((BAD + ${f:-1}))
fi
K=browser; if want "${ARGS[@]}"; then
  # one test in each process, two at a time; a test written in a loop (a wide screen, a phone) runs both its turns in one
  grep -oE "(^| )it\((\`|')[^\`'\$]+" site/checks/page.test.js | sed -E "s/^ ?it\(.//" > "$O/page/names"
  [ -z "$AGAIN" ] && rm -f "$O"/page/*.txt
  i=0; while read -r n; do i=$((i + 1)); [ -n "$AGAIN" ] && [ -f "$O/page/$i.txt" ] && grep -q "^# fail 0" "$O/page/$i.txt" && grep -q "^# pass [1-9]" "$O/page/$i.txt" && continue; printf '%s\0%s\0' "$i" "$n"; done < "$O/page/names" |
    xargs -0 -r -n2 -P2 sh -c 'p=$(printf "%s" "$2" | sed "s/[][().*+?^$|\\\\]/\\\\&/g"); timeout 300 node --test --test-reporter=tap --test-name-pattern="^$p" site/checks/page.test.js > '"$O"'/page/$1.txt 2>&1' _
  p=0; f=0; i=0; while read -r n; do i=$((i + 1)); a=$(sed -n 's/^# pass //p' "$O/page/$i.txt" 2>/dev/null); b=$(sed -n 's/^# fail //p' "$O/page/$i.txt" 2>/dev/null)
    if [ -z "$a" ] || [ "${a:-0}" = 0 ] || [ "${b:-1}" != 0 ]; then f=$((f + 1)); echo "  failed or cut off: $n"; grep -hE "^ +(error:|expected:|actual:)" "$O/page/$i.txt" 2>/dev/null | head -3; else p=$((p + a)); fi; done < "$O/page/names"
  echo "browser: $p passed, $f failed"; BAD=$((BAD + f))
fi
[ "$BAD" = 0 ] && echo "all passed" || { echo "$BAD failed"; exit 1; }
