#!/usr/bin/env python3
"""Copies two tables out of Path of Building's data: a monster's base Life and base damage at each level.
usage: WIW_WORK=<work folder> python3 tools/sums/monster.py   (writes data/monster.json)
The page maker uses the Life figure as a yardstick beside a page's damage. Nothing is worked out here."""
import json, os, re, sys

work = os.environ.get('WIW_WORK') or sys.exit('set WIW_WORK to the work folder (see tools/README.md)')
src = open(os.path.join(work, 'pob', 'src', 'src', 'Data', 'Misc.lua'), encoding='utf-8').read()
out = {'from': 'Path of Building, Data/Misc.lua', 'what': 'base figures for a monster at each level, before anything is added for its kind'}
for key, name in (('monsterLifeTable', 'life'), ('monsterDamageTable', 'damage')):
    m = re.search(key + r'\s*=\s*\{([^}]*)\}', src)
    vals = [float(x) for x in re.findall(r'[-\d.]+', m.group(1))]
    out[name] = {str(i + 1): round(v, 2) for i, v in enumerate(vals)}
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
json.dump(out, open(os.path.join(root, 'data', 'monster.json'), 'w'), separators=(',', ':'))
print('wrote data/monster.json:', len(out['life']), 'levels')
