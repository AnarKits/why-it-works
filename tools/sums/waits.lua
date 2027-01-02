-- What the unique items worn wait for: a line that does nothing until something else in the build Blinds, Freezes, summons. The lines are in data/waits.csv
-- (tools/waits.py turns them into waits-data.lua). What gives each state is below, read from the game's own words on everything in the build: its skills and
-- supports, every piece worn, the passives and the lines typed in. In doubt a state counts as given: saying nothing is allowed, a false "nothing here Freezes" is not.
local ROWS=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."waits-data.lua")
local G={} -- state -> does this give it? x: {text=, t= the skill's types, skill= it is a skill and not a support, name=}
local function any(s,...) for _,p in ipairs({...}) do if s:find(p) then return true end end return false end
local function typed(...) local l={...} return function(x) for _,k in ipairs(l) do if x.t[SkillType[k]] then return true end end return false end end
-- a skill that hits with this element, or a line that adds it
local function element(nm,word) return function(x) local s=x.text:gsub("taken as [%a ]+","") if s:find("supported skills deal [%d%% ]*less") or s:find("but deal less") then s=s:gsub("less [%a ]-damage","") end
  if x.skill and x.t[SkillType[nm]] or any(s,"as extra "..word,"gain "..word.." damage","gain as "..word,"extra %a+ or "..word,"as extra damage of","to "..word.." damage",word.." damage instead","added .-"..word,"adds .-"..word,"additional "..word) or not x.support and any(s,"deal%a* [%a%d%% ]-"..word.." damage") then return true end
  return any(s,"extra damage of all elements","extra damage of a random element","of each element","random element","elemental damage as extra") end end
local fire,cold,lightning=element("Fire","fire"),element("Cold","cold"),element("Lightning","lightning")
-- "grants you a Frenzy Charge", "gain 2 Rage": with the small words and the numbers out
local function bare(s) return (s:gsub("[%d%.%%]+ ?",""):gsub("%f[%a]you ",""):gsub("%f[%a]an? ",""):gsub("at least one ",""):gsub("%f[%a]your? ","")) end
local function gains(what) return function(x) local s=bare(x.text) return any(s,"gain%a* "..what,"grant%a* "..what,"generat%a* "..what,"gain%a* random charge","power, frenzy, or endurance","regenerat%a* "..what,"regenerat%a* of maximum "..what,"grants? up to maximum "..what,"gain%a* additional charge","grant%a* random charge") end end
-- words that only speak of a state, and give none: "cannot inflict Blind", "preventing them from inflicting Bleeding", "Curses you inflict"
local function plain(s) for _,p in ipairs({"cannot [%a ]-inflict %a+","cannot ignite","cannot be %a+","preventing %a+ from inflicting %a+","curses? you inflict","bleeding you inflict","withered you inflict","poisons? you inflict","ignites? you inflict","freeze you inflict","increased pin buildup"}) do s=s:gsub(p,"") end return s end
G["Blinded"]=function(x) local s=x.text:gsub("blinded targets",""):gsub("blinded enem","") return any(s,"%f[%a]blinds%f[%A]","blinding","are blinded","chance to blind","inflict%a* blind","blind .-on hit","blind enem","blind target") end
G["Ignited"]=function(x) return fire(x) or any(x.text,"contribut%a* to .-ignite","ignites? enem","them to ignite","be .-ignited","minions ignite","always ignite","igniting enem","can ignite") end
G["Frozen"]=function(x) return cold(x) or any(x.text,"contribut%a* to .-freeze","freezes? enem","suffer freeze build","freezing") end
G["Chilled"]=function(x) return cold(x) or any(x.text,"contribut%a* to .-chill","chills? .-enem","chilled ground") end
G["Shocked"]=function(x) return lightning(x) or any(x.text,"contribut%a* to .-shock","shocks? .-enem","are shocked","shocked ground") end
G["Poisoned"]=function(x) return any(x.text,"poison .-on hit","chance to poison","inflicts?%f[%A] .-poison","poisoning","causes? .-poison","poisonous","poison gas","poisons? the enem","critical hits poison","poisoned ground","apply necrotic poison","trigger poison") end
G["Bleeding"]=function(x) return any(x.text,"inflicts? bleeding","bleed chance","bleed on hit","bleeding on hit","chance to bleed","caus%a* bleeding","%f[%a]incision","inflicting more powerful bleeding","bleeding damage") end
G["Withered"]=function(x) return any(x.text,"withers? ","are withered","withering","inflict%a* .-wither","chance to wither") end
local curse=typed("AppliesCurse","Hex") G["Cursed"]=function(x) return curse(x) or any(x.text,"curse enem","curse target","curse non","inflict%a* .-curse","are cursed","curses? .-on hit") end
G["Marked"]=typed("Mark")
G["Pinned"]=function(x) return any(x.text,"%f[%a]pinning","%f[%a]pins%f[%A]","%f[%a]pin%f[%A]") end
G["Parried"]=function(x) return x.buckler or x.name=="Parry" or any(x.text,"%f[%a]parry%f[%A]","parried on hit","inflict%a* parried","appl%a* parried","count as .-parried") end
G["Rage"]=gains("rage")
G["Frenzy Charges"]=gains("frenzy charge") G["Endurance Charges"]=gains("endurance charge")
local power=gains("power charge") G["Charges"]=function(x) return G["Frenzy Charges"](x) or G["Endurance Charges"](x) or power(x) end
G["Minions"]=typed("CreatesMinion","Minion","CreatesUndeadMinion","CreatesSkeletonMinion","CreatesDemonMinion","CreatesCompanion","Companion")
local undead=typed("CreatesUndeadMinion","CreatesSkeletonMinion") G["Undead Minions"]=function(x) return undead(x) or G["Minions"](x) and any(x.text,"undead","skelet","zombie","spectre") end
G["Companions"]=typed("CreatesCompanion","Companion")
local totem=typed("SummonsTotem","SummonsAttackTotem") G["Totems"]=function(x) return totem(x) or any(x.text,"raise a totem","summon%a* .-totem") end
G["Warcry"]=typed("Warcry") G["Grenades"]=typed("Grenade") G["Banners"]=typed("Banner") G["Offerings"]=typed("Offering") G["Slams"]=typed("Slam")
local shape=typed("Shapeshift") G["Shapeshift"]=function(x) return shape(x) or any(x.text,"into animal form") end
local hazard=typed("Hazard") G["Hazards"]=function(x) return hazard(x) or any(x.text,"creat%a* .-hazard","hazardous") end
G["Fire Infusion"]=function(x) return x.t[SkillType.GeneratesInfusion] or any(x.text,"fire infusion remnant","gain%a* [%a ]-fire infusion","gain%a* [%a ]-elemental infusion") end
G["Energy"]=typed("GeneratesEnergy","Meta")
G["Armour Broken"]=function(x) return any(x.text,"break%a* .-armour","armour break","armour broken") end

-- gems of the kind that give it to nearly any build: offered where they fit the skill that is counted. None with a condition of its own (Pin needs Physical damage, Withering Touch Chaos). Each does it by its own words (the site's checks hold them to that)
local OFFER={Blinded={"Surprise Attack"},Ignited={"Fire Attunement"},Frozen={"Cold Attunement"},Chilled={"Cold Attunement"},Shocked={"Lightning Attunement"},Withered={"Withering Presence"},
  Rage={"Eternal Rage","Rage I"},Banners={"War Banner","Dread Banner","Defiance Banner"}}
local M={states=G,offer=OFFER}
-- what one gem is, in the words above. Its stats stand under the game's own names, with the marks between the words out
function M.of(e,name) local l={e.description or ""} for _,s in ipairs(e.qualityStats or {}) do if type(s[1])=="string" then l[#l+1]=s[1] end end for _,set in ipairs(e.statSets or {}) do for _,s in ipairs(set.constantStats or {}) do l[#l+1]=s[1] end for _,s in ipairs(set.stats or {}) do if type(s)=="string" then l[#l+1]=s end end end
  return {name=name or e.name,t=e.skillTypes or {},skill=not e.support,support=e.support,text=plain((table.concat(l," . "):gsub("_"," "):lower()))} end
-- A skill that the waiting line itself sets off ("Trigger Eternal Screams when you Pin a target") does not count as what it waits for.
-- B: parts() everything in the build, piece by piece: gems {e=,name=} and lines {slot=,line=}; worn() the pieces; could() gems that could go in
function M.find(B) local have={} for _,p in ipairs(B.parts()) do have[#have+1]=p.e and M.of(p.e,p.name) or {t={},text=plain(p.line:lower()),raw=p.line,slot=p.slot,buckler=p.buckler} end
  local out,by={},{} for _,w in ipairs(B.worn()) do for _,r in ipairs(ROWS) do if r.name==w.name then local line for _,l in ipairs(w.lines) do if l:find(r.line,1,true) then line=l break end end
    if line then local given for _,x in ipairs(have) do if not (x.slot==w.slot and x.raw==line) and not (x.name and line:find("Trigger "..x.name,1,true)) and G[r.state](x) then given=x by[#by+1]={name=w.name,state=r.state,by=x.name or x.raw} break end end
      if not given then local could={} for _,n in ipairs(OFFER[r.state] or {}) do if B.could()[n] then could[#could+1]=n end end out[#out+1]={slot=w.slot,name=w.name,state=r.state,line=line,could=could} end end end end end
  return out,by end -- by: the same for the lines that do get what they wait for, and what gives it: for the checks
return M
