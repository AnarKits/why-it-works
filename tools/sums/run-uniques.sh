#!/bin/sh
# Tries every unique item on each worked skill, four skills at a time, and writes data/sums/uniques/<id>.json.
# usage: WIW_WORK=<work folder> tools/sums/run-uniques.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/uniques"; cd "$WIW_WORK/pob/src/src"
printf '%s\n' "$@" | xargs -P 4 -I{} timeout 500 "$WIW_WORK/ljsrc/src/luajit" "$HERE/uniques.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/{}.json" "$ROOT/data/sums/uniques/{}.json"
