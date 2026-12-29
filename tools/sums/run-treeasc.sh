#!/bin/sh
# What a build's ascendancy passives do together on top of its full tree: writes data/sums/treeasc/<id>.json for every skill that has
# data/sums/ascendancy/<id>.json. Run run-trees.sh and make-pages.py first.
# usage: WIW_WORK=<work folder> WIW_ARMOUR=1 tools/sums/run-treeasc.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"; export WIW_ARMOUR=1
mkdir -p "$ROOT/data/sums/treeasc"; cd "$WIW_WORK/pob/src/src"
ls "$ROOT/data/sums/ascendancy" | sed 's/.json$//' | xargs -P 4 -I{} "$WIW_WORK/ljsrc/src/luajit" "$HERE/treeasc.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/tree/{}.json" "$ROOT/data/builds.json" "$HERE/ascendancies.json" "$ROOT/data/sums/treeasc/{}.json"
# the same for the builds with a job of their own (tools/sums/dress.py, run-build-trees.sh), on their own trees: data/sums/builds/treeasc/<build>.json
mkdir -p "$ROOT/data/sums/builds/treeasc"
ls "$ROOT/data/sums/builds/tree" | sed 's/.json$//' | xargs -P 4 -I{} "$WIW_WORK/ljsrc/src/luajit" "$HERE/treeasc.lua" "$HERE/builds/{}.json" "$ROOT/data/sums/builds/tree/{}.json" "$ROOT/data/builds.json" "$HERE/ascendancies.json" "$ROOT/data/sums/builds/treeasc/{}.json"
