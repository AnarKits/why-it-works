#!/usr/bin/env python3
"""Makes data/tree-map.json and data/planner-ids.json. The first is the whole passive tree as the calculator page draws it before the engine is loaded.

usage: python3 tools/calc/tree-map.py      reads the tree out of site/static/calc/engine.bin, so it is always the tree the sums use

It holds every passive with its place, wording and links, what a passive becomes for one class ("v"), where each ascendancy lies on the ring round the
tree, and which passives an ascendancy has to open first ("lock"). The data is Path of Building's (MIT); no art of the game is in it.
"""
import gzip, json, math, os, re, struct
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')

def tree_file():
    b = gzip.open(ROOT + '/site/static/calc/engine.bin').read(); p = 0
    while p < len(b):
        k, n = struct.unpack_from('<II', b, p); name = b[p + 8:p + 8 + k].decode(); p += 8 + k
        if re.search(r'/TreeData/[\d_]+/tree\.lua$', name): return b[p:p + n].decode('utf8')
        p += n
    raise SystemExit('engine.bin holds no tree')

TOK = re.compile(r'\s*(?:(\{)|(\})|(,)|\[(-?\d+|"[^"]*")\]=|([A-Za-z_]\w*)=|"((?:[^"\\]|\\.)*)"|(-?[\d.]+(?:e[-+]?\d+)?)|(true|false|nil))')
def lua(s):  # a table of plain values, as Path of Building writes its tree
    pos = s.index('{'); stack = []; cur = root = None; key = None
    while pos < len(s):
        m = TOK.match(s, pos)
        if not m: break
        pos = m.end(); o, c, comma, k1, k2, text, num, word = m.groups()
        if c:
            cur = stack.pop()
            if cur is None: break
            continue
        if comma: continue
        if k1: key = int(k1) if k1[0] != '"' else k1[1:-1]; continue
        if k2: key = k2; continue
        new = {} if o else text.replace('\\n', '\n').replace('\\"', '"') if text is not None else (float(num) if re.search(r'[.e]', num) else int(num)) if num else word == 'true'
        if cur is None: root = new
        else: cur[len(cur) + 1 if key is None else key] = new
        key = None
        if o: stack.append(cur); cur = new
    return root

T = lua(tree_file()); C = T['constants']; NODES = {int(k): v for k, v in T['nodes'].items()}
RADII = [C['orbitRadii'][k] for k in sorted(C['orbitRadii'], key=int)]
def spot(n):
    g = T['groups'].get(n.get('group'))
    if not g: return None
    o = n.get('orbit', 0); a = C['orbitAnglesByOrbit'].get(o + 1, {}).get(n.get('orbitIndex', 0) + 1, 0)
    return g['x'] + math.sin(a) * RADII[o], g['y'] - math.cos(a) * RADII[o]
clean = lambda x: re.sub(r'\[([^\]|]*\|)?([^\]]*)\]', r'\2', x)
def lines(x): return [l for s in (list(x.values()) if isinstance(x, dict) else x or []) for l in clean(s).split('\n')]

asc, where = [], {}
for c in T['classes'].values():
    first = next(i for i, n in NODES.items() if c['name'] in (n.get('classesStart') or {}).values())
    for a in c['ascendancies'].values():
        b = a['background']; where[a['name']] = len(asc); asc.append({'n': a['name'], 'c': c['name'], 'x': round(b['x']), 'y': round(b['y']), 's': first})
kind = lambda n: 'ClassStart' if n.get('classesStart') else 'AscendClassStart' if n.get('isAscendancyStart') else 'Keystone' if n.get('isKeystone') else 'Notable' if n.get('isNotable') else 'Socket' if n.get('isJewelSocket') else 'Normal'
out, ids = {}, {}
for i, n in sorted(NODES.items()):
    p = spot(n)
    if not p or n.get('isOnlyImage'): continue
    x = {'id': i, 'n': clean(n.get('name', '')), 't': kind(n), 'x': round(p[0]), 'y': round(p[1]), 'sd': lines(n.get('stats')), 'l': [], 'e': []}
    if n.get('classesStart'): x['c'] = list(n['classesStart'].values())
    if n.get('ascendancyName'): x['a'] = where[n['ascendancyName']]
    if n.get('isAttribute'): x['attr'] = 1
    if n.get('isSwitchable'):
        v = {}
        for c, o in n['options'].items():
            name, sd = clean(o.get('name', n['name'])), lines(o['stats']) if 'stats' in o else x['sd']
            if name != x['n'] or sd != x['sd']: v[c] = [name, sd]
        if v: x['v'] = v
    elif isinstance(n.get('options'), dict) and not n.get('isAttribute'):
        x['o'] = [[clean(o.get('name', n['name'])), lines(o.get('stats'))] for o in n['options'].values()]
    u = n.get('unlockConstraint')
    if u: x['lock'] = u.get('ascendancy') or 1
    if u and u.get('nodes'): x['need'] = list(u['nodes'].values())
    if n.get('isFreeAllocate') or n.get('isMultipleChoiceOption'): x['free'] = 1  # Path of Building charges nothing for these
    if n.get('isMultipleChoice'): x['one'] = 1  # one of the passives beyond it at a time
    if n.get('stringId'): ids[n['stringId']] = i
    out[i] = x
seen = set()
for i, n in NODES.items():
    if i not in out: continue
    for c in (n.get('connections') or {}).values():
        j = c['id']
        if j not in out or (min(i, j), max(i, j)) in seen: continue
        seen.add((min(i, j), max(i, j))); a, b, o = out[i], out[j], c.get('orbit', 0); m = NODES[j]; bend = 0
        if a.get('a') != b.get('a'): continue
        if o and abs(o) < len(RADII): bend = RADII[abs(o)] * (-1 if o > 0 else 1)  # the way round the engine gives it
        elif not o and n.get('group') == m.get('group') and n.get('orbit') == m.get('orbit') and n.get('orbit', 0) > 0:
            g = T['groups'][n['group']]; bend = RADII[n['orbit']] * (1 if (a['x'] - g['x']) * (b['y'] - g['y']) - (a['y'] - g['y']) * (b['x'] - g['x']) > 0 else -1)
        a['l'].append(j); b['l'].append(i); a['e'].append([j, round(bend)])
# what no path leads to is not drawn: pictures of masteries, and passives that only an item gives
near = {i for i, x in out.items() if 'c' in x or x['t'] == 'AscendClassStart'}; ring = list(near)
while ring:
    for j in out[ring.pop()]['l']:
        if j not in near: near.add(j); ring.append(j)
out = {i: x for i, x in out.items() if i in near or 'lock' in x}
for x in out.values():
    x['e'] = [e for e in x['e'] if e[0] in out]
    del x['l']
    if x['t'] == 'Normal': del x['t']
    for k in ('sd', 'e'):
        if not x[k]: del x[k]
json.dump({'asc': asc, 'nodes': list(out.values())}, open(ROOT + '/data/tree-map.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(asc), 'ascendancies,', len(out), 'passives,', sum('v' in x for x in out.values()), 'that change with the class or ascendancy')

# the full tree of each build we have one for, out of its Build Planner file, by number: what a build's card opens the calculator with
trees = {}
want = {b['slug'] for b in json.load(open(ROOT + '/data/builds.json'))['builds']} | {'squire-tree', 'magus-tree'}
for f in sorted(os.listdir(ROOT + '/data/planner')):
    if f[:-6] not in want: continue
    d = json.load(open(ROOT + '/data/planner/' + f)); l = []
    for p in d['passives']:
        k = re.match(r'Allocate (Strength|Dexterity|Intelligence)', p.get('additional_text') or '')
        l.append(str(ids[p['id']]) + (':%d' % (['Strength', 'Dexterity', 'Intelligence'].index(k[1]) + 1) if k else ''))
    trees[f[:-6]] = l
json.dump(trees, open(ROOT + '/data/planner-ids.json', 'w'), separators=(',', ':'))
print(len(trees), 'full trees')
