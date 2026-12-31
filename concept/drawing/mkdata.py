import json,re,math
import os
S=os.environ.get('WIW_WORK','.')  # the work folder: holds builder/, council/, sources/
# ---- the sums at each level
STAFF={41:(44,19),52:(51,24),65:(58,29)}; GEM={41:11,52:13,65:14}; GEARMANA={41:150,52:225,65:300}
PTS=[0,0,0,0,0,0,8,15,20,22,27,27]; EX=[0,0,0,0,0,2,2,2,2,2,2,156]
LV={}
for lv in (41,52,65):
    rows=[];cur=None
    for line in open(f'{S}/builder/st-{lv}.out'):
        m=re.match(r'STAGE (\d+) (.*?) \| dps=([\d.]+) hit=([\d.]+) speed=([\d.]+) casttime=([\d.]+) mana=(\d+) .*life=(\d+) manaPool=(\d+) regen=([\d.]+)',line)
        if m:
            n,nm,dps,hit,sp,ct,mana,life,pool,regen=m.groups()
            cur=dict(dps=float(dps),hit=float(hit),sp=float(sp),ct=float(ct),mana=int(mana),life=int(life),pool=int(pool),regen=float(regen),chaos=0); rows.append(cur); continue
        m=re.match(r'\s+Cold \{base=([\d.]+) to ([\d.]+), .*?inc=(false|x [\d.]+), more=(false|x [\d.]+)',line)
        if m: cur['lo']=float(m[1]);cur['hi']=float(m[2]);cur['inc']=1 if m[3]=='false' else float(m[3][2:]);cur['more']=1 if m[4]=='false' else float(m[4][2:]); continue
        m=re.match(r'\s+Cold out: .*avg=([\d.]+) effMult=([\d.]+)',line)
        if m: cur['coldavg']=float(m[1]);cur['eff']=float(m[2]); continue
        m=re.match(r'\s+Chaos out: .*avg=([\d.]+) effMult=([\d.]+)',line)
        if m: cur['chaos']=float(m[1])
    assert len(rows)==12,len(rows)
    out=[]
    for i,r in enumerate(rows):
        # check the sum we will show against the calculator's own figure
        base=(r['lo']+r['hi'])/2; cold=base*r['inc']*r['more']*r['eff']; hit=(cold+r['chaos'])*1.13; dps=hit/r['ct']
        assert abs(dps-r['dps'])/r['dps']<0.004,(lv,i,dps,r['dps'])
        use=r['mana']*r['sp']-r['regen']; dry=r['pool']/use
        out.append([round(r['dps']),round(r['ct'],2),r['mana'],round(dry) if dry<90 else round(dry),PTS[i],EX[i],
                    round(r['lo']),round(r['hi']),round((r['inc']-1)*100),round(r['more'],2),r['eff'],round(r['chaos'])])
    LV[lv]=dict(gem=GEM[lv],more=STAFF[lv][0],cast=STAFF[lv][1],life=rows[-1]['life'],mana=rows[-1]['pool'],gear=GEARMANA[lv],a=out)
    print(lv,[o[0] for o in out],[o[3] for o in out])
# ---- the tree: the part around the path
t=json.load(open(f'{S}/builder/tree-out.json')); N={n['id']:n for n in t['nodes']}; R=t['radii']
steps=t['steps']; ids=[i for s in steps for i in s[1]]
start=[n for n in t['nodes'] if n['t']=='ClassStart' and n['a']][0]
xs=[N[i]['x'] for i in ids]+[start['x']]; ys=[N[i]['y'] for i in ids]+[start['y']]; M=2300
box=(min(xs)-M,min(ys)-M,max(xs)+M,max(ys)+M)
reg=[n for n in t['nodes'] if box[0]<=n['x']<=box[2] and box[1]<=n['y']<=box[3] and n['t']!='OnlyImage' and (n['t']!='ClassStart' or n['a'])]
rid={n['id'] for n in reg}; order={n['id']:k for k,n in enumerate(reg)}
TY={'Normal':0,'Notable':1,'Keystone':2,'Socket':3,'ClassStart':4}
nodes=[[n['x'],n['y'],TY[n['t']],n['n'],'\n'.join(n['sd'] or [])] for n in reg]
edges=[];seen=set()
for n in reg:
    for m in n['l']:
        if m in rid and (m,n['id']) not in seen and m!=n['id']:
            seen.add((n['id'],m)); b=N[m]; arc=0
            if n['g']==b['g'] and n['o']==b['o'] and n['o'] and R[n['o']]:
                cx,cy=n['gx'],n['gy']; cr=(n['x']-cx)*(b['y']-cy)-(n['y']-cy)*(b['x']-cx); arc=R[n['o']]*(1 if cr>0 else -1)
            if n['t']=='ClassStart' or b['t']=='ClassStart': arc=0
            edges.append([order[n['id']],order[m],arc])
path=[[s[0],[order[i] for i in s[1]]] for s in steps]
print('tree',len(nodes),len(edges),box,'start',order[start['id']])
# start links: join the start to the nearest path node of the first step
TREE=dict(n=nodes,e=edges,p=path,s=order[start['id']],box=[box[0],box[1],box[2]-box[0],box[3]-box[1]])
# ---- the game's own words
P=json.load(open(f'{S}/council/pieces.json')); by={}
for x in P: by.setdefault(x['name'],[]).append(x)
def piece(name,kinds):
    for x in by.get(name,[]):
        if x['kind'] in kinds: return x
    raise KeyError(name)
W={}
for nm in ['Elemental Penetration','Concentrated Area','Elemental Focus','Chaos Attunement','Considered Casting','Extraction','Cold Attunement']:
    x=piece(nm,('support',)); W[nm]=['Support gem',x['lines']]
for nm in ['Comet','Living Bomb','Holyflame Link','Skeletal Reaver','Skeletal Sniper','Skeletal Arsonist','Raise Zombie','Wolf Pack','Skeletal Brute']:
    try: x=piece(nm,('skill',))
    except KeyError: print('no skill',nm); continue
    L=[l for l in x['lines'] if not l.startswith('[gem level')]
    l1=[l.replace('[gem level 1] ','') for l in x['lines'] if l.startswith('[gem level 1]')]
    W[nm]=['Skill gem',L[:1]]+([l1] if nm=='Holyflame Link' else [])
for nm in ['Snakepit',"Doedre's Tenure",'Crown of the Victor']:
    x=piece(nm,('unique',)); W[nm]=[f"Unique {x['base']}, level {x['level']}",x['lines']]+([None,1] if nm=='Snakepit' else [])
for nm in ['Elemental Force','Breath of Ice','Potent Incantation','Practiced Signs','Efficient Casting','Raw Power']:
    x=piece(nm,('passive_notable',)); W[nm]=['Notable passive',x['lines']]
# the game's own explanations: Path of Building's, as tools/terms.py writes them (until 31 Dec 2026 this read RePoE's export; the wording is the same)
K=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','content','terms.json')))['terms']
for key,nm in [('Elemental Infusions','Infusion'),('Remnants','Remnant')]:
    W[nm]=['What the game calls '+('an ' if nm[0] in 'AEIOU' else 'a ')+nm,K[key]]
for k,v in W.items(): print(k,'|',v[0],'|',json.dumps(v[1])[:150])
open(f'{S}/concept5/data.js','w').write('const LV='+json.dumps(LV,separators=(',',':'))+';\nconst TREE='+json.dumps(TREE,separators=(',',':'),ensure_ascii=False)+';\nconst WORDS='+json.dumps(W,separators=(',',':'),ensure_ascii=False)+';\n')
import os; print(os.path.getsize(f'{S}/concept5/data.js'))
