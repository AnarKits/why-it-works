-- A stand-in character for ANY active gem at ANY level: class, weapon, off hand, gem level, plain lines. Nothing worked out beforehand.
-- Same rule as tools/sums/weapon.lua: newest plain base the level allows; each line one tier below the best, at its lowest roll.
local M={} local SKIP={["^Runeforged"]=1}
local function lv(b) return b.req and b.req.level or 0 end
local bases={}
function M.base(kind,level,sub) local key=kind..level..(sub or "") if bases[key] then return bases[key] end local best
  for _,plain in ipairs({true,false}) do for k,b in pairs(data.itemBases) do local nm=b.name
    if nm and b.type==kind and (not sub or b.subType==sub) and lv(b)<=level and not b.hidden and not nm:match("^Runeforged") and not nm:match("Verisium") and not k:match("Unique") then
      local imp=b.implicit and b.implicit~="" and not b.implicit:match("^Grants Skill[^\n]*$") if not (plain and imp) then
        if not best or lv(b)>lv(best) or lv(b)==lv(best) and nm<best.name then best=b end end end end
    if best and (level-lv(best)<=20 or not plain) then break end end
  bases[key]=best return best end
local function fits(m,tags) for i,k in ipairs(m.weightKey or {}) do if tags[k] or k=="default" then return (m.weightVal[i] or 0)>0 end end return false end
function M.line(group,level,tags,want) local t={} for _,m in pairs(data.itemMods.Item) do if m.group==group and (m.level or 0)<=level and fits(m,tags) and (not want or m[1]:find(want,1,true)) then t[#t+1]=m end end
  table.sort(t,function(a,b) return a.level>b.level end) local m=t[2] or t[1] return m and (m[1]:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)","%1")) end
function M.piece(kind,level,groups,sub) local b=M.base(kind,level,sub) if not b then return nil end local l={} for _,g in ipairs(groups or {}) do l[#l+1]=M.line(g,level,b.tags or {}) end
  return "Rarity: RARE\nStand-in\n"..b.name.."\nImplicits: 0\n"..table.concat(l,"\n"),b.name end
local ATTACK={"LocalPhysicalDamagePercent","LocalPhysicalDamage","LocalIncreasedAttackSpeed"}
local ORDER={"Bow","Crossbow","Spear","Quarterstaff","Talisman","Two Hand Mace","Two Hand Sword","Dagger","Claw","Flail","Two Hand Axe","One Hand Mace","One Hand Sword","One Hand Axe","Staff","Wand"}
local CLASS={Bow="Ranger",Crossbow="Mercenary",Spear="Huntress",Quarterstaff="Monk",Talisman="Druid",["Two Hand Mace"]="Warrior",["One Hand Mace"]="Warrior",["Two Hand Sword"]="Duelist",["One Hand Sword"]="Duelist",Dagger="Shadow",Claw="Shadow",Flail="Templar",Trap="Shadow"}
function M.gemLevel(e,level) local g=1 for i=1,20 do local x=e.levels[i] if x and (x.levelRequirement or 0)<=level then g=i end end return g end
local function between(level,t) local a=t[1] for _,b in ipairs(t) do if level<=b[1] then if b[1]==a[1] then return b[2] end return math.floor(a[2]+(b[2]-a[2])*(level-a[1])/(b[1]-a[1])+0.5) end a=b end return a[2] end
-- what to wear and who to be, for a gem from data.gems
function M.make(g,level) local e=g.grantedEffect local types,n={},0 local all={e} for _,x in ipairs(g.additionalGrantedEffects or {}) do if not x.support then all[#all+1]=x end end
  -- the gem's own skill says what it needs; what it sets off (a shockwave, a shade) only where the gem itself asks for nothing
  local attack=false for _,x in ipairs(all) do if n==0 or x==e then for k in pairs(x.weaponTypes or {}) do if not types[k] then types[k]=true n=n+1 end end end attack=attack or (x.skillTypes or {})[SkillType.Attack] and not (x.skillTypes or {})[SkillType.NonWeaponAttack] end
  local st=e.skillTypes or {} local tags=g.tags or {} local r={items={},gemLevel=M.gemLevel(e,level)}
  local minion=tags.minion or st[SkillType.Minion] or st[SkillType.CreatesMinion] local kind
  if st[SkillType.ThrowsTrap] then kind="Trap"
  elseif n>6 then -- nearly any weapon will do: the one people of its attributes carry
    kind=g.reqDex>0 and g.reqInt>0 and "Quarterstaff" or g.reqStr>0 and g.reqDex>0 and types.Spear and "Spear" or g.reqDex>0 and (types.Bow and "Bow" or "Spear") or g.reqInt>0 and "Quarterstaff" or "Two Hand Mace"
  elseif n>0 then for _,k in ipairs(ORDER) do if types[k] then kind=k break end end if (types.Targe or types.Buckler or types.Shield) and not (types.Dagger) then kind=types.Targe and "One Hand Mace" or "Spear" r.off=types.Targe and "Targe" or "Buckler" end end
  if kind and kind~="Staff" and kind~="Wand" then r.kind=kind r.class=CLASS[kind] or "Warrior" r.items["Weapon 1"],r.base=M.piece(kind,level,ATTACK)
  elseif minion and not tags.spell and not st[SkillType.Attack] then r.kind="Sceptre" r.class="Witch" r.items["Weapon 1"],r.base=M.piece("Sceptre",level,{"LocalIncreasedSpiritPercent","AlliesInPresenceAllDamage","GlobalIncreaseMinionSpellSkillGemLevelWeapon"}) r.items["Body Armour"]=M.piece("Body Armour",level,{"BaseSpirit"},"Energy Shield")
  elseif attack then r.kind=g.reqDex>0 and g.reqInt>0 and "Quarterstaff" or g.reqDex>0 and "Spear" or g.reqInt>0 and "Quarterstaff" or "Two Hand Mace" r.class=CLASS[r.kind] r.items["Weapon 1"],r.base=M.piece(r.kind,level,ATTACK)
  else local el=tags.fire and "Fire" or tags.cold and "Cold" or tags.lightning and "Lightning" or tags.chaos and "Chaos" or tags.physical and "Physical" r.kind="Staff" r.class=(el=="Chaos" or el=="Physical") and "Witch" or "Sorceress"
    r.items["Weapon 1"],r.base=M.piece("Staff",level,{"StaffMoreSpellDamage",el and "GlobalIncrease"..el.."SpellSkillGemLevelWeapon" or "GlobalIncreaseSpellSkillGemLevelWeapon","IncreasedCastSpeed"}) end
  if r.off then r.items["Weapon 2"]=M.piece(r.off,level,{}) end
  -- the plain lines the build pages use, between their own levels: 41, 52 and 65 are exactly theirs
  r.mods={"+"..between(level,{{1,0},{20,150},{41,450},{52,650},{65,900},{90,1400},{100,1500}}).." to maximum Life","+"..between(level,{{1,0},{20,50},{41,150},{52,225},{65,300},{100,450}}).." to maximum Mana","+135% to all Elemental Resistances"}
  if level>=30 then r.mods[#r.mods+1]="40% increased Mana Regeneration Rate" end if r.kind=="Sceptre" then r.mods[#r.mods+1]="+"..between(level,{{1,0},{41,60},{100,60}}).." to Spirit" end
  return r end
return M
