#!/usr/bin/env python3
"""Rates the Minions you set up yourself: the squire, the Demon Magus and Spectres. Writes data/setups.json, which site/static/rate.js scores.

An estimate, and the page says so. The released Path of Building has no squire and no Demon Magus. So each choice is
  the skill's own sum on an ordinary character, with a good weapon and no passives      data/sums/loadouts.json
  x what a sceptre and a full tree of Minion passives add to one Minion                 data/sums/setup-trees.json, a skeleton standing in
  x the game's own bonus for giving it different skills to use                          20% each for the squire, 15% each for the magus
Spectres are in Path of Building: theirs is a plain sum, with support gems and a full tree     data/sums/spectre-trees.json
  python3 tools/setups.py      (after rate-inputs.py)
"""
import json, math, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
R, L, T, SP = J('data', 'ratings.json')['skills'], J('data', 'sums', 'loadouts.json'), J('data', 'sums', 'setup-trees.json'), J('data', 'sums', 'spectres.json')
BONUS = {'squire': 0.20, 'magus': 0.15}
NAMES = {i: e['skill'] for i, e in R.items()}


def entry(name, reach, d, plans, each=1, cost=0, floor=False):
    """cost: Mana you pay for each use"""
    out = []
    for p, x in zip(plans, d):
        drain = cost / each - p['regen']
        out.append({'key': p['key'], 'd': round(x, 1), 'alive': p['alive'], 'each': round(each, 3), 'mana': round(p['mana']), 'regen': round(p['regen'], 1),
                    'dry': round(p['mana'] / drain, 1) if drain > 0 else None, 'wait': None, 'phys': p['phys'], 'elem': p['elem']})
    return {'skill': name, 'kind': 'army', 'reach': reach, 'reachFrom': 'ours', 'radius': None, 'moving': 100, 'cooldown': 0, 'lasts': 0, 'carries': None, 'also': [], 'needs': [],
            'floor': floor, 'skip': None, 'kept': None, 'plans': out}


def choices(who):
    t, out = T[who], []
    lift = [t['inc'] * p['d'] / t['before'] for p in t['plans']]
    for i, f in L[who].items():
        r = R[i]
        one, two = f['with']['d'] * (1 + BONUS[who]), f['less']['d'] * (1 + 2 * BONUS[who])  # four supports, or a second skill and three
        best = max(one, two); pick = f['with'] if one >= two else f['less']
        cost = pick['cost'] / 2 if who == 'magus' else 0  # the magus's spells are yours to pay, at half
        make = lambda base, c, sp: entry(r['skill'], r['reach'], [base * k for k in lift], t['plans'], 1 / sp, c, r['floor'])
        page = J('data', 'pages', i + '.json')
        row = {'slug': i, 'name': r['skill'], 'base': round(best, 1), 'second': round(two / one, 2), 'weapon': page.get('weaponWord'), 'floor': r['floor'],
               'supports': pick['supports']}
        # a skill that must be held or charged: nobody outside the game can say whether your Minion does it
        if r['needs']: row['unsure'] = True
        out.append({**row,  'rated': make(best, cost, pick['speed']),
                    'plain': make(f['bare']['d'] * (1 + BONUS[who]), f['bare']['cost'] / 2 if who == 'magus' else 0, f['bare']['speed'])})
    return sorted(out, key=lambda x: -x['base'])


def named():
    """The monsters guides name, with who names each (content/spectres-named.json) beside what Path of Building holds (data/sums/spectres.json)."""
    C = J('content', 'spectres-named.json'); by = {n['name']: n for n in C['named']}
    slug = lambda s: ''.join(c if c.isalnum() else '-' for c in s.lower()).strip('-')
    return {'read': C['read'], 'list': [{**m, 'slug': slug(m['name']), 'for10': by[m['name']]['for10'], 'older': len(by[m['name']]['older']), 'pob': bool(by[m['name']].get('pob')), 'note': by[m['name']].get('note')} for m in SP['named']],
            'notHeld': C['notHeld']}


def spectres():
    plan = lambda key, f: {'key': key, 'alive': round(math.sqrt(f['ehp'] * math.exp(sum(map(math.log, f['mh'][:4])) / 4))), 'mana': f['mana'], 'regen': f['regen'], 'phys': round(f['mh'][0]), 'elem': round(min(f['mh'][1:4]))}
    by, out = {m['name']: m for m in J('data', 'sums', 'spectre-trees.json')['monsters']}, []
    for s in SP['top']:
        m = by[s['name']]; reach = round(min(6, max(1, 6 * ((s['radius'] or 0) / 3) ** 2)), 1)
        out.append({**{k: s[k] for k in ('name', 'spirit', 'count', 'life', 'attack', 'far', 'where')}, 'd': round(m['plans'][0]['d']), 'supports': m['supports'], 'tree': m['tree'],
                    'rated': entry(s['name'], reach, [p['d'] for p in m['plans']], [plan(k, p) for k, p in zip(('hard', 'tough'), m['plans'])])})
    # the skeletons need no hunting: their own pages' sums, on the same tree and with the same number of supports
    known = [{'slug': i, 'name': e['skill'], 'd': round(e['plans'][0]['d']), 'count': next(k['count'] for k in SP['known'] if k['name'] == e['skill']), 'rated': e} for i, e in R.items() if e['kind'] == 'army']
    return {'spirit': SP['spiritHad'], 'measured': SP['measured'], 'kept': SP['kept'], 'known': sorted(known, key=lambda x: -x['d']), 'top': sorted(out, key=lambda x: -x['d']),
            'unsure': [{k: s[k] for k in ('name', 'attack', 'd')} for s in SP['unsure']], 'named': named()}


out = {'level': 65, 'sockets': L['sockets'], 'bonus': BONUS, 'lift': {w: [round(T[w]['inc'] * p['d'] / T[w]['before'], 2) for p in T[w]['plans']] for w in BONUS},
       'squire': choices('squire'), 'magus': choices('magus'), 'spectres': spectres()}
json.dump(out, open(os.path.join(ROOT, 'data', 'setups.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(out['lift'], [(k['name'], k['d']) for k in out['spectres']['known']])
