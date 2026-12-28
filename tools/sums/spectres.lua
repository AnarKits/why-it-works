-- Every monster you can bind as a Spectre, all on the same character: what one does with each of its skills, and how many your Spirit pays for.
-- No supports and no passives, so that the monsters are compared and not their setups. The skeletons are measured the same way, to have something known beside them.
-- usage (from Path of Building's src folder): luajit spectres.lua ../../jobs/skeletal-sniper.json 65 out.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,lv,outf=... ; arg={} ; local say=print print=function() end
dofile("HeadlessWrapper.lua")
local json=require("dkjson") local f=assert(io.open(jobf)) local J=assert(json.decode(f:read("*a"))) f:close() local L=J.levels[lv]
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(lv) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n") build.configTab.input.enemyLevel=tonumber(lv) build.configTab:BuildModList()
for slot,raw in pairs(L.items or {}) do build.itemsTab:CreateDisplayItemFromRaw(raw) local it=assert(build.itemsTab.displayItem) build.itemsTab:AddDisplayItem() build.itemsTab.slots[slot]:SetSelItemId(it.id) end
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local function measure(name,id)
  wipeTable(build.skillsTab.socketGroupList) local gem
  if id then gem={gemId="Metadata/Items/Gems/SkillGemSummonSpectre",level=L.gemLevel,quality=0,enabled=true,enableGlobal1=true,count=1,statSet={index=1}} local g={label="",enabled=true,gemList={gem}} table.insert(build.skillsTab.socketGroupList,g) build.skillsTab:ProcessSocketGroup(g)
  else build.skillsTab:PasteSocketGroup(name.." "..L.gemLevel.."/0 1") gem=assert(build.skillsTab.socketGroupList[1].gemList[1],name) end build.mainSocketGroup=1
  gem.skillMinion=id gem.skillMinionSkill=1 refresh()
  local env=build.calcsTab.mainEnv local as=env.player.mainSkill local o=env.player.output
  if not as.minion then return nil,"no Minion" end
  local each=as.skillData.SpiritReservedBase or as.minion.minionData.spectreReservation or 0
  local row={id=id,name=as.minion.minionData.name,spirit=each,life=o.Minion and o.Minion.Life,move=as.minion.minionData.baseMovementSpeed,skills={}}
  row.count=each>0 and math.floor(((o.Spirit or 0)-math.max((o.SpiritReserved or 0)-each,0))/each+1e-6) or 0
  for i=1,#as.minion.activeSkillList do gem.skillMinionSkill=i refresh() local e=build.calcsTab.mainEnv local m=e.player.output.Minion local ms=e.minion and e.minion.mainSkill
    if m and ms then local sp=m.Speed or 0 if m.Cooldown and m.Cooldown>0 then sp=math.min(sp>0 and sp or 99,1/m.Cooldown) end
      row.skills[#row.skills+1]={name=ms.activeEffect.grantedEffect.name,key=ms.activeEffect.grantedEffect.id,hit=m.AverageHit,speed=m.Speed,cooldown=m.Cooldown,dps=m.TotalDPS,dot=m.TotalDot,combined=m.CombinedDPS,radius=m.AreaOfEffectRadiusMetres,projectiles=m.ProjectileCount,chains=m.ChainMax,spell=ms.skillTypes[SkillType.Spell] or nil,rate=sp,sustained=m.TotalDPS} end end
  return row end
local out={level=tonumber(lv),gemLevel=L.gemLevel,known={},rows={},bad={}}
for _,n in ipairs({"Skeletal Sniper","Skeletal Storm Mage","Skeletal Brute","Skeletal Arsonist","Skeletal Frost Mage"}) do local ok,r=pcall(measure,n) if ok and r then out.known[#out.known+1]=r else out.bad[#out.bad+1]={n,tostring(r)} end end
local ids={} local sp=dofile("Data/Spectres.lua") for id,m in pairs(build.data.minions) do if m.spectreReservation then ids[#ids+1]=id end end table.sort(ids)
wipeTable(build.spectreList) for i,id in ipairs(ids) do build.spectreList[i]=id end
for _,id in ipairs(ids) do wipeTable(build.spectreList) build.spectreList[1]=id local ok,r=pcall(measure,"Spectre: {0}",id) if ok and r then r.where=build.data.minions[id].spawnLocation out.rows[#out.rows+1]=r else out.bad[#out.bad+1]={id,tostring(r)} end end
out.spirit=build.calcsTab.mainEnv.player.output.Spirit
local w=assert(io.open(outf,"w")) w:write(json.encode(out)) w:close() say(#out.rows.." spectres, "..#out.bad.." not measured, Spirit "..tostring(out.spirit))
