#!/bin/sh
# The full tree and the lines to look for on gear, for one Minion you set up yourself: the squire or the Demon Magus.
# Path of Building has neither, so a skeleton stands in (tools/sums/setups/<who>-tree.json) and counts as a Companion, as both of them do.
# Works in a copy, so nothing of it lands among the worked skills. Writes data/sums/setups/{tree,treekeys,wear}/<who>-tree.json and data/planner/<who>-tree*.build.
# usage: WIW_WORK=<work folder> tools/sums/run-setup-trees.sh squire "Skeletal Brute" "Level of all"     (or: magus "Skeletal Frost Mage" "Level of all|Cold")     then python3 tools/setup-trees.py
# PLAN=no keeps the tree already found in $WIW_WORK/treelog and does the rest again.
set -e
WHO=$1; export WIW_COMPANION="$2" WIW_SKIP="$3" WIW_ONE=1 WIW_ARMOUR=1; ID=$WHO-tree; I=$ID; export I
ROOT=$(cd "$(dirname "$0")/../.." && pwd); : "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
PY=${PY:-python3}; C=$WIW_WORK/setup-$WHO; LJ=$WIW_WORK/ljsrc/src/luajit; mkdir -p "$C" "$WIW_WORK/treelog"
cp -r "$ROOT/tools" "$ROOT/data" "$C/"; cp "$ROOT/tools/sums/setups/$ID.json" "$C/tools/sums/jobs/"; T=$C/tools/sums; D=$C/data/sums; FOUND=$WIW_WORK/treelog/$ID.json
[ "$PLAN" = no ] || $PY "$T/treeplan.py" "$ID" --copies "${COPIES:-4}" --out "$FOUND"
"$T/run.sh" "$ID" < /dev/null
cd "$WIW_WORK/pob/src/src"
for w in 1 1j 2 2j; do $LJ "$T/treecheck.lua" "$T/jobs/$ID.json" 65 "$FOUND" $w < /dev/null | tail -1; done   # a second program counts each tree again, one passive at a time
cp "$FOUND" "$D/tree/$ID.json"
$PY - "$C" "$ID" <<'P'
import json, sys
c, i = sys.argv[1:]; j = json.load(open(f'{c}/tools/sums/jobs/{i}.json'))
json.dump({'name': {'squire-tree': 'Squire', 'magus-tree': 'Demon Magus'}[i], 'class': j['class'], 'sockets': [], 'stand': f"Made for one Minion, with a {j['skill']} standing in. "}, open(f'{c}/data/pages/{i}.json', 'w'))
P
$PY "$T/treewalk.py" "$ID"
$LJ "$T/treekeys.lua" "$T/jobs/$ID.json" "$D/tree/$ID.json" "$D/treekeys/$ID.json" < /dev/null | tail -1
$PY "$T/wear.py" "$ID"
for k in tree treekeys wear; do mkdir -p "$ROOT/data/sums/setups/$k"; cp "$D/$k/$ID.json" "$ROOT/data/sums/setups/$k/"; done
cp "$D/$ID.json" "$ROOT/data/sums/setups/$ID.json"; cp "$C/data/planner/$ID"*.build "$ROOT/data/planner/"
