import json,glob,sys,math
d={}; [d.update(json.load(open(f))) for f in sys.argv[1:]]
print(len(d))
for l in ['12','20','31','45','57','64']:
    e=[v[l][0]-v[l][4] for v in d.values()]; w=[v[l][1]-v[l][5] for v in d.values()]
    print(l,'end %+.3f (better %d, worse %d, min %+.2f)   way %+.3f (better %d, worse %d, min %+.2f)   damage x%.3f alive x%.3f'%(sum(e)/len(e),sum(x>0.01 for x in e),sum(x<-0.01 for x in e),min(e),sum(w)/len(w),sum(x>0.01 for x in w),sum(x<-0.01 for x in w),min(w),math.exp(sum(math.log(v[l][2]/v[l][6]) for v in d.values())/len(d)),math.exp(sum(math.log(v[l][3]/v[l][7]) for v in d.values())/len(d))))
tot=[(sum(v[l][1]-v[l][5] for l in v)/6,s) for s,v in d.items()]; print('whole way: mean %+.3f'%(sum(x for x,_ in tot)/len(tot)), sorted(tot)[:4], sorted(tot)[-4:])
