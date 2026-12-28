-- A job with "measure":"poison": a hit that Poisons counts as its hits and the Poison together, each second.
-- The calculator keeps the two apart, so this puts their sum beside them, as HitAndPoison, each time it finishes one.
-- Its Poison figure is the strongest Poison on the enemy (the game lets one count by default) while you attack without stopping.
-- Poisonburst Arrow is two parts in the calculator: the arrow, which hits, and the burst, which only Poisons. The arrow is counted as
-- usual, then the same character is worked out a second time with the burst chosen, and the burst's Poison is put beside the arrow's hits.
local calcs=require("Modules.CalcBase") local perform,initEnv=calcs.perform,calcs.initEnv
local pickPart=dofile((debug.getinfo(1,"S").source:match("@(.*/)") or "").."part.lua")
local BURST={["Poisonburst Arrow"]=2} local made=setmetatable({},{__mode="k"}) local inside=false
calcs.initEnv=function(b,mode,override,spec) local env,x,y,z=initEnv(b,mode,override,spec) if env then made[env]={b,mode,override} end return env,x,y,z end
calcs.perform=function(env,...) local a,b,c=perform(env,...) local o=env.player and env.player.output
  local as=env.player and env.player.mainSkill local e=as and as.activeEffect local gi=e and e.srcInstance local part=e and BURST[e.grantedEffect.name]
  if part and gi and made[env] and not inside then inside=true pickPart(gi,part) local m=made[env]
    local ok,err=pcall(function() local e2=initEnv(m[1],m[2],m[3]) 
      -- the gem's words: "creates a burst of Poison on hit". The calculator lets every burst land, so only as many bursts are counted as arrows that hit.
      local sd,hit=e2.player.mainSkill.skillData,o.HitChance or o.MainHand and o.MainHand.HitChance or 100 sd.dpsMultiplier=(sd.dpsMultiplier or 1)*hit/100
      perform(e2,true) local q=e2.player.output
      o.PoisonDPS=q.PoisonDPS or 0 o.PoisonDuration=q.PoisonDuration or q.MainHand and q.MainHand.PoisonDuration o.PoisonMagnitudeEffect=q.PoisonMagnitudeEffect
      o.PoisonStacksMax=q.PoisonStacksMax or q.MainHand and q.MainHand.PoisonStacksMax end)
    pickPart(gi,1) inside=false if not ok then error(err) end end
  if o then o.HitAndPoison=(o.TotalDPS or 0)+(o.PoisonDPS or 0) end return a,b,c end
return "HitAndPoison"
