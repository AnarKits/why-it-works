#!/usr/bin/env python3
"""The skills that have no page yet, for the calculator to start from: a stand-in character, the hits Path of Building can count, five supports
picked by trying them all, and the best of our finished trees for it. Writes data/others.json.
  WIW_WORK=<work folder> python3 tools/calc/others.py      (after skills.py; about twenty minutes)

Nobody has checked these sums, and the page says so. What is counted is ONE HIT of the skill, or what it deals each second where it burns or poisons,
or one Minion's damage: how often such a skill can really be used is what the engine does not know (Glory, a cooldown, a charge to spend). SECOND lists
the few that are simply used over and over.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); W = os.environ['WIW_WORK']; TOOLS = os.path.abspath(ROOT + '/tools/sums'); LJ = W + '/ljsrc/src/luajit'; SRC = W + '/pob/src/src'
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
# what they deal rests on something the engine can't see (a corpse's Life, Blood Loss), or they only make another skill's hits set something off
LEFT = set("Detonate Dead|Detonate Minion|Herald of Blood|Bloodhound's Mark|Infernal Cry|Arctic Howl|Seismic Cry|Shroud|Ancestral Cry|Charged Staff|Slicing Winds|Ice-Tipped Arrows|Shock and Awe|Intimidate|Lunar Blessing|Toxic Domain|Wind Dancer|Magma Barrier|Seething Metal|Spirits of Solerai|Walking Calamity|Nightmare|Duplicity".split('|'))
SECOND = set("Fragmentation Rounds|Glacial Bolt|Ice Shards|Incendiary Shot|Lightning Conduit|Lightning Rod|Permafrost Bolts|Pestilent Volley|Rapid Assault|Resonating Shield|Shield Throw|Shockburst Shards|Siege Cascade|Stormblast Bolts|Whirling Blades|Explosive Spear|Earthquake|Ember Fusillade".split('|'))
WORD = {'Two Hand Mace': 'two-handed mace', 'Two Hand Sword': 'two-handed sword', 'One Hand Mace': 'mace and shield'}
ASKS = re.compile(r'can only be used|requirement|long Cooldown|every few seconds|sufficient distance|if you |while you |you have moved|when you |periodically|chance to|spend|consum|accumulat|within \d', re.I)  # as in calc.js: a support that wants something to happen first
def tells(s):  # a number of the gem's that changes what a hit deals, and that the engine has no rule for
    return bool(re.search(r'damage|gain_%|additional_stage|per_stage', s)) and not re.search(r'^(is_|display_|quality_|has_|can_|cannot_)|taken|threshold|killed_by_self|slammed|hit_effect|prediction|max_damage_and_area|detonat', s)
FAMILY = lambda n: re.sub(r' (I|II|III|IV|V)$', '', n)

class Pob:
    def __init__(self, job, level):
        self.f = f'{W}/oth/job-{job["id"]}.json'; os.makedirs(W + '/oth', exist_ok=True); json.dump(job, open(self.f, 'w'))
        self.p = subprocess.Popen([LJ, TOOLS + '/treeserver.lua', self.f, str(level)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=SRC, env={**os.environ, 'WIW_ARMOUR': '1'}); self.ready = json.loads(self.p.stdout.readline())
    def ask(self, **q): self.p.stdin.write(json.dumps(q) + '\n'); self.p.stdin.flush(); return json.loads(self.p.stdout.readline())
    def end(self): self.p.stdin.close(); self.p.wait()

def alive(f): return (max(f['ehp'], 1) * max(min(f['mh']), 1)) ** .5  # good enough to pick a tree by

def work(r, slug, CALC, keep=()):
    once = r['name'] not in SECOND; hits = []
    for h in r['hits']:
        if h.get('off'): continue
        how = 'one' if (h.get('mdps') or 0) > 0 else 'once' if (h.get('hit') or 0) > 0 else 'dot' if (h.get('skilldot') or 0) > 0 else None
        if not how: continue
        if how == 'once' and not once and not hits: how = 'second'
        label = h['label'] if h['skill'] == r['name'] or h['label'] == h['skill'] else f"{h['skill']}, {h['label'][0].lower() + h['label'][1:]}"
        hits.append({'k': h['k'], 'p': h['p'], 'label': 'One Minion' if how == 'one' else label, 'how': how, 'miss': [w for n, w in h['miss'] if w and tells(n) and not re.search(r'\b0 seconds\b|equal to -', w)]})
    if not hits: return None
    tags = r['tags']; first = hits[0]; word = WORD.get(r['kind'], r['kind'].lower())
    job = {'id': slug, 'class': r['class'], 'skill': r['name'], 'any': True, 'steps': [], 'levels': r['levels']}
    def counted(h): return {**job, 'k': h['k'], 'part': h['p'], **({'once': True} if h['how'] == 'once' else {'measure': 'dot'} if h['how'] == 'dot' else {})}
    far = 'projectile' in tags and 'melee' not in tags
    P = Pob(counted(first), 65)
    if far: P.ask(cmd='distance', tenths=61)
    sets = [(o, k, x['sets'][k]) for o, x in CALC.items() if x['cls'] == r['class'] for k in ('hard', 'tough')]
    def best(): 
        F = P.ask(cmd='eval', sets=[s for _, _, s in sets]); bare = P.ask(cmd='eval', sets=[[]])[0]; F = [f if not f.get('err') else bare for f in F]
        a = max(range(len(F)), key=lambda i: F[i]['d'] * alive(F[i]) ** .25); b = max(range(len(F)), key=lambda i: F[i]['d'] ** .25 * alive(F[i])); return a, b, F
    a, _, _ = best(); have = list(keep); P.ask(cmd='change', supports=have, set=sets[a][2]); pool = [x for x in P.ask(cmd='supports') if not x[2] and not ASKS.search(x[1] or '')]; now = None
    for _ in range(5 - len(have)):
        left = [x[0] for x in pool if FAMILY(x[0]) not in map(FAMILY, have)]; f = P.ask(cmd='gems', names=[''] + left, set=sets[a][2])['f']; base = f[0]['d']
        l = sorted(((g['d'], n) for g, n in zip(f[1:], left) if not g.get('err')), reverse=True)
        if not l or l[0][0] <= base * 1.005: break
        have.append(l[0][1]); c = P.ask(cmd='change', supports=have, set=sets[a][2])
        if c.get('gems'): have.pop(); pool = [x for x in pool if x[0] != l[0][1]]; P.ask(cmd='change', supports=have, set=sets[a][2])
    a, b, F = best(); P.end(); job['steps'] = [{'kind': 'support', 'name': n} for n in have]
    el = next((t for t in ('fire', 'cold', 'lightning', 'chaos') if t in tags), 'physical')
    # each hit once more, with its supports and tree on, as the page will start it: none may come out as nothing
    for h in list(hits):
        P = Pob(counted(h), 65); far and P.ask(cmd='distance', tenths=61); h['d'] = P.ask(cmd='eval', sets=[sets[a][2]])[0].get('d') or 0; P.end()
        if h['d'] <= 0: hits.remove(h)
    most = max((h['d'] for h in hits), default=0); hits = [h for h in hits if h['d'] >= most * .005]  # the engine has no weapon for one that comes out at next to nothing
    if not hits or hits[0] is not first: print('?', r['name'], 'first hit gone', file=sys.stderr); return None
    return {'name': r['name'], 'type': el, 'cls': r['class'], 'weapon': word, 'job': counted(first), 'far': far, 'time': 0, 'picks': 0, 'holds': 0, 'speed': 1, 'sets': {'none': [], 'steps': [], 'hard': sets[a][2], 'tough': sets[b][2]},
            'rate': {'kind': 'hit', 'reach': 0, 'moving': 0, 'cooldown': 0, 'lasts': 0, 'carries': None, 'also': [], 'needs': [], 'floor': False, 'skip': 'est'},
            'est': {'hits': [{k: v for k, v in h.items() if v != []} for h in hits], 'hard': CALC[sets[a][0]]['name'], 'tough': CALC[sets[b][0]]['name'], 'base': r['base']}}

if __name__ == '__main__':
    CALC = J('data', 'calc.json'); names = {n['name']: n for n in J('data', 'names.json')['names'] if n['kind'] == 'Skill'}; done = {x['job']['skill'] for x in CALC.values()}
    lua = "local W=os.getenv('WIW_WORK') local g=dofile('Data/Gems.lua') for k,x in pairs(g) do if not (x.tags or {}).support then io.write(x.name,'\\t',x.gameId:match('[^/]*$'),'\\n') end end"
    ids = dict(l.split('\t') for l in subprocess.run([LJ, '-e', lua], cwd=SRC, capture_output=True, text=True, check=True).stdout.strip().split('\n'))
    want = [n for n in sorted(names) if n not in done and n not in CALC and n not in LEFT and n in ids and not names[n].get('worked')]
    if len(sys.argv) > 1: want = sys.argv[1:]
    os.makedirs(W + '/oth', exist_ok=True); open(W + '/oth/in.tsv', 'w').write(''.join(f'{ids[n]}\t41,52,65\n' for n in want))
    subprocess.run([LJ, HERE + '/others.lua', W + '/oth/in.tsv', W + '/oth/out.jsonl'], cwd=SRC, stdin=subprocess.DEVNULL, check=True, stdout=subprocess.DEVNULL)
    rows = [json.loads(l) for l in open(W + '/oth/out.jsonl')]; out = {}
    KEEP = json.load(open(os.environ['WIW_KEEP'])) if os.environ.get('WIW_KEEP') else {}  # supports a skill keeps, so that only the rest are picked anew (after a gem is gone from the game)
    def one(r):
        try: return r['name'], work(r, names[r['name']]['slug'], CALC, KEEP.get(names[r['name']]['slug'], ()))
        except Exception as e: return r['name'], repr(e)
    with ThreadPoolExecutor(int(os.environ.get('WIW_AT_ONCE', 3))) as T:
        for n, x in T.map(one, rows):
            if isinstance(x, dict): out[names[n]['slug']] = x
            elif x: print('!', n, x, file=sys.stderr)
    json.dump(out, open(os.environ.get('WIW_OUT') or os.path.join(ROOT, 'data', 'others.json'), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    print(len(want), 'tried,', len(out), 'kept')
