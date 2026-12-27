-- Walks the page's steps in order and prints how each number is made. usage: luajit steps.lua job.json
local S=os.getenv("WIW_WORK") or "."  -- the work folder: holds pob/, sources/, builder/
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local file=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local json=require("dkjson") local f=assert(io.open(file)) local J=assert(json.decode(f:read("*a"))) f:close()
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=J.level build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(J.mods or {},"\n")
build.configTab:BuildModList()
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local function skill(sup) wipeTable(build.skillsTab.socketGroupList) local t=J.skill.." "..J.gemLevel.."/0 1" for _,s in ipairs(sup) do t=t.."\n"..s.." 1/0 1" end build.skillsTab:PasteSocketGroup(t) build.mainSocketGroup=1 refresh() refresh() end
local function flat(v,d) d=d or 0 if type(v)~="table" then return tostring(v) end if d>2 then return "{..}" end local t={} for k,x in pairs(v) do t[#t+1]=tostring(k).."="..flat(x,d+1) end table.sort(t) return "{"..table.concat(t,", ").."}" end
local function report(tag)
  local o=build.calcsTab.mainOutput local env=build.calcsTab.calcsEnv local bd=env and env.player.breakdown or {}
  say(string.format("STAGE %s | dps=%.1f hit=%.1f speed=%.4f casttime=%.3f mana=%s crit=%.2f critmult=%s critEffect=%s life=%s manaPool=%s regen=%s",tag,o.CombinedDPS or 0,o.AverageHit or 0,o.Speed or 0,(o.Speed and o.Speed>0) and 1/o.Speed or 0,tostring(o.ManaCost),o.CritChance or 0,tostring(o.CritMultiplier),tostring(o.CritEffect),tostring(o.Life),tostring(o.Mana),tostring(o.ManaRegenRecovery)))
  for _,k in ipairs({"Cold","Fire","Chaos"}) do if bd[k] and bd[k].damageTypes then for _,r in ipairs(bd[k].damageTypes) do say("   "..k.." "..flat(r):sub(1,330)) end end
    say(string.format("   %s out: min=%s max=%s avg=%s effMult=%s",k,tostring(o[k.."Min"]),tostring(o[k.."Max"]),tostring(o[k.."HitAverage"]),tostring(o[k.."EffMult"]))) end
  if J.probe then local ks={} for k in pairs(bd) do ks[#ks+1]=k end table.sort(ks) say("   KEYS "..table.concat(ks," "):sub(1,1500)) for _,k in ipairs({"Speed","AverageHit","AverageDamage","TotalDPS","CritChance","ColdEffMult","ManaCost"}) do if bd[k] then say("   BD "..k.." "..flat(bd[k]):sub(1,600)) end end end
end
local sup={}
skill(sup) report("1 bare")
if J.staff then build.itemsTab:CreateDisplayItemFromRaw(J.staff) local it=build.itemsTab.displayItem build.itemsTab:AddDisplayItem() build.itemsTab.slots["Weapon 1"]:SetSelItemId(it.id) skill(sup) report("2 staff") end
for i,s in ipairs(J.supports or {}) do sup[#sup+1]=s skill(sup) report((2+i).." "..s) end
local n=2+#(J.supports or {})
for i,nm in ipairs(J.take or {}) do local best for id,nd in pairs(build.spec.nodes) do if nd.dn==nm and nd.type=="Notable" and nd.path then best=nd end end
  if best then local c=#best.path build.spec:AllocNode(best) refresh() refresh() n=n+1 report(n.." "..nm.." ("..c.." points)") else say("no "..nm) end end
for i,s in ipairs(J.last or {}) do sup[#sup+1]=s skill(sup) n=n+1 report(n.." "..s) end

if J.tab then local ms=build.calcsTab.mainEnv.player.mainSkill local cfg=ms.skillCfg
  for _,ty in ipairs({"MORE","INC"}) do for _,r in ipairs(ms.skillModList:Tabulate(ty,cfg,"Damage","ColdDamage","ElementalDamage")) do say(string.format("   TAB %s %s %s | %s",ty,tostring(r.value),tostring(r.mod.name),tostring(r.mod.source))) end end
  for _,r in ipairs(ms.skillModList:Tabulate("INC",cfg,"Speed")) do say(string.format("   TAB SPEED INC %s | %s",tostring(r.value),tostring(r.mod.source))) end
  for _,r in ipairs(ms.skillModList:Tabulate("MORE",cfg,"Speed")) do say(string.format("   TAB SPEED MORE %s | %s",tostring(r.value),tostring(r.mod.source))) end
end
