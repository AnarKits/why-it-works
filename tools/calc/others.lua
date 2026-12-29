-- The skills with no page yet: for each, a stand-in character to start from and which of its hits Path of Building can count. Run by others.py.
-- in: a file of lines "<gem id>\t<levels, comma apart>"; out: one line of JSON a gem.
local HERE=(debug.getinfo(1,"S").source:match("@(.*/)") or "") local IN,OUTF=(...),(select(2,...)) local S=os.getenv("WIW_WORK")
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
arg={} local print0=print print=function() end dofile("HeadlessWrapper.lua") local json=require("dkjson") newBuild()
local ST=dofile(HERE.."standin.lua") local describe=LoadModule("Modules/StatDescriber")
local by={} for id,g in pairs(data.gems) do by[g.gameId:match("[^/]*$")]={id=id,g=g} end
local cls={} for id,c in pairs(build.spec.tree.classes) do cls[c.name]=id end
local function refresh() build.buildFlag=true runCallback("OnFrame") end
-- the gem's own words for a number the engine has no rule for
local function words(set,x) local ok,l=pcall(describe,{[x[1]]=x[2]},set.statDescriptionScope or "skill_stat_descriptions") local out={} for _,t in ipairs(ok and l or {}) do t=t:gsub("%^x%x%x%x%x%x%x",""):gsub("%^%d",""):gsub("%s+"," ") if t:match("%S") then out[#out+1]=t end end return table.concat(out," ") end
local f=assert(io.open(OUTF,"w"))
for l in io.lines(IN) do local key,lv=l:match("^(%S+)\t(.+)$") local e=assert(by[key],key) local g=e.g local row={id=key,name=g.name,levels={},hits={},says=g.grantedEffect.description,tags=(function() local o={} for t,v in pairs(g.tags or {}) do if v then o[#o+1]=t end end table.sort(o) return o end)()}
  for at in lv:gmatch("%d+") do local r=ST.make(g,tonumber(at)) row.class=r.class row.kind=r.kind row.off=r.off row.levels[at]={gemLevel=r.gemLevel,mods=r.mods,items=r.items} row.base=r.base end
  local L=row.levels["65"] build.spec:SelectClass(cls[row.class]) build.characterLevel=65 build.characterLevelAutoMode=false build.configTab.input.enemyLevel=65 build.configTab.input.customMods=table.concat(L.mods,"\n").."\n+135% to all Elemental Resistances" build.configTab:BuildModList()
  for _,s in ipairs({"Weapon 2","Weapon 1","Body Armour"}) do local sl=build.itemsTab.slots[s] local it=build.itemsTab.items[sl.selItemId] sl:SetSelItemId(0) if it then build.itemsTab:DeleteItem(it,true) end end
  for _,s in ipairs({"Weapon 1","Weapon 2","Body Armour"}) do if L.items[s] then build.itemsTab:CreateDisplayItemFromRaw(L.items[s]) local it=assert(build.itemsTab.displayItem,s) build.itemsTab:AddDisplayItem(true) build.itemsTab.slots[s]:SetSelItemId(it.id) end end
  wipeTable(build.skillsTab.socketGroupList) local gi={gemId=e.id,nameSpec=g.name,level=L.gemLevel,quality=0,enabled=true,enableGlobal1=true,enableGlobal2=true,count=1} local grp={label="",enabled=true,gemList={gi}} table.insert(build.skillsTab.socketGroupList,grp) build.skillsTab:ProcessSocketGroup(grp) build.mainSocketGroup=1 grp.mainActiveSkill=1 refresh()
  for k=1,#(grp.displaySkillList or {}) do local ge=grp.displaySkillList[k].activeEffect.grantedEffect
    for p,set in ipairs(ge.statSets) do grp.mainActiveSkill=k gi.statSet=gi.statSet or {} gi.statSet.index=p gi.statSet[ge.id]=p refresh() local env=build.calcsTab.mainEnv local o,ms=env.player.output,env.player.mainSkill local m=o.Minion or {}
      local stats=ms.activeEffect.grantedEffectLevel and {} or {} local seen={} local function add(n,v) if not set.statMap[n] and not (data.skillStatMap or {})[n] and not seen[n] and not (ms.activeEffect.statSet.statMap or {})[n] then seen[n]=1 stats[#stats+1]={n,v} end end
      local lvl=(set.levels or {})[L.gemLevel] or {} for i,n in ipairs(set.stats or {}) do add(n,lvl[i] or 1) end for _,x in ipairs(set.constantStats or {}) do add(x[1],x[2]) end
      row.hits[#row.hits+1]={k=k,p=p,skill=ge.name,label=set.label,hit=o.AverageDamage,dps=o.TotalDPS,dot=o.TotalDotDPS,skilldot=o.TotalDot,mdps=(m.TotalDPS or 0)+(m.TotalDotDPS or 0),off=ms.disableReason,cd=o.Cooldown,speed=o.Speed,miss=(function() local o={} for _,x in ipairs(stats) do o[#o+1]={x[1],words(set,x)} end return o end)()} end end
  f:write(json.encode(row),"\n") end
f:close() print0("done")
