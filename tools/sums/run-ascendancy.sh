#!/bin/sh
# Works out what each passive of one ascendancy adds to a worked skill, four at a time, and writes data/sums/ascendancy/<id>.json.
# Which ascendancy, and what we take as true (Tailwind at its full 10 stacks, say), is in ascendancies.json.
# usage: WIW_WORK=<work folder> tools/sums/run-ascendancy.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/ascendancy"; cd "$WIW_WORK/pob/src/src"
printf '%s\n' "$@" | xargs -P 4 -I{} timeout 500 "$WIW_WORK/ljsrc/src/luajit" "$HERE/ascendancy.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/{}.json" "$ROOT/data/sums/ascendancy/{}.json" "$HERE/ascendancies.json"
