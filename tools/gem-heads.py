#!/usr/bin/env python3
"""
gem-heads.py: what stands at the head of a support gem's tooltip, above its lines: the cost multiplier, the reservation and the cooldown.

Path of Building keeps these apart from a gem's lines (Data/Skills/*.lua, each gem's first level), and words them in
Classes/GemTooltip.lua. This script reads the figures and words them the same way, into content/gem-heads.json, which
make-pages.py puts on each support gem's card, by the gem's id. Nothing here is typed by hand.

    WIW_WORK=<work folder> python3 -I tools/gem-heads.py
"""
import glob
import json
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(os.environ['WIW_WORK'], 'pob', 'src', 'src')


# Gems whose head is not one figure. Vanguard takes the level of the gem it is socketed in, and its cost multiplier falls with that level
# (poe2db.tw shows 110% to 100%, and RePoE's export 110 at the first level and 100 after; both read 1 January 2027). Path of Building holds the first level only, so the card says nothing.
VARIES = {'Vanguard I', 'Vanguard II'}


def num(block, key):
    m = re.search(r'\b' + key + r' = (-?[\d.]+)', block)
    return float(m[1]) if m else None


def head(first):
    """The lines of GemTooltip.lua for a support gem, in its order."""
    out = []
    cost, res, spirit, cool, uses = (num(first, k) for k in ('manaMultiplier', 'reservationMultiplier', 'spiritReservationFlat', 'cooldown', 'storedUses'))
    if cost is not None and res is not None and cost == res:
        out.append('Cost & Reservation Multiplier: %d%%' % (cost + 100))
    elif res is not None:
        out.append('Reservation Multiplier: %d%%' % (res + 100))
    elif cost is not None:
        out.append('Cost Multiplier: %d%%' % (cost + 100))
    if spirit is not None:
        out.append('Additional Reservation: %d Spirit' % spirit)
    if cool is not None:
        out.append('Cooldown Time: %.2f sec' % cool + (' (%d uses)' % uses if uses and uses > 1 else ''))
    return out


def main():
    first, legacy = {}, set()
    for f in sorted(glob.glob(os.path.join(SRC, 'Data', 'Skills', '*.lua'))):
        text = open(f, encoding='utf-8').read()
        for m in re.finditer(r'^skills\["([^"]+)"\] = \{\n(.*?)^\}', text, re.S | re.M):
            if re.search(r'^\tsupport = true,', m[2], re.M):
                lv = re.search(r'^\tlevels = \{\n\t\t\[1\] = \{(.*?)\},\n', m[2], re.S | re.M)
                if re.search(r'^\tlegacy = true,', m[2], re.M):
                    legacy.add(m[1])   # Path of Building's tooltip: "Legacy Gem. Gem only exists in Standard League"
                if lv:   # a support that is part of a skill, not a gem, can lack one: a gem that does is caught below
                    first[m[1]] = lv[1]
    gems = re.findall(r'^\t\["(Metadata/[^"]+)"\] = \{\n(.*?)^\t\},', open(os.path.join(SRC, 'Data', 'Gems.lua'), encoding='utf-8').read(), re.S | re.M)
    out, old = {}, {}
    for key, g in gems:
        if 'gemType = "Support"' not in g:
            continue
        name, fx = re.search(r'name = "([^"]+)"', g)[1], re.search(r'grantedEffectId = "([^"]+)"', g)[1]
        assert fx in first, ('a support gem with no effect', name, fx)
        if fx in legacy:
            old[key] = name
        h = [] if name in VARIES else head(first[fx])
        if h:
            out[key] = h   # by the gem's own id: two gems can share a name
    gone = sorted(n for g in json.load(open(os.path.join(ROOT, 'content', 'gems-gone.json'), encoding='utf8'))['gone'] for n in g['names']) + ['Mana Burst']  # and the one whose own text the game marks as not in use
    open(os.path.join(ROOT, 'tools', 'sums', 'gone.lua'), 'w', encoding='utf8').write('-- made by tools/gem-heads.py from content/gems-gone.json: support gems a player can no longer get (each with its reason in that file), and Mana Burst, which the game marks as not in use\nreturn {' + ','.join('[%s]=true' % json.dumps(n) for n in gone) + '}\n')
    json.dump({'from': "Path of Building's Data/Skills/*.lua (first level) worded as its Classes/GemTooltip.lua words them", 'heads': out, 'legacy': old},
              open(os.path.join(ROOT, 'content', 'gem-heads.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    import collections
    print(len(old), 'legacy gems:', sorted(old.values()))
    print(len(out), 'of', sum(1 for k, g in gems if 'gemType = "Support"' in g), 'support gems have a head;', dict(collections.Counter(l.split(':')[0] for h in out.values() for l in h)))


main()
