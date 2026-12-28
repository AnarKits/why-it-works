-- A job with "measure":"minion": Minions that stay with you, such as skeletons, are counted as an army.
-- The calculator works out one Minion. How many you can have is a sum of its own: your Spirit divided by what each one takes, rounded down.
-- This puts both beside the calculator's figures each time it finishes one: ArmyDPS is one Minion's damage each second times how many you have.
local calcs=require("Modules.CalcBase") local perform=calcs.perform
calcs.perform=function(env,...) local a,b,c=perform(env,...) local o=env.player and env.player.output
  local as=env.player and env.player.mainSkill local m=o and o.Minion
  if o then o.ArmyDPS=0 if m and as then
    local each=as.skillData.SpiritReservedBase or 0 local free=(o.Spirit or 0)-math.max((o.SpiritReserved or 0)-each,0)
    o.ArmyEach=m.TotalDPS or 0 o.ArmySpirit=each o.ArmyCount=os.getenv("WIW_ONE") and 1 or each>0 and math.floor(free/each+1e-6) or 0 o.ArmyDPS=o.ArmyEach*o.ArmyCount end end
  return a,b,c end
return "ArmyDPS"
