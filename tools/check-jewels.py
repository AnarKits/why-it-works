#!/usr/bin/env python3
"""Checks Path of Building's jewel lines against an export of the game's own files: what each says, its numbers, and which jewel it comes on.

  python3 -I tools/check-jewels.py <Path of Building's src folder> <RePoE's mods.json>

It only reads and reports. Nothing from the export is copied in. Run it after a patch, before trusting what the calculator says to look for.
"""
import json, os, re, sys

TAGS = ('strjewel', 'dexjewel', 'intjewel', 'str_radius_jewel', 'dex_radius_jewel', 'int_radius_jewel')
LINE = re.compile(r'\s*\["(\w+)"\] = \{ type = "(\w+)", affix = "[^"]*", (.*?), statOrder.*?weightKey = \{([^}]*)\}, weightVal = \{([^}]*)\}')
numbers = lambda t: sorted(abs(float(n)) for n in re.findall(r'\d+(?:\.\d+)?', t))
shown = lambda t: re.sub(r'\[(?:[^\]|]*\|)?([^\]]*)\]', r'\1', t or '')


def main(pob, export):
    game, ours, wrong = json.load(open(export)), {}, []
    for line in open(os.path.join(pob, 'Data', 'ModJewel.lua')):
        m = LINE.match(line)
        if m:
            keys, weights = ([x.strip().strip('"') for x in m[i].split(',') if x.strip()] for i in (4, 5))
            ours[m[1]] = (m[2], m[3], {k for k, w in zip(keys, weights) if int(w) and k in TAGS})
    if len(ours) < 300:
        sys.exit(f'only {len(ours)} lines read: the file has changed shape')
    for name, (kind, text, on) in ours.items():
        theirs = game.get(name)
        if not theirs:
            if on: wrong.append(f'{name}: not in the export')
            continue
        there = {w['tag'] for w in theirs['spawn_weights'] if w['weight'] > 0 and w['tag'] in TAGS}
        if there != on: wrong.append(f'{name}: comes on {sorted(on)}, the export says {sorted(there)}')
        if on and numbers(text) != numbers(shown(theirs.get('text'))): wrong.append(f'{name}: {text} against {shown(theirs.get("text"))}')
        if on and theirs['generation_type'] != kind.lower(): wrong.append(f'{name}: {kind} against {theirs["generation_type"]}')
    for name, x in game.items():
        if x['domain'] == 'misc' and x['generation_type'] in ('prefix', 'suffix') and name not in ours and any(w['weight'] > 0 and w['tag'] in TAGS for w in x['spawn_weights']):
            wrong.append(f'{name}: only in the export')
    print('\n'.join(wrong + [f'{len(ours)} lines checked, {len(wrong)} to look at']))
    return 1 if wrong else 0


if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:]))
