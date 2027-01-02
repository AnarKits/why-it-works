#!/usr/bin/env python3
"""Finds the best passive tree for one worked skill, all points at once, and checks every candidate in Path of Building.

How: Path of Building says what each passive adds or loses from the tree so far. A fast search (treesearch.cpp) then finds
better connected sets for the points, Path of Building measures those, the best is kept, and it goes round again. It does this
from several different first trees, and at the end swaps single passives against the real calculator. The damage printed is
always Path of Building's for that exact tree. It is the best tree FOUND: nothing here proves that no better one exists.

       WIW_FROM=<folder> holds <skill id>.json, a list of passives to start one more time from
usage: WIW_WORK=<work folder> python3 treeplan.py <skill id> [--level 65] [--points 88] [--out file]
needs: numpy, and g++ -O2 -shared -fPIC -o $WIW_WORK/libtreesearch.so treesearch.cpp
"""
import argparse, ctypes, json, math, os, random, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); W = os.environ['WIW_WORK']

LIB = ctypes.CDLL(os.path.join(W, 'libtreesearch.so'))
_i, _b, _d = (np.ctypeslib.ndpointer(t, flags='C') for t in (np.int32, np.uint8, np.float64))
LIB.search.argtypes = [ctypes.c_int, _i, _i, _b, _d, _b, ctypes.c_int, _b, ctypes.c_int, ctypes.c_uint, _b]; LIB.search.restype = ctypes.c_double

# passives left out: they pay only some of the time, and the calculator would count them as if they always did; or they cost Life with each use, which it does not count
SOMETIMES = re.compile(r"Recently|in the past|haven't|not on Low|on Full|on Low Mana|on Low Life|that are not|in your Presence|within 2 ?m|^Lose .* when you use", re.I)
ALWAYS = re.compile(r"(you have|you've) Hit an Enemy Recently", re.I)  # true for as long as you are attacking
# a Companion of your own fights beside you, so these hold. What such a line gives you, and not the Companion, stays uncounted
if os.environ.get('WIW_COMPANION'): ALWAYS = re.compile(ALWAYS.pattern + r'|while your Companion is in your Presence', re.I)
SKIP = re.compile(os.environ['WIW_SKIP'], re.I) if os.environ.get('WIW_SKIP') else None  # what helps a stand-in and would not help what it stands for
SIZES = ['Very Small', 'Small', 'Medium-Small', 'Medium', 'Medium-Large', 'Large', 'Very Large', 'Massive']


class Pob:
    """Several copies of the calculator, each answering for its own share of the questions."""
    def __init__(self, job, level, copies):
        env = dict(os.environ)
        self.ps = [subprocess.Popen([W + '/ljsrc/src/luajit', HERE + '/treeserver.lua', job, str(level)], cwd=W + '/pob/src/src', env=env,
                                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True) for _ in range(copies)]
        for p in self.ps:
            while True:
                line = p.stdout.readline()
                assert line, 'the calculator stopped while loading'
                if line.startswith('{') and 'ready' in line:
                    self.ready = json.loads(line); break
        self.ex = ThreadPoolExecutor(copies); self.asked = 0; self.seen = {}

    def one(self, p, q):
        p.stdin.write(json.dumps(q) + '\n'); p.stdin.flush()
        line = p.stdout.readline(); assert line, 'the calculator stopped'
        return json.loads(line)

    def tree(self):
        return self.one(self.ps[0], {'cmd': 'tree'})

    def evals(self, sets):
        keys = [tuple(sorted(map(str, s))) for s in sets]
        todo = [k for k in dict.fromkeys(keys) if k not in self.seen]
        parts = [todo[i::len(self.ps)] for i in range(len(self.ps))]
        for part, res in zip(parts, self.ex.map(lambda a: self.one(a[0], {'cmd': 'eval', 'sets': a[1]}) if a[1] else [], zip(self.ps, parts))):
            for k, r in zip(part, res):
                assert 'err' not in r, r
                self.seen[k] = r
        self.asked += len(todo)
        return [self.seen[k] for k in keys]

    def close(self):
        for p in self.ps: p.stdin.close()


class Plan:
    def __init__(self, a):
        a.tough = 1; self.a = a; self.job = os.path.join(HERE, 'jobs', a.skill + '.json')
        self.pob = Pob(self.job, a.level, a.copies); t = self.pob.tree()
        self.far = any(e.get('id') == 'six-metres' for e in json.load(open(HERE + '/extras.json')).get(a.skill, []))  # thrown and shot
        self.t = t; self.N = {n['id']: n for n in t['nodes']}
        self.start = next(n['id'] for n in t['nodes'] if n.get('start'))
        at_times = lambda n: any(SKIP and SKIP.search(l) or SOMETIMES.search(l) and not ALWAYS.search(l) and not (not self.far and 'within 2' in l) for l in n.get('sd') or [])
        ok = lambda n: not at_times(n) and n['t'] in ('Normal', 'Notable', 'Keystone', 'Socket') and not n.get('asc') and not n.get('lock')
        mine = {s['name'] for s in json.load(open(self.job))['steps'] if s['kind'] == 'passive'}  # a keystone the steps themselves take is always in play
        self.V = {i for i, n in self.N.items() if ok(n) and (a.keystones or n['t'] != 'Keystone' or n['n'] in mine)}
        self.adj = {i: {j for j in self.N[i]['l'] if j in self.V or j == self.start} for i in self.V}
        for i in list(self.V):
            for j in self.adj[i]:
                if j != self.start: self.adj[j].add(i)
        self.first = {i for i in self.V if self.start in self.adj[i]} | {j for j in self.N[self.start]['l'] if j in self.V}
        for i in self.V: self.adj[i].discard(self.start)
        # steps from the start: a passive further off than the points can never be taken
        d = {i: 1 for i in self.first}; q = list(self.first)
        for i in q:
            for j in self.adj[i]:
                if j not in d: d[j] = d[i] + 1; q.append(j)
        self.dist = d
        self.attr = {i for i in self.V if self.N[i].get('attr')}
        # the two jewels that let you take passives without a path to them. A ring: the passives it opens, and the sockets it may sit in
        self.rings, self.socks = {}, {}
        near = [i for i in self.V if self.N[i]['t'] == 'Socket' and d.get(i, 999) <= a.points // 2]
        plain = lambda l: {i for i in l if i in self.V and self.N[i]['t'] in ('Normal', 'Notable')}
        small = str(next(i for i, r in enumerate(t['radii'], 1) if r['label'] == 'Small'))
        for nm, k in t['keystones'].items():
            n = self.N.get(k['id'])
            if n and n['t'] == 'Keystone' and n['n'] == nm and small in k['rings']:
                self.rings['From Nothing', nm, 0] = plain(k['rings'][small]); self.socks['From Nothing', nm, 0] = near
        sizes = [i for i, r in enumerate(t['radii'], 1) if r['label'] == 'Variable'][:8]
        for s in near:
            for name, z in zip(SIZES, sizes):
                r = (self.N[s].get('rings') or {}).get(str(z))
                if r: self.rings['Controlled Metamorphosis', name, s] = plain(r); self.socks['Controlled Metamorphosis', name, s] = [s]
        self.V = {i for i in self.V if d.get(i, 999) <= a.points or any(i in r for k, r in self.rings.items() if k[0] == 'From Nothing')}
        self.rings = {k: {i for i in r if i in self.V} for k, r in self.rings.items()}
        self.choice = 1; self.best = None; self.log = []; self.mix = {}; self.last = {}; self.lasts = 0
        self.holds = 0
        page = json.load(open(os.path.join(ROOT, 'data', 'sums', a.skill + '.json')))['levels'][str(a.level)]
        self.steps = [i for s in page['treeSteps'] for i in s['path']]
        # damage over time: you use it again when it runs out, not as fast as you can
        self.holds = (page['rows'][-1].get('duration') or 0) if page['rows'][-1].get('dot') else 0
        # first: do we get the page's own figure for the page's own passives? (with one of the three attributes, as the page has it)
        own = [self.pob.evals([[f'{i}:{c}' if i in self.attr else i for i in self.steps]])[0]['d'] / page['rows'][-1]['dps'] for c in (1, 2, 3)]
        assert min(abs(x - 1) for x in own) < .005, f'does not match its page: {own}'
        if self.far:  # thrown and shot: nobody stands two metres from the boss with a bow. A little over six, where the passives for distance begin to count
            for q in self.pob.ps: self.pob.one(q, {'cmd': 'distance', 'tenths': 61})
            self.pob.seen.clear()

    # a passive as the calculator is asked for it: an attribute passive with the choice made
    def ask(self, s): return [f'{i}:{self.mix.get(i, self.choice)}' if i in self.attr else i for i in s]

    def dry(self, r):
        """Seconds of attacking or casting without a stop before Mana runs out."""
        use = r['cost'] * (min(r['speed'], 1 / self.holds) if self.holds else r['speed']) - r['regen']
        return r['mana'] / use if use > 0 else 9999

    def alive(self, r):
        """How much it takes to kill you: half from many ordinary hits (Path of Building's effective hit pool), half from one big hit."""
        big = math.exp(sum(math.log(max(x, 1)) for x in r['mh'][:4]) / 4)
        return math.sqrt(max(r['ehp'], 1) * big)

    def score(self, r):
        s = math.log(max(r['d'], 1e-9))
        if self.a.tough: s += self.a.tough * math.log(self.alive(r))
        d = self.dry(r)
        if d < self.lasts: s += math.log(max(d, .1) / self.lasts)  # Mana may not run out sooner than with the page's own steps
        drain = r['lc'] * r['speed'] - r['lr']
        if drain > r['life'] / 60: s += math.log(r['life'] / 60 / drain)  # a skill paid for with Life may not empty you in a minute
        return s

    def learn(self, T, quick=False):
        """What every passive is worth from tree T: for one in it, what dropping it loses; for one outside, what it adds."""
        T = set(T); cand = [i for i in self.V if self.N[i].get('sd') and i not in self.dead]
        # two passives with the same words are worth the same: ask once for each wording, inside the tree and outside it
        word = lambda i: (i in T, 'attribute' if i in self.attr else '|'.join(self.N[i]['sd']) if self.N[i]['t'] != 'Keystone' else i)
        rep = {}
        for i in sorted(cand): rep.setdefault(word(i), i)
        keys = list(rep)
        if quick and self.last:  # ask again only about what looked worth having last time; the rest keep their last figure
            far = sorted((k for k in keys if not k[0] and k in self.last), key=lambda k: -self.last[k])[110:]; far = set(far)
            keys = [k for k in keys if k not in far]
        rs = [self.score(r) for r in self.pob.evals([self.ask(T)] + [self.ask(T ^ {rep[k]}) for k in keys])]
        f = rs[0]; val = {k: (f - s if k[0] else s - f) for k, s in zip(keys, rs[1:])}
        self.last.update(val)
        w = {i: self.last[word(i)] for i in cand}
        return f, w

    def rate(self, T):
        return self.score(self.pob.evals([self.ask(T)])[0])

    def pack(self):
        """The tree as flat lists for the fast search."""
        self.ids = sorted(self.V); self.at = {i: k for k, i in enumerate(self.ids)}
        off, adj = [0], []
        for i in self.ids:
            adj += [self.at[j] for j in sorted(self.adj[i]) if j in self.at]; off.append(len(adj))
        self.off = np.array(off, np.int32); self.adjl = np.array(adj, np.int32)
        self.firstl = np.array([i in self.first for i in self.ids], np.uint8)

    def look(self, w, T, keep, seed, key, noise, points=None):
        """One run of the fast search from tree T. `keep` is a bonus for each passive already in T: the worths are only true near T, so
        a higher one keeps the answer nearer. A little noise on the worths makes different runs find different trees."""
        rng = random.Random(seed)
        v = np.array([(w.get(i, 0) * (math.exp(rng.gauss(0, noise)) if noise else 1)) for i in self.ids], np.float64)
        if key:
            for q in self.socks[key]: v[self.at[q]] = max(v[self.at[q]], 0)
            v[self.at[self.sock_for(T, key)]] = 9.0  # the jewel's socket is never given up
        if keep: v += keep * np.array([i in T for i in self.ids], np.float64)
        ring = self.rings.get(key, ()); free = np.array([i in ring for i in self.ids], np.uint8)
        s = np.array([i in T for i in self.ids], np.uint8); out = np.zeros(len(self.ids), np.uint8)
        P = points or self.a.points
        LIB.search(len(self.ids), self.off, self.adjl, self.firstl, v, free, P, s, self.a.steps, seed, out)
        return {self.ids[k] for k in np.nonzero(out)[0]}

    def climb(self, T, key, seconds, seed, how):
        """From one tree: ask what everything is worth now, search, measure what the search found, keep the best, go round."""
        t0 = time.time(); s = self.rate(T); idle = 0; rnd = 0; ws = {}
        while time.time() - t0 < seconds and idle < 4:
            k = frozenset(T)
            if k not in ws: ws[k] = self.learn(T, rnd % 3 != 0)[1]
            w = ws[k]; rnd += 1
            tries = [(tr, nz) for tr in (.04, .02, .01, .005, .002, 0) for nz in (0, .3, .6)]
            got = list(self.pool.map(lambda a: self.look(w, T, a[1][0], seed * 1000 + rnd * 50 + a[0], key, a[1][1]), enumerate(tries)))
            got = [g for g in {frozenset(g) for g in got} if len(g) <= self.a.points and self.legal(g, key)]
            if not got: break
            rs = [self.score(r) for r in self.pob.evals([self.ask(g) for g in got])]
            b = max(range(len(rs)), key=lambda i: rs[i])
            if rs[b] > s + 1e-6: idle = 0 if rs[b] > s + 1e-3 else idle + 1; s, T = rs[b], set(got[b])
            else: idle += 1
        if self.best is None or s > self.best[0] + 1e-9: self.best = (s, set(T), key)
        r = self.pob.evals([self.ask(T)])[0]; self.log.append((how, r['d']))
        print(f"  {how:<26} {r['d']:9.0f} damage, {self.alive(r):6.0f} alive, dry {self.dry(r):.0f} s, {len(T)} points, {rnd} rounds {'*' if self.best[1] == T else ''}", flush=True)
        return s, T

    def rebuild(self, seconds, seed=5):
        """Tear a piece off the best tree, ask what every passive is worth to what is left, and fill the gap again. A piece is a
        whole branch or everything within a few steps of one passive, so this finds moves no single swap can."""
        t0 = time.time(); rng = random.Random(seed); n = 0; won = 0
        while time.time() - t0 < seconds:
            s, T, key = self.best; n += 1; size = rng.choice((3, 5, 8, 12, 16, max(4, len(T) // 2))); keep = set(T)
            c = rng.choice(sorted(T)); near = [c]; seen = {c}
            for i in near:
                for j in self.adj[i]:
                    if j in T and j not in seen: seen.add(j); near.append(j)
            for i in near[:size]: keep.discard(i)
            held = {i for i in keep if i in self.first}; q = list(held)  # what is cut off from the start goes too
            for i in q:
                for j in self.adj[i]:
                    if j in keep and j not in held: held.add(j); q.append(j)
            keep = held | {i for i in keep if key and i in self.rings[key] and any(j in held for j in self.socks[key])}
            w = self.learn(keep, n % 6 != 0)[1]; gap = self.a.points - len(keep)
            got = list(self.pool.map(lambda a: self.look(w, keep, a[1][0], seed * 7919 + n * 20 + a[0], key, a[1][1]), enumerate([(9, 0), (9, .3), (9, .6), (9, .9), (.03, 0), (.03, .4), (9, .4), (.01, .3)])))
            got = [g for g in {frozenset(g) for g in got} if len(g) <= self.a.points and self.legal(g, key)]
            if not got: continue
            rs = [self.score(r) for r in self.pob.evals([self.ask(g) for g in got])]; b = max(range(len(rs)), key=lambda i: rs[i])
            if rs[b] > s + 1e-7: self.best = (rs[b], set(got[b]), key); won += 1
        d = self.pob.evals([self.ask(self.best[1])])[0]['d']; self.log.append(('rebuilt', d))
        print(f"  rebuilt {n} pieces, {won} of them better: {d:.0f} damage", flush=True)

    def sock_for(self, T, key):
        """The socket the jewel sits in: one already on the tree, else the nearest to it."""
        on = [s for s in self.socks[key] if s in T]
        if on: return min(on)
        d = {i: 0 for i in T} or {i: 1 for i in self.first}; q = list(d)
        for i in q:
            if i in self.socks[key]: return i
            for j in sorted(self.adj[i]):
                if j not in d: d[j] = d[i] + 1; q.append(j)
        return min(self.socks[key], key=lambda i: self.dist[i])

    def legal(self, X, key=None):
        """Every passive is joined to the start by taken passives, or lies in the jewel's ring with the jewel's socket joined."""
        r = {i for i in X if i in self.first}; q = list(r)
        for i in q:
            for j in self.adj[i]:
                if j in X and j not in r: r.add(j); q.append(j)
        loose = set(X) - r
        return not loose or bool(key and loose <= self.rings[key] and any(i in r for i in self.socks[key]))

    def polish(self, limit=25):
        """Against the real calculator only: swap one loose end for any one passive next to the tree, while it helps."""
        for _ in range(limit):
            s0, T, key = self.best
            ends = [i for i in T if self.legal(T - {i}, key)]
            by = self.pob.evals([self.ask(T - {i}) for i in ends]); ends = [i for _, i in sorted(zip([-self.score(r) for r in by], ends))][:14]
            w = self.learn(T)[1]; ring = self.rings.get(key, ())
            near = {j for i in T for j in self.adj[i] if j not in T and j in self.V} | {i for i in ring if i not in T}
            near = sorted(near, key=lambda j: -w.get(j, 0))[:25]; sets = []
            for e in ends:
                for j in near:
                    N = (T - {e}) | {j}
                    if j != e and self.legal(N, key): sets.append(N)
            if len(T) < self.a.points: sets += [T | {j} for j in near if self.legal(T | {j}, key)]
            if not sets: break
            rs = [self.score(r) for r in self.pob.evals([self.ask(x) for x in sets])]; b = max(range(len(rs)), key=lambda i: rs[i])
            if rs[b] <= s0 + 1e-7: break
            self.best = (rs[b], sets[b], key)
        self.log.append(('polished', self.pob.evals([self.ask(self.best[1])])[0]['d']))

    def run(self):
        a = self.a; t0 = time.time(); self.dead = set(); self.pool = ThreadPoolExecutor(2); self.pack(); plans = []
        a.tough = 1
        # which attribute to pick on the attribute passives: the one that does most for this skill
        some = sorted(self.attr, key=lambda i: (self.dist.get(i, 999), i))[:6]
        self.choice = max((1, 2, 3), key=lambda c: self.score(self.pob.evals([[f'{i}:{c}' for i in some]])[0]))
        for name, tough in (('damage', 1), ('alive', 3)):
            a.tough = tough; self.best = None; self.last = {}; self.dead = set(); self.lasts = 0
            self.was = self.pob.evals([self.ask(self.steps)])[0]; self.lasts = min(self.dry(self.was), 60)
            f, w = self.learn(set()); first = self.look(w, set(), 0, 1, None, 0)
            # passives that move nothing, from no tree and from a full one, are only ever the way to somewhere
            f2, w2 = self.learn(first); self.dead = {i for i in self.V if abs(w.get(i, 0)) < 1e-7 and abs(w2.get(i, 0)) < 1e-7 and i not in self.attr}
            print(f"{a.skill} level {a.level}, {a.points} points, for {name}: {len(self.V)} passives in reach, {len(self.V) - len(self.dead)} do something; attribute {self.choice}", flush=True)
            ends = []
            for k in range(a.starts):  # different first trees, so that one lucky or unlucky start does not decide
                T = first if k == 0 else set(plans[0]['path']) if k == 1 and plans else self.look(w2 if k % 2 else w, set(), 0, 100 + k, None, .5 + .2 * k)
                if self.legal(T): ends.append(self.climb(T, None, a.seconds, k + 1, f'start {k + 1}'))
            seed = os.path.join(os.environ.get('WIW_FROM') or '/none', a.skill + '.json')  # a tree found some other way, such as by the calculator's own button: one more place to start, kept only where it ends better
            if os.path.exists(seed):
                T = {i for i in json.load(open(seed)) if i in self.V}; T = {i for i in T if self.reach(T, i)}
                if len(T) <= a.points and T: ends.append(self.climb(T, None, a.seconds, 50, 'start given'))
            self.join(ends); self.rebuild(a.rebuild); self.polish()
            plans.append(self.result(name, None, ends)); s0, T0, _ = self.best
            # the same points again with one jewel: the rings that look best from here are each tried
            w = self.learn(T0)[1]; rank = []
            for k, ring in self.rings.items():
                gain = sum(sorted((max(w.get(i, 0), 0) for i in ring if i not in T0), reverse=True)[:12]); far = 0 if any(q in T0 for q in self.socks[k]) else 1
                rank.append((gain - .05 * far, k))
            rank.sort(key=lambda x: (-x[0], x[1])); done = set(); top = None
            for jewel in ('From Nothing', 'Controlled Metamorphosis'):
                self.best = None; tried = 0
                for _, k in rank:
                    ring = frozenset(self.rings[k])
                    if k[0] != jewel or ring in done or not ring: continue
                    done.add(ring); tried += 1
                    way = self.look({i: 0 for i in self.V}, T0, 1, 3, k, 0)  # the tree so far, with the socket put on
                    self.climb(way, k, a.seconds / 2, 60 + tried, f'{k[0]}: {k[1]}')
                    if tried == a.rings: break
                if self.best and self.best[0] > s0 + math.log(1.02) and (top is None or self.best[0] > top[0]): top = self.best
            if top: self.best = top; self.rebuild(a.rebuild / 2, 6); self.polish(); plans[-1]['jewel'] = self.result(name, self.best[2], [])
        print(f"  asked {self.pob.asked} times, {time.time() - t0:.0f} s", flush=True)
        return {'id': a.skill, 'level': a.level, 'budget': a.points, 'far': self.far, 'worn': self.pob.ready.get('worn'), 'plans': plans,
                'page': {'points': len(self.steps), 'figures': self.was, 'alive': self.alive(self.was), 'dry': self.dry(self.was)}}

    def join(self, ends):
        """The good parts of the different trees put together: only passives one of them took."""
        s, T, key = self.best; pot = set().union(*(e[1] for e in ends), T)
        for r in range(8):
            w = self.learn(T)[1]; w = {i: v for i, v in w.items() if i in pot}
            got = [self.look(w, T, tr, 900 + r * 10 + k, key, nz) for k, (tr, nz) in enumerate([(.04, 0), (.02, .2), (.01, .2), (.005, .3), (0, .3), (.01, .5), (.02, .5)])]
            got = [g for g in {frozenset(g) for g in got} if len(g) <= self.a.points and self.legal(g, key)]
            rs = [self.score(x) for x in self.pob.evals([self.ask(g) for g in got])]; b = max(range(len(rs)), key=lambda i: rs[i])
            if rs[b] <= s + 1e-7: break
            s, T = rs[b], set(got[b]); self.best = (s, T, key)

    def meet(self, T):
        """Turn as many attribute passives as it takes to what the weapon, armour and gems ask for, the biggest shortage first, the
        rest stay on what does most. What is still short has to come from gear."""
        self.mix = {}; mine = sorted(i for i in T if i in self.attr)
        for _ in range(3):
            r = self.pob.evals([self.ask(T)])[0]
            short = sorted(((r.get(q) or 0) - (r.get(h) or 0), c) for c, (q, h) in enumerate((('rs', 'str'), ('rd', 'dex'), ('ri', 'int')), 1))[::-1]
            for lack, c in short:
                free = [i for i in mine if self.mix.get(i, self.choice) != c and i not in self.mix]
                if lack > 0 and c != self.choice:
                    for i in free[:math.ceil(lack / 5)]: self.mix[i] = c
        r = self.pob.evals([self.ask(T)])[0]
        return r, {n: max(0, round((r.get(q) or 0) - (r.get(h) or 0))) for n, q, h in (('Strength', 'rs', 'str'), ('Dexterity', 'rd', 'dex'), ('Intelligence', 'ri', 'int'))}

    def result(self, name, key, ends):
        s, T, _ = self.best; r, lack = self.meet(T)
        ring = [i for i in T if not self.reach(T, i)] if key else []
        print(f"  => {name}{' with ' + key[0] + ', ' + key[1] if key else ''}: {r['d']:.0f} damage, {self.alive(r):.0f} alive, dry {self.dry(r):.0f} s; the page's {len(self.steps)} points: {self.was['d']:.0f}, {self.alive(self.was):.0f}", flush=True)
        out = {'for': name, 'far': self.far, 'attributes': {str(i): self.mix.get(i, self.choice) for i in sorted(T) if i in self.attr}, 'lack': lack, 'path': sorted(set(T) - set(ring)), 'ring': sorted(ring), 'jewel': None,
                'by': key and {'name': key[0], 'what': key[1], 'socket': self.sock_for(T, key)}, 'order': self.order(T, key, ring), 'figures': r, 'alive': self.alive(r), 'dry': self.dry(r),
                'starts': sorted((round(e[0], 4) for e in ends), reverse=True)}
        self.mix = {}; return out

    def order(self, T, key, ring):
        """The order to take them in: always the stretch of path that adds most for each point, by the real calculator. The jewel's
        ring comes last, because it needs the jewel."""
        C, out, s = set(), [], self.rate(set()); path = set(T) - set(ring)
        while len(C) < len(path):
            prev = {i: None for i in self.first if i in path and i not in C}; q = list(prev)
            for i in C:
                for j in self.adj[i]:
                    if j in path and j not in C and j not in prev: prev[j] = None; q.append(j)
            for i in q:
                for j in sorted(self.adj[i]):
                    if j in path and j not in C and j not in prev: prev[j] = i; q.append(j)
            ways = []
            for i in q:
                way, k = [], i
                while k is not None: way.append(k); k = prev[k]
                ways.append(way[::-1])
            rs = [self.score(r) for r in self.pob.evals([self.ask(C | set(x)) for x in ways])]
            b = max(range(len(ways)), key=lambda k: ((rs[k] - s) / len(ways[k]), -len(ways[k])))
            C |= set(ways[b]); s = rs[b]; out.append(ways[b])
        left = set(ring)
        while left:
            c = sorted(left); rs = [self.score(r) for r in self.pob.evals([self.ask(C | {i}) for i in c])]; b = max(range(len(c)), key=lambda k: rs[k])
            C.add(c[b]); left.discard(c[b]); out.append([c[b]])
        return out

    def reach(self, X, t):
        r = {i for i in X if i in self.first}; q = list(r)
        for i in q:
            for j in self.adj[i]:
                if j in X and j not in r: r.add(j); q.append(j)
        return t in r


if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('skill'); p.add_argument('--level', type=int, default=65); p.add_argument('--points', type=int, default=88)
    p.add_argument('--starts', type=int, default=4); p.add_argument('--rebuild', type=float, default=20); p.add_argument('--rings', type=int, default=3); p.add_argument('--steps', type=int, default=60); p.add_argument('--seconds', type=float, default=6)
    p.add_argument('--copies', type=int, default=4); p.add_argument('--keystones', action='store_true'); p.add_argument('--out')
    a = p.parse_args(); plan = Plan(a); out = plan.run()
    if a.out: json.dump(out, open(a.out, 'w'), separators=(',', ':'))
    plan.pob.close()
