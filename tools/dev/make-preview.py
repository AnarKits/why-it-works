#!/usr/bin/env python3
"""Copies the built site (docs/) to a preview folder and adds the one tag the private preview needs to each page.
usage: make-preview.py <docs folder> <out folder>   Prints the file list as JSON for the publish call."""
import json, os, re, shutil, sys
src, out = sys.argv[1], sys.argv[2]
if os.path.exists(out):
    shutil.rmtree(out)
shutil.copytree(src, out)
META = ('<meta name="claude:search" content="A preview of RespeKit, a free website for Path of Exile 2. '
        'Search a skill or a unique item, open a worked page, and read ordered steps with the sum behind every damage number, '
        'a passive tree drawn in dots and lines, and links to the official trade site. Dark, compact, table-built pages. '
        'Also known as a build guide or build planner.">')
files = []
for root, _, names in os.walk(out):
    for n in sorted(names):
        p = os.path.join(root, n)
        rel = os.path.relpath(p, out).replace(os.sep, '/')
        if n == '.nojekyll':
            os.remove(p); continue
        if n.endswith('.html'):
            s = open(p, encoding='utf-8').read()
            if 'claude:search' not in s:
                s, k = re.subn(r'(</title>)', r'\1\n' + META, s, count=1)
                assert k == 1, 'no <title> in ' + rel
                open(p, 'w', encoding='utf-8').write(s)
        files.append({'as': rel, 'path': os.path.abspath(p)})
files.sort(key=lambda f: (f['as'] != 'index.html', f['as']))
print(json.dumps(files))
sys.stderr.write(f"{len(files)} files, {sum(os.path.getsize(f['path']) for f in files)//1024} KB\n")
