-- stands in for what LuaJIT and the desktop shell give Path of Building
do local f=io.open("/lua/boot.lua") if f then f:close() WHERE="/lua/" else WHERE="../../../web-engine/lua/" end end
local E={WIW_WORK=".",WIW_ARMOUR="1"}
os.getenv=function(k) return E[k] end
jit={opt={start=function() end},off=function() end,on=function() end,version="stub",os="web",arch="wasm"} package.loaded.jit=jit
do local x=xpcall xpcall=function(f,h,...) local n=select("#",...) if n==0 then return x(f,h) end local a={...} return x(function() return f(unpack(a,1,n)) end,h) end end
do local l,ls=load,loadstring load=function(s,n,m,e) local f,err if type(s)=="string" then f,err=ls(s,n) else f,err=l(s,n) end if f and e then setfenv(f,e) end return f,err end end
do local lg=math.log math.log=function(x,b) if b then return lg(x)/lg(b) end return lg(x) end end
table.move=table.move or function(a,f,e,t,b) b=b or a if t>f and t<=e and a==b then for i=e-f,0,-1 do b[t+i]=a[f+i] end else for i=0,e-f do b[t+i]=a[f+i] end end return b end
do local r=string.rep string.rep=function(s,n,sep) if sep and n>1 then return r(s..sep,n-1)..s end return r(s,n) end end
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path arg={}
dofile("HeadlessWrapper.lua") require("Modules.BuildExportPoE2") print=function() end newBuild()
-- the helpers beside treeserver.lua are read now and run once, so nothing is read from a file later
local src,done={}, {} for _,n in ipairs({"part.lua","poison.lua","minion.lua","level.lua","plan.lua","combos-data.lua","combos.lua","misread.lua"}) do local f=assert(io.open(WHERE..n)) src[n]=f:read("*a") f:close() end
local real=dofile
dofile=function(p) if p=="HeadlessWrapper.lua" then return end local n=p:match("[^/]*$") if not src[n] then return real(p) end
  if not done[n] then done[n]={assert(loadstring(src[n],"@"..n))()} end return done[n][1] end
local serve=assert(loadfile(WHERE.."treeserver.lua")) local dk=require("dkjson") local answer
function JOB(text,lv) launch.promptMsg=nil dofile("part.lua")({},1) serve(text,lv) answer=ASK if launch.promptMsg then error(launch.promptMsg) end
  ASK=function(line) if line:sub(1,1)=="@" then local lv,t=line:match("^@(%d+) (.*)$") return JOB(t,lv) end launch.promptMsg=nil local r=answer(line) if launch.promptMsg then error(launch.promptMsg) end return r end return OUT end
function ASK(line) if line:sub(1,2)=="@@" then assert(loadstring(line:sub(3)))() return "{}" end local lv,t=line:match("^@(%d+) (.*)$") return JOB(t,lv) end
-- files Path of Building opens again later: kept compiled, so a picture of the memory needs no files
do local lf,kept=loadfile,{} for _,n in ipairs({"Modules/CalcBreakdown.lua","Classes/PopupDialog.lua"}) do kept[n]=assert(lf(n)) end
  loadfile=function(n,...) if kept[n] then return kept[n] end if LATE then LATE[n]=true end return lf(n,...) end end
collectgarbage() collectgarbage() return "ready"
