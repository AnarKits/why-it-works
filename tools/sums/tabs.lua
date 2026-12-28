-- The tabs inside each worked skill's own tooltip in the game: every part of the skill, with the game's lines for it at one
-- gem level. Path of Building holds them as "stat sets" and writes the lines from the game's own wording.
-- usage (from Path of Building's src folder): luajit tabs.lua out.json "Skill Name=gem level=part the page counts" ...
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local args={...} ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local json=require("dkjson") newBuild()
local out={}
for i=2,#args do
  local name,lv,part=args[i]:match("^(.-)=(%d+)=(%d+)$") lv=tonumber(lv) part=tonumber(part)
  wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(name.." "..lv.."/0 1") build.buildFlag=true runCallback("OnFrame")
  local group=build.skillsTab.socketGroupList[1] local gi=group and group.gemList[1] local d=gi and gi.gemData
  if not d then say("no gem called "..name) else
  -- a crossbow gem holds two skills: the one that loads the bolts and the one that shoots them
  local all={gi.grantedEffect or d.grantedEffect} for _,ge in ipairs(d.additionalGrantedEffects or {}) do all[#all+1]=ge end
  local tabs={}
  for g,ge in ipairs(all) do for n,ss in ipairs(ge.statSets or {}) do
    local L=ss.levels[lv] or ss.levels[1] or {} local lines={}
    -- the skill's own line on Attack Damage stands above the tabs in the game: it is what the first tab uses
    local own=ge.levels[lv] or {} if n==1 and own.baseMultiplier and not L.baseMultiplier then lines[#lines+1]=string.format("Attack Damage: %d%%",own.baseMultiplier*100+0.0001) end
    if L.critChance then lines[#lines+1]=string.format("Critical Hit Chance: %.2f%%",L.critChance) end
    if L.baseMultiplier then lines[#lines+1]=string.format("Attack Damage: %d%%",L.baseMultiplier*100+0.0001) end
    for _,l in ipairs((build.data.describeStats(calcLib.buildSkillInstanceStats({level=lv,quality=0},ge,ss),ss.statDescriptionScope))) do lines[#lines+1]=(StripEscapes(l):gsub("%s*\n%s*"," ")) end
    tabs[#tabs+1]={skill=ge.name,label=ss.label,n=n,lines=lines}
  end end
  out[#out+1]={name=name,gemLevel=lv,part=part,tabs=tabs} end
end
local f=assert(io.open(args[1],"w")) f:write(json.encode(out,{indent=true})) f:close() say("tabs of "..#out.." skills")
