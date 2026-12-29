-- Makes the stand-in weapon for a level: the newest plain base (see below for crossbows) the character can hold, with each wanted line
-- one tier below the best that can roll at that level, at that tier's lowest roll.
-- usage (from Path of Building's src folder): luajit weapon.lua "<kind>" <level> [<level> ...]   e.g. "Bow" 41 52 65
-- kinds: Bow, Two Hand Mace, Quarterstaff, Spear, Crossbow, One Hand Mace, Dagger (a Spear or Dagger keeps its base's own line out of the sums)
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local args={...} ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua") local json=require("dkjson") newBuild()
local kind=table.remove(args,1)
local GROUPS={"LocalPhysicalDamagePercent","LocalPhysicalDamage","LocalIncreasedAttackSpeed"}
local function fits(mod,tags) for i,k in ipairs(mod.weightKey or {}) do if tags[k] or k=="default" then return (mod.weightVal[i] or 0)>0 end end return false end
local out={}
for _,lv in ipairs(args) do lv=tonumber(lv)
  local base,bn for name,b in pairs(build.data.itemBases) do local w=b.weapon
    if b.type==kind and w and w.PhysicalMin and not (b.name or name):match("^Rune") and not name:match("Unique") and not (b.implicit and b.implicit~="" and kind~="Spear" and kind~="Dagger" and kind~="Trap") and (b.req and b.req.level or 0)<=lv and not b.hidden then
      -- where two bases share the newest level, the one that asks least of Strength, Dexterity and Intelligence (a Seaglass Spear asks 50 Intelligence, a Swift Spear of the same level none), then the first by name
      local function asks(x) local r=x.req or {} return (r.str or 0)+(r.dex or 0)+(r.int or 0) end
      local lb,lx=(b.req.level or 0),base and (base.req.level or 0)
      if not base or lb>lx or (lb==lx and (asks(b)<asks(base) or (asks(b)==asks(base) and (b.name or name)<bn))) then base,bn=b,(b.name or name) end end end
  -- most crossbows have a line of their own. Where the newest plain one is over 20 levels old, take the newest of all and leave its line out
  if base and lv-(base.req.level or 0)>20 then for name,b in pairs(build.data.itemBases) do local w=b.weapon local l=b.req and b.req.level or 0
    if b.type==kind and w and w.PhysicalMin and not (b.name or name):match("^Rune") and not name:match("Unique") and not name:match("Verisium") and l<=lv and not b.hidden and
      (l>(base.req.level or 0) or (l==(base.req.level or 0) and (b.name or name)<bn)) then base,bn=b,(b.name or name) end end end
  assert(base,"no base for "..kind.." at "..lv)
  local lines,search={},{}
  for _,g in ipairs(GROUPS) do local tiers={} for id,m in pairs(build.data.itemMods.Item) do if m.group==g and (m.level or 0)<=lv and fits(m,base.tags or {}) then tiers[#tiers+1]=m end end
    table.sort(tiers,function(a,b) return a.level>b.level end)
    local m=tiers[2] or tiers[1] if m then local text=m[1]
      local mins={} local line=text:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)",function(a,b) mins[#mins+1]=tonumber(a) return a end)
      if #mins==0 then for v in text:gmatch("[%d%.]+") do mins[#mins+1]=tonumber(v) end end
      local hash for h in pairs(m.tradeHashes or {}) do hash=h end
      lines[#lines+1]=line search[#search+1]={hash and ("explicit.stat_"..hash) or nil,mins,line,m.level} end end
  local w=base.weapon
  out[tostring(lv)]={base=bn,baseLevel=base.req.level,phys={w.PhysicalMin,w.PhysicalMax},aps=w.AttackRateBase,crit=w.CritChanceBase,implicit=base.implicit,lines=lines,search=search,
    raw="Rarity: RARE\nStand-in Weapon\n"..bn.."\nImplicits: 0\n"..table.concat(lines,"\n")} end
say(json.encode(out,{indent=true}))
