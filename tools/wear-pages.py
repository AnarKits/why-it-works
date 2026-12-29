#!/usr/bin/env python3
"""Picks what to look for on each piece out of the measured lines (data/sums/wear/) and writes data/wear.json for the pages.

A piece can carry three prefixes and three suffixes, so the picks never ask for more than that of either.
  python3 tools/wear-pages.py            (WIW_WORK has the pob folder, for the trade site's names of the lines)
"""
import json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SLOT = {'Weapon 1': 'weapon', 'Weapon 2': 'offhand', 'Body Armour': 'body', 'Helmet': 'helmet', 'Gloves': 'gloves', 'Boots': 'boots', 'Belt': 'belt', 'Amulet': 'amulet', 'Ring 1': 'ring1'}
ASIDE = ('taken from Mana before Life',)  # it spends the Mana the skill needs, and the figure doesn't see that


def picks(lines, slot):
    got, room = [], {'Prefix': 3, 'Suffix': 3}
    def take(l):
        if l in got or room[l['kind']] < 1 or any(a in t for t in l['t'] for a in ASIDE): return
        room[l['kind']] -= 1; got.append(l)
    for l in lines:
        if l['walk'] > 0: take(l)
    if slot != 'weapon': room['Prefix'] -= 1  # kept for Life or the like
    if slot not in ('weapon', 'offhand'): room['Suffix'] = 1  # the other two are for Resistances
    for l in lines:
        if l['d'] >= 1.015 and len([g for g in got if g['d'] > 1]) < (5 if slot == 'weapon' else 3): take(l)
    if slot != 'weapon': room['Prefix'] += 1
    hurt = len([l for l in got if l['d'] > 1])
    for l in sorted((l for l in lines if l['alive'] >= 1.015), key=lambda l: -l['alive'])[:4]:
        if len([g for g in got if g['alive'] > 1]) < (1 if hurt > 1 else 2) and slot != 'weapon': take(l)
    return got


# the trade site's own number for a line on a piece, from Path of Building's table (Data/QueryMods.lua): two lines can read the same and differ by piece
PIECE = {'body': 'Chest', 'helmet': 'Helmet', 'gloves': 'Gloves', 'boots': 'Boots', 'belt': 'Belt', 'amulet': 'Amulet', 'ring1': 'Ring'}
plain = lambda t: re.sub(r'\d+(?:\.\d+)?', '#', t).replace('+#', '#').lower()
IDS = {}
Q = open(os.path.join(os.environ['WIW_WORK'], 'pob/src/src/Data/QueryMods.lua'), encoding='utf8').read()
Q = Q[Q.index('\n\t["Explicit"]'):]
Q = Q[:Q.index('\n\t},')]
for part in re.split(r'\n\t\t\["', Q)[1:]:
    m = re.search(r'\["id"\] = "(explicit\.[^"]+)",\s*\["text"\] = "([^"]*)"', part)
    if not m: continue
    for piece in PIECE.values():
        if f'["{piece}"] = {{' in part: IDS.setdefault((piece, plain(m[2].replace(' (Local)', ''))), []).append(m[1])


def search(top, slot):
    """[lines it must have, [[id, least], ...], how many of these it must have]: half the size shown, so there is something to find"""
    must, any_of = [], []
    for t, d, a, walk in top:
        if len(t) > 1 or not (walk or d >= 2 or a >= 4): continue
        nums = [float(x) for x in re.findall(r'\d+(?:\.\d+)?', t[0])]
        least = max(1, int(sum(nums) / len(nums) / 2))
        if re.fullmatch(r'\+\d+ to maximum Life', t[0]): any_of.append(['pseudo.pseudo_total_life', least]); continue
        ids = IDS.get((PIECE[slot], plain(t[0])), [])
        assert len(ids) == 1, (slot, t, ids)
        (must if walk else any_of).append([ids[0], least])
    return [must, any_of, 2 if len(any_of) > 2 else min(1, len(any_of))]


def pieces(d):
    """One skill's measured lines (a file of data/sums/wear/) as its page shows them."""
    o = {}
    for slot, p in d['pieces'].items():
        if slot not in SLOT: continue
        row = lambda l: [l['t'], round((l['d'] - 1) * 100), round((l['alive'] - 1) * 100), 1 if l['walk'] > 0 else 0]
        top = picks(p['lines'], SLOT[slot])
        rest = sorted((l for l in p['lines'] if l not in top and (l['d'] >= 1.005 or l['alive'] >= 1.005)), key=lambda l: -max(l['d'], l['alive']))
        o[SLOT[slot]] = {'top': [row(l) for l in top], 'rest': [row(l) for l in rest]}
        if SLOT[slot] in PIECE: o[SLOT[slot]]['search'] = search(o[SLOT[slot]]['top'], SLOT[slot])
    return o


def rares(slug, d):
    """A build that rests on a unique item (its job says ownJob) names it: there are no lines to look for on that piece."""
    job = json.load(open(f'{ROOT}/tools/sums/builds/{slug}.json'))
    if job.get('ownJob'): d['pieces'] = {k: v for k, v in d['pieces'].items() if not job['levels']['65']['items'].get(k, '').startswith('Rarity: UNIQUE')}
    return d


if __name__ == '__main__':
    out = {}
    for name in sorted(os.listdir(ROOT + '/data/sums/wear')):
        d = json.load(open(f'{ROOT}/data/sums/wear/{name}')); out[d['id']] = pieces(d)
    at = ROOT + '/data/sums/builds/wear'  # builds with a tree of their own: ranked on that tree
    own = {n[:-5]: pieces(rares(n[:-5], json.load(open(f'{at}/{n}')))) for n in sorted(os.listdir(at))}
    json.dump({'level': 65, 'skills': out, 'builds': own}, open(ROOT + '/data/wear.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    print(len(out), 'skills')
