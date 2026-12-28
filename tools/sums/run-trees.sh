#!/bin/sh
# Works out the full passive tree for each skill named, four at a time, and checks each finished tree one passive at a time.
# usage: WIW_WORK=<work folder> tools/sums/run-trees.sh lightning-arrow comet ...   (about 5 minutes a skill)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); PY=${WIW_PYTHON:-python3}
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"; export WIW_ARMOUR=1 HERE ROOT PY
mkdir -p "$ROOT/data/sums/tree" "$WIW_WORK/treelog"
g++ -O3 -shared -fPIC -o "$WIW_WORK/libtreesearch.so" "$HERE/treesearch.cpp"
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c '
  "$PY" "$HERE/treeplan.py" {} --copies 1 --out "$WIW_WORK/treelog/{}.json" > "$WIW_WORK/treelog/{}.txt" 2>&1 || { echo "{}: FAILED"; exit 0; }
  cd "$WIW_WORK/pob/src/src"; ok=yes
  for w in 1 1j 2 2j; do r=$("$WIW_WORK/ljsrc/src/luajit" "$HERE/treecheck.lua" "$HERE/jobs/{}.json" 65 "$WIW_WORK/treelog/{}.json" $w 2>&1 | tail -1); echo "$r" >> "$WIW_WORK/treelog/{}.txt"
    echo "$r" | "$PY" -c "import sys,json; s=sys.stdin.read(); sys.exit(0 if s.startswith(\"no jewel\") else (lambda d: abs(d[\"off\"])>1e-6 or bool(d[\"bad\"]) or d[\"used\"]!=d[\"taken\"])(json.loads(s)))" || ok="no ($w)"; done
  echo "{}: checked $ok"; [ "$ok" = yes ] && cp "$WIW_WORK/treelog/{}.json" "$ROOT/data/sums/tree/{}.json"; true'
