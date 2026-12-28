-- What a second skill does for a worked skill: a curse, a banner or a warcry added to the skill's finished steps, one at a time.
-- The second skill has no support gems and is at the same gem level. "config" says what the player keeps up (a banner planted, say).
-- usage (from Path of Building's src folder): luajit helpers.lua job.json sums.json out.json <content/helpers.json>
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,sumf,outf,ascf=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J,SUM=read(jobf),read(sumf) local HELP=assert(read(ascf).skills) local lv="65" local L=J.levels[lv] local LAST=SUM.levels[lv].rows[#SUM.levels[lv].rows]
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
for _,h in ipairs(HELP) do local beside=h.name==J.skill for _,g in ipairs(also) do if g:find(h.name,1,true) then beside=true end end if not beside then -- not beside itself
  for k,v in pairs(h.config or {}) do build.configTab.input[k]=v end build.configTab:BuildModList()
  refresh() refresh() local before=dps()
  build.skillsTab:PasteSocketGroup(h.name.." "..GL.."/0 1") build.mainSocketGroup=1 refresh() refresh()
  local o=build.calcsTab.mainOutput
  rows[#rows+1]={name=h.name,dps=dps(),before=before,plain=start,lasts=lasts(o),spirit=o.SpiritReserved}
  table.remove(build.skillsTab.socketGroupList)
  for k in pairs(h.config or {}) do build.configTab.input[k]=nil end build.configTab:BuildModList() refresh() refresh()
  if math.abs(dps()-start)>start*0.001 then say(J.id..": taking "..h.name.." away again did not bring the figure back") os.exit(1) end
end end
local f=assert(io.open(outf,"w")) f:write(json.encode({id=J.id,level=65,gemLevel=GL,plain=start,rows=rows})) f:close()
for _,r in ipairs(rows) do say(string.format("%-16s %-18s %+.1f%% (config alone %+.1f%%)",J.id,r.name,(r.dps/start-1)*100,(r.before/start-1)*100)) end
