#!/usr/bin/env python3
"""Dresses a build's sums in the build's own kit: writes tools/sums/builds/<build>.json, the job run-build-trees.sh counts.

The kit (content/builds/kits/<build>.json) says what is held, worn and socketed; this turns it into item text for Path of Building:
a unique at its middle rolls (data/unique-items.json), a plain kind of weapon as the usual stand-in for its level (weapon.lua).
The passives of the steps come from the lead skill's own job. Nothing else is chosen here, so the page and the sums cannot part ways;
site/checks/kit.js (sameAsSums) holds them to each other.

usage: WIW_WORK=<work folder> python3 tools/sums/dress.py <build> ...     then run-build-trees.sh for each
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf-8'))
RULES, UNIQUE = J('data', 'game-rules.json'), {u['n']: u for u in J('data', 'unique-items.json')}
KIND_WORD = {'Two Hand Sword': ('two-handed sword', 'weapon.twosword'), 'One Hand Sword': ('one-handed sword', 'weapon.onesword'), 'Two Hand Mace': ('two-handed mace', 'weapon.twomace'), 'One Hand Mace': ('one-handed mace', 'weapon.onemace')}


def raw_of(name, gem_level):
    raw = UNIQUE[name]['raw']  # the skill it grants comes at the level of the gems beside it
    return re.sub(r'(Grants Skill: Level )\d+', lambda m: m[1] + str(gem_level), raw)


def stand_in(kind, levels):
    r = subprocess.run([os.environ['WIW_WORK'] + '/ljsrc/src/luajit', HERE + '/weapon.lua', kind] + levels, cwd=os.environ['WIW_WORK'] + '/pob/src/src', capture_output=True, text=True, check=True, stdin=subprocess.DEVNULL)
    return json.loads(r.stdout)


def plain_hand(kind, level):
    """A second hand with no weapon damage and nothing rolled on it: the base of that kind for the level. A sceptre is the first one, which asks for nothing."""
    fit = sorted((b['q'][0], n) for n, b in RULES['bases'].items() if b['t'] == kind and b['q'][0] <= level)
    return f"Rarity: RARE\nPlain {kind}\n{(fit[0] if kind == 'Sceptre' else fit[-1])[1]}\nImplicits: 0"


def for_class(name, src, cls):
    """A passive's name for the build's class. Some places on the tree have another name and wording for some classes (data/game-rules.json: switch),
    so a list made for the skill's own class (src) is reworded; one kept from the build's own job (src None) is mended only where its class has no such name."""
    name_for = lambda v, c: (v['by'].get(c) or v)['n']
    SW = RULES['switch'].values()
    if src:
        return next((name_for(v, cls) for v in SW if name_for(v, src) == name), name)
    if any(name_for(v, cls) == name for v in SW): return name
    return next((name_for(v, cls) for v in SW if any(o['n'] == name for o in v['by'].values())), name)


def kind_of(raw):
    head, name, base = raw.split('\n')[:3]
    return UNIQUE[name]['t'] if 'UNIQUE' in head else (RULES['bases'].get(base) or RULES['bases'].get(name) or {}).get('t')


def dress(slug):
    kit = J('content', 'builds', 'kits', slug + '.json'); b = next(x for x in J('content', 'builds', 'builds.json')['builds'] if x['slug'] == slug)
    main = J('content', 'builds', 'play.json')['builds'][slug].get('main') or b['parts'][0]['name']
    jobs = {j['skill']: j for j in (J('tools', 'sums', 'jobs', f) for f in sorted(os.listdir(HERE + '/jobs')) if f.endswith('.json'))}
    page = re.sub(r'[^a-z0-9]+', '-', main.lower().replace("'", '')); jobs[main] = J('tools', 'sums', 'jobs', page + '.json') if os.path.exists(f'{HERE}/jobs/{page}.json') else jobs[main]  # a unique's job counts the same skill with that unique on: the skill's own job is the one to start from
    job = json.loads(json.dumps(jobs[main])); own = os.path.join(HERE, 'builds', slug + '.json'); was = json.load(open(own)) if os.path.exists(own) else {}
    for k in ('config', 'perUse', 'part', 'measure', 'also', 'ticks', 'k', 'once'):  # how the skill is counted, where this build's own job said otherwise
        if was.get('ownJob') and k in was: job[k] = was[k]
    sets = kit['sets']; held = next((s for s in sets if main in (s.get('skills') or [])), None) or sets[0]
    levels, steps, arrive = job['levels'], [], kit.get('arrive', {})
    lvls = list(levels)
    kind = lambda n: UNIQUE[n]['t'] if n in UNIQUE else n
    # what is in hand
    made = {}
    for slot, n in (('Weapon 1', held['main']), ('Weapon 2', held.get('off'))):
        if not n: 
            for lv in lvls: levels[lv]['items'].pop(slot, None)
            continue
        had = {lv: levels[lv]['items'].get(slot) for lv in lvls}
        same = all(r and kind_of(r) == kind(n) and 'UNIQUE' not in r.split('\n')[0] for r in had.values())
        plain = None
        if slot == 'Weapon 2' and kind(n) == kind(held['main']): plain = made['Weapon 1']  # the same weapon again
        elif same: plain = had
        elif kind(n) in RULES['weapons']:
            w = stand_in(kind(n), lvls); plain = {lv: w[lv]['raw'] for lv in lvls}
            if slot == 'Weapon 1':
                for lv in lvls: levels[lv]['base'] = w[lv]['base']
        elif n not in UNIQUE: plain = {lv: plain_hand(kind(n), int(lv)) for lv in lvls}
        got = 0
        for lv in lvls:
            gl = levels[lv].get('gemLevel') or 14
            if n in UNIQUE and int(lv) >= max(arrive.get(n, 0), UNIQUE[n]['r']): levels[lv]['items'][slot] = raw_of(n, gl); got += 1
            elif plain: levels[lv]['items'][slot] = plain[lv]; got += 1
            else: levels[lv]['items'].pop(slot, None)
        made[slot] = plain or {lv: levels[lv]['items'].get(slot) for lv in lvls}
        if got: steps.append({'kind': 'item', 'slot': slot, 'name': n if n in UNIQUE else ('The same again in the second slot' if slot == 'Weapon 2' and plain is made.get('Weapon 1') else next((s['name'] for s in job['steps'] if s['kind'] == 'item' and s.get('slot') == slot), ('A plain ' if slot == 'Weapon 2' and kind(n) not in RULES['weapons'] else 'A ') + KIND_WORD.get(kind(n), (kind(n).lower(),))[0])), 'id': 'weapon' if slot == 'Weapon 1' else 'offhand', **({'late': True} if got < len(lvls) else {})})
    # what is worn
    for w in kit.get('wear', []):
        if w['slot'] == 'Jewel': continue  # a jewel sits in the passive tree
        at = [lv for lv in lvls if int(lv) >= max(arrive.get(w['item'], 0), UNIQUE[w['item']]['r'])]
        for lv in at: levels[lv]['items'][w['slot']] = raw_of(w['item'], levels[lv].get('gemLevel') or 14)
        if at: steps.append({'kind': 'item', 'slot': w['slot'], 'name': w['item'], **({'late': True} if len(at) < len(lvls) else {})})
    keep = was['steps'] if was.get('ownJob') else job['steps']
    steps += [{'kind': 'support', 'name': n} for n in kit['gems'].get(main, [])]
    src = None if was.get('ownJob') else jobs[main]['class']
    steps += [dict(s, name=for_class(s['name'], src, b['cls'])) if s['kind'] == 'passive' else s for s in keep if s['kind'] not in ('item', 'support')]
    job.update({'id': slug, 'class': b['cls'], 'steps': steps, 'ownJob': True}); job['weaponWord'] = KIND_WORD.get(kind(held['main']), (job['weaponWord'],))[0] if kind(held['main']) in KIND_WORD else job['weaponWord']
    json.dump(job, open(own, 'w'), indent=1, ensure_ascii=False)
    print(slug, main, '|', {k: v.split('\n')[1:3] for k, v in levels['65']['items'].items()}, '|', [s['name'] for s in steps if s['kind'] == 'support'])


if __name__ == '__main__':
    for s in sys.argv[1:]: dress(s)
