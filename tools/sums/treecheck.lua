-- A second opinion on a finished tree: takes its passives one at a time in Path of Building, the way a player would, in the order the
-- plan gives, and says whether each could be taken for one point, how many points were spent, and the damage at the end.
-- usage (from Path of Building's src folder): luajit treecheck.lua job.json level plan.json 1|1j|2|2j
local S=os.getenv("WIW_WORK") or "."
local here=(debug.getinfo(1,"S").source:match("@(.*/)") or "")
local jobf,lv,planf,which=... -- which: 1 or 2, with j after it for the plan with a jewel
CHECK=function(json,KEY,read) local ALL=read(planf) which=which or "1" local P=ALL.plans[tonumber(which:sub(1,1))] if which:sub(2)=="j" then P=P.jewel if type(P)~="table" then io.stdout:write("no jewel plan\n") os.exit(0) end end local spec=build.spec local bad={}
  local function refresh() build.buildFlag=true runCallback("OnFrame") end
  if P.far then build.configTab.input.enemyDistance=61 build.configTab:BuildModList() end
  local n=0 local inring={} for _,i in ipairs(P.ring) do inring[i]=true end
  for _,way in ipairs(P.order) do for _,id in ipairs(way) do local node=spec.nodes[id]
    if inring[id] and not JEWEL then JEWEL=true
      build.itemsTab:CreateDisplayItemFromRaw(P.by.name=="From Nothing" and "Rarity: UNIQUE\nFrom Nothing\nDiamond\nLimited to: 1\nRadius: Small\nImplicits: 0\nPassives in Radius of "..P.by.what.." can be Allocated without being connected to your tree" or "Rarity: UNIQUE\nControlled Metamorphosis\nDiamond\nRadius: Variable\nImplicits: 0\nOnly affects Passives in "..P.by.what.." Ring\nPassives in Radius can be Allocated without being connected to your tree") local it=build.itemsTab.displayItem
      build.itemsTab:AddDisplayItem() local sl=build.itemsTab.sockets and build.itemsTab.sockets[P.by.socket] or build.itemsTab.slots["Jewel "..P.by.socket] sl:SetSelItemId(it.id) spec.jewels[P.by.socket]=it.id spec:BuildAllDependsAndPaths() refresh() node=spec.nodes[id] end
    if not (inring[id] and #(node.intuitiveLeapLikesAffecting or {})>0) and (not node.path or #node.path~=1) then bad[#bad+1]=node.dn.." needs "..tostring(node.path and #node.path or "no way in") end
    if node.path then spec.attributeIndex=P.attributes[tostring(id)] or 1 spec:AllocNode(node) n=n+1 end end end
  refresh() refresh() local mo=build.calcsTab.mainOutput local used=spec:CountAllocNodes() local d=build.calcsTab.mainOutput[KEY] or 0
  io.stdout:write(json.encode({id=ALL.id,which=which,taken=n,used=used,damage=d,plan=P.figures.d,now={str=mo.Str,dex=mo.Dex,int=mo.Int,hit=mo.HitChance or mo.MainHand and mo.MainHand.AccuracyHitChance,speed=mo.Speed,crit=mo.CritChance,life=mo.Life,avg=mo.AverageHit},off=d/P.figures.d-1,bad=bad}),"\n") os.exit(#bad>0 and 1 or 0) end
arg={} loadfile(here.."treeserver.lua")(jobf,lv)
