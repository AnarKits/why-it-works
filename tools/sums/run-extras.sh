#!/bin/sh
# Works out what a second weapon, a warcry or a far passive adds to a worked skill, and writes data/sums/extras/<id>.json.
# usage: WIW_WORK=<work folder> tools/sums/run-extras.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/extras"; cd "$WIW_WORK/pob/src/src"
printf '%s\n' "$@" | xargs -P 4 -I{} timeout 500 "$WIW_WORK/ljsrc/src/luajit" "$HERE/extras.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/{}.json" "$ROOT/data/sums/extras/{}.json" "$HERE/extras.json"
