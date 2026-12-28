-- Ranks what helps one skill most: supports first, then passives for each point, then unique items.
-- A person reads the ranking and writes the steps into jobs/<id>.json. usage (from Path of Building's src folder): luajit rank.lua job.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local file=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local json=require("dkjson") local f=assert(io.open(file)) local J=assert(json.decode(f:read("*a"))) f:close()
local t0=os.clock()
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=J.level build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(J.mods or {},"\n")
build.configTab.input.enemyLevel=J.level
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end
build.configTab:BuildModList()
local function make(raw) build.itemsTab:CreateDisplayItemFromRaw(raw) local it=build.itemsTab.displayItem return it end
for slot,raw in pairs(J.items or {}) do local it=make(raw) if not it then say("! item not understood "..slot) else build.itemsTab:AddDisplayItem() build.itemsTab.slots[slot]:SetSelItemId(it.id) end end
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local group
local function skill(sup) wipeTable(build.skillsTab.socketGroupList) local t=J.skill.." "..J.gemLevel.."/0 1" for _,s in ipairs(sup) do t=t.."\n"..s.." 1/0 1" end build.skillsTab:PasteSocketGroup(t)
  for _,g in ipairs(J.also or {}) do build.skillsTab:PasteSocketGroup(g) end
  if J.part then local gi=build.skillsTab.socketGroupList[1].gemList[1] local ge=gi.grantedEffect or (gi.gemData and gi.gemData.grantedEffect) gi.statSet=gi.statSet or {} gi.statSet.index=J.part gi.statSetCalcs=gi.statSetCalcs or {} gi.statSetCalcs.index=J.part if ge then gi.statSet[ge.id]=J.part gi.statSetCalcs[ge.id]=J.part end end
  build.mainSocketGroup=1 refresh() refresh() end
local KEY=J.key or "TotalDPS"
local BAN={} for _,b in ipairs(J.ban or {}) do BAN[b]=true end
local function dry(o) local use=(o.ManaCost or 0)*(o.Speed or 0)-(o.ManaRegenRecovery or 0) return use>0 and (o.Mana or 0)/use or 9999 end
local function num() local o=build.calcsTab.mainOutput return o[KEY] or 0,o end
skill({}) local base,o0=num()
say(string.format("BARE %s=%.1f hit=%.1f speed=%.3f mana=%s crit=%.1f",KEY,base,o0.AverageHit or 0,o0.Speed or 0,tostring(o0.ManaCost),o0.CritChance or 0))
local as=build.calcsTab.mainEnv.player.mainSkill
-- supports that fit, small and ordinary ones only (no lineage supports)
local cand={}
for id,g in pairs(build.data.gems) do local e=g.grantedEffect if e and e.support and not e.isLineage and not (g.tags and g.tags.lineage) and not (g.tagString or ""):match("Lineage") and calcLib.canGrantedEffectSupportActiveSkill(e,as) then cand[#cand+1]={n=g.name,tier=g.Tier or 0,lineage=e.isLineage,fam=g.gemFamily,g=g} end end
say("SUPPORTS THAT FIT "..#cand)
local chosen,fams={},{} local cur=base
local all={}
if J.given then chosen=J.given end
for slot=1,(J.given and 0 or J.sockets or 5) do local best
  for _,c in ipairs(cand) do if (c.tier or 0)<=J.supportTier and (c.tier or 0)>=(J.minTier or 1) and not BAN[c.n] and not fams[c.fam or c.n] then
    local try={unpack(chosen)} try[#try+1]=c.n skill(try) local v,o=num() if slot==1 then all[#all+1]={c.n,c.tier,v/base-1,o.ManaCost} end
    if v>cur*1.005 and (not best or v>best.v) then best={v=v,c=c,m=o.ManaCost,s=o.Speed,h=o.AverageHit} end end end
  if not best then say("no further support helps") break end
  chosen[#chosen+1]=best.c.n fams[best.c.fam or best.c.n]=true
  say(string.format("SUPPORT %d %s (tier %s, family %s) %s=%.1f x%.2f mana=%s speed=%.3f hit=%.0f",slot,best.c.n,tostring(best.c.tier),tostring(best.c.fam),KEY,best.v,best.v/cur,tostring(best.m),best.s or 0,best.h or 0)) cur=best.v end
table.sort(all,function(a,b) return a[3]>b[3] end) for i=1,math.min(22,#all) do say(string.format("  alone: %s tier %s %+.0f%% mana %s",all[i][1],tostring(all[i][2]),all[i][3]*100,tostring(all[i][4]))) end
skill(chosen) say(string.format("T %.0fs",os.clock()-t0))
if J.part then for _,g in ipairs(build.skillsTab.socketGroupList) do local gi=g.gemList[1] gi.statSet=gi.statSet or {} gi.statSet.index=J.part gi.statSetCalcs=gi.statSetCalcs or {} gi.statSetCalcs.index=J.part end refresh() refresh() say(string.format("PART %d damage %.1f",J.part,(num()))) end
STEPS={}
for _,nm in ipairs(J.take or {}) do local best for id,n in pairs(build.spec.nodes) do if n.dn==nm and n.type=="Notable" and n.path then best=n end end if best then local before=num() local c=#best.path STEPS[#STEPS+1]={nm,{}} for _,p in ipairs(best.path) do table.insert(STEPS[#STEPS][2],p.id) end build.spec:AllocNode(best) refresh() local v,o=num() say(string.format("TAKE %s %d points damage %.0f x%.2f dry %.1f s cost %s mana, %s life | %s",nm,c,v,v/before,dry(o),tostring(o.ManaCost),tostring(o.LifeCost),table.concat(best.sd or {}," / "))) else say("no "..nm) end end
if J.dumptree then local out={nodes={},steps=STEPS,radii=build.spec.tree.orbitRadii} for id,n in pairs(build.spec.nodes) do if not n.ascendancyName and n.x and n.type~="Mastery" then local l={} for _,m in ipairs(n.linked or {}) do l[#l+1]=m.id end out.nodes[#out.nodes+1]={id=n.id,x=math.floor(n.x),y=math.floor(n.y),t=n.type,n=n.dn,sd=n.sd,a=n.alloc and 1 or 0,g=n.g,o=n.o,gx=n.group and math.floor(n.group.x),gy=n.group and math.floor(n.group.y),l=l} end end local f=io.open(J.dumptree,"w") f:write(json.encode(out)) f:close() say("TREE "..#out.nodes) end
-- passives, best gain for each point
local left=J.points or 0
while left>0 do local calc,b=build.calcsTab:GetMiscCalculator() local bv=b[KEY] or 0 local best
  for id,n in pairs(build.spec.nodes) do if (n.type=="Notable" or (n.type=="Keystone" and J.keystones)) and not n.alloc and not BAN[n.dn] and n.path and #n.path<=math.min(left,J.reach or 7) and not n.ascendancyName then
    local add={} for _,p in ipairs(n.path) do add[p]=true end local ok,o=pcall(calc,{addNodes=add}) if ok and o[KEY] then local g=(o[KEY]-bv)/#n.path if g>0 and (not best or g>best.g) then best={g=g,n=n,v=o[KEY],c=#n.path} end end end end
  if J.taken and J.taken[#J.taken]~="done" then end
  if not best or best.v<bv*1.003 then say("no further passive helps") break end
  build.spec:AllocNode(best.n) left=left-best.c refresh() cur=num() say(string.format("PASSIVE %s, %d points, %s=%.1f x%.2f | %s",best.n.dn,best.c,KEY,cur,cur/bv,table.concat(best.n.sd or {}," / "))) end
do local calc,b=build.calcsTab:GetMiscCalculator() say(string.format("DRY after %.1f s, damage %.0f, penetration/enemy fire res %s cold res %s",dry(b),b[KEY],tostring(build.calcsTab.mainEnv.enemyDB and build.calcsTab.mainEnv.enemyDB:Sum("BASE",nil,"FireResist")),tostring(build.calcsTab.mainEnv.enemyDB and build.calcsTab.mainEnv.enemyDB:Sum("BASE",nil,"ColdResist"))))
 if J.fixmana then local rows={} for id,n in pairs(build.spec.nodes) do if n.type=="Notable" and not n.alloc and n.path and #n.path<=J.fixmana and not n.ascendancyName then local add={} for _,p in ipairs(n.path) do add[p]=true end local ok,o=pcall(calc,{addNodes=add}) if ok then rows[#rows+1]={n.dn,#n.path,dry(o),o[KEY]/b[KEY]-1,table.concat(n.sd or {}," / ")} end end end table.sort(rows,function(x,y) return (x[3]-dry(b))/x[2]>(y[3]-dry(b))/y[2] end) for i=1,math.min(9,#rows) do local r=rows[i] say(string.format("  MANA %s %d points: dry after %.1f s, damage %+.0f%% | %s",r[1],r[2],r[3],r[4]*100,r[5])) end end end
local v,o=num() say(string.format("END %s=%.1f hit=%.0f speed=%.3f crit=%.1f mana cost=%s mana=%s regen=%s life=%s",KEY,v,o.AverageHit or 0,o.Speed or 0,o.CritChance or 0,tostring(o.ManaCost),tostring(o.Mana),tostring(o.ManaRegenRecovery or o.ManaRegen),tostring(o.Life)))
say(string.format("LIFE life=%s regen=%s lifecost=%s es=%s fire=%s cold=%s light=%s chaos=%s armour=%s evasion=%s manaregen=%s casttime=%s",tostring(o.Life),tostring(o.LifeRegenRecovery or o.LifeRegen),tostring(o.LifeCost),tostring(o.EnergyShield),tostring(o.FireResist),tostring(o.ColdResist),tostring(o.LightningResist),tostring(o.ChaosResist),tostring(o.Armour),tostring(o.Evasion),tostring(o.ManaRegenRecovery),tostring(o.Time or o.CastTime)))
do local mo=o.Minion if mo then say(string.format("MINION hit=%s speed=%s dps=%s life=%s combined=%s",tostring(mo.AverageHit),tostring(mo.Speed),tostring(mo.TotalDPS),tostring(mo.Life),tostring(mo.CombinedDPS))) else say("MINION none") end end
-- uniques against the plain item in the same slot
if J.uniques then local calc,b=build.calcsTab:GetMiscCalculator() local bv=b[KEY] or 0 local rows={} local seen=0
  for _,it in pairs(main.uniqueDB.list) do local slot=J.uniques[it.type] or J.uniques[it.base and it.base.type or ""] if slot and it.base then seen=seen+1
    local lv=it.requirements and it.requirements.level or 0 if lv<=J.level then local ok2,o=pcall(calc,{repSlotName=slot,repItem=it}) if ok2 and o[KEY] then rows[#rows+1]={it.title or it.name,it.type,o[KEY]/bv-1,lv} end end end end
  table.sort(rows,function(x,y) return x[3]>y[3] end) say("UNIQUES TRIED "..#rows.." of "..seen) for i=1,math.min(16,#rows) do say(string.format("  %s (%s, level %d) %+.0f%%",rows[i][1],rows[i][2],rows[i][4],rows[i][3]*100)) end end
say(string.format("T %.0fs",os.clock()-t0))
