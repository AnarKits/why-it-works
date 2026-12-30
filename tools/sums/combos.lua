-- Skills that work together: what one leaves behind, and what another does with it. The rows are in data/combos.csv (tools/combos.py turns them into
-- combos-data.lua). Path of Building has a switch for some of these states and no word for the others, so this does two things: a gem in the build's slots
-- that gives a state turns it on, and the lines Path of Building has no reading of are given one. Only for a job that asks ("combos": true): the pages'
-- own sums stay as they are. A state is only ever turned on for the skill that is counted, and only where the chart says that skill uses it.
local ROWS=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."combos-data.lua")
-- the states Path of Building asks about itself, by the name of its setting
local SWITCH={["Frenzy Charges"]="useFrenzyCharges",["Power Charges"]="usePowerCharges",["Endurance Charges"]="useEnduranceCharges",Frozen="conditionEnemyFrozen",Shocked="conditionEnemyShocked",["Armour Broken"]="conditionEnemyArmourBroken"}
local M={} local function own(state) return "combo"..state:gsub("%W","") end local function var(state) return SWITCH[state] or own(state) end M.var=var
-- a line of the skill's own that Path of Building has no reading of: more damage, while the state is on
for _,r in ipairs(ROWS) do if r.how=="more" then local ge=assert(data.skills[r.id],r.id) for _,set in ipairs(ge.statSets or {}) do if not rawget(set.statMap,r.value) then
  local m=modLib.createMod("Damage","MORE",nil,0,0,{type="Condition",var=own(r.state)}) m.source="Skill:"..r.id set.statMap[r.value]={m} end end end end
-- B: what the server lends: known (settings by name), main() the skill counted, its gem and which hit is counted; held() the names of what gives, in the slots, worn, or in the character's own file
-- Lethal Venom, an Assassin passive: only one regular Poison of yours at a time, and one that runs out comes back as a Necrotic one half the time, for 16 seconds.
-- Path of Building reads its "30% faster" and not the rest. The flag is put on the passive, and what it means is counted in damage()
local LETHAL=22050 local function lethal() local n=build.spec.nodes[LETHAL] if not n or not n.modList or n.onePoison==n.modList then return end n.onePoison=n.modList -- the tree makes the list anew when the ascendancy changes
  local a=modLib.createMod("OnePoison","FLAG",true) local b=modLib.createMod("PoisonStacks","OVERRIDE",1,0,0,{type="Condition",var=own("Necrotic Poison"),neg=true}) for _,m in ipairs({a,b}) do m.source="Tree:"..LETHAL n.modList:AddMod(m) end end
do local base=require("Modules.CalcBase") local perform=base.perform base.perform=function(env,...) local a,b,c=perform(env,...) if env.player and env.player.output and env.player.modDB:Flag(nil,"OnePoison") then env.player.output.OnePoison=env.player.modDB:GetCondition("DualWielding") and 2 or 1 end return a,b,c end end
function M.start(B) local tab=build.configTab local last local C={}
  local function rows() local x=B.main() local out={} if x then for _,r in ipairs(ROWS) do if r.does=="uses" and r.kind=="skill" and r.name==x.name and r.part~=x.part then out[#out+1]=r end end end return out,x end
  local function gives(state,held,maybe) local out={} for _,r in ipairs(ROWS) do local h=held[r.name] if r.state==state and h and (r.does=="gives" or r.does=="skips" or maybe and r.does=="maybe") and (r.when~="in your main hand" or h=="main") then
    -- a character's own file already says which of Path of Building's own settings are on
    if not (h=="file" and SWITCH[state]) then out[#out+1]=r end end end return out end
  -- which states are on: switched on by hand, or given by something in the build and not switched off by hand
  local function on(l,held) local t,given={}, {} for _,r in ipairs(l) do if r.how~="note" and t[r.state]==nil then local i=tab.input[var(r.state)] local g=gives(r.state,held) given[r.state]=g[1] and true or nil if i==nil then t[r.state]=g[1]~=nil else t[r.state]=i and true or false end end end return t,given end
  local real=tab.BuildModList local wear
  local function key() local l=rows() local t=on(l,B.held(wear)) local k={} for _,r in ipairs(l) do if t[r.state] then k[#k+1]=r.state..r.name end end return table.concat(k,"|") end
  tab.BuildModList=function(self,...) real(self,...) local l=rows() local t,given=on(l,B.held(wear)) local done={}
    local function turn(v) if done[v] or not B.known[v] or not B.known[v].apply or self.input[v]~=nil then return end done[v]=true B.known[v].apply(true,self.modList,self.enemyModList,build) end
    for _,r in ipairs(l) do if t[r.state] then if SWITCH[r.state] then turn(SWITCH[r.state]) else self.modList:NewMod("Condition:"..own(r.state),"FLAG",true,"Config") end if r.how=="switch" then turn(r.value) end
      -- a Bite takes the Poisons out of the limit before the next stab, so the limit never binds. How much of the time goes to the Bite comes off in damage()
      if r.how=="cycle" then self.modList:NewMod("PoisonStacks","OVERRIDE",1e6,"Config") self.modList:NewMod("PoisonCanStack","FLAG",true,"Config") end end end last=key() end
  -- before any figure: the states as the build stands now, with this piece on
  function C.sync(w) lethal() wear=w if key()~=last then tab:BuildModList() end end
  -- the damage with the other hit in it. "count" gives the damage and one hit of the part asked for
  function C.damage(d,count,o,other) local l,x=rows() local more
    local came=o.OnePoison and (o.PoisonDPS or 0)>0 and not o.NecroticPoison and not o.GasCloudPoison
    if not l[1] and not came then return d end local t=on(l,B.held(wear)) if came and not t["Necrotic Poison"] then local v=o.PoisonDPS*0.5*16/(o.PoisonDuration or o.MainHand.PoisonDuration) more={{w="back",d=v}} d=d+v end
    for _,r in ipairs(l) do if r.how=="vines" then local a,b=r.value:match("(%d+)>(%d+)") local _,hit=count(r.part) local n=tonumber(t[r.state] and b or a) d=d+hit*n more=more or {} more[#more+1]={w=r.how,n=n,d=hit*n}
      -- stab, Bite, stab, Bite, each at its own speed. A Bite that misses leaves its Poisons under the limit. The Bite's own hit counts, and one hit of the serpent
      -- (the game gives it two) where what the stab leaves would deal a tenth of the enemy's Ailment Threshold: that is what lures one
      elseif r.how=="cycle" then if t[r.state] then local function one(x) return x and x.MainHand or {} end local function lands(x) return (x.HitChance or one(x).HitChance or 100)/100 end
        local b,snake=other(r.value,1),other(r.value,2) local sa,sb=o.Speed or 1,b and b.Speed or (o.Speed or 1)*70/85 local stab,bite=sb/(sa+sb),sa/(sa+sb) local p=o.PoisonDPS or 0 local two=o.OnePoison==2 and p/2 or 0 local hit=lands(b or o)
        local v=(d-two-(p-two)*(1-hit))*stab p=p-two local lured=p/sa>=0.1*(o.EnemyAilmentThreshold or 0) if b then v=v+(b.TotalDPS or 0)*bite if lured then v=v+((snake.TotalDPS or 0)+(snake.PoisonDPS or 0))*bite*hit end end
        more=more or {} more[#more+1]={w=r.how,d=v-d,n=(o.PoisonStackPotential or one(o).PoisonStackPotential or 0)*1e6*stab*hit,share=stab,own=b and (b.TotalDPS or 0)*bite or nil,snake=b and lured and ((snake.TotalDPS or 0)+(snake.PoisonDPS or 0))*bite*hit or nil,miss=p*(1-hit)*stab,one=two>0 and two*stab or nil} d=v end
      elseif t[r.state] and (r.how=="add" or r.how=="instead") then local v=count(r.part) more=more or {} more[#more+1]={w=r.how,s=r.state,d=v} if r.how=="instead" then d=v else d=d+v end end end return d,more end
  -- which hit lands in place of the usual one now, for the sum that is shown
  function C.part() local l=rows() local t=on(l,B.held()) for _,r in ipairs(l) do if r.how=="instead" and t[r.state] then return r.part end end end
  -- for the slots: every state this skill can use, whether it is on, what in the build gives it, and what could
  function C.links() local l=rows() local held=B.held() local t=on(l,held) local out={} for _,r in ipairs(l) do local by,could={}, {} for _,g in ipairs(gives(r.state,held,true)) do by[#by+1]={n=g.name,maybe=g.does=="maybe" or nil,when=g.when} end
      for _,g in ipairs(ROWS) do if g.state==r.state and g.does=="gives" and g.kind=="skill" and not held[g.name] then could[#could+1]={n=g.name,w=g.words,when=g.when} end end
      out[#out+1]={s=r.state,w=r.words,how=r.how,on=t[r.state] or nil,var=var(r.state),by=by,could=could} end return out end
  -- the settings of ours, beside Path of Building's own: {var, label}. And whether one of either is on because something in the build gives it
  function C.asks() local out,seen={}, {} for _,r in ipairs(rows()) do if r.how~="note" and not seen[r.state] then seen[r.state]=true out[#out+1]={var=var(r.state),label=r.state.."?",state=r.state} end end return out end
  function C.given(v) local l=rows() if tab.input[v]~=nil then return false end local _,g=on(l,B.held(wear)) for _,r in ipairs(l) do if r.how~="note" and g[r.state] and (var(r.state)==v or r.how=="switch" and r.value==v) then return true end end return false end
  return C end
for _,r in ipairs(ROWS) do if not SWITCH[r.state] then M[own(r.state)]=true end end
return M
