#!/usr/bin/env python3
"""A full tree for each build whose main skill has no page of its own: its own gear and gems, and a tree searched from its own class's start.
Writes data/build-starts.json: what a build's card opens the calculator with. A skill the calculator has no start for (an item, an ascendancy passive or a trap gives it, or it is a curse) is in there too, under the build's name.

  WIW_WORK=<work folder> python3 tools/calc/build-starts.py --gems [build ...]    which supports add most (the kit's own stay): for a person to write into content/builds/kits
  WIW_WORK=<work folder> python3 tools/calc/build-starts.py --tree [build ...]    the trees, three at a time, about five minutes each
  python3 tools/calc/build-starts.py --join                                       puts them together

What is counted is said in COUNTS. Inexorable Critical is never picked: the engine counts it as always full, and it empties on each Critical Hit.
Overextend isn't either: it Dazes you.
"""
import copy, json, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); W = os.environ.get('WIW_WORK', ''); TOOLS = ROOT + '/tools/sums'
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
GEM = 'Metadata/Items/Gems/SkillGem'
NEVER = {'Inexorable Critical', 'Avowed Inexorable Critical', 'Overextend'}
NOT = {'ice-strike-invoker': {'Elemental Focus'}}  # would stop the build doing what it is for: Elemental Focus never Freezes
# where the stand-in weapon comes from (a skill of ours that holds one), how the skill is counted, and what the calculator calls each hit
COUNTS = {
    'whirling-blades-infiltrator': {'like': 'whirling-blades', 'hits': None},
    'dagger-chayula': {'like': 'whirling-blades', 'hits': None},
    'shrapnel-trap-infiltrator': {'like': 'cluster-trap', 'skill': 'Shrapnel Trap', 'gem': 'ShrapnelTrap', 'trap': True, 'type': 'physical', 'far': True, 'hits': [{'k': 1, 'p': 1, 'label': 'Trap', 'how': 'second'}]},
    'doom-toads-blood-mage': {'like': 'volcano', 'skill': 'Elemental Weakness', 'type': 'chaos', 'also': ['Archmage 14/0 1'], 'mods': ['+100 to Spirit'], 'hits': [{'k': 2, 'p': 1, 'label': 'Toads', 'how': 'second'}, {'k': 3, 'p': 1, 'label': 'Doom Blast', 'how': 'second'}]},
    # Blazing Glare (the belt's skill) Blinds whoever hits you, Withering Presence Withers what stands near and Blackflame keeps that on what burns, and Despair is cast. The three Withered are what about five seconds give
    'radiant-grief-ritualist': {'like': 'volcano', 'weapon': 'wand', 'skill': 'Radiance', 'gem': 'Radiance', 'type': 'fire', 'also': ['Withering Presence 14/0 1', 'Despair 14/0 1'], 'mods': ['+60 to Spirit'], 'config': {'conditionEnemyBlinded': True, 'multiplierWitheredStackCount': 3}, 'hits': [{'k': 1, 'p': 1, 'label': 'Burning', 'how': 'second'}]},
    # a stab and then the Bite, in turn, each with supports of its own (tools/sums/combos.lua counts the turns)
    'viper-strike-assassin': {'like': 'viper-strike', 'type': 'chaos', 'also': ["Viper's Bite 14/0 1\nConcentrated Area 1/0 1\nDeadly Poison II 1/0 1\nBrutality II 1/0 1\nHeavy Swing 1/0 1\nRapid Attacks II 1/0 1"], 'hits': [{'k': 1, 'p': 1, 'label': 'Stab and Bite', 'how': 'second'}]},
    # their own pages count the hit alone; here the Bleeding was most of it until Bleed III went from the game (1.0.0), and is counted where anything still inflicts it
    'cobra-lash-assassin': {'like': 'cobra-lash', 'type': 'physical', 'hits': [{'k': 1, 'p': 1, 'label': 'Lash', 'how': 'second'}]},
    'blade-of-night-assassin': {'like': 'blade-of-night', 'type': 'physical', 'hits': [{'k': 1, 'p': 1, 'label': 'Cleave', 'how': 'second'}]},
    # one knife of the eleven, and the stabs without the Shades. Their own pages count the hit alone; here the Bleeding is counted too, with both daggers held
    'ethereal-knives-assassin': {'like': 'ethereal-knives', 'type': 'physical', 'hits': [{'k': 1, 'p': 1, 'label': 'A knife', 'how': 'second'}]},
    'shadow-assault-infiltrator': {'like': 'shadow-assault', 'type': 'physical', 'hits': [{'k': 1, 'p': 1, 'label': 'Stabs', 'how': 'second'}]},
    'explosive-concoction-pathfinder': {'like': 'lightning-arrow', 'skill': 'Explosive Concoction', 'gem': 'AscendancyExplosiveConcoction', 'type': 'fire', 'far': True, 'empty': True, 'hits': [{'k': 1, 'p': 1, 'label': 'Flask', 'how': 'second'}]},
    'ice-strike-invoker': {'like': 'ice-strike', 'hits': None},
    'storm-mage-infernalist': {'like': 'skeletal-storm-mage', 'hits': None},
    # Shield Wall has a page, and its tree starts as a Warbringer's does; this one is the Smith's own kit on the same start
    'permafrost-bolts-witchhunter': {'like': 'permafrost-bolts', 'type': 'cold', 'far': True, 'hits': None},  # one of the ten fragments is all that is counted, so the figure is a floor
    'shield-wall-smith-of-kitava': {'like': 'shield-wall', 'hits': None},
    # the sword gives the skill, so the sword itself is held (job_of), with all three Sacrificial Flames, as Path of Building's own box starts
    'infernal-step-knight': {'like': 'charged-slash', 'skill': 'Infernal Step', 'gem': 'InfernalStep', 'type': 'fire', 'hits': [{'k': 1, 'p': 1, 'label': 'Strikes', 'how': 'second'}]},
    'companion-spirit-walker': {'like': 'storm-lance', 'skill': 'Wild Protector', 'gem': 'WildProtector', 'type': 'physical', 'hits': [{'k': 1, 'p': 1, 'label': 'The bear', 'how': 'one'}]},
}
FAMILY = lambda n: re.sub(r' (I|II|III|IV|V)$', '', n)
ASKS = re.compile(re.search(r"^ASKS = re\.compile\(r'(.*?)', re\.I\)", open(HERE + '/others.py').read(), re.M)[1], re.I)


def job_of(slug):
    """The build's job: a stand-in weapon, its kit's named items at their middle rolls once it can wear them, and its kit's supports."""
    c, kit = COUNTS[slug], J('content', 'builds', 'kits', slug + '.json'); b = next(x for x in J('content', 'builds', 'builds.json')['builds'] if x['slug'] == slug)
    src = (J('data', 'others.json').get(c['like']) or J('data', 'calc.json').get(c['like']))['job']; U = {u['n']: u for u in J('data', 'unique-items.json')}; levels = copy.deepcopy(src['levels'])
    skill = c.get('skill') or src['skill']; held = next((s for s in kit['sets'] if skill in s.get('skills', [])), kit['sets'][0])
    for lv, L in levels.items():
        L.pop('search', None); L.pop('base', None); c.get('empty') and L['items'].pop('Weapon 1'); L['mods'] = L['mods'] + c.get('mods', [])
        if held['main'] and held.get('off') == held['main']: L['items']['Weapon 2'] = L['items']['Weapon 1']
        elif held.get('off') and held['off'] in ('Sceptre',): L['items']['Weapon 2'] = 'Rarity: RARE\nPlain Sceptre\nRattling Sceptre\nImplicits: 0'
        if held['main'] in U and int(lv) >= U[held['main']]['r']: L['items']['Weapon 1'] = re.sub(r'(Grants Skill: Level )\(?[\d-]+\)?', lambda m: m[1] + str(L['gemLevel']), U[held['main']]['raw'])  # a named weapon is held as itself
        if held.get('off') in U and int(lv) >= U[held['off']]['r']: L['items']['Weapon 2'] = re.sub(r'(Grants Skill: Level )\(?[\d-]+\)?', lambda m: m[1] + str(L['gemLevel']), U[held['off']]['raw'])
        for w in kit.get('wear', []):
            if w['slot'] != 'Jewel' and int(lv) >= max(U[w['item']]['r'], kit.get('arrive', {}).get(w['item'], 0)): L['items'][w['slot']] = re.sub(r'(Grants Skill: Level )\d+', lambda m: m[1] + str(L['gemLevel']), U[w['item']]['raw'])
    part = {'part': 1, **({'gem': GEM + c['gem']} if c.get('gem') else {}), **({'trap': True} if c.get('trap') else {})}
    # a skill that isn't a gem can't be asked for by name: the job starts from one that is, and "gem" says which it stands for (part.lua)
    return {'id': slug, 'class': b['cls'], **({'measure': src['measure']} if src.get('measure') else {}), **({'combos': True} if c.get('also') and src.get('measure') else {}), 'skill': src['skill'] if c.get('gem') else skill, **({} if src.get('measure') else {'any': True}), 'k': (c['hits'] or [{'k': 1}])[0]['k'], 'part': part if c.get('gem') else 1, **({'also': c['also']} if c.get('also') else {}), **({'config': c['config']} if c.get('config') else {}), **({'sockets': True} if c['hits'] and c['hits'][0]['k'] > 1 else {}),
            'steps': [{'kind': 'support', 'name': n} for n in kit['gems'].get(skill, [])], 'levels': levels}, skill, b


class Pob:
    def __init__(self, job, level='65'):
        os.makedirs(W + '/starts', exist_ok=True); f = f'{W}/starts/{job["id"]}.json'; json.dump(job, open(f, 'w'))
        self.p = subprocess.Popen([W + '/ljsrc/src/luajit', TOOLS + '/treeserver.lua', f, level], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=W + '/pob/src/src', env={**os.environ, 'WIW_ARMOUR': '1'}); self.ready = json.loads(self.p.stdout.readline())
    def ask(self, **q): self.p.stdin.write(json.dumps(q) + '\n'); self.p.stdin.flush(); return json.loads(self.p.stdout.readline())
    def end(self): self.p.stdin.close(); self.p.wait()


def tree_of(slug): f = f'{W}/starts/tree-{slug}.json'; return json.load(open(f)) if os.path.exists(f) else None
def asked(p, order=False): return [f"{i}:{p['attributes'][str(i)]}" if str(i) in p['attributes'] else str(i) for i in ([i for way in p['order'] for i in way] if order else p['path'] + p['ring'])]


def gems(slug):
    job, skill, b = job_of(slug); have = [s['name'] for s in job['steps']]; fixed = list(have); P = Pob(job); CALC = J('data', 'calc.json'); T = tree_of(slug)
    if COUNTS[slug].get('far'): P.ask(cmd='distance', tenths=61)
    sets = [asked(T['plans'][0])] if T else [x['sets']['hard'] for x in CALC.values() if x['cls'] == b['cls']]
    best = lambda: max(((0 if f.get('err') else f['d'], i) for i, f in enumerate(P.ask(cmd='eval', sets=sets))))
    out = []; pool = [x[0] for x in P.ask(cmd='supports') if not x[2] and not ASKS.search(x[1] or '') and x[0] not in NEVER | NOT.get(slug, set())]
    d, i = best()
    while len(have) < 5:
        left = [n for n in pool if FAMILY(n) not in map(FAMILY, have)]; f = P.ask(cmd='gems', names=[''] + left, set=sets[i])['f']; l = sorted(((g['d'], n) for g, n in zip(f[1:], left) if not g.get('err')), reverse=True)
        if not l or l[0][0] <= f[0]['d'] * 1.005: break
        have.append(l[0][1]); out.append([(n, round(x / f[0]['d'], 2)) for x, n in l[:5]])
        if P.ask(cmd='change', supports=have, set=sets[i]).get('gems'): pool.remove(have.pop()); out.pop(); P.ask(cmd='change', supports=have, set=sets[i])
        d, i = best()
    P.end(); return slug, fixed, have, round(d), out


def tree(slug):
    job, skill, b = job_of(slug); C = W + '/starts/copy'; T = C + '/tools/sums'
    P = Pob(job); far = COUNTS[slug].get('far')
    bare = P.ask(cmd='eval', sets=[[]])[0]['d']; P.end(); json.dump(job, open(f'{T}/jobs/{slug}.json', 'w'))
    if far:  # thrown or shot: its tree is searched from six metres, as a skill's own page is
        e = json.load(open(ROOT + '/tools/sums/extras.json')); e.update({k: [{'id': 'six-metres'}] for k, v in COUNTS.items() if v.get('far')}); f = f'{T}/extras.json'; json.dump(e, open(f + slug, 'w')); os.replace(f + slug, f)
    # treeplan first asks whether it gets the page's own figure. There is no page: it is held to the figure with no passives, asked for here by a program of its own
    json.dump({'levels': {'65': {'treeSteps': [], 'rows': [{'dps': bare}]}}}, open(f'{C}/data/sums/{slug}.json', 'w'))
    r = subprocess.run([sys.executable, T + '/treeplan.py', slug, '--copies', '1', '--out', f'{W}/starts/tree-{slug}.json'], capture_output=True, text=True, stdin=subprocess.DEVNULL, env={**os.environ, 'WIW_ARMOUR': '1'})
    return slug, r.returncode, [l for l in r.stdout.splitlines() if '=>' in l] + r.stderr.splitlines()[-3:]


def pick(n, b, x={}): return f"{n['id']}:{next(i for i, o in enumerate(n['o'], 1) if o[0] == x.get('pick') or any(o[0] == p['name'] for p in b['parts']))}" if n.get('o') else str(n['id'])  # a passive that asks: the choice the build is named for, or the one its entry says ("pick")


def ordered(slug, ids):  # the tree in the order to take it, once tools/gold-line.mjs --order has worked that out
    f = ROOT + '/data/build-orders.json'; o = json.load(open(f)).get(slug) if os.path.exists(f) else None
    return o if o and sorted(o) == sorted(ids) else ids


def join():
    others, M, out = J('data', 'others.json'), J('data', 'tree-map.json'), {}  # read only
    OLD = J('data', 'build-starts.json')
    for slug, c in COUNTS.items():
        T = tree_of(slug)
        if not T:  # its tree was searched in another work folder: what stands is kept, and only a search changes it
            if slug in OLD:  # but never a stale one: what it wears and holds must still be what its kit says
                job = job_of(slug)[0]; assert OLD[slug]['gems'] == [x['name'] for x in job['steps']] and OLD[slug]['items'] == job['levels']['65']['items'], f'{slug}: its kit has changed since its tree was searched. Search it again (--tree {slug}).'
                out[slug] = OLD[slug]; print('kept as it stands:', slug)
            else: print('no tree yet:', slug)
            continue
        job, skill, b = job_of(slug); a, t = T['plans'][:2]; key = slug if c['hits'] else c['like']
        out[slug] = {'skill': skill, 'key': key, 'path': asked(a, True), 'items': job['levels']['65']['items'], 'mods': job['levels']['65']['mods'], 'gems': [s['name'] for s in job['steps']], 'd': round(a['figures']['d'], 1), 'alive': round(a['alive']), 'bare': round(T['page']['figures']['d'], 1)}
        # what the card opens at: the same tree, with the ascendancy passives the build takes
        at = next(i for i, x in enumerate(M['asc']) if x['n'] == b['asc']); take = [pick(next(n for n in M['nodes'] if n.get('a') == at and n['n'] == x['name']), b, x) for x in b.get('nodes', [])]
        if take:
            P = Pob(job); c.get('far') and P.ask(cmd='distance', tenths=61); f = P.ask(cmd='ascend', name=b['asc'], take=take, set=out[slug]['path'])['now']; P.end(); out[slug].update(d=round(f['d'], 1), asc=take)
        # thrown or shot: does it do less from further off? Some passives and gems want the distance
        if c.get('far'): out[slug]['far'] = True  # searched and counted from six metres: its card opens there too
        elif not (others.get(c['like']) or J('data', 'calc.json')[c['like']]).get('far'): pass
        else:
            P = Pob(job); q = {'cmd': 'ascend', 'name': b['asc'], 'take': take, 'set': out[slug]['path']} if take else {'cmd': 'eval', 'sets': [out[slug]['path']]}; P.ask(cmd='distance', tenths=61); f = P.ask(**q); P.end()
            if (f['now'] if take else f[0])['d'] < out[slug]['d'] * 0.995: out[slug]['near'] = True
        if not c['hits']: continue
        hits = []
        for h in c['hits']:
            P = Pob({**job, 'id': slug + '-hit', 'k': h['k']}); c.get('far') and P.ask(cmd='distance', tenths=61); hits.append({**h, 'd': P.ask(cmd='eval', sets=[asked(a)])[0]['d']}); P.end()
        out[slug]['start'] = {'name': skill, 'type': c['type'], 'cls': b['cls'], 'weapon': c.get('weapon') or (others.get(c['like']) or J('data', 'calc.json')[c['like']])['weapon'], 'job': {**job, 'id': key}, 'far': bool(c.get('far')), 'time': 0, 'picks': 0, 'holds': 0, 'speed': 1,
                       'sets': {'none': [], 'steps': [], 'hard': ordered(slug, asked(a)), 'tough': asked(t)}, 'rate': {'kind': 'hit', 'reach': 0, 'moving': 0, 'cooldown': 0, 'lasts': 0, 'carries': None, 'also': [], 'needs': [], 'floor': False, 'skip': 'est'},
                       'est': {'own': True, 'hits': hits, 'hard': b['name'], 'tough': b['name'], 'base': job['levels']['65']['items'].get('Weapon 1', '\n\n').split('\n')[2]}}
    json.dump(out, open(ROOT + '/data/build-starts.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for s, x in out.items(): print(s, x['skill'], x['bare'], '->', x['d'], 'alive', x['alive'], x['gems'])


if __name__ == '__main__':
    how, want = sys.argv[1], sys.argv[2:] or list(COUNTS)
    if how == '--join': join()
    else:
        if how == '--tree':
            C = W + '/starts/copy'; os.makedirs(C, exist_ok=True)
            for d in ('tools', 'data'): shutil.copytree(f'{ROOT}/{d}', f'{C}/{d}', dirs_exist_ok=True)
        with ThreadPoolExecutor(3) as T:
            for r in T.map(gems if how == '--gems' else tree, want): print(*r, sep='\n   ', flush=True)
