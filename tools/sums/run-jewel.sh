#!/bin/sh
# Works out what From Nothing is worth to each worked skill, four at a time, and writes data/sums/jewel/<id>.json.
# usage: WIW_WORK=<work folder> tools/sums/run-jewel.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/jewel"; cd "$WIW_WORK/pob/src/src"
printf '%s\n' "$@" | xargs -P 4 -I{} timeout 170 "$WIW_WORK/ljsrc/src/luajit" "$HERE/jewel.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/{}.json" "$ROOT/data/sums/jewel/{}.json"
