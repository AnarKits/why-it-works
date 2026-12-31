"""
gold-proofs.py: the algebra behind the gold line's formula, checked by sympy (pip install sympy), and its ordering rule checked against every order there is on small trees.
It proves the sums on paper. It says nothing of the real passive tree: tools/gold-line.mjs --prove does that, with Path of Building's own sums.

  python3 tools/gold-proofs.py
"""
import itertools, random
from fractions import Fraction
import sympy as sp

ok = []
def check(name, truth): assert truth, name; ok.append(name)

S, a, b, T, c, X, D, x, x0, B, e = sp.symbols('S a b T c X D x x0 B epsilon', positive=True)

# 1. one more "increased" bonus b on a heap of S adds ln((1+S+b)/(1+S)): less the bigger the heap, and about b/(1+S) when b is small
gain = sp.log((1 + S + b) / (1 + S))
check('a bonus is worth less on a bigger heap', sp.simplify(sp.diff(gain, S) + b / ((1 + S) * (1 + S + b))) == 0)
check('a small bonus is worth b/(1+S)', sp.simplify(sp.series(gain, b, 0, 2).removeO() - b / (1 + S)) == 0)

# 2. two bonuses in the same heap are worth less together than apart, by exactly ab; in different heaps they do not touch each other
check('same heap: together is less than apart', sp.expand((1 + S + a + b) * (1 + S) - (1 + S + a) * (1 + S + b)) == -a * b)
other = sp.log((1 + S + a) * (1 + T + b)) - sp.log((1 + S + a) * (1 + T)) - sp.log((1 + S) * (1 + T + b)) + sp.log((1 + S) * (1 + T))
check('different heaps: no effect on each other', sp.simplify(sp.expand_log(other, force=True)) == 0)

# 3. critical hits: chance c and bonus X give 1 + cX. Each helps the other, and both count only for the share cX/(1+cX)
crit = sp.log(1 + c * X)
check('crit chance and crit bonus help each other', sp.simplify(sp.diff(crit, c, X) - 1 / (1 + c * X) ** 2) == 0)
check('crit counts for its share', sp.simplify(c * sp.diff(crit, c) - c * X / (1 + c * X)) == 0)

# 4. the best split of a budget between two heaps makes the gain per point equal in both (and it is a best, not a worst)
p, q, r1, r2, lam, Bud = sp.symbols('p q r1 r2 lambda Bud', positive=True)
L = sp.log(1 + S + r1 * p) + sp.log(1 + T + r2 * q) - lam * (p + q - Bud); sol = sp.solve([sp.diff(L, p), sp.diff(L, q), sp.diff(L, lam)], [p, q, lam], dict=True)[0]
check('best split: equal gain per point', sp.simplify((r1 / (1 + S + r1 * p) - r2 / (1 + T + r2 * q)).subs(sol)) == 0)
check('best split is a maximum', sp.diff(sp.log(1 + S + r1 * p), p, 2).is_negative)

# 5. power added up over every point on the way = (n+1) x sum of worths - sum of worth x the turn it is taken at: so "most power all the way" is a known scheduling problem
for n in range(1, 6):
    v = sp.symbols(f'v1:{n + 1}')
    for order in itertools.permutations(range(n)):
        way = sum(sum(v[j] for j in order[:k]) for k in range(1, n + 1)); turn = {j: i + 1 for i, j in enumerate(order)}
        assert sp.expand(way - ((n + 1) * sum(v) - sum(v[j] * turn[j] for j in range(n)))) == 0
check('the way is worth (n+1)V - sum of worth x turn, for every order of up to 5', True)

# 6. two roads side by side, worth a for p points and b for q: the one with more worth per point goes first
check('more per point goes first', sp.expand((a * (p + q) + b * q) - (b * (p + q) + a * p) - (a * q - b * p)) == 0)

# 7. the score f = D / (1 + c (x0/x)^B): damage always counts in full; staying alive counts B times over when you die at once, and not at all once you are safe
f = D / (1 + c * (x0 / x) ** B); el = sp.simplify(x * sp.diff(sp.log(f), x))
check('damage counts in full', sp.simplify(D * sp.diff(sp.log(f), D)) == 1)
check('staying alive counts B x danger/(1+danger)', sp.simplify(el - B * c * (x0 / x) ** B / (1 + c * (x0 / x) ** B)) == 0)
check('safe: only damage counts', sp.limit(f.subs({B: 3}), x, sp.oo) == D and sp.limit(el.subs({B: 3}), x, sp.oo) == 0)
check('dying: staying alive counts B times over', sp.limit(el.subs({B: 3}), x, 0, '+') == 3)

# 8. a straight fight is won when damage x life beats the enemy's: time to kill M/D against time to die E/m
E_, M, m = sp.symbols('E M m', positive=True)
check('a fight is won when D x E > m x M', sp.simplify((E_ / m - M / D) - (D * E_ - m * M) / (m * D)) == 0)

# 9. if the time a level takes is work / damage, 1% more damage there saves 1% of the time spent there
W1, W2, D1, D2 = sp.symbols('W1 W2 D1 D2', positive=True); Tm = W1 / D1 + W2 / D2
check('1% more damage saves 1% of that level', sp.simplify(sp.diff(W1 / (D1 * (1 + e)) + W2 / D2, e).subs(e, 0) + W1 / D1) == 0)

# 10. the rule itself against every order there is: fixed worths on small trees, the whole tree taken. Best road per point first, looked at again after each step
def orders(par):
    n = len(par)
    def go(done, left):
        if not left: yield done; return
        for i in sorted(left):
            if par[i] < 0 or par[i] in done: yield from go(done + [i], left - {i})
    return go([], set(range(n)))
def way(order, v): return sum(sum(v[j] for j in order[:k]) for k in range(1, len(order) + 1))
def roads(par, done):
    kids = {i: [j for j, p_ in enumerate(par) if p_ == i] for i in range(-1, len(par))}; out = []
    def walk(i, path):
        path = path + [i]; out.append(path)
        for j in kids[i]: walk(j, path)
    for i in range(len(par)):
        if i not in done and (par[i] < 0 or par[i] in done): walk(i, [])
    return out
def rule(par, v, one=False):
    done = []
    while len(done) < len(par):
        l = [r for r in roads(par, set(done)) if not one or len(r) == 1]; best = max(l, key=lambda r: (sum(v[i] for i in r) / Fraction(len(r)), -len(r))); done.append(best[0])
    return done
def bunches(par, done):  # every bunch of passives that hangs together and on to what is held: a road, or a road that forks
    n = len(par); out = []
    for k in range(1, n - len(done) + 1):
        for s in itertools.combinations([i for i in range(n) if i not in done], k):
            if all(par[i] < 0 or par[i] in done or par[i] in s for i in s): out.append(s)
    return out
def exact(par, v):
    done = []
    while len(done) < len(par):
        s = max(bunches(par, set(done)), key=lambda s: (sum(v[i] for i in s) / Fraction(len(s)), -len(s))); first = [i for i in s if par[i] < 0 or par[i] in done]
        done.append(max(first, key=lambda i: max((sum(v[j] for j in r) / Fraction(len(r)) for r in roads(par, set(done)) if r[0] == i and set(r) <= set(s)))))
    return done
random.seed(5); road = bunch = short = 0; N = 300; worst = Fraction(1)
for _ in range(N):
    n = random.randint(5, 8); par = [-1] + [random.randrange(-1, i) for i in range(1, n)]; v = [Fraction(random.choice([0, 0, 0, 1, 2, 3, 5, 8, 13]), 1) for _ in range(n)]
    top = max(way(o, v) for o in orders(par)); r = way(rule(par, v), v); road += r == top; worst = min(worst, r / top if top else 1); short += way(rule(par, v, True), v) == top; bunch += way(exact(par, v), v) == top
check(f'best bunch per point first (a road that may fork) finds the best order on {bunch} of {N} small trees', bunch == N)
check(f'best single road per point first: {road} of {N}, at worst {float(worst):.1%} of the best. Looking one step ahead only: {short} of {N}', road >= N - 3)

print('\n'.join('proved  ' + n for n in ok))
