-- Answers one question, over and over: with exactly these passives taken, what are the figures? treeplan.py asks it.
-- It loads one worked skill the way its page has it (gear, supports, gem level) with no passives, then reads one JSON line
-- for each question and writes one JSON line back. usage (from Path of Building's src folder): luajit treeserver.lua job.json level
--   {"cmd":"tree"}                     every passive this class can reach by paths, its lines, links and rings
--   {"cmd":"eval","sets":[[ids],...]}  the figures for each set of passives
--   {"cmd":"distance","tenths":60}     put the boss this far away from here on, ten to a metre
--   {"cmd":"lines"}                    every line that can roll on each piece at this level, one tier below the best, at its lowest roll
--   {"cmd":"wear","set":[ids],"slot":"Belt","raws":[item text,...]}  the figures for the set with that piece swapped for each of these
--   {"cmd":"change","supports":[names],"items":{slot: item text, or "" for nothing},"mods":[lines],"set":[ids]}  the same build with other support gems, other lines (all of them) or
--                                      other gear from here on (slot "any": wherever the piece goes): its figures, the gems it can't use, and whether a piece couldn't be read (bad), what had to come off for it (cleared), and the level it asks for (req)
--   {"cmd":"pick","pool":[names],"slots":4,"set":[ids],"minion":true}  the supports that add the most, chosen one at a time
--   {"cmd":"supports"}                 every support gem this skill can use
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
build.itemsTab.CopyAnointsAndAugments=function() end -- a piece put on keeps its own runes and enchantments, never those of the piece before it
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(os.getenv("WIW_LEVEL") or lv) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n").."\n+135% to all Elemental Resistances" build.configTab.input.enemyLevel=build.characterLevel
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end build.configTab:BuildModList()
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local function equip(slot,raw) build.itemsTab:CreateDisplayItemFromRaw(raw) local it=assert(build.itemsTab.displayItem,slot) build.itemsTab:AddDisplayItem(true) build.itemsTab.slots[slot]:SetSelItemId(it.id) end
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
local function figures(add,wear) local ok,o=pcall(calc,{addNodes=add,repSlotName=wear and wear.slot,repItem=wear and wear.item}) if not ok then return {err=tostring(o)} end
  local r={d=o[KEY] or 0,life=o.Life or 0,es=o.EnergyShield or 0,mana=o.Mana or 0,regen=o.ManaRegenRecovery or 0,cost=(o.ManaCost or 0)>0 and o.ManaCost or (o.Speed or 0)>0 and (o.ManaPerSecondCost or 0)/o.Speed or 0,lc=o.LifeCost or 0,lr=o.LifeRegenRecovery or 0,speed=o.Speed or 0,hit=o.MainHand and o.MainHand.AccuracyHitChance or o.HitChance,crit=o.CritChance,
    ehp=o.TotalEHP or 0,str=o.Str,dex=o.Dex,int=o.Int,rs=o.ReqStr,rd=o.ReqDex,ri=o.ReqInt,walk=o.MovementSpeedMod,mh={}}
  for i,t in ipairs(T) do r.mh[i]=o[t.."MaximumHitTaken"] or 0 end return r end
-- the pieces a line is tried on: what is worn, or a plain one where the character has none on
-- genesis_tree tags: Path of Building puts them on every ring and belt, but those lines only come on ones grown on the Genesis Tree
local function fits(mod,tags) for i,k in ipairs(mod.weightKey or {}) do if (tags[k] and not k:match("^genesis_tree")) or k=="default" then return (mod.weightVal[i] or 0)>0 end end return false end
local function pieces() local out={} local bow=false
  for slot,s in pairs(build.itemsTab.slots) do local it=build.itemsTab.items[s.selItemId] if it and it.base and not slot:match("Swap") then local raw=it.raw if raw:match("Rarity: NORMAL") then raw="Rarity: RARE\nPlain Piece\n"..raw:gsub("^[^\n]*\n","").."\nImplicits: 0" end out[slot]={name=it.base.name,raw=raw,tags=it.base.tags} if it.base.type=="Bow" then bow=true end end end
  for slot,kind in pairs({Belt="Belt",Amulet="Amulet",["Ring 1"]="Ring",["Weapon 2"]=bow and "Quiver" or nil}) do if not out[slot] then local b,bn for key,x in pairs(data.itemBases) do local r,nm=x.req and x.req.level or 0,x.name
    if nm and x.type==kind and r<=build.characterLevel and not x.hidden and not key:match("Unique") and not nm:match("^Runeforged") and (not b or r>b.r or r==b.r and nm<bn) then b,bn={r=r,t=x.tags},nm end end
    out[slot]={name=bn,raw="Rarity: RARE\nPlain Piece\n"..bn.."\nImplicits: 0",tags=b.t} end end
  return out end
local function rolls() local out={} for slot,p in pairs(pieces()) do local by={} for id,m in pairs(data.itemMods.Item) do if m.group and (m.type=="Prefix" or m.type=="Suffix") and (m.level or 0)<=build.characterLevel and fits(m,p.tags or {}) then
      -- one group can hold several different lines (which element, which skills): each is a line of its own
      local shape=(m[1] or ""):gsub("%([%d%.%-]+%)","#"):gsub("[%d%.]+","#") if m[2] then shape=shape.."|"..m[2]:gsub("%([%d%.%-]+%)","#"):gsub("[%d%.]+","#") end
      by[shape]=by[shape] or {} table.insert(by[shape],{m=m,id=id}) end end
    local l={} for shape,ts in pairs(by) do table.sort(ts,function(a,b) if a.m.level~=b.m.level then return a.m.level>b.m.level end return a.id<b.id end) local x=(ts[2] or ts[1]).m
      local text={} for _,s in ipairs(x) do text[#text+1]=(s:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)",function(a) return a end)) end
      l[#l+1]={group=x.group,kind=x.type,level=x.level,text=text} end
    table.sort(l,function(a,b) return a.text[1]<b.text[1] end) out[slot]={base=p.name,raw=p.raw,lines=l} end return out end
local function group(names) local g=J.skill.." "..GL.."/0 1" for _,s in ipairs(names) do g=g.."\n"..s.." 1/0 1" end
  wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(g)
  if J.spectre then wipeTable(build.spectreList) build.spectreList[1]=J.spectre.id local sg=build.skillsTab.socketGroupList[1]
    sg.gemList[1]={gemId="Metadata/Items/Gems/SkillGemSummonSpectre",level=GL,quality=0,enabled=true,enableGlobal1=true,count=1,statSet={index=1},skillMinion=J.spectre.id,skillMinionSkill=J.spectre.skill} build.skillsTab:ProcessSocketGroup(sg) end
  for _,x in ipairs(also) do build.skillsTab:PasteSocketGroup(x) end
  if J.part then pickPart(build.skillsTab.socketGroupList[1].gemList[1],J.part) end build.mainSocketGroup=1 end
local function setOf(l) local s={} for _,k in ipairs(l) do s[node(k)]=true end return s end
local function worn(slot) local s=build.itemsTab.slots[slot] return s and build.itemsTab.items[s.selItemId] end
local function twoHands(it) return it and it.base.tags and it.base.tags.twohand and it.type~="Bow" end
local function change(q) local out={gems={},items={}} if q.supports then group(q.supports) end
  if q.mods then local keep={} out.lines={} for _,x in ipairs(q.mods) do local l,rest=modLib.parseMod(x) local ok=l and #l>0 and not (rest and rest:match("%S")) out.lines[#out.lines+1]=ok and true or false if ok then keep[#keep+1]=x end end
    build.configTab.input.customMods=table.concat(keep,"\n") build.configTab:BuildModList() end
  local put={} for slot,raw in pairs(q.items or {}) do put[#put+1]={slot,raw} end table.sort(put,function(a,b) return a[1]<b[1] end) out.cleared={}
  for _,x in ipairs(put) do local slot,raw=x[1],x[2] if raw=="" then build.itemsTab.slots[slot]:SetSelItemId(0) else
    local ok,it=pcall(function() return new("Item"):Item(raw) end) if not ok or not it or not it.base then out.bad="unread" else
      if slot=="any" then slot=it.base.tags.focus and "Weapon 2" or it:GetPrimarySlot() if slot=="Ring 1" and worn("Ring 1") and not worn("Ring 2") then slot="Ring 2" end end -- a piece just pasted goes where it belongs
      out.req=it.requirements and it.requirements.level
      if it.type=="Jewel" or it.type=="Flask" or it.type=="Charm" then out.bad="kind" elseif slot=="Weapon 2" and twoHands(worn("Weapon 1")) then out.bad="hands" elseif not slot or not build.itemsTab.slots[slot] or not build.itemsTab:IsItemValidForSlot(it,slot) then out.bad="slot" else
        if slot=="Weapon 1" and (twoHands(it) or it.type=="Bow" and worn("Weapon 2") and worn("Weapon 2").type~="Quiver") and worn("Weapon 2") then build.itemsTab.slots["Weapon 2"]:SetSelItemId(0) out.cleared[1]="Weapon 2" end
        equip(slot,raw) out.items[slot]=it.name end end end end
  refresh() if q.items or q.mods then refresh() end calc=build.calcsTab:GetMiscCalculator()
  if q.supports then local l=build.skillsTab.socketGroupList[1].gemList for i,nm in ipairs(q.supports) do local g=l[i+1] local on=false for _,v in pairs(g and g.supportEffect and g.supportEffect.isSupporting or {}) do on=on or v end if not on then out.gems[#out.gems+1]=nm end end end
  return out end
-- the supports that add the most, one at a time, out of a pool. For a Minion's own skill, those the game keeps for skills "you use yourself" are left out
local function pick(q) local have,log={}, {} local s=setOf(q.set or {})
  local function try(l) group(l) refresh() refresh() calc=build.calcsTab:GetMiscCalculator() return figures(s) end
  group(q.pool) refresh() local may={} for i,nm in ipairs(q.pool) do local g=build.skillsTab.socketGroupList[1].gemList[i+1] local e=g and g.gemData and g.gemData.grantedEffect
    local d=e and e.description or "" -- a monster's gem takes any support that fits one of its skills: only those that fit the skill we count may help it
    local ms=J.spectre and build.calcsTab.mainEnv.minion and build.calcsTab.mainEnv.minion.mainSkill
    local ok=not ms or not e or isValueInArray(e.requireSkillTypes,SkillType.CreatesMinion) or (not e.requireSkillTypes[1] or calcLib.doesTypeExpressionMatch(e.requireSkillTypes,ms.skillTypes)) and not (e.excludeSkillTypes[1] and calcLib.doesTypeExpressionMatch(e.excludeSkillTypes,ms.skillTypes))
    if e and ok and not (q.minion and (d:find("yourself") or d:find("used by Minions"))) then may[#may+1]=nm else log[#log+1]=nm end end
  local now=try({}) for i=1,q.slots do local best,bn=now for _,nm in ipairs(may) do if not isValueInArray(have,nm) then have[i]=nm local r=try(have) if not r.err and r.d>best.d*1.005 then best,bn=r,nm end have[i]=nil end end
    if not bn then break end have[i]=bn now=best end
  return {supports=have,now=now,barred=log} end
local function say(x) io.stdout:write(json.encode(x),"\n") io.stdout:flush() end
if CHECK then CHECK(json,KEY,read) end
say({ready=true,worn=WORN,kind=KIND,key=KEY,level=build.characterLevel})
for line in io.stdin:lines() do local q=json.decode(line)
  if q.cmd=="eval" then local out={} for i,l in ipairs(q.sets) do out[i]=figures(setOf(l)) end say(out)
  elseif q.cmd=="distance" then build.configTab.input.enemyDistance=q.tenths build.configTab:BuildModList() refresh() refresh() calc=build.calcsTab:GetMiscCalculator() say({ok=true})
  elseif q.cmd=="near" then local s=setOf(q.set) local out={base=figures(s),add={},drop={}}
    for i,k in ipairs(q.add or {}) do local n=node(k) s[n]=true out.add[i]=figures(s) s[n]=nil end
    for i,k in ipairs(q.drop or {}) do local n=node(k) s[n]=nil out.drop[i]=figures(s) s[n]=true end say(out)
  elseif q.cmd=="change" then local r=change(q) r.now=figures(setOf(q.set or {})) say(r)
  elseif q.cmd=="pick" then say(pick(q))
  elseif q.cmd=="supports" then local ms=build.calcsTab.mainEnv.player.mainSkill local l={} for _,g in pairs(build.data.gems) do local e=g.grantedEffect if e and e.support and not e.hidden and calcLib.canGrantedEffectSupportActiveSkill(e,ms) then l[#l+1]={g.name,e.description,e.isLineage and 1 or 0} end end table.sort(l,function(a,b) return a[1]<b[1] end) say(l)
  elseif q.cmd=="lines" then say(rolls())
  elseif q.cmd=="wear" then local s,out=setOf(q.set),{} for i,raw in ipairs(q.raws) do local it=new("Item"):Item(raw) assert(it.base,raw) out[i]=figures(s,{slot=q.slot,item=it}) end say(out)
  elseif q.cmd=="tree" then local out={nodes={},keystones={},radii={}} for id,n in pairs(build.spec.nodes) do if n.path or n.type=="ClassStart" or n.type=="Socket" then local l={} for _,m in ipairs(n.linked or {}) do l[#l+1]=m.id end
      local rings if n.type=="Socket" and n.nodesInRadius then rings={} for i,set in pairs(n.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rings[tostring(i)]=r end end
      local c if n.isAttribute and n.options then c={} for i,x in ipairs(n.options) do c[i]=x.dn or x.name end end
      out.nodes[#out.nodes+1]={id=n.id,n=n.dn,t=n.type,asc=n.ascendancyName,sd=n.sd,l=l,x=n.x,y=n.y,start=n.type=="ClassStart" and n.alloc or nil,attr=n.isAttribute,choices=c,dist=n.pathDist,lock=n.unlockConstraint and true or nil,rings=rings} end end
    for nm,k in pairs(build.spec.tree.keystoneMap) do local kn=build.spec.nodes[k.id] or k if kn.nodesInRadius then local rr={} for i,set in pairs(kn.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rr[tostring(i)]=r end out.keystones[nm]={id=k.id,rings=rr} end end
    for i,r in ipairs(data.jewelRadius) do out.radii[i]={label=r.label,inner=r.inner,outer=r.outer} end say(out)
  else say({err="?"}) end end
