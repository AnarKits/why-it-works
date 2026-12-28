#!/usr/bin/env python3
"""Starts a job file for one attack skill: the stand-in weapon at levels 41, 52 and 65 and its trade search.
The steps are then written by hand from rank.lua's ranking.
usage: WIW_WORK=<work folder> python3 tools/sums/newjob.py <id> <class> "<skill>" "<weapon kind>" <trade category> "<weapon word>" """
import json, os, subprocess, sys
i, cls, skill, kind, cat, word = sys.argv[1:7]
W = os.environ['WIW_WORK']; HERE = os.path.dirname(os.path.abspath(__file__))
r = subprocess.run([W + '/ljsrc/src/luajit', HERE + '/weapon.lua', kind, '41', '52', '65'], cwd=W + '/pob/src/src', capture_output=True, text=True, check=True)
w = json.loads(r.stdout); GEM = {'41': 11, '52': 13, '65': 14}; POOL = {'41': (450, 150), '52': (650, 225), '65': (900, 300)}
levels = {}
for lv, x in w.items():
    levels[lv] = {'gemLevel': GEM[lv], 'mods': [f'+{POOL[lv][0]} to maximum Life', f'+{POOL[lv][1]} to maximum Mana', '40% increased Mana Regeneration Rate'],
                  'items': {'Weapon 1': x['raw']}, 'base': x['base'],
                  'search': {'category': cat, 'rarity': 'nonunique', 'stats': [[s[0], sum(s[1]) / len(s[1])] for s in x['search'] if s[0]]}}
levels = {k: levels[k] for k in ('41', '52', '65')}
json.dump({'id': i, 'class': cls, 'skill': skill, 'weaponWord': word, 'levels': levels,
           'steps': [{'kind': 'item', 'slot': 'Weapon 1', 'name': f'A {word} with Physical Damage', 'id': 'weapon'}]},
          open(f'{HERE}/jobs/{i}.json', 'w'), indent=1, ensure_ascii=False)
