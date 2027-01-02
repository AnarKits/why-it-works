-- "Your Critical Hit Chance cannot be Rerolled" (Maligaro's Virtuosity). Path of Building has no reading of it, and with Hinekora's Sight or a passive that bifurcates it then
-- counts three to four times the real damage. The game's own word for it, Rerolling Critical Hit Chance: "anything that makes Critical Hit Chance Lucky, Unlucky, Bifurcated,
-- or Inevitable". So the line is given a reading, and while it is on, those count for nothing.
local LINE,REROLLS="your critical hit chance cannot be rerolled",{CritChanceLucky=true,CritChanceUnlucky=true,BifurcateCrit=true,InevitableCriticalHits=true}
local parse=modLib.parseMod modLib.parseMod=function(line,...) if type(line)=="string" and line:lower():match("^%s*(.-)%s*$")==LINE then return {modLib.createMod("NoCritReroll","FLAG",true)},nil end return parse(line,...) end
for _,n in ipairs({"ModList","ModDB"}) do local class=common.classes[n] local flag=class.Flag class.Flag=function(self,cfg,name,...) local on=flag(self,cfg,name,...) if on and REROLLS[name] and select("#",...)==0 and flag(self,nil,"NoCritReroll") then return false end return on end end
