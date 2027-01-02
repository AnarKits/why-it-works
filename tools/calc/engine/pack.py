#!/usr/bin/env python3
"""Packs Path of Building's engine for the calculator page: the 216 files it reads, our question server, and three cuts, into one gzipped file.

usage: WIW_WORK=<work folder> python3 tools/calc/engine/pack.py      writes site/static/calc/engine.bin   (lua-files.txt lists the files)
       python3 tools/calc/engine/pack.py --ours      only our own scripts are new: Path of Building's files are taken as they stand in engine.bin, so no work folder is needed
The file is: for each file its path's length and its own length (4 bytes each, low byte first), the path, the bytes. Path of Building's own files on disk are not changed.
"""
import gzip, os, struct, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); OURS = '--ours' in sys.argv; S = '' if OURS else os.environ['WIW_WORK'] + '/pob/src/src'
# in the packed copy only: the 64-bit flag sums are done by the runtime, the lists of every unique are not built, and the tree is not drawn
CUTS = [('/pob/src/Data/Global.lua', 'function OR64(', 'OR64=bit.or64 local function _OR64('), ('/pob/src/Data/Global.lua', 'function AND64(', 'AND64=bit.and64 local function _AND64('),
        ('/pob/src/Data/Global.lua', 'function XOR64(', 'XOR64=bit.xor64 local function _XOR64('),
        ('/pob/src/Modules/Main.lua', 'local function loadItemDBs()\n', 'local function loadItemDBs() self.uniqueDB.loading=nil self.rareDB.loading=nil do return end\n'),
        ('/pob/src/Classes/PassiveTreeView.lua', 'function PassiveTreeViewClass:Draw(build, viewPort, inputEvents)\n', 'function PassiveTreeViewClass:Draw(build, viewPort, inputEvents) do return end\n')]
once = lambda s, a, b: s.replace(a, b) if s.count(a) == 1 else (_ for _ in ()).throw(AssertionError((s.count(a), a)))

out = bytearray(); seen = set()
def put(k, b):
    global out
    k = k.encode(); out += struct.pack('<II', len(k), len(b)) + k + b
if OURS:
    d = gzip.open(ROOT + '/site/static/calc/engine.bin').read(); p = 0
    while p < len(d):
        k, n = struct.unpack_from('<II', d, p); q = d[p + 8:p + 8 + k].decode(); p += 8 + k
        if q.startswith('/pob/'): seen.add(q); put(q, d[p:p + n])
        p += n
for p in [] if OURS else open(HERE + '/lua-files.txt').read().split() + ['../manifest.xml']:
    q = os.path.normpath('/pob/src/' + p)
    if q in seen: continue
    seen.add(q); b = open(os.path.join(S, p), encoding='utf8', errors='surrogateescape').read()
    for f, a, c in CUTS:
        if f == q: b = once(b, a, c)
    put(q, b.encode('utf8', 'surrogateescape'))
serve = open(ROOT + '/tools/sums/treeserver.lua').read()
serve = once(serve, 'local function say(x) io.stdout:write(json.encode(x),"\\n") io.stdout:flush() end', 'local function say(x) OUT=json.encode(x) return OUT end')
serve = once(serve, 'for line in io.stdin:lines() do ', 'function ASK(line) OUT=nil ')
serve = once(serve, '  else say({err="?"}) end end', '  else say({err="?"}) end return OUT end')
serve = once(serve, 'local J=read(jobf)', 'local J=json.decode(jobf)')
put('/lua/treeserver.lua', serve.encode()); put('/lua/boot.lua', open(HERE + '/boot.lua', 'rb').read())
for n in ('part', 'poison', 'minion', 'chain', 'level', 'plan', 'combos-data', 'combos', 'gone', 'misread', 'waits-data', 'waits'): put(f'/lua/{n}.lua', open(f'{ROOT}/tools/sums/{n}.lua', 'rb').read())
os.makedirs(ROOT + '/site/static/calc', exist_ok=True); z = gzip.compress(bytes(out), 9, mtime=0); open(ROOT + '/site/static/calc/engine.bin', 'wb').write(z)
print(len(seen), 'files', len(out) >> 20, 'MB', len(z) >> 10, 'KB packed')
