-- Answers one question, over and over: with exactly these passives taken, what are the figures? treeplan.py asks it.
-- It loads one worked skill the way its page has it (gear, supports, gem level) with no passives, then reads one JSON line
-- for each question and writes one JSON line back. usage (from Path of Building's src folder): luajit treeserver.lua job.json level
--   {"cmd":"tree"}                     every passive this class can reach by paths, its lines, links and rings
--   {"cmd":"eval","sets":[[ids],...]}  the figures for each set of passives
--   {"cmd":"distance","tenths":60}     put the boss this far away from here on, ten to a metre
--   {"cmd":"near","set":[ids],"add":[ids],"drop":[ids]}  the figures for the set, and with each one added or dropped alone
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,lv=... ; arg={} ; print=function() end
dofile("HeadlessWrapper.lua")
local here=(debug.getinfo(1,"S").source:match("@(.*/)") or "")
local pickPart=dofile(here.."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J=read(jobf) local L=J.levels[lv]
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(os.getenv("WIW_LEVEL") or lv) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n").."\n+135% to all Elemental Resistances" build.configTab.input.enemyLevel=build.characterLevel
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end build.configTab:BuildModList()
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local function equip(slot,raw) build.itemsTab:CreateDisplayItemFromRaw(raw) local it=assert(build.itemsTab.displayItem,slot) build.itemsTab:AddDisplayItem() build.itemsTab.slots[slot]:SetSelItemId(it.id) end
for slot,raw in pairs(L.start or {}) do equip(slot,raw) end for slot,raw in pairs(L.items or {}) do equip(slot,raw) end
-- plain armour of the class's own kind, no rolls on it: without any, passives for Armour, Evasion and Energy Shield would look worthless
local KIND=({Warrior="Armour",Ranger="Evasion",Huntress="Evasion",Sorceress="Energy Shield",Witch="Energy Shield",Mercenary="Armour/Evasion",Duelist="Armour/Evasion",Monk="Evasion/Energy Shield",Shadow="Evasion/Energy Shield",Druid="Armour/Energy Shield"})[J.class]
local WORN={}
if os.getenv("WIW_ARMOUR") then for _,s in ipairs({"Body Armour","Helmet","Gloves","Boots"}) do if not (L.items or {})[s] and not (L.start or {})[s] then local b,bn for _,x in pairs(data.itemBases) do local nm=x.name local r=x.req and x.req.level or 0
  if nm and not nm:match("^Runeforged") and x.type==s and x.subType==KIND and r<=build.characterLevel and not x.hidden and (not b or r>b or r==b and nm<bn) then b,bn=r,nm end end
  if bn then equip(s,"Rarity: NORMAL\n"..bn) WORN[s]=bn end end end end
local GL=L.gemLevel local t=J.skill.." "..GL.."/0 1" local also={} for _,g in ipairs(J.also or {}) do also[#also+1]=g end
for _,st in ipairs(J.steps) do if st.kind=="support" then t=t.."\n"..st.name.." 1/0 1" elseif st.group then also[#also+1]=(st.group:gsub("{gem}",tostring(GL))) end end
wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(t) for _,g in ipairs(also) do build.skillsTab:PasteSocketGroup(g) end
if J.part then pickPart(build.skillsTab.socketGroupList[1].gemList[1],J.part) end
build.mainSocketGroup=1 refresh() refresh()
local KEY=J.measure=="dot" and "TotalDot" or J.measure=="poison" and dofile(here.."poison.lua") or J.measure=="minion" and dofile(here.."minion.lua") or "TotalDPS"
local calc=build.calcsTab:GetMiscCalculator()
local T={"Physical","Fire","Cold","Lightning","Chaos"}
-- an attribute passive gives +5 of one of three: "id:2" asks for its second choice
local turned={}
local function node(k) local id,c=tostring(k):match("^(%d+):(%d)$") if not id then return assert(build.spec.nodes[tonumber(k)],k) end
  if not turned[k] then local n=copyTableSafe(build.spec.tree.nodes[tonumber(id)],true,true) build.spec:ReplaceNode(n,n.options[tonumber(c)]) build.spec.tree:ProcessStats(n) n.alloc=false turned[k]=n end return turned[k] end
local function figures(add) local ok,o=pcall(calc,{addNodes=add}) if not ok then return {err=tostring(o)} end
  local r={d=o[KEY] or 0,life=o.Life or 0,es=o.EnergyShield or 0,mana=o.Mana or 0,regen=o.ManaRegenRecovery or 0,cost=(o.ManaCost or 0)>0 and o.ManaCost or (o.Speed or 0)>0 and (o.ManaPerSecondCost or 0)/o.Speed or 0,lc=o.LifeCost or 0,lr=o.LifeRegenRecovery or 0,speed=o.Speed or 0,hit=o.MainHand and o.MainHand.AccuracyHitChance or o.HitChance,crit=o.CritChance,
    ehp=o.TotalEHP or 0,str=o.Str,dex=o.Dex,int=o.Int,rs=o.ReqStr,rd=o.ReqDex,ri=o.ReqInt,mh={}}
  for i,t in ipairs(T) do r.mh[i]=o[t.."MaximumHitTaken"] or 0 end return r end
local function setOf(l) local s={} for _,k in ipairs(l) do s[node(k)]=true end return s end
local function say(x) io.stdout:write(json.encode(x),"\n") io.stdout:flush() end
if CHECK then CHECK(json,KEY,read) end
say({ready=true,worn=WORN,kind=KIND,key=KEY,level=build.characterLevel})
for line in io.stdin:lines() do local q=json.decode(line)
  if q.cmd=="eval" then local out={} for i,l in ipairs(q.sets) do out[i]=figures(setOf(l)) end say(out)
  elseif q.cmd=="distance" then build.configTab.input.enemyDistance=q.tenths build.configTab:BuildModList() refresh() refresh() calc=build.calcsTab:GetMiscCalculator() say({ok=true})
  elseif q.cmd=="near" then local s=setOf(q.set) local out={base=figures(s),add={},drop={}}
    for i,k in ipairs(q.add or {}) do local n=node(k) s[n]=true out.add[i]=figures(s) s[n]=nil end
    for i,k in ipairs(q.drop or {}) do local n=node(k) s[n]=nil out.drop[i]=figures(s) s[n]=true end say(out)
  elseif q.cmd=="tree" then local out={nodes={},keystones={},radii={}} for id,n in pairs(build.spec.nodes) do if n.path or n.type=="ClassStart" or n.type=="Socket" then local l={} for _,m in ipairs(n.linked or {}) do l[#l+1]=m.id end
      local rings if n.type=="Socket" and n.nodesInRadius then rings={} for i,set in pairs(n.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rings[tostring(i)]=r end end
      local c if n.isAttribute and n.options then c={} for i,x in ipairs(n.options) do c[i]=x.dn or x.name end end
      out.nodes[#out.nodes+1]={id=n.id,n=n.dn,t=n.type,asc=n.ascendancyName,sd=n.sd,l=l,x=n.x,y=n.y,start=n.type=="ClassStart" and n.alloc or nil,attr=n.isAttribute,choices=c,dist=n.pathDist,lock=n.unlockConstraint and true or nil,rings=rings} end end
    for nm,k in pairs(build.spec.tree.keystoneMap) do local kn=build.spec.nodes[k.id] or k if kn.nodesInRadius then local rr={} for i,set in pairs(kn.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rr[tostring(i)]=r end out.keystones[nm]={id=k.id,rings=rr} end end
    for i,r in ipairs(data.jewelRadius) do out.radii[i]={label=r.label,inner=r.inner,outer=r.outer} end say(out)
  else say({err="?"}) end end
