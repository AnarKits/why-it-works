-- Writes the whole passive tree once: every node's place, kind, name, lines and links.
-- usage (from Path of Building's src folder): luajit tree.lua <out.json>
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path
package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local outfile=... ; arg={} ; local say=print ; print=function() end
dofile("HeadlessWrapper.lua") local json=require("dkjson") newBuild()
local nodes={} for id,n in pairs(build.spec.nodes) do if not n.ascendancyName and n.x and n.type~="Mastery" then local l={} for _,m in ipairs(n.linked or {}) do l[#l+1]=m.id end
  nodes[#nodes+1]={id=n.id,x=math.floor(n.x),y=math.floor(n.y),t=n.type,n=n.dn,sd=n.sd,g=n.g,o=n.o,gx=n.group and math.floor(n.group.x),gy=n.group and math.floor(n.group.y),l=l} end end
local f=assert(io.open(outfile,"w")) f:write(json.encode({radii=build.spec.tree.orbitRadii,nodes=nodes})) f:close() say("nodes "..#nodes)
