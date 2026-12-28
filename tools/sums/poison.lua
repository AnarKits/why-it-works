-- A job with "measure":"poison": a hit that Poisons counts as its hits and the Poison together, each second.
-- The calculator keeps the two apart, so this puts their sum beside them, as HitAndPoison, each time it finishes one.
-- Its Poison figure is the strongest Poison on the enemy (the game lets one count by default) while you attack without stopping.
local calcs=require("Modules.CalcBase") local perform=calcs.perform
calcs.perform=function(env,...) local a,b,c=perform(env,...) local o=env.player and env.player.output if o then o.HitAndPoison=(o.TotalDPS or 0)+(o.PoisonDPS or 0) end return a,b,c end
return "HitAndPoison"
