-- Picks which of a skill's hits the sums count ("part" in a job: 1 is the first the game lists, 2 the second).
-- A crossbow gem holds two skills, the one that loads the bolts and the one that shoots them, so the choice is set on
-- every skill the gem grants: set only on the first, the sums silently count the shot's own hit instead of its blast.
local calcs,share,trap
return function(gi,part)
  if not part then return end
  -- a hit that only happens for some of your shots: {"part": 3, "share": 0.5} counts every second one, in each sum the calculator makes
  share=type(part)=="table" and part.share or nil
  if share and not calcs then calcs=require("Modules.CalcBase") local initEnv=calcs.initEnv
    calcs.initEnv=function(...) local env,x,y,z=initEnv(...) local sk=env and env.player and env.player.mainSkill
      if share and sk and sk.skillData then sk.skillData.dpsMultiplier=(sk.skillData.dpsMultiplier or 1)*share end return env,x,y,z end end
  -- a trap: {"part": 1, "gem": "<the gem's own id>", "trap": true} counts what one trap does when it goes off, once each time the cooldown gives
  -- a trap back. The calculator lets it go off as often as the weapon swings, so the throw's own cooldown is put in its place. "gem" is for a trap
  -- that comes with the trap you hold: it isn't a gem you can own, so the calculator can't be asked for it by name.
  if type(part)=="table" and part.gem and gi.gemId~=part.gem then gi.gemId=part.gem
    for _,g in ipairs(build.skillsTab.socketGroupList) do if g.gemList[1]==gi then build.skillsTab:ProcessSocketGroup(g) end end end
  if type(part)=="table" and part.trap and not trap then trap=true local base=require("Modules.CalcBase") local perform=base.perform
    base.perform=function(env,...) local sk=env.player and env.player.mainSkill local e=sk and sk.activeEffect
      if e and SkillType.TriggeredByTrap and sk.skillTypes[SkillType.TriggeredByTrap] then for _,t in ipairs(env.player.activeSkillList) do
        if t.skillTypes[SkillType.ThrowsTrap] and t.activeEffect.srcInstance==e.srcInstance then sk.skillData.timeOverride=calcSkillCooldown(t.skillModList,t.skillCfg,t.skillData) end end end
      return perform(env,...) end end
  -- a skill that charges up: {"part": 1, "stages": 10} counts it released at that stage
  if type(part)=="table" and not part.stages then part=part.part or 1 end
  if type(part)=="table" then gi.skillStageCount=part.stages gi.skillStageCountCalcs=part.stages part=part.part or 1 end
  local d=gi.gemData or {}
  local all={gi.grantedEffect or d.grantedEffect}
  for _,ge in ipairs(d.additionalGrantedEffects or {}) do all[#all+1]=ge end
  for _,k in ipairs({"statSet","statSetCalcs"}) do gi[k]=gi[k] or {} gi[k].index=part for _,ge in ipairs(all) do if ge.id then gi[k][ge.id]=part end end end
end
