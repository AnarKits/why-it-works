#!/bin/sh
# Reads how a worked skill plays off the calculator (reach.lua), four at a time, and writes data/sums/reach/<id>.json.
# usage: WIW_WORK=<work folder> tools/sums/run-reach.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/reach"; cd "$WIW_WORK/pob/src/src"
printf '%s\n' "$@" | xargs -P 4 -I{} timeout 500 "$WIW_WORK/ljsrc/src/luajit" "$HERE/reach.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/{}.json" "$ROOT/data/sums/reach/{}.json"
