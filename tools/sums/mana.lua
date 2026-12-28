-- What a skill you hold down costs in Mana a second. The game says, on Cyclone, Snipe and Flameblast, that modifiers to
-- attack or cast speed also change that cost. The calculator reads the line and does nothing with it, so it is done here.
-- The skill's own speed and the weapon's own are part of the skill's listed cost, and are left out.
local SAYS={attack_speed_modifiers_apply_to_over_time_cost=true,cast_speed_modifiers_apply_to_over_time_cost=true}
return function(o,ms)
  -- a skill paid for by the use has its cost a second listed too: that is the same Mana again, so it counts as none here
  if (o.ManaCost or 0)>0 then return 0 end
  local c=o.ManaPerSecondCost or 0 if c<=0 or not ms then return c end
  local ge=ms.activeEffect and ms.activeEffect.grantedEffect local says=false
  for _,ss in ipairs(ge and ge.statSets or {}) do for _,st in ipairs(ss.stats or {}) do if SAYS[st] then says=true end end end
  if not says then return c end
  local cfg=ms.skillCfg local own="Skill:"..tostring(ge.id)
  local k=1+ms.skillModList:Sum("INC",cfg,"Speed")/100
  for _,x in ipairs(ms.skillModList:Tabulate("MORE",cfg,"Speed")) do if x.mod.source~=own then k=k*(1+x.value/100) end end
  return c*k,k
end
