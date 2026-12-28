#!/usr/bin/env python3
"""What the best Spectres do with support gems and a full tree: plain Path of Building sums, on the trees made for the five skeletons.

Each monster is tried on every one of those trees and keeps the one it does the most damage on. Its supports are picked one at a time from the ones our skeleton pages use.
usage: WIW_WORK=<work folder> python3 spectre-trees.py      (after spectres.py) writes data/sums/spectre-trees.json
"""
import json, os, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); WORK = os.environ['WIW_WORK']
J = lambda *p: json.load(open(os.path.join(ROOT, *p)))
SK = ['skeletal-brute', 'skeletal-sniper', 'skeletal-storm-mage', 'skeletal-arsonist', 'skeletal-frost-mage']
jobs = {i: J('tools', 'sums', 'jobs', i + '.json') for i in SK}
POOL = sorted({s['name'] for j in jobs.values() for s in j['steps'] if s['kind'] == 'support'} | {'Brutality II', 'Elemental Penetration', 'Controlled Destruction', 'Concentrated Area', 'Elemental Armament II', 'Lightning Attunement', 'Cold Attunement', 'Fire Attunement', 'Chaos Attunement', 'Rapid Attacks I'})
SLOTS = max(sum(s['kind'] == 'support' for s in j['steps']) for j in jobs.values())
trees = {i: J('data', 'sums', 'tree', i + '.json')['plans'] for i in SK}
asked = lambda p: [f"{n}:{p['attributes'][str(n)]}" if str(n) in p['attributes'] else n for n in p['path'] + p['ring']]
raw = {(r['name'], s['key']): (r['id'], k) for r in json.load(open(WORK + '/spectres.json'))['rows'] for k, s in enumerate(r['skills'], 1)}


def run(m):
    job = json.loads(json.dumps(jobs['skeletal-brute'])); job['steps'] = [s for s in job['steps'] if s['kind'] == 'item']
    job['spectre'] = dict(zip(('id', 'skill'), raw[m['name'], m['key']])); sets = [asked(p) for i in SK for p in trees[i]]
    def ask(lines):
        with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(job, f)
        try:
            r = subprocess.run([WORK + '/ljsrc/src/luajit', HERE + '/treeserver.lua', f.name, '65'], input=''.join(json.dumps(a) + '\n' for a in lines), capture_output=True, text=True,
                               cwd=WORK + '/pob/src/src', timeout=300, env={**os.environ, 'WIW_ARMOUR': '1'})
            return [json.loads(x) for x in r.stdout.strip().split('\n')[-len(lines):]]
        finally: os.unlink(f.name)
    first, = ask([{'cmd': 'pick', 'pool': [s for s in POOL if m['far'] or 'Projectiles' not in s], 'slots': SLOTS, 'minion': True, 'set': sets[0]}])
    _, bare, all_ = ask([{'cmd': 'change', 'supports': []}, {'cmd': 'eval', 'sets': [[]]}, {'cmd': 'change', 'supports': first['supports']}]) [0:3]
    got = ask([{'cmd': 'change', 'supports': first['supports']}, {'cmd': 'eval', 'sets': sets}])[1]
    n = max(range(len(SK)), key=lambda n: got[2 * n]['d'])
    return {'name': m['name'], 'bare': bare[0]['d'], 'supports': first['supports'], 'tree': SK[n], 'plans': [got[2 * n], got[2 * n + 1]]}


top = J('data', 'sums', 'spectres.json')['top']
with ThreadPoolExecutor(3) as pool: out = list(pool.map(run, top))
json.dump({'level': 65, 'slots': SLOTS, 'monsters': out}, open(ROOT + '/data/sums/spectre-trees.json', 'w'), indent=1)
for x in sorted(out, key=lambda x: -x['plans'][0]['d']): print(x['name'], round(x['bare']), [round(p['d']) for p in x['plans']], x['tree'], x['supports'])
