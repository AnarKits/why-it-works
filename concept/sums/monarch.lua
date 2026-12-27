local S=os.getenv("WIW_WORK") or "."  -- the work folder: holds pob/, sources/, builder/
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
arg={} local say=print print=function() end dofile("HeadlessWrapper.lua") newBuild()
local att,oth={}, {}
for id,g in pairs(build.data.gems) do local e=g.grantedEffect if e and not e.support and e.minionList and #e.minionList>0 and not (g.tagString or ""):match("Lineage") then
  local und=e.skillTypes[SkillType.MinionsAreUndamagable] or e.skillTypes[SkillType.MinionsAreUndamageable] local a,names=false,{}
  for _,m in ipairs(e.minionList) do local M=build.data.minions[m] if M then names[#names+1]=M.name for _,k in ipairs(M.skillList or {}) do local ge=build.data.skills[k] if ge and ge.skillTypes[SkillType.Attack] then a=true end end end end
  local row=g.name.." | tier "..tostring(g.Tier).." | "..(g.tagString or "").." | can be hurt: "..tostring(not und).." | attacks: "..tostring(a).." | "..table.concat(names,", "):sub(1,80)
  if a and not und then att[#att+1]=row else oth[#oth+1]=row end end end
table.sort(att) table.sort(oth) say("FIT "..#att) for _,r in ipairs(att) do say("  "..r) end say("NOT "..#oth) for _,r in ipairs(oth) do say("  "..r) end
for k in pairs(SkillType) do if type(k)=="string" and k:match("Undam") then say("type "..k) end end
