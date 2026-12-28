#!/usr/bin/env python3
"""For a Minion that uses the skills you give it (the squire, the Demon Magus): what each skill does by itself, before any passive of yours.

Path of Building has no squire and no magus, so nothing here is their real damage. It is the skill, the weapon the squire is given and, where asked, its supports, on a
character with no passives. Whatever your Minion passives add on top, they add to every skill alike, so the order holds and the size does not.
usage: WIW_WORK=<work folder> python3 loadouts.py      writes data/sums/loadouts.json   (about 2 minutes)
"""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); WORK = os.environ['WIW_WORK']
J = lambda *p: json.load(open(os.path.join(ROOT, *p)))
RATED = {i: e for i, e in J('data', 'ratings.json')['skills'].items() if not e['skip']}
SOCKETS = 5  # skills and supports share them. Players report five on the squire; the magus is counted the same
# what the game says each may use; the names are the game's own skill types, as Path of Building has them
BARRED = {'magus': {'CreatesMinion', 'Meta', 'HasUsageCondition', 'Triggered', 'Persistent', 'InbuiltTrigger'}, 'squire': {'InbuiltTrigger', 'SummonsTotem'}}


def fits(who, i):
    t = set(J('data', 'sums', 'reach', i + '.json')['types']); job = J('tools', 'sums', 'jobs', i + '.json')
    if job['measure'] == 'minion' if 'measure' in job else False: return False
    if t & BARRED[who]: return False
    return 'Spell' in t and 'Attack' not in t if who == 'magus' else 'Melee' in t and job['weaponWord'] != 'talisman'


# every support a worked page recommends: each was read and kept for a reason. Which of them the Minion's skill may use, and which add the most, is worked out here
POOL = sorted({s['name'] for f in os.listdir(HERE + '/jobs') for s in J('tools', 'sums', 'jobs', f)['steps'] if s['kind'] == 'support'} - {
    'Window of Opportunity I', 'Muster', 'Hourglass', 'Feeding Frenzy I',  # they ask for your timing, other Minions or a long wait
    'Aftershock I', 'Deliberation'})  # Aftershock says Slams "you use yourself". Deliberation slows you while you cast: nothing says what it does to a Minion


def figures(who, i):
    """The skill alone, on a character with no passives: your own staff, curse and other help work for you and not for the Minion. The squire keeps the weapon you give them."""
    job = J('tools', 'sums', 'jobs', i + '.json'); job['steps'] = [s for s in job['steps'] if s['kind'] == 'item' and who == 'squire']; L = job['levels']['65']; L.pop('start', None)
    if who == 'magus': L['items'] = {}
    ask = [{'cmd': 'pick', 'pool': POOL, 'slots': n, 'minion': True} for n in (SOCKETS - 1, SOCKETS - 2, 0)]
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(job, f)
    try:
        r = subprocess.run([WORK + '/ljsrc/src/luajit', HERE + '/treeserver.lua', f.name, '65'], input=''.join(json.dumps(a) + '\n' for a in ask), capture_output=True, text=True,
                           cwd=WORK + '/pob/src/src', timeout=300, env={**os.environ, 'WIW_ARMOUR': '1'})
        got = [json.loads(x) for x in r.stdout.strip().split('\n')[-3:]]
    except (ValueError, IndexError): raise RuntimeError(i + ': ' + r.stdout[-300:] + r.stderr[-300:])
    finally: os.unlink(f.name)
    return [{**{k: x['now'][k] for k in ('d', 'cost', 'speed')}, 'supports': x['supports'] or []} for x in got]


out = {'level': 65, 'sockets': SOCKETS}
ONLY = sys.argv[1:]  # squire or magus: work out only that one and keep the other as it is
if ONLY: out = {**J('data', 'sums', 'loadouts.json'), **out}
with ThreadPoolExecutor(4) as pool:
    for who in ('squire', 'magus'):
        if ONLY and who not in ONLY: continue
        ids = [i for i in sorted(RATED) if fits(who, i)]
        out[who] = {i: dict(zip(('with', 'less', 'bare'), x)) for i, x in zip(ids, pool.map(lambda i: figures(who, i), ids))}
        print(who, len(ids))
json.dump(out, open(ROOT + '/data/sums/loadouts.json', 'w'), indent=1)
