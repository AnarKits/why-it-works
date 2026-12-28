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
--   {"cmd":"save","set":[ids]}        the build as Path of Building saves one, these passives taken
--   {"cmd":"ascend","name":"Titan","take":["id",..],"set":[ids]}  from here on this ascendancy (or "None"), with these of its passives and the way to each. "id:2" is the second
--                                      choice of a passive that offers several. Its figures, the points it takes, and which of them are on. Left out, the name stays as it is
--   {"cmd":"mine","set":[ids]}        what each line on the Magic and Rare pieces worn is worth: the figures without it
--   {"cmd":"idle","set":[ids],"lines":[{"slot":"Belt","i":2},...]}  which of those lines can all come off together with nothing changed
--   {"cmd":"main","g":2,"k":1}         for a whole character: count this skill from here on
--   {"cmd":"near","set":[ids],"add":[ids],"drop":[ids]}  the figures for the set, and with each one added or dropped alone
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,lv=... ; arg={} ; print=function() end
dofile("HeadlessWrapper.lua")
local here=(debug.getinfo(1,"S").source:match("@(.*/)") or "")
local pickPart=dofile(here.."part.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J=read(jobf) local OWN=J.xml local L=OWN and {} or J.levels[lv]
-- a whole character, as Path of Building exports it: {"xml":...} is loaded as it stands, and everything asked is a change to it
if OWN then
  local on=tonumber(OWN:match('<Tree[^>]-activeSpec="(%d+)"') or 1) local n=0
  OWN=OWN:gsub('(<Spec[^>]-treeVersion=")([^"]*)(")',function(a,v,c) n=n+1 if v~=latestTreeVersion then if n==on then error("OLDTREE") end v=latestTreeVersion end return a..v..c end) -- the trees not in use are never read
  loadBuildFromXML(OWN) runCallback("OnFrame") if not build or not build.spec or not build.calcsTab or launch.promptMsg then error("UNREAD") end
else newBuild() end
build.itemsTab.CopyAnointsAndAugments=function() end -- a piece put on keeps its own runes and enchantments, never those of the piece before it
-- lines typed here go in a block of their own beside the character's
local BLOCK={title="Why it works",enabled=true,text=""}
local function lines(text) local l=build.configTab.configSets[build.configTab.activeConfigSetId].customModsList for i=#l,1,-1 do if l[i]==BLOCK then table.remove(l,i) end end BLOCK.text=text if text~="" then l[#l+1]=BLOCK end end
if not OWN then
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(os.getenv("WIW_LEVEL") or lv) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n").."\n+135% to all Elemental Resistances" build.configTab.input.enemyLevel=build.characterLevel
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end build.configTab:BuildModList()
end
local function refresh() build.buildFlag=true runCallback("OnFrame") end
-- a character holds two sets of weapons or more, and the skill counted decides which is out. Here "Weapon 1" is always the one in use
local cur={}
local function real(slot) local s=cur.ws or build.calcsTab.mainEnv and build.calcsTab.mainEnv.weaponSet or 1 return OWN and slot:match("^Weapon %d$") and weaponSetSlotName(slot,s) or slot end
local function shown(nm) local s=build.itemsTab.slots[nm] if not s then return nil end if nm:match("^Weapon") then if not OWN then return not nm:match("Swap") and nm or nil end return real(baseWeaponSlotName(nm))==nm and baseWeaponSlotName(nm) or nil end return nm end
-- the pieces a loaded character came with. They stay, unworn, so that each comes back under its own number: Path of Building keeps what was set up on a skill a piece grants by that number
local HOME,PLACE,TICKS={}, {}, {} if OWN then for _,g in ipairs(build.skillsTab.socketGroupList) do TICKS[g]={g.set1,g.set2,g.set3} end for key,s in pairs(build.itemsTab.slots) do local it=build.itemsTab.items[s.selItemId] if it and it.base then HOME[s.selItemId]=it:BuildRaw() PLACE[key]=s.selItemId end end end
-- a piece that came off goes, unless something else of the character's still uses it, or a copied build would carry every one that was tried
local function tidy(old) local gone=build.itemsTab.items[old or 0] if not gone or HOME[old] then return end for _,s in pairs(build.itemsTab.slots) do if s.selItemId==old then return end end
  for id,set in pairs(build.itemsTab.itemSets) do if id~=build.itemsTab.activeItemSetId then for _,s in pairs(set) do if type(s)=="table" and s.selItemId==old then return end end end end build.itemsTab:DeleteItem(gone,true) end
local function bare1(slot) local s=build.itemsTab.slots[real(slot)] local old=s.selItemId s:SetSelItemId(0) tidy(old) end
local function equip(slot,raw) slot=real(slot) local old=build.itemsTab.slots[slot].selItemId if HOME[old]==raw then return end if PLACE[slot] and HOME[PLACE[slot]]==raw then build.itemsTab.slots[slot]:SetSelItemId(PLACE[slot]) tidy(old) return end
  for id,x in pairsSortByKey(HOME) do local free=x==raw for _,s in pairs(build.itemsTab.slots) do free=free and s.selItemId~=id end if free then build.itemsTab.slots[slot]:SetSelItemId(id) tidy(old) return end end
  build.itemsTab:CreateDisplayItemFromRaw(raw) local it=assert(build.itemsTab.displayItem,slot) build.itemsTab:AddDisplayItem(true) build.itemsTab.slots[slot]:SetSelItemId(it.id) tidy(old) end
for slot,raw in pairs(L.start or {}) do equip(slot,raw) end for slot,raw in pairs(L.items or {}) do equip(slot,raw) end
-- plain armour of the class's own kind, no rolls on it: without any, passives for Armour, Evasion and Energy Shield would look worthless
local KIND=({Warrior="Armour",Ranger="Evasion",Huntress="Evasion",Sorceress="Energy Shield",Witch="Energy Shield",Mercenary="Armour/Evasion",Duelist="Armour/Evasion",Monk="Evasion/Energy Shield",Shadow="Evasion/Energy Shield",Druid="Armour/Energy Shield"})[J.class]
local WORN={}
if not OWN and os.getenv("WIW_ARMOUR") then for _,s in ipairs({"Body Armour","Helmet","Gloves","Boots"}) do if not (L.items or {})[s] and not (L.start or {})[s] then local b,bn for _,x in pairs(data.itemBases) do local nm=x.name local r=x.req and x.req.level or 0
  if nm and not nm:match("^Runeforged") and x.type==s and x.subType==KIND and r<=build.characterLevel and not x.hidden and (not b or r>b or r==b and nm<bn) then b,bn=r,nm end end
  if bn then equip(s,"Rarity: NORMAL\n"..bn) WORN[s]=bn end end end end
local GL=L.gemLevel local also={}
if not OWN then
local t=J.skill.." "..GL.."/0 1" for _,g in ipairs(J.also or {}) do also[#also+1]=g end
for _,st in ipairs(J.steps) do if st.kind=="support" then t=t.."\n"..st.name.." 1/0 1" elseif st.group then also[#also+1]=(st.group:gsub("{gem}",tostring(GL))) end end
wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(t) for _,g in ipairs(also) do build.skillsTab:PasteSocketGroup(g) end
if J.part then pickPart(build.skillsTab.socketGroupList[1].gemList[1],J.part) end
build.mainSocketGroup=1 end refresh() refresh()
local KEY=OWN and "TotalDPS" or J.measure=="dot" and "TotalDot" or J.measure=="poison" and dofile(here.."poison.lua") or J.measure=="minion" and dofile(here.."minion.lua") or "TotalDPS"
local calc=build.calcsTab:GetMiscCalculator()
local T={"Physical","Fire","Cold","Lightning","Chaos"}
-- an attribute passive gives +5 of one of three: "id:2" asks for its second choice
local turned={}
local function node(k) local id,c=tostring(k):match("^(%d+):(%d)$") if not id then return assert(build.spec.nodes[tonumber(k)],k) end
  if not turned[k] then local n=copyTableSafe(build.spec.tree.nodes[tonumber(id)],true,true) build.spec:ReplaceNode(n,n.options[tonumber(c)]) build.spec.tree:ProcessStats(n) n.alloc=false turned[k]=n end return turned[k] end
-- how far a Resistance is under the usual 75%, or under its own maximum where that is lower
local function short(o,k) return math.max(0,math.min(o["Missing"..k.."Resist"] or 0,75-(o[k.."Resist"] or 0))) end
local function figures(add,wear,drop) local ok,o=pcall(calc,{addNodes=add,removeNodes=drop,repSlotName=wear and real(wear.slot),repItem=wear and wear.item}) if not ok then return {err=tostring(o)} end
  -- a whole character: what the skill hits for and its damage over time, each second. Path of Building's own "combined" figure is damage a hit for some skills
  local boost=o.AncestralEmpowermentDamageEffect or 1 local d=(o[KEY] or 0)*boost local ofMinion if OWN then local m=o.Minion or {} m=(m.TotalDPS or 0)+(m.TotalDotDPS or 0) d=d+(o.TotalDotDPS or 0) if m>d then d,ofMinion=m,true end end
  -- as on the build pages: Path of Building works this one out but leaves it out of the damage
  local r={d=d,minion=ofMinion,boost=boost~=1 and boost or nil,life=o.Life or 0,es=o.EnergyShield or 0,mana=o.Mana or 0,regen=o.ManaRegenRecovery or 0,cost=(o.ManaCost or 0)>0 and o.ManaCost or (o.Speed or 0)>0 and (o.ManaPerSecondCost or 0)/o.Speed or 0,lc=o.LifeCost or 0,lr=o.LifeRegenRecovery or 0,speed=o.Speed or 0,hit=o.MainHand and o.MainHand.AccuracyHitChance or o.HitChance,crit=o.CritChance,
    ehp=o.TotalEHP or 0,str=o.Str,dex=o.Dex,int=o.Int,rs=o.ReqStr or 0,rd=o.ReqDex or 0,ri=o.ReqInt or 0,walk=o.MovementSpeedMod,miss={Fire=short(o,"Fire"),Cold=short(o,"Cold"),Lightning=short(o,"Lightning")},mh={}}
  for i,t in ipairs(T) do r.mh[i]=o[t.."MaximumHitTaken"] or 0 end return r end
-- the pieces a line is tried on: what is worn, or a plain one where the character has none on
-- genesis_tree tags: Path of Building puts them on every ring and belt, but those lines only come on ones grown on the Genesis Tree
local function fits(mod,tags) for i,k in ipairs(mod.weightKey or {}) do if (tags[k] and not k:match("^genesis_tree")) or k=="default" then return (mod.weightVal[i] or 0)>0 end end return false end
local function pieces() local out={} local bow=false
  for nm,s in pairs(build.itemsTab.slots) do local it=build.itemsTab.items[s.selItemId] local slot=shown(nm) if it and it.base and slot then local raw=it.raw if raw:match("Rarity: NORMAL") then raw="Rarity: RARE\nPlain Piece\n"..raw:gsub("^[^\n]*\n","").."\nImplicits: 0" end out[slot]={name=it.base.name,raw=raw,tags=it.base.tags} if it.base.type=="Bow" then bow=true end end end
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
local function mainGroup() return build.skillsTab.socketGroupList[build.mainSocketGroup] end
local function isSupport(g) return g.gemData and g.gemData.grantedEffect and g.gemData.grantedEffect.support or false end
-- the main skill's group with these support gems instead of its own. A gem that was there keeps its level and quality
local kept={}
local function ownGroup(names) local g=mainGroup() local l,was={}, {} for _,x in ipairs(g.gemList) do if isSupport(x) then local n=x.gemData.name if not (was[n] and was[n].enabled) then was[n]=x end kept[n]=was[n] else l[#l+1]=x end end
  for _,n in ipairs(names) do local g=was[n] or kept[n] if g then g.enabled=true end l[#l+1]=g or {nameSpec=n,level=1,quality=0,enabled=true,enableGlobal1=true,enableGlobal2=true,count=1} end g.gemList=l build.skillsTab:ProcessSocketGroup(g) end
local function group(names) if OWN then return ownGroup(names) end local g=J.skill.." "..GL.."/0 1" for _,s in ipairs(names) do g=g.."\n"..s.." 1/0 1" end
  wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(g)
  if J.spectre then wipeTable(build.spectreList) build.spectreList[1]=J.spectre.id local sg=build.skillsTab.socketGroupList[1]
    sg.gemList[1]={gemId="Metadata/Items/Gems/SkillGemSummonSpectre",level=GL,quality=0,enabled=true,enableGlobal1=true,count=1,statSet={index=1},skillMinion=J.spectre.id,skillMinionSkill=J.spectre.skill} build.skillsTab:ProcessSocketGroup(sg) end
  for _,x in ipairs(also) do build.skillsTab:PasteSocketGroup(x) end
  if J.part then pickPart(build.skillsTab.socketGroupList[1].gemList[1],J.part) end build.mainSocketGroup=1 end
local function setOf(l) local s={} for _,k in ipairs(l) do s[node(k)]=true end return s end
local function worn(slot) local s=build.itemsTab.slots[real(slot)] return s and build.itemsTab.items[s.selItemId] end
local function twoHands(it) return it and it.base.tags and it.base.tags.twohand and it.type~="Bow" end
-- the skill being counted of a loaded character, by what it is and not by its place: a weapon brings skills of its own, and another weapon puts them in another order
local numOf,keyOf={}, {}
local function keys() local out,seen={}, {} for i,g in ipairs(build.skillsTab.socketGroupList) do local l={(g.source or ""):gsub("^Item:.*","Item"),g.slot or "",g.label or ""}
  for _,x in ipairs(g.gemList) do if not isSupport(x) then local e=data.skills[x.skillId] l[#l+1]=e and e.name or x.nameSpec or "" end end local k=table.concat(l,"|") seen[k]=(seen[k] or 0)+1 k=k.."#"..seen[k] out[i]=k if not numOf[k] then keyOf[#keyOf+1]=k numOf[k]=#keyOf end end return out end
local function supportsOf(g) local l={} for _,x in ipairs(g and g.gemList or {}) do if isSupport(x) and x.enabled then l[#l+1]=x.gemData.name end end return l end
local function choose() local ks=keys() for i,k in ipairs(ks) do if k==cur.key then local g=build.skillsTab.socketGroupList[i] if build.mainSocketGroup~=i or cur.g~=g then build.mainSocketGroup=i
  if cur.g and cur.g~=g then ownGroup(cur.sup) end cur.g=g g.mainActiveSkill=cur.k refresh()
  local s=cur.p and g.displaySkillList[cur.k] if s then local src=s.activeEffect.srcInstance src.statSet=src.statSet or {} src.statSet.index=cur.p src.statSet[s.activeEffect.grantedEffect.id]=cur.p end refresh() refresh() end cur.ws=cur.ws or build.calcsTab.mainEnv.weaponSet
  if build.calcsTab.mainEnv.weaponSet~=cur.ws then build.itemsTab.activeItemSet.weaponSet=cur.ws refresh() refresh() end return build.calcsTab.mainEnv.weaponSet==cur.ws end end return false end -- a weapon it can't use sends Path of Building to the other set, whose figures are not what was asked
local function change(q) local out={gems={},items={}} if q.supports and not OWN then group(q.supports) end
  if q.mods then local keep={} out.lines={} for _,x in ipairs(q.mods) do local l,rest=modLib.parseMod(x) local ok=l and #l>0 and not (rest and rest:match("%S")) out.lines[#out.lines+1]=ok and true or false if ok then keep[#keep+1]=x end end
    if OWN then lines(table.concat(keep,"\n")) else build.configTab.input.customMods=table.concat(keep,"\n") end build.configTab:BuildModList() end
  local put={} for slot,raw in pairs(q.items or {}) do put[#put+1]={slot,raw} end table.sort(put,function(a,b) return a[1]<b[1] end) out.cleared={}
  for _,x in ipairs(put) do local slot,raw=x[1],x[2] if raw=="" then bare1(slot) else
    local ok,it=pcall(function() return new("Item"):Item(raw) end) if not ok or not it or not it.base then out.bad="unread" else
      if slot=="any" then slot=it.base.tags.focus and "Weapon 2" or it:GetPrimarySlot() if slot=="Ring 1" and worn("Ring 1") and not worn("Ring 2") then slot="Ring 2" end end -- a piece just pasted goes where it belongs
      out.req=math.max(out.req or 0,it.requirements and it.requirements.level or 0)
      if it.type=="Jewel" or it.type=="Flask" or it.type=="Charm" then out.bad="kind" elseif not slot or not build.itemsTab.slots[slot] then out.bad="slot" elseif not build.itemsTab:IsItemValidForSlot(it,real(slot)) then out.bad=slot=="Weapon 2" and twoHands(worn("Weapon 1")) and "hands" or "slot" else
        equip(slot,raw) if slot=="Weapon 1" and worn("Weapon 2") and not build.itemsTab:IsItemValidForSlot(worn("Weapon 2"),real("Weapon 2")) then bare1("Weapon 2") out.cleared[1]="Weapon 2" end -- Path of Building knows who may hold what beside it
        out.items[slot]=it.name end end end end
  for g,x in pairs(TICKS) do g.set1,g.set2,g.set3=x[1],x[2],x[3] end -- Path of Building unticks a weapon set a skill can't use, and would not tick it again
  refresh() if q.items or q.mods then refresh() end
  if OWN then out.gone=not choose() or nil if q.supports and not out.gone then group(q.supports) cur.sup=q.supports refresh() refresh() end end calc=build.calcsTab:GetMiscCalculator()
  if q.supports then local l=(OWN and mainGroup() or build.skillsTab.socketGroupList[1]).gemList local skip=#l-#q.supports for i,nm in ipairs(q.supports) do local g=l[i+skip] local on=false for _,v in pairs(g and g.supportEffect and g.supportEffect.isSupporting or {}) do on=on or v end if not on then out.gems[#out.gems+1]=nm end end end
  return out end
-- what each line on the pieces worn is worth: the figures without it. Only Magic and Rare pieces, whose lines could be others
local function mine(s) local out={} for key,sl in pairsSortByKey(build.itemsTab.slots) do local it,nm=build.itemsTab.items[sl.selItemId],shown(key)
  if it and it.base and nm and not nm:match("Flask") and not nm:match("Charm") and it.type~="Jewel" and (it.rarity=="RARE" or it.rarity=="MAGIC") then local raw=it:BuildRaw()
    for i,m in ipairs(it.explicitModLines) do local x=new("Item"):Item(raw) x.crafted=nil table.remove(x.explicitModLines,i) x:BuildAndParseRaw() out[#out+1]={slot=nm,i=i,item=it.title or it.name,line=m.range and itemLib.applyRange(m.line,m.range,m.valueScalar) or m.line,without=figures(s,{slot=nm,item=x})} end end end return {base=figures(s),lines=out} end
-- of these lines, the ones that can all come off together with nothing changed: four Resistance lines may each do nothing alone, and a lot between them
local function idle(q) local s=setOf(q.set or {}) local base=figures(s) local was,off,out={}, {}, {}
  local function same(f) local function even(a,b) return a==b or math.abs((a or 0)/(b or 1)-1)<0.001 end if f.err or not (even(f.d,base.d) and even(f.life,base.life) and even(f.es,base.es) and even(f.ehp,base.ehp)) then return false end for i,v in ipairs(f.mh) do if not even(v,base.mh[i]) then return false end end return true end
  local function without(slot) local x=new("Item"):Item(was[slot]) x.crafted=nil for i=#x.explicitModLines,1,-1 do if off[slot][i] then table.remove(x.explicitModLines,i) end end x:BuildAndParseRaw() return x:BuildRaw() end
  for k,l in ipairs(q.lines) do local slot=l.slot if not was[slot] then was[slot]=worn(slot):BuildRaw() off[slot]={} end off[slot][l.i]=true
    local f=figures(s,{slot=slot,item=new("Item"):Item(without(slot))}) if same(f) then out[#out+1]=k equip(slot,without(slot)) refresh() refresh() calc=build.calcsTab:GetMiscCalculator() else off[slot][l.i]=nil end end
  for slot,raw in pairs(was) do equip(slot,raw) end refresh() refresh() calc=build.calcsTab:GetMiscCalculator() return {idle=out} end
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
-- the character as it came: every skill that can be the main one, and what is worn, taken and socketed
local function own() local out={class=build.spec.curClassName,asc=build.spec.curAscendClassName,level=build.characterLevel,part=mainGroup() and mainGroup().mainActiveSkill,skills={},items={},ids={},gems={}}
  local ks=keys() out.main=numOf[ks[build.mainSocketGroup] or ""]
  for i,g in ipairs(build.skillsTab.socketGroupList) do local n=numOf[ks[i]] if g.enabled then for k,s in ipairs(g.displaySkillList or {}) do local e,src=s.activeEffect.grantedEffect,s.activeEffect.srcInstance local sets=src and e.statSets or {}
    local at=src and src.statSet and (src.statSet[e.id] or src.statSet.index) or 1 if n==out.main and k==(out.part or 1) and sets[2] then out.hit=at end
    if sets[2] then for p,x in ipairs(sets) do out.skills[#out.skills+1]={g=n,k=k,p=p,name=e.name,label=x.label,slot=g.slot} end else out.skills[#out.skills+1]={g=n,k=k,name=e.name,slot=g.slot} end end end end
  for key,s in pairs(build.itemsTab.slots) do local it,nm=build.itemsTab.items[s.selItemId],shown(key) if it and it.base and nm then out.items[nm]={name=it.title or it.name,base=it.base.name,rarity=it.rarity,raw=it:BuildRaw()} end end
  for id,n in pairs(build.spec.allocNodes) do if n.type~="ClassStart" and n.type~="AscendClassStart" then if n.ascendancyName then out.ascs=(out.ascs or 0)+1 else out.ids[#out.ids+1]=id end end end table.sort(out.ids)
  for _,g in ipairs(mainGroup() and mainGroup().gemList or {}) do if isSupport(g) and g.enabled then out.gems[#out.gems+1]=g.gemData.name end end return out end
-- an ascendancy and its passives, taken for good. What hangs on something you keep up is counted as the build pages count it
local UP={["Gathering Winds"]={multiplierTailwind=10},["Eldritch Empowerment"]={eldritchEmpowermentSacrifice=true}}
local bare,put={}, {}
local kept0={} -- a loaded character's own ascendancy passives: what hangs on something kept up stays as that character's file has it
local function undoUp() for k,v in pairs(put) do build.configTab.input[k]=v.was end put={} end
-- Path of Building hands its own table back when it restores a state, so each restore gets a copy, or the choices made since would be written into it
local function restore(st) local c=copyTable(st,true) for _,k in ipairs({"hashList","weaponSets","hashOverrides","masteryEffects"}) do c[k]=copyTable(st[k] or {},true) end build.spec:RestoreUndoState(c) end
local function take(t) local sp=build.spec local id,c=tostring(t):match("^(%d+):?(%d*)$") local n=assert(sp.nodes[tonumber(id)],"no such passive") assert(n.ascendancyName==sp.curAscendClassName,"not in this ascendancy")
  if c~="" then sp:SwitchVariantNode(n.id,assert(n.options[tonumber(c)],"no such choice").effectId) n=sp.nodes[n.id] end
  if not n.alloc then assert(n.path,"no way there") sp.allocMode=n.isOnlyWeaponSet and 1 or 0 sp:AllocNode(n) sp.allocMode=0 end
  for k,v in pairs(kept0[tostring(t)] or UP[sp.tree.nodes[n.id].dn] or {}) do put[k]=put[k] or {was=build.configTab.input[k]} build.configTab.input[k]=v end return n.id end
local function settle() build.configTab:BuildModList() refresh() refresh() calc=build.calcsTab:GetMiscCalculator() end
local function ascend(q) local sp=build.spec local name=q.name or sp.curAscendClassName
  local function clean(n) if bare[n] then restore(bare[n]) else bare[n]=sp:CreateUndoState() end end -- how it stood before anything was taken in it
  clean(sp.curAscendClassName) if name~=sp.curAscendClassName then local k for i,c in pairs(sp.curClass.classes) do if c.name==name then k=i end end assert(k,"no such ascendancy") sp:SelectAscendClass(k) clean(name) end
  undoUp() local want,has,way={}, {} for _,t in ipairs(q.take or {}) do want[#want+1]={t,take(t)} has[want[#want][2]]=true end
  -- what the way to the last one gives without it. A passive that gives a skill, or that counts on something kept up, has to come off for that
  local last=want[#want] local n=last and sp.nodes[last[2]] local set=setOf(q.set or {}) local hard=n and ((n.sd[1] or ""):match("^Grants Skill") or UP[sp.tree.nodes[n.id].dn])
  if q.way and n and hard then sp:DeallocSingleNode(n) sp:BuildAllDependsAndPaths() undoUp() for k=1,#want-1 do take(want[k][1]) end settle() way=figures(set) take(last[1]) end
  settle() local out={name=name,on={},spent=select(2,sp:CountAllocNodes()),now=figures(set)}
  if q.way and n and not hard then way=figures(set,nil,{[sp.nodes[last[2]]]=true}) end out.way=way
  for _,w in ipairs(want) do if sp.nodes[w[2]].alloc then out.on[#out.on+1]=w[1] end end
  for id,x in pairs(sp.allocNodes) do local t=sp.tree.nodes[id] if x.ascendancyName==name and t and t.isMultipleChoiceVariant and not has[id] then -- a choice met on the way: say which it is, so it can be seen and changed
    for i,o in ipairs(t.options) do if sp.hashOverrides[id] and sp.hashOverrides[id].variantEffectId==o.effectId then out.on[#out.on+1]=id..":"..i end end end end
  return out end
-- the ascendancies this class has, and every passive of one of them that is more than a step on the way
local function ascendancy() local sp=build.spec local out={name=sp.curAscendClassName,names={},nodes={},spent=select(2,sp:CountAllocNodes())} local some={} for id,t in pairs(sp.tree.nodes) do if t.ascendancyName and t.sd and t.sd[1] then some[t.ascendancyName]=true end end
  for k,c in pairs(sp.curClass.classes) do if k~=0 and some[c.name] then out.names[#out.names+1]=c.name end end table.sort(out.names)
  for id,n in pairs(sp.nodes) do local t=sp.tree.nodes[id] if n.ascendancyName==sp.curAscendClassName and t and t.sd and t.sd[1] and (n.path or n.alloc) and (n.type=="Notable" or n.isOnlyWeaponSet or t.isMultipleChoiceOption or t.isMultipleChoiceVariant) then
    local o if t.isMultipleChoiceVariant then o={} for i,x in ipairs(t.options) do o[i]={n=x.dn or x.name,sd=x.sd or x.stats} end end out.nodes[#out.nodes+1]={id=id,n=t.dn,sd=t.sd,o=o,on=n.alloc or nil} end end
  table.sort(out.nodes,function(a,b) return a.id<b.id end) return out end
-- a loaded character's own ascendancy passives, taken off and put back one by one so that any of them can be changed. Only if that gives the very same character
local function mineAsc() local sp=build.spec local name=sp.curAscendClassName local was,take=sp:CreateUndoState(),{} if name=="None" then return {on={}} end
  for id,n in pairs(sp.allocNodes) do local t=sp.tree.nodes[id] if n.ascendancyName==name and n.type~="AscendClassStart" and t and t.sd and t.sd[1] and (n.type=="Notable" or n.isOnlyWeaponSet or t.isMultipleChoiceOption or t.isMultipleChoiceVariant) then
    local c if t.isMultipleChoiceVariant then for i,o in ipairs(t.options) do if sp.hashOverrides[id] and sp.hashOverrides[id].variantEffectId==o.effectId then c=i end end end take[#take+1]=c and id..":"..c or tostring(id) local up={} for k in pairs(UP[t.dn] or {}) do up[k]=build.configTab.input[k] end kept0[take[#take]]=up end end table.sort(take)
  local function same(a,b) if a.err or b.err then return false end for _,k in ipairs({"d","life","es","ehp","mana"}) do if math.abs((a[k] or 0)-(b[k] or 0))>1e-6*math.max(1,math.abs(b[k] or 0)) then return false end end return true end
  local spent,base=select(2,sp:CountAllocNodes()),figures({}) local empty=sp:CreateUndoState() local ids={} for _,id in ipairs(empty.hashList) do local n=sp.nodes[id] if n.ascendancyName==name and n.type~="AscendClassStart" then empty.weaponSets[id]=nil empty.hashOverrides[id]=nil else ids[#ids+1]=id end end empty.hashList=ids
  -- the stacks that file counts belong to the passive that gives them, and come off with it
  local input={} for _,u in pairs(kept0) do for k,v in pairs(u) do input[k]=v end end for k in pairs(input) do build.configTab.input[k]=nil end
  bare[name]=empty local ok,r=pcall(ascend,{take=take}) if ok and r.spent==spent and #r.on==#take and same(r.now,base) then return {on=r.on} end
  kept0={} undoUp() for k,v in pairs(input) do build.configTab.input[k]=v end bare[name]=was restore(was) settle() return {on={},fixed=true} end
-- the build as Path of Building saves one, with these passives taken in it. Afterwards the tree is as it was
local function save(l,turn) local sp=build.spec local was=sp:CreateUndoState() local ids={} for _,k in ipairs(l) do local id,c=tostring(k):match("^(%d+):?(%d?)$") id=tonumber(id)
    if sp.nodes[id] and not sp.nodes[id].alloc then ids[#ids+1]=id if sp.nodes[id].isAttribute then sp:SwitchAttributeNode(id,tonumber(c) or turn or 1) end end end
  local now=sp:CreateUndoState() for _,id in ipairs(ids) do now.hashList[#now.hashList+1]=id end sp:RestoreUndoState(now) refresh()
  local tab,away=build.itemsTab,{} for id in pairs(HOME) do local on=false for _,s in pairs(tab.slots) do on=on or s.selItemId==id end for i,z in pairs(tab.itemSets) do if i~=tab.activeItemSetId then for _,s in pairs(z) do on=on or type(s)=="table" and s.selItemId==id end end end if not on then away[id]=tab.items[id] end end
  local order=tab.itemOrderList tab.itemOrderList={} for _,id in ipairs(order) do if not away[id] then table.insert(tab.itemOrderList,id) end end for id in pairs(away) do tab.items[id]=nil end
  local x=build:SaveDB("code") tab.itemOrderList=order for id,it in pairs(away) do tab.items[id]=it end -- its own pieces that are off are not part of the copy
  sp:RestoreUndoState(was) refresh() refresh() calc=build.calcsTab:GetMiscCalculator() return x end
local function say(x) io.stdout:write(json.encode(x),"\n") io.stdout:flush() end
if CHECK then CHECK(json,KEY,read) end
local OWNED=OWN and own() or nil if OWN then cur={key=keyOf[OWNED.main],k=OWNED.part or 1,p=OWNED.hit,g=mainGroup(),sup=supportsOf(mainGroup()),ws=build.calcsTab.mainEnv.weaponSet} end
say({ready=true,worn=WORN,kind=KIND,key=KEY,level=build.characterLevel,own=OWNED})
for line in io.stdin:lines() do local q=json.decode(line)
  if q.cmd=="eval" then local out={} for i,l in ipairs(q.sets) do out[i]=figures(setOf(l)) end say(out)
  elseif q.cmd=="distance" then build.configTab.input.enemyDistance=q.tenths build.configTab:BuildModList() refresh() refresh() calc=build.calcsTab:GetMiscCalculator() say({ok=true})
  elseif q.cmd=="near" then local s=setOf(q.set) local out={base=figures(s),add={},drop={}}
    for i,k in ipairs(q.add or {}) do local n=node(k) s[n]=true out.add[i]=figures(s) s[n]=nil end
    for i,k in ipairs(q.drop or {}) do local n=node(k) s[n]=nil out.drop[i]=figures(s) s[n]=true end say(out)
  elseif q.cmd=="change" then local r=change(q) r.now=r.gone and {err="gone"} or figures(setOf(q.set or {})) say(r)
  elseif q.cmd=="main" then cur={key=keyOf[q.g],k=q.k,p=q.p} build.mainSocketGroup=0 if choose() then calc=build.calcsTab:GetMiscCalculator() cur.sup=supportsOf(cur.g) local o=own() o.now=figures({}) say(o) else say({error="gone"}) end
  elseif q.cmd=="pick" then say(pick(q))
  elseif q.cmd=="supports" then local ms=build.calcsTab.mainEnv.player.mainSkill local l={} for _,g in pairs(build.data.gems) do local e=g.grantedEffect if e and e.support and not e.hidden and calcLib.canGrantedEffectSupportActiveSkill(e,ms) then l[#l+1]={g.name,e.description,e.isLineage and 1 or 0} end end table.sort(l,function(a,b) return a[1]<b[1] end) say(l)
  elseif q.cmd=="lines" then say(rolls())
  elseif q.cmd=="save" then say({xml=save(q.set or {},q.turn)})
  elseif q.cmd=="ascend" then local ok,r=pcall(ascend,q) say(ok and r or {error=tostring(r)}) -- the next one starts from the bare ascendancy again
  elseif q.cmd=="mineasc" then local ok,r=pcall(mineAsc) say(ok and r or {error=tostring(r)})
  elseif q.cmd=="ascendancy" then say(ascendancy())
  elseif q.cmd=="idle" then say(idle(q))
  elseif q.cmd=="mine" then say(mine(setOf(q.set or {})))
  elseif q.cmd=="wear" then local s,out=setOf(q.set),{} for i,raw in ipairs(q.raws) do local it=new("Item"):Item(raw) assert(it.base,raw) out[i]=figures(s,{slot=q.slot,item=it}) end say(out)
  elseif q.cmd=="tree" then local out={nodes={},keystones={},radii={}} for id,n in pairs(build.spec.nodes) do if n.path or n.type=="ClassStart" or n.type=="Socket" then local l={} for _,m in ipairs(n.linked or {}) do l[#l+1]=m.id end
      local rings if n.type=="Socket" and n.nodesInRadius then rings={} for i,set in pairs(n.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rings[tostring(i)]=r end end
      local c if n.isAttribute and n.options then c={} for i,x in ipairs(n.options) do c[i]=x.dn or x.name end end
      out.nodes[#out.nodes+1]={id=n.id,n=n.dn,t=n.type,asc=n.ascendancyName,sd=n.sd,l=l,x=n.x,y=n.y,start=n.type=="ClassStart" and n.alloc or nil,attr=n.isAttribute,choices=c,dist=n.pathDist,lock=n.unlockConstraint and true or nil,rings=rings} end end
    for nm,k in pairs(build.spec.tree.keystoneMap) do local kn=build.spec.nodes[k.id] or k if kn.nodesInRadius then local rr={} for i,set in pairs(kn.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rr[tostring(i)]=r end out.keystones[nm]={id=k.id,rings=rr} end end
    for i,r in ipairs(data.jewelRadius) do out.radii[i]={label=r.label,inner=r.inner,outer=r.outer} end say(out)
  else say({err="?"}) end end
