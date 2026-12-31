import json,sys,glob
d={}
for f in sys.argv[1:]: d.update(json.load(open(f)))
print(len(d),'skills; points',sorted(set(v['points'] for v in d.values())))
for k in ['grow','mend','line','step']:
    e=[(v['bestEnd']-v[k][0],s) for s,v in d.items() if v[k]]; w=[(v[k][1]/v['bestWay'] if v['bestWay']>0 else 1,s) for s,v in d.items() if v[k]]
    print(f"{k:5} n={len(e)}  end: best in {sum(x<0.0015 for x,_ in e)}, mean short {sum(x for x,_ in e)/len(e):.3f}, worst {max(e)[0]:.3f} ({max(e)[1]})   way: best in {sum(x>0.9985 for x,_ in w)}, mean {sum(x for x,_ in w)/len(w):.1%}, worst {min(w)[0]:.1%} ({min(w)[1]})")
