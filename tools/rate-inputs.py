#!/usr/bin/env python3
"""Gathers what the scores are made from into data/ratings.json: one entry for each worked skill, with both of its full trees.

The scoring itself is site/static/rate.js, so a page can run it again with other numbers. Nothing is scored here.
  python3 tools/rate-inputs.py       (after run-reach.sh, and after the full trees are made; then node tools/foes.mjs --measure)
"""
import json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
notes = J('content', 'ratings.json'); say, out = notes['skills'], {}
NOT_A_SKILL = ('Line them up', 'Frenzy Charge', 'Fire Infusion')  # steps of ours that aren't a second button


def also(i, skill):
    """The other skills the page's own How it plays has you use."""
    seen = []
    for s in J('content', i + '.json').get('plays', {}).get('steps', []):
        if s['name'] != skill and s['name'] not in seen and s['name'] not in NOT_A_SKILL: seen.append(s['name'])
    return seen


for name in sorted(os.listdir(os.path.join(ROOT, 'data', 'sums', 'tree'))):
    i = name[:-5]
    j, tree, how, mine = J('tools', 'sums', 'jobs', name), J('data', 'sums', 'tree', name), J('data', 'sums', 'reach', name), say[i]
    row = J('data', 'sums', name)['levels']['65']['rows'][-1]
    r = how.get('radius')
    army, dot, own = bool(row.get('army')), bool(row.get('dot')), bool(j.get('ticks'))
    e = {'skill': j['skill'], 'kind': 'army' if army else 'dot' if dot else 'own' if own else 'hit',
         # a pack stands within 3 metres: a smaller blast catches its share of the six
         'reach': mine.get('reach') or round(min(6, max(1, 6 * (r / 3) ** 2)) if r else 1, 1), 'reachFrom': 'ours' if mine.get('reach') or not r else 'radius', 'radius': r,
         'moving': 100 if army else how['moving'] or 0, 'cooldown': how.get('cooldown') or 0, 'lasts': row.get('duration') or row.get('upFor') or 0,
         'carries': mine.get('carries'), **({'lone': mine['lone']} if mine.get('lone') else {}), 'also': also(i, j['skill']), 'needs': mine.get('needs', []), 'floor': bool(mine.get('floor')), 'skip': mine.get('skip'),
         'kept': round(how['plainDps'] / how['dps'], 2) if how.get('plainDps') else None, 'plans': []}
    # one use as the page has it (holding, charging and reloading included), quickened as the full tree quickens it
    for key, p in zip(('hard', 'tough'), tree['plans']):
        f = p['figures']
        e['plans'].append({'key': key, 'd': round(f['d'], 1), 'alive': round(p['alive']), 'each': round(row['time'], 3) if army or own else round(row['time'] * tree['page']['figures']['speed'] / f['speed'], 3) if f['speed'] else 1,
                           'mana': round(f['mana']), 'regen': round(f['regen'], 1), 'dry': round(p['dry'], 1) if p['dry'] < 9999 else None,
                           'wait': round(1 / f['speed'], 2) if e['cooldown'] > 1 and f['speed'] else None, 'phys': round(f['mh'][0]), 'elem': round(min(f['mh'][1:4]))})
    out[i] = e
json.dump({'level': 65, 'points': 88, 'builds': notes['builds'], 'skills': out}, open(os.path.join(ROOT, 'data', 'ratings.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(len(out), 'skills')
