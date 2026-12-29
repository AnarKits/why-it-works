#!/usr/bin/env python3
"""What squires wear to turn Strength into damage, against an ordinary rare weapon: Irongrasp with Crown of Eyes, Pillar of the Caged God, Brutus' Lead Sprinkler.

With the passive Sturdy Ally your squire has your Strength on top of their own, so this mace grows with yours. Path of Building has no squire: as in loadouts.py,
each figure is the skill on a character with no passives who holds the squire's weapon and has that much Strength. Only the two weapons are compared, like for like.
Left out: Molten Shower. The mace triggers it for a player, but the squire's gem says they cannot use skills granted by equipment, and nobody here has seen which holds.
Path of Building adds the mace's Fire damage once for each mace held: 'onewear' is one mace with the two pieces, for the case where the game counts it once.
usage: WIW_WORK=<work folder> python3 squire-kits.py      writes data/sums/squire-kits.json   (about 15 minutes)
"""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); WORK = os.environ['WIW_WORK']
J = lambda *p: json.load(open(os.path.join(ROOT, *p)))
LOAD = J('data', 'sums', 'loadouts.json'); UNIQUE = {u['n']: u for u in J('data', 'unique-items.json')}
MACE = UNIQUE["Brutus' Lead Sprinkler"]; STAFF = UNIQUE['Pillar of the Caged God']; WEAR = {'Body Armour': UNIQUE['Irongrasp']['raw'], 'Helmet': UNIQUE['Crown of Eyes']['raw']}
STRENGTH = [100, 200, 300, 400, 500, 600, 800, 1000, 1200]; LEVELS = ['52', '65']; SLOTS = 3  # two skills and three supports in five sockets, as people set the squire up
OTHER = J('data', 'others.json'); MORE = ['tempest-bell']  # one of the two the most-followed guide gives the squire: it has no page, so its stand-in is the calculator's
LOW = ['sunder', 'whirling-assault'] + MORE  # at the lower level only these: each one takes a minute or two
POOL = sorted({s['name'] for f in os.listdir(HERE + '/jobs') for s in J('tools', 'sums', 'jobs', f)['steps'] if s['kind'] == 'support'} - {'Window of Opportunity I', 'Muster', 'Hourglass', 'Feeding Frenzy I', 'Aftershock I', 'Deliberation'})


def run(job, level, ask):
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(job, f)
    try:
        r = subprocess.run([WORK + '/ljsrc/src/luajit', HERE + '/treeserver.lua', f.name, level], input=''.join(json.dumps(a) + '\n' for a in ask), capture_output=True, text=True,
                           cwd=WORK + '/pob/src/src', timeout=500, env={**os.environ, 'WIW_ARMOUR': '1'})
        return [json.loads(x) for x in r.stdout.strip().split('\n')[-len(ask):]]
    except (ValueError, IndexError): raise RuntimeError(job['id'] + ': ' + r.stdout[-300:] + r.stderr[-300:])
    finally: os.unlink(f.name)


def kit(i, level):
    job = json.loads(json.dumps(OTHER[i]['job'])) if i in MORE else J('tools', 'sums', 'jobs', i + '.json'); job['steps'] = [s for s in job['steps'] if s['kind'] == 'item']; L = job['levels'][level]; L.pop('start', None); mods = L.get('mods', [])
    mace = 'mace' in (job.get('weaponWord') or '')
    hands = {'one': {'Weapon 1': MACE['raw']}, 'two': {'Weapon 1': MACE['raw'], 'Weapon 2': MACE['raw']}} if mace else {'staff': {'Weapon 1': STAFF['raw']}}
    hands['wear'] = dict(WEAR); hands['both'] = dict(hands['two' if mace else 'staff'], **WEAR)   # the two pieces most squires wear, with the ordinary weapon and with the Strength one
    if mace: hands['onewear'] = dict(hands['one'], **WEAR)
    # each kit in a run of its own: a change stays in force, so in one run the next kit would still hold the last one's weapons
    first = run(job, level, [{'cmd': 'pick', 'pool': POOL, 'slots': SLOTS, 'minion': True}]) + [run(job, level, [{'cmd': 'change', 'set': [], 'items': h, 'mods': mods}])[0] for h in hands.values()]
    out = {'rare': {'d': first[0]['now']['d'], 'supports': first[0]['supports'] or [], 'weapon': L.get('base') or L['items']['Weapon 1'].split('\n')[2]}}
    for (k, h), was in zip(hands.items(), first[1:]):
        if was['now'].get('err') or not was['now']['d']: out[k] = None; continue
        best = run(job, level, [{'cmd': 'change', 'set': [], 'items': h, 'mods': mods + ['+%d to Strength' % (600 - was['now']['str'])]}, {'cmd': 'pick', 'pool': POOL, 'slots': SLOTS, 'minion': True}])[1]
        have = run(job, level, [{'cmd': 'change', 'set': [], 'items': h, 'mods': mods, 'supports': best['supports'] or []}])[0]['now']['str']   # what the stand-in has with these gems in: gems ask for attributes, and it is given what they ask
        line = lambda s: mods + ['+%d to Strength' % max(0, s - have)]   # it can have more than the lowest row: that row is then left empty
        got = run(job, level, [{'cmd': 'change', 'set': [], 'items': h, 'mods': line(s), 'supports': best['supports'] or []} for s in STRENGTH])
        assert all(abs(g['now']['str'] - max(s, have)) < 1 for g, s in zip(got, STRENGTH)), (i, [g['now']['str'] for g in got])
        out[k] = {'own': round(have), 'supports': best['supports'] or [], 'by': {str(s): round(g['now']['d'], 1) if s >= have - 1 else None for s, g in zip(STRENGTH, got)}, 'speed': got[0]['now']['speed'], 'unread': was.get('unread') or None}
    return out


ids = [i for i in sorted(LOAD['squire']) if any(w in J('tools', 'sums', 'jobs', i + '.json')['weaponWord'] for w in ('mace', 'quarterstaff'))]
ids += ['whirling-assault'] + MORE
if sys.argv[1:]: ids = sys.argv[1:]   # only these again: the rest stay as they are in the file
with ThreadPoolExecutor(4) as pool:
    out = {'strength': STRENGTH, 'sockets': SLOTS + 2, 'mace': {'name': MACE['n'], 'level': MACE['r'], 'raw': MACE['raw']}, 'staff': {'name': STAFF['n'], 'raw': STAFF['raw']}, 'wear': WEAR, 'levels': {}}
    for level in LEVELS:
        use = [i for i in ids if level == '65' or i in LOW]; out['levels'][level] = dict(zip(use, pool.map(lambda i: kit(i, level), use))); print(level, len(use), flush=True)
if sys.argv[1:]:
    old = J('data', 'sums', 'squire-kits.json')
    for lv in LEVELS: old['levels'][lv].update(out['levels'][lv])
    out = old
json.dump(out, open(ROOT + '/data/sums/squire-kits.json', 'w'), indent=1)
