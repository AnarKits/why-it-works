-- What each passive of one ascendancy adds to a worked skill's damage, after the skill's finished steps, taken alone with
-- the passives on the way to it. A line the calculator does not read is written down with the passive.
-- Ancestral Empowerment: Path of Building works out what it is worth (AncestralEmpowermentDamageEffect) but its damage total
-- never picks the figure up, so it is multiplied in here, and only while the total still leaves it out.
-- usage (from Path of Building's src folder): luajit ascendancy.lua job.json sums.json out.json ascendancies.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,sumf,outf,ascf=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J,SUM=read(jobf),read(sumf) local A=assert(read(ascf)[J.id],"not in ascendancies.json: "..J.id) local ASC=A.ascendancy local lv="65" local L=J.levels[lv] local LAST=SUM.levels[lv].rows[#SUM.levels[lv].rows]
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
local function lasts(o) local use=(o.ManaCost or 0)*(o.Speed or 0)/strikes()-(o.ManaRegenRecovery or 0) return use>0 and (o.Mana or 0)/use or -1 end
local id for k,c in pairs(build.spec.curClass.classes) do if c.name==ASC then id=k end end
if not id then say(J.id..": "..J.class.." has no ascendancy "..tostring(ASC)) os.exit(1) end
build.spec:SelectAscendClass(id) refresh() refresh()
local calc2,a0=build.calcsTab:GetMiscCalculator() local base=a0[KEY] or 0
if math.abs(base-bv)>bv*0.001 then say(J.id..": choosing the ascendancy alone moved the damage") os.exit(1) end
local function boost(o,w) local b=o.AncestralEmpowermentDamageEffect or 1 if b~=1 and (o[KEY] or 0)>(w[KEY] or 0)*1.001 then say(J.id..": the damage total now counts Ancestral Empowerment: take boost() out") os.exit(1) end return b end
local rows,ways={},{}
local function try(calcN,when) for _,n in pairs(build.spec.nodes) do local w0=(A.with or {})[n.dn] or false if n.ascendancyName==ASC and (w0==when or not when) and n.type=="Notable" and n.path and not n.alloc then
  local add,way,points={}, {},0
  -- a point is spent as Path of Building spends it (Classes/PassiveSpec.lua): nothing for the start, a free passive or one option of a choice
  for _,p in ipairs(n.path) do if not p.alloc then add[p]=true if not (p.type=="AscendClassStart" or p.isFreeAllocate~=nil or p.isMultipleChoiceOption) then points=points+1 end if p~=n then way[p]=true end end end
  local o=calcN({addNodes=add}) if not when then ways[n]=next(way) and calcN({addNodes=way}) or a0 end local w=ways[n]
  if w0==when then   rows[#rows+1]={name=n.dn,points=points,dps=(o[KEY] or 0)*boost(o,w),way=w[KEY] or 0,life=o.Life,es=o.EnergyShield,lasts=lasts(o),lines=n.sd,with=when or nil} end end end end
try(calc2,false)
-- a passive whose worth hangs on something the player keeps up: that is switched on for this passive alone
for _,w in pairs(A.with or {}) do for k,v in pairs(w.config) do build.configTab.input[k]=v end build.configTab:BuildModList() refresh() refresh()
  try((build.calcsTab:GetMiscCalculator()),w)
  for k in pairs(w.config) do build.configTab.input[k]=nil end build.configTab:BuildModList() refresh() refresh() end
table.sort(rows,function(a,b) if a.dps~=b.dps then return a.dps>b.dps end return a.name<b.name end)
local f=assert(io.open(outf,"w")) f:write(json.encode({id=J.id,ascendancy=ASC,level=65,plain=base,lasts=lasts(a0),life=a0.Life,es=a0.EnergyShield,rows=rows})) f:close()
say(string.format("%s, %s: %d passives",J.id,ASC,#rows)) for _,r in ipairs(rows) do say(string.format("  %-28s %d pts  %+.1f%% (way %+.1f%%) lasts %.0f",r.name,r.points,(r.dps/base-1)*100,(r.way/base-1)*100,r.lasts)) end
