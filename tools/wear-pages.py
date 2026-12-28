#!/usr/bin/env python3
"""Picks what to look for on each piece out of the measured lines (data/sums/wear/) and writes data/wear.json for the pages.

A piece can carry three prefixes and three suffixes, so the picks never ask for more than that of either.
  python3 tools/wear-pages.py
"""
import json, os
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
    for l in lines:
        if l['d'] >= 1.015 and len([g for g in got if g['d'] > 1]) < (5 if slot == 'weapon' else 3): take(l)
    if slot != 'weapon': room['Prefix'] += 1
    hurt = len([l for l in got if l['d'] > 1])
    for l in sorted((l for l in lines if l['alive'] >= 1.015), key=lambda l: -l['alive'])[:4]:
        if len([g for g in got if g['alive'] > 1]) < (1 if hurt > 1 else 2) and slot != 'weapon': take(l)
    return got


out = {}
for name in sorted(os.listdir(ROOT + '/data/sums/wear')):
    d = json.load(open(f'{ROOT}/data/sums/wear/{name}')); o = {}
    for slot, p in d['pieces'].items():
        if slot not in SLOT: continue
        row = lambda l: [l['t'], round((l['d'] - 1) * 100), round((l['alive'] - 1) * 100), 1 if l['walk'] > 0 else 0]
        top = picks(p['lines'], SLOT[slot])
        rest = sorted((l for l in p['lines'] if l not in top and (l['d'] >= 1.005 or l['alive'] >= 1.005)), key=lambda l: -max(l['d'], l['alive']))
        o[SLOT[slot]] = {'top': [row(l) for l in top], 'rest': [row(l) for l in rest]}
    out[d['id']] = o
json.dump({'level': 65, 'skills': out}, open(ROOT + '/data/wear.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'skills')
