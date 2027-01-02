#!/usr/bin/env python3
"""Which uniques do more together than apart. Every pair of uniques a level 65 character can wear is put on a worked skill, two at a time, and the damage of both is held against what each does alone.
Path of Building's sums only, so a pair it has no reading of is not found. The calculator grows its sets from these pairs (site/static/calc/sets.js) and works out every figure again for the build in hand.

usage: WIW_WORK=<work folder> python3 tools/links.py --mine <skill slug>     one skill, about 8 minutes: writes <work folder>/links/<slug>.jsonl. Three at once is what four cores take
       WIW_WORK=<work folder> python3 tools/links.py --join                  writes data/unique-links.json from all that is there
Needs docs/ built (node site/build.js). Run again when the uniques or the sums behind them change; a pair that no longer holds does no harm, for every set is worked out afresh.
"""
import glob, json, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); WORK = os.environ['WIW_WORK']; OUT = WORK + '/links'
CALC = ROOT + '/docs/assets/calc/'; SKILLS = json.load(open(CALC + 'skills.json'))
U = [u for u in json.load(open(ROOT + '/data/unique-items.json')) if u['t'] not in ('Flask', 'Charm', 'Jewel') and int(u['r']) <= 65]
MORE = 1.05  # both together have to beat what the two would come to apart by this much, and the better of them alone too
# a skill a unique brings is worked out with that piece on and its other uniques off, or they would stand in the way of everything
ONLY = {'radiant-grief-ritualist': 'Helmet'}

# pairs the sums like and the words do not settle. Left out until they are
NOT = {frozenset(p): why for *p, why in (
    ('Hinekora\'s Sight', 'Maligaro\'s Virtuosity', 'one rerolls Critical Hit Chance, the other says it cannot be'),
    ('Blackflame', 'Kalandra\'s Touch', 'the shorter Ignite counts twice, and nothing is left of it'),
    ('Blackflame', 'Ingenuity', 'the Ignite lasts under half a second, and nothing says how often Radiance sets a new one'),
    ('Blood Price', 'The Covenant', 'Blood Magic turns the Mana cost into Life; whether The Covenant still adds to it is not said'))}


class Engine:
    def __init__(s, slug):
        s.x = SKILLS[slug]; f = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(s.x['job'], f); f.close()
        s.p = subprocess.Popen([WORK + '/ljsrc/src/luajit', ROOT + '/tools/sums/treeserver.lua', f.name, '65'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, cwd=WORK + '/pob/src/src')
        s.set = s.x['sets']['hard']; s.p.stdout.readline()  # the first line says it is ready

    def ask(s, **q):
        s.p.stdin.write(json.dumps({'set': s.set, **q}) + '\n'); s.p.stdin.flush(); return json.loads(s.p.stdout.readline())


def mine(slug):
    e = Engine(slug); own = dict(e.x['job']['levels']['65'].get('items') or {}); sup = [x['name'] for x in e.x['job']['steps'] if x['kind'] == 'support']; keep = ONLY.get(slug)
    if keep: e.ask(cmd='change', items={s: '' for s in own if s != keep}, supports=sup); own = {keep: own[keep]}
    d = lambda f: [round(f.get(k) or 0, 3) for k in ('d', 'ehp')] if f and not f.get('err') else None
    take = lambda r: [[[t['slot'], d(t.get('f'))] for t in (i.get('tries') or []) if d(t.get('f'))] for i in r['items']]
    l = [u for u in U if u['t'] != keep]; os.makedirs(OUT, exist_ok=True); r = e.ask(cmd='weigh', raws=[u['raw'] for u in l], quick=True); one = take(r)
    with open(f'{OUT}/{slug}.tmp', 'w') as f:
        f.write(json.dumps({'names': [u['n'] for u in l], 'base': d(r['base']), 'one': one}) + '\n')
        for i, u in enumerate(l):
            if not one[i]: continue
            at = one[i][0][0]; rest = [j for j in range(i + 1, len(l)) if l[j]['t'] != u['t'] or u['t'] == 'Ring']
            if rest: r = e.ask(cmd='weigh', worlds=[{'on': {at: u['raw']}, 'raws': [l[j]['raw'] for j in rest]}], supports=sup)['worlds'][0]; f.write(json.dumps({'a': i, 'slot': at, 'base': d(r['base']), 'with': list(zip(rest, take(r)))}) + '\n')
    os.replace(f'{OUT}/{slug}.tmp', f'{OUT}/{slug}.jsonl')


def join():
    links, skills = {}, []
    for p in sorted(glob.glob(OUT + '/*.jsonl')):
        L = [json.loads(x) for x in open(p)]; h = L[0]; skills.append(os.path.basename(p)[:-6]); b = h['base'][0]; one = {(i, s): f[0] / b for i, x in enumerate(h['one']) for s, f in x if f[0] > 0}
        for r in L[1:]:
            if not r['base'] or r['base'][0] <= 0: continue
            a = r['base'][0] / b
            for j, l in r['with']:
                for s, f in l:
                    if s != r['slot'] and f[0] > 0 and (j, s) in one and f[0] / b > MORE * a * one[j, s] and f[0] / b > MORE * max(1, a, one[j, s]) and frozenset((h['names'][r['a']], h['names'][j])) not in NOT: x, y = h['names'][r['a']], h['names'][j]; links.setdefault(x, set()).add(y); links.setdefault(y, set()).add(x)
    json.dump({'about': 'Uniques that do more damage together than apart on at least one of these skills, by our own sums (tools/links.py)', 'skills': skills, 'not': [[*sorted(p), why] for p, why in NOT.items()], 'links': {n: sorted(s) for n, s in sorted(links.items())}}, open(ROOT + '/data/unique-links.json', 'w'), indent=0, ensure_ascii=False)
    print(len(skills), 'skills,', sum(map(len, links.values())) // 2, 'pairs,', len(links), 'uniques')


if len(sys.argv) == 3 and sys.argv[1] == '--mine': mine(sys.argv[2])
elif sys.argv[1:] == ['--join']: join()
else: sys.exit(__doc__)
