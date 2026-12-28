-- Tries every unique item a character of one level (65, 52 or 41) can wear on one worked skill, after the skill's finished steps, and writes
-- what each does to the damage. Items sit at their middle rolls. Every item is tried twice, the
-- second time with every hit landing, because the steps count no Accuracy from gear.
-- The character has the usual 75% to Fire, Cold and Lightning Resistance: some items pay only when yours is far lower. A line the calculator does not read is written down with the item.
-- usage (from Path of Building's src folder): luajit uniques.lua job.json sums.json out.json [level, 65 if left out]
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,sumf,outf,level=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J,SUM=read(jobf),read(sumf) local lv=level or "65" local L=J.levels[lv] local LV=lv local LAST=SUM.levels[lv].rows[#SUM.levels[lv].rows]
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
local SLOTS={"Weapon 1","Weapon 2","Helmet","Body Armour","Gloves","Boots","Belt","Amulet","Ring 1"}
local held=build.itemsTab.items[build.itemsTab.slots["Weapon 1"].selItemId]
-- a weapon of another kind is tried too when the skill works with it: a wand for a spell, a one-handed mace for a mace skill
local SKILL=build.calcsTab.mainEnv.player.mainSkill.activeEffect.grantedEffect
local function canHold(it)
  if SKILL.weaponTypes then local info=build.data.weaponTypeInfo[it.type] return SKILL.weaponTypes[it.type]==true and info and info.oneHand==true end
  return it.type=="Wand" end -- a spell
local rows,tried,failed={},0,{}
local function each(fn) for _,it in pairs(main.uniqueDB.list) do if it.base then local lv=it.requirements and it.requirements.level or 0
  for _,slot in ipairs(SLOTS) do if build.itemsTab:IsItemValidForSlot(it,slot) and not (slot=="Weapon 2" and (it.base.weapon or (held and held.base.tags and held.base.tags.twohand and it.type~="Quiver"))) and not (slot=="Weapon 1" and held and it.type~=held.type and not canHold(it)) then fn(it,slot,lv) break end end end end end
if b0.LightningResist~=75 or b0.FireResist~=75 or b0.ColdResist~=75 then say(J.id..": resistances are not 75%") os.exit(1) end
-- Path of Building lists its unique items at 20% quality. The plain weapon in the steps has none, so neither do these.
for _,it in pairs(main.uniqueDB.list) do if it.base and it.quality and it.quality>0 then it.quality=0 it:BuildAndParseRaw() assert((it.quality or 0)==0,"quality is still on") end end
local at={}
each(function(it,slot,lv) tried=tried+1 if lv>tonumber(LV) then return end
  local ok,o=pcall(calc,{repSlotName=slot,repItem=it}) if not ok then failed[#failed+1]=(it.title or it.name) return end
  local unread={} for _,set in ipairs({it.implicitModLines,it.explicitModLines}) do for _,m in ipairs(set or {}) do if (not it.CheckModLineVariant or it:CheckModLineVariant(m)) and (m.extra or not m.modList) then unread[#unread+1]=m.line end end end
  rows[#rows+1]={name=it.title or it.name,base=it.baseName,slot=slot,type=it.type,req=lv,dps=o[KEY] or 0,cost=o.ManaCost,lasts=lasts(o),life=o.Life,time=(o.Speed or 0)>0 and strikes()/o.Speed or 0,variants=it.variantList and #it.variantList or 1,unread=unread} at[it]=rows[#rows] end)
build.configTab.input.customMods=build.configTab.input.customMods.."\nYour Hits can't be Evaded" build.configTab:BuildModList() refresh() refresh()
local calc2,b2=build.calcsTab:GetMiscCalculator() local sure=b2[KEY] or 0
if J.measure~="dot" and sure<bv then say(J.id..": every hit landing did not raise the damage") os.exit(1) end
each(function(it,slot) if at[it] then local ok,o=pcall(calc2,{repSlotName=slot,repItem=it}) at[it].sure=ok and o[KEY] or 0 end end)
table.sort(rows,function(a,b) if a.dps~=b.dps then return a.dps>b.dps end return a.name<b.name end)
local f=assert(io.open(outf,"w")) f:write(json.encode({id=J.id,level=tonumber(LV),plain=bv,sure=sure,lasts=lasts(b0),cost=b0.ManaCost,life=b0.Life,tried=tried,failed=failed,rows=rows})) f:close()
say(string.format("%s: %d tried, %d wearable at %s, %d failed, best %s %+.0f%%",J.id,tried,#rows,LV,#failed,rows[1] and rows[1].name or "-",rows[1] and (rows[1].dps/bv-1)*100 or 0))
