-- The game's own rules that our checks rest on, read out of Path of Building: every item base with what it asks for, every unique
-- item with its base and what it asks for, and every gem with the weapon it needs, its Tier, its attribute and its Spirit.
-- Nothing here is typed by hand. site/checks/kit.js reads the file this writes.
-- usage (from Path of Building's src folder): luajit game-rules.lua out.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local outf=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local json=require("dkjson") newBuild()
local D=build.data
local function req(r) r=r or {} return {r.level or 0,r.str or 0,r.dex or 0,r.int or 0} end
-- item bases: type, kind of armour, what it asks for, and how many hands a weapon takes
-- The game uses some names for two bases (Studded Boots at level 28 and again at 54). Path of Building keeps them "best default first"
-- (Modules/Data.lua, itemBasesByName: one that is not hidden, then the lowest level); so does this, with the base's id to settle a tie.
local bases={}
local function sorted(t) local o={} for k in pairs(t) do o[#o+1]=k end table.sort(o) return o end
for _,name in ipairs(sorted(D.itemBasesByName)) do local list={}
  -- (a name from before 1.0 is kept there too, pointing at the base's new name: those are left out)
  for _,b in ipairs(D.itemBasesByName[name]) do if not b.hidden and b.name==name then list[#list+1]=b end end
  table.sort(list,function(a,b) local la,lb=a.req and a.req.level or 0,b.req and b.req.level or 0 if la~=lb then return la<lb end return a.id<b.id end)
  local b=list[1] if b then local t=b.tags or {}
    bases[name]={t=b.type,s=b.subType,q=req(b.req),h=t.twohand and 2 or t.onehand and 1 or nil,
      k=(t.sword and "sword") or (t.axe and "axe") or (t.mace and "mace") or nil,one=t.one_hand_weapon and true or nil,
      grants=b.implicit and b.implicit:match("Grants Skill: ([^\n]+)") or nil,spirit=b.spirit} end end
-- unique items, at the requirements Path of Building works out for them (a line such as "+100 Intelligence Requirement" is counted)
local uniques={}
local ulist={} for _,it in pairs(main.uniqueDB.list) do if it.base then ulist[#ulist+1]=it end end
table.sort(ulist,function(a,b) local na,nb=a.title or a.name,b.title or b.name if na~=nb then return na<nb end return tostring(a.baseName)<tostring(b.baseName) end)
for _,it in ipairs(ulist) do local r=it.requirements or {} local n=it.title or it.name
  -- one name, several bases (Grand Spectrum is three jewels): the first is kept
  if not uniques[n] then uniques[n]={b=it.baseName,t=it.type,q={r.level or 0,r.strMod or r.str or 0,r.dexMod or r.dex or 0,r.intMod or r.int or 0}} end end
-- gems
local gems={}
-- Five kinds of skill were renamed in 1.0 and Path of Building keeps both names for the one number (Data/Global.lua: "Renamed in 1.0, sharing
-- the value of the old name"). The new name is written; any other shared number takes the first name in the alphabet, so that a run gives what the last one gave.
local NEW={Hit=true,ShieldSkill=true,Strike=true,TriggersOtherSkill=true,TriggeredByTrap=true}
local NAME={} for _,n in ipairs(sorted(SkillType)) do local id=SkillType[n] if not NAME[id] or NEW[n] then NAME[id]=n end end
local function typeNames(t) local o={} for k,v in pairs(t or {}) do if v then o[#o+1]=NAME[k] end end table.sort(o) return o end
local function expr(t) local o={} for _,k in ipairs(t or {}) do o[#o+1]=NAME[k] end return #o>0 and o or nil end
local EFFECT,GEM={},{}
local LV={} -- the character level each gem level asks for is one table for every gem; it is kept once
-- Several gems can carry one name. The copy a unique item casts for you (Path of Building: gem.uniqueTriggered) is set aside where there is a gem
-- you can pick up, and so is any of a lower Tier. What is left is one skill met in several forms (Parry comes with a buckler, a sword or a dagger;
-- the plain attack of each weapon): it may be used with any of their weapons, and a support fits it if it fits any of them.
local byName={} for id,g in pairs(D.gems) do local e=g.grantedEffect if e and g.name and not e.hidden then
  local key=g.name..(e.support and "|s" or "") byName[key]=byName[key] or {} table.insert(byName[key],id) end end
local function part(e) return {skillTypes=typeNames(e.skillTypes),minionTypes=e.minionSkillTypes and typeNames(e.minionSkillTypes) or nil,noSupport=e.cannotBeSupported and true or nil} end
local PARTS={} -- every part of a skill, as Path of Building holds it, for the answers further down
for _,key in ipairs(sorted(byName)) do local ids=byName[key]
  table.sort(ids,function(a,b) local ga,gb=D.gems[a],D.gems[b] local ua,ub=ga.uniqueTriggered and 1 or 0,gb.uniqueTriggered and 1 or 0
    if ua~=ub then return ua<ub end if (ga.Tier or 0)~=(gb.Tier or 0) then return (ga.Tier or 0)>(gb.Tier or 0) end return a<b end)
  local first=D.gems[ids[1]] local forms={}
  for _,id in ipairs(ids) do local g=D.gems[id] if (g.uniqueTriggered and 1 or 0)==(first.uniqueTriggered and 1 or 0) and (g.Tier or 0)==(first.Tier or 0) then forms[#forms+1]=g end end
  local g=first local e=g.grantedEffect
  local sp=nil for i=1,20 do local x=e.levels and e.levels[i] if x and x.spiritReservationFlat then sp=x.spiritReservationFlat end
    if x and not e.support and (x.levelRequirement or 0)>0 then assert(not LV[i] or LV[i]==x.levelRequirement,"gem levels differ: "..g.name) LV[i]=x.levelRequirement end end
  local wt,wseen,words,dseen={},{},{},{}
  for _,f in ipairs(forms) do for k,v in pairs(f.grantedEffect.weaponTypes or {}) do if v and not wseen[k] then wseen[k]=true wt[#wt+1]=k end end
    for w in (f.weaponRequirements or ""):gmatch("[^,]+") do w=w:match("^%s*(.-)%s*$") if w~="" and not dseen[w] then dseen[w]=true words[#words+1]=w end end end
  table.sort(wt)
  local also,parts={},{}
  for i,f in ipairs(forms) do parts[#parts+1]={e=f.grantedEffect,g=f} if i>1 and not e.support then also[#also+1]=part(f.grantedEffect) end
    if not e.support then for _,a in ipairs(f.additionalGrantedEffects or {}) do if not a.support then parts[#parts+1]={e=a,g=f} also[#also+1]=part(a) end end end end
  local x={sup=e.support and true or nil,tier=g.Tier,weapon=#words>0 and table.concat(words,", ") or nil,types=#wt>0 and wt or nil,attr={g.reqStr or 0,g.reqDex or 0,g.reqInt or 0},
    spirit=sp,tags=g.tagString,kind=g.gemType,lineage=e.isLineage and true or nil,family=g.gemFamily,skillTypes=typeNames(e.skillTypes),
    -- which skills a support fits, as Path of Building holds it: lists of skill types with OR, AND and NOT after the things they join
    req=e.support and expr(e.requireSkillTypes) or nil,exc=e.support and expr(e.excludeSkillTypes) or nil,add=e.support and expr(e.addSkillTypes) or nil,
    ignoreMinion=e.ignoreMinionTypes and true or nil,noSupport=e.cannotBeSupported and true or nil,minionTypes=e.minionSkillTypes and typeNames(e.minionSkillTypes) or nil,
    -- the other parts of the skill (a trap's blast, a second form of the same name): each has kinds of its own
    also=#also>0 and also or nil,forms=#forms>1 and #forms or nil}
  EFFECT[key]=e GEM[key]=g PARTS[key]=parts
  -- two gems can share a name (a skill and the support of the same name): the skill is kept under the name, the support under "name (support)"
  local name=g.name if e.support and byName[g.name] then name=g.name.." (support)" end
  gems[name]=x end
-- what a gem asks of its attribute at each gem level, for a gem that asks all of one (Path of Building: calcLib.getGemStatRequirement, "In-game formula")
local gemReq={} for i=1,20 do gemReq[i]=calcLib.getGemStatRequirement(i,100,false) end
local weapons={} for k,v in pairs(D.weaponTypeInfo) do weapons[k]={hands=v.oneHand and 1 or 2,one=v.oneHand and true or nil,melee=v.melee and true or nil} end
-- each ascendancy's own small tree: what each passive is joined to and whether it costs a point (Path of Building counts none for a start, a free passive or one option of a choice)
local asc={}
for id,n in pairs(build.spec.tree.nodes) do if n.ascendancyName then local a=asc[n.ascendancyName] or {nodes={}} asc[n.ascendancyName]=a
  local links={} for _,oid in ipairs(n.linkedId or {}) do local o=build.spec.tree.nodes[oid] if o and o.ascendancyName==n.ascendancyName then links[#links+1]=oid end end table.sort(links)
  local start=n.type=="AscendClassStart" if start then a.start=id end
  a.nodes[tostring(id)]={n=n.dn,l=links,c=(start or n.isFreeAllocate~=nil or n.isMultipleChoiceOption) and 0 or 1,t=n.type} end end
-- the class each ascendancy belongs to
for _,c in pairs(build.spec.tree.classes) do for _,a in pairs(c.classes or {}) do if asc[a.name] then asc[a.name].cls=c.name end end end
for n,a in pairs(asc) do assert(a.cls,"no class for the ascendancy "..n) end
-- Passives that change with the class: one place on the tree, another name and wording for some classes (Honed Instincts is a Huntress's Primal Instinct).
-- Path of Building swaps them in by itself (Classes/PassiveSpec.lua, isSwitchable); a list of passives made for one class has to be reworded for another.
local switch={}
for id,n in pairs(build.spec.tree.nodes) do if n.isSwitchable and n.options then local by,any={},false
  for k,v in pairs(n.options) do if type(k)=="string" and type(v)=="table" and (v.dn or v.name)~=n.dn then by[k]={n=v.dn or v.name,sd=v.sd} any=true end end
  if any then switch[tostring(id)]={n=n.dn,t=n.type,sd=n.sd,by=by} end end end
-- the engine's own answer for a spread of support and skill pairs, so that the test of our copy of the rule has something to be held to
local truth,sk,su={},{},{} for k,e in pairs(EFFECT) do if k:sub(-2)=="|s" then su[#su+1]=k else sk[#sk+1]=k end end table.sort(sk) table.sort(su)
-- (a skill of several parts is asked about more often, since that is where our copy has more to get wrong; a support fits when it fits any part)
for i,s in ipairs(su) do for j,k in ipairs(sk) do if (i*31+j*17)%(#PARTS[k]>1 and 5 or 23)==0 then local ok=false
  for _,p in ipairs(PARTS[k]) do local e=p.e local actor={} actor.enemy={player=actor}
    if calcLib.canGrantedEffectSupportActiveSkill(EFFECT[s],{activeEffect={grantedEffect=e,gemData=p.g},skillTypes=e.skillTypes or {},minionSkillTypes=e.minionSkillTypes,actor=actor}) then ok=true end end
  truth[#truth+1]={s:sub(1,-3),k,ok and 1 or 0} end end end
local tf=assert(io.open(outf:gsub("game%-rules%.json$","support-truth.json"),"w")) tf:write(json.encode(truth)) tf:close()
LV[1]=0
local pob=io.popen("git -C .. rev-parse HEAD 2>/dev/null"):read("*l")
local all={pob=pob,weapons=weapons,bases=bases,uniques=uniques,gems=gems,gemReq=gemReq,gemLevel=LV,ascendancies=asc,switch=switch}
-- written with every list of names in one order, so that two runs on the same Path of Building give the same file, byte for byte
local seen,order={},{"pob","weapons","gemReq","gemLevel","ascendancies","switch","bases","uniques","gems"} for _,k in ipairs(order) do seen[k]=true end
local rest={} local function walk(t) for k,v in pairs(t) do if type(k)=="string" and not seen[k] then seen[k]=true rest[#rest+1]=k end if type(v)=="table" then walk(v) end end end walk(all)
table.sort(rest) for _,k in ipairs(rest) do order[#order+1]=k end
local f=assert(io.open(outf,"w")) f:write(json.encode(all,{keyorder=order})) f:close()
local nb,nu,ng=0,0,0 for _ in pairs(bases) do nb=nb+1 end for _ in pairs(uniques) do nu=nu+1 end for _ in pairs(gems) do ng=ng+1 end
say(string.format("bases %d, uniques %d, gems %d",nb,nu,ng))
