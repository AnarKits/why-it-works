#!/bin/sh
# The full tree for a build that plays a worked skill as another class than the skill's own page does.
# Works in a copy, so nothing of it lands among the worked skills. Writes data/sums/builds/{,tree/,treekeys/,wear/}<build>.json, tools/sums/builds/<build>.json and data/planner/<build>*.build.
# usage: WIW_WORK=<work folder> WIW_PYTHON=<python with numpy> tools/sums/run-build-trees.sh <build> <skill page>     then python3 tools/wear-pages.py and python3 tools/make-pages.py     (about 5 minutes)
set -e
B=$1; SKILL=$2; ROOT=$(cd "$(dirname "$0")/../.." && pwd); : "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"; export WIW_ARMOUR=1
PY=${WIW_PYTHON:-python3}; C=$WIW_WORK/tree-$B; T=$C/tools/sums; D=$C/data/sums; LJ=$WIW_WORK/ljsrc/src/luajit; mkdir -p "$C"; cp -r "$ROOT/tools" "$ROOT/data" "$C/"
$PY - "$C" "$B" "$SKILL" <<'P'
import json, sys
c, slug, skill = sys.argv[1:]; b = next(x for x in json.load(open(f'{c}/data/builds.json'))['builds'] if x['slug'] == slug)
import os
own = f'{c}/tools/sums/builds/{slug}.json'  # a build that rests on a unique item has a job of its own, marked ownJob
j = json.load(open(own)) if os.path.exists(own) else {}
j = j if j.get('ownJob') else json.load(open(f'{c}/tools/sums/jobs/{skill}.json')); j['id'] = slug; j['class'] = b['cls']; json.dump(j, open(f'{c}/tools/sums/jobs/{slug}.json', 'w'), indent=1)
e = json.load(open(f'{c}/tools/sums/extras.json')); e[slug] = e.get(skill, []); json.dump(e, open(f'{c}/tools/sums/extras.json', 'w'))  # thrown or shot: its tree is searched from as far off as the skill's own
p = json.load(open(f'{c}/data/pages/{skill}.json')); p['class'] = b['cls']; p['name'] = b['name']; json.dump(p, open(f'{c}/data/pages/{slug}.json', 'w'))
P
"$T/run.sh" "$B" < /dev/null
$PY "$T/treeplan.py" "$B" --copies 1 --out "$D/tree/$B.json" < /dev/null
cd "$WIW_WORK/pob/src/src"
for w in 1 1j 2 2j; do $LJ "$T/treecheck.lua" "$T/jobs/$B.json" 65 "$D/tree/$B.json" $w < /dev/null | tail -1; done   # a second program counts each tree again, one passive at a time: "off" must be 0 and "bad" empty
$PY "$T/treewalk.py" "$B" < /dev/null
$LJ "$T/treekeys.lua" "$T/jobs/$B.json" "$D/tree/$B.json" "$D/treekeys/$B.json" < /dev/null | tail -1
$PY "$T/wear.py" "$B" < /dev/null
mkdir -p "$ROOT/data/sums/builds/tree" "$ROOT/data/sums/builds/treekeys" "$ROOT/data/sums/builds/wear" "$ROOT/tools/sums/builds"
rm -f "$ROOT/data/planner/$B"*.build   # a tree that no longer holds a jewel leaves no file behind
cp "$D/$B.json" "$ROOT/data/sums/builds/"; cp "$D/tree/$B.json" "$ROOT/data/sums/builds/tree/"; cp "$D/treekeys/$B.json" "$ROOT/data/sums/builds/treekeys/"; cp "$D/wear/$B.json" "$ROOT/data/sums/builds/wear/"; cp "$T/jobs/$B.json" "$ROOT/tools/sums/builds/"; cp "$C/data/planner/$B"*.build "$ROOT/data/planner/"
