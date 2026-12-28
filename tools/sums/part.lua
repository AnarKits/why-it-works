-- Picks which of a skill's hits the sums count ("part" in a job: 1 is the first the game lists, 2 the second).
-- A crossbow gem holds two skills, the one that loads the bolts and the one that shoots them, so the choice is set on
-- every skill the gem grants: set only on the first, the sums silently count the shot's own hit instead of its blast.
return function(gi,part)
  if not part then return end
  -- a skill that charges up: {"part": 1, "stages": 10} counts it released at that stage
  if type(part)=="table" then gi.skillStageCount=part.stages gi.skillStageCountCalcs=part.stages part=part.part or 1 end
  local d=gi.gemData or {}
  local all={gi.grantedEffect or d.grantedEffect}
  for _,ge in ipairs(d.additionalGrantedEffects or {}) do all[#all+1]=ge end
  for _,k in ipairs({"statSet","statSetCalcs"}) do gi[k]=gi[k] or {} gi[k].index=part for _,ge in ipairs(all) do if ge.id then gi[k][ge.id]=part end end end
end
