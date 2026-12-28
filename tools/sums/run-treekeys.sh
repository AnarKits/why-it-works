#!/bin/sh
# Tries every keystone within 14 points of each skill's full tree, four skills at a time: writes data/sums/treekeys/<id>.json.
# usage: WIW_WORK=<work folder> tools/sums/run-treekeys.sh      (after run-trees.sh)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"; export WIW_ARMOUR=1
mkdir -p "$ROOT/data/sums/treekeys"; cd "$WIW_WORK/pob/src/src"
ls "$ROOT/data/sums/tree" | sed 's/.json$//' | xargs -P 4 -I{} "$WIW_WORK/ljsrc/src/luajit" "$HERE/treekeys.lua" "$HERE/jobs/{}.json" "$ROOT/data/sums/tree/{}.json" "$ROOT/data/sums/treekeys/{}.json"
