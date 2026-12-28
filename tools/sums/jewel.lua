-- What the jewel From Nothing is worth to one worked skill. It starts from the skill's finished steps (level 65), then
-- spends the same number of passive points twice: once on the way to a jewel socket and on passives around one keystone,
-- once on the best ordinary passives. usage (from Path of Building's src folder): luajit jewel.lua job.json sums.json out.json
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local jobf,sumf,outf=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua")
local json=require("dkjson") local function read(p) local f=assert(io.open(p)) local d=assert(json.decode(f:read("*a"))) f:close() return d end
local J,SUM=read(jobf),read(sumf) local lv="65" local L=J.levels[lv] local LAST=SUM.levels[lv].rows[#SUM.levels[lv].rows]
newBuild()
for id,cl in pairs(build.spec.tree.classes) do if cl.name==J.class then build.spec:SelectClass(id) end end
build.characterLevel=tonumber(lv) build.characterLevelAutoMode=false
build.configTab.input.customMods=table.concat(L.mods or {},"\n") build.configTab.input.enemyLevel=tonumber(lv)
for k,v in pairs(J.config or {}) do build.configTab.input[k]=v end build.configTab:BuildModList()
local function refresh() build.buildFlag=true runCallback("OnFrame") end
local warn={}
local function equip(slot,raw) build.itemsTab:CreateDisplayItemFromRaw(raw) local it=build.itemsTab.displayItem
  if not it then warn[#warn+1]="item not understood: "..slot return end
  build.itemsTab:AddDisplayItem() build.itemsTab.slots[slot]:SetSelItemId(it.id) end
for slot,raw in pairs(L.start or {}) do equip(slot,raw) end
for slot,raw in pairs(L.items or {}) do equip(slot,raw) end
local GL=L.gemLevel local t=J.skill.." "..GL.."/0 1" local also={} for _,g in ipairs(J.also or {}) do also[#also+1]=g end
for _,st in ipairs(J.steps) do if st.kind=="support" then t=t.."\n"..st.name.." 1/0 1" elseif st.group then also[#also+1]=(st.group:gsub("{gem}",tostring(GL))) end end
wipeTable(build.skillsTab.socketGroupList) build.skillsTab:PasteSocketGroup(t) for _,g in ipairs(also) do build.skillsTab:PasteSocketGroup(g) end
local PART=J.part if PART then for _,g in ipairs(build.skillsTab.socketGroupList) do local gi=g.gemList[1] gi.statSet=gi.statSet or {} gi.statSet.index=PART gi.statSetCalcs=gi.statSetCalcs or {} gi.statSetCalcs.index=PART local ge=gi.grantedEffect or (gi.gemData and gi.gemData.grantedEffect) if ge and ge.id then gi.statSet[ge.id]=PART gi.statSetCalcs[ge.id]=PART end break end end
build.mainSocketGroup=1 refresh() refresh()
local KEY=J.measure=="dot" and "TotalDot" or "TotalDPS"
local function dps() return build.calcsTab.mainOutput[KEY] or 0 end
for _,st in ipairs(J.steps) do if st.kind=="passive" then local best for _,n in pairs(build.spec.nodes) do if n.dn==st.name and n.path and not n.alloc and (not best or #n.path<#best.path) then best=n end end
  if best then build.spec:AllocNode(best) refresh() end end end
refresh() local start=dps()
if math.abs(start-LAST.dps)>LAST.dps*0.01 then say(string.format("%s: does not match its page: %.1f here, %.1f there",J.id,start,LAST.dps)) os.exit(1) end
-- greedy: the best gain for each point, from a set of ways to spend them. each: {nodes,cost,node}
local function best(calc,bv,have,ways,left) local b for _,w in ipairs(ways) do if not w.used and w.cost<=left then local add={} for n in pairs(have) do add[n]=true end local c=0 for _,n in ipairs(w.nodes) do if not add[n] then add[n]=true c=c+1 end end
    if c>0 and c<=left then local ok,o=pcall(calc,{addNodes=add}) local v=ok and o[KEY] or 0 local g=(v-bv)/c if g>bv*0.001 and (not b or g>b.g) then b={g=g,v=v,w=w,c=c,add=add} end end end end return b end
local calc=build.calcsTab:GetMiscCalculator()
local K=4
local idx for i,r in ipairs(data.jewelRadius) do if r.label=="Small" and not idx then idx=i end end
local names={} for _,u in ipairs(data.uniques.generated) do if u:match("^From Nothing\n") then for v in u:gmatch("Variant: ([^\n]+)") do if not v:match("^Everything") and build.spec.tree.keystoneMap[v] then names[#names+1]=v end end end end
-- the best ordinary passives for so many points
local function plain(v,left) local have,took={},{}
  while left>0 do local ways={} for _,n in pairs(build.spec.nodes) do if n.path and not n.alloc and not have[n] and not n.ascendancyName and (n.type=="Notable" or n.type=="Normal") and #n.path<=left+4 then ways[#ways+1]={nodes=n.path,cost=0,node=n} end end
    table.sort(ways,function(a,b) return a.node.id<b.node.id end)
    local b=best(calc,v,have,ways,left) if not b then break end have=b.add left=left-b.c v=b.v took[#took+1]={name=b.w.node.dn,type=b.w.node.type,points=b.c,after=b.v} end
  return {dps=v,took=took,spare=left} end
-- every socket that is equally near is tried, and the page prints the one where the jewel does worst
local near for _,n in pairs(build.spec.nodes) do if n.type=="Socket" and n.path and not n.alloc and (not near or #n.path<near) then near=#n.path end end
local ids={} for _,n in pairs(build.spec.nodes) do if n.type=="Socket" and n.path and not n.alloc and #n.path==near then ids[#ids+1]=n.id end end table.sort(ids)
local toSock,POINTS=near,near+K
local ord=plain(start,POINTS) local v=ord.dps
local tries={}
for _,id in ipairs(ids) do local sock=build.spec.nodes[id] local path={} for _,n in ipairs(sock.path) do path[#path+1]=n end
  build.spec:AllocNode(sock) refresh() calc=build.calcsTab:GetMiscCalculator() local v0=dps() local rings={}
  for _,nm in ipairs(names) do local key=build.spec.tree.keystoneMap[nm] local node=build.spec.nodes[key.id] or key local ways,all={},{}
    for nid,_ in pairs((node.nodesInRadius or key.nodesInRadius)[idx] or {}) do local n=build.spec.nodes[nid] if n and not n.ascendancyName and (n.type=="Notable" or n.type=="Normal") then if n.type=="Notable" then all[#all+1]=n.dn end if not n.alloc then ways[#ways+1]={nodes={n},cost=1,node=n} end end end
    table.sort(all) table.sort(ways,function(a,b) return a.node.id<b.node.id end)
    local have,w,took,left={},v0,{},K
    while left>0 do local b=best(calc,w,have,ways,left) if not b then break end b.w.used=true have=b.add left=left-b.c took[#took+1]={name=b.w.node.dn,type=b.w.node.type,lines=b.w.node.sd,after=b.v} w=b.v end
    rings[#rings+1]={keystone=nm,notables=all,took=took,dps=w,spare=left} end
  table.sort(rings,function(a,b) if a.dps~=b.dps then return a.dps>b.dps end return a.keystone<b.keystone end)
  tries[#tries+1]={socket=id,start=v0,rings=rings,plain=plain(v0,K)}
  for _,n in ipairs(path) do if n.alloc then build.spec:DeallocNode(n) end end refresh()
  if math.abs(dps()-start)>start*0.001 then say(J.id..": the tree did not come back to where it was") os.exit(1) end end
table.sort(tries,function(a,b) local x,y=a.rings[1].dps/a.plain.dps,b.rings[1].dps/b.plain.dps if x~=y then return x<y end return a.socket<b.socket end)
local T=tries[1] local top=0 local sockets={} for _,t in ipairs(tries) do top=math.max(top,t.rings[1].dps) sockets[#sockets+1]={socket=t.socket,jewel=t.rings[1].dps,plain=t.plain.dps,keystone=t.rings[1].keystone} end
local out={id=J.id,skill=J.skill,class=J.class,level=65,start=start,points=POINTS,toSocket=toSock,radius="Small",sockets=sockets,fresh={jewel=top,plain=ord},owned={start=T.start,plain=T.plain},rings=T.rings}
local f=assert(io.open(outf,"w")) f:write(json.encode(out,{indent=true})) f:close()
local s={} for _,x in ipairs(sockets) do s[#s+1]=string.format("%d %+.1f%%",x.socket,(x.jewel/x.plain-1)*100) end
say(string.format("%s: socket there: %s; from nothing: %+.1f%%",J.id,table.concat(s,", "),(top/v-1)*100))
