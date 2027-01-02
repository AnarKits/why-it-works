-- The gear, gem level and plain lines a worked skill is counted with, at a level nobody worked out beforehand. It starts from the nearest worked level below (or the lowest there is) and
-- makes the same choices again, by the same rule as weapon.lua and standin.lua: the newest plain base the level allows, and each line one tier below the best it can have, at its lowest roll.
local function need(b) return b.req and b.req.level or 0 end
-- the base that can have most of the lines wanted at this level, and the newest of those: a staff made for Fire can't have a Lightning line
local function base(kind,sub,level,holds) local best,most
  for _,plain in ipairs({true,false}) do for k,b in pairs(data.itemBases) do local nm=b.name
    if nm and b.type==kind and (not sub or b.subType==sub) and need(b)<=level and not b.hidden and not nm:match("^Runeforged") and not nm:match("Verisium") and not k:match("Unique") then
      local imp=b.implicit and b.implicit~="" and not b.implicit:match("^Grants Skill[^\n]*$") local n=holds(b) if not (plain and imp) and (not best or n>most or n==most and (need(b)>need(best) or need(b)==need(best) and nm<best.name)) then best,most=b,n end end end
    if best and (level-need(best)<=20 or not plain) then break end end return best end
local function shape(s) return (s:gsub("%(%-?[%d%.]+%-%-?[%d%.]+%)","#"):gsub("%d[%d%.]*","#")) end
local function fits(m,tags) for i,k in ipairs(m.weightKey or {}) do if tags[k] or k=="default" then return (m.weightVal[i] or 0)>0 end end return false end
local function rolls(text,tags,level) local want=shape(text) for _,m in pairs(data.itemMods.Item) do if m[1] and shape(m[1])==want and not m[2] and (m.level or 0)<=(level or 100) and fits(m,tags) then return true end end return false end
-- the same kind of line at this level. One that this level can't have at all is left off, and so is one the older base can have and this one can't
local function line(text,tags,level,old) local want,known,t=shape(text),false, {} for _,m in pairs(data.itemMods.Item) do if m[1] and shape(m[1])==want and not m[2] and fits(m,tags) then known=true if (m.level or 0)<=level then t[#t+1]=m end end end
  if not known then return not rolls(text,old) and text or nil end table.sort(t,function(a,b) return a.level>b.level end) local m=t[2] or t[1] return m and (m[1]:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)","%1")) or nil end
local function piece(raw,level,low) local head,name=raw:match("^(Rarity: %u+\n[^\n]*)\n([^\n]+)") if not head or not (head:match("Stand%-in") or low and head:match("\nPlain ")) then return raw end -- a worked spell or Minion names its weapon "Plain Staff": left as it was, a level 1 character held a level 41 staff. Between worked levels it stays the one below, as those pages have it
  local was for _,b in pairs(data.itemBases) do if b.name==name then was=b end end if not was then return raw end local mine={} for x in raw:gmatch("[^\n]+") do if rolls(x,was.tags or {}) then mine[#mine+1]=x end end
  local b=base(was.type,was.type=="Body Armour" and was.subType or nil,level,function(b) local n=0 for _,x in ipairs(mine) do if rolls(x,b.tags or {},level) then n=n+1 end end return n end) or was
  local l={} for x in raw:gmatch("[^\n]+") do l[#l+1]=x end local out={l[1],l[2],b.name} for i=4,#l do local x=l[i] if not x:match("^Implicits") then x=line(x,b.tags or {},level,was.tags or {}) end if x then out[#out+1]=x end end return table.concat(out,"\n") end
local function between(level,t) local a=t[1] for _,b in ipairs(t) do if level<=b[1] then if b[1]==a[1] then return b[2] end return a[2]+(b[2]-a[2])*(level-a[1])/(b[1]-a[1]) end a=b end return a[2] end
local LINES={["^%+(%d+) to maximum Life$"]={{1,0},{20,150},{41,450},{52,650},{65,900},{90,1400},{100,1500}},["^%+(%d+) to maximum Mana$"]={{1,0},{20,50},{41,150},{52,225},{65,300},{100,450}},["^%+(%d+) to Spirit$"]={{1,0},{41,60},{100,60}}}
local function gemLevel(e,level) local g=1 for i=1,20 do local x=e.levels[i] if x and (x.levelRequirement or 0)<=level then g=i end end return g end
return function(J,level) local ref for k in pairs(J.levels) do k=tonumber(k) if k<=level and (not ref or ref>level or k>ref) or k>level and (not ref or ref>level and k<ref) then ref=k end end local L=J.levels[tostring(ref)]
  local out={gemLevel=L.gemLevel,items={},start=L.start,mods={},from=ref} for _,g in pairs(data.gems) do local e=g.grantedEffect if g.name==J.skill and e and not e.support then out.gemLevel=math.max(1,math.min(gemLevel(e,level),L.gemLevel+gemLevel(e,level)-gemLevel(e,ref))) end end
  for s,raw in pairs(L.items or {}) do out.items[s]=piece(raw,level,level<ref) end
  for _,m in ipairs(L.mods or {}) do for p,t in pairs(LINES) do local n=m:match(p) if n then local v=math.floor(tonumber(n)*between(level,t)/between(ref,t)+0.5) m=v>0 and m:gsub("%d+",tostring(v),1) or nil break end end
    if m and not (level<30 and m:match("^%d+%% increased Mana Regeneration Rate$")) then out.mods[#out.mods+1]=m end end return out end
