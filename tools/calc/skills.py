#!/usr/bin/env python3
"""What the calculator page starts from: each worked skill's job, its passives, and what its score needs. Writes data/calc.json.
  python3 tools/calc/skills.py      (needs $WIW_WORK, after rate-inputs.py; then node tools/foes.mjs --measure)
"""
import json, os, subprocess
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); WORK = os.environ['WIW_WORK']; TOOLS = os.path.abspath(ROOT + '/tools/sums')
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
R = J('data', 'ratings.json')['skills']
COPY = J('data', 'pob-copy.json')['shown']  # copied out, these show another number in Path of Building
# the passives that let you pick an attribute: the same ones for every class
r = subprocess.run([WORK + '/ljsrc/src/luajit', TOOLS + '/treeserver.lua', TOOLS + '/jobs/arc.json', '65'], input='{"cmd":"tree"}\n', capture_output=True, text=True, cwd=WORK + '/pob/src/src', env={**os.environ, 'WIW_ARMOUR': '1'})
attr = {n['id'] for n in json.loads(r.stdout.strip().split('\n')[-1])['nodes'] if n.get('attr')}
out = {}
for i, e in sorted(R.items()):
    job, tree, page = J('tools', 'sums', 'jobs', i + '.json'), J('data', 'sums', 'tree', i + '.json'), J('data', 'pages', i + '.json')
    row = J('data', 'sums', i + '.json')['levels']['65']; last = row['rows'][-1]
    steps = [n for s in row['treeSteps'] for n in s['path']]
    sets = {'none': [], 'steps': steps}
    for k, p in zip(('hard', 'tough'), tree['plans']): sets[k] = [f"{n}:{p['attributes'][str(n)]}" if str(n) in p['attributes'] else n for n in p['path'] + p['ring']]
    job['levels'] = {lv: {k: v for k, v in L.items() if k in ('gemLevel', 'mods', 'items', 'start')} for lv, L in job['levels'].items()}
    early = {lv: round(L['rows'][-1]['dps'], 1) for lv, L in J('data', 'sums', i + '.json')['levels'].items()} # what the page's own steps come to at each level
    out[i] = {**({'pob': 'one' if i.startswith('skeletal-') else 'other'} if i in COPY else {}), 'name': e['skill'], 'type': page['mark']['type'], 'cls': page['class'], 'weapon': page.get('weaponWord'), 'job': job, 'sets': sets, 'far': tree['far'],
              'time': last['time'], 'picks': sum(n in attr for n in steps), 'holds': (last.get('duration') or 0) if last.get('dot') else 0, 'speed': tree['page']['figures']['speed'], 'early': early, 'check': [round(p['figures']['d'], 1) for p in tree['plans']],
              'rate': {k: e[k] for k in ('kind', 'reach', 'moving', 'cooldown', 'lasts', 'carries', 'also', 'needs', 'floor', 'skip')} | ({'lone': e['lone']} if e.get('lone') else {})}
json.dump(out, open(os.path.join(ROOT, 'data', 'calc.json'), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'skills', os.path.getsize(os.path.join(ROOT, 'data', 'calc.json')) // 1024, 'KB')
