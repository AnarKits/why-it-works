#!/bin/sh
# Tries every unique item on each worked skill, four at a time, at levels 65, 52 and 41, and writes data/sums/uniques/<id>.json, uniques-52 and uniques-41.
# usage: WIW_WORK=<work folder> tools/sums/run-uniques.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/uniques" "$ROOT/data/sums/uniques-52" "$ROOT/data/sums/uniques-41"; cd "$WIW_WORK/pob/src/src"
for id in "$@"; do echo "$id 65 uniques"; echo "$id 52 uniques-52"; echo "$id 41 uniques-41"; done |
  xargs -P 4 -L 1 sh -c 'timeout 500 "$1/ljsrc/src/luajit" "$2/uniques.lua" "$2/jobs/$4.json" "$3/data/sums/$4.json" "$3/data/sums/$6/$4.json" "$5"' _ "$WIW_WORK" "$HERE" "$ROOT"
