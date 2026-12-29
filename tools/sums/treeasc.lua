-- A build's ascendancy passives on top of its full tree: puts down the first plan's 88 points, then the ascendancy passives the build
-- lists, all together, and writes what comes out. A passive whose worth hangs on something the player keeps up (ascendancies.json, "with")
-- is counted at that. Ancestral Empowerment is multiplied in by hand, as in ascendancy.lua.
-- usage (from Path of Building's src folder): luajit treeasc.lua job.json plan.json builds.json ascendancies.json out.json
local here=(debug.getinfo(1,"S").source:match("@(.*/)") or "")
local jobf,planf,buildsf,ascf,outf=...
CHECK=function(json,KEY,read) local ALL=read(planf) local P=ALL.plans[1] local spec=build.spec local id=ALL.id
  local function refresh() build.buildFlag=true runCallback("OnFrame") end
  local function die(why) io.stdout:write(id..": "..why.."\n") os.exit(1) end
  -- a build with a tree of its own is counted on that one, with its own passives; what its skill's row says of a passive ("with") holds where the ascendancy is the same
  local J=read(jobf) local B for _,b in ipairs(read(buildsf).builds) do if b.slug==id then B=b end end
  local A=read(ascf)[B and J.skill:lower():gsub("'",""):gsub("[^a-z0-9]+","-") or id] if B and not (A and A.ascendancy==B.asc) then A={ascendancy=B.asc} end if not A then die("not in ascendancies.json") end
  if P.far then build.configTab.input.enemyDistance=61 build.configTab:BuildModList() end
  for _,way in ipairs(P.order) do for _,i in ipairs(way) do spec.attributeIndex=P.attributes[tostring(i)] or 1 spec:AllocNode(spec.nodes[i]) end end
  refresh() refresh() local function figures() local o=build.calcsTab.mainOutput return {d=o[KEY] or 0,life=o.Life,es=o.EnergyShield,hit=o.PhysicalMaximumHitTaken,mh=o.FireMaximumHitTaken} end
  local before=figures() if math.abs(before.d/P.figures.d-1)>1e-9 then die("not the tree's own figure: "..before.d.." for "..P.figures.d) end
  local led=false local names=B and B.nodes for _,b in ipairs(B and {} or read(buildsf).builds) do if b.asc==A.ascendancy then for _,p in ipairs(b.parts) do if p.name:lower():gsub("'",""):gsub("[^a-z0-9]+","-")==id then local lead=b.play and b.play.main==p.name if lead or not names or (not led and #b.nodes>#names) then names=b.nodes led=led or lead end end end end end
  if not names then die("in no build of its ascendancy") end
  for k,c in pairs(spec.curClass.classes) do if c.name==A.ascendancy then spec:SelectAscendClass(k) end end refresh() refresh()
  if math.abs(build.calcsTab.mainOutput[KEY]/before.d-1)>1e-9 then die("choosing the ascendancy alone moved the damage") end
  local used0=select(2,spec:CountAllocNodes()) local took,over,ids={},{},{}
  local function spent() return select(2,spec:CountAllocNodes())-used0 end
  for _,x in ipairs(names) do local n for _,m in pairs(spec.nodes) do if m.ascendancyName==A.ascendancy and m.dn==x.name then n=m end end
    if not n or not (n.path or n.alloc) then die("no way to "..x.name) end local need=0 for _,q in ipairs(n.alloc and {} or n.path) do if not q.alloc and not q.isFreeAllocate and not q.isMultipleChoiceOption then need=need+1 end end
    if spent()+need>8 then over[#over+1]=x.name else -- a player gets 8 points at most
    if not n.alloc then spec.allocMode=n.isOnlyWeaponSet and 1 or 0 spec:AllocNode(n) spec.allocMode=0 end took[#took+1]=x.name ids[#ids+1]=n.id
    for k,v in pairs((A.with or {})[x.name] and A.with[x.name].config or {}) do build.configTab.input[k]=v end end end
  build.configTab:BuildModList() refresh() refresh() local after=figures() local b=build.calcsTab.mainOutput.AncestralEmpowermentDamageEffect or 1 after.d=after.d*b
  local used=spent() if used>8 then die("more than 8 ascendancy points: "..used) end
  -- a passive on the way that lets you choose, where the choice moves the damage: which one is counted
  local chose=not A.choice for _,n in pairs(spec.allocNodes) do if n.dn==A.choice then chose=true end end if not chose then die(A.choice.." was not the choice") end
  local f=assert(io.open(outf,"w")) f:write(json.encode({id=id,ascendancy=A.ascendancy,points=used,names=took,ids=ids,over=over,before=before,after=after,boost=b,choice=A.choice,uncounted=A.uncounted})) f:close()
  io.stdout:write(string.format("%s: %d points, %.0f -> %.0f damage, life %d -> %d, hit %.0f -> %.0f\n",id,used,before.d,after.d,before.life,after.life,before.hit,after.hit)) os.exit(0) end
arg={} loadfile(here.."treeserver.lua")(jobf,"65")
