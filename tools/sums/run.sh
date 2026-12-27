#!/bin/sh
# Runs every job in tools/sums/jobs through Path of Building and writes data/sums/<id>.json.
# usage: WIW_WORK=<work folder> tools/sums/run.sh [id ...]      (see tools/setup-work.sh)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
: "${WIW_WORK:?set WIW_WORK to the work folder made by tools/setup-work.sh}"
mkdir -p "$WIW_WORK/out" "$ROOT/data/sums"
ids="$*"; [ -n "$ids" ] || ids=$(ls "$HERE/jobs" | sed 's/\.json$//')
cd "$WIW_WORK/pob/src/src"
for id in $ids; do
  for lv in $(python3 -c "import json,sys;print(' '.join(json.load(open(sys.argv[1]))['levels'].keys()))" "$HERE/jobs/$id.json"); do
    WIW_WORK="$WIW_WORK" timeout 170 "$WIW_WORK/ljsrc/src/luajit" "$HERE/road.lua" "$HERE/jobs/$id.json" "$lv" "$WIW_WORK/out/$id-$lv.json"
  done
  python3 - "$id" "$WIW_WORK/out" "$ROOT/data/sums/$id.json" "$HERE/jobs/$id.json" <<'PY'
import json,sys,subprocess,os
id,out,dst,job=sys.argv[1:5]; J=json.load(open(job)); lv={}
for L in J['levels']: lv[L]=json.load(open(f'{out}/{id}-{L}.json'))
pob=os.environ.get('WIW_WORK','.')+'/pob/src'
def git(*a):
    try: return subprocess.check_output(['git','-C',pob]+list(a),text=True).strip()
    except Exception: return ''
json.dump({'id':id,'skill':J['skill'],'class':J['class'],'pob':{'commit':git('rev-parse','HEAD'),'date':git('log','-1','--format=%cs')},'levels':lv},open(dst,'w'),separators=(',',':'))
print('wrote',dst)
PY
done
