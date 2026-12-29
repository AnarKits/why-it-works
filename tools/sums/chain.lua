-- Where a figure comes from: a chain of factors that multiplies out to Path of Building's own figure, each with every line behind it.
-- Each step is the damage after it divided by the damage before it, all damage types together, so the product is the figure by construction;
-- what is CHECKED is that the listed lines give the same step (step.ok), read from the same mod lists with the same conditions.
local TYPES={"Physical","Lightning","Cold","Fire","Chaos"} local M={bad={}} local ELE={Lightning=true,Cold=true,Fire=true}
local function near(a,b,tol) return math.abs((a or 0)-(b or 0))<=(tol or 1e-6)*math.max(1,math.abs(b or 0)) end
-- what gave a line, in words a page can show and tap: {kind, name, id}
function M.source(mod,env) local s=mod.source or "?" local k,rest=s:match("^([^:]+):?(.*)$")
  if k=="Tree" then local id=tonumber(rest:match("^(%d+)")) local n=id and (build.spec.nodes[id] or build.spec.tree.nodes[id]) return {kind="passive",id=id,name=n and n.dn or rest} end
  if k=="Item" then return {kind="item",id=tonumber(rest:match("^(%-?%d+)")),name=rest:match("^%-?%d+:(.*)$") or rest} end
  if k=="Skill" then local e=data.skills[rest] return {kind=e and e.support and "support" or "skill",id=rest,name=e and e.name or rest} end
  return {kind=k=="Config" and "setting" or k=="Custom" and "line" or "other",name=s} end
local function rows(db,ty,cfg,env,...) local by,out={}, {} for _,t in ipairs(db:Tabulate(ty,cfg,...)) do local s=M.source(t.mod,env) local key=s.kind..(s.id or s.name)..t.mod.name if type(t.value)=="number" then
    if by[key] and ty~="MORE" then by[key].v=by[key].v+t.value else s.v=t.value s.stat=t.mod.name if t.mod[1] then local c={} for _,g in ipairs(t.mod) do c[#c+1]=g.var or g.stat or g.type end s.cond=c end by[key]=s out[#out+1]=s end end end
  table.sort(out,function(a,b) if math.abs(a.v)~=math.abs(b.v) then return math.abs(a.v)>math.abs(b.v) end return tostring(a.name)<tostring(b.name) end) return out end
-- the names Path of Building adds up for "gain as extra": of all damage, of one kind, of the elements, of all but Chaos
local function gains(db,cfg,env,has) local of,out={""}, {} for T in pairs(has) do of[#of+1]=T if ELE[T] then of[#of+1]="Elemental" end if T~="Chaos" then of[#of+1]="NonChaos" end end
  local seen={} for _,o in ipairs(of) do if not seen[o] then seen[o]=true for _,to in ipairs(TYPES) do for _,r in ipairs(rows(db,"BASE",cfg,env,o.."DamageGainAs"..to,o.."DamageAs"..to,"Skill"..o.."DamageGainAs"..to)) do out[#out+1]=r end end end end return out end
-- why the enemy takes more or less of one kind: what makes it take more, and its Resistance
local function taken(enemy,T,env,dot) if not enemy then return nil end local n={"DamageTaken",T.."DamageTaken",ELE[T] and "ElementalDamageTaken" or nil} if dot then n[#n+1]="DamageTakenOverTime" n[#n+1]=T.."DamageTakenOverTime" end
  return {inc=rows(enemy,"INC",nil,env,unpack(n)),more=rows(enemy,"MORE",nil,env,unpack(n)),res=T~="Physical" and rows(enemy,"BASE",nil,env,T.."Resist",ELE[T] and "ElementalResist" or nil) or nil} end
-- a skill that hits with the shield brings the shield's own damage
function M.shield(sd,w) if not sd.setOffHandPhysicalMin then return w end local t=setmetatable({},{__index=w}) t.PhysicalMin,t.PhysicalMax=sd.setOffHandPhysicalMin,sd.setOffHandPhysicalMax return t end
-- one actor's skill (you, or your Minion): its hits. "once": one hit of it, whatever its uses a second
function M.hits(env,actor,once) local as=actor.mainSkill local o=actor.output local db=as.skillModList local sd=as.skillData local fl=as.activeEffect.statSet.skillFlags or as.skillFlags
  if not once and (not o.TotalDPS or o.TotalDPS==0) or once and (o.AverageDamage or 0)==0 then return nil end local enemy=actor.enemy and actor.enemy.modDB
  local hands={} if o.MainHand and next(o.MainHand) and o.MainHand.AverageHit then hands[#hands+1]={o=o.MainHand,cfg=as.weapon1Cfg,src=fl.unarmed and data.unarmedWeaponData[env.classId] or actor.weaponData1,n="Weapon 1"} end if o.OffHand and next(o.OffHand) and o.OffHand.AverageHit then hands[#hands+1]={o=o.OffHand,cfg=as.weapon2Cfg,src=M.shield(sd,actor.weaponData2),n="Weapon 2"} end
  local spell=not hands[1] if spell then hands[1]={o=o,cfg=as.skillCfg,src=sd,n="skill"} end
  local both=#hands==2 local share=both and not sd.combinesHitsWhenDualWielding and 0.5 or 1
  local A={own=0,added=0,mult=0,extra=0,inc=0,more=0,all=0,crit=0,enemy=0,hit=0} local has={} local ok={inc=true,more=true} local inc,more={}, {} local types={} local bm=as.activeEffect.grantedEffectLevel.baseMultiplier or sd.baseMultiplier or 1
  for _,h in ipairs(hands) do local x,cfg,c=h.o,h.cfg,(h.o.CritChance or 0)/100 cfg.skillCond=cfg.skillCond or {} local was=cfg.skillCond.CriticalStrike cfg.skillCond.CriticalStrike=false
    for _,T in ipairs(TYPES) do local function mid(a,b) return ((a or 0)+(b or 0))/2*share end
      local own=mid(h.src and h.src[T.."Min"],h.src and h.src[T.."Max"])+mid(h.src and h.src[T.."BonusMin"],h.src and h.src[T.."BonusMax"]) local base=mid(x[T.."MinBase"],x[T.."MaxBase"]) A.own=A.own+own A.mult=A.mult+base if base>0 then has[T]=true end
      local sum=mid(x[T.."SummedMinBase"],x[T.."SummedMaxBase"]) A.extra=A.extra+sum if sum~=0 and x[T.."StoredHitAvg"] then
        local names={"Damage",T.."Damage"} if ELE[T] then names={"Damage",T.."Damage","ElementalDamage"} end
        -- which names count for this type: read as the engine reads them
        local i=1+db:Sum("INC",cfg,unpack(names))/100 local m=db:More(cfg,unpack(names)) local lo,hi=db:More(cfg,"Min"..T.."Damage"),db:More(cfg,"Max"..T.."Damage")
        local all=x.allMult or 1 local a,b=round(x[T.."SummedMinBase"]*i*m*lo),round(x[T.."SummedMaxBase"]*i*m*hi)
        if not near(a*all,x[T.."StoredHitMin"]) or not near(b*all,x[T.."StoredHitMax"]) then ok.more=false M.bad[#M.bad+1]={T,a*all,x[T.."StoredHitMin"],b*all,x[T.."StoredHitMax"],i,m} end
        A.inc=A.inc+sum*i A.more=A.more+x[T.."StoredHitAvg"]/all*share A.all=A.all+x[T.."StoredHitAvg"]*share A.crit=A.crit+x[T.."StoredCombinedAvg"]*share
        types[#types+1]={type=T,hand=both and h.n or nil,base=sum,inc=i,more=m*lo,eff=x[T.."EffMult"]}
        inc[T]=inc[T] or rows(db,"INC",cfg,env,unpack(names)) local mn={unpack(names)} mn[#mn+1]="Min"..T.."Damage" more[T]=more[T] or rows(db,"MORE",cfg,env,unpack(mn))
        local s=0 for _,r in ipairs(db:Tabulate("INC",cfg,unpack(names))) do s=s+r.value end if not near(1+s/100,i) then ok.inc=false end end end
    A.enemy=A.enemy+(x.AverageHit or 0)*share A.hit=A.hit+(x.AverageHit or 0)*(x.HitChance or 100)/100*share cfg.skillCond.CriticalStrike=was end
  local h=hands[1] local rate=o.HitSpeed or o.Speed local base=spell and 1/((sd.castTimeOverride or as.activeEffect.grantedEffect.castTime or 1)) or h.src and h.src.AttackRate or 1
  local sinc,smore=db:Sum("INC",h.cfg,"Speed"),db:More(h.cfg,"Speed")
  local st={} local function step(k,after,extra) local before=st[#st] and st[#st].after local s={k=k,after=after,f=before and before~=0 and after/before or nil} for a,b in pairs(extra or {}) do s[a]=b end st[#st+1]=s end
  step(spell and "skill" or "weapon",A.own) if math.abs(A.mult/bm-A.own)>1e-9 then st[#st+1]={k="added",after=A.mult/bm,plus=A.mult/bm-A.own,rows=rows(db,"BASE",h.cfg,env,"PhysicalMin","LightningMin","ColdMin","FireMin","ChaosMin")} end
  if bm~=1 then step("skillmult",A.mult) end if not near(A.extra,A.mult) then step("extra",A.extra,{rows=gains(db,as.skillCfg,env,has)}) end
  step("inc",A.inc,{by=inc,ok=ok.inc}) step("more",A.more,{by=more,ok=ok.more}) if not near(A.all,A.more) then step("warcries",A.all) end
  step("crit",A.crit,{chance=h.o.CritChance,mult=h.o.CritMultiplier,rows={chance=rows(db,"INC",h.cfg,env,"CritChance"),base=rows(db,"BASE",h.cfg,env,"CritChance"),mult=rows(db,"BASE",h.cfg,env,"CritMultiplier"),multinc=rows(db,"INC",h.cfg,env,"CritMultiplier")}})
  table.sort(types,function(a,b) return a.base*a.inc*a.more>b.base*b.inc*b.more end) step("enemy",A.enemy,{types=types,taken=types[1] and taken(enemy,types[1].type,env)}) step("hitchance",A.hit,{chance=h.o.HitChance})
  if not once then st[#st+1]={k="speed",after=A.hit*rate,f=rate,base=base,inc=sinc,more=smore,rest=rate/(base*(1+sinc/100)*smore),rows={inc=rows(db,"INC",h.cfg,env,"Speed"),more=rows(db,"MORE",h.cfg,env,"Speed")},cooldown=o.Cooldown,reload=sd.reloadTime}
  local left=o.TotalDPS/(A.hit*rate) if math.abs(left-1)>1e-9 then st[#st+1]={k="perUse",after=o.TotalDPS,f=left,dps=o.DpsMultiplier or h.o.DpsMultiplier,quantity=o.QuantityMultiplier} end end
  local p=A.own for i=2,#st do if st[i].plus then p=p+st[i].plus else p=p*(st[i].f or 1) end end
  return {steps=st,product=p,total=once and o.AverageDamage or o.TotalDPS,ok=ok.inc and ok.more,types=types,own=A.own} end
-- damage over time that the skill itself deals (not from its hits)
function M.dot(env,actor) local main,mv,eff=nil,0,1 local as=actor.mainSkill local o=actor.output local db,sd=as.skillModList,as.skillData if not (o.TotalDotInstance and o.TotalDotInstance>0) then return nil end
  local A={0,0,0,0,0} local inc,more={}, {} for _,T in ipairs(TYPES) do local cfg=as["dot"..T.."Cfg"] local v=sd[T.."Dot"] or 0 if v>0 and (o[T.."Dot"] or 0)>0 and cfg then local n={"Damage",T.."Damage",ELE[T] and "ElementalDamage" or nil}
      if sd[T.."DotIfDecay"] then v=v+sd[T.."DotIfDecay"]*(o.DecayBonusUptime or 0) end
      local i=1+db:Sum("INC",cfg,unpack(n))/100 local m=db:More(cfg,unpack(n)) local x=1+(db:Override(cfg,"DotMultiplier") or db:Sum("BASE",cfg,"DotMultiplier")+db:Sum("BASE",cfg,T.."DotMultiplier"))/100
      A[1]=A[1]+v A[2]=A[2]+v*i A[3]=A[3]+v*i*m A[4]=A[4]+v*i*m*x*(o[T.."DotEffMult"] or 1) if v*i*m>mv then main,mv,eff=T,v*i*m,x*(o[T.."DotEffMult"] or 1) end inc[T]=rows(db,"INC",cfg,env,unpack(n)) more[T]=rows(db,"MORE",cfg,env,unpack(n)) end end
  if A[1]==0 then return nil end local total=o.TotalDot and o.TotalDot>0 and o.TotalDot or o.TotalDotInstance
  local st={{k="skill",after=A[1]},{k="inc",after=A[2],f=A[2]/A[1],by=inc},{k="more",after=A[3],f=A[3]/A[2],by=more},{k="enemy",after=A[4],f=A[4]/A[3],types={{type=main,base=1,eff=eff}},taken=taken(actor.enemy and actor.enemy.modDB,main,env,true)}} if not near(total,A[4]) then st[#st+1]={k="stacks",after=total,f=total/A[4],speed=o.Speed,duration=o.Duration} end
  local p=A[1] for i=2,#st do p=p*st[i].f end return {steps=st,product=p,total=total,ok=near(A[4],o.TotalDotInstance,1e-6),burning=o.TotalDot==0 or nil} end
-- what the hits leave behind: each its own sum, off the damage of the hit
local AIL={{"Ignite","TotalIgniteDPS","IgniteDPS","Fire"},{"Poison","TotalPoisonDPS","PoisonDPS"},{"Bleed","TotalBleedDPS","BleedDPS","Physical"},{"BurningGround","BurningGroundDPS"},{"CausticGround","CausticGroundDPS"},{"Decay","DecayDPS"}}
function M.ailments(env,actor) local as=actor.mainSkill local o=actor.output local out={} for _,a in ipairs(AIL) do local v=o[a[2]] or a[3] and o[a[3]] or 0 if v and v>0 then local ac=as[a[1]:lower().."Cfg"] or as.skillCfg
    out[#out+1]={k=a[1],total=v,chance=o[a[1].."Chance"],stacks=o[a[1].."Stacks"],duration=o[a[1].."Duration"],rows=rows(as.skillModList,"INC",ac,env,"AilmentMagnitude",a[1].."Magnitude","Damage",a[1].."Damage")} end end return out end
function M.all(env,once) M.bad={} local r={bad=M.bad,you={hits=M.hits(env,env.player,once),dot=M.dot(env,env.player),ailments=M.ailments(env,env.player)}} local o=env.player.output r.you.total=(o.TotalDPS or 0)+(o.TotalDotDPS or 0)
  local s=(r.you.hits and r.you.hits.product or 0)+(r.you.dot and not r.you.dot.burning and r.you.dot.product or 0) for _,a in ipairs(r.you.ailments) do s=s+a.total end r.you.sum=s
  if env.minion and env.minion.mainSkill and env.minion.output then r.minion={hits=M.hits(env,env.minion),dot=M.dot(env,env.minion),ailments=M.ailments(env,env.minion),name=env.minion.minionData and env.minion.minionData.name} end return r end
return M
