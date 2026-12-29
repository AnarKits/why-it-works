#!/usr/bin/env python3
"""Adds to each finished tree what the character has after every stretch of it, all at level 65, and writes the same tree as a
file for the game's own Build Planner (data/planner/<skill>[-tough|-jewel].build).

The file's layout is Grinding Gear Games' own: pathofexile.com/developer/docs/game, "Build Planner", version 1 (Experimental).
usage: WIW_WORK=<work folder> WIW_ARMOUR=1 python3 treewalk.py <skill id> ...      (after run-trees.sh)
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from treeplan import Pob, HERE, ROOT, W

QUEST = [(16, 4), (33, 8), (46, 12), (54, 16), (61, 20), (65, 24)]  # passive points the campaign has given by each level (Path of Building's own table)
ATTR = {1: 'Strength', 2: 'Dexterity', 3: 'Intelligence'}


def level_for(points):
    """The lowest level at which a character has this many passive points."""
    return next(L for L in range(1, 101) if L - 1 + max([q for l, q in QUEST if l <= L], default=0) >= points)


def lua(code):
    out = subprocess.run([W + '/ljsrc/src/luajit', '-e', 'package.path="../runtime/lua/?.lua;"..package.path ' + code], cwd=W + '/pob/src/src', capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def gem_ids():
    g = lua('local j=require("dkjson") local o={} for k,g in pairs(dofile("Data/Gems.lua")) do o[#o+1]={g.name,g.gameId,g.tags and g.tags.support and 1 or 0,g.gemType or ""} end io.write(j.encode(o))')
    return {(n, bool(s)): i for n, i, s, t in sorted(g, key=lambda x: x[1], reverse=True) if t != 'Meta'}


def build_file(page, plan, title, says, ids, gems):
    by = plan.get('by'); ring = set(plan['ring']); done = 0; passives = []
    for way in plan['order']:
        done += len(way)
        for i in way:
            p = {'id': ids[i], 'level_interval': [level_for(done), 100]}
            t = [f"Allocate {ATTR[plan['attributes'][str(i)]]}"] if str(i) in plan['attributes'] else []
            if by and i == by['socket']: t.append(f"The jewel {by['name']} goes here ({by['what']})")
            if i in ring: t.append(f"Needs the jewel {by['name']} ({by['what']})")
            if t: p['additional_text'] = '. '.join(t)
            passives.append(p)
    skills = []
    for s in page.get('sockets') or []:
        g = gems.get((s['skill'], False))
        if not g: continue
        sup = [gems[x['name'], True] for x in s.get('supports') or [] if (x['name'], True) in gems]
        skills.append({'id': g, **({'support_skills': sup} if sup else {})})
    return {'name': title, 'author': 'Why it works', 'description': says, 'passives': passives, 'skills': skills}


def work(sid):
    f = f'{ROOT}/data/sums/tree/{sid}.json'; d = json.load(open(f)); page = json.load(open(f'{ROOT}/data/pages/{sid}.json'))
    pob = Pob(f'{HERE}/jobs/{sid}.json', d['level'], 1)
    if d['far']: pob.one(pob.ps[0], {'cmd': 'distance', 'tenths': 61})
    # turning attribute passives to what the gear asks for can cost a jewel its lead: it stays only if it is still more than 2% ahead
    for p in d['plans']:
        j = p['jewel']
        if j and j['figures']['d'] * j['alive'] <= p['figures']['d'] * p['alive'] * 1.02: p['jewelTried'], p['jewel'] = j, None
    # which attribute the page's own steps were measured with here
    steps = [i for s in json.load(open(f'{ROOT}/data/sums/{sid}.json'))['levels'][str(d['level'])]['treeSteps'] for i in s['path']]
    own = [r['d'] for r in pob.evals([[f'{i}:{c}' if i in ANY else i for i in steps] for c in (1, 2, 3)])]
    c = min(range(3), key=lambda k: abs(own[k] / d['page']['figures']['d'] - 1)); assert abs(own[c] / d['page']['figures']['d'] - 1) < 1e-9, (sid, 'steps')
    d['page']['pick'] = ATTR[c + 1]
    row = json.load(open(f'{ROOT}/data/sums/{sid}.json'))['levels'][str(d['level'])]['rows'][-1]
    pace = lambda r: min(r['speed'], 1 / row['duration']) if row.get('dot') and row.get('duration') else r['speed']
    plans = [('', d['plans'][0]), ('-jewel', d['plans'][0]['jewel']), ('-tough', d['plans'][1])]
    for end, p in plans:
        if not p: continue
        ask = lambda s: [f"{i}:{p['attributes'][str(i)]}" if str(i) in p['attributes'] else i for i in s]
        have, sets = [], []
        for way in p['order']: have = have + way; sets.append(ask(have))
        rs = pob.evals(sets)
        assert abs(rs[-1]['d'] / p['figures']['d'] - 1) < 1e-9, (sid, end)
        p['walk'] = [{'points': len(s), 'level': level_for(len(s)), 'd': r['d'], 'life': r['life'], 'es': r['es'], 'ehp': r['ehp'], 'dry': r['mana'] / max(r['cost'] * pace(r) - r['regen'], 1e-9)} for s, r in zip(sets, rs)]
        what = {'': 'damage and staying alive counted the same', '-tough': 'staying alive counted three times over', '-jewel': 'the tree with one jewel in it'}[end]
        title = f"{page['name']}: {dict([('', 'full tree'), ('-tough', 'sturdier tree'), ('-jewel', 'full tree with ' + (p['by'] or {}).get('name', ''))])[end]}"
        says = (f"{page['class']}. {len(have)} passive points, all you have at level {d['level']}: {what}, in the order to take them. "
                f"{page.get('stand', '')}Worked out with Path of Building, not yet played. " + (f"No ascendancy passives are in it, and one keystone: {keys[0]}." if (keys := [n['name'] for n in T.values() if n.get('isKeystone') and n.get('skill') in have]) else 'No ascendancy passives and no keystones are in it.'))
        assert not re.search(r'[{}<>]', title + says)
        json.dump(build_file(page, p, title, says, IDS, GEMS), open(f'{ROOT}/data/planner/{sid}{end}.build', 'w'), indent=1)
    pob.close(); json.dump(d, open(f, 'w'), separators=(',', ':'))
    print(sid, 'walked', flush=True)


if __name__ == '__main__':
    os.makedirs(ROOT + '/data/planner', exist_ok=True)
    T = json.load(open(W + '/pob/src/src/TreeData/1_0/tree.json'))['nodes']
    IDS = {n['skill']: n['stringId'] for n in T.values() if n.get('stringId') and 'skill' in n}; GEMS = gem_ids()
    ANY = {n['skill'] for n in T.values() if n.get('isAttribute') and 'skill' in n}
    with ThreadPoolExecutor(3) as ex: list(ex.map(work, sys.argv[1:]))
