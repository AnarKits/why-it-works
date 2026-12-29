#!/usr/bin/env python3
"""Packs data/support-truth.json (written by tools/game-rules.lua: for every support and a spread of skills, whether Path of Building lets the
one support the other) into site/checks/support-truth.json, the table site/checks/kit.test.js holds our own fit rule to. The big file is removed.
usage: python3 tools/support-truth.py     (right after tools/game-rules.lua)"""
import json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); src = os.path.join(ROOT, 'data', 'support-truth.json')
rows = json.load(open(src))  # [support, skill, 1 or 0]
sup, sk = sorted({r[0] for r in rows}), sorted({r[1] for r in rows})
si, ki = {n: i for i, n in enumerate(sup)}, {n: i for i, n in enumerate(sk)}
json.dump({'supports': sup, 'skills': sk, 'pairs': [[si[r[0]], ki[r[1]], r[2]] for r in rows]}, open(os.path.join(ROOT, 'site', 'checks', 'support-truth.json'), 'w'), separators=(',', ':'))
os.remove(src); print(len(rows), 'pairs')
