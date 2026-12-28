#!/bin/sh
# Writes data/sums/tabs.json: every tab inside each worked skill's own tooltip, in the game's words, at the gem level of the level 65 sums.
# and data/sums/tabs-others.json: the same for every skill on the names list that is not worked out, at gem level 14.
# usage: WIW_WORK=<work folder> tools/sums/run-tabs.sh     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
LIST=$(mktemp); REST=$(mktemp); trap 'rm -f "$LIST" "$REST"' EXIT
python3 - "$ROOT" > "$LIST" <<'PY'
import json, glob, os, sys
root = sys.argv[1]
for f in sorted(glob.glob(root + '/content/*.json')):
    c = json.load(open(f))
    if not isinstance(c, dict) or c.get('kind') != 'skill': continue
    slug = c['slug']
    part = json.load(open(f'{root}/tools/sums/jobs/{slug}.json')).get('part', 1)
    if isinstance(part, dict): part = part.get('part', 1)
    print(f"{c['name']}={json.load(open(f'{root}/data/sums/{slug}.json'))['levels']['65']['gemLevel']}={part}")
PY
python3 - "$ROOT" > "$REST" <<'PY'
import json, sys
for x in json.load(open(sys.argv[1] + '/data/names.json'))['names']:
    if x['kind'] == 'Skill' and not x.get('worked'): print(x['name'] + '=14=1')
PY
cd "$WIW_WORK/pob/src/src"
tr '\n' '\0' < "$LIST" | xargs -0 "$WIW_WORK/ljsrc/src/luajit" "$HERE/tabs.lua" "$ROOT/data/sums/tabs.json" &
tr '\n' '\0' < "$REST" | xargs -0 "$WIW_WORK/ljsrc/src/luajit" "$HERE/tabs.lua" "$ROOT/data/sums/tabs-others.json"
wait
