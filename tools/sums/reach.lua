-- How a worked skill plays, read off the calculator once its steps are done: how far it reaches, how many projectiles it sends,
-- how fast you can walk while you use it, and how long you wait for it. The builds' scores use these (tools/rate-inputs.py).
-- usage (from Path of Building's src folder): luajit reach.lua job.json sums.json out.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,sumf,outf=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J,SUM=read(jobf),read(sumf) local lv="65" local L=J.levels[lv] local LAST=SUM.levels[lv].rows[#SUM.levels[lv].rows]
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
local env=build.calcsTab.mainEnv local o=build.calcsTab.mainOutput local ms=env.player.mainSkill
local T={} for k,v in pairs(SkillType) do if ms.skillTypes[v] then T[#T+1]=k end end table.sort(T)
local out={id=J.id,skill=J.skill,level=65,radius=o.AreaOfEffectRadiusMetres,radius2=o.AreaOfEffectRadiusSecondaryMetres,projectiles=o.ProjectileCount,pierce=o.PierceCount,chain=o.ChainMax,
 split=o.SplitCount,fork=o.ForkCountMax,moving=o.MovementSpeedWhileUsingSkillPercent or false,cooldown=o.Cooldown,uses=o.StoredUses,speed=o.Speed,duration=o.Duration,melee=ms.skillTypes[SkillType.Melee] or false,types=T}
if J.measure=="minion" then local mo=env.minion and env.minion.output if mo then out.minionRadius=mo.AreaOfEffectRadiusMetres out.minionProjectiles=mo.ProjectileCount end end
-- the same skill with a plain white weapon of the same kind: how much of its damage is left
out.dps=dps() local at=L.items and (L.items["Weapon 1"] and "Weapon 1" or L.items["Weapon 2"] and "Weapon 2") local w=at and L.items[at] if w then equip(at,(w:gsub("(Implicits: 0).*$","%1"))) refresh() refresh() out.plainDps=dps() end
local f=assert(io.open(outf,"w")) f:write(json.encode(out)) f:close()
say(string.format("%-24s radius %s  projectiles %s  pierce %s  chain %s  moving %s  cooldown %s  kept %.2f",J.id,tostring(out.radius),tostring(out.projectiles),tostring(out.pierce),tostring(out.chain),tostring(out.moving),tostring(out.cooldown),(out.plainDps or 0)/out.dps))
