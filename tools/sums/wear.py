#!/usr/bin/env python3
"""Ranks what to look for on each piece of gear: every line that can roll on it, tried one at a time on a skill's finished tree.

Each line is one tier below the best that can roll at the level, at its lowest roll. For the weapon, a line it already has is
worth what you lose without it. Resistances are at their cap here, so a Resistance line adds nothing: the page says why they come first.
usage: WIW_WORK=<work folder> WIW_ARMOUR=1 python3 wear.py <skill id> ...      (after treewalk.py)   writes data/sums/wear/<id>.json
"""
import json, math, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from treeplan import Pob, HERE, ROOT


def alive(r):
    big = math.exp(sum(math.log(max(x, 1)) for x in r['mh'][:4]) / 4)
    return math.sqrt(max(r['ehp'], 1) * big)


def shape(line):
    return re.sub(r'[\d.]+', '#', line)


def work(sid):
    tree = json.load(open(f'{ROOT}/data/sums/tree/{sid}.json')); plan = tree['plans'][0]
    pob = Pob(f'{HERE}/jobs/{sid}.json', tree['level'], 1); ask = lambda q: pob.one(pob.ps[0], q)
    if tree['far']: ask({'cmd': 'distance', 'tenths': 61})
    took = [f"{i}:{plan['attributes'][str(i)]}" if str(i) in plan['attributes'] else i for i in plan['path']]
    pieces, out = ask({'cmd': 'lines'}), {}
    for slot, p in sorted(pieces.items()):
        head, _, have = p['raw'].partition('Implicits: 0'); have = [x for x in have.strip().split('\n') if x]
        raw = lambda lines: head + 'Implicits: 0' + ''.join('\n' + x for x in lines)
        # a line of the same kind as one the piece has can't be on it twice
        kinds = {shape(x) for x in have}
        tries = [l for l in p['lines'] if len(l['text']) > 1 or shape(l['text'][0]) not in kinds]
        rs = ask({'cmd': 'wear', 'set': took, 'slot': slot, 'raws': [raw(have)] + [raw(have + l['text']) for l in tries] + [raw([x for x in have if x != h]) for h in have]})
        bad = [r['err'] for r in rs if 'err' in r]
        assert not bad, (sid, slot, bad[0])
        base = rs[0]
        if slot == ('Weapon 1' if 'Weapon 1' in pieces else 'Weapon 2'): assert abs(base['d'] / plan['figures']['d'] - 1) < 1e-6, (sid, 'another figure than its tree', base['d'], plan['figures']['d'])
        rows = [(l['text'], l['kind'], False, r, base) for l, r in zip(tries, rs[1:])] + [([h], next((l['kind'] for l in p['lines'] if len(l['text']) == 1 and shape(l['text'][0]) == shape(h)), 'Prefix'), True, base, r) for h, r in zip(have, rs[1 + len(tries):])]
        got = [{'t': t, 'kind': k, **({'on': True} if on else {}), 'd': round(a['d'] / max(b['d'], 1e-9), 4), 'alive': round(alive(a) / alive(b), 4), 'walk': round(a['walk'] - b['walk'], 3),
                'mana': round(a['mana'] / b['mana'], 3), 'regen': round(a['regen'] / b['regen'], 3)} for t, k, on, a, b in rows]
        out[slot] = {'base': p['base'], 'tried': len(p['lines']), 'lines': sorted((g for g in got if g['d'] > 1.002 or g['alive'] > 1.002 or g['walk'] > 0), key=lambda g: (-g['d'], -g['alive'], g['t']))}
    pob.close()
    json.dump({'id': sid, 'level': tree['level'], 'far': tree['far'], 'pieces': out}, open(f'{ROOT}/data/sums/wear/{sid}.json', 'w'), indent=1)
    print(sid, sum(len(p['lines']) for p in out.values()), 'lines count', flush=True)


if __name__ == '__main__':
    os.makedirs(ROOT + '/data/sums/wear', exist_ok=True)
    def one(s):
        try: work(s)
        except Exception as e: print('FAILED', s, repr(e)[:600], flush=True)
    with ThreadPoolExecutor(4) as ex: list(ex.map(one, sys.argv[1:]))
