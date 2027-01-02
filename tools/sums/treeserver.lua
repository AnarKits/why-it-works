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
--   {"cmd":"gems","at":2,"names":[names],"set":[ids]}  the figures with each of these support gems in place of the second ("" for an empty socket), or beside them all when "at" is left out
--   {"cmd":"supports"}                 every support gem this skill can use
--   {"cmd":"save","set":[ids]}        the build as Path of Building saves one, these passives taken
--   {"cmd":"ascend","name":"Titan","take":["id",..],"set":[ids]}  from here on this ascendancy (or "None"), with these of its passives and the way to each. "id:2" is the second
--                                      choice of a passive that offers several. Its figures, the points it takes, and which of them are on. Left out, the name stays as it is
--   {"cmd":"hold","with":{as change, and "asc":{"name":..,"take":[ids]}},"back":{the same, as the build is}}  the figures with all of that on, and then the build as it was
--   {"cmd":"asctry","take":[ids],"try":"id","set":[ids]}  one ascendancy passive beside those taken: its figures and its way's, and then the build as it was
--   {"cmd":"weigh","raws":[item text,...],"set":[ids],"quick":true if a rough order will do}  pasted pieces, each held up against what is worn in every place it could go. Nothing is put on
--     or with "worlds":[{"on":{slot:item text},"raws":[...]}] in place of "raws": the same with other pieces already on, one answer for each, and everything as it was afterwards (see beside)
--   {"cmd":"waits","set":[ids]}      lines on the uniques worn that wait for something nothing in the build gives (waits.lua): the piece, its line, what it waits for, and gems that would
--   {"cmd":"mine","set":[ids],"slot":"Belt"}  what each line on the Magic and Rare pieces worn (or on that one) is worth: the figures without it
--   {"cmd":"bare","set":[ids],"slots":["Belt",...]}  the figures with nothing in each of those slots, one at a time
--   {"cmd":"idle","set":[ids],"lines":[{"slot":"Belt","i":2},...]}  which of those lines can all come off together with nothing changed
--   {"cmd":"main","g":2,"k":1}         for a whole character: count this skill from here on
--   {"cmd":"config","input":{name: value}}  one of Path of Building's own settings, from here on: which boss, how far away, and every "is the enemy ..?"
--   {"cmd":"assume","set":[ids]}      the settings that ask about something in this build, and the figures with each one the other way round
--   {"cmd":"trylines","tries":[[lines],...],"set":[ids]}  the figures with each of these lists of lines in place of the typed ones. Nothing is kept
--   {"cmd":"about","set":[ids]}       Resistances, what one hit of each kind takes, and the boss it is counted against
--   {"cmd":"why","set":[ids]}         where the damage figure comes from (chain.lua): steps that multiply out to it, and the lines behind each
--   {"cmd":"near","set":[ids],"add":[ids],"drop":[ids]}  the figures for the set, and with each one added or dropped alone
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,lv=... ; arg={} ; print=function() end
dofile("HeadlessWrapper.lua")
local here=(debug.getinfo(1,"S").source:match("@(.*/)") or "") HERE=here
local pickPart=dofile(here.."part.lua")
dofile(here.."misread.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J=read(jobf) local OWN=J.xml local MADE=not OWN and not J.levels[lv] and dofile(here.."level.lua")(J,tonumber(lv)) or nil local L=OWN and {} or MADE or J.levels[lv]
-- a whole character, as Path of Building exports it: {"xml":...} is loaded as it stands, and everything asked is a change to it
if OWN then
  local on=tonumber(OWN:match('<Tree[^>]-activeSpec="(%d+)"') or 1) local n=0
  OWN=OWN:gsub('(<Spec[^>]-treeVersion=")([^"]*)(")',function(a,v,c) n=n+1 if v~=latestTreeVersion then if n==on then error("OLDTREE") end v=latestTreeVersion end return a..v..c end) -- the trees not in use are never read
  loadBuildFromXML(OWN) runCallback("OnFrame") if not build or not build.spec or not build.calcsTab or launch.promptMsg then error("UNREAD") end
else newBuild() end
-- a file that never chose what to fight is counted by Path of Building against a level 82 endgame boss, and says nothing of it: only a choice other than that one is written down. Below level 65 that is nobody's fight: a boss of the character's own level is
local GUESSED=nil if OWN and build.characterLevel<65 and not (OWN:match('<ConfigSet[^>]-id="'..build.configTab.activeConfigSetId..'".-</ConfigSet>') or OWN:match("<Config.-</Config>") or ""):find('name="enemyIsBoss"',1,true) then build.configTab.input.enemyIsBoss="Boss" build.configTab:BuildModList() build.buildFlag=true runCallback("OnFrame") GUESSED=true end
build.itemsTab.CopyAnointsAndAugments=function() end -- a piece put on keeps its own runes and enchantments, never those of the piece before it
-- lines typed here go in a block of their own beside the character's
local BLOCK={title="Why it works",enabled=true,text=""}
local function lines(text) local l=build.configTab.configSets[build.configTab.activeConfigSetId].customModsList for i=#l,1,-1 do if l[i]==BLOCK then table.remove(l,i) end end BLOCK.text=text if text~="" then l[#l+1]=BLOCK end end
local PAIR,BIG="","\nYou can wield Two-Handed Axes, Maces and Swords in one hand"
if not OWN then
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(os.getenv("WIW_LEVEL") or lv) build.characterLevelAutoMode=false
-- two big swords in a job of our own: Path of Building drops the second as it loads unless something allows it. Trees without the passive have it taken off again below ("GIANT")
PAIR=L.items and L.items["Weapon 2"] and (L.items["Weapon 2"]:match("sword") or L.items["Weapon 2"]:match("Longsword")) and BIG or ""
build.configTab.input.customMods=table.concat(L.mods or {},"\n").."\n+135% to all Elemental Resistances"..PAIR build.configTab.input.enemyLevel=build.characterLevel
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
local KINDS={Warrior="Armour",Ranger="Evasion",Huntress="Evasion",Sorceress="Energy Shield",Witch="Energy Shield",Mercenary="Armour/Evasion",Duelist="Armour/Evasion",Monk="Evasion/Energy Shield",Shadow="Evasion/Energy Shield",Druid="Armour/Energy Shield"} local KIND=KINDS[J.class]
function PLAIN(cls,level) local out={} for _,s in ipairs({"Body Armour","Helmet","Gloves","Boots"}) do local b,bn for _,x in pairs(data.itemBases) do local nm=x.name local r=x.req and x.req.level or 0
  if nm and not nm:match("^Runeforged") and x.type==s and x.subType==KINDS[cls] and r<=level and not x.hidden and (not b or r>b or r==b and nm<bn) then b,bn=r,nm end end out[s]=bn end return out end
local WORN={}
if not OWN and os.getenv("WIW_ARMOUR") then for s,bn in pairsSortByKey(PLAIN(J.class,build.characterLevel)) do if not (L.items or {})[s] and not (L.start or {})[s] then equip(s,"Rarity: NORMAL\n"..bn) WORN[s]=bn end end end
local GL,GQ=L.gemLevel,0 local GL0=GL local also={}
if not OWN then
local t=J.skill.." "..GL.."/0 1" for _,g in ipairs(J.also or {}) do also[#also+1]=g end
for _,st in ipairs(J.steps) do if st.kind=="support" then t=t.."\n"..st.name.." 1/0 1" elseif st.group then also[#also+1]=(st.group:gsub("{gem}",tostring(GL))) end end
wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(t) for _,g in ipairs(also) do build.skillsTab:PasteSocketGroup(g) end
if J.part then pickPart(build.skillsTab.socketGroupList[1].gemList[1],J.part) end build.skillsTab.socketGroupList[1].mainActiveSkill=J.k or 1 -- "k": which of the skills one gem holds is counted
build.mainSocketGroup=1 end refresh() refresh()
if PAIR~="" then equip("Weapon 2",L.items["Weapon 2"]) refresh() refresh() end
local KEY=OWN and "TotalDPS" or J.measure=="dot" and "TotalDot" or J.measure=="poison" and dofile(here.."poison.lua") or J.measure=="minion" and dofile(here.."minion.lua") or "TotalDPS"
local calc=build.calcsTab:GetMiscCalculator()
local T={"Physical","Fire","Cold","Lightning","Chaos"}
-- an attribute passive gives +5 of one of three: "id:2" asks for its second choice
local turned={}
local function node(k) local id,c=tostring(k):match("^(%d+):(%d)$") if not id then return assert(build.spec.nodes[tonumber(k)],k) end
  if not turned[k] then local n=copyTableSafe(build.spec.tree.nodes[tonumber(id)],true,true) build.spec:ReplaceNode(n,n.options[tonumber(c)]) build.spec.tree:ProcessStats(n) n.alloc=false turned[k]=n end return turned[k] end
-- how far a Resistance is under the usual 75%, or under its own maximum where that is lower
local function short(o,k) return math.max(0,math.min(o["Missing"..k.."Resist"] or 0,75-(o[k.."Resist"] or 0))) end
local worn,twoHands
-- exactly these passives. A pasted character stands in Path of Building with its own tree taken, so what is not asked for has to be taken off as well, and what it has already is not added twice
local function over(set,drop) local add,off={}, {} for n in pairs(set or {}) do if build.spec.allocNodes[n.id]~=n then add[n]=true end end
  for _,n in pairs(build.spec.allocNodes) do if not n.ascendancyName and n.type~="ClassStart" and n.type~="AscendClassStart" and not (set and set[n]) then off[n]=true end end
  for n in pairs(drop or {}) do off[n]=true end return add,off end
-- a two-hander and something in the off hand need Giant's Blood: without it the off hand comes off. Path of Building's own quick look counts both on
-- one of our own jobs with two big weapons: the second counts only in a tree that has the passive, unless a piece or a line typed in allows it
local GIANT if not OWN then for id,n in pairs(build.spec.nodes) do if n.dn=="Giant's Blood" then GIANT=n end end end
local function big(it) return it and it.type:match("^Two Hand") and (it.base.tags.sword or it.base.tags.axe or it.base.tags.mace) and true or false end
local function handless(set,drop) local a,b=worn("Weapon 1"),worn("Weapon 2") if not OWN then if not (a and b and (big(a) or big(b))) or GIANT and set and set[GIANT] and not (drop and drop[GIANT]) then return false end
    local n=0 for _,t in ipairs(build.calcsTab.mainEnv.modDB:Tabulate("FLAG",nil,"GiantsBlood")) do if not tostring(t.mod.source):match("^Tree:") then n=n+1 end end return n<=(PAIR~="" and 1 or 0) end if not (a and b and twoHands(a)) or b.type=="Quiver" then return false end
  local any=false for _,t in ipairs(build.calcsTab.mainEnv.modDB:Tabulate("FLAG",nil,"GiantsBlood")) do any=true local id=tonumber(tostring(t.mod.source):match("^Tree:(%d+)")) if not id then return false end for n in pairs(set or {}) do if n.id==id and not (drop and drop[n]) then return false end end end return any end
local COMBO -- skills that work together, for a job that asks for them (combos.lua)
-- what one use can touch, as Path of Building has it: how wide (metres), and how many more a projectile goes on to. Left out where there is none
local function reachOf(o) local function n(v) v=tonumber(v) return v and v>0 and v or nil end local r={r=n(o.AreaOfEffectRadiusMetres),a=n(o.AreaOfEffectMod) --[[ how big its area is against its own, where no width is known ]],c=n(o.ChainMax),p=n(o.PierceCount),k=n(o.ForkCountMax),s=n(o.SplitCount),many=n(o.ProjectileCount)} return next(r) and r or nil end
local function figures(set,wear,drop) if not wear and handless(set,drop) then wear={slot="Weapon 2"} end if COMBO then COMBO.sync(wear) end local add,off=over(set,drop) local how={addNodes=add,removeNodes=off,repSlotName=wear and real(wear.slot),repItem=wear and wear.item} local ok,o=pcall(calc,how) if not ok then return {err=tostring(o)} end
  -- "once" in a job: one hit of it, for a skill whose uses a second nobody can say. "any": a skill whose page we have not made, counted as a whole character's is
  -- a whole character: what the skill hits for and its damage over time, each second. Path of Building's own "combined" figure is damage a hit for some skills
  local boost=o.AncestralEmpowermentDamageEffect or 1 local d=(o[KEY] or 0)*boost local ofMinion if J.once then d=(o.AverageDamage or 0)*boost elseif OWN or J.any and J.measure~="dot" then local m=o.Minion or {} m=(m.TotalDPS or 0)+(m.TotalDotDPS or 0) d=d+(o.TotalDotDPS or 0) if m>d then d,ofMinion=m,true end end
  -- the other hit of the same skill, where something in the build lets it land: the whole sum again with that hit chosen
  local more if COMBO then d,more=COMBO.damage(d,function(part) local gi=build.calcsTab.mainEnv.player.mainSkill.activeEffect.srcInstance local a,b=gi.statSet,gi.statSetCalcs gi.statSet,gi.statSetCalcs=nil,nil pickPart(gi,part) local fine,x=pcall(calc,how) if type(J.part)=="table" then pickPart(gi,J.part) end gi.statSet,gi.statSetCalcs=a,b if not fine then return 0,0 end local e=x.AncestralEmpowermentDamageEffect or 1 local hit=(x.AverageDamage or 0)*e return J.once and hit or (x.TotalDPS or 0)*e,hit end,o,
    -- another skill of the build, counted in the main one's place for a moment
    function(name,part) for i,g in ipairs(build.skillsTab.socketGroupList) do local gi=g.gemList and g.gemList[1] if (g.enabled or g.why) and not g.gone and gi and (gi.gemData and gi.gemData.name or gi.nameSpec)==name then local was,a,b,on=build.mainSocketGroup,gi.statSet,gi.statSetCalcs,g.enabled g.enabled=true gi.statSet,gi.statSetCalcs=nil,nil pickPart(gi,part) build.mainSocketGroup=i
      local fine,x=pcall(calc,how) build.mainSocketGroup=was g.enabled=on gi.statSet,gi.statSetCalcs=a,b return fine and x or nil end end end) end
  -- as on the build pages: Path of Building works this one out but leaves it out of the damage
  local r={d=d,more=more,minion=ofMinion,boost=boost~=1 and boost or nil,life=o.Life or 0,es=o.EnergyShield or 0,mana=o.Mana or 0,regen=o.ManaRegenRecovery or 0,cost=(o.ManaCost or 0)>0 and o.ManaCost or (o.Speed or 0)>0 and (o.ManaPerSecondCost or 0)/o.Speed or 0,lc=o.LifeCost or 0,lr=o.LifeRegenRecovery or 0,speed=o.Speed or 0,hit=o.MainHand and o.MainHand.AccuracyHitChance or o.HitChance,crit=o.CritChance,
    ehp=o.TotalEHP or 0,sp=o.SpiritUnreserved,sk=build.calcsTab.mainEnv.modDB:Sum("BASE",nil,"SkillSlots"),str=o.Str,dex=o.Dex,int=o.Int,rs=o.ReqStr or 0,rd=o.ReqDex or 0,ri=o.ReqInt or 0,walk=o.MovementSpeedMod,cov=reachOf(o),miss={Fire=short(o,"Fire"),Cold=short(o,"Cold"),Lightning=short(o,"Lightning")},mh={}}
  for i,t in ipairs(T) do r.mh[i]=o[t.."MaximumHitTaken"] or 0 end return r end
-- the pieces a line is tried on: what is worn, or a plain one where the character has none on
-- genesis_tree tags: Path of Building puts them on every ring and belt, but those lines only come on ones grown on the Genesis Tree
local function fits(mod,tags) for i,k in ipairs(mod.weightKey or {}) do if (tags[k] and not k:match("^genesis_tree")) or k=="default" then return (mod.weightVal[i] or 0)>0 end end return false end
local function pieces() local out={} local bow=false
  for nm,s in pairs(build.itemsTab.slots) do local it=build.itemsTab.items[s.selItemId] local slot=shown(nm) if it and it.base and slot then local raw=it.raw if raw:match("Rarity: NORMAL") then raw="Rarity: RARE\nPlain Piece\n"..raw:gsub("^[^\n]*\n","").."\nImplicits: 0" end out[slot]={name=it.base.name,raw=raw,tags=it.base.tags,jewel=it.type=="Jewel"} if it.type=="Jewel" and (it.jewelRadiusIndex or it.jewelRadiusLabel) then out[slot]=nil end if it.base.type=="Bow" then bow=true end end end
  for slot,kind in pairs({Belt="Belt",Amulet="Amulet",["Ring 1"]="Ring",["Weapon 2"]=bow and "Quiver" or nil}) do if not out[slot] then local b,bn for key,x in pairs(data.itemBases) do local r,nm=x.req and x.req.level or 0,x.name
    if nm and x.type==kind and r<=build.characterLevel and not x.hidden and not key:match("Unique") and not nm:match("^Runeforged") and (not b or r>b.r or r==b.r and nm<bn) then b,bn={r=r,t=x.tags},nm end end
    out[slot]={name=bn,raw="Rarity: RARE\nPlain Piece\n"..bn.."\nImplicits: 0",tags=b.t} end end
  return out end
local function rolls() local out={} for slot,p in pairs(pieces()) do local by={} for id,m in pairs(p.jewel and data.itemMods.Jewel or data.itemMods.Item) do if m.group and (m.type=="Prefix" or m.type=="Suffix") and (m.level or 0)<=build.characterLevel and fits(m,p.tags or {}) then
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
-- the other skills in the build's skill slots. Each stands in a group of its own, and a copied build carries it. A Spirit gem or a curse runs all the time and counts; anything else is pressed now and then, so it only holds its slot: Path of Building would count it as always on
local RUN={} local RUNNING="Why it works"
local function runLevel(e) local best=1 for i,l in pairs(e.levels or {}) do if i<=20 and i>best and (l.levelRequirement or 0)<=build.characterLevel then best=i end end return OWN and best or math.min(best,GL0) end
local function gemNamed(nm) for _,g in pairs(build.data.gems) do if g.name==nm and g.grantedEffect and not g.grantedEffect.support then return g end end end
local function curses(g) local t=g.grantedEffect.skillTypes or {} return t[SkillType.AppliesCurse] and not t[SkillType.HasReservation] and not (g.tagString or ""):find("Trigger") end
local function lasts(g) return (((g.grantedEffect.levels or {})[runLevel(g.grantedEffect)] or {}).spiritReservationFlat or 0)>0 or curses(g) and true or false end
local function runGroup(nm) local d=gemNamed(nm) if not d then return nil end local g={label=RUNNING,enabled=lasts(d),why=nm,gemList={{nameSpec=nm,level=runLevel(d.grantedEffect),quality=0,enabled=true,enableGlobal1=true,enableGlobal2=true,count=1}}} build.skillsTab:ProcessSocketGroup(g) return g end
local function putRun() local l=build.skillsTab.socketGroupList for i=#l,1,-1 do if l[i].why then table.remove(l,i) end end for _,nm in ipairs(RUN) do l[#l+1]=runGroup(nm) end end
-- a second skill our own sums count, such as a curse: listed like any other that runs beside it, and it can be turned off
local HUSH={} local function besideName(x) return (x:gsub("%s+%d+/%d+.*$","")) end
local function putBeside() for i,x in ipairs(also) do local z=build.skillsTab.socketGroupList[i+1] z.beside=besideName(x) z.enabled=not HUSH[z.beside] build.skillsTab:ProcessSocketGroup(z) end end
local function beside() local l={} for _,z in ipairs(build.skillsTab.socketGroupList) do if z.beside then l[#l+1]={n=z.beside,g=z.beside,on=z.enabled or nil} end end return l end
if not OWN then putBeside() end
local SUPS local function group(names) if OWN then return ownGroup(names) end SUPS=names local g=J.skill.." "..GL.."/"..GQ.." 1" for _,s in ipairs(names) do g=g.."\n"..s.." 1/0 1" end
  wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(g)
  if J.spectre then wipeTable(build.spectreList) build.spectreList[1]=J.spectre.id local sg=build.skillsTab.socketGroupList[1]
    sg.gemList[1]={gemId="Metadata/Items/Gems/SkillGemSummonSpectre",level=GL,quality=GQ,enabled=true,enableGlobal1=true,count=1,statSet={index=1},skillMinion=J.spectre.id,skillMinionSkill=J.spectre.skill} build.skillsTab:ProcessSocketGroup(sg) end
  for _,x in ipairs(also) do build.skillsTab:PasteSocketGroup(x) end putBeside()
  if J.part then pickPart(build.skillsTab.socketGroupList[1].gemList[1],J.part) end build.skillsTab.socketGroupList[1].mainActiveSkill=J.k or 1 build.mainSocketGroup=1 putRun() end
local function setOf(l) local s={} for _,k in ipairs(l) do s[node(k)]=true end return s end
function worn(slot) local s=build.itemsTab.slots[real(slot)] return s and build.itemsTab.items[s.selItemId] end
function twoHands(it) return it and it.base.tags and it.base.tags.twohand and it.type~="Bow" end
-- the skill being counted of a loaded character, by what it is and not by its place: a weapon brings skills of its own, and another weapon puts them in another order
local numOf,keyOf={}, {}
local function keys() local out,seen={}, {} for i,g in ipairs(build.skillsTab.socketGroupList) do local l={(g.source or ""):gsub("^Item:.*","Item"),g.slot or "",g.label or ""}
  for _,x in ipairs(g.gemList) do if not isSupport(x) then local e=data.skills[x.skillId] l[#l+1]=e and e.name or x.nameSpec or "" end end local k=table.concat(l,"|") seen[k]=(seen[k] or 0)+1 k=k.."#"..seen[k] out[i]=k if not numOf[k] then keyOf[#keyOf+1]=k numOf[k]=#keyOf end end return out end
local function supportsOf(g) local l={} for _,x in ipairs(g and g.gemList or {}) do if isSupport(x) and x.enabled then l[#l+1]=x.gemData.name end end return l end
local function choose() local ks=keys() for i,k in ipairs(ks) do if k==cur.key then local g=build.skillsTab.socketGroupList[i] if build.mainSocketGroup~=i or cur.g~=g then build.mainSocketGroup=i
  if cur.g and cur.g~=g then ownGroup(cur.sup) end cur.g=g g.mainActiveSkill=cur.k refresh()
  local s=cur.p and g.displaySkillList[cur.k] if s then local src=s.activeEffect.srcInstance src.statSet=src.statSet or {} src.statSet.index=cur.p src.statSet[s.activeEffect.grantedEffect.id]=cur.p end refresh() refresh() end cur.ws=cur.ws or build.calcsTab.mainEnv.weaponSet
  if build.calcsTab.mainEnv.weaponSet~=cur.ws then build.itemsTab.activeItemSet.weaponSet=cur.ws refresh() refresh() end return build.calcsTab.mainEnv.weaponSet==cur.ws end end return false end -- a weapon it can't use sends Path of Building to the other set, whose figures are not what was asked
-- the lines of a piece this engine has no reading for. They are on it in the game, and count for nothing here
local function unread(it) local l={} for _,k in ipairs({"enchantModLines","runeModLines","implicitModLines","explicitModLines"}) do for _,m in ipairs(it[k] or {}) do if m.line and (not it.CheckModLineVariant or it:CheckModLineVariant(m)) and (m.extra or not (m.modList and m.modList[1])) and not m.line:match("^Grants Skill") then l[#l+1]=m.range and itemLib.applyRange(m.line,m.range,m.valueScalar) or m.line end end end return l end
-- a jewel that lets passives be taken elsewhere, or turns them into others, changes the tree itself: that is not counted with passives that are only tried
-- the level and quality of the gem counted, the skills added beside it, and which of a character's own are off. Always the whole of it: what is not named goes back to how it came
local GEM0,OFF0={}, {} local function mainGem() local g=OWN and cur.g if not g or g.source then return nil end local s=(g.displaySkillList or {})[cur.k or 1] local x=s and s.activeEffect.srcInstance if x and not isSupport(x) then return x end for _,y in ipairs(g.gemList) do if not isSupport(y) then return y end end end
local function extras(q) local e=q.extra or {} local g=e.gem or {} RUN=e.add or {}
  if OWN then for x,o in pairs(GEM0) do x.level,x.quality=o[1],o[2] end local x=mainGem() if x and e.gem then GEM0[x]=GEM0[x] or {x.level,x.quality} x.level,x.quality=g.level or GEM0[x][1],g.quality or GEM0[x][2] end
    local off={} for _,n in ipairs(e.off or {}) do off[n]=true end local ks=keys() for i,z in ipairs(build.skillsTab.socketGroupList) do if not z.why and z~=cur.g then if OFF0[z]==nil then OFF0[z]=z.enabled end local n=numOf[ks[i]] if off[n] then z.enabled=not OFF0[z] else z.enabled=OFF0[z] end end end
    for _,z in ipairs(build.skillsTab.socketGroupList) do build.skillsTab:ProcessSocketGroup(z) end
  else GL,GQ=g.level or GL0,g.quality or 0 HUSH={} for _,n in ipairs(e.off or {}) do HUSH[n]=true end putBeside() local z=build.skillsTab.socketGroupList[1] for _,y in ipairs(z.gemList) do if not isSupport(y) then y.level,y.quality=GL,GQ end end build.skillsTab:ProcessSocketGroup(z) end putRun() if not e.gem then return nil end local x=mainGem() local d=OWN and x and x.gemData or not OWN and gemNamed(J.skill) local l=d and d.grantedEffect.levels[OWN and x.level or GL] return l and l.levelRequirement or nil end
local function bends(it) local j=it.jewelData or {} return it.type=="Jewel" and (j.conqueredBy or j.impossibleEscapeKeystones or j.jewelIncEffectFromClassStart) and true or false end
-- a jewel that lets you take passives with no way to them. It changes no figure by itself: the page keeps count of what it holds up
local function leaps(it) local j=it.jewelData or {} return it.type=="Jewel" and (j.intuitiveLeapLike or j.fromNothingKeystones and next(j.fromNothingKeystones)) and true or false end
-- a timeless jewel turns each Notable in its ring into another. Path of Building knows what they can become but not which, so the player says, and it is put there
local LEGION={now={},by={},kinds={}} if OWN then for _,l in ipairs(build.spec.tree.legion and build.spec.tree.legion.nodes or {}) do local kind=(l.id or ""):match("^(%a+)_notable_?%d+$") if kind then LEGION.by[l.id]=l LEGION.kinds[kind]=LEGION.kinds[kind] or {} table.insert(LEGION.kinds[kind],l) end end
  local sp=build.spec local real=sp.BuildAllDependsAndPaths sp.BuildAllDependsAndPaths=function(self,...) local r=real(self,...) for id,k in pairs(LEGION.now) do local n=self.nodes[tonumber(id)] if n and n.conqueredBy and n.type=="Notable" then self:ReplaceNode(n,LEGION.by[k]) end end return r end end
local function unreadOf(n) local u for i,l in ipairs(n.sd or {}) do local m=n.mods and n.mods[i] if m and (m.extra or not m.list) and not l:match("^Grants Skill") then u=u or {} u[#u+1]=i end end return u end
-- our own jobs hold only the tree's start, so Path of Building can't see that a passive picked here allows two big weapons: it is told, for as long as the passive is in
local function grip(on) if OWN or on==(PAIR~="") then return end local i=build.configTab.input local t=(i.customMods or ""):sub(1,-#PAIR-1) PAIR=on and BIG or "" i.customMods=t..PAIR build.configTab:BuildModList() refresh() end
-- a piece that grants a skill takes the support gems off with it, and the main skill may be that one (Radiant Grief): they go back on, whoever asked
local function regroup(q) if OWN or q.supports or not SUPS or not q.items then return end for slot,raw in pairs(q.items) do local w=slot~="any" and worn(slot) if slot=="any" or raw:find("Grants Skill") or w and w:BuildRaw():find("Grants Skill") then q.supports=SUPS return end end end
local function change(q) regroup(q) local out={gems={},items={}} local giant=q.set and GIANT and setOf(q.set)[GIANT] if giant then grip(true) end
  if q.turned and OWN then for _,k in pairs(q.turned) do assert(LEGION.by[k],"no such passive") end LEGION.now=q.turned build.spec:BuildAllDependsAndPaths() refresh() end if q.extra then out.needs=extras(q) end if q.supports and not OWN then group(q.supports) end
  if q.mods then local keep={} out.lines={} for _,x in ipairs(q.mods) do local l,rest=modLib.parseMod(x) local ok=l and #l>0 and not (rest and rest:match("%S")) out.lines[#out.lines+1]=ok and true or false if ok then keep[#keep+1]=x end end
    if OWN then lines(table.concat(keep,"\n")) else build.configTab.input.customMods=table.concat(keep,"\n")..PAIR end build.configTab:BuildModList() end
  local put={} for slot,raw in pairs(q.items or {}) do put[#put+1]={slot,raw} end table.sort(put,function(a,b) return a[1]<b[1] end) out.cleared={}
  for _,x in ipairs(put) do local slot,raw=x[1],x[2] if raw=="" then bare1(slot) else
    local ok,it=pcall(function() return new("Item"):Item(raw) end) if not ok or not it or not it.base then out.bad="unread" else
      if slot=="any" then slot=it.base.tags.focus and "Weapon 2" or it:GetPrimarySlot() if slot=="Ring 1" and worn("Ring 1") and not worn("Ring 2") then slot="Ring 2" end end -- a piece just pasted goes where it belongs
      out.req=math.max(out.req or 0,it.requirements and it.requirements.level or 0)
      if it.type=="Flask" or it.type=="Charm" or it.type=="Jewel" and slot=="any" then out.bad=it.type=="Jewel" and "jewel" or "kind" elseif bends(it) and raw~=HOME[PLACE[real(slot)] or 0] then out.bad="bends" elseif not slot or not build.itemsTab.slots[slot] then out.bad="slot" elseif not build.itemsTab:IsItemValidForSlot(it,real(slot)) then out.bad=slot=="Weapon 2" and twoHands(worn("Weapon 1")) and "hands" or "slot" else
        equip(slot,raw) if slot=="Weapon 1" and worn("Weapon 2") and not build.itemsTab:IsItemValidForSlot(worn("Weapon 2"),real("Weapon 2")) then bare1("Weapon 2") out.cleared[1]="Weapon 2" end -- Path of Building knows who may hold what beside it
        out.items[slot]=it.name local u=unread(it) if u[1] then out.unread=out.unread or {} out.unread[slot]=u end end end end end
  if q.set and handless(setOf(q.set)) then bare1("Weapon 2") out.cleared[#out.cleared+1]="Weapon 2" q.items=q.items or {} end if q.set and not giant then grip(false) end
  for g,x in pairs(TICKS) do g.set1,g.set2,g.set3=x[1],x[2],x[3] end -- Path of Building unticks a weapon set a skill can't use, and would not tick it again
  refresh() if q.items or q.mods or q.extra then refresh() end
  if OWN then out.gone=not choose() or nil if q.supports and not out.gone then group(q.supports) cur.sup=q.supports refresh() refresh() end end calc=build.calcsTab:GetMiscCalculator()
  if q.supports then local l=(OWN and mainGroup() or build.skillsTab.socketGroupList[1]).gemList local skip=#l-#q.supports for i,nm in ipairs(q.supports) do local g=l[i+skip] local on=false for _,v in pairs(g and g.supportEffect and g.supportEffect.isSupporting or {}) do on=on or v end if not on then out.gems[#out.gems+1]=nm end end end
  return out end
-- the figures with each of these support gems in one more socket, beside the ones in use. Quick: nothing is loaded again
local function gems(q) local g=OWN and mainGroup() or build.skillsTab.socketGroupList[1] local s,out,bad=setOf(q.set or {}),{}, {} local l,was=g.gemList,{} for i,x in ipairs(l) do was[i]=x end
  local place=#l+1 if q.at then local n=0 for i,x in ipairs(l) do if isSupport(x) and x.enabled then n=n+1 if n==q.at then place=i end end end end -- "at": try them in place of the one that stands here
  for i,nm in ipairs(q.names) do if nm=="" then table.remove(l,place) else l[place]=kept[nm] or {nameSpec=nm,level=1,quality=0,enabled=true,enableGlobal1=true,enableGlobal2=true,count=1} end build.skillsTab:ProcessSocketGroup(g) out[i]=figures(s)
    for k=#l,1,-1 do l[k]=nil end for k,x in ipairs(was) do l[k]=x end end
  build.skillsTab:ProcessSocketGroup(g) return {f=out} end
-- every skill gem and Spirit gem there is at this level, for the skill slots: its colour (1 Strength, 2 Dexterity, 3 Intelligence), and whether it takes Spirit
local function skillGems() local out={} for _,g in pairs(build.data.gems) do local e=g.grantedEffect if e and not e.support and not e.hidden and (g.reqStr or 0)+(g.reqDex or 0)+(g.reqInt or 0)>0 and ((e.levels[1] or {}).levelRequirement or 0)<=build.characterLevel and not g.name:find("{",1,true) and gemNamed(g.name)==g then out[#out+1]={n=g.name,c=e.color,s=lasts(g) and 1 or nil} end end
  table.sort(out,function(a,b) return a.n<b.n end) return out end
-- what a skill kept running is worth: each one tried beside the build, or one of those running taken out. Quick: nothing is loaded again
local function runPool() local out={} local have={} for _,g in ipairs(build.skillsTab.socketGroupList) do if g.enabled then for _,x in ipairs(g.gemList) do if x.gemData and not isSupport(x) and x.enabled then have[x.gemData.name]=true end end end end
  for _,g in pairs(build.data.gems) do local e=g.grantedEffect local t=e and e.skillTypes or {} local l=e and e.levels and e.levels[runLevel(e)] or {} if e and not e.support and not e.hidden and not have[g.name] and ((e.levels[1] or {}).levelRequirement or 0)<=build.characterLevel and not t[SkillType.Meta] and not t[SkillType.CreatesMinion]
    and (t[SkillType.HasReservation] and (l.spiritReservationFlat or 0)>0 or curses(g)) and gemNamed(g.name)==g then out[#out+1]={n=g.name,curse=t[SkillType.AppliesCurse] and true or nil,w=e.description,lv=runLevel(e)} end end
  table.sort(out,function(a,b) return a.n<b.n end) return out end
local function others() local out={} local ks=keys() for i,g in ipairs(build.skillsTab.socketGroupList) do if not g.why and i~=build.mainSocketGroup then local n={} for _,x in ipairs(g.gemList) do if not isSupport(x) then local e=x.grantedEffect or x.gemData and x.gemData.grantedEffect n[#n+1]=e and e.name or x.nameSpec end end if n[1] then out[#out+1]={g=numOf[ks[i]],n=table.concat(n,", "),on=g.enabled and true or false,item=g.source and true or nil} end end end return out end
local function runs(q) local s,l=setOf(q.set or {}),build.skillsTab.socketGroupList if q.list then local pool,links=runPool(),COMBO and COMBO.links() or nil local lv={} for _,x in ipairs(links and skillGems() or {}) do lv[x.n]=true end
    -- beside what runs all the time: a skill that is pressed, and gives the one counted something it uses
    for _,x in ipairs(links or {}) do if x.how~="note" and not x.on then for _,c in ipairs(x.could) do local hit for _,p in ipairs(pool) do if p.n==c.n then hit=p end end if hit then hit.combo=hit.combo or x.s elseif lv[c.n] then pool[#pool+1]={n=c.n,w=c.w..(c.when and ", "..c.when or ""),combo=x.s} end end end end
    return {pool=pool,own=OWN and others() or beside(),all=skillGems(),links=links} end local out={f={}}
  for i,nm in ipairs(q.names or {}) do local g=runGroup(nm) l[#l+1]=g out.f[i]=g and figures(s) or {err="none"} l[#l]=nil end
  local ks=q.drop and keys() for i,k in ipairs(q.drop or {}) do local hit for j,g in ipairs(l) do if type(k)=="string" and (g.why==k or g.beside==k) or type(k)=="number" and not g.why and numOf[ks[j]]==k then hit=g end end if hit and hit.why and not lasts(gemNamed(hit.why)) then hit.gone=true out.f[i]=figures(s) hit.gone=nil elseif hit then local was=hit.enabled hit.enabled=not was out.f[i]=figures(s) hit.enabled=was else out.f[i]={err="none"} end end return out end
-- what the sums take as true: each setting that asks about something in this build, and what it would change. "set" switches them for good
local VARS=LoadModule("Modules/ConfigOptions") local function clean(t) return (tostring(type(t)=="function" and "" or t):gsub("%^x%x%x%x%x%x%x",""):gsub("%^%d","")) end
local KNOWN={} for _,v in ipairs(VARS) do if v.var then KNOWN[v.var]=v end end
if J.combos then local C=dofile(here.."combos.lua") for k in pairs(C) do if k:match("^combo") then KNOWN[k]={var=k} end end
  COMBO=C.start({known=KNOWN,main=function() local e=build.calcsTab.mainEnv and build.calcsTab.mainEnv.player.mainSkill e=e and e.activeEffect local gi=e and e.srcInstance if not gi then return nil end return {name=e.grantedEffect.name,part=gi.statSet and (gi.statSet[e.grantedEffect.id] or gi.statSet.index) or 1} end,
    -- what is in the slots, what stands beside the skill, and what is worn (this piece in place of the one there)
    held=function(wear) local out={} for _,g in ipairs(build.skillsTab.socketGroupList) do if g~=mainGroup() and not g.gone and (g.enabled or g.why) then for _,x in ipairs(g.gemList or {}) do if x.enabled~=false and not isSupport(x) then local n=x.gemData and x.gemData.name or x.nameSpec if n and not out[n] then out[n]=OWN and not g.why and "file" or "slot" end end end end end
      for key,s in pairs(build.itemsTab.slots) do local nm=shown(key) if nm then local it=build.itemsTab.items[s.selItemId] if wear and wear.slot==nm then it=wear.item end if it and it.title then out[it.title]=nm=="Weapon 1" and "main" or out[it.title] or "worn" end end end return out end}) end
local function asked(v) return v.ifCond or v.ifEnemyCond or v.ifFlag or v.ifMult or v.ifEnemyMult or v.ifMinionCond or v.ifStat or v.ifMod or v.ifTagType or v.ifSkill or v.ifSkillData end
local function input() return build.configTab.input end
local function settled() build.configTab:BuildModList() refresh() refresh() calc=build.calcsTab:GetMiscCalculator() end
local FIRST,NONE={}, {} -- a setting that is cleared goes back to what the build came with
local function config(q) for k,v in pairs(q.input or {}) do assert((KNOWN[k] or k=="enemyDistance") and k~="customMods",k) if FIRST[k]==nil then FIRST[k]=input()[k]==nil and NONE or input()[k] end if v==json.null or v=="" then v=FIRST[k] if v==NONE then v=nil end end input()[k]=v end settled() if OWN then choose() calc=build.calcsTab:GetMiscCalculator() end return {ok=true} end
-- Path of Building shows a setting where some line on the character, or its skill, asks about it. That very test is read here, with these passives in
local calcs=require("Modules.CalcBase") local chain=dofile(here.."chain.lua")
local function used(set) local add,off=over(set) local real=calcs.initEnv calcs.initEnv=function(b,m,o,x) return real(b,m,m=="MAIN" and {addNodes=add,removeNodes=off} or o,x) end local ok,e=pcall(calcs.buildOutput,build,"MAIN") calcs.initEnv=real if not ok then error(e) end return e end
local USED={ifCond="conditionsUsed",ifEnemyCond="enemyConditionsUsed",ifMinionCond="minionConditionsUsed",ifMult="multipliersUsed",ifEnemyMult="enemyMultipliersUsed",ifStat="perStatsUsed",ifMod="modsUsed",implyCond="conditionsUsed",implyEnemyCond="enemyConditionsUsed"}
local function askers(v,env) local out,seen={}, {} for k,u in pairs(USED) do local w=v[k] if w then for _,nm in ipairs(type(w)=="table" and w or {w}) do for _,m in ipairs(env[u] and env[u][nm] or {}) do local x=chain.source(m,env) if not seen[x.name] and x.kind~="other" and x.kind~="setting" and not tostring(x.name):match("^%d+$") then seen[x.name]=1 out[#out+1]=x.name end end end end end table.sort(out) return out end
local function assume(q) local set=setOf(q.set or {}) local tab,bt=build.calcsTab,build.configTab local env=used(set) local e0,o0=tab.mainEnv,tab.mainOutput tab.mainEnv,tab.mainOutput=env,env.player.output local shown,out={},{base=figures(set),list={}}
  for _,v in ipairs(VARS) do if (v.type=="check" or v.type=="count") and v.var and not v.legacy and v.var~="enemyMaxResist" and v.var~="ignoreJewelLimits" and not v.var:match("^EHP") and not (v.type=="count" and (v.var:match("^enemy") or not asked(v))) then local c=bt.varControls[v.var] local ok,on=pcall(function() local x=c.shown if type(x)=="function" then return x() end return x end)
    if ok and on or input()[v.var]==true then shown[#shown+1]={v=v,by=askers(v,env)} end end end
  tab.mainEnv,tab.mainOutput=e0,o0
  for _,x in ipairs(shown) do local v=x.v local was=input()[v.var] local given=COMBO and COMBO.given(v.var) local try if v.type=="check" then if given then try=false elseif was~=true then try=true end else try=(tonumber(was) or 0)>0 and 0 or 1 end input()[v.var]=try if pcall(bt.BuildModList,bt) then local f=figures(set)
      out.list[#out.list+1]={var=v.var,label=clean(v.label):gsub(":%s*$",""),count=v.type=="count" and (tonumber(was) or 0) or nil,tip=type(v.tooltip)=="string" and clean(v.tooltip) or nil,on=was==true or (tonumber(was) or 0)>0 or given or nil,asked=asked(v) and true or nil,by=x.by,f=f} end input()[v.var]=was end
  local said={} for _,x in ipairs(out.list) do said[x.var]=true end for _,v in ipairs(COMBO and COMBO.asks() or {}) do if not said[v.var] then local was=input()[v.var] local on=was==true or COMBO.given(v.var) input()[v.var]=not on local f=figures(set) out.list[#out.list+1]={var=v.var,label=v.label,on=on or nil,asked=true,by={},f=f} input()[v.var]=was end end if COMBO then COMBO.sync() end
  -- and against each kind of enemy
  local was=input().enemyIsBoss out.boss={} for _,k in ipairs({"None","Boss","Pinnacle","Uber"}) do input().enemyIsBoss=k bt:BuildModList() out.boss[k]=figures(set) end input().enemyIsBoss=was or "Pinnacle" bt:BuildModList() input().enemyIsBoss=was
  -- and with the enemy close by, or out of reach of anything but what is thrown or shot
  local d0=input().enemyDistance out.at={} for _,n in ipairs({20,60}) do input().enemyDistance=n bt:BuildModList() out.at[tostring(n)]=figures(set) end input().enemyDistance=d0 bt:BuildModList()
  return out end
-- against an ordinary monster that resists all of it by so much, from nothing to the most a monster has. Physical damage has no Resistance, so it is reduced by as much
local RESIST={"enemyFireResist","enemyColdResist","enemyLightningResist","enemyChaosResist","enemyPhysicalReduction"}
local function foe(q) local lv=math.min(build.calcsTab.mainEnv.enemyLevel or build.characterLevel,#data.monsterArmourTable) local out={armour=data.monsterArmourTable[lv],evasion=data.monsterEvasionTable[lv],by={}} if not q.resist then return out end
  local set,was=setOf(q.set or {}),{} for _,k in ipairs(RESIST) do was[k]=input()[k] end local boss=input().enemyIsBoss
  local ok,x=pcall(function() input().enemyIsBoss="None" for i,r in ipairs(q.resist) do for _,k in ipairs(RESIST) do input()[k]=r end build.configTab:BuildModList() out.by[i]=figures(set).d end end)
  input().enemyIsBoss=boss or "Pinnacle" for _,k in ipairs(RESIST) do input()[k]=was[k] end build.configTab:BuildModList() input().enemyIsBoss=boss if not ok then error(x) end return out end
-- the figures with these lines in place of the ones typed in, one list after another. Nothing is kept
local function trylines(q) local s=setOf(q.set or {}) local out={} local cs=build.configTab.configSets[build.configTab.activeConfigSetId] local was=OWN and BLOCK.text or input().customMods:sub(1,-#PAIR-1)
  local function put(t) if OWN then lines(t) else input().customMods=t..PAIR end build.configTab:BuildModList() end
  for i,l in ipairs(q.tries) do put(table.concat(l,"\n")) out[i]=figures(s) end put(was) return out end
-- where the damage figure comes from: factors that multiply out to it, each with the lines behind it
local function why(q) local part if COMBO then COMBO.sync() part=COMBO.part() end local add,off=over(setOf(q.set or {})) local gi=part and build.calcsTab.mainEnv.player.mainSkill.activeEffect.srcInstance local a,b=gi and gi.statSet,gi and gi.statSetCalcs if gi then gi.statSet,gi.statSetCalcs=nil,nil pickPart(gi,part) end
  local fine,env=pcall(calcs.initEnv,build,"CALCULATOR",{addNodes=add,removeNodes=off}) if fine then local ok,e=pcall(calcs.perform,env) if not ok then fine,env=false,e end end if gi then if type(J.part)=="table" then pickPart(gi,J.part) end gi.statSet,gi.statSetCalcs=a,b end if not fine then error(env) end local r=chain.all(env,J.once) local o=env.player.output r.key=KEY r.d=J.once and o.AverageDamage or o[KEY] r.count=o.ArmyCount r.poison=KEY=="HitAndPoison" and o.PoisonDPS or nil r.boost=o.AncestralEmpowermentDamageEffect r.bad=nil return r end
-- how the character stands: Resistances, what one hit of each kind takes, and the boss it is counted against
local function about(q) if COMBO then COMBO.sync() end local add,off=over(setOf(q.set or {})) local ok,o=pcall(calc,{addNodes=add,removeNodes=off}) if not ok then return {err=tostring(o)} end local bt=build.configTab local function en(k) return tonumber(input()[k] or bt.placeholder[k]) end
  local r={res={},taken={},life=o.Life,es=o.EnergyShield,mana=o.Mana,regen=o.ManaRegenRecovery,spirit=o.Spirit,left=o.SpiritUnreserved,evade=o.EvadeChance,block=o.EffectiveBlockChance,armour=o.Armour,deflect=o.DeflectChance,
    boss=input().enemyIsBoss or "Pinnacle",asked=input().enemyIsBoss,guessed=GUESSED,penalty=input().resistancePenalty or -60,level=build.calcsTab.mainEnv.enemyLevel,distance=input().enemyDistance or build.configTab.placeholder and tonumber(build.configTab.placeholder.enemyDistance) or 20,resist={}}
  for _,t in ipairs(T) do r.taken[t]={hit=en("enemy"..t.."Damage"),got=o[t.."TakenHit"],pool=o[t.."TotalHitPool"],most=o[t.."MaximumHitTaken"]} if t~="Physical" then r.res[t]={now=o[t.."Resist"],total=o[t.."ResistTotal"],missing=o["Missing"..t.."Resist"]} r.resist[t]=en("enemy"..t.."Resist") end end return r end
-- the figures with each of these pieces in a slot. Path of Building can hold a piece up without putting it on, but that loses what some pieces give (a sceptre's Spirit skill):
-- where the piece already worn, held up like that, does not come out at the build's own figures, each one is really put on, and the character stands as it did afterwards
local function near6(a,b) return a==b or type(a)=="number" and type(b)=="number" and math.abs(a-b)<=1e-6*math.max(math.abs(a),math.abs(b)) end
local function agree(a,b) if a.err or b.err then return false end for _,k in ipairs({"d","life","es","ehp","sp"}) do if not near6(a[k],b[k]) then return false end end for i,v in ipairs(a.mh or {}) do if not near6(v,b.mh[i]) then return false end end return true end
local function wide(it) return it and it.type=="Jewel" and (it.jewelRadiusIndex or it.jewelRadiusLabel) and true or false end -- a jewel that changes the passives around it
local function held(s,slot) local w=worn(slot) return not w or not wide(w) and agree(figures(s),figures(s,{slot=slot,item=new("Item"):Item(w:BuildRaw())})) end
local function inSlot(s,slot,its) local out={} if held(s,slot) then for i,it in ipairs(its) do out[i]=figures(s,{slot=slot,item=it}) end return out end
  local was={} for _,k in ipairs({"Weapon 1","Weapon 2",slot}) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end
  for i,it in ipairs(its) do local c=change({items={[slot]=it:BuildRaw()}}) out[i]=(c.bad or c.gone) and {err="gone"} or figures(s) end change({items=was}) return out end
local function bareOf(s,slot) if held(s,slot) then return figures(s,{slot=slot}) end local was={} for _,k in ipairs({"Weapon 1","Weapon 2",slot}) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end
  local c=change({items={[slot]=""}}) local f=(c.bad or c.gone) and {err="gone"} or figures(s) change({items=was}) return f end
-- every line a jewel can roll, at the lowest it rolls, tried in one socket of this set. "kinds" names the jewels it comes on.
-- "lost": the lines of a Time-Lost jewel, which each big (or small) passive you have in its ring grants again. Those are tried as one line that many times as big, so a jewel picked from them is weighed again as itself
local JEWELS={{"Ruby","strjewel","str_radius_jewel"},{"Emerald","dexjewel","dex_radius_jewel"},{"Sapphire","intjewel","int_radius_jewel"}}
local function lowest(t) return (t:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)","%1")) end
local function jewels(q) local s=setOf(q.set) local sock=build.spec.nodes[q.at] local out={base=figures(s),lines={}} local its={} local inside={0,0}
  if q.lost then for id in pairs(sock.nodesInRadius and sock.nodesInRadius[1] or {}) do local n=build.spec.nodes[id] if n and s[n] and not n.ascendancyName then if n.type=="Notable" then inside[2]=inside[2]+1 elseif n.type=="Normal" then inside[1]=inside[1]+1 end end end out.inside=inside end
  local ids={} for id in pairs(data.itemMods.Jewel) do ids[#ids+1]=id end table.sort(ids)
  for _,id in ipairs(ids) do local m=data.itemMods.Jewel[id] local kinds={} local ring=m.nodeType
    if (m.type=="Prefix" or m.type=="Suffix") and (m.level or 0)<=build.characterLevel and not m[2] and (ring~=nil)==(q.lost or false) and not (q.lost and (inside[ring] or 0)==0) then for _,k in ipairs(JEWELS) do if fits(m,{[k[q.lost and 3 or 2]]=true}) then kinds[#kinds+1]=k[1] end end end
    if kinds[1] then local t=lowest(m[1]) local as=t if ring then as=t:gsub("^%a+ Passive Skills in Radius also grant ","") as=as:gsub("%d[%d%.]*",function(n) return tostring(tonumber(n)*inside[ring]) end,1) end
      local ok,it=pcall(function() return new("Item"):Item("Rarity: MAGIC\nRuby\nImplicits: 0\n"..as) end) local l=ok and it.explicitModLines[1]
      if l and l.modList and #l.modList>0 and not l.extra then out.lines[#out.lines+1]={t=t,kind=m.type,on=kinds,group=m.group} its[#its+1]=it end end end
  for i,it in ipairs(its) do out.lines[i].f=figures(s,{slot="Jewel "..q.at,item=it}) end return out end
-- what each line on the pieces worn is worth: the figures without it. Only Magic and Rare pieces, whose lines could be others
local function mine(s,only) local out={} for key,sl in pairsSortByKey(build.itemsTab.slots) do local it,nm=build.itemsTab.items[sl.selItemId],shown(key)
  if it and it.base and nm and (not only or only==nm) and not nm:match("Flask") and not nm:match("Charm") and (only or it.type~="Jewel") and (it.rarity=="RARE" or it.rarity=="MAGIC") then local raw=it:BuildRaw() local its,from={},#out
    for i,m in ipairs(it.explicitModLines) do local x=new("Item"):Item(raw) x.crafted=nil table.remove(x.explicitModLines,i) x:BuildAndParseRaw() out[#out+1]={slot=nm,i=i,item=it.title or it.name,line=m.range and itemLib.applyRange(m.line,m.range,m.valueScalar) or m.line} its[#its+1]=x end
    for i,f in ipairs(inSlot(s,nm,its)) do out[from+i].without=f end end end return {base=figures(s),lines=out} end
-- of these lines, the ones that can all come off together with nothing changed: four Resistance lines may each do nothing alone, and a lot between them
local function idle(q) local s=setOf(q.set or {}) local base=figures(s) local was,off,out={}, {}, {}
  local function same(f) local function even(a,b) return a==b or math.abs((a or 0)/(b or 1)-1)<0.001 end if f.err or not (even(f.d,base.d) and even(f.life,base.life) and even(f.es,base.es) and even(f.ehp,base.ehp)) then return false end for i,v in ipairs(f.mh) do if not even(v,base.mh[i]) then return false end end return true end
  local function without(slot) local x=new("Item"):Item(was[slot]) x.crafted=nil for i=#x.explicitModLines,1,-1 do if off[slot][i] then table.remove(x.explicitModLines,i) end end x:BuildAndParseRaw() return x:BuildRaw() end
  for k,l in ipairs(q.lines) do local slot=l.slot if not was[slot] then was[slot]=worn(slot):BuildRaw() off[slot]={} end off[slot][l.i]=true
    local f=figures(s,{slot=slot,item=new("Item"):Item(without(slot))}) if same(f) then out[#out+1]=k equip(slot,without(slot)) refresh() refresh() calc=build.calcsTab:GetMiscCalculator() else off[slot][l.i]=nil end end
  for slot,raw in pairs(was) do equip(slot,raw) end refresh() refresh() calc=build.calcsTab:GetMiscCalculator() return {idle=out} end
-- pieces held up against what is worn: each alone, in every place it could go, and afterwards the character stands as it did.
-- "quick" is for going through hundreds of them: weapons and pieces that bring a skill are guessed at without really being put on, so whatever comes out on top is weighed again without it
local function weigh(q) local s=setOf(q.set or {}) local out={} for i,raw in ipairs(q.raws) do local r={tries={}} out[i]=r local ok,it=pcall(function() return new("Item"):Item(raw) end)
    if not ok or not it or not it.base then r.bad="unread" else r.name=it.title or it.name r.base=it.base.name r.type=it.type r.rarity=it.rarity r.req=it.requirements and it.requirements.level or 0 r.leaps=leaps(it) or nil local u=unread(it) if u[1] then r.unread=u end
      local places={} if it.type=="Flask" or it.type=="Charm" then r.bad="kind" elseif bends(it) then r.bad="bends"
      elseif it.type=="Jewel" then for n in pairs(s) do if n.type=="Socket" or n.containJewelSocket then places[#places+1]="Jewel "..n.id end end if OWN then for id,n in pairs(build.spec.allocNodes) do if n.ascendancyName and n.containJewelSocket then places[#places+1]="Jewel "..id end end end if not places[1] then r.bad="socket" end table.sort(places)
      else local p=it.base.tags.focus and "Weapon 2" or it:GetPrimarySlot() places={p} if p=="Ring 1" then places={"Ring 1","Ring 2"} if worn("Ring 3") then places[3]="Ring 3" end elseif p=="Weapon 1" and not twoHands(it) and it.type~="Bow" and worn("Weapon 2") and worn("Weapon 2").base.weapon then places={"Weapon 1","Weapon 2"} end end
      for _,slot in ipairs(places) do local now=worn(slot) local t={slot=slot,holds=now and (now.title or now.name) or nil} local hard=not q.quick and (wide(it) or wide(now) or slot:match("^Weapon") or raw:find("Grants Skill") or now and now:BuildRaw():find("Grants Skill"))
        if not build.itemsTab.slots[real(slot)] then t.bad="slot" elseif now and (bends(now) or leaps(now)) then t.bad="bends"
        elseif not build.itemsTab:IsItemValidForSlot(it,real(slot)) then t.bad=slot=="Weapon 2" and twoHands(worn("Weapon 1")) and "hands" or "slot"
        elseif not hard then t.f=figures(s,{slot=slot,item=it})
        else local was={} for _,k in ipairs({"Weapon 1","Weapon 2",slot}) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end
          local c=change({items={[slot]=raw}}) t.bad=c.bad t.cleared=c.cleared[1] t.f=not c.bad and (c.gone and {err="gone"} or figures(s)) or nil change({items=was}) end
        r.tries[#r.tries+1]=t end end end return {base=figures(s),items=out} end
-- the figures with several pieces on at once ("" leaves a slot bare), one set of them after another. Each is really put on, and the character stands as it did afterwards.
-- "supports": the main skill's own, always sent: a piece that grants the skill takes them off with it (Radiant Grief)
local function together(q) local s=setOf(q.set or {}) local out={} for i,items in ipairs(q.sets) do local was={} for _,k in ipairs({"Weapon 1","Weapon 2"}) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end for k in pairs(items) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end
    local c=change({items=items,supports=q.supports}) out[i]=(c.bad or c.gone) and {err=c.bad or "gone"} or figures(s) change({items=was,supports=q.supports}) end return {base=figures(s),f=out} end
-- pieces held up as in weigh, with others already on: what the next piece of a set would do. "worlds": [{"on":{slot: raw},"raws":[item text,...]},...], one after another; the character stands as it did afterwards
local function beside(q) local was,out={}, {} for _,k in ipairs({"Weapon 1","Weapon 2"}) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end for _,o in ipairs(q.worlds) do for k in pairs(o.on) do local w=worn(k) was[k]=w and w:BuildRaw() or "" end end
  local now={} for i,o in ipairs(q.worlds) do local put={} -- a weapon can take the other hand off with it, so after one everything goes back first
    if now["Weapon 1"] or now["Weapon 2"] then change({items=was,supports=q.supports}) else for k in pairs(now) do put[k]=was[k] end end for k,raw in pairs(o.on) do put[k]=raw end now=o.on
    local c=change({items=put,supports=q.supports}) out[i]=(c.bad or c.gone) and {base={err=c.bad or "gone"},items={}} or weigh({set=q.set,quick=true,raws=o.raws}) end
  change({items=was,supports=q.supports}) return {worlds=out} end
-- what the uniques worn wait for and nothing in the build gives (waits.lua). "set": the passives taken
local WAITS local function waits(q) WAITS=WAITS or dofile(here.."waits.lua") local s=setOf(q.set or {}) local function lines(it) local l={} for _,k in ipairs({"enchantModLines","runeModLines","implicitModLines","explicitModLines"}) do for _,m in ipairs(it[k] or {}) do if m.line and (not it.CheckModLineVariant or it:CheckModLineVariant(m)) then l[#l+1]=m.range and itemLib.applyRange(m.line,m.range,m.valueScalar) or m.line end end end return l end
  local on={} for key,x in pairs(build.itemsTab.slots) do local nm=shown(key) local it=nm and build.itemsTab.items[x.selItemId] if it and it.base and not (nm=="Weapon 2" and handless(s)) then on[#on+1]={slot=nm,name=it.title,lines=lines(it),buckler=it.base.subType=="Buckler" or it.base.tags.buckler or it.type=="Buckler"} end end table.sort(on,function(a,b) return a.slot<b.slot end)
  local l,by=WAITS.find({worn=function() return on end,
    parts=function() local l={} for _,g in ipairs(build.skillsTab.socketGroupList) do if g.enabled and not g.gone then for _,x in ipairs(g.gemList or {}) do if x.enabled~=false then local d=x.gemData local seen={} for _,e in ipairs(d and d.grantedEffectList or {}) do if not seen[e] then seen[e]=1 l[#l+1]={e=e,name=d.name} end end local e=x.grantedEffect or d and d.grantedEffect if e and not seen[e] then l[#l+1]={e=e,name=e.name} end end end end end
      for _,x in ipairs(on) do for _,t in ipairs(x.lines) do l[#l+1]={slot=x.slot,line=t} end if x.buckler then l[#l+1]={slot=x.slot,line="",buckler=true} end end
      local function node(n) for _,t in ipairs(n.sd or {}) do l[#l+1]={line=t} end end for n in pairs(s) do node(n) end for _,n in pairs(build.spec.allocNodes) do if n.ascendancyName then node(n) end end
      for t in ((build.configTab.input.customMods or "").."\n"..BLOCK.text):gmatch("[^\n]+") do l[#l+1]={line=t} end return l end,
    could=function() local l={} GONE=GONE or dofile(here.."gone.lua") local ms=build.calcsTab.mainEnv.player.mainSkill for _,g in pairs(build.data.gems) do local e=g.grantedEffect if e and e.support and not e.hidden and not e.legacy and not e.isLineage and not GONE[g.name] and ms and calcLib.canGrantedEffectSupportActiveSkill(e,ms) then l[g.name]=true end end for _,x in ipairs(runPool()) do l[x.n]=true end return l end}) return {l=l,by=by} end
-- runes, Soul Cores and Idols for one piece worn: each tried in its empty socket, or in the one whose rune does least. A piece with no socket is tried as if it had one.
-- "part" is one share of them at a time; "put" gives the piece back with that one in
local function runed(raw,n,on,at,name) local y=new("Item"):Item(raw) y.itemSocketCount=n y.runes={} for i=1,n do y.runes[i]=on[i] or "None" end if at then y.runes[at]=name end y:UpdateRunes() y:BuildAndParseRaw() return y end
local function runes(q) local s=setOf(q.set or {}) local it=worn(q.slot) local b=it and it.base if not b or not b.socketLimit then return {none=true} end
  local raw=it:BuildRaw() local n,on,bare=it.itemSocketCount or 0,{},false if n==0 then if it.rarity=="UNIQUE" or it.rarity=="RELIC" or it.corrupted then return {none=true} end n=1 bare=true end
  for i=1,n do on[i]=it.runes and it.runes[i]~="None" and it.runes[i] or nil end
  local base=figures(s) local at for i=1,n do if not on[i] then at=i break end end
  local out={bare=bare,sockets=n,on={},tries={},all=0} local least for i=1,n do if on[i] then local f=inSlot(s,q.slot,{runed(raw,n,on,i,"None")})[1] out.on[#out.on+1]={n=on[i],without=f} if not at and not f.err and (not least or f.d*(f.ehp or 1)>least) then least=f.d*(f.ehp or 1) out.at=i end end end
  at=at or out.at or 1 out.at=at out.instead=on[at]
  if q.put then local y=runed(raw,n,on,at,q.put) return {raw=y:BuildRaw(),name=y.title or y.name} end
  local count,group={},{} for _,sl in pairs(build.itemsTab.slots) do local w=build.itemsTab.items[sl.selItemId] if w then for i,nm in ipairs(w.runes or {}) do if nm~="None" and not (w==it and i==at) then count[nm]=(count[nm] or 0)+1 for _,m in pairs(data.itemMods.Runes[nm] or {}) do if m.limitId then group[m.limitId]=true end end end end end end
  local l={} for _,r in ipairs(build.itemsTab:GetValidRunesForItem(it)) do local id for _,m in pairs(data.itemMods.Runes[r.name] or {}) do id=id or m.limitId end if r.name~="None" and (r.req or 0)<=build.characterLevel and (count[r.name] or 0)<(r.limit or 99) and not (id and group[id]) and r.name~=on[at] then l[#l+1]=r end end table.sort(l,function(x,y) return x.name<y.name end) local its={}
  out.all=#l for i=(q.part or 0)+1,math.min(#l,(q.part or 0)+(q.size or #l)) do local r=l[i] local ok,y=pcall(runed,raw,n,on,at,r.name) if ok then local u for _,m in ipairs(y.runeModLines) do if m.extra and not m.bonded then u=u or {} u[#u+1]=m.line end end
    local w={} for j,x in ipairs(r.lines) do if not x:match("^Bonded") then w[#w+1]=x end end out.tries[#out.tries+1]={n=r.name,t=r.type,lv=r.req,bound=r.isSocketBound or nil,limit=r.limit,l=w,u=u,} its[#its+1]=y end end
  for i,f in ipairs(inSlot(s,q.slot,its)) do out.tries[i].f=f end
  out.base=base return out end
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
  for i,g in ipairs(build.skillsTab.socketGroupList) do local n=numOf[ks[i]] if g.enabled and not g.why then for k,s in ipairs(g.displaySkillList or {}) do local e,src=s.activeEffect.grantedEffect,s.activeEffect.srcInstance local sets=src and e.statSets or {}
    local at=src and src.statSet and (src.statSet[e.id] or src.statSet.index) or 1 if n==out.main and k==(out.part or 1) and sets[2] then out.hit=at end
    if sets[2] then for p,x in ipairs(sets) do out.skills[#out.skills+1]={g=n,k=k,p=p,name=e.name,label=x.label,slot=g.slot} end else out.skills[#out.skills+1]={g=n,k=k,name=e.name,slot=g.slot} end end end end
  for key,s in pairs(build.itemsTab.slots) do local it,nm=build.itemsTab.items[s.selItemId],shown(key) if it and it.base and nm then out.items[nm]={name=it.title or it.name,base=it.base.name,rarity=it.rarity,raw=it:BuildRaw(),unread=unread(it)} end end
  for id,n in pairs(build.spec.allocNodes) do if n.type~="ClassStart" and n.type~="AscendClassStart" then if n.ascendancyName then out.ascs=(out.ascs or 0)+1 else out.ids[#out.ids+1]=id if (n.allocMode or 0)>0 then out.ofset=out.ofset or {} table.insert(out.ofset,id) end end end end table.sort(out.ids)
  for _,g in ipairs(mainGroup() and mainGroup().gemList or {}) do if isSupport(g) and g.enabled then out.gems[#out.gems+1]=g.gemData.name end end local x=mainGem() if x then local o=GEM0[x] out.gem={level=o and o[1] or x.level,quality=o and o[2] or x.quality} end return out end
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
  local whole=own().ids local spent,base=select(2,sp:CountAllocNodes()),figures(setOf(whole)) local empty=sp:CreateUndoState() local ids={} for _,id in ipairs(empty.hashList) do local n=sp.nodes[id] if n.ascendancyName==name and n.type~="AscendClassStart" then empty.weaponSets[id]=nil empty.hashOverrides[id]=nil else ids[#ids+1]=id end end empty.hashList=ids
  -- the stacks that file counts belong to the passive that gives them, and come off with it
  local input={} for _,u in pairs(kept0) do for k,v in pairs(u) do input[k]=v end end for k in pairs(input) do build.configTab.input[k]=nil end
  bare[name]=empty local ok,r=pcall(ascend,{take=take,set=whole}) if ok and r.spent==spent and #r.on==#take and same(r.now,base) then return {on=r.on} end
  kept0={} undoUp() for k,v in pairs(input) do build.configTab.input[k]=v end bare[name]=was restore(was) settle() return {on={},fixed=true} end
-- the build as Path of Building saves one, with these passives taken in it. Afterwards the tree is as it was
local function save(l,turn,how) local sp=build.spec local was=sp:CreateUndoState() local ids,asked={}, {} for _,k in ipairs(l) do local id,c=tostring(k):match("^(%d+):?(%d?)$") id=tonumber(id) asked[id]=true
    if sp.nodes[id] and (not sp.nodes[id].alloc or tonumber(c)) then if not sp.nodes[id].alloc then ids[#ids+1]=id end if sp.nodes[id].isAttribute then sp:SwitchAttributeNode(id,tonumber(c) or turn or 1) end end end
  local now=sp:CreateUndoState() local keep={} for _,id in ipairs(now.hashList) do local n=sp.nodes[id] if not n or n.ascendancyName or n.type=="ClassStart" or n.type=="AscendClassStart" or asked[id] then keep[#keep+1]=id else now.weaponSets[id]=nil end end now.hashList=keep
  for _,id in ipairs(ids) do now.hashList[#now.hashList+1]=id end sp:RestoreUndoState(now) refresh()
  local tab,away=build.itemsTab,{} for id in pairs(HOME) do local on=false for _,s in pairs(tab.slots) do on=on or s.selItemId==id end for i,z in pairs(tab.itemSets) do if i~=tab.activeItemSetId then for _,s in pairs(z) do on=on or type(s)=="table" and s.selItemId==id end end end if not on then away[id]=tab.items[id] end end
  local order=tab.itemOrderList tab.itemOrderList={} for _,id in ipairs(order) do if not away[id] then table.insert(tab.itemOrderList,id) end end for id in pairs(away) do tab.items[id]=nil end
  local x=how and how() or build:SaveDB("code") tab.itemOrderList=order for id,it in pairs(away) do tab.items[id]=it end -- its own pieces that are off are not part of the copy
  sp:RestoreUndoState(was) refresh() refresh() calc=build.calcsTab:GetMiscCalculator() return x end
local function say(x) io.stdout:write(json.encode(x),"\n") io.stdout:flush() end
if CHECK then CHECK(json,KEY,read) end
local OWNED=OWN and own() or nil if OWN then cur={key=keyOf[OWNED.main],k=OWNED.part or 1,p=OWNED.hit,g=mainGroup(),sup=supportsOf(mainGroup()),ws=build.calcsTab.mainEnv.weaponSet} local x=mainGem() OWNED.gem=x and {level=x.level,quality=x.quality} or nil end
say({ready=true,made=MADE,worn=WORN,kind=KIND,key=KEY,level=build.characterLevel,own=OWNED})
for line in io.stdin:lines() do local q=json.decode(line)
  if q.cmd=="eval" then local out={} for i,l in ipairs(q.sets) do out[i]=figures(setOf(l)) end
    -- "through": a passive that only keeps you alive by way of a gem beside the main skill (a curse, a shield) is told apart: most of what it gives is gone with those gems out
    local side,far={}, 1.002 if q.through and #q.sets>0 then for _,g in ipairs(build.skillsTab.socketGroupList) do if g~=mainGroup() and g.enabled and not g.source then side[#side+1]=g end end end
    if side[1] then local base=setOf(q.through) local function most(f,b) if f.err or b.err then return 1 end local v=(f.ehp or 0)/math.max(1,b.ehp or 0) for i,x in ipairs(f.mh or {}) do v=math.max(v,x/math.max(1,(b.mh or {})[i] or 1)) end return v end
      local b,ask=figures(base),{} for i,f in ipairs(out) do if most(f,b)>far and (f.d or 0)<=(b.d or 0)*far then ask[#ask+1]=i end end
      if ask[1] then for _,g in ipairs(side) do g.enabled=false end local ok,e=pcall(function() local c=figures(base) for _,i in ipairs(ask) do if most(figures(setOf(q.sets[i])),c)-1<(most(out[i],b)-1)/2 then out[i].through=true end end end) for _,g in ipairs(side) do g.enabled=true end if not ok then error(e) end end end say(out)
  elseif q.cmd=="distance" then build.configTab.input.enemyDistance=q.tenths build.configTab:BuildModList() refresh() refresh() calc=build.calcsTab:GetMiscCalculator() say({ok=true})
  elseif q.cmd=="near" then local s=setOf(q.set) local out={base=figures(s),add={},drop={}}
    for i,k in ipairs(q.add or {}) do local n=node(k) s[n]=true out.add[i]=figures(s) s[n]=nil end
    for i,k in ipairs(q.drop or {}) do local n=node(k) s[n]=nil out.drop[i]=figures(s) s[n]=true end say(out)
  elseif q.cmd=="change" then local r=change(q) r.now=r.gone and {err="gone"} or figures(setOf(q.set or {})) say(r)
  elseif q.cmd=="main" then cur={key=keyOf[q.g],k=q.k,p=q.p} build.mainSocketGroup=0 if choose() then calc=build.calcsTab:GetMiscCalculator() cur.sup=supportsOf(cur.g) local o=own() o.now=figures(setOf(o.ids)) say(o) else say({error="gone"}) end
  -- what each skill of a loaded character does as it stands, one after another. The one being counted is put back whatever happens
  elseif q.cmd=="every" then local was,out=cur, {} for i,s in ipairs(q.l) do local ok,f=pcall(function() cur={key=keyOf[s.g],k=s.k,p=s.p} build.mainSocketGroup=0 if not choose() then return {err="gone"} end calc=build.calcsTab:GetMiscCalculator() return figures(setOf(q.set)) end) out[i]=ok and f or {err=tostring(f)} end
    cur=was build.mainSocketGroup=0 local back=choose() calc=build.calcsTab:GetMiscCalculator() say({f=out,lost=not back or nil})
  elseif q.cmd=="config" then local ok,x=pcall(config,q) say(ok and x or {error=tostring(x)})
  elseif q.cmd=="assume" then say(assume(q))
  elseif q.cmd=="foe" then say(foe(q))
  elseif q.cmd=="why" then say(why(q))
  elseif q.cmd=="trylines" then say(trylines(q))
  elseif q.cmd=="about" then say(about(q))
  elseif q.cmd=="gems" then say(gems(q))
  elseif q.cmd=="runs" then say(runs(q))
  elseif q.cmd=="pick" then say(pick(q))
  elseif q.cmd=="supports" then GONE=GONE or dofile(here.."gone.lua") local ms=build.calcsTab.mainEnv.player.mainSkill local l={}
    -- gems a player can no longer get are not offered: Path of Building's Legacy gems, and those the patch notes name (gone.lua, made by tools/gem-heads.py from content/gems-gone.json)
    -- "sockets" in a job: what is counted comes out of a support gem, and the others have to fit the skill they are socketed in as well
    local first=J.sockets and build.skillsTab.socketGroupList[1].displaySkillList[1]  for _,g in pairs(build.data.gems) do local e=g.grantedEffect if e and e.support and not e.hidden and not e.legacy and not GONE[g.name] and calcLib.canGrantedEffectSupportActiveSkill(e,ms) and (not first or calcLib.canGrantedEffectSupportActiveSkill(e,first)) then l[#l+1]={g.name,e.description,e.isLineage and 1 or 0} end end table.sort(l,function(a,b) return a[1]<b[1] end) say(l)
  elseif q.cmd=="lines" then say(rolls())
  elseif q.cmd=="save" then say({xml=save(q.set or {},q.turn)})
  -- the game's own Build Planner files: one of the build as it stands, or somebody's file as a character to load
  elseif q.cmd=="planfile" then say({text=save(q.set or {},q.turn,function() return dofile(here.."plan.lua").write(build,q) end)})
  elseif q.cmd=="planlook" then say(dofile(here.."plan.lua").look(build,q.plan))
  elseif q.cmd=="planread" then local x,m=dofile(here.."plan.lua").read(build,q.plan,q.level,q.like,q.main,q.class) say({xml=x,mods=m})
  elseif q.cmd=="ascend" then local ok,r=pcall(ascend,q) say(ok and r or {error=tostring(r)}) -- the next one starts from the bare ascendancy again
  -- one ascendancy passive more, and back again: the build stands as it did
  elseif q.cmd=="asctry" then local have,with=q.take or {},{} for i,t in ipairs(have) do with[i]=t end with[#with+1]=q.try local ok,r=pcall(ascend,{take=with,way=true,set=q.set}) local ok2,b=pcall(ascend,{take=have,set=q.set}) say(ok2 and (ok and r or {error=tostring(r)}) or {error=tostring(b),lost=true})
  -- somebody else's pieces, gems, passives or ascendancy on this build for one look, and then the build as it was
  elseif q.cmd=="hold" then local function put(x) if x.asc then ascend({name=x.asc.name,take=x.asc.take or {},set=x.set}) end return change(x) end
    local ok,r=pcall(function() local c=put(q.with) return {bad=c.bad,req=c.req,needs=c.needs,cleared=c.cleared,f=not c.bad and (c.gone and {err="gone"} or figures(setOf(q.with.set or {}))) or nil} end) local ok2,e=pcall(put,q.back) if ok2 and e.gone then ok2,e=false,"gone" end say(ok2 and (ok and r or {error=tostring(r)}) or {error=tostring(e),lost=true})
  elseif q.cmd=="weigh" then say((q.worlds and beside or weigh)(q))
  elseif q.cmd=="together" then say(together(q))
  elseif q.cmd=="waits" then say(waits(q))
  elseif q.cmd=="runes" then say(runes(q))
  elseif q.cmd=="mineasc" then local ok,r=pcall(mineAsc) say(ok and r or {error=tostring(r)})
  elseif q.cmd=="ascendancy" then say(ascendancy())
  elseif q.cmd=="jewels" then local ok,r=pcall(jewels,q) say(ok and r or {error=tostring(r)})
  elseif q.cmd=="idle" then say(idle(q))
  elseif q.cmd=="bare" then local s,out=setOf(q.set or {}),{} for i,k in ipairs(q.slots) do local ok,f=pcall(bareOf,s,k) out[i]=ok and f or {err="failed"} end say(out)
  elseif q.cmd=="mine" then say(mine(setOf(q.set or {}),q.slot))
  elseif q.cmd=="loose" then local out={} for i,x in ipairs(q.l) do local ids={} out[i]=ids local ok,it=pcall(function() return new("Item"):Item(x.raw) end) local d=ok and it and it.jewelData local r=d and it.jewelRadiusIndex -- the passives a jewel lets you take with no way to them
      local function ring(n) for id in pairs(n and n.nodesInRadius and n.nodesInRadius[r] or {}) do local o=build.spec.nodes[id] if o and not o.ascendancyName and (o.type=="Notable" or o.type=="Normal" or o.type=="Keystone") then ids[#ids+1]=id end end end
      if r and d.intuitiveLeapLike then ring(build.spec.nodes[x.socket]) end if r then for nm in pairs(d.fromNothingKeystones or {}) do local k=build.spec.tree.keystoneMap[nm] ring(k and (build.spec.nodes[k.id] or k)) end end table.sort(ids) end say(out)
  elseif q.cmd=="wear" then local its={} for i,raw in ipairs(q.raws) do its[i]=new("Item"):Item(raw) assert(its[i].base,raw) end say(inSlot(setOf(q.set),q.slot,its))
  elseif q.cmd=="tree" then local out={nodes={},keystones={},radii={}} for id,n in pairs(build.spec.nodes) do if n.path or n.type=="ClassStart" or n.type=="Socket" then local l={} for _,m in ipairs(n.linked or {}) do l[#l+1]=m.id end
      local rings if n.type=="Socket" and n.nodesInRadius then rings={} for i,set in pairs(n.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rings[tostring(i)]=r end end
      -- the lines out of this one, each once: the passive it goes to, and how it bends (0 for straight): the size of the circle it runs on, less than nothing the other way round
      local e={} local tn=build.spec.tree.nodes[n.id] for _,c in ipairs(tn and tn.connections or {}) do local o=build.spec.nodes[c.id] if o and o.id~=n.id and o.ascendancyName==n.ascendancyName then local R=build.spec.tree.orbitRadii local b=0
        if c.orbit and c.orbit~=0 then b=(R[math.abs(c.orbit)+1] or 0)*(c.orbit>0 and -1 or 1)
        elseif n.g and n.g==o.g and n.o==o.o and (n.o or 0)>0 then local g=n.group b=R[n.o+1]*((((n.x-g.x)*(o.y-g.y)-(n.y-g.y)*(o.x-g.x))>0) and 1 or -1) end
        e[#e+1]={o.id,math.floor(b+0.5)} end end
      local c if n.isAttribute and n.options then c={} for i,x in ipairs(n.options) do c[i]=x.dn or x.name end end
      local u=unreadOf(n) -- its lines with no reading here
      local cq=n.type=="Notable" and n.conqueredBy and n.conqueredBy.conqueror.type if cq then out.turns=out.turns or {} if not out.turns[cq] then local t={} for i,x in ipairs(LEGION.kinds[cq] or {}) do t[i]={id=x.id,n=x.dn,sd=x.sd,u=unreadOf(x)} end out.turns[cq]=t end end
      out.nodes[#out.nodes+1]={id=n.id,n=n.dn,t=n.type,asc=n.ascendancyName,sd=n.sd,l=l,x=n.x,y=n.y,start=n.type=="ClassStart" and n.alloc or nil,e=e,attr=n.isAttribute,choices=c,u=u,cq=cq or nil,dist=n.pathDist,lock=n.unlockConstraint and true or nil,r=not n.ascendancyName and n.type=="Notable" and n.recipe or nil,rings=rings} end end
    for nm,k in pairs(build.spec.tree.keystoneMap) do local kn=build.spec.nodes[k.id] or k if kn.nodesInRadius then local rr={} for i,set in pairs(kn.nodesInRadius) do local r={} for nid in pairs(set) do r[#r+1]=nid end rr[tostring(i)]=r end out.keystones[nm]={id=k.id,rings=rr} end end
    for i,r in ipairs(data.jewelRadius) do out.radii[i]={label=r.label,inner=r.inner,outer=r.outer} end say(out)
  else say({err="?"}) end end
