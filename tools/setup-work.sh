#!/bin/sh
# Builds the work folder the sums need. usage: tools/setup-work.sh <work folder>
# Needs: git, make, a C compiler, and network access to github.com. About 1 GB and a few minutes.
set -e
W=${1:?usage: tools/setup-work.sh <work folder>}
mkdir -p "$W" && cd "$W"
[ -d pob/src ] || git clone --filter=blob:none --no-checkout https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2 pob/src
git -C pob/src checkout cce19dded62c037ef570ebbcb7080dc18adb83cb
# and the Spirit each Spectre costs in 1.0, put right five days later (#3133). Nothing else in the file changed
git -C pob/src checkout 74d3d22770864285e358535d6b43d078f92ee34c -- src/Data/Spectres.lua
# LuaJIT at the commit these tools were written against: a later one (28 November 2026) refused Path of Building's
# HeadlessWrapper.lua, whose first line starts with '#'.
[ -x ljsrc/src/luajit ] || { git clone https://github.com/LuaJIT/LuaJIT ljsrc && git -C ljsrc checkout 2460b3ff93a1c955de3d62cfc825de7d68dc272e && make -C ljsrc -j4; }
# lua-utf8, built against the LuaJIT headers above
if [ ! -f rocks/lib/lua/5.1/lua-utf8.so ]; then
  git clone https://github.com/starwing/luautf8 luautf8
  mkdir -p rocks/lib/lua/5.1
  cc -O2 -fPIC -shared -I ljsrc/src luautf8/lutf8lib.c -o rocks/lib/lua/5.1/lua-utf8.so
fi
echo "work folder ready: $W"
