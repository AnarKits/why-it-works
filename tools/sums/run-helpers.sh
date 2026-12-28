#!/bin/sh
# Works out what other skills (a curse, a banner) add to a worked skill, four at a time, and writes data/sums/helpers/<id>.json.
# Which skills are tried, and what we take as true (the banner planted, say), is in content/helpers.json.
# usage: WIW_WORK=<work folder> tools/sums/run-helpers.sh id [id ...]     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$ROOT/data/sums/helpers"; cd "$WIW_WORK/pob/src/src"
printf '%s\n' "$@" | xargs -P 4 -I{} timeout 500 "$WIW_WORK/ljsrc/src/luajit" "$HERE/helpers.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/{}.json" "$ROOT/data/sums/helpers/{}.json" "$ROOT/content/helpers.json"
