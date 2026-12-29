"""Which weapons each skill can be used with, from Path of Building's own list, for the skills our builds name.
Writes data/weapon-types.json; make-pages.py stops if a build names a skill none of its weapons can use.
usage: WIW_WORK=<work folder> python3 tools/weapon-types.py     (after adding a build or a skill to one)"""
import glob, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
names = {x['name'] for b in json.load(open(ROOT + '/content/builds/builds.json'))['builds'] for x in b['parts']}
out = {}
for f in glob.glob(os.environ['WIW_WORK'] + '/pob/src/src/Data/Skills/*.lua'):
    for m in re.finditer(r'\nskills\["([^"]+)"\] = \{(.*?)(?=\nskills\[|\Z)', open(f, errors='replace').read(), re.S):
        n = re.search(r'\n\tname = "([^"]*)"', m[2]); w = re.search(r'weaponTypes = \{(.*?)\n\t\}', m[2], re.S)
        if n and w and n[1] in names: out.setdefault(n[1], set()).update(re.findall(r'\["([^"]+)"\] = true', w[1]))
json.dump({k: sorted(v) for k, v in sorted(out.items())}, open(ROOT + '/data/weapon-types.json', 'w'), indent=1)
print(len(out), 'skills need a weapon')
