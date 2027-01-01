#!/usr/bin/env python3
"""Which monsters are worth binding as Spectres: the ones whose damage the calculator can really tell.

usage: python3 tools/sums/spectres.py      (reads $WIW_WORK/spectres.json from spectres.lua and Path of Building's skill files, writes data/sums/spectres.json)

Kept: a monster with a place where it is found, and an attack whose pace is known: an attack at the monster's own speed, a spell with a cast time of
its own, or a skill with a cooldown. Left out: an attack that needs a corpse, a piece the game sets off by itself, which the calculator takes as once a second, and a spell whose cast
time is the calculator's plain one second. Each army is as many as fit in the Spirit, and each monster uses only its best attack.
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ['WIW_WORK']
text = ''.join(open(f'{WORK}/pob/src/src/Data/Skills/{f}.lua').read() for f in ('spectre', 'minion'))
MOST = 4  # attacks a second. Faster than this is a placeholder, not a pace


def entry(key):
    m = re.search(r'\nskills\["' + re.escape(key) + r'"\] = \{(.*?)\n\}', text, re.S)
    return m.group(1) if m else ''


def paced(s):
    b = entry(s['key'])
    if not b or 'Cliff' in s['key'] or 'Corpse' in b or 'Detonate Dead' in s['name'] or re.match(r'(GS|GA|TC|EG)', s['key']) or 'SkillType.Triggered]' in b: return False
    if (s.get('rate') or 0) > MOST or not s.get('sustained'): return False
    cast = re.search(r'castTime = ([\d.]+)', b)
    return 'SkillType.Attack]' in b or bool(s.get('cooldown')) or (cast and float(cast.group(1)) != 1)


def far(key):
    b = entry(key)
    return 'SkillType.Melee]' not in b and ('Projectile]' in b or 'SkillType.Spell]' in b)


def main():
    d = json.load(open(f'{WORK}/spectres.json'))
    best, unsure = {}, {}
    for r in d['rows']:
        if not r.get('where'): continue
        for s in r['skills']:
            into = best if paced(s) else unsure
            if not s.get('sustained') or (s.get('rate') or 0) > MOST: continue
            x = {'name': r['name'], 'spirit': r['spirit'], 'count': r['count'], 'd': round(s['sustained'] * r['count'], 1), 'life': round(r['life']),
                 'attack': s['name'], 'key': s['key'], 'far': far(s['key']), 'radius': s.get('radius'), 'cooldown': s.get('cooldown'), 'where': r['where']}
            if x['d'] > into.get(r['name'], {'d': 0})['d']: into[r['name']] = x
    top = sorted(best.values(), key=lambda x: (-x['d'], x['name']))
    known = [{'name': k['name'], 'spirit': k['spirit'], 'count': k['count'], 'd': round(max(s.get('sustained') or 0 for s in k['skills']) * k['count'], 1), 'life': round(k['life'])} for k in d['known']]
    left = [x for x in sorted(unsure.values(), key=lambda x: -x['d']) if x['d'] > top[4]['d'] and x['d'] > best.get(x['name'], {'d': 0})['d']]
    # the monsters guides name (content/spectres-named.json): what Path of Building holds for each. Exactly one monster must fit each entry.
    lua, named, plain = open(f'{WORK}/pob/src/src/Data/Spectres.lua').read(), [], re.compile(r'^Basic (Attack|Spell)')
    marked = {m.group(1) for m in re.finditer(r'minions\["([^"]+)"\] = \{(.*?)\n\}', lua, re.S) if 'recommendedSpectre = true' in m.group(2)}
    for n in json.load(open(os.path.join(HERE, '../../content/spectres-named.json'), encoding='utf-8'))['named']:
        rows = [r for r in d['rows'] if r['name'] == n['name'] and r['spirit'] == n['spirit'] and r['id'] == n.get('id', r['id'])]
        alike = [r['id'] for r in rows]
        if len(rows) > 1 and len({json.dumps([r['spirit'], r['count'], r['life'], r.get('where'), r['skills']], sort_keys=True) for r in rows}) == 1: rows = rows[:1]    # two records, alike in all we show
        assert len(rows) == 1, ('not exactly one monster of Path of Building fits: give its "id"', n['name'], n['spirit'], [r['id'] for r in rows])
        r = rows[0]
        own = [s['name'] for s in r['skills'] if not plain.match(s['name'])]
        # in our sixteen only if the attack that put that name there is one this very monster has
        t = next((t for t in top[:16] if t['name'] == r['name'] and t['spirit'] == r['spirit'] and t['attack'] in [s['name'] for s in r['skills']]), None)
        named.append({'name': r['name'], 'spirit': r['spirit'], 'count': r['count'], 'life': round(r['life']), 'where': r.get('where') or [], 'skills': own, 'state': 'top' if t else 'plain' if not own else 'low',
                      'pob': any(i in marked for i in alike)})
    out = {'level': 65, 'spiritHad': 256, 'measured': len(d['rows']), 'kept': len(top), 'top': top[:16], 'known': sorted(known, key=lambda x: -x['d']), 'unsure': left[:10], 'named': named}
    json.dump(out, open(os.path.join(HERE, '../../data/sums/spectres.json'), 'w'), indent=1)
    return out


if __name__ == '__main__':
    o = main()
    for k in ('top', 'known', 'unsure'):
        print(k)
        for x in o[k]: print('  ', x['name'], x['spirit'], 'x', x['count'], round(x['d']), x.get('attack'), x.get('key'), 'far' if x.get('far') else '', x.get('radius'), x.get('cooldown'), x['life'], str(x.get('where'))[:110])
    print(o['measured'], o['kept'])
