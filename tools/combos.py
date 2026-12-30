#!/usr/bin/env python3
"""The chart of skills that work together: data/combos.csv, one row for each thing that gives a state or uses it. Change the chart, then run this.

usage: python3 tools/combos.py                        reads the chart, and writes tools/sums/combos-data.lua (for the engine)
       python3 tools/combos.py --check <data folder>  holds every row against the game's data: Path of Building's src folder, or a folder with RePoE's
                                                      skills.json for PoE2 in it (repoe-fork.github.io/poe2; read to check, never copied in). Says which rows a patch has changed

The columns. state: what is given or used. does: gives (every time), maybe (now and then: shown, never counted), uses, skips (a unique that counts as the state).
how, for what uses it: more (a line of the skill's own, named in "value"), add (the hit in "part" lands as well), instead (the hit in "part" lands in its place),
vines (Entangle: "value" is hits a second without the state and with it), cycle (the two are used in turn: "value" is the other skill. Viper Strike and Viper's Bite, so no Poison meets the limit), switch (one of Path of Building's own settings, named in "value"), note (known, and not counted).
when: what else has to happen. words: for the page. watch: where the game's data says so, "id:stat=value", "id:description~words" or "id:text~words".
"""
import csv, glob, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOES, HOW = {'gives', 'maybe', 'uses', 'skips'}, {'more', 'add', 'instead', 'vines', 'cycle', 'switch', 'note'}

def rows():
    out = list(csv.DictReader(open(ROOT + '/data/combos.csv', encoding='utf8')))
    for i, r in enumerate(out):
        at = f'row {i + 2} ({r["name"]})'
        if None in r or None in r.values(): sys.exit(at + ': a comma too many or too few')
        if r['does'] not in DOES or (r['does'] == 'uses') != (r['how'] in HOW) or r['kind'] not in ('skill', 'support', 'unique') or not r['words'] or not r['watch']: sys.exit(at + ': does not read')
        if r['how'] in ('more', 'switch', 'vines', 'cycle') and not r['value'] or r['how'] in ('add', 'instead', 'vines') and not r['part'].isdigit(): sys.exit(at + ': says how, and not what')
    return out

def lua(l):
    q = lambda s: json.dumps(s, ensure_ascii=False)
    row = lambda r: '{' + ','.join(f'{k}={r[k] if k == "part" else q(r[k])}' for k in ('state', 'does', 'name', 'kind', 'how', 'value', 'part', 'when', 'words') if r[k]) + (',id=' + q(r['watch'].split(':')[0]) if r['how'] == 'more' else '') + '}'
    return '-- made by tools/combos.py from data/combos.csv: change the chart, not this\nreturn {\n' + ',\n'.join(map(row, l)) + '}\n'

# what the data says of one skill: its description, its stats, and every line of text about it
def pob(src):
    out = {}; words = {}
    for f in glob.glob(src + '/Data/StatDescriptions/Specific_Skill_Stat_Descriptions/*.lua'): words[os.path.basename(f)[:-4]] = open(f, encoding='utf8', errors='replace').read()
    for f in glob.glob(src + '/Data/Skills/*.lua'):
        for m in re.finditer(r'^skills\["(\w+)"\] = \{\n(.*?)^\}', open(f, encoding='utf8', errors='replace').read(), re.S | re.M):
            b = m.group(2); d = re.search(r'description = "(.*?)",\n', b)
            out[m.group(1)] = {'description': d.group(1) if d else '', 'stats': dict(re.findall(r'\{ "([^"]+)", (-?[\d.]+) \}', b)), 'text': b + ' '.join(words.get(s, '') for s in set(re.findall(r'statDescriptionScope = "(\w+)"', b)))}
    return out
def repoe(folder):
    plain = lambda s: re.sub(r'\[(?:[^\]|]*\|)?([^\]|]*)\]', r'\1', s); out = {}
    for k, x in json.load(open(folder + '/' + next(n for n in ('skills.json', 'skills.min.json') if os.path.exists(folder + '/' + n)), encoding='utf8')).items():
        a = x.get('active_skill') or {}; st = {}; text = plain(json.dumps([s.get('static') for s in x.get('stat_sets') or []], ensure_ascii=False))
        for s in x.get('stat_sets') or []:
            for q in (s.get('static') or {}).get('stats') or []:
                if q and 'value' in q: st[q['id']] = str(q['value'])
        out[k] = {'description': plain(a.get('description') or ''), 'stats': st, 'text': text}
    return out

def check(l, folder):
    d = pob(folder) if os.path.isdir(folder + '/Data/Skills') else repoe(folder); bad = 0; items = None
    for r in l:
        m = re.fullmatch(r'(\w+)(?::(\S+?))?(?:=(-?[\d.]+)|~(.*))', r['watch']); k, stat, value, words = m.groups()
        if k == 'item': items = items or json.load(open(ROOT + '/data/unique-items.json')); ok = any(x['n'] == r['name'] and words in x['raw'] for x in items); now = 'not on it'
        elif k not in d: ok = False; now = 'no such skill'
        elif value is not None: now = d[k]['stats'].get(stat); ok = now is not None and float(now) == float(value)
        else: ok = words.lower() in d[k][stat].lower(); now = d[k][stat][:160]
        if not ok: bad += 1; print(f'{r["state"]}, {r["name"]}: wants {r["watch"]}, finds {now}')
    print(len(l), 'rows,', bad, 'to look at'); return bad

if __name__ == '__main__':
    l = rows()
    if '--check' in sys.argv: sys.exit(1 if check(l, sys.argv[sys.argv.index('--check') + 1]) else 0)
    open(ROOT + '/tools/sums/combos-data.lua', 'w', encoding='utf8').write(lua(l)); print(len(l), 'rows')
