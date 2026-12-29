-- Every unique item as a text the calculator can hold up against what you wear, each line at its middle roll. Writes data/unique-items.json. Run from Path of Building's src folder:
--   luajit <repo>/tools/calc/uniques.lua <repo>/data/names.json <repo>/data/unique-items.json
local IN,OUTF=(...),(select(2,...)) local S=os.getenv("WIW_WORK")
package.path="../runtime/lua/?.lua;../runtime/lua/?/init.lua;"..package.path package.cpath=S.."/rocks/lib/lua/5.1/?.so;"..package.cpath
arg={} local say=print print=function() end dofile("HeadlessWrapper.lua") local json=require("dkjson") newBuild()
local f=assert(io.open(IN)) local names={} for _,n in ipairs(json.decode(f:read("*a")).names) do if n.kind=="Unique item" then local t=names[n.name] or {} t[#t+1]=n.slug names[n.name]=t end end f:close()
-- one name can be several items, told apart by what they are made on
local function slug(nm,base) for _,s in ipairs(names[nm]) do if s:sub(-#base)==base:lower() then return s end end return names[nm][1] end
local out,skipped,many={}, {}, 0
for _,it in pairs(main.uniqueDB.list) do local nm=it.title or it.name if it.base and names[nm] then
  if it.quality and it.quality>0 then it.quality=0 it:BuildAndParseRaw() end
  local l local function head() l={"Rarity: UNIQUE",nm,it.baseName} if it.jewelRadiusLabel then l[#l+1]="Radius: "..it.jewelRadiusLabel end end head() local function lines(ms) local o={} for _,m in ipairs(ms or {}) do if it:CheckModLineVariant(m) then for t in (itemLib.applyRange(m.line,m.range or 0.5,m.valueScalar)):gmatch("[^\n]+") do o[#o+1]=t end end end return o end
  local imp=lines(it.implicitModLines) l[#l+1]="Implicits: "..#imp for _,t in ipairs(imp) do l[#l+1]=t end for _,t in ipairs(lines(it.explicitModLines)) do l[#l+1]=t end
  -- the two jewels that let you take passives with no way to them: every version of them
  local all if nm=="From Nothing" or nm=="Controlled Metamorphosis" then all={} local was=it.variant local mine=l for i,vn in ipairs(it.variantList) do if not vn:match("^Everything") then it.variant=i head() l[#l+1]="Implicits: 0" for _,t in ipairs(lines(it.explicitModLines)) do l[#l+1]=t end all[#all+1]={v=vn,raw=table.concat(l,"\n")} end end it.variant=was l=mine end
  local v=all and #all or it.variantList and #it.variantList or 1 if v>1 then many=many+1 end
  local raw=table.concat(l,"\n") local back=new("Item"):Item(raw) if not back.base then skipped[#skipped+1]=nm else out[#out+1]={n=nm,s=slug(nm,it.baseName),t=it.type,r=it.requirements and it.requirements.level or 0,v=v>1 and v or nil,raw=raw,all=all} end end end
table.sort(out,function(a,b) return a.n==b.n and a.raw<b.raw or a.n<b.n end) f=assert(io.open(OUTF,"w")) f:write(json.encode(out)) f:close() say(#out,"written",many,"with several versions","left out:",table.concat(skipped,", "))
