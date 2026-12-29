-- Walks one skill's steps in order at one character level and writes how each number is made.
-- usage (from Path of Building's src folder): luajit road.lua <job.json> <level> <out.json>
-- WIW_WORK names the work folder (it holds rocks/ with lua-utf8, see tools/setup-work.sh).
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local file,level,outfile=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local held=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."mana.lua")
local json=require("dkjson")
local f=assert(io.open(file)) local J=assert(json.decode(f:read("*a"))) f:close()
local L=assert(J.levels[tostring(level)],"no such level in the job: "..tostring(level))
if J.measure=="poison" then dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."poison.lua") end -- a second part's Poison put beside the first part's hits
if J.measure=="minion" then dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."minion.lua") end -- Minions counted as an army
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(level) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n")
build.configTab.input.enemyLevel=tonumber(level)
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end
-- a setting one step brings about ("brings": the name of the setting) is off until that step
for _,st in ipairs(J.steps) do if st.brings then assert(J.config and J.config[st.brings],"put the setting in the job's config too: the other tools read it there") build.configTab.input[st.brings]=nil end end
build.configTab:BuildModList()
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local warn={}
local function equip(slot,raw) build.itemsTab:CreateDisplayItemFromRaw(raw) local it=build.itemsTab.displayItem
  if not it then warn[#warn+1]="item not understood: "..slot return end
  build.itemsTab:AddDisplayItem() build.itemsTab.slots[slot]:SetSelItemId(it.id) end
for slot,raw in pairs(L.start or {}) do equip(slot,raw) end
-- the gem's level: the job's, or the highest the character can use
local GL=L.gemLevel
if not GL then for id,g in pairs(build.data.gems) do if g.name==J.skill and not g.grantedEffect.support then for n,lv in pairs(g.grantedEffect.levels or {}) do if (lv.levelRequirement or 0)<=tonumber(level) and n<=20 and (not GL or n>GL) then GL=n end end end end end
assert(GL,"no gem level found for "..J.skill)
if J.part then PART=J.part end
local sup={}
local function skill() wipeTable(build.skillsTab.socketGroupList)
  local t=J.skill.." "..GL.."/0 1" for _,s in ipairs(sup) do t=t.."\n"..s.." 1/0 1" end
  build.skillsTab:PasteSocketGroup(t)
  for _,g in ipairs(J.also or {}) do build.skillsTab:PasteSocketGroup(g) end
  if PART then for _,g in ipairs(build.skillsTab.socketGroupList) do local gi=g.gemList[1] pickPart(gi,PART) break end end
  build.mainSocketGroup=1 refresh() refresh() end
local TYPES={"Physical","Lightning","Cold","Fire","Chaos"}
local ELEM={Lightning=true,Cold=true,Fire=true}
local function range(s) if type(s)=="number" then return s,s end s=tostring(s)
  local a,b=s:match("([%d%.]+) to ([%d%.]+)") if a then return tonumber(a),tonumber(b) end
  local v=tonumber(s:match("[%d%.]+")) return v,v end
local function mult(s) if not s then return 1 end if type(s)=="number" then return s end return tonumber(tostring(s):match("[%d%.]+")) or 1 end
local srcMap
local function srcName(src) src=tostring(src or "")
  local kind,rest=src:match("^(%a+):(.*)$") if not kind then return src end
  if kind=="Tree" then local n=build.spec.nodes[tonumber(rest)] if n then return n.dn,"passive" end
    -- some passives carry their lines under another number (a class's own version of the node): find the node by its own lines
    if not srcMap then srcMap={} for _,nd in pairs(build.spec.nodes) do if nd.modList then for _,m in ipairs(nd.modList) do if m.source then srcMap[m.source]=nd.dn end end end end end
    return srcMap[src] or src,"passive" end
  if kind=="Skill" then for _,g in pairs(build.data.gems) do if g.grantedEffectId==rest or (g.grantedEffect and g.grantedEffect.id==rest) then return g.name,"gem" end end return rest,"gem" end
  if kind=="Item" then local nm=rest:match("^%d+:(.-),") or rest:match("^%d+:(.*)$") or rest return nm,"item" end
  return src,kind:lower() end
local points,pathsDone=0,{}
local function stage(step)
  local o=build.calcsTab.mainOutput local env=build.calcsTab.calcsEnv local bd=env and env.player.breakdown or {}
  local ms=build.calcsTab.mainEnv.player.mainSkill local cfg=ms.skillCfg
  local r={step=step.id or step.name,name=step.name,kind=step.kind}
  r.dps=o.TotalDPS or 0 r.combined=o.CombinedDPS or 0 r.avgHit=o.AverageHit or 0 r.rate=o.Speed or 0 r.time=(o.Speed and o.Speed>0) and 1/o.Speed or 0
  r.cost=o.ManaCost or 0 r.lifeCost=o.LifeCost or 0 r.spiritCost=o.SpiritCost r.pool=o.Mana or 0 r.regen=o.ManaRegenRecovery or o.ManaRegen or 0
  -- a skill you hold and release takes longer than one plain attack: the draw is part of every shot
  local hold=ms.skillData.hitTimeMultiplier if hold and ms.skillTypes[SkillType.Channel] and r.time>0 then r.hold=hold r.time=r.time*hold r.rate=1/r.time end
  -- one use that strikes many times: the calculator's rate counts strikes, but the Mana is paid once and the time is the whole use
  local strikes=J.perUse and ms.skillData.averageBurstHits if J.perUse and not strikes then warn[#warn+1]="the job counts strikes in a use, and the calculator gives none" end
  if strikes and strikes>1 and r.time>0 then r.strikes=strikes r.time=r.time*strikes r.rate=1/r.time end
  -- one use leaves something that hits by itself at a fixed pace: that pace is the rate, and the Mana is paid once for as long as it lasts
  local tick=ms.skillData.hitTimeOverride if J.ticks and not tick then warn[#warn+1]="the job counts a pace of its own, and the calculator gives none" end
  if J.ticks and tick then r.useTime=(o.Cooldown and swing) or r.time swing=r.useTime r.time=tick r.rate=1/tick r.upFor=o.Duration end
  -- a skill you hold pays Mana every second. Counted as held the whole time, so the Mana never lasts longer than it says
  if r.cost==0 and (o.ManaPerSecondCost or 0)>0 then r.costSecond,r.costSpeed=held(o,ms) r.cost=r.costSecond*r.time end
  local use=r.cost*(r.upFor and 1/r.upFor or r.rate)-r.regen r.lasts=use>0 and r.pool/use or -1
  r.points=points
  r.gemLevel=ms.activeEffect and ms.activeEffect.level or nil
  r.part=ms.activeEffect and ms.activeEffect.statSet and ms.activeEffect.statSet.label or nil
  r.parts={} do local ge=ms.activeEffect and ms.activeEffect.grantedEffect if ge and ge.statSets then for i,ss in ipairs(ge.statSets) do r.parts[i]=ss.label or tostring(i) end end end
  r.life=o.Life or 0 r.es=o.EnergyShield or 0 r.spirit=o.Spirit r.armour=o.Armour or 0 r.evasion=o.Evasion or 0
  r.res={Fire=o.FireResist,Cold=o.ColdResist,Lightning=o.LightningResist,Chaos=o.ChaosResist}
  r.maxHit={} for _,t in ipairs(TYPES) do r.maxHit[t]=o[t.."MaximumHitTaken"] end
  r.bossHit={} for _,t in ipairs(TYPES) do r.bossHit[t]=o[t.."EnemyDamage"] end
  -- an army: the hit, the crits and the pace belong to one Minion, so its own figures are read from here on. Your Life and Mana stay above.
  if J.measure=="minion" then local mn,cn=build.calcsTab.mainEnv.minion,env.minion assert(mn and o.Minion,"the calculator gives this skill no Minion")
    r.army={n=o.ArmyCount,each=o.ArmyEach,cost=o.ArmySpirit,spirit=o.Spirit} if r.army.n<1 then warn[#warn+1]="not enough Spirit for one" end
    o=mn.output bd=cn and cn.breakdown or {} ms=mn.mainSkill cfg=ms.skillCfg r.rate=o.Speed or 0 r.time=r.rate>0 and 1/r.rate or 0 r.dps=o.TotalDPS or 0 end
  r.types={}
  local sumAvg=0
  -- an attack keeps its figures under the hand that swings
  local oh,bh=o,bd if o.MainHand and o.MainHand.AverageHit and (o.MainHand.AverageHit or 0)>0 then oh=o.MainHand bh=bd.MainHand or {} r.attack=true
  elseif o.OffHand and (o.OffHand.AverageHit or 0)>0 then oh=o.OffHand bh=bd.OffHand or {} r.attack=true end -- a skill that hits with the shield
  for _,t in ipairs(TYPES) do local avg=oh[t.."HitAverage"] or 0 if avg>0 then
    local p={type=t,avg=avg,min=oh[t.."Min"],max=oh[t.."Max"],eff=oh[t.."EffMult"] or 1,rows={}}
    for _,row in ipairs(bh[t] and bh[t].damageTypes or {}) do local lo,hi=range(row.base) local tl,th=range(row.total)
      p.rows[#p.rows+1]={source=row.source,lo=lo,hi=hi,inc=mult(row.inc),more=mult(row.more),totalLo=tl,totalHi=th,conv=row.convSrc and tostring(row.convSrc) or nil,convMult=row.convMult and tostring(row.convMult) or nil} end
    do local en=build.calcsTab.mainEnv.enemyDB if en then p.enemyRes=en:Sum("BASE",nil,t.."Resist")+(ELEM[t] and en:Sum("BASE",nil,"ElementalResist") or 0) end
      p.pen=ms.skillModList:Sum("BASE",cfg,t.."Penetration")+(ELEM[t] and ms.skillModList:Sum("BASE",cfg,"ElementalPenetration") or 0) end
    -- a plain type: one row of its own kind whose product gives the calculator's figure
    if #p.rows==1 and p.rows[1].source==t and not p.rows[1].conv then local w=p.rows[1]
      -- "more Maximum Damage" (Heft) raises the top of the hit alone: shown as what it does to the middle of the hit
      local top=ms.skillModList:More(cfg,"Max"..t.."Damage")/ms.skillModList:More(cfg,"Min"..t.."Damage") if top~=1 then local k=(w.lo+w.hi*top)/(w.lo+w.hi) w.more=w.more*k p.top=k end
      local mine=(w.lo+w.hi)/2*w.inc*w.more*p.eff if math.abs(mine-avg)<=avg*0.012+0.5 then p.plain=true p.lo=w.lo p.hi=w.hi p.inc=w.inc p.more=w.more end end
    -- the named pieces behind the multipliers and the increases
    local names={"Damage",t.."Damage"} if ELEM[t] then names[#names+1]="ElementalDamage" end
    p.moreParts={} for _,x in ipairs(ms.skillModList:Tabulate("MORE",cfg,unpack(names))) do if x.value~=0 then local nm,k=srcName(x.mod.source) p.moreParts[#p.moreParts+1]={name=nm,kind=k,value=1+x.value/100,stat=x.mod.name} end end
    if p.top then for _,x in ipairs(ms.skillModList:Tabulate("MORE",cfg,"Max"..t.."Damage")) do local nm,k=srcName(x.mod.source) p.moreParts[#p.moreParts+1]={name=nm,kind=k,value=p.top,stat=x.mod.name} end p.top=nil end
    local inc={} for _,x in ipairs(ms.skillModList:Tabulate("INC",cfg,unpack(names))) do if x.value~=0 then local nm,k=srcName(x.mod.source) inc[#inc+1]={name=nm,kind=k,value=x.value,stat=x.mod.name} end end
    p.incParts=inc
    r.types[#r.types+1]=p sumAvg=sumAvg+avg end end
  r.crit={chance=oh.CritChance or o.CritChance or 0,mult=oh.CritMultiplier or o.CritMultiplier or 1,effect=oh.CritEffect or o.CritEffect or 1}
  r.hitChance=oh.HitChance or o.HitChance or 100 if r.attack and (oh.AccuracyHitChance or o.AccuracyHitChance) then r.hitChance=oh.AccuracyHitChance or o.AccuracyHitChance end
  r.accuracy=oh.Accuracy or o.Accuracy r.repeats=o.Repeats r.dpsMult=o.SkillDPSMultiplier or (ms.skillData and ms.skillData.dpsMultiplier)
  -- does hit x crit x chance to hit x rate give the calculator's number? what is left over is "other"
  local mine=sumAvg*r.crit.effect*(r.hitChance/100)*r.rate*(r.strikes or 1)
  r.sumAvg=sumAvg r.other=(mine>0 and r.dps>0) and r.dps/mine or 1
  -- a job that counts the Poison its hits leave: the strongest one, added to the hits
  if J.measure=="poison" then r.hitDps=r.dps r.poison=o.PoisonDPS or 0 r.poisonLasts=o.PoisonDuration or (o.MainHand and o.MainHand.PoisonDuration) r.poisonMore=o.PoisonMagnitudeEffect or 1 r.poisonAtOnce=o.PoisonStacksMax or (o.MainHand and o.MainHand.PoisonStacksMax) or 1 r.dps=r.dps+r.poison
    if r.poison==0 then warn[#warn+1]="the job counts Poison, and the calculator gives none" end end
  -- a job that measures damage over time: what one enemy takes each second while the debuff is on it. One plain product.
  if J.measure=="dot" then r.types={} r.dps=o.TotalDot or 0 r.rawDps=o.TotalDPS r.duration=o.Duration r.hitChance=100 r.crit={chance=0,mult=1,effect=1} r.dot=true local sum=0
    for _,t in ipairs(TYPES) do local base=ms.skillData[t.."Dot"] or 0 local c=ms["dot"..t.."Cfg"] if base>0 and c then
      local names={"Damage",t.."Damage"} if ELEM[t] then names[#names+1]="ElementalDamage" end
      local inc=1+ms.skillModList:Sum("INC",c,unpack(names))/100 local more=ms.skillModList:More(c,unpack(names))
      local dm=ms.skillModList:Sum("BASE",c,"DotMultiplier",t.."DotMultiplier")
      local p={type=t,plain=true,lo=base,hi=base,inc=inc,more=more*(1+dm/100),eff=o[t.."DotEffMult"] or 1,rows={},incParts={},moreParts={}} p.avg=base*p.inc*p.more*p.eff
      local en=build.calcsTab.mainEnv.enemyDB p.enemyRes=en and en:Sum("BASE",nil,t.."Resist")+(ELEM[t] and en:Sum("BASE",nil,"ElementalResist") or 0)
      for _,x in ipairs(ms.skillModList:Tabulate("INC",c,unpack(names))) do if x.value~=0 then local nm,k=srcName(x.mod.source) p.incParts[#p.incParts+1]={name=nm,kind=k,value=x.value,stat=x.mod.name} end end
      for _,x in ipairs(ms.skillModList:Tabulate("MORE",c,unpack(names))) do if x.value~=0 then local nm,k=srcName(x.mod.source) p.moreParts[#p.moreParts+1]={name=nm,kind=k,value=1+x.value/100,stat=x.mod.name} end end
    if p.top then for _,x in ipairs(ms.skillModList:Tabulate("MORE",cfg,"Max"..t.."Damage")) do local nm,k=srcName(x.mod.source) p.moreParts[#p.moreParts+1]={name=nm,kind=k,value=p.top,stat=x.mod.name} end p.top=nil end
      if dm~=0 then warn[#warn+1]="a damage over time multiplier has no line of its own: "..dm end
      r.types[#r.types+1]=p sum=sum+p.avg end end
    r.sumAvg=sum r.other=sum>0 and r.dps/sum or 1
    -- it is cast again only when it runs out, so that is how often the Mana is paid
    local every=math.max(r.duration or 0,r.time) local net=every>0 and r.cost/every-r.regen or 0 r.lasts=net>0 and r.pool/net or -1 end
  if r.army then r.dps=r.army.each*r.army.n end
  local sp={} for _,x in ipairs(ms.skillModList:Tabulate("INC",cfg,"Speed")) do if x.value~=0 then local nm,k=srcName(x.mod.source) sp[#sp+1]={name=nm,kind=k,value=x.value} end end
  for _,x in ipairs(ms.skillModList:Tabulate("MORE",cfg,"Speed")) do if x.value~=0 then local nm,k=srcName(x.mod.source) sp[#sp+1]={name=nm,kind=k,value=x.value,more=true} end end
  r.speedParts=sp
  local mo=o.Minion if mo and not r.army then r.minion={avgHit=mo.AverageHit,rate=mo.Speed,dps=mo.TotalDPS,combined=mo.CombinedDPS,life=mo.Life} end
  if J.probe then local ks={} for k,v in pairs(o) do if type(v)=="number" and (k:match("MaximumHit") or k:match("EHP") or k:match("Enemy") or k:match("Resist") or k:match("Taken") or k:match("DPS") or k:match("Dot")) and v~=0 then ks[#ks+1]=k.."="..string.format("%.4g",v) end end table.sort(ks) r.probe=ks end
  return r end
local rows={} local tree={steps={}}
skill() local first=true
for i,st in ipairs(J.steps) do
  if st.brings then build.configTab.input[st.brings]=J.config[st.brings] build.configTab:BuildModList() end
  if st.kind=="item" and st.late and not L.items[st.key or st.slot] then -- a unique that asks for a higher level than this one: it joins later
  elseif st.kind=="item" then for _,slot in ipairs(type(st.slot)=="table" and st.slot or {st.slot}) do equip(slot,assert(L.items[st.key or slot],"the job has no item "..tostring(st.key or slot).." at level "..level)) end skill()
  elseif st.kind=="support" then sup[#sup+1]=st.name skill()
  elseif st.kind=="passive" then local best for id,nd in pairs(build.spec.nodes) do if nd.dn==st.name and (nd.type=="Notable" or nd.type=="Keystone") and nd.path and not nd.ascendancyName then best=nd end end
    if best then local ids={} for _,p in ipairs(best.path) do ids[#ids+1]=p.id end points=points+#best.path tree.steps[#tree.steps+1]={step=st.id or st.name,name=st.name,path=ids,lines=best.sd}
      build.spec:AllocNode(best) refresh() refresh() else warn[#warn+1]="no passive called "..st.name end
  elseif st.kind=="unique" then local found -- a unique item from the calculator's own list, at its middle rolls
    for _,it in pairs(main.uniqueDB.list) do if (it.title or it.name)==st.name then found=it end end
    if found then local raw=found.raw or (found.BuildRaw and found:BuildRaw()) equip(st.slot,raw) skill() else warn[#warn+1]="no unique item called "..st.name end
  elseif st.kind=="partner" and st.group then J.also=J.also or {} J.also[#J.also+1]=st.group:gsub("{gem}",tostring(GL)) skill() -- a second skill the calculator counts, such as a curse
  elseif st.kind=="partner" or st.kind=="note" then -- changes no number
  else warn[#warn+1]="unknown kind of step: "..tostring(st.kind) end
  rows[#rows+1]=stage(st) end
local out={id=J.id,skill=J.skill,class=J.class,level=tonumber(level),gemLevel=GL,rows=rows,warn=warn,treeSteps=tree.steps,
  pob=(launch and launch.versionNumber) or nil}
for id,n in pairs(build.spec.nodes) do if n.type=="ClassStart" and n.alloc then out.startNode=n.id end end
-- passives that read differently for this class (the tree holds one version; a class can have its own)
local cn={} for id,n in pairs(build.spec.nodes) do local b=build.spec.tree.nodes[id] if b and n.dn and (rawget(n,"dn")~=nil or b.dn~=n.dn) and b.dn~=n.dn then cn[#cn+1]={id=id,n=n.dn,sd=n.sd} end end
out.classNodes=cn
-- Path of Building's stand-in for what an enemy hits for at this level (ConfigOptions.lua): monster damage x 1.5 x a share
do local md=data.monsterDamageTable[tonumber(level)] out.enemy={level=tonumber(level),monsterDamage=md,
  ordinary=md and round(md*1.5*data.misc.normalEnemyDPSMult),boss=md and round(md*1.5*data.misc.stdBossDPSMult),pinnacle=md and round(md*1.5*data.misc.pinnacleBossDPSMult),
  bossShare=data.misc.stdBossDPSMult,pinnacleShare=data.misc.pinnacleBossDPSMult} end
-- what the finished steps ask for in Strength, Dexterity and Intelligence, what the character has, and how many small passives
-- on the way let you choose any one of the three (the calculator takes Strength on each until told otherwise)
do local o,picks=build.calcsTab.mainOutput,0 for _,n in pairs(build.spec.allocNodes) do if n.isAttribute then picks=picks+1
    assert(table.concat(n.sd or {}," ")=="+5 to Strength","a passive with a choice reads otherwise: "..table.concat(n.sd or {}," ")) end end
  out.asks={need={Str=o.ReqStr,Dex=o.ReqDex,Int=o.ReqInt},have={Str=o.Str,Dex=o.Dex,Int=o.Int},picks=picks} end
local fo=assert(io.open(outfile,"w")) fo:write(json.encode(out)) fo:close()
say(string.format("level %s: %d rows, last %.0f a second, %d warnings",tostring(level),#rows,rows[#rows] and rows[#rows].dps or 0,#warn)) for _,w in ipairs(warn) do say("  ! "..w) end
