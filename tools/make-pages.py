#!/usr/bin/env python3
"""Makes data/pages/<slug>.json, data/names.json and data/names-words.json.

It joins three things and computes no game number of its own:
  data/sums/<slug>.json   what Path of Building worked out (tools/sums/run.sh)
  content/<slug>.json     the words and choices written by hand for a page
  concept/lists/pieces.json, content/terms.json, data/tree.json   the game's own wording and the passive tree

usage: python3 tools/make-pages.py [slug ...]
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf-8'))
LEAGUE = 'Conquerors of Wraeclast'
GAME = '1.0.1'
WORKED_ON = '2026-12-27'
GEAR_MOD_NOTE = 'stand-in gear'

PRICES = J('data', 'prices.json')
MONSTER = J('data', 'monster.json')
ORB = {'lesser': "Lesser Jeweller's Orb", 'greater': "Greater Jeweller's Orb", 'perfect': "Perfect Jeweller's Orb"}
SOCKET = {'lesser': 'third', 'greater': 'fourth', 'perfect': 'fifth'}


def orb_cost(kind):
    """What the orb for a socket costs, in whole Exalted, from the dated price file. 0 means next to nothing."""
    v = PRICES['prices'][ORB[kind]]
    return 0 if v < 0.5 else round(v)


PIECES = J('concept', 'lists', 'pieces.json')
# support gems the game has and Path of Building does not yet (content/gems-added.json says where each was read)
ADDED = J('content', 'gems-added.json')
for g in ADDED['added']:
    kind = g.get('kind', 'support')
    assert not any(x['name'] == g['name'] and x['kind'] == kind for x in PIECES), ('Path of Building holds it now: take it out of content/gems-added.json', g['name'])
    PIECES.append({'id': g['id'], 'kind': kind, 'name': g['name'], 'tier': g['tier'], 'tags': g['tags'], 'lines': g['lines'], 'level': 0, 'type': 'Support' if kind == 'support' else g['type'], 'added': True, 'see': g.get('see')})
for x in PIECES:
    # a game tag whose opening bracket was lost on the way (“Projectile|Projectiles]”): the word shown in game is the second one
    x['lines'] = [re.sub(r'\w+\|(\w+)\]', r'\1', l) for l in x['lines']]
BY = {}
for x in PIECES:
    BY.setdefault(x['name'], []).append(x)
TERMS = J('content', 'terms.json')['terms']
TREE = J('data', 'tree.json')
NODE = {n['id']: n for n in TREE['nodes']}
NOTABLE = {n['n'] for n in TREE['nodes'] if n['t'] in ('Notable', 'Keystone')}

ELEMENT = ('cold', 'fire', 'lightning', 'chaos', 'physical')


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower().replace("'", '')).strip('-')


def n(v):
    return f'{round(v):,}'


READY = {c['name'] for c in (J('content', f) for f in os.listdir(os.path.join(ROOT, 'content')) if f.endswith('.json')) if isinstance(c, dict) and c.get('ready')}
MISSES = []    # sums whose shown figures, keyed through, miss the shown result by more than 1 in 100


def dv(v):
    """A damage figure as the page shows it: one decimal under 100, whole from there up."""
    return round(v, 1) if round(v, 1) < 100 else round(v)


def nd(v):
    return f'{v:.1f}' if round(v, 1) < 100 else n(v)


def secs(v):
    s = f'{v:.2f}'.rstrip('0').rstrip('.')
    if v and abs(float(s) - v) / v > 0.0015:
        s = f'{v:.3f}'
    return s


def fac(v):
    """A factor as a visitor keys it: two decimals, or three where two would throw the sum off by more than 0.15 in 100."""
    s = f'{v:.2f}'
    if v and abs(float(s) - v) / abs(v) > 0.0015:
        s = f'{v:.3f}'
    return s


def amt(v):
    """An amount as a visitor keys it: a whole number, or one decimal where rounding would throw the sum off."""
    if 0 < v < 4 and abs(round(v, 1) - v) / v > 0.0015:   # a small hit many times a second: one decimal loses too much
        return f'{v:.2f}'
    if v and abs(round(v) - v) / abs(v) > 0.0015:
        return f'{v:,.1f}'
    return n(v)


def piece(name, kinds):
    for x in BY.get(name, []):
        if x['kind'] in kinds:
            return x
    return None


INSIDE = 'What it does to the skills you put in it'
TABS = {x['name']: x for x in J('data', 'sums', 'tabs.json')}


def plain_tabs(x):
    """[tab, its lines] for one skill. The calculator's own names for hidden parts, and lines it could not write, are not the game's words."""
    rows = [[INSIDE if re.match(r'Support\w+Player$', t['label']) else t['label'], [l for l in t['lines'] if '{' not in l]] for t in x['tabs']]
    return [r for r in rows if r[1]] or None


ALL_TABS = {x['name']: plain_tabs(x) for x in [*TABS.values(), *J('data', 'sums', 'tabs-others.json')]}


BOTH_PARTS = {'Poisonburst Arrow'}  # its arrow and its burst are counted together (tools/sums/poison.lua)


def tabs_of(name):
    """The parts inside a worked skill's own tooltip, in the game's words, and which of them our sums count."""
    x = TABS[name]
    own = lambda t: t['skill'].lower() == name.lower()   # the game writes "Cull The Weak" on the gem and "Cull the Weak" in its tooltip
    return {'gemLevel': x['gemLevel'], 'rows': [{'label': t['label'] if own(t) else (t['label'] if t['label'] in t['skill'] else f"{t['label']} ({t['skill']})"),
             'lines': t['lines'], 'counted': own(t) and (t['n'] == x['part'] or name in BOTH_PARTS)} for t in x['tabs'] if t['lines']]}


# what stands above a support gem's lines on its tooltip (tools/gem-heads.py), by the gem's id
HEADS = J('content', 'gem-heads.json')['heads']
HEADS.update({g['id']: g['head'] for g in ADDED['added'] if g['head']})
# gems that Path of Building marks "Legacy Gem": no longer in the game outside Standard league, so not in the library (the owner, 31 December 2026)
LEGACY = J('content', 'gem-heads.json')['legacy']
# gems the patch notes say can no longer be got (content/gems-gone.json, with where each was read)
GONE = {n for g in J('content', 'gems-gone.json')['gone'] for n in g['names']}
# a tag's name where the game's differs from the word in the data (Path of Building's tagString, and RePoE's gem_tags; "Blocking" is in RePoE's alone)
TAG_NAME = {'area': 'AoE', 'stages': 'Staged', 'wolf': 'Werewolf', 'active_blocking': 'Blocking'}


def tag_name(t):
    return TAG_NAME.get(t) or t.replace('_', ' ').title()


def whole(lines):
    """A passive's lines with a sentence the file broke in two put back together. A line under a heading that ends in a colon stays its own."""
    out = []
    for l in lines:
        if out and l.lstrip()[:1].islower() and not out[-1].rstrip().endswith(':') and not (len(out) > 1 and out[-2].rstrip().endswith(':')) and not any(o.rstrip().endswith(':') for o in out):
            out[-1] = out[-1].rstrip() + ' ' + l.lstrip()
        else:
            out.append(l)
    return out


# A sentence the file broke before a capital letter, which no rule can tell from two sentences: settled by hand, by the
# line that ends the first half (found 1 January 2027 by reading every line that ends in "of", "to", "with", "also", "have" or "on").
BROKEN = {"Empire's Grasp": 'Knocking back enemies with', "Viper's Pledge": 'inflict Corrupted Blood on', 'Corrosion': 'supported Skills also',
          'Fist Of Kalguur': 'Skills Gain 20% of', "Ailith's Chimes": 'expending Combo with', "Zerphi's Infamy": 'equal to 5% of',
          'Remnant Potency': 'Supported Skills have', 'Remnant Resonance': 'Supported Skills have'}


def mended(name, lines):
    end = BROKEN.get(name)
    if not end:
        return lines
    out, hit = [], False
    for l in lines:
        if out and out[-1].rstrip().endswith(end) and not hit:
            out[-1] = out[-1].rstrip() + ' ' + l.lstrip()
            hit = True
        else:
            out.append(l)
    assert hit, ('the broken line is no longer there: take it out of BROKEN', name)
    return out


def card_of(x):
    """The game's own words for one thing on our list, taken from its own record (two things can share a name)."""
    name = x['name']
    if x['kind'] == 'skill':
        # what comes before the first line for one gem level. A plain line after one is the rest of a wrapped line, not prose.
        first = next((i for i, l in enumerate(x['lines']) if l.startswith('[gem level')), len(x['lines']))
        prose = []
        for l in x['lines'][:first]:
            if prose and l[:1].islower():
                prose[-1] += ' ' + l
            else:
                prose.append(l)
        tags = ', '.join(tag_name(t) for t in x.get('tags', []) if t not in ('grants_active_skill', 'strength', 'dexterity', 'intelligence'))
        c = {'name': name, 'kind': 'Skill', 'sub': tags or None, 'lines': prose[:1], 'more': prose[1:] or None, 'tabs': ALL_TABS.get(name)}
        if x.get('added'):
            c['foot'] = ADDED['foot']    # not Path of Building's words: the card says where they were read
        return c
    if x['kind'] == 'support':
        tags = ', '.join(tag_name(t) for t in x.get('tags', []) if t not in ('grants_active_skill', 'strength', 'dexterity', 'intelligence', 'support'))
        # Path of Building's file breaks some sentences in two and leaves a space at the end of others: the words are kept, the break is not
        lines = []
        for l in x['lines']:
            if lines and l.lstrip()[:1].islower():    # some of the file's second halves start with a space
                lines[-1] = lines[-1].rstrip() + ' ' + l.lstrip()
            else:
                lines.append(l)
        c = {'name': name, 'kind': 'Support gem', 'sub': tags or None, 'req': HEADS.get(x['id']), 'lines': mended(name, [l.strip() for l in lines])}
        if x.get('added'):
            c['foot'] = ADDED['foot']    # not Path of Building's words: the card says where they were read
        return c
    if x['kind'] == 'passive_keystone':
        return {'name': name, 'kind': 'Keystone', 'sub': None, 'lines': x['lines']}
    if x['kind'] == 'unique':
        return {'name': name, 'kind': 'Unique item', 'sub': x.get('base'), 'req': f"Requires Level {x['level']}" if x.get('level') else None, 'lines': mended(name, whole(x['lines']))}
    return None


def notable_card(name):
    """A passive on the tree. Some share their name with a skill gem or a support, so ask for the passive first."""
    x = piece(name, ('passive_notable', 'passive_keystone'))
    return {'name': name, 'kind': 'Notable passive', 'sub': None, 'lines': whole(x['lines'])} if x and x['kind'] == 'passive_notable' else card(name)


def card(name):
    """The game's own words for a name. Never ours."""
    x = piece(name, ('skill',))
    if x:
        return card_of(x)
    x = piece(name, ('support',))
    if x:
        return dict(card_of(x), sub=None)    # the same joined lines as on the gem's own page
    x = piece(name, ('unique',))
    if x:
        return card_of(x)
    x = piece(name, ('passive_notable',))
    if x:
        return {'name': name, 'kind': 'Notable passive', 'sub': None, 'lines': whole(x['lines'])}
    x = piece(name, ('passive_keystone',))
    if x:
        return {'name': name, 'kind': 'Keystone', 'sub': None, 'lines': x['lines']}
    for key in (name, 'Elemental ' + name, name + 's', name + 'Elemental', 'Elemental ' + name + 's'):
        if key in TERMS:
            return {'name': name, 'kind': 'What the game calls ' + ('an ' if name[0] in 'AEIOU' else 'a ') + name, 'sub': None, 'lines': TERMS[key], 'prose': True}
    x = piece(name, ('passive_normal',))
    if x:
        return {'name': name, 'kind': 'Passive', 'sub': None, 'lines': whole(x['lines'])}
    # a passive our list missed: read it off the tree itself
    for m in TREE['nodes']:
        if m['n'] == name and m['t'] in ('Notable', 'Keystone') and m.get('sd'):
            return {'name': name, 'kind': 'Notable passive' if m['t'] == 'Notable' else 'Keystone', 'sub': None, 'lines': m['sd']}
    return None


def T(stat, lo):
    return {'type': 'and', 'filters': [{'id': stat, 'value': {'min': lo}, 'disabled': False}], 'disabled': False}


def weapon_query(search, lv):
    stats = []
    for s in search['stats']:
        stats.append(T(s[0], s[1]))
    f = {'type_filters': {'filters': {'category': {'option': search['category']}, 'rarity': {'option': 'nonunique'}}},
         'req_filters': {'filters': {'lvl': {'max': lv}}}}
    return {'status': {'option': 'available'}, 'stats': stats, 'filters': f}


RES = [{'id': f'pseudo.pseudo_total_{x}_resistance', 'disabled': False} for x in ('fire', 'cold', 'lightning')]


def life_query(cat, lv):
    return {'status': {'option': 'available'},
            'stats': [{'type': 'and', 'filters': [{'id': 'pseudo.pseudo_total_life', 'disabled': False}], 'disabled': False},
                      {'type': 'count', 'value': {'min': 1}, 'filters': RES, 'disabled': False}],
            'filters': {'type_filters': {'filters': {'category': {'option': cat}}}, 'req_filters': {'filters': {'lvl': {'max': lv}}}}}


def best_query(cat, lv, s):
    """The piece with its best lines: what it must have, how many of the rest, and a Resistance (tools/wear-pages.py chose them)."""
    must, some, n = s
    f = lambda rows: [{'id': i, 'value': {'min': lo}, 'disabled': False} for i, lo in rows]
    q = life_query(cat, lv)
    q['stats'] = [{'type': 'and', 'filters': f(must), 'disabled': False}, {'type': 'count', 'value': {'min': n}, 'filters': f(some), 'disabled': False}, q['stats'][1]]
    return q


def unique_query(name, base):
    return {'status': {'option': 'available'}, 'name': name, 'stats': [{'type': 'and', 'filters': [], 'disabled': False}], 'filters': {}, 'type': base}


def resist_words(t, weapon_word):
    eff, typ = t['eff'], t['type']
    if typ == 'Physical':
        if abs(eff - 1) < 0.005:
            return {'mult': 1.0, 'words': 'none of it', 'note': 'its Armour takes nothing off a hit this size', 'armour': True}
        if eff > 1:
            return {'mult': round(eff, 3), 'words': f'none of it, and it lands {round((eff - 1) * 100)}% harder', 'note': 'the boss’s Armour is fully broken: it stops nothing, and Physical hits land harder', 'armour': True}
        return {'mult': round(eff, 3), 'words': f'{round((1 - eff) * 100)}% of it', 'note': 'the boss’s Armour: it takes more off small hits than big ones', 'armour': True}
    er, pen = t.get('enemyRes') or 0, t.get('pen') or 0
    if er < 0:
        return {'mult': round(eff, 3), 'enemy': er, 'pen': pen, 'words': f'none of it, and it lands {round((eff - 1) * 100)}% harder',
                'note': f'your curse takes the boss’s {typ} Resistance to −{abs(round(er))}%'}
    frac = {0.5: 'half of it', 0.8: 'a fifth of it', 1.0: 'none of it', 0.75: 'a quarter of it', 0.7: '30% of it', 0.6: '40% of it'}
    key = round(eff, 2)
    words = frac.get(key) or (f'{round((1 - eff) * 100)}% of it' if eff < 1 else f'none of it, and it lands {round((eff - 1) * 100)}% harder')
    if er == 0 and pen == 0:
        note = f'the boss has no {typ} Resistance'
    elif pen == 0:
        note = f'{round(er)}% {typ} Resistance'
    elif pen >= er and abs(eff - 1) < 0.005:
        note = f'{round(pen)} penetration against {round(er)}%'
    else:
        note = f'{round(er)}%, less {round(pen)} penetration'
    return {'mult': round(eff, 3), 'enemy': er, 'pen': pen, 'words': words, 'note': note}


def parts(lst, weapon_word, step_names, key='value', mult=False):
    """Name the pieces behind a multiplier or an increase. Small unnamed passives are gathered into one line."""
    out, small = [], 0
    for p in lst:
        name, v = p['name'], p['value']
        if p.get('kind') == 'item':
            name = name if piece(name, ('unique',)) else 'your ' + weapon_word
        elif p.get('kind') == 'passive' and name not in NOTABLE and name not in step_names:  # a class's own notable is a step, but not on the common tree
            if mult:
                out.append({'name': name, 'value': round(v, 3)})
            else:
                small += v
            continue
        hit = next((o for o in out if o['name'] == name), None)
        if hit and not mult:
            hit['value'] += v
        else:
            out.append({'name': name, 'value': round(v, 3) if mult else v})
    if small:
        out.append({'name': 'small passives on the way', 'value': small})
    return out


def armour_ratio(rows):
    """How hard the boss's Armour is to get through at this level: a hit of X Physical keeps kX / (1 + kX), and never less than a quarter.
    Read from a step where the quarter isn't what decides it; None where every step is that small."""
    for r in reversed(rows):
        for t in r['types']:
            if t['type'] == 'Physical' and 0.2501 < t['eff'] < 1 and t['avg']:
                return t['eff'] / (1 - t['eff']) / (t['avg'] / t['eff'])
    return None


def make_sum(r, prev, skill, weapon_word, use, step_names, other=None, armour=None):
    if not r['types']:
        return None
    types = []
    for t in r['types']:
        w = t['rows'][0] if t['rows'] else {}
        lo, hi = t.get('lo', w.get('lo')), t.get('hi', w.get('hi'))
        inc, more = t.get('inc', w.get('inc', 1)), t.get('more', w.get('more', 1))
        types.append({'type': t['type'], 'lo': round(lo, 1), 'hi': round(hi, 1),
                      'inc': round(inc, 4), 'incPct': round((inc - 1) * 100),
                      'incParts': parts(t.get('incParts', []), weapon_word, step_names),
                      'more': round(more, 4), 'moreParts': parts(t.get('moreParts', []), weapon_word, step_names, mult=True),
                      'resist': resist_words(t, weapon_word), 'avg': round(t['avg'], 1 if t['avg'] >= 10 else 2), 'simple': bool(t.get('plain'))})
    types.sort(key=lambda t: -t['avg'])
    s = {'result': dv(r['dps']), 'use': use,
         'hitLabel': f"{skill} at level {r.get('gemLevel')} hits for",
         'types': types,
         'crit': {'chance': round(r['crit']['chance'], 1), 'mult': round(r['crit']['mult'], 2), 'effect': round(r['crit']['effect'], 4)},
         'hitChance': round(r['hitChance']), 'time': round(r['time'], 3), 'rate': round(r['rate'], 4),
         'other': round(r['other'], 3), 'status': 'paper'}
    # our arithmetic, kept beside the calculator's figure so a test can hold the two together
    dot = bool(r.get('dot'))  # damage over time: a figure for each second already, so no critical hits, no chance to hit and no cast time
    strikes = round(r.get('strikes') or 1, 2)  # one use that strikes many times
    army = r.get('army')  # Minions: the sum is one of them, then how many you have
    mine = sum(t['avg'] for t in types) * r['other'] if dot else sum(t['avg'] for t in types) * s['crit']['effect'] * s['hitChance'] / 100 / r['time'] * strikes * r['other'] if r['time'] else 0
    if army:
        mine *= army['n']
    mine += r.get('poison') or 0
    s['check'] = round(mine, 1)
    ch = []
    if prev:
        pt = {t['type']: t for t in prev['types']}
        for t in types:
            p = pt.get(t['type'])
            if not p:
                ch.append(t['type'] + '.new')
                continue
            if abs(p['lo'] - t['lo']) > 0.05 or abs(p['hi'] - t['hi']) > 0.05:
                ch.append(t['type'] + '.hit')
            if abs(p['inc'] - t['inc']) > 0.0005:
                ch.append(t['type'] + '.inc')
            if abs(p['more'] - t['more']) > 0.0005:
                ch.append(t['type'] + '.more')
            if abs(p['resist']['mult'] - t['resist']['mult']) > 0.0005:
                ch.append(t['type'] + '.resist')
        if abs(prev['crit']['effect'] - s['crit']['effect']) > 0.0005:
            ch.append('crit')
        if prev['hitChance'] != s['hitChance']:
            ch.append('hitChance')
        if abs(prev['time'] - s['time']) > 0.0005:
            ch.append('time')
    s['changed'] = ch
    # the tape: one thing done to the number on each line, with the running total after it
    main, extra = types[0], types[1:]
    unit = 'cast' if use == 'cast' else 'attack'
    links, run = [], (main['lo'] + main['hi']) / 2
    keyed = [0.0]
    def link(key, label, sign, value, shown, detail, better_high=True):
        v = float(shown.replace(',', ''))
        keyed[0] = v if sign == 'start' else keyed[0] * v if sign == '×' else keyed[0] / v if sign == '÷' else keyed[0] + v
        links.append({'key': key, 'label': label, 'sign': sign, 'value': value, 'shown': shown, 'detail': detail, 'total': dv(keyed[0]), 'betterHigh': better_high})
    with_weapon = '' if use == 'cast' or weapon_word == 'sceptre' else f', with this {weapon_word}'
    if dot:
        link('dot', 'Each second', 'start', round(run, 1), amt(run), f"{amt(run)} {main['type']} a second, {skill} at level {r.get('gemLevel')}")
    else:
        link('hit', 'Hit', 'start', round(run, 1), amt(run), f"{n(main['lo'])} to {n(main['hi'])} {main['type']}, {skill} at level {r.get('gemLevel')}{with_weapon}")
    run *= main['inc']
    link('inc', 'Increases', '×', main['inc'], fac(main['inc']), ', '.join(f"{p['name']} {round(p['value'])}%" for p in main['incParts']) or 'none yet')
    run *= main['more']
    link('more', 'Multipliers', '×', main['more'], fac(main['more']), ', '.join(f"{p['name']} ×{p['value']:g}" for p in main['moreParts']) or 'none yet')
    if main['simple']:
        run *= main['resist']['mult']
    else:
        run = main['avg']
    share, note = main['resist']['mult'], main['resist']['note']
    if main['simple'] and run and abs(main['avg'] / run - 1) > 0.005:   # a hit so small that its rounding shows in the total
        share, note, run = main['avg'] / (run / share), note + '. On a hit this small, rounding shows too', main['avg']
    link('resist', 'Boss resists', '×', share, fac(share), note)
    for t in extra:
        run += t['avg']
        bits = f"{n(t['lo'])} to {n(t['hi'])}"
        if t['inc'] != 1:
            bits += f" × {t['inc']:.2f}"
        if t['more'] != 1:
            bits += f" × {t['more']:.2f}"
        if t['resist']['mult'] != 1:
            bits += f" × {t['resist']['mult']:.2f}"
        link('extra:' + t['type'], f"{t['type']} on top", '+', t['avg'], amt(t['avg']), f"{t['type']}, each hit: {bits}")
    run *= s['crit']['effect']
    cm = s['crit']['mult']
    if not dot:
        link('crit', 'Critical hits', '×', s['crit']['effect'], fac(s['crit']['effect']), f"{s['crit']['chance']:g}% of hits land " + ('double' if cm == 2 else f'×{cm:g}') if s['crit']['chance'] else 'it can’t land any now')
    if s['hitChance'] < 100:
        run *= s['hitChance'] / 100
        link('hitChance', 'Chance to hit', '×', s['hitChance'] / 100, f"{s['hitChance'] / 100:.2f}", f"{s['hitChance']} in 100 attacks land")
    if not dot:
        run /= r['time']
        ready = skill in READY   # held back by its cooldown, not by how fast you attack
        link('time', 'Between hits' if r.get('upFor') else 'Until the next' if ready else 'Cast time' if use == 'cast' else 'Attack time', '÷', round(r['time'], 3), secs(r['time']), f'seconds from one hit to the next. Attack Speed doesn’t change it' if r.get('upFor') else f'seconds for one use, all {strikes:g} strikes' if strikes > 1 else 'seconds until it is ready again: the cooldown' if ready else f'seconds for one {unit}' + (', the draw included' if r.get('hold') else ''), better_high=False)
    if strikes > 1:
        run *= strikes
        link('strikes', 'Strikes in one use', '×', strikes, f'{strikes:g}', f'{strikes:g} strikes when one use spends 3 Frenzy Charges and every strike goes to the same enemy')
    if abs(r['other'] - 1) > 0.004:
        run *= r['other']
        # a critical hit is bigger, so Armour takes a smaller share of it: work that out, and name it only where it fits the gap
        why = None
        ph = next((t for t in r['types'] if t['type'] == 'Physical'), None)
        if ph and armour and 0 < ph['eff'] < 1:
            c, x = s['crit']['chance'] / 100, armour * ph['avg'] / ph['eff'] * cm
            whole = sum(t['avg'] for t in r['types'])
            gap = 1 + ((1 - c + c * cm * max(0.25, x / (1 + x)) / ph['eff']) / s['crit']['effect'] - 1) * ph['avg'] / whole
            if abs(gap - r['other']) < 0.0025:
                why = ('Armour on crits', 'Critical hits are bigger, so the boss’s Armour takes a smaller share of their Physical damage.')
            elif other and abs(gap * other[2] - r['other']) < 0.0025:
                other = (other[0], other[1] + (' The rest is critical hits: they are bigger, so the boss’s Armour takes a smaller share of their Physical damage.' if gap > 1.004 else ''), other[2])
        label, detail = why or (other and other[:2]) or ('Not explained', 'Path of Building’s figure differs from the lines above by this much. We can’t name the reason yet.')
        link('other', label, '×', round(r['other'], 3), fac(r['other']), detail)
    if r.get('poison'):
        two = r['poisonAtOnce'] >= 2
        # how far our own shot-by-shot check fell short of the calculator's estimate, by skill
        shots, high = {'dagger': ('stabs', '3% to 9%'), 'bow': ('shots', '1% to 7%')}[weapon_word]
        link('poison', 'Poison on top', '+', round(r['poison'], 1), amt(r['poison']), f"What the {'two strongest Poisons do' if two else 'strongest Poison does'} to the boss each second, while you keep attacking. Each lasts {round(r['poisonLasts'], 1):g} seconds, and only {'two count' if two else 'one counts'} at a time. The game’s rule: every second a Poison deals a fifth of the Physical and Chaos damage of the hit that left it, before Armour. Here it is ×{r['poisonMore']:.2f} for stronger Poisons, and the best of your latest {shots}, critical hits included, are the ones that count. This is Path of Building’s estimate, and our own check found it a little high: the whole figure is too high by {high}, most at the first steps.")
    if army:
        link('army', 'How many you have', '×', army['n'], str(army['n']), f"{round(army['spirit'])} Spirit, at {round(army['cost'])} for each one")
    s['keyed'] = round(keyed[0], 2)
    links[-1]['total'] = s['result']
    pl = {l['key']: l for l in (prev or {}).get('links', [])}
    for l in links:
        b = pl.get(l['key'])
        # lit only when the figure a reader sees has moved; the unexplained line is never lit
        l['changed'] = bool(prev) and l['key'] != 'other' and (b is None or b['shown'] != l['shown'])
        l['was'] = b['shown'] if (b and l['changed']) else None
        l['better'] = None if not l['changed'] else (True if b is None else ((l['value'] > b['value']) == l['betterHigh']))
        del l['betterHigh']
    s['links'] = links
    inner = ' × '.join(l['shown'] for l in links if l['key'] in ('hit', 'dot', 'inc', 'more', 'resist'))
    ex = ''.join(' + ' + l['shown'] for l in links if l['key'].startswith('extra:'))
    tail = ''.join(f" {l['sign']} {l['shown']}" for l in links if l['key'] in ('crit', 'hitChance', 'time', 'strikes', 'other', 'poison', 'army'))
    s['oneLine'] = (f"({inner}{ex})" if ex else inner) + tail + f" = {nd(s['result'])}"
    s['before'] = prev['result'] if prev else None
    return s


def auto_passive(name, sm, prev, use):
    """What a passive step changed, read straight off the two sums. Used when no sentence was written by hand.
    "increased" lines add together and "more" lines multiply: the words are kept apart here as the glossary keeps them."""
    unit = 'cast' if use == 'cast' else 'attack'
    if any(l['key'] == 'strikes' for l in sm['links']):
        out_unit = 'use'
    else:
        out_unit = unit
    now = {l['key']: l for l in sm['links']}
    was = {l['key']: l for l in prev['links']}
    out, catch = [], None
    d = round((now['inc']['value'] - was['inc']['value']) * 100)
    if d > 0:
        first = abs(was['inc']['value'] - 1) < 0.005
        kind = sm['types'][0].get('type') or ''
        out.append(f"With the passives on the way, this adds {d}% to your {kind + ' ' if kind else ''}increases." + (' They are your first, so they count in full.' if first else ''))
    mt, pt = sm['types'][0], prev['types'][0]
    dp = round((mt['resist'].get('pen') or 0) - (pt['resist'].get('pen') or 0))
    if dp > 0:
        tot, er = round(mt['resist']['pen']), round(mt['resist']['enemy'])
        out.append(('They also add' if out else 'With the passives on the way it adds') + f" {dp} penetration, {tot} in all against the {er}% the boss resists." + (' That is more than the boss has, so its Resistance stops counting.' if tot > er else ''))
    if 'hitChance' in now and 'hitChance' in was and now['hitChance']['shown'] != was['hitChance']['shown']:
        out.append(f"{round(now['hitChance']['value'] * 100)} in 100 {unit}s land, up from {round(was['hitChance']['value'] * 100)}.")
    if 'time' not in now:
        return ' '.join(out), catch
    if now['time']['value'] < was['time']['value'] - 0.0005 and now['time']['shown'] != was['time']['shown']:
        out.append(f"One {out_unit} takes {now['time']['shown']} seconds, down from {was['time']['shown']}.")
    if now['time']['value'] > was['time']['value'] + 0.0005 and now['time']['shown'] != was['time']['shown']:
        catch = f"One {out_unit} takes {now['time']['shown']} seconds, up from {was['time']['shown']}."
    if now['crit']['shown'] != was['crit']['shown']:
        out.append(f"Critical hits now count for ×{now['crit']['shown']}.")
    return ' '.join(out), catch


def fill(text, ctx):
    """{time}, {prev.cost}, {first.dps}, {r10.time}, {ratio.lasts}, {level}, {gem}, {mana}: numbers from this level's rows."""
    if not text:
        return text

    def val(m):
        key = m.group(1)
        if key.startswith('w:'):
            return m.group(0)
        ref, _, field = key.rpartition('.')
        rows, i = ctx['rows'], ctx['i']
        if key in ctx and key not in ('rows', 'i'):
            return str(ctx[key])
        if ref == 'ratio':
            a, b = rows[i][field], rows[i - 1][field]
            return f'{a / b:.1f}'.replace('.0', '') if b > 0 else '?'
        row = rows[i] if ref in ('', 'cur') else rows[i - 1] if ref == 'prev' else rows[0] if ref == 'first' else rows[-1] if ref == 'last' else rows[int(ref[1:]) - 1]
        if field in ('lo', 'hi'):
            t = max(row['types'], key=lambda t: t['avg'])
            return amt(t[field]) if row.get('dot') else n(t[field] if field in t else t['rows'][0][field])
        if field == 'duration':
            return f'{v:.1f}'.rstrip('0').rstrip('.') if (v := row['duration']) else '?'
        if field == 'pen':
            return str(round(max(row['types'], key=lambda t: t['avg']).get('pen') or 0))
        if field in ('army', 'each', 'spirit', 'spiritEach'):
            a = row['army']
            return str(a['n']) if field == 'army' else nd(a['each']) if field == 'each' else str(round(a['spirit' if field == 'spirit' else 'cost']))
        if field == 'useTime':
            return secs(row['useTime'])
        if field == 'hitChance':
            return str(round(row['hitChance']))
        v = row[field]
        if field == 'dps':
            return nd(v)
        if field == 'lasts' and v >= 90:
            # the site shows a minute and a half or more in minutes; a sentence does the same, with the unit
            return f"{int(v / 6 + 0.5) / 10:g} minutes"
        return secs(v) if field == 'time' else n(v)
    return re.sub(r'\{([^{}]+)\}', val, text)


def marks(text):
    return re.findall(r'\{w:([^|}]+)', text or '')


def tree_part(paths, start_id, cls, over=None):
    over = over or {}
    ids = [i for p in paths for i in p['path']]
    if not ids:
        return None
    start = NODE[start_id]
    xs = [NODE[i]['x'] for i in ids] + [start['x']]
    ys = [NODE[i]['y'] for i in ids] + [start['y']]
    M = 2300
    box = (min(xs) - M, min(ys) - M, max(xs) + M, max(ys) + M)
    reg = [m for m in TREE['nodes'] if box[0] <= m['x'] <= box[2] and box[1] <= m['y'] <= box[3] and m['t'] != 'OnlyImage' and (m['t'] != 'ClassStart' or m['id'] == start_id)]
    order = {m['id']: k for k, m in enumerate(reg)}
    TY = {'Normal': 0, 'Notable': 1, 'Keystone': 2, 'Socket': 3, 'ClassStart': 4}
    R = TREE['radii']
    nodes = [[m['x'], m['y'], TY[m['t']], (over[m['id']]['n'] if m['id'] in over else m['n']) if m['t'] != 'ClassStart' else f'Where a {cls} starts', (over[m['id']].get('sd') if m['id'] in over else m.get('sd')) or []] for m in reg]
    edges, seen = [], set()
    for m in reg:
        for o in m['l']:
            if o in order and (o, m['id']) not in seen and o != m['id']:
                seen.add((m['id'], o))
                b, arc = NODE[o], 0
                if m.get('g') == b.get('g') and m.get('o') == b.get('o') and m.get('o') and R[m['o']] and m.get('gx') is not None:
                    cx, cy = m['gx'], m['gy']
                    cr = (m['x'] - cx) * (b['y'] - cy) - (m['y'] - cy) * (b['x'] - cx)
                    arc = R[m['o']] * (1 if cr > 0 else -1)
                if m['t'] == 'ClassStart' or b['t'] == 'ClassStart':
                    arc = 0
                edges.append([order[m['id']], order[o], arc])
    return {'kinds': ['Passive', 'Notable passive', 'Keystone', 'Jewel socket', f'Where a {cls} starts'],
            'box': [box[0], box[1], box[2] - box[0], box[3] - box[1]], 'start': order[start_id],
            'nodes': nodes, 'edges': edges,
            'ids': [m['id'] for m in reg],
            'steps': [{'step': p['n'], 'name': p['name'], 'path': [order[i] for i in p['path']]} for p in paths]}


def full_part(c, words, start_id, over, at=(), jobs='jobs'):
    """Every point placed: the trees treeplan.py found for this skill, with what the character has after each stretch."""
    path = os.path.join(ROOT, 'data', 'sums', *at, 'tree', c['slug'] + '.json')
    if not os.path.exists(path):
        return None
    d = J('data', 'sums', *at, 'tree', c['slug'] + '.json')
    big = lambda r: {'d': r['d'], 'life': round(r['life']), 'es': round(r['es']), 'hit': round(r['mh'][0]), 'ele': round(min(r['mh'][1:4]))}

    def plan(key, end, p):
        by, name = p.get('by'), lambda i: (over.get(i) or NODE[i])['n']
        path = [i for w in p['order'] for i in w]
        tree = tree_part([{'n': 1, 'name': '', 'path': path}], start_id, c['class'], over)
        ids = {i: k for k, i in enumerate(m for m in tree.pop('ids'))}
        tree['ring'] = [ids[i] for i in p['ring']]
        rows, was = [], 0
        for way, w in zip(p['order'], p['walk']):
            named = [name(i) for i in way if NODE[i]['t'] == 'Notable' and i not in p['ring']]
            free = [name(i) for i in way if NODE[i]['t'] == 'Notable' and i in p['ring']]
            # short stretches with no named passive join the one after them, so the list stays short
            if rows and not rows[-1]['named'] and not rows[-1]['jewel']:
                r = rows[-1]
            else:
                r = {'from': was + 1, 'named': [], 'free': [], 'small': 0, 'jewel': False}; rows.append(r)
            r['named'] += named + free; r['free'] += free; r['small'] += len(way) - len(named) - len(free)
            r['jewel'] = r['jewel'] or bool(by and by['socket'] in way)
            r['w'] = w
            r.update(to=w['points'], level=w['level'], d=w['d'], life=round(w['life']), es=round(w['es'])); was = w['points']
        # a row that adds no damage says what it does add
        last = {'d': 0, 'es': 0, 'ehp': 0, 'dry': 0}
        for r in rows:
            w = r.pop('w')
            r['else'] = None if w['d'] > last['d'] * 1.005 else 'es' if w['es'] > last['es'] * 1.02 + 1 else 'alive' if w['ehp'] > last['ehp'] * 1.005 else 'mana' if w['dry'] > last['dry'] * 1.02 else 'way'
            last = w
        nodes = {name(i): over.get(i) or NODE[i] for w in p['order'] for i in w if NODE[i]['t'] in ('Notable', 'Keystone')}  # the passives taken, with the wording this class gets: two can share a name
        for r in rows:
            for k in ('named', 'free'):
                r[k] = [f'{x} (passive)' if words.get(x, {}).get('kind') in ('Skill', 'Support gem') else x for x in r[k]]
            for x in r['named']:
                words[x] = {'name': x, 'kind': 'Notable passive', 'sub': None, 'lines': whole(nodes[x.replace(' (passive)', '')]['sd'])}
        if by:
            words[by['name']] = card(by['name'])
        ATTR = ['Strength', 'Dexterity', 'Intelligence']
        pick = sorted(((sum(1 for v in p['attributes'].values() if v == k + 1), a) for k, a in enumerate(ATTR)), reverse=True)
        return {'key': key, **big(p['figures']), 'lasts': round(p['dry']) if p['dry'] < 9999 else -1, 'by': by and {'name': by['name'], 'what': by['what']}, 'tree': tree, 'rows': rows,
                'pick': [[a, k] for k, a in pick if k], 'lack': [[a, k] for a, k in p['lack'].items() if k], 'file': c['slug'] + end + '.build'}
    hard, tough = d['plans']
    out = [plan('hard', '', hard)] + ([plan('jewel', '-jewel', hard['jewel'])] if hard['jewel'] else []) + [plan('tough', '-tough', tough)]
    said = ' '.join(l for p in d['plans'] + [hard['jewel'] or {'path': [], 'ring': []}] for i in p['path'] + p['ring'] for l in (over.get(i) or NODE[i]).get('sd') or [])
    mods = ' '.join(J('tools', 'sums', jobs, c['slug'] + '.json')['levels'][str(d['level'])]['mods'])
    gear = {k: int(re.search(r'\+?(\d+)' + pat, mods).group(1)) for k, pat in (('life', ' to maximum Life'), ('mana', ' to maximum Mana'), ('regen', '% increased Mana Regeneration'))}
    tj = tough['jewel']
    if tj and tj['alive'] > tough['alive']:
        out[-1]['better'] = {'name': tj['by']['name'], 'what': tj['by']['what'], 'd': tj['figures']['d']}
        words[tj['by']['name']] = card(tj['by']['name'])
    # the steps' passives this tree does not hold: following one after the other means taking those points back
    steps = {i for q in J('data', 'sums', *at, c['slug'] + '.json')['levels'][str(d['level'])]['treeSteps'] for i in q['path']}
    back = len(steps - {i for w in hard['order'] for i in w})
    stones = sorted({NODE[i]['n'] for p in d['plans'] for w in p['order'] for i in w if NODE[i]['t'] == 'Keystone'})
    # the two keystones that move our sums, where they are near enough to be worth the walk
    keys, kb = [], J('data', 'sums', *at, 'treekeys', c['slug'] + '.json')
    assert abs(kb['before']['d'] / hard['figures']['d'] - 1) < 1e-9, ('run run-treekeys.sh again', c['slug'])
    # a second program's count of how long the Mana lasts must agree with the planner's
    dry = kb['before']['lasts'] if kb['before']['lasts'] >= 0 else 9999
    assert abs(dry - hard['dry']) <= 0.01 * dry + 0.1, ('the two counts of Mana differ', c['slug'], dry, hard['dry'])
    for r in kb['rows']:
        a, b = r['after'], kb['before']
        if r['name'] == 'Resolute Technique' and a['d'] >= b['d'] * 1.03 or r['name'] == 'Mind Over Matter' and r['points'] <= 3 and a['hit'] >= b['hit'] * 1.05:
            keys.append({'name': r['name'], 'points': r['points'], 'd': [b['d'], a['d']], 'hit': [round(b['hit']), round(a['hit'])], 'chance': round(b['chance'])})
            words[r['name']] = card(r['name']); assert words[r['name']], r['name']
    return {'level': d['level'], 'points': d['budget'], 'back': back, 'stones': stones, 'keys': keys, 'gear': gear, 'far': d['far'], 'mana': 'from Mana before Life' in said, 'boss': 'Unique Enem' in said, 'strike': 'Area Damage' in said and 'strike' in ((piece(c['name'], ('skill',)) or {}).get('tags') or []), 'after': 'to cause an Aftershock' in said and d['id'] in ('sunder', 'earthshatter', 'rolling-slam', 'furious-slam', 'volcanic-fissure', 'leap-slam', 'falling-thunder', 'vaulting-impact'), 'now': {'points': d['page']['points'], 'pick': d['page']['pick'], **big(d['page']['figures'])}, 'plans': out}


def alive(level_out, last, cls):
    """Staying alive: what one boss hit takes, from Path of Building's stand-in boss. Targets, each with its sum."""
    e = level_out['enemy']
    md, hit, lv = e['monsterDamage'], e['boss'], e['level']
    allow = 1.5 * e['bossShare']
    res = round(last['res']['Fire'])
    life = round(last['life'])
    target = 75
    now = round(hit * (1 - res / 100))
    at = round(hit * (1 - target / 100))
    minus = lambda v: str(v).replace('-', '−')

    def tape(steps, result):
        links, run = [], None
        for key, label, sign, value, shown, detail in steps:
            run = value if sign == 'start' else run * value
            links.append({'key': key, 'label': label, 'sign': sign, 'value': value, 'shown': shown, 'detail': detail, 'total': round(run), 'changed': False, 'was': None, 'better': None})
        links[-1]['total'] = result
        line = ' × '.join(l['shown'] for l in links) + f' = {n(result)}'
        return links, line
    head = [('monster', 'Monster damage', 'start', md, n(md), f'what Path of Building holds for a monster at level {lv}'),
            ('boss', 'A boss', '×', allow, f'{allow:.2f}', 'Path of Building’s allowance for one hit from a boss: 1.5 × ' + f"{e['bossShare']:.2f}")]
    l1, o1 = tape(head + [('res', 'Gets past 75%', '×', 0.25, '0.25', 'a quarter of a Fire, Cold or Lightning hit gets past 75% Resistance')], at)
    l2, o2 = tape(head + [('res', f'At {minus(res)}%', '×', 1 - res / 100, f'{1 - res / 100:.2f}', f'{minus(res)}% Resistance: the campaign’s penalty with nothing on your gear to answer it')], now)
    l3, o3 = tape(head + [('four', 'Four hits', '×', 4, '4', 'how many hits to live through: a judgement of ours, not a rule of the game')], 4 * hit)
    return {
        'bossHit': hit, 'resNow': res, 'resTarget': target, 'resNeed': target - res,
        'takesNow': now, 'takesAtTarget': at, 'lifeNow': life, 'lifeTarget': 4 * hit,
        'hitsNow': life // now if now else None, 'hitsAtTarget': life // at if at else None,
        'targets': [
            {'label': 'Resistances', 'target': f'{target}% in Fire, Cold and Lightning', 'against': 'the number on your character sheet in game',
             'why': f'At {target}% a boss’s hit takes {n(at)}. With nothing on your gear it takes {n(now)}.', 'status': 'paper', 'sums': [0, 1]},
            {'label': 'Life', 'target': f'{n(4 * hit)} or more', 'against': 'your Life on your character sheet in game',
             'why': 'Enough for four of the boss’s hits that Resistances don’t soften, such as a Physical hit. ' + f'This page’s stand-in character has {n(life)} Life: a figure in our sums, not a second target.', 'status': 'theory', 'sums': [2]}],
        'sums': [
            {'label': f'A boss’s hit at {target}% Resistance takes', 'links': l1, 'oneLine': o1, 'result': at, 'status': 'paper',
             'note': 'Path of Building’s stand-in for a boss, not a boss we measured in game.'},
            {'label': 'The same hit with no Resistance on your gear takes', 'links': l2, 'oneLine': o2, 'result': now, 'status': 'theory',
             'note': 'By Path of Building’s count the campaign takes 60% off each Resistance by its end. We have not seen in game when each part of that lands, so before the end of the campaign this is the worst case.'},
            {'label': 'Life to aim for', 'links': l3, 'oneLine': o3, 'result': 4 * hit, 'status': 'theory',
             'note': 'Four hits is our judgement. Armour, Evasion and Energy Shield are not worked out here yet.'}],
        'lines': [
            f'Resistances first: {target}% in Fire, Cold and Lightning. That is the most the game allows without special gear.',
            f'Then Life: {n(4 * hit)} or more at level {lv}.',
            'Armour, Evasion and Energy Shield are not worked out yet.'],
        'status': 'paper'}


def far_off(c, last):
    """A thrown or shot skill lands less often the further off the enemy stands; every sum has the boss at two metres. Says so on the page."""
    f = os.path.join(ROOT, 'data', 'sums', 'extras', c['slug'] + '.json')
    q = J('data', 'sums', 'extras', c['slug'] + '.json') if os.path.exists(f) else {'rows': []}
    r = next((x for x in q['rows'] if x['id'] == 'six-metres'), None)
    if not r:
        return None
    assert abs(q['plain'] - last['dps']) <= last['dps'] * 0.01, ('run run-extras.sh again', c['slug'])
    miss = next(x for x in c['fixes'] if x['symptom'] == 'You miss a lot')
    miss['fix'] = (f"Stand closer first: it costs nothing. Aim is at its best within 2 metres and gets worse the further off the enemy is. "
                   + miss['fix'])
    c['counts'] = c['counts'].rstrip() + f" The boss stands 2 metres away. From 6 metres the damage is {round((1 - r['dps'] / r['way']) * 100)}% lower, because more attacks miss."
    return r


def make_skill(c):
    sums = J('data', 'sums', c['slug'] + '.json')
    job = J('tools', 'sums', 'jobs', c['slug'] + '.json')
    # a skill of Tier 13 is first cut from a level 13 gem, which asks for level 52: no tab for a level that can't use it
    levels = sorted(int(k) for k in sums['levels'] if int(k) >= (first_level(c['name']) if c['kind'] == 'skill' else 1))
    steps_c = c['steps']
    assert len(steps_c) == len(job['steps']), (c['slug'], len(steps_c), len(job['steps']))
    for a, b in zip(steps_c, job['steps']):
        if b['kind'] in ('support', 'passive'):
            assert a['name'] == b['name'], (a['name'], b['name'])
    words_wanted = set(c.get('words', [])) | {c['name']}
    step_names = [s['name'] for s in steps_c]
    out_steps, by_level = [], {}
    top = sums['levels'][str(levels[-1])]
    tsteps = {t['name']: t for t in top['treeSteps']}
    # this class's own version of a passive, where it has one
    over = {x['id']: x for x in top.get('classNodes') or []}
    name_of = lambda i: over[i]['n'] if i in over else NODE[i]['n']
    paths = []
    for i, s in enumerate(steps_c):
        st = {'n': i + 1, 'id': s.get('id') or slug(s['name']), 'kind': s['kind'], 'name': s['name'],
              'card': s.get('card', s['name'] if s['kind'] in ('support', 'passive', 'partner') else None),
              'type': s.get('type'), 'status': s.get('status', 'paper'), 'optional': bool(s.get('optional')), 'treeStep': None}
        if st['card']:
            words_wanted.add(st['card'])
        if s['kind'] == 'passive' and s['name'] in tsteps:
            st['treeStep'] = len(paths)
            paths.append({'n': i + 1, 'name': s['name'], 'path': tsteps[s['name']]['path']})
        out_steps.append(st)
        for k in ('why', 'catch', 'note', 'costs'):
            words_wanted.update(marks(s.get(k)))
    for f in c.get('facts', []):
        words_wanted.update(marks(f[1]))
    far = far_off(c, sums['levels']['65']['rows'][-1]) if c['kind'] == 'skill' else None
    for f in c.get('fixes', []):
        words_wanted.update(marks(f['fix']))

    for lv in levels:
        L = sums['levels'][str(lv)]
        rows = L['rows']
        armour = armour_ratio(rows)
        jl = job['levels'][str(lv)]
        ctx_rows = rows
        ex_before = sum((orb_cost(x['orb']) if x.get('orb') else x.get('ex', 0)) for x in steps_c if not x.get('optional'))
        pd = PRICES['made'][:10].split('-')
        MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
        base_ctx = {'rows': rows, 'level': lv, 'gem': rows[0].get('gemLevel'), 'mana': n(rows[-1]['pool']), 'life': n(rows[-1]['life']),
                    'points': rows[-1]['points'], 'exBefore': ex_before, 'priceDate': f"{int(pd[2])} {MONTHS[int(pd[1]) - 1]} {pd[0]}",
                    'steps': len(rows), 'class': c['class']}
        if c.get('alt'):
            # a second run of the same steps (Comet fed a Fire Infusion): {alt.r1} is its damage after step 1, {alt.x1} how many times the plain figure
            arows = J('data', 'sums', c['alt'] + '.json')['levels'][str(lv)]['rows']
            assert len(arows) == len(rows), (c['slug'], 'alt rows')
            for k, (ar, pr) in enumerate(zip(arows, rows), 1):
                base_ctx[f'alt.r{k}'] = nd(ar['dps'])
                x = ar['dps'] / pr['dps']
                base_ctx[f'alt.x{k}'] = f'{x:.1f}'.rstrip('0').rstrip('.') if abs(x - round(x)) < 0.03 else f'{x:.2f}'
        ex_total, prev_sum, out_rows, prev_pts = 0, None, [], 0
        for i, (s, r) in enumerate(zip(steps_c, rows)):
            ctx = {**base_ctx, 'i': i}
            sm = make_sum(r, prev_sum, c['name'], c['weaponWord'], c.get('use', 'attack'), step_names,
                          (c['otherLabel'], c['otherDetail'], c.get('otherTimes', 1.25)) if c.get('otherFrom') and i + 1 >= c['otherFrom'] else None, armour)
            orb = s.get('orb')
            ex_step = orb_cost(orb) if orb else s.get('ex', 0)
            ex_total += ex_step
            pts = r['points'] - prev_pts
            prev_pts = r['points']
            adds = fill(s.get('adds'), ctx)
            prev_dps = rows[i - 1]['dps'] if i else 0
            if adds is None and i and prev_dps > 0 and dv(r['dps']) != dv(prev_dps):
                adds = f"+{round((dv(r['dps']) / dv(prev_dps) - 1) * 100)}%"
            costs = fill(s.get('costs'), ctx)
            short = s.get('short')
            if orb:
                name = ORB[orb].replace("'", '’')
                price = f'about {ex_step} Exalted' if ex_step else 'which costs next to nothing'
                costs = costs or (f"The {SOCKET[orb]} socket needs a {name}, {price}." if ex_step else f"The {SOCKET[orb]} socket needs a {name}, {price}.")
                short = short or (f"{SOCKET[orb].capitalize()} socket" + (f", about {ex_step} Exalted" if ex_step else ''))
            elif s['kind'] == 'support' and not costs:
                costs = f"One of {c['name']}’s first two sockets."
            way = None
            why, catch = s.get('why'), s.get('catch')
            if s['kind'] == 'passive':
                ts = tsteps.get(s['name'])
                if ts:
                    names = [name_of(x) for x in ts['path'] if name_of(x) != s['name']]
                    seen_n = []
                    for nm in names:
                        hit = next((q for q in seen_n if q[0] == nm), None)
                        if hit:
                            hit[1] += 1
                        else:
                            seen_n.append([nm, 1])
                    way = [{'name': a, 'count': b, 'notable': a in NOTABLE or any(o['n'] == a and NODE[o['id']]['t'] in ('Notable', 'Keystone') for o in over.values())} for a, b in seen_n]
                if why is None and sm and prev_sum:
                    why, auto_catch = auto_passive(s['name'], sm, prev_sum, c.get('use', 'attack'))
                    catch = catch if catch is not None else auto_catch
            if s['kind'] == 'passive':
                costs = costs or f"{pts} passive points" + (" from where a " + c['class'] + " starts." if not any(x['kind'] == 'passive' for x in steps_c[:i]) else " more.")
                short = short or f"{pts} points"
            row = {'dps': dv(r['dps']), 'adds': adds, 'bare': i == 0 and s['kind'] in ('partner',),
                   'time': round(r.get('useTime') or r['time'], 2), 'cost': round(r['cost']), 'lasts': round(r['lasts']) if 0 <= r['lasts'] < 3600 else -1,
                   'points': r['points'], 'ex': ex_total, 'costs': costs, 'short': fill(short, ctx),
                   'why': fill(why, ctx), 'catch': fill(catch, ctx), 'note': fill(s.get('note'), ctx), 'onTheWay': way,
                   'get': s.get('get') or ({'support': f"You make a support gem from an Uncut Support Gem, and socket it into {c['name']}.", 'passive': 'You’ll find it on the passive tree.'}.get(s['kind'])),
                   'life': round(r['life']), 'res': round(r['res']['Fire']), 'hitChance': round(r['hitChance']),
                   'sum': sm}
            if r.get('army'):
                a = r['army']
                row['army'] = {'n': a['n'], 'each': dv(a['each']), 'cost': round(a['cost']), 'spirit': round(a['spirit'])}
            if s['kind'] == 'item':
                q = jl['also'][s['item']]
                row['item'] = {'word': s['word'], 'lines': [l for l in jl['items'][s['item']].split('\n')[4:] if l.strip()],
                               'trade': {'label': f"Find {s['wordPlain']} like this on the trade site", 'query': weapon_query(q, lv)}}
            if sm:
                assert abs(sm['check'] - r['dps']) <= max(1.0, r['dps'] * 0.01), (c['slug'], lv, i, sm['check'], r['dps'])
                if abs(sm['keyed'] - sm['result']) > sm['result'] * 0.01:
                    MISSES.append((c['slug'], lv, i + 1, sm['keyed'], sm['result']))
                prev_sum = sm
            out_rows.append(row)
        ctx = {**base_ctx, 'i': len(rows) - 1}
        weapon = None
        if jl.get('search'):
            item = (jl.get('items') or {}).get('Weapon 1') or (jl.get('items') or {}).get('Weapon 2', '')  # or the shield, for a skill that hits with it
            lines = [l for l in item.split('\n')[4:] if l.strip()]
            weapon = {'lines': lines, 'base': jl.get('base'),
                      'trade': {'label': f"Find a {c['weaponWord']} like this on the trade site", 'query': weapon_query(jl['search'], lv)}}
        gear_trade = {g['slot']: {'label': f"Search {g['linkWord']} on the trade site", 'query': life_query(g['life'], lv)} for g in c.get('gear', []) if g.get('life')}
        if lv == WEAR['level'] and c['slug'] in WEAR['skills']:
            for g in c.get('gear', []):
                s = (WEAR['skills'][c['slug']].get('ring1' if g['slot'] == 'ring2' else g['slot']) or {}).get('search')
                if g.get('life') and s and s[1]:
                    gear_trade[g['slot']]['query'] = best_query(g['life'], lv, s)
        for row in out_rows:
            if row.get('item') and row['item']['word'] in ITEM_SLOT:
                gear_trade[ITEM_SLOT[row['item']['word']]] = row['item']['trade']
        by_level[str(lv)] = {'gemLevel': rows[0].get('gemLevel'), 'gemLevelEnd': rows[-1].get('gemLevel'), 'weapon': weapon, 'rows': out_rows,
                             'alive': alive(L, rows[-1], c['class']), 'gearTrade': gear_trade,
                             'facts': [['Worked out for', f"a level {lv} {c['class']}. The passives are counted from where a {c['class']} starts."]]
                             + [[f[0], fill(f[1], {**ctx, 'i': len(rows) - 1})] for f in c.get('facts', [])]
                             + [x for x in [attributes_fact(L['asks'])] if x]
                             + [['For scale', f"a plain level {lv} monster has {n(MONSTER['life'][str(lv)])} Life in Path of Building’s table, before anything is added for its kind"]],
                             'fixes': [{'symptom': f['symptom'], 'fix': fill(f['fix'], ctx)} for f in c.get('fixes', [])],
                             'sure': [fill(p, ctx) for p in c.get('sure', [])],
                             'mana': round(rows[-1]['pool']), 'life': round(rows[-1]['life']),
                             'totals': {'points': rows[-1]['points'], 'ex': ex_total, 'dps': dv(rows[-1]['dps']),
                                        'exBeforeOptional': sum((orb_cost(x['orb']) if x.get('orb') else x.get('ex', 0)) for x in steps_c if not x.get('optional')),
                                        'dpsBeforeOptional': dv(next((r2['dps'] for x, r2 in reversed(list(zip(steps_c, rows))) if not x.get('optional')), rows[-1]['dps']))},
                             'assumes': f"level {lv}, a boss with 50% Resistances" + (', none to Chaos' if c['type'] == 'chaos' else '')}

    sockets = []
    for s in c.get('sockets', []):
        sup = s['supports']
        if sup == 'steps':
            sup, k = [], 0
            for st in out_steps:
                if st['kind'] == 'support':
                    k += 1
                    sup.append({'name': st['name'], 'note': f"step {st['n']}" + ({3: ', third socket', 4: ', fourth socket', 5: ', fifth socket'}.get(k, ''))})
        for x in sup:
            words_wanted.add(x['name'])
        if not s.get('plain'):
            words_wanted.add(s['skill'])
        sockets.append({'skill': s['skill'], 'type': s.get('type'), 'supports': sup, 'note': s.get('note')})
    gear = []
    for g in c.get('gear', []):
        wstep = next((k + 1 for k, st in enumerate(c['steps']) if st.get('kind') == 'weapon'), None)
        sub = g.get('sub')
        if sub and '{wstep}' in sub:
            sub = sub.replace('{wstep}', str(wstep)) if wstep else None
        o = {'slot': g['slot'], 'label': g['label'], 'text': g.get('text') or g.get('card'), 'sub': sub, 'gain': g.get('gain'), 'card': g.get('card'), 'trade': None, 'byLevel': None}
        if g.get('gainJob'):
            jr = J('data', 'sums', g['gainJob'] + '.json')['levels'][str(levels[-1])]['rows']
            o['gain'] = f"+{round((dv(jr[-1]['dps']) / dv(jr[-2]['dps']) - 1) * 100)}%"
        if g.get('card'):
            words_wanted.add(g['card'])
        if g.get('unique'):
            o['trade'] = {'label': 'Find it on the trade site', 'query': unique_query(*g['unique'])}
        if g.get('trade') == 'weapon':
            o['byLevel'] = 'weapon'
        if g.get('life'):
            o['byLevel'] = 'gearTrade'
        gear.append(o)
    for p in c.get('plays', {}).get('steps', []):
        if p.get('card'):
            words_wanted.add(p['card'])
    words = {}
    for w in sorted(words_wanted):
        cd = card(w)
        if w in tsteps and tsteps[w].get('lines'):
            # the lines this class really gets, straight from the calculator's tree
            cd = {'name': w, 'kind': 'Notable passive', 'sub': None, 'lines': whole(tsteps[w]['lines'])}
        if cd:
            words[w] = cd
        else:
            print('  no wording found for', w)
    uniques = {L: tried_on_page(c, words, sums['levels'][L]['rows'][-1]['dps'], L, sums['levels'][L]['asks']) for L in TRIED_AT if int(L) in levels}
    helps = helps_of(c, rows[-1]['dps'])
    for x in helps:
        words[x['name']] = card(x['name'])
    tree, full = tree_part(paths, top['startNode'], c['class'], over), full_part(c, words, top['startNode'], over)
    if tree:
        del tree['ids']
    return {'slug': c['slug'], 'kind': 'skill', 'name': c['name'], 'class': c['class'],
            'mark': {'shape': 'gem', 'type': c['type']}, 'lead': c['lead'], 'use': c.get('use', 'attack'),
            'given': c.get('given'), **({'ready': True} if c.get('ready') else {}), 'listNote': c.get('listNote'), 'upFor': rows[-1].get('upFor'), 'overTime': bool(rows[-1].get('dot')), 'army': bool(rows[-1].get('army')), 'burst': round(rows[-1]['strikes']) if rows[-1].get('strikes') else None,
            'status': {'label': 'paper', 'workedOn': c.get('workedOn', WORKED_ON), 'gameVersion': GAME, 'review': c.get('review', 'light'), 'note': c.get('statusNote'),
                       'except': [{'n': x['n'], 'label': x['status']} for x in out_steps if x['status'] != 'paper']},
            'levels': levels, 'weaponWord': c['weaponWord'], 'steps': out_steps, 'byLevel': by_level,
            'sockets': sockets, 'gear': gear, 'gearNote': c.get('gearNote'), 'uniques': uniques, 'helps': {'level': 65, 'rows': [x for x in helps]}, 'plays': c.get('plays'), 'tabs': tabs_of(c['name']),
            'tree': tree, 'full': full, 'words': words, 'league': LEAGUE,
            'prices': {'source': PRICES['source'], 'date': PRICES['made'][:10], 'league': PRICES['league']},
            'counts': c.get('counts'),
            'pob': sums.get('pob')}


ITEM_SLOT = {'body armour': 'body'}


def make_item(c):
    """An item page. Sums come from a job that puts the item on top of a worked skill's steps: the last two rows are without and with it."""
    words_wanted = {c['name']} | set(c.get('words', []))
    texts = [c.get('lead'), (c.get('verdict') or {}).get('text')] + [f[1] for f in c.get('facts', [])] + [l.get('means') for l in c.get('lines', [])]
    texts += [u.get('text') for u in c.get('with', []) + c.get('waste', [])] + list(c.get('build', []))
    for t in texts:
        words_wanted.update(marks(t))
    x = piece(c['name'], ('unique',))
    jobs = {}

    def job_rows(job):
        if job not in jobs:
            L = J('data', 'sums', job + '.json')['levels']
            jobs[job] = L[sorted(L, key=int)[-1]]['rows']
        return jobs[job]

    def fill_item(text, job):
        if not text or not job:
            return text
        rows = job_rows(job)
        a, b = rows[-2], rows[-1]
        inc = lambda r: max(r['types'], key=lambda t: t['avg'])['inc'] if r['types'] else 1
        gain = round((dv(b['dps']) / dv(a['dps']) - 1) * 100) if a['dps'] else 0
        vals = {'before': nd(a['dps']), 'after': nd(b['dps']), 'gain': f'+{gain}%', 'time.before': secs(a['time']), 'time.after': secs(b['time']),
                'inc.before': f"{inc(a):.2f}", 'inc.after': f"{inc(b):.2f}"}
        return re.sub(r'\{([a-z.]+)\}', lambda m: vals.get(m.group(1), m.group(0)), text)
    main_job = next((u.get('job') for u in c.get('with', []) if u.get('job')), None)
    sums = []
    for t in c.get('tapes', []):
        rows = job_rows(t['job'])
        armour = armour_ratio(rows)
        before = make_sum(rows[-2], None, t['skill'], t['weaponWord'], t['use'], [], armour=armour)
        after = make_sum(rows[-1], before, t['skill'], t['weaponWord'], t['use'], [], armour=armour)
        assert abs(after['check'] - rows[-1]['dps']) <= max(1.0, rows[-1]['dps'] * 0.01), (c['slug'], after['check'], rows[-1]['dps'])
        sums.append({'label': t['label'], 'status': t.get('status', 'paper'), 'result': after['result'], 'before': before['result'],
                     'adds': f"+{round((dv(rows[-1]['dps']) / dv(rows[-2]['dps']) - 1) * 100)}%", 'links': after['links'], 'oneLine': after['oneLine']})
    worked = {f[:-5] for f in os.listdir(os.path.join(ROOT, 'content')) if f.endswith('.json')}

    def use(u):
        o = {'name': u['name'], 'slug': u.get('slug'), 'worked': bool(u.get('slug') and u['slug'] in worked), 'text': fill_item(u.get('text'), u.get('job') or main_job), 'gain': None, 'card': u['name'] if card(u['name']) else None}
        if u.get('job'):
            r = job_rows(u['job'])
            o['gain'] = f"+{round((dv(r[-1]['dps']) / dv(r[-2]['dps']) - 1) * 100)}%"
        if o['card']:
            words_wanted.add(u['name'])
        t = piece(u['name'], ('skill',))
        o['type'] = next((e for e in ELEMENT if e in (t or {}).get('tags', [])), None)
        return o
    out_with = [use(u) for u in c.get('with', [])]
    out_waste = [use(u) for u in c.get('waste', [])]
    words = {w: card(w) for w in sorted(words_wanted) if card(w)}
    verdict = c.get('verdict')
    if verdict:
        verdict = {'keep': verdict['keep'], 'text': fill_item(verdict['text'], main_job)}
    return {'slug': c['slug'], 'kind': 'item', 'name': c['name'], 'base': x.get('base'), 'slot': x.get('slot'),
            'req': f"Requires Level {x['level']}" if x.get('level') else None,
            'mark': {'shape': 'item'}, 'lead': c['lead'],
            'status': {'label': c.get('status', 'theory'), 'workedOn': WORKED_ON, 'gameVersion': GAME, 'review': c.get('review'), 'note': c.get('statusNote'), 'except': []},
            'facts': [[f[0], fill_item(f[1], main_job)] for f in c.get('facts', [])],
            'card': c['name'], 'lines': c.get('lines', []), 'verdict': verdict,
            'paras': c.get('paras', []), 'sums': sums,
            'with': out_with, 'withNote': c.get('withNote'), 'waste': out_waste, 'build': [fill_item(t, main_job) for t in c.get('build', [])],
            'trade': {'label': 'See what it sells for on the trade site', 'query': unique_query(c['name'], x.get('base'))},
            'sure': c.get('sure', []), 'words': words, 'league': LEAGUE, 'pob': J('data', 'sums', main_job + '.json').get('pob') if main_job else None}


def kit_into(b, y, facts):
    """The build's kit (content/builds/kits/<build>.json) onto its page: the one list of what is held, worn and socketed, which the sums wear too.
    site/checks/kit.js holds it to the game's rules (the site's tests run it on every build); facts is what tools/kit-facts.js says of it."""
    k = J('content', 'builds', 'kits', b['slug'] + '.json')
    assert not facts['diff'], ('the page and the sums wear different things: run tools/sums/dress.py and run-build-trees.sh', b['slug'], facts['diff'][:4])
    for x in ('weapon', 'sets'):
        assert not b.get(x), ('the weapon line is written from the kit', b['slug'])
    for x in ('gems', 'items', 'level', 'wornBy', 'swaps'):
        assert x not in y, ('this comes from the kit now', b['slug'], x)
    main, unique = facts['main'], lambda n: n and piece(n, ('unique',))
    held = [n for q in k['sets'] for h in [q] + q.get('alt', []) for n in (h['main'], h.get('off')) if unique(n)]
    y['main'], y['gems'], y['level'] = main, k['gems'].get(main, []), k['level']
    y['items'] = list(dict.fromkeys(held + [w['item'] for w in k.get('wear', [])]))
    if k.get('others'):
        y['wornBy'] = [[o['who'], [w['item'] for w in o['wear']]] for o in k['others']] + ([['You wear', y['items']]] if y['items'] else [])
    pressed = [set(y['loop'].get(l, [])) for l in ('pack', 'boss')]
    # a swap: one fight asks for skills of both weapon sets
    y['swaps'] = 1 if len(k['sets']) > 1 and any(all(p & set(q.get('skills', [])) for q in k['sets']) for p in pressed) else 0
    b['slots'] = {n: unique(n)['slot'] for n in y['items'] + [o['item'] for o in k.get('optional', [])] + [w['item'] for o in k.get('others', []) for w in o['wear']]}
    b['kit'] = {x: k[x] for x in ('sets', 'wear', 'optional', 'others', 'arrive', 'later', 'spiritFrom', 'counts') if k.get(x)}
    b['kit']['same'] = facts['same']
    b['kit']['beside'] = {n: l for n, l in k['gems'].items() if n != main and l}  # the supports of what isn't the main skill
    if len(k['sets']) > 1:  # the weapon set the main skill is not used from
        at = next((i for i, q in enumerate(k['sets']) if main in q.get('skills', [])), 0)
        u = next((n for n in (k['sets'][1 - at].get('off'), k['sets'][1 - at]['main']) if unique(n)), None)
        b['kit']['other'] = {'n': 1 - at, **({'trade': {'label': 'Find it on the trade site', 'query': unique_query(u, unique(u)['base'])}} if u else {})}
    # where a figure comes from: this build's own sums, its skill's page, or nowhere yet. One answer for the whole page
    b['figures'] = facts['from']


def add_urls(o):
    """Every trade search gets its finished address here, so the site never builds one. Packed as the trade site reads it:
    the search as JSON, gzipped, then base64 with - and _ (the form the concept drawing used, which the owner pressed and saw work)."""
    import gzip, base64, urllib.parse
    if isinstance(o, dict):
        if 'query' in o and 'label' in o:
            raw = json.dumps(o['query'], separators=(',', ':'), ensure_ascii=False).encode('utf-8')
            packed = base64.b64encode(gzip.compress(raw, mtime=0)).decode().replace('+', '-').replace('/', '_')
            o['url'] = f"https://www.pathofexile.com/trade2/search/poe2/{urllib.parse.quote(LEAGUE)}/{packed}"
            del o['query']
        for v in o.values():
            add_urls(v)
    elif isinstance(o, list):
        for v in o:
            add_urls(v)


def make_names(worked):
    names, words, seen = [], {}, set()
    KIND = {'skill': 'Skill', 'unique': 'Unique item', 'support': 'Support gem', 'passive_keystone': 'Keystone'}
    dup = {}
    for x in PIECES:
        if x['kind'] == 'unique':
            dup[x['name']] = dup.get(x['name'], 0) + 1
    for x in PIECES:
        if x['kind'] not in KIND:
            continue
        if x['kind'] == 'skill' and not (x.get('tier') or 0) >= 1:
            continue    # granted by an item or an ascendancy: not a gem a player picks
        if x['kind'] == 'support' and (x['id'] in LEGACY or x['name'] in GONE):
            assert x['id'] in LEGACY or x.get('tier') == 0, ('said to be gone, and Path of Building has it dropping', x['name'])
            continue
        if x['kind'] == 'support' and any('DNT' in l for l in x['lines']):
            continue    # the game's own mark for text that is not in use (Mana Burst, 1.0.1)
        sl = slug(x['name'])
        if x['kind'] == 'unique' and dup[x['name']] > 1:
            sl = slug(x['name'] + ' ' + (x.get('base') or ''))    # three Grand Spectrums: one name, three bases
        if sl in seen:
            sl = sl + '-' + x['kind']
        if sl in seen:
            continue
        seen.add(sl)
        tags = [t for t in x.get('tags', [])]
        typ = next((e for e in ELEMENT if e in tags), None)
        if x['kind'] == 'unique':
            sub = x.get('base')
        else:
            sub = ', '.join(tag_name(t) for t in tags if t not in ('grants_active_skill', 'strength', 'dexterity', 'intelligence', 'support'))
        entry = {'name': x['name'], 'kind': KIND[x['kind']], 'slug': sl, 'worked': sl in worked, 'type': typ, 'sub': sub or None}
        if x['kind'] == 'unique':
            entry['slot'] = x.get('slot')
        if x.get('see'):
            entry['see'] = x['see']    # a page of ours that is about this gem (Bind Spectre: which monster to bind)
        if sl in worked:
            pg = J('data', 'pages', sl + '.json')
            entry['status'] = pg['status']['label']
            entry['lead'] = pg.get('lead')
            entry['class'] = pg.get('class')
            entry['type'] = (pg.get('mark') or {}).get('type') or typ
        names.append(entry)
        cd = card_of(x)
        if cd:
            words[sl] = cd
    # the Spectres guides name (content/spectres-named.json): found by name, and each leads to its row on the Spectres page
    for m in J('data', 'setups.json')['spectres']['named']['list']:
        sl = 'spectre-' + m['slug']
        assert sl not in seen, sl
        seen.add(sl)
        names.append({'name': m['name'], 'kind': 'Spectre', 'slug': sl, 'worked': False, 'type': None, 'sub': f"{m['spirit']} Spirit", 'to': 'spectres.html#sp-' + m['slug']})
    # where a worked page uses a name: as a step, or in what you wear
    used = {}
    for sl in sorted(worked):
        pg = J('data', 'pages', sl + '.json')
        if pg.get('kind') != 'skill':
            continue
        for st in pg['steps']:
            if st.get('card'):
                used.setdefault(st['card'], []).append({'slug': sl, 'name': pg['name'], 'step': st['n'], 'optional': bool(st.get('optional'))})
        for g in pg.get('gear', []):
            if g.get('card'):
                used.setdefault(g['card'], []).append({'slug': sl, 'name': pg['name'], 'step': None, 'gear': g['label']})
    by_name = {e['name']: e for e in names}
    also = []
    for nm in sorted(used, key=str.lower):
        if nm in by_name:
            if not by_name[nm]['worked']:
                by_name[nm]['usedOn'] = used[nm]
            continue
        cd = card(nm)
        sl = slug(nm)
        if not cd or sl in seen or cd.get('kind') not in ('Support gem', 'Notable passive', 'Keystone passive'):
            continue
        seen.add(sl)
        words[sl] = cd
        also.append({'name': nm, 'kind': cd.get('kind'), 'slug': sl, 'usedOn': used[nm]})
    names.sort(key=lambda a: (not a['worked'], a['name'].lower()))
    return names, words, also


ATTRS = (('Str', 'Strength'), ('Dex', 'Dexterity'), ('Int', 'Intelligence'))


def first_level(name):
    """The character level a skill can first be had at: a gem of Tier N is cut from an uncut gem of level N."""
    t = (RULES['gems'].get(name) or {}).get('tier') or 1
    return max(1, RULES['gemLevel'][t - 1])


def attributes(a):
    """What the weapon and gems ask for, what the steps give, and what is left for gear: (needed, had, small passives with a choice, left)."""
    have = {k: a['have'][k] - (5 * a['picks'] if k == 'Str' else 0) for k, _ in ATTRS}  # the calculator took Strength on every choice
    gap = {k: (a['need'].get(k) or 0) - have[k] for k, _ in ATTRS}
    short = {k: v for k, v in gap.items() if v > 0}
    left = dict(short)
    for _ in range(a['picks']):
        k = max(left, key=left.get, default=None)
        if k is None or left[k] <= 0:
            break
        left[k] -= 5
    return [(n, a['need'][k], have[k]) for k, n in ATTRS if k in short], a['picks'], sum(max(0, v) for v in left.values())


def words_and(xs):
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def attributes_fact(a):
    """The line of a page about attributes, or None when the steps already cover them."""
    asks, picks, left = attributes(a)
    if not asks:
        return None
    t = f"{words_and([f'{need} {n}' for n, need, _ in asks])}. Your class and these passives give you {words_and([str(had) for _, _, had in asks])}."
    if picks:
        t += f" On the way {'is 1 small passive that gives' if picks == 1 else f'are {picks} small passives that each give'} 5 of whichever you pick."
        t += f" Pick well and gear has to bring only {left} more." if left else ' Pick well and you need none from gear.'
    else:
        t += f' Gear has to bring {left} more.'
    return ['The weapon and gems ask for', t]


ADDS_LEAST = 3  # percent: under this a passive's share of the damage is not worth a line


def ascendancy_adds(b, sums):
    """What each ascendancy passive of a build adds to its worked skills, in whole percent, less what the passives on the way add."""
    worked = [(x['name'], re.sub(r'[^a-z0-9]+', '-', x['name'].lower().replace("'", ''))) for x in b['parts']]
    # only on skills whose own page counts them as this build plays them: the same class, the same weapon
    worked = [(n, k) for n, k in worked if n in b['kit']['same'] or n == b['play']['main'] and b['figures'] == 'page']
    shown = {x['name']: x for x in b['nodes']}
    for name, k in worked:
        d = sums.get(k)
        if (not d or d['ascendancy'] != b['asc']) and name != b['play']['main']:
            continue  # a second skill of this build, whose sums are for another build's ascendancy
        assert d and d['ascendancy'] == b['asc'], ('put it in ascendancies.json and run run-ascendancy.sh', b['slug'], k)
        last = J('data', 'sums', k + '.json')['levels']['65']['rows'][-1]['dps']
        assert abs(d['plain'] - last) <= last * 0.01, ('run run-ascendancy.sh again', k)
        for r in d['rows']:
            g = round((r['dps'] / r['way'] - 1) * 100)
            if g < ADDS_LEAST:
                continue
            if r['name'] not in shown:
                continue  # a passive this build leaves: 8 points don't reach every one that would add
            x = shown[r['name']]
            x.setdefault('adds', []).append([name, g])
            if r.get('with'):
                x['say'] = r['with']['say']


def why_rests(b):
    """What a build page says of why the build works stands on lines of the game's own text. A line the game no longer prints stops the run."""
    for name, line in (b.pop('why', None) or {}).get('rests', []):
        said = [' '.join(re.sub(r'\[gem level \d+\] ', '', l) for l in p['lines']) for p in BY.get(name, [])]
        said += [' '.join(TERMS.get(name, []))]
        said += [l for t in (b['words'].get(name) or {}).get('tabs') or [] for l in t[1]]
        assert any(line in re.sub(r'\s+', ' ', t) for t in said), ('the game does not say this', b['slug'], name, line)


def make_builds():
    """data/builds.json: the builds people play, as content/builds/builds.json lists them, with the game's own words for each part."""
    d = J('content', 'builds', 'builds.json')
    play = J('content', 'builds', 'play.json')['builds']
    assert sorted(play) == sorted(b['slug'] for b in d['builds']), 'content/builds/play.json and builds.json name different builds'
    facts = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools', 'kit-facts.js')], capture_output=True, text=True, check=True).stdout)
    tried_sum = {q['id']: q for q in (J('data', 'sums', 'ascendancy', f) for f in sorted(os.listdir(os.path.join(ROOT, 'data', 'sums', 'ascendancy'))))}
    noted = J('content', 'ratings.json')['builds']
    for b in d['builds']:
        w = {}
        held = {n for q in J('content', 'builds', 'kits', b['slug'] + '.json')['sets'] for n in (q['main'], q.get('off'))}
        for x in b['parts'] + b['uniques']:
            p = piece(x['name'], ('skill', 'unique'))
            assert p, ('no such skill or item', b['slug'], x['name'])
            w[x['name']] = card_of(p)
        for x in b['parts']:
            p = piece(x['name'], ('skill',))
            if p.get('tier') != 0:
                continue
            # tier 0: no gem of it drops. A passive of this ascendancy or an item gives it.
            src = [q for q in PIECES if q['kind'] in ('ascendancy', 'unique') and q.get('ascendancy') in (None, b['asc']) and any(l.startswith('Grants Skill') and l.endswith(x['name']) for l in q['lines'])]
            if not src and any((q.get('grants') or '').endswith(x['name']) for q in RULES['bases'].values() if q['t'] in held):
                continue  # every weapon of the kind held gives it
            assert len(src) == 1, ('not a gem, and no one source of it found', b['slug'], x['name'], [q['name'] for q in src])
            q = src[0]
            x['from'] = {'name': q['name'], 'item': q['kind'] == 'unique'}
            w[q['name']] = card_of(q) if q['kind'] == 'unique' else {'name': q['name'], 'kind': 'Ascendancy passive', 'sub': b['asc'], 'lines': whole(q['lines'])}
        for x in b['nodes']:
            p = next((q for q in BY.get(x['name'], []) if q['kind'] == 'ascendancy' and q['ascendancy'] == b['asc']), None)
            assert p, ('not a passive of this ascendancy', b['slug'], x['name'])
            w[x['name']] = {'name': x['name'], 'kind': 'Ascendancy passive', 'sub': b['asc'], 'lines': whole(p['lines'])}
        # how it plays: every skill in the loop, every support gem and item must be in the game
        y = b['play'] = play[b['slug']]
        y.pop('check')
        kit_into(b, y, facts[b['slug']])
        for n in y['loop'].get('on', []) + y['loop']['pack'] + y['loop']['boss'] + y.get('gives', []):
            p = piece(n, ('skill',)) or piece(n, ('ascendancy',))
            assert p, ('in the loop and not in the game', b['slug'], n)
            w.setdefault(n, card_of(p) if p['kind'] == 'skill' else {'name': n, 'kind': 'Ascendancy passive', 'sub': b['asc'], 'lines': whole(p['lines'])})
        for n, kind in [(n, 'support') for n in dict.fromkeys(y['gems'] + [g for l in b['kit']['beside'].values() for g in l])] + [(n, 'unique') for n in y['items']]:
            p = piece(n, (kind,))
            assert p, ('no such ' + kind, b['slug'], n)
            w[n] = card_of(p) if kind == 'unique' else dict(card_of(p), sub=None)
            assert w[n]['lines'], ('no wording for', n)
        for n in y.get('keystones', []):
            w[n] = {'name': n, 'kind': 'Keystone passive', 'sub': None, 'lines': piece(n, ('passive_keystone',))['lines']}
        for n in {n for n in b['slots']} - set(w):
            w[n] = card_of(piece(n, ('unique',)))
        b['words'] = w
        why_rests(b)
        ascendancy_adds(b, tried_sum)
        # the same passives together, on the skill's full tree
        # is there any figure of ours behind it: its own sums, a skill page that counts it as it is played here, or the squire's and the Demon Magus's own
        assert 'sums' not in b, ('whether a build is worked out follows from its kit and its sums', b['slug'])
        b['sums'] = bool(b['slug'] in STARTS or b['figures'] or b['kit']['same'] or isinstance(noted.get(b['slug']), dict) and noted[b['slug']].get('setup'))
        if isinstance(noted.get(b['slug']), dict) and noted[b['slug']].get('no'):
            b['mind'] = noted[b['slug']]['no']  # what the figure leaves out or takes for granted: said beside it
        b['onTree'] = []
        mine = lambda n: n == b['play']['main'] and b['figures'] or (n in b['kit']['same'] and 'page')  # whose sums a skill's figures come from in this build
        for y in b['parts']:
            k = re.sub(r'[^a-z0-9]+', '-', y['name'].lower().replace("'", ''))
            at = (('builds', 'treeasc', b['slug'] + '.json'), ('builds', 'tree', b['slug'] + '.json')) if mine(y['name']) == 'own' else (('treeasc', k + '.json'), ('tree', k + '.json'))
            if not b['nodes'] or not mine(y['name']) or not os.path.exists(os.path.join(ROOT, 'data', 'sums', *at[0])):
                continue
            q, full = J('data', 'sums', *at[0]), J('data', 'sums', *at[1])['plans'][0]['figures']['d']
            if q['ascendancy'] != b['asc'] or q['after']['d'] == q['before']['d'] and not (mine(y['name']) == 'page' and y['name'] == b['play']['main']):
                continue  # another build's ascendancy, or passives of a side skill whose worth isn't damage the calculator counts
            if mine(y['name']) == 'page' and y['name'] != b['play']['main'] and sorted(q['names'] + list(q['over'])) != sorted(x['name'] for x in b['nodes']):
                continue  # a second skill whose page counted the ascendancy passives of the build that leads with it, not this build's
            # WIW_FIRST=1: the first of two passes after a build's passives change (run-treeasc.sh reads the builds this writes)
            assert os.environ.get('WIW_FIRST') or abs(q['before']['d'] - full) < 1e-6 * full and sorted(q['names'] + list(q['over'])) == sorted(x['name'] for x in b['nodes']), ('run run-treeasc.sh again', b['slug'], k)
            assert sorted(q['over']) == sorted(b['kit'].get('later', [])), ('the kit and the sums leave different passives for later', b['slug'], q['over'])
            b['onTree'].append({'name': y['name'], 'slug': k, 'ids': q['ids'], 'd': full, 'with': q['after']['d'], 'points': q['points'], 'over': list(q['over']), 'choice': q.get('choice'), 'uncounted': q.get('uncounted'), **({'own': True} if mine(y['name']) == 'own' else {}), **({'hit': [q['before']['hit'], q['after']['hit']]} if q['after']['d'] == q['before']['d'] else {})})
        # a part that makes the build's worked skills stronger says by how much
        for y in b['parts']:
            k = re.sub(r'[^a-z0-9]+', '-', y['name'].lower().replace("'", ''))
            if not os.path.exists(os.path.join(ROOT, 'content', k + '.json')):
                continue
            if mine(y['name']) != 'page':
                continue  # counted with another weapon, or as another class
            for h in helps_of(J('content', k + '.json'), J('data', 'sums', k + '.json')['levels']['65']['rows'][-1]['dps']):
                for x in b['parts']:
                    if x['name'] == h['name']:
                        x.setdefault('adds', []).append([y['name'], h['gain']])
        # a part, a passive or a second weapon that was tried after the finished steps (tools/sums/extras.json)
        ex = {}
        for y in b['parts']:
            k = re.sub(r'[^a-z0-9]+', '-', y['name'].lower().replace("'", ''))
            f = os.path.join(ROOT, 'data', 'sums', 'extras', k + '.json')
            if not os.path.exists(f):
                continue
            q = J('data', 'sums', 'extras', k + '.json')
            last = J('data', 'sums', k + '.json')['levels']['65']['rows'][-1]['dps']
            assert abs(q['plain'] - last) <= last * 0.01, ('run run-extras.sh again', k)
            for r in q['rows']:
                g = round((r['dps'] / r['way'] - 1) * 100)
                ex[f"{r['id']}.{k}"] = dict(r, gain=g)
                for x in b['parts'] + b['nodes'] if mine(y['name']) == 'page' else []:
                    if x['name'] == r['name']:
                        x.setdefault('adds', []).append([y['name'], g])
        if b.get('second'):
            need, picks, left = attributes(ex['second-sword.eviscerate']['asks'])
            told = {'asks': words_and([f'{q} {n}' for n, q, _ in need]), 'left': str(left)}
            for t in b['second']['lines']:
                for nm in re.findall(r'\{w:([^|}]+)', t):
                    k = next(x for x in J('data', 'tree.json')['nodes'] if x.get('n') == nm and x.get('t') == 'Keystone')
                    b['words'][nm] = {'name': nm, 'kind': 'Keystone passive', 'sub': None, 'lines': k['sd']}
            b['second']['lines'] = [re.sub(r'\{((?!w:)[\w.-]+)\}', lambda m: told.get(m[1]) or f"{ex[m[1].rsplit('.', 1)[0]][m[1].rsplit('.', 1)[1]]:,}", t) for t in b['second']['lines']]
    # sums of its own, where the build wears, holds or sockets other things than its main skill's page, or plays it as another class (tools/sums/dress.py, then run-build-trees.sh)
    GEAR = {'Weapon 1': 'weapon', 'Weapon 2': 'offhand', 'Helmet': 'helmet', 'Body Armour': 'body', 'Gloves': 'gloves', 'Boots': 'boots', 'Belt': 'belt', 'Amulet': 'amulet', 'Ring 1': 'ring1', 'Ring 2': 'ring2'}
    for b in d['builds']:
        if b['figures'] == 'own':
            job, sums = J('tools', 'sums', 'builds', b['slug'] + '.json'), J('data', 'sums', 'builds', b['slug'] + '.json')
            top, w = sums['levels']['65'], {}
            assert [r['name'] for r in top['rows']] == [x['name'] for x in job['steps'] if not (x.get('late') and (x.get('key') or x['slot']) not in job['levels']['65']['items'])], ('run run-build-trees.sh again', b['slug'])
            b['own'] = {'skill': job['skill'], 'full': full_part({'slug': b['slug'], 'name': job['skill'], 'class': b['cls']}, w, top['startNode'], {x['id']: x for x in top.get('classNodes') or []}, ('builds',), 'builds'), 'words': w, 'gearTrade': {}, 'holds': {}}
            for n in b['play']['gems']:
                w[n] = dict(card_of(piece(n, ('support',))), sub=None)
            # a gem that moves none of the damage we count is worth having for something else: the page says which those are
            was = {r['name']: r['dps'] / q['dps'] if q['dps'] else 1 for q, r in zip(top['rows'], top['rows'][1:]) if r['kind'] == 'support'}
            b['own']['still'] = [n for n in b['play']['gems'] if abs(was.get(n, 1) - 1) < 0.002]
            items = job['levels']['65']['items']
            if items.get('Weapon 2') and items['Weapon 2'] == items.get('Weapon 1'):
                b['own']['pair'] = True
            for slot, raw in items.items():
                r = raw.split('\n')
                if r[0] == 'Rarity: UNIQUE':
                    w[r[1]] = card_of(piece(r[1], ('unique',)))
                    b['own']['holds'][GEAR[slot]] = {'name': r[1], 'trade': {'label': 'Find it on the trade site', 'query': unique_query(r[1], r[2])}}
            best = WEAR['builds'][b['slug']]
            for g in J('content', re.sub(r'[^a-z0-9]+', '-', job['skill'].lower().replace("'", '')) + '.json')['gear']:
                s = (best.get('ring1' if g['slot'] == 'ring2' else g['slot']) or {}).get('search')
                if g.get('life') and s and s[1]:
                    b['own']['gearTrade'][g['slot']] = {'label': f"Search {g['linkWord']} on the trade site", 'query': best_query(g['life'], 65, s)}
            add_urls(b['own'])
        add_urls(b['kit'])
    d['jewels'] = {k: card(k) for k in ('From Nothing', 'Controlled Metamorphosis')}
    d['gameVersion'] = GAME
    json.dump(d, open(os.path.join(ROOT, 'data', 'builds.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('builds', len(d['builds']))


TRIED_FILE = 'uniques-tried.json'
STARTS = J('data', 'build-starts.json')  # builds counted on a tree of their own, whose main skill has no page (tools/calc/build-starts.py)
WEAR = J('data', 'wear.json')
RULES = J('data', 'game-rules.json')
NOT_PAGES = (TRIED_FILE, 'helpers.json', 'ratings.json')
TRIED_LEAST = 10  # a gain under a tenth is not shown: other rolls or other gear could turn it round


def tried_gain(r, d):
    """How much an item raises a skill, in whole percent: the smaller of two tries, one with every hit landing."""
    return min(round((r['dps'] / d['plain'] - 1) * 100), round((r['sure'] / d['sure'] - 1) * 100))


TRIED_AT = {'41': 'uniques-41', '52': 'uniques-52', '65': 'uniques'}  # level: folder of data/sums


def tried_sums(level='65'):
    folder = os.path.join(ROOT, 'data', 'sums', TRIED_AT[level])
    return [J('data', 'sums', TRIED_AT[level], f) for f in sorted(os.listdir(folder)) if os.path.exists(os.path.join(ROOT, 'content', f))]   # sums can be ready before their page is


def tried_shown(name, r):
    return r['variants'] < 20


def own_note(c, name):
    """What to mind about an item where the usual note is about something this skill doesn't have (Minions, projectiles)."""
    special = J('content', TRIED_FILE)['mindFor']
    tags = piece(c['name'], ('skill',)).get('tags', [])
    if 'minion' not in tags and name in special['noMinions']:
        return special['noMinions'][name]
    if 'projectile' not in tags and name in special['noProjectiles']:
        return special['noProjectiles'][name]
    return None


GEAR_CAN = 60  # Strength, Dexterity or Intelligence a few pieces can bring: an item asking for more than that past the passives is left out


def tried_asks(name, a):
    """What an item asks for beyond the class and the steps: [[attribute, asked, had]], and how much gear must bring once the passives with a choice are used on it."""
    q = RULES['uniques'].get(name, {}).get('q', [0, 0, 0, 0])
    need = {k: max(a['need'].get(k) or 0, v) for (k, _), v in zip(ATTRS, q[1:])}
    asks, _, left = attributes({**a, 'need': need})
    mine = {n for (_, n), v in zip(ATTRS, q[1:]) if v}
    return [[n, want, had] for n, want, had in asks if n in mine and want in q[1:]], left


def tried_on_page(c, words, start, level, asks):
    """The unique items a skill page lists: the best for each place on the body, five at most, less the ones its gear table has."""
    path = os.path.join(ROOT, 'data', 'sums', TRIED_AT[level], c['slug'] + '.json')
    assert os.path.exists(path), ('run run-uniques.sh', c['slug'], level)
    d, mind = J('data', 'sums', TRIED_AT[level], c['slug'] + '.json'), J('content', TRIED_FILE)['mind']
    assert abs(start - d['plain']) <= start * 0.01, ('run run-uniques.sh again', c['slug'], start, d['plain'])
    have = {g.get('card') for g in c.get('gear', [])}
    place = {'Weapon 1': 'Weapon', 'Weapon 2': 'Second slot', 'Ring 1': 'Ring', 'Body Armour': 'Body armour'}
    taken = {('Ring 1' if g.startswith('ring') else {'gloves': 'Gloves', 'helmet': 'Helmet'}.get(g)) for g in [x.get('slot', '') for x in c.get('gear', []) if x.get('unique')]}
    out, seen = [], set()
    for r in sorted(d['rows'], key=lambda r: (-tried_gain(r, d), r['name'])):
        g = tried_gain(r, d)
        if g < TRIED_LEAST or r['slot'] in seen or r['slot'] in taken or r['name'] in have or not tried_shown(r['name'], r):
            continue
        short, left = tried_asks(r['name'], asks)
        if short and left > GEAR_CAN:
            continue
        assert r['name'] in mind, ('content/' + TRIED_FILE + ' says nothing about', r['name'])
        seen.add(r['slot'])
        cd = card(r['name'])
        assert cd and cd['kind'] == 'Unique item', ('no wording for', r['name'])
        words[r['name']] = cd
        out.append({'name': r['name'], 'slot': 'Quiver' if r['type'] == 'Quiver' else place.get(r['slot'], r['slot']), 'gain': f'+{g}%', 'asks': short, 'left': left if short else 0, 'mind': (c.get('ownMind') or {}).get(r['name'], own_note(c, r['name']) or mind[r['name']]) or None,
                    'lasts': [round(d['lasts']) if 0 < d['lasts'] < 90 else None, round(r['lasts'])] if 0 < r['lasts'] <= 60 and (d['lasts'] < 0 or r['lasts'] < d['lasts'] * 0.7) else None,
                    'trade': {'label': 'Find it on the trade site', 'query': unique_query(r['name'], r['base'])}})
        if len(out) == 5:
            break
    return {'level': int(level), 'rows': out}


HELPS_LEAST = 5  # a second skill worth less than this is not shown


def helps_of(c, start):
    """Which other skills raise a worked skill, best first: [{name, gain, text}]."""
    path = os.path.join(ROOT, 'data', 'sums', 'helpers', c['slug'] + '.json')
    assert os.path.exists(path), ('run run-helpers.sh', c['slug'])
    d, say = J('data', 'sums', 'helpers', c['slug'] + '.json'), {x['name']: x for x in J('content', 'helpers.json')['skills']}
    assert abs(start - d['plain']) <= start * 0.01, ('run run-helpers.sh again', c['slug'], start, d['plain'])
    never = J('data', 'sums', c['slug'] + '.json')['levels']['65']['rows'][0]['hitChance'] >= 100
    out = []
    for r in d['rows']:
        x, g = say[r['name']], round((r['dps'] / d['plain'] - 1) * 100)
        only = x.get('only') or {}
        if (c.get('ownMind') or {}).get(r['name']) is False:  # this skill's player can't use it
            continue
        if g < HELPS_LEAST or ('type' in only and c['type'] not in only['type']) or ('slug' in only and c['slug'] not in only['slug']):
            continue
        text = x['ready'] if c.get('ready') and 'ready' in x else x['never'] if never and 'never' in x else x['text']
        if x.get('cast') and c.get('weaponWord') == 'talisman':   # the game: a skill that can't be used in a Shapeshift form can't be used with a talisman
            text = J('content', 'helpers.json')['talisman'] + ' ' + text
        out.append({'name': r['name'], 'type': x['type'], 'gain': g, 'text': (c.get('ownMind') or {}).get(r['name'], text)})
    return sorted(out, key=lambda x: (-x['gain'], x['name']))


def make_tried(names):
    """data/uniques-tried.json: for every unique item, the worked skills it raises, or why it was not tried."""
    c, sums, tried, skill = J('content', TRIED_FILE), tried_sums(), {}, {}
    lower = {}
    for lv2 in ('41', '52'):
        lower[lv2] = {}
        for d in tried_sums(lv2):
            if first_level(J('content', d['id'] + '.json')['name']) > int(lv2):
                continue
            for r in d['rows']:
                if tried_gain(r, d) >= TRIED_LEAST:
                    lower[lv2].setdefault(r['name'], []).append({'slug': d['id'], 'name': J('content', d['id'] + '.json')['name'], 'gain': tried_gain(r, d)})
    for d in sums:
        skill[d['id']] = J('content', d['id'] + '.json')['name']
        for r in d['rows']:
            t = tried.setdefault(r['name'], {'on': [], 'n': 0, 'unread': r['unread'], 'slot': r['slot'], 'many': r['variants'] >= 20, 'req': r['req']})
            t['n'] += 1
            if tried_gain(r, d) >= TRIED_LEAST:
                t['on'].append({'slug': d['id'], 'name': skill[d['id']], 'gain': tried_gain(r, d)})
    out = {}
    gone = {p['name'] for p in J('concept', 'lists', 'pieces.json') if p.get('source') == 'No longer obtainable'}
    for e in names:
        if e['kind'] != 'Unique item':
            continue
        t, cd = tried.get(e['name']), card(e['name'])
        lv = re.search(r'Level (\d+)', (cd or {}).get('req') or '')
        if t and t['many']:
            out[e['slug']] = {'why': 'many'}
        elif t:
            on = sorted(t['on'], key=lambda x: (-x['gain'], x['name']))
            out[e['slug']] = {'n': t['n'], 'on': on, 'mind': ((c['mind'][e['name']] if on else c['mind'].get(e['name'])) or None), 'unread': t['unread'], 'weapon': t['slot'] == 'Weapon 1'}
            # what it did for the same skills at the two lower levels: how many it raises, and the one it raises most
            low = {}
            for lv2 in ('41', '52'):
                up = lower[lv2].get(e['name'])
                if up:
                    top = max(up, key=lambda x: (x['gain'], x['name']))
                    low[lv2] = {'n': len(up), 'top': top}
                    assert e['name'] in c['mind'], ('content/' + TRIED_FILE + ' says nothing about', e['name'])
            if low:
                out[e['slug']]['low'] = low
                out[e['slug']]['mind'] = c['mind'][e['name']] or None
            # a weapon made for a low level says nothing at level 41 about the level it was made for
            if not on and not low and t['slot'] == 'Weapon 1' and t['req'] <= 30:
                out[e['slug']]['early'] = max(1, t['req'])
        elif lv and int(lv[1]) > 65:
            out[e['slug']] = {'why': 'level', 'level': int(lv[1])}
        elif 'Jewel' in (e.get('slot') or ''):
            out[e['slug']] = {'why': 'jewelsPage' if e['name'] in ('From Nothing', 'Controlled Metamorphosis') else 'jewel'}
        elif 'Flask' in (e.get('slot') or '') or 'Charm' in (e.get('slot') or ''):
            out[e['slug']] = {'why': 'flask'}
        else:
            out[e['slug']] = {'why': 'kind', 'slot': e.get('slot')}
    for e in names:  # the game no longer gives these out: say so wherever the item is named
        if e['name'] in gone and 'on' in out.get(e['slug'], {}):
            out[e['slug']]['mind'] = ('Path of Building lists it as no longer obtainable. ' + (out[e['slug']]['mind'] or '')).strip()
    # a skill the item gives is often the reason to want it, and no figure here covers it. What every shield, sword or spear gives is left out.
    for e in names:
        if e['kind'] == 'Unique item':
            got = [m[1] for m in (re.match(r'Grants Skill:? (?:Level \S+ )?(.+)', l) for l in (card(e['name']) or {}).get('lines', [])) if m]
            got = [g for g in got if g not in ('Raise Shield', 'Parry', 'Spear Throw')]
            if got:
                out[e['slug']]['grants'] = got
    # the second skills tried beside the worked ones answer the same question, so the lookup answers it for them too
    slug_of, helped = {e['name']: e['slug'] for e in names if e['kind'] == 'Skill'}, {}
    for d in sums:
        c2 = J('content', d['id'] + '.json')
        rows = {r['name'] for r in J('data', 'sums', 'helpers', d['id'] + '.json')['rows']}
        shown = {h['name']: h['gain'] for h in helps_of(c2, d['plain'])}
        for x in J('content', 'helpers.json')['skills']:
            only = x.get('only') or {}
            if x['name'] not in rows or c2['type'] not in only.get('type', [c2['type']]) or c2['slug'] not in only.get('slug', [c2['slug']]):
                continue
            t = helped.setdefault(x['name'], {'n': 0, 'on': [], 'mind': x['text'], 'unread': [], 'skill': True})
            t['n'] += 1
            if x['name'] in shown:
                t['on'].append({'slug': c2['slug'], 'name': c2['name'], 'gain': shown[x['name']]})
    for name, t in helped.items():
        t['on'].sort(key=lambda x: (-x['gain'], x['name']))
        out[slug_of[name]] = t
    json.dump({'level': 65, 'least': TRIED_LEAST, 'skills': len(sums), 'items': out}, open(os.path.join(ROOT, 'data', TRIED_FILE), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('unique items tried', sum('on' in v and 'skill' not in v for v in out.values()), 'of', len(out) - len(helped), '|', sum(bool(v.get('on')) and 'skill' not in v for v in out.values()), 'raise a worked skill')
    from collections import Counter
    print('  not tried:', dict(Counter(v['why'] for v in out.values() if 'why' in v)), sorted({v['slot'] or '?' for v in out.values() if v.get('why') == 'kind'}))


def main():
    os.makedirs(os.path.join(ROOT, 'data', 'pages'), exist_ok=True)
    want = sys.argv[1:]
    all_content = sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, 'content')) if f.endswith('.json') and f not in ('terms.json', 'gem-heads.json', 'gems-gone.json', 'gems-added.json', 'spectres-named.json', *NOT_PAGES))
    worked = set()
    for sl in all_content:
        c = J('content', sl + '.json')
        if c.get('hold'):
            continue
        worked.add(c['slug'])
        if want and sl not in want:
            continue
        page = make_skill(c) if c['kind'] == 'skill' else make_item(c)
        add_urls(page)
        json.dump(page, open(os.path.join(ROOT, 'data', 'pages', c['slug'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('wrote data/pages/' + c['slug'] + '.json', os.path.getsize(os.path.join(ROOT, 'data', 'pages', c['slug'] + '.json')))
    make_builds()
    names, words, also = make_names(worked)
    make_tried(names)
    json.dump({'made': WORKED_ON, 'gameVersion': GAME, 'league': LEAGUE, 'names': names, 'also': also, 'words': 'names-words.json'},
              open(os.path.join(ROOT, 'data', 'names.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # the tabs inside the tooltip of every skill that is not worked out. The calculator's own names for hidden parts, and lines it could not write, are not the game's words.
    for x in J('data', 'sums', 'tabs-others.json'):
        sl = next(n['slug'] for n in names if n['name'] == x['name'] and n['kind'] == 'Skill')
        if sl not in worked and ALL_TABS.get(x['name']):
            words[sl]['tabs'] = ALL_TABS[x['name']]
    json.dump(words, open(os.path.join(ROOT, 'data', 'names-words.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # every wording card belongs to the name it is filed under
    for e in names:
        w = words.get(e['slug'])
        assert not w or (w['kind'] == e['kind'] and (e['kind'] != 'Unique item' or w.get('sub') == e.get('sub'))), ('wrong wording', e['slug'], w and w['kind'])
    if MISSES:
        print('sums that miss 1 in 100 when keyed from the figures shown:', MISSES)
    print('names', len(names), 'worked', sum(1 for x in names if x['worked']))


if __name__ == '__main__':
    main()
