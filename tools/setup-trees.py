#!/usr/bin/env python3
"""The full tree and the lines to look for on gear for the squire and the Demon Magus, ready for their pages and their builds' pages: data/setup-pages.json.

A skeleton stands in for each (tools/sums/run-setup-trees.sh), so its own damage says nothing about theirs. Only how many times harder the tree makes a
Minion hit carries over, and that is all the pages show. data/sums/setup-trees.json, which tools/setups.py rates them with, is written from the same figures.
  WIW_WORK=<work folder> python3 tools/setup-trees.py      then tools/setups.py
"""
import importlib.util, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def tool(name):
    s = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(ROOT, 'tools', name + '.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
    return m


P, G = tool('make-pages'), tool('wear-pages')
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
CAT = {'body': ('armour.chest', 'Find body armour like this on the trade site'), 'helmet': ('armour.helmet', 'Search helmets on the trade site'), 'gloves': ('armour.gloves', 'Search gloves on the trade site'), 'boots': ('armour.boots', 'Search boots on the trade site'),
       'belt': ('accessory.belt', 'Search belts on the trade site'), 'amulet': ('accessory.amulet', 'Search amulets on the trade site'), 'ring1': ('accessory.ring', 'Search rings on the trade site')}
ALLIES = 'explicit.stat_1798257884'  # Allies in your Presence deal #% increased Damage
INC = 1.65  # the sceptre's own 65% increased Damage, which "before" already holds
# What these do for the stand-in says nothing about what they do for the squire or the demon. The squire's level follows yours (the game's own data: mercenary_companion_level_equals_player_level_minus_1),
# and a flat amount counts for more on a skeleton than on a Minion holding a good weapon.
NOT_THEIRS = re.compile(r'Level of all|added Attack|added Spell|to Spirit')
out, sums = {}, {'_': 'What a full tree of Minion passives does for one Minion. A skeleton stands in for the squire (a Brute, on a Duelist) and for the Demon Magus (a Frost Mage, on a Witch), counted as a Companion, as both of them are: Path of Building has neither. '
                      'before: damage a second with the sceptre and five supports and no passives. inc: the sceptre\'s own 65% increased Damage, which before already holds. Made with tools/sums/run-setup-trees.sh and tools/setup-trees.py, for one Minion instead of an army.'}
for who, cls in (('squire', 'Duelist'), ('magus', 'Witch')):
    i = who + '-tree'; top = J('data', 'sums', 'setups', i + '.json')['levels']['65']; row = top['rows'][-1]
    words = {}
    full = P.full_part({'slug': i, 'name': i, 'class': cls, 'type': None}, words, top['startNode'], {x['id']: x for x in top.get('classNodes') or []}, ('setups',), 'setups')
    base = row['dps']; full['base'] = {k: v for k, v in full['now'].items() if k != 'pick'}
    assert abs(full['base']['d'] / base - 1) < 1e-6, (who, full['base']['d'], base)
    measured = J('data', 'sums', 'setups', 'wear', i + '.json')
    for p in measured['pieces'].values():
        p['lines'] = [l for l in p['lines'] if not any(NOT_THEIRS.search(t) for t in l['t'])]
    out[who] = {'class': cls, 'full': full, 'words': words, 'wear': G.pieces(measured)}
    job = J('tools', 'sums', 'setups', i + '.json')['levels']['65']['search']
    trade = {'weapon': {'label': 'Find a sceptre like this on the trade site', 'query': P.weapon_query({'category': job['category'], 'stats': [s for s in job['stats'] if s[0] == ALLIES]}, 65)}}
    for slot, w in out[who]['wear'].items():
        if slot in CAT and w.get('search'):
            trade[slot] = {'label': CAT[slot][1], 'query': P.best_query(CAT[slot][0], 65, w['search'])}
    P.add_urls(trade); out[who]['trade'] = trade
    plans = J('data', 'sums', 'setups', 'tree', i + '.json')['plans']
    sums[who] = {'before': round(base, 1), 'inc': INC, 'plans': [{'key': k, 'd': round(p['figures']['d'], 1), 'alive': round(p['alive']), 'phys': round(p['figures']['mh'][0]), 'elem': round(min(p['figures']['mh'][1:4])), 'mana': p['figures']['mana'], 'regen': p['figures']['regen']} for k, p in zip(('hard', 'tough'), plans)]}
json.dump(out, open(os.path.join(ROOT, 'data', 'setup-pages.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
json.dump(sums, open(os.path.join(ROOT, 'data', 'sums', 'setup-trees.json'), 'w', encoding='utf8'), indent=1)
print({w: [round(p['d'] / sums[w]['before'], 2) for p in sums[w]['plans']] for w in ('squire', 'magus')})
