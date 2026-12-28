-- Opens each Build Planner file we made with Path of Building's own reader for that format, and says what it could not place.
-- One fault of that reader's own (seen 28 Dec 2026): it looks for "dexterity" in a list that says "Dexterity", so it sets every attribute
-- passive to Strength, in files it wrote itself too. Counted here, not held against the file.
-- usage (from Path of Building's src folder): luajit plannercheck.lua file.build ...
local S=os.getenv("WIW_WORK") or "."
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
local files={...} arg={} print=function() end
dofile("HeadlessWrapper.lua")
local M=LoadModule("Modules/BuildExportPoE2") local bad=0
for _,f in ipairs(files) do newBuild() local b=assert(M.ReadFile(f)) local spec=build.spec local unknown,off=M.ImportTree(spec,b)
  local free,wrong,n=0,0,0
  for _,p in ipairs(b.passives) do n=n+1 local t=p.additional_text or "" if t:find("Needs the jewel") then free=free+1 end
    local id=spec.tree.nodeIdByStringId[p.id] local a=t:match("^Allocate (%a+)") if a and spec.allocNodes[id] and not table.concat((spec.hashOverrides[id] or spec.nodes[id]).sd or {}," "):find(a) then wrong=wrong+1 end end
  local set={socketGroupList={}} local gems=M.ImportSkills(build.skillsTab,set,b) local class=build.spec.curClassName
  -- the ringed passives have no path until the jewel is worn, and a file cannot hold a jewel
  local ok=#unknown==0 and #gems==0 and off==free if not ok then bad=bad+1 end
  io.stdout:write(ok and "ok   " or "BAD  ",f:match("[^/]+$")," ",tostring(class)," ",n," passives, ",off," waiting for the jewel, ",#set.socketGroupList ," skills, attribute set to Strength by the reader on ",wrong,ok and "" or " unknown "..table.concat(unknown,",").." gems "..table.concat(gems,",").." off "..off.." free "..free,"\n") end
io.stdout:write(#files," files, ",bad," bad\n")
