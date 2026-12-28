-- What a thing most players of a build use adds to one worked skill, after the skill's finished steps: a second weapon, a
-- passive far off on the tree, a warcry. What is tried, and what is taken as true, is in extras.json:
--   distance: how far off the boss stands, ten to a metre (every other sum has it at two metres)
--   node: a passive, taken with the way to it from the finished steps     copy: the page's own weapon in the other hand as well
--   config: settings of the calculator's own, such as the boss's Armour being broken
--   mods: a line of the game's, written as the calculator reads it        {gem} in one is replaced from "byGem" by the gem's level
-- usage (from Path of Building's src folder): luajit extras.lua job.json sums.json out.json extras.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,sumf,outf,ascf=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J,SUM=read(jobf),read(sumf) local TRIES=assert(read(ascf)[J.id],"not in extras.json: "..J.id) local lv="65" local L=J.levels[lv] local LAST=SUM.levels[lv].rows[#SUM.levels[lv].rows]
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(lv) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n").."\n+140% to all Elemental Resistances" build.configTab.input.enemyLevel=tonumber(lv)
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end build.configTab:BuildModList()
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local warn={}
local function equip(slot,raw) build.itemsTab:CreateDisplayItemFromRaw(raw) local it=build.itemsTab.displayItem
  if not it then warn[#warn+1]="item not understood: "..slot return end
  build.itemsTab:AddDisplayItem() build.itemsTab.slots[slot]:SetSelItemId(it.id) end
for slot,raw in pairs(L.start or {}) do equip(slot,raw) end
for slot,raw in pairs(L.items or {}) do equip(slot,raw) end
local GL=L.gemLevel local t=J.skill.." "..GL.."/0 1" local also={} for _,g in ipairs(J.also or {}) do also[#also+1]=g end
for _,st in ipairs(J.steps) do if st.kind=="support" then t=t.."\n"..st.name.." 1/0 1" elseif st.group then also[#also+1]=(st.group:gsub("{gem}",tostring(GL))) end end
wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(t) for _,g in ipairs(also) do build.skillsTab:PasteSocketGroup(g) end
local PART=J.part if PART then for _,g in ipairs(build.skillsTab.socketGroupList) do local gi=g.gemList[1] pickPart(gi,PART) break end end
build.mainSocketGroup=1 refresh() refresh()
local KEY=J.measure=="dot" and "TotalDot" or J.measure=="poison" and dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."poison.lua") or J.measure=="minion" and dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."minion.lua") or "TotalDPS"
local function dps() return build.calcsTab.mainOutput[KEY] or 0 end
for _,st in ipairs(J.steps) do if st.kind=="passive" then local best for _,n in pairs(build.spec.nodes) do if n.dn==st.name and n.path and not n.alloc and (not best or #n.path<#best.path) then best=n end end
  if best then build.spec:AllocNode(best) refresh() end end end
refresh() local start=dps()
if math.abs(start-LAST.dps)>LAST.dps*0.01 then say(string.format("%s: does not match its page: %.1f here, %.1f there",J.id,start,LAST.dps)) os.exit(1) end
local calc,b0=build.calcsTab:GetMiscCalculator() local bv=b0[KEY] or 0
if math.abs(bv-start)>start*0.01 then say(J.id..": the calculator's two figures differ") os.exit(1) end
-- with several strikes in one use the Mana is paid once, not once a strike
local function strikes() return J.perUse and build.calcsTab.mainEnv.player.mainSkill.skillData.averageBurstHits or 1 end
local held=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."mana.lua")
local function lasts(o) local use=(o.ManaCost or 0)*(o.Speed or 0)/strikes()+held(o,build.calcsTab.mainEnv.player.mainSkill)-(o.ManaRegenRecovery or 0) return use>0 and (o.Mana or 0)/use or -1 end

local rows={}
for _,T in ipairs(TRIES) do
  local points,allocd=0,{}
  if T.node then local best for _,n in pairs(build.spec.nodes) do if n.dn==T.node and n.path and not n.alloc and (not best or #n.path<#best.path) then best=n end end
    assert(best,"no such passive to reach: "..T.node)
    for _,p in ipairs(best.path) do if not p.alloc then points=points+1 allocd[#allocd+1]=p end end build.spec:AllocNode(best) refresh() end
  local way=dps()
  local old=build.configTab.input.customMods
  if T.mods then local m=table.concat(T.mods,"\n") if T.byGem then m=m:gsub("{gem}",tostring(assert(T.byGem[tostring(GL)],"no figure for this gem level"))) end build.configTab.input.customMods=old.."\n"..m build.configTab:BuildModList() end
  if T.copy then equip("Weapon 2",L.items["Weapon 1"]) end
  for k,v in pairs(T.config or {}) do assert(build.configTab.input[k]==nil,"already set: "..k) build.configTab.input[k]=v end if T.config then build.configTab:BuildModList() end
  if T.distance then build.configTab.input.enemyDistance=T.distance build.configTab:BuildModList() end
  refresh() refresh() local o=build.calcsTab.mainOutput
  local free=0 for _,n in pairs(build.spec.allocNodes) do if n.isAttribute then free=free+1 end end
  rows[#rows+1]={id=T.id,name=T.name,points=points,way=way,dps=dps(),lasts=lasts(o),hitChance=(o.MainHand and (o.MainHand.AccuracyHitChance or o.MainHand.HitChance)) or o.HitChance,asks={need={Str=o.ReqStr,Dex=o.ReqDex,Int=o.ReqInt},have={Str=o.Str,Dex=o.Dex,Int=o.Int},picks=free}}
  build.configTab.input.customMods=old build.configTab:BuildModList()
  for k in pairs(T.config or {}) do build.configTab.input[k]=nil end if T.config then build.configTab:BuildModList() end
  if T.distance then build.configTab.input.enemyDistance=nil build.configTab:BuildModList() end
  if T.copy then build.itemsTab.slots["Weapon 2"]:SetSelItemId(0) end
  for i=#allocd,1,-1 do if allocd[i].alloc then build.spec:DeallocNode(allocd[i]) end end refresh() refresh()
  assert(math.abs(dps()-start)<=start*0.001,"the character did not go back to the finished steps after "..T.name) end
assert(#warn==0,table.concat(warn,"; "))
local f=assert(io.open(outf,"w")) f:write(json.encode({id=J.id,level=65,gemLevel=GL,plain=start,lasts=lasts(b0),rows=rows})) f:close()
for _,r in ipairs(rows) do say(string.format("%-14s %-32s %d pts x%.3f (way x%.3f) lasts %.0f",J.id,r.name,r.points,r.dps/start,r.way/start,r.lasts)) end
