# The concept material

Everything here was made to draw and check the concept. None of it is the product: Design decides how the real pages are made.

## The drawing (`drawing/`)

`index.html` is one self-contained page: a home list, a worked skill (Comet), a found item (The Hallowed Monarch). It is built by `build.py` from `page.html` (styles and the older parts), `f_defs.js`, `f_comet.js`, `f_tail.js` (the newer parts) and `data.js` (made by `mkdata.py` from the sums, the tree and the list). `shot.js` holds the browser checks; it borrows two files from the Rook repository to compare trade links.

Trade links are built on the page: the search is packed with gzip and base64 into `https://www.pathofexile.com/trade2/search/poe2/{league}/{packed search}`. Nothing visits the trade site until a person presses a link.

## The sums (`sums/`)

Path of Building for Path of Exile 2, run without its window under LuaJIT.

- Path of Building: github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2 at commit `cce19dded62c037ef570ebbcb7080dc18adb83cb` (24 December 2026), game version 1.0.1.
- `steps.lua` walks a page's steps in order for a job file (`st-41.json`, `st-52.json`, `st-65.json`) and prints, for each step, the damage a second and how it is made. The `.out` files are its results, and the drawing's numbers come from them.
- `work.lua` ranks support gems, passives and unique items for a skill, and writes the passive tree with the path taken (`tree-out.json`).
- `monarch.lua` and `r-mon.txt`: the helmet page's numbers.
- To run: set `WIW_WORK` to a folder holding a Path of Building checkout as `pob/src`, then from `pob/src/src` run `luajit <this folder>/steps.lua <job file>`.

What the Comet sums assume: a Sorceress; Comet at gem level 11, 13 and 14 for levels 41, 52 and 65; a staff one tier below the best that level can roll; stand-in Life and Mana from other gear; a boss with 50% Resistances; 13% critical hits at double damage. The page's own sum (hit, times increases, times multipliers, less resistance, plus Chaos, times 1.13, divided by cast time) matches the calculator within 0.4% at all 36 steps.

Not tested: anything in the game. The "next Comet doubled" claim for Living Bomb's Fire Infusion rests on gem wording only. The 60% Resistance penalty at the end of the campaign is Path of Building's figure.

## A mistake worth remembering

An earlier drawing gave the staff "80% increased Spell Damage". Since game version 1.0 a staff cannot roll that line: staves roll "(x)% more Spell Damage" instead (trade id `explicit.stat_2886964002`). Both Path of Building's data and the RePoE export agree. Every number built on the old line was wrong, and the picks changed once it was fixed. Game data ages with each patch: re-run the sums, do not trust a remembered line.

Other trade ids checked against Path of Building: "+N to Level of all Cold Spell Skills" `explicit.stat_2254480358`; Cast Speed `explicit.stat_2891184298`.

## The list (`lists/`)

`pieces.json`: about 10,600 pieces of game text (skills, supports, unique items, passives and more) exported from Path of Building's open data, each with its lines, level, and how many passive points it sits from each class's start. `how-the-list-was-used.md` is the brief an earlier round of helpers worked from.

## Research (`research/`)

Dated notes from December 2026: a competitor check, hands-on notes, a list of combinations, the theory-finder's results, and three critical reads of an older drawing (product, first read, interface). They describe earlier drawings, so read them as history.
