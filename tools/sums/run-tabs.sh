#!/bin/sh
# Writes data/sums/tabs.json: every tab inside each worked skill's own tooltip, in the game's words, at the gem level of the level 65 sums.
# usage: WIW_WORK=<work folder> tools/sums/run-tabs.sh     (run the skills' own sums first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
LIST=$(mktemp); trap 'rm -f "$LIST"' EXIT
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
cd "$WIW_WORK/pob/src/src"
tr '\n' '\0' < "$LIST" | xargs -0 "$WIW_WORK/ljsrc/src/luajit" "$HERE/tabs.lua" "$ROOT/data/sums/tabs.json"
