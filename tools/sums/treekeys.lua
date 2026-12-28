-- Every keystone near a finished full tree, tried alone on top of it: writes damage, the hits lived through and how long the Mana lasts,
-- before and after. The trees hold no keystones; this is where the pages' lines about them come from.
-- usage (from Path of Building's src folder): luajit treekeys.lua job.json plan.json out.json
local here=(debug.getinfo(1,"S").source:match("@(.*/)") or "")
local jobf,planf,outf=...
local NEAR=14 -- points away at most
CHECK=function(json,KEY,read) local ALL=read(planf) local P=ALL.plans[1] local spec=build.spec local id=ALL.id
  local function refresh() build.buildFlag=true runCallback("OnFrame") end
  if P.far then build.configTab.input.enemyDistance=61 build.configTab:BuildModList() end
  for _,way in ipairs(P.order) do for _,i in ipairs(way) do spec.attributeIndex=P.attributes[tostring(i)] or 1 spec:AllocNode(spec.nodes[i]) end end refresh() refresh()
  local row do local f=assert(io.open(here.."../../data/sums/"..id..".json")) local d=json.decode(f:read("*a")) f:close() local r=d.levels["65"].rows row=r[#r] end
  local function pace(o) return row.dot and row.duration and math.min(o.Speed or 0,1/row.duration) or o.Speed or 0 end -- damage over time is used again when it runs out
  local function fig(o) local cost=((o.ManaCost or 0)>0 and o.ManaCost*pace(o) or o.ManaPerSecondCost or 0)-(o.ManaRegenRecovery or 0)
    return {d=o[KEY] or 0,hit=o.PhysicalMaximumHitTaken,fire=o.FireMaximumHitTaken,ehp=o.TotalEHP,lasts=cost>0 and (o.Mana or 0)/cost or -1,chance=o.HitChance or 100} end
  local calc,b0=build.calcsTab:GetMiscCalculator() local out={id=id,before=fig(b0),rows={}}
  if math.abs(out.before.d/P.figures.d-1)>1e-9 then io.stdout:write(id..": not the tree's own figure\n") os.exit(1) end
  for _,n in pairs(spec.nodes) do if n.type=="Keystone" and n.path and not n.alloc and #n.path<=NEAR then
    out.rows[#out.rows+1]={name=n.dn,points=#n.path,after=fig(calc({addNodes={[n]=true}}))} end end
  table.sort(out.rows,function(x,y) return x.name<y.name end)
  local f=assert(io.open(outf,"w")) f:write(json.encode(out)) f:close() io.stdout:write(id..": "..#out.rows.." keystones\n") os.exit(0) end
arg={} loadfile(here.."treeserver.lua")(jobf,"65")
