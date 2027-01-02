#!/usr/bin/env python3
"""The chart of uniques that wait for something: data/waits.csv, one row for each line that does nothing until the build does something else. Change the chart, then run this.

usage: python3 tools/waits.py          holds every row against the item's own lines (data/unique-items.json) and writes tools/sums/waits-data.lua, for the engine.
                                       It stops at a row whose words are no longer on the item, which is how a patch that changed one is found.
The columns. name: the unique. state: what the line waits for, one of those in tools/sums/waits.lua, which says what gives each. line: words of the line, as the item has them.
Left out on purpose: lines that wait for how you fight or how hurt you are (Low Life, Full Life, a Heavy Stun, Sprinting, Corpses), since nothing in a build proves those missing.
"""
import csv, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rows = list(csv.DictReader(open(ROOT + '/data/waits.csv', encoding='utf8'))); items = {u['n']: u for u in json.load(open(ROOT + '/data/unique-items.json', encoding='utf8'))}
states = set(re.findall(r'\bG\["([^"]+)"\]=', open(ROOT + '/tools/sums/waits.lua', encoding='utf8').read())); bad = []
for i, r in enumerate(rows):
    if r['name'] not in items or not any(r['line'] in l for l in items[r['name']]['raw'].split('\n')): bad.append(f'row {i + 2}: {r["name"]} has no line with "{r["line"]}"')
    if r['state'] not in states: bad.append(f'row {i + 2}: {r["state"]} is not one of the states in waits.lua')
if bad: raise SystemExit('\n'.join(bad))
q = lambda s: json.dumps(s, ensure_ascii=False)
open(ROOT + '/tools/sums/waits-data.lua', 'w', encoding='utf8').write('-- made by tools/waits.py from data/waits.csv: change the chart, not this\nreturn {\n' + ',\n'.join('{' + ','.join(f'{k}={q(r[k])}' for k in ('name', 'state', 'line')) + '}' for r in rows) + '}\n')
print(len(rows), 'rows')
