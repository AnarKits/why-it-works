#!/usr/bin/env python3
"""Makes data/pages/<slug>.json, data/names.json and data/names-words.json.

It joins three things and computes no game number of its own:
  data/sums/<slug>.json   what Path of Building worked out (tools/sums/run.sh)
  content/<slug>.json     the words and choices written by hand for a page
  concept/lists/pieces.json, content/terms.json, data/tree.json   the game's own wording and the passive tree

usage: python3 tools/make-pages.py [slug ...]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf-8'))
LEAGUE = 'Conquerors of Wraeclast'
GAME = '1.0.1'
WORKED_ON = '2026-12-27'
GEAR_MOD_NOTE = 'stand-in gear'

PIECES = J('concept', 'lists', 'pieces.json')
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


def secs(v):
    s = f'{v:.2f}'.rstrip('0').rstrip('.')
    return s


def piece(name, kinds):
    for x in BY.get(name, []):
        if x['kind'] in kinds:
            return x
    return None


def card(name):
    """The game's own words for a name. Never ours."""
    x = piece(name, ('skill',))
    if x:
        prose = [l for l in x['lines'] if not l.startswith('[gem level')]
        tags = ', '.join(t.replace('_', ' ').title() for t in x.get('tags', []) if t not in ('grants_active_skill', 'strength', 'dexterity', 'intelligence'))
        return {'name': name, 'kind': 'Skill', 'sub': tags or None, 'lines': prose[:1], 'more': prose[1:] or None}
    x = piece(name, ('support',))
    if x:
        return {'name': name, 'kind': 'Support gem', 'sub': None, 'lines': x['lines']}
    x = piece(name, ('unique',))
    if x:
        return {'name': name, 'kind': 'Unique item', 'sub': x.get('base'), 'req': f"Requires Level {x['level']}" if x.get('level') else None, 'lines': x['lines']}
    x = piece(name, ('passive_notable',))
    if x:
        return {'name': name, 'kind': 'Notable passive', 'sub': None, 'lines': x['lines']}
    x = piece(name, ('passive_keystone',))
    if x:
        return {'name': name, 'kind': 'Keystone', 'sub': None, 'lines': x['lines']}
    for key in (name, 'Elemental ' + name, name + 's', name + 'Elemental', 'Elemental ' + name + 's'):
        if key in TERMS:
            return {'name': name, 'kind': 'What the game calls ' + ('an ' if name[0] in 'AEIOU' else 'a ') + name, 'sub': None, 'lines': TERMS[key], 'prose': True}
    x = piece(name, ('passive_normal',))
    if x:
        return {'name': name, 'kind': 'Passive', 'sub': None, 'lines': x['lines']}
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


def unique_query(name, base):
    return {'status': {'option': 'available'}, 'name': name, 'stats': [{'type': 'and', 'filters': [], 'disabled': False}], 'filters': {}, 'type': base}


def resist_words(t, weapon_word):
    eff, typ = t['eff'], t['type']
    if typ == 'Physical':
        if abs(eff - 1) < 0.005:
            return {'mult': 1.0, 'words': 'none of it', 'note': 'its Armour takes nothing off a hit this size', 'armour': True}
        return {'mult': round(eff, 3), 'words': f'{round((1 - eff) * 100)}% of it', 'note': 'the boss’s Armour: it takes more off small hits than big ones', 'armour': True}
    er, pen = t.get('enemyRes') or 0, t.get('pen') or 0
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
            name = 'your ' + weapon_word
        elif p.get('kind') == 'passive' and name not in NOTABLE:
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


def make_sum(r, prev, skill, weapon_word, use, step_names):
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
                      'resist': resist_words(t, weapon_word), 'avg': round(t['avg'], 1), 'simple': bool(t.get('plain'))})
    types.sort(key=lambda t: -t['avg'])
    s = {'result': round(r['dps']), 'use': use,
         'hitLabel': f"{skill} at level {r.get('gemLevel')} hits for",
         'types': types,
         'crit': {'chance': round(r['crit']['chance'], 1), 'mult': round(r['crit']['mult'], 2), 'effect': round(r['crit']['effect'], 4)},
         'hitChance': round(r['hitChance']), 'time': round(r['time'], 3), 'rate': round(r['rate'], 4),
         'other': round(r['other'], 3), 'status': 'paper'}
    # our arithmetic, kept beside the calculator's figure so a test can hold the two together
    mine = sum(t['avg'] for t in types) * s['crit']['effect'] * s['hitChance'] / 100 / r['time'] * r['other'] if r['time'] else 0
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
    def link(key, label, sign, value, shown, detail, better_high=True):
        links.append({'key': key, 'label': label, 'sign': sign, 'value': value, 'shown': shown, 'detail': detail, 'total': round(run), 'betterHigh': better_high})
    with_weapon = '' if use == 'cast' else f', with this {weapon_word}'
    link('hit', 'Hit', 'start', round(run, 1), n(run), f"{n(main['lo'])} to {n(main['hi'])} {main['type']}, {skill} at level {r.get('gemLevel')}{with_weapon}")
    run *= main['inc']
    link('inc', 'Increases', '×', main['inc'], f"{main['inc']:.2f}", ', '.join(f"{p['name']} {round(p['value'])}%" for p in main['incParts']) or 'none yet')
    run *= main['more']
    link('more', 'Multipliers', '×', main['more'], f"{main['more']:.2f}", ', '.join(f"{p['name']} ×{p['value']:g}" for p in main['moreParts']) or 'none yet')
    if main['simple']:
        run *= main['resist']['mult']
    else:
        run = main['avg']
    link('resist', 'Boss resists', '×', main['resist']['mult'], f"{main['resist']['mult']:.2f}", main['resist']['note'])
    for t in extra:
        run += t['avg']
        bits = f"{n(t['lo'])} to {n(t['hi'])}"
        if t['inc'] != 1:
            bits += f" × {t['inc']:.2f}"
        if t['more'] != 1:
            bits += f" × {t['more']:.2f}"
        if t['resist']['mult'] != 1:
            bits += f" × {t['resist']['mult']:.2f}"
        link('extra:' + t['type'], f"{t['type']} on top", '+', t['avg'], n(t['avg']), f"{t['type']}, each hit: {bits}")
    run *= s['crit']['effect']
    cm = s['crit']['mult']
    link('crit', 'Critical hits', '×', s['crit']['effect'], f"{s['crit']['effect']:.2f}", f"{s['crit']['chance']:g}% of hits land " + ('double' if cm == 2 else f'×{cm:g}'))
    if s['hitChance'] < 100:
        run *= s['hitChance'] / 100
        link('hitChance', 'Chance to hit', '×', s['hitChance'] / 100, f"{s['hitChance'] / 100:.2f}", f"{s['hitChance']} in 100 attacks land")
    run /= r['time']
    link('time', 'Cast time' if use == 'cast' else 'Attack time', '÷', round(r['time'], 3), secs(r['time']), f'seconds a {unit}', better_high=False)
    if abs(r['other'] - 1) > 0.004:
        run *= r['other']
        link('other', 'Not explained', '×', round(r['other'], 3), f"{r['other']:.2f}", 'Path of Building’s figure differs from the lines above by this much. We can’t name the reason yet.')
    links[-1]['total'] = s['result']
    pl = {l['key']: l for l in (prev or {}).get('links', [])}
    for l in links:
        b = pl.get(l['key'])
        l['changed'] = bool(prev) and (b is None or abs(b['value'] - l['value']) > 0.0005 * max(1, abs(l['value'])))
        l['was'] = b['shown'] if (b and l['changed']) else None
        l['better'] = None if not l['changed'] else (True if b is None else ((l['value'] > b['value']) == l['betterHigh']))
        del l['betterHigh']
    s['links'] = links
    inner = ' × '.join(l['shown'] for l in links if l['key'] in ('hit', 'inc', 'more', 'resist'))
    ex = ''.join(' + ' + l['shown'] for l in links if l['key'].startswith('extra:'))
    tail = ''.join(f" {l['sign']} {l['shown']}" for l in links if l['key'] in ('crit', 'hitChance', 'time', 'other'))
    s['oneLine'] = (f"({inner}{ex})" if ex else inner) + tail + f" = {n(s['result'])}"
    s['before'] = prev['result'] if prev else None
    return s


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
        if key in ('level', 'gem', 'mana', 'life'):
            return str(ctx[key])
        if ref == 'ratio':
            a, b = rows[i][field], rows[i - 1][field]
            return str(round(a / b)) if b > 0 else '?'
        row = rows[i] if ref in ('', 'cur') else rows[i - 1] if ref == 'prev' else rows[0] if ref == 'first' else rows[-1] if ref == 'last' else rows[int(ref[1:]) - 1]
        if field in ('lo', 'hi'):
            t = max(row['types'], key=lambda t: t['avg'])
            return n(t.get(field, t['rows'][0][field]))
        v = row[field]
        return secs(v) if field == 'time' else n(v)
    return re.sub(r'\{([^{}]+)\}', val, text)


def marks(text):
    return re.findall(r'\{w:([^|}]+)', text or '')


def tree_part(paths, start_id, cls):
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
    nodes = [[m['x'], m['y'], TY[m['t']], m['n'] if m['t'] != 'ClassStart' else f'Where a {cls} starts', m.get('sd') or []] for m in reg]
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
            'steps': [{'step': p['n'], 'name': p['name'], 'path': [order[i] for i in p['path']]} for p in paths]}


def alive(level_out, last, cls):
    e = level_out['enemy']
    hit = e['boss']
    res = round(last['res']['Fire'])
    life = round(last['life'])
    target = 75
    now = round(hit * (1 - res / 100))
    at = round(hit * (1 - target / 100))
    return {
        'bossHit': hit,
        'bossHitFrom': f"Path of Building’s stand-in for a boss at level {e['level']}: monster damage at that level ({n(e['monsterDamage'])}) × 1.5 × {e['bossShare']:.2f}",
        'resNow': res, 'resTarget': target, 'resNeed': target - res,
        'takesNow': now, 'takesAtTarget': at,
        'lifeNow': life, 'lifeTarget': 4 * hit, 'hitsNow': life // now if now else None, 'hitsAtTarget': life // at if at else None,
        'lifeTargetFrom': 'enough for four of the boss’s hits that Resistances don’t soften, such as a Physical hit. Four is a judgement of ours, not a rule of the game.',
        'penalty': {'value': -60, 'status': 'theory',
                    'note': 'By Path of Building’s count the campaign takes 60% off each Resistance by its end. We have not seen in game when each part of that lands.'},
        'status': 'paper',
        'lines': [
            f"A boss’s hit at level {e['level']} is about {n(hit)}, by Path of Building’s stand-in.",
            f"With the {str(res).replace('-', '−')}% Resistance these steps leave you, a Fire, Cold or Lightning hit of that size takes {n(now)}. At {target}% it takes {n(at)}.",
            f"So Resistances come first: {target}% in Fire, Cold and Lightning, which is about {target - res}% of each across your gear.",
            f"Then Life: {n(4 * hit)} or more, enough for four hits that Resistances don’t soften. This page’s sums assume {n(life)}."
        ]}


def make_skill(c):
    sums = J('data', 'sums', c['slug'] + '.json')
    job = J('tools', 'sums', 'jobs', c['slug'] + '.json')
    levels = sorted(int(k) for k in sums['levels'])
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
    paths = []
    for i, s in enumerate(steps_c):
        st = {'n': i + 1, 'id': s.get('id') or slug(s['name']), 'kind': s['kind'], 'name': s['name'],
              'card': s.get('card', s['name'] if s['kind'] in ('support', 'passive', 'partner') else None),
              'type': s.get('type'), 'status': s.get('status', 'paper'), 'treeStep': None}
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
    for f in c.get('fixes', []):
        words_wanted.update(marks(f['fix']))

    for lv in levels:
        L = sums['levels'][str(lv)]
        rows = L['rows']
        jl = job['levels'][str(lv)]
        ctx_rows = rows
        ex_total, prev_sum, out_rows, prev_pts = 0, None, [], 0
        for i, (s, r) in enumerate(zip(steps_c, rows)):
            ctx = {'rows': ctx_rows, 'i': i, 'level': lv, 'gem': rows[0].get('gemLevel'), 'mana': round(rows[-1]['pool']), 'life': round(rows[-1]['life'])}
            sm = make_sum(r, prev_sum, c['name'], c['weaponWord'], c.get('use', 'attack'), step_names)
            ex_total += s.get('ex', 0)
            pts = r['points'] - prev_pts
            prev_pts = r['points']
            adds = fill(s.get('adds'), ctx)
            prev_dps = rows[i - 1]['dps'] if i else 0
            if adds is None and i and prev_dps > 0 and round(r['dps']) != round(prev_dps):
                adds = f"+{round((r['dps'] / prev_dps - 1) * 100)}%"
            costs = fill(s.get('costs'), ctx)
            short = s.get('short')
            if s['kind'] == 'passive':
                costs = costs or f"{pts} passive points" + (" from where a " + c['class'] + " starts." if not any(x['kind'] == 'passive' for x in steps_c[:i]) else " more.")
                short = short or f"{pts} points"
            row = {'dps': round(r['dps']), 'adds': adds, 'bare': i == 0 and s['kind'] in ('partner',),
                   'time': round(r['time'], 2), 'cost': round(r['cost']), 'lasts': round(r['lasts']) if r['lasts'] >= 0 else -1,
                   'points': r['points'], 'ex': ex_total, 'costs': costs, 'short': short,
                   'why': fill(s.get('why'), ctx), 'catch': fill(s.get('catch'), ctx), 'note': fill(s.get('note'), ctx),
                   'get': s.get('get') or ({'support': f"You make a support gem from an Uncut Support Gem, and socket it into {c['name']}.", 'passive': 'You’ll find it on the passive tree.'}.get(s['kind'])),
                   'life': round(r['life']), 'res': round(r['res']['Fire']), 'hitChance': round(r['hitChance']),
                   'sum': sm}
            if sm:
                assert abs(sm['check'] - r['dps']) <= max(1.0, r['dps'] * 0.01), (c['slug'], lv, i, sm['check'], r['dps'])
                prev_sum = sm
            out_rows.append(row)
        ctx = {'rows': rows, 'i': len(rows) - 1, 'level': lv, 'gem': rows[0].get('gemLevel'), 'mana': round(rows[-1]['pool']), 'life': round(rows[-1]['life'])}
        weapon = None
        if jl.get('search'):
            item = (jl.get('items') or {}).get('Weapon 1', '')
            lines = [l for l in item.split('\n')[4:] if l.strip()]
            weapon = {'lines': lines, 'base': jl.get('base'),
                      'trade': {'label': f"Find a {c['weaponWord']} like this on the trade site", 'query': weapon_query(jl['search'], lv)}}
        gear_trade = {g['slot']: {'label': f"Search {g['linkWord']} on the trade site", 'query': life_query(g['life'], lv)} for g in c.get('gear', []) if g.get('life')}
        by_level[str(lv)] = {'gemLevel': rows[0].get('gemLevel'), 'gemLevelEnd': rows[-1].get('gemLevel'), 'weapon': weapon, 'rows': out_rows,
                             'alive': alive(L, rows[-1], c['class']), 'gearTrade': gear_trade,
                             'facts': [[f[0], fill(f[1], {**ctx, 'i': len(rows) - 1})] for f in c.get('facts', [])],
                             'fixes': [{'symptom': f['symptom'], 'fix': fill(f['fix'], ctx), 'step': f.get('step')} for f in c.get('fixes', [])],
                             'sure': [fill(p, ctx) for p in c.get('sure', [])],
                             'mana': round(rows[-1]['pool']), 'life': round(rows[-1]['life'])}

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
        words_wanted.add(s['skill'])
        sockets.append({'skill': s['skill'], 'type': s.get('type'), 'supports': sup, 'note': s.get('note')})
    gear = []
    for g in c.get('gear', []):
        o = {'slot': g['slot'], 'label': g['label'], 'text': g.get('text') or g.get('card'), 'sub': g.get('sub'), 'gain': g.get('gain'), 'card': g.get('card'), 'trade': None, 'byLevel': None}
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
        if cd:
            words[w] = cd
        else:
            print('  no wording found for', w)
    return {'slug': c['slug'], 'kind': 'skill', 'name': c['name'], 'class': c['class'],
            'mark': {'shape': 'gem', 'type': c['type']}, 'lead': c['lead'], 'use': c.get('use', 'attack'),
            'status': {'label': 'paper', 'workedOn': WORKED_ON, 'gameVersion': GAME, 'review': c.get('review', 'light'), 'note': c.get('statusNote')},
            'levels': levels, 'weaponWord': c['weaponWord'], 'steps': out_steps, 'byLevel': by_level,
            'sockets': sockets, 'gear': gear, 'gearNote': c.get('gearNote'), 'plays': c.get('plays'),
            'tree': tree_part(paths, top['startNode'], c['class']), 'words': words, 'league': LEAGUE,
            'pob': sums.get('pob')}


def make_item(c):
    words_wanted = {c['name']} | set(c.get('words', []))
    for k in ('lead',):
        words_wanted.update(marks(c.get(k)))
    for u in c.get('useWith', []) + c.get('wastes', []):
        words_wanted.add(u['name'])
        words_wanted.update(marks(u.get('why')))
    for l in c.get('lines', []):
        words_wanted.update(marks(l.get('means')))
    for a in c.get('around', []):
        words_wanted.update(marks(a))
    words = {w: card(w) for w in sorted(words_wanted) if card(w)}
    x = piece(c['name'], ('unique',))
    return {'slug': c['slug'], 'kind': 'item', 'name': c['name'], 'base': x.get('base'), 'slot': x.get('slot'),
            'mark': {'shape': 'item'}, 'lead': c['lead'],
            'status': {'label': c.get('status', 'theory'), 'workedOn': WORKED_ON, 'gameVersion': GAME, 'review': c.get('review', 'light'), 'note': c.get('statusNote')},
            'card': c['name'], 'lines': c.get('lines', []), 'verdict': c.get('verdict'), 'useWith': c.get('useWith', []),
            'wastes': c.get('wastes', []), 'around': c.get('around', []),
            'trade': {'label': 'Find it on the trade site', 'query': unique_query(c['name'], x.get('base'))},
            'sure': c.get('sure', []), 'words': words, 'league': LEAGUE}


def make_names(worked):
    names, words, seen = [], {}, set()
    KIND = {'skill': 'Skill', 'support': 'Support gem', 'unique': 'Unique item'}
    for x in PIECES:
        if x['kind'] not in KIND:
            continue
        sl = slug(x['name'])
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
            sub = ', '.join(t.replace('_', ' ').title() for t in tags if t not in ('grants_active_skill', 'strength', 'dexterity', 'intelligence', 'support'))
        names.append({'name': x['name'], 'kind': KIND[x['kind']], 'slug': sl, 'worked': sl in worked and KIND[x['kind']] != 'Support gem', 'type': typ, 'sub': sub or None})
        cd = card(x['name'])
        if cd:
            words[sl] = cd
    names.sort(key=lambda a: (not a['worked'], a['name'].lower()))
    return names, words


def main():
    os.makedirs(os.path.join(ROOT, 'data', 'pages'), exist_ok=True)
    want = sys.argv[1:]
    all_content = sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, 'content')) if f.endswith('.json') and f != 'terms.json')
    worked = set()
    for sl in all_content:
        c = J('content', sl + '.json')
        if c.get('hold'):
            continue
        worked.add(c['slug'])
        if want and sl not in want:
            continue
        page = make_skill(c) if c['kind'] == 'skill' else make_item(c)
        json.dump(page, open(os.path.join(ROOT, 'data', 'pages', c['slug'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('wrote data/pages/' + c['slug'] + '.json', os.path.getsize(os.path.join(ROOT, 'data', 'pages', c['slug'] + '.json')))
    names, words = make_names(worked)
    json.dump({'made': WORKED_ON, 'gameVersion': GAME, 'league': LEAGUE, 'names': names, 'words': 'names-words.json'},
              open(os.path.join(ROOT, 'data', 'names.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(words, open(os.path.join(ROOT, 'data', 'names-words.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('names', len(names), 'worked', sum(1 for x in names if x['worked']))


if __name__ == '__main__':
    main()
