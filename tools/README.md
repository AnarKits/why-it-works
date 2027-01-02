# Tools: where the numbers come from

Everything in `data/` is made by these scripts. Nothing in `data/` is typed by hand.

| Script | What it does |
| --- | --- |
| `sums/road.lua` | Walks one skill's steps in order at one level inside Path of Building and writes how each number is made. |
| `sums/rank.lua` | Ranks what helps a skill most (supports, then passives for each point, then unique items). We read the ranking and write the steps into `sums/jobs/<slug>.json`. |
| `sums/weapon.lua` | Makes the stand-in weapon for a level: the newest plain base, each wanted line one tier below the best that can roll at that level, at that tier's lowest roll. |
| `sums/tree.lua` | Writes the whole passive tree once (`data/tree.json`). |
| `sums/monster.py` | Copies a monster's base Life and damage at each level out of Path of Building's data (`data/monster.json`): the yardstick line on a skill page. |
| `sums/run.sh` | Runs every job at every level and writes `data/sums/<slug>.json`. |
| `make-pages.py` | Joins the sums, the hand-written words in `content/` and the game's own wording into `data/pages/<slug>.json`, `data/names.json` and `data/names-words.json`. |

## The work folder

The scripts need Path of Building for Path of Exile 2 and a LuaJIT to run it without its window. That is about 1 GB
and is not kept in this repository. `WIW_WORK` names the folder that holds it:

```
<work folder>/pob/src          Path of Building's checkout, at commit cce19dded62c037ef570ebbcb7080dc18adb83cb (24 December 2026)
<work folder>/ljsrc/src/luajit LuaJIT, built from source
<work folder>/rocks/lib/lua/5.1/lua-utf8.so   the one Lua library Path of Building needs
```

`setup-work.sh` builds that folder (run into an empty folder on 27 December 2026: it reproduced Comet's twelve figures at level 65). Then:

```
WIW_WORK=<work folder> tools/sums/run.sh        # every job, every level: about a minute a skill
python3 tools/make-pages.py                     # the page data
```

## What a job holds

`sums/jobs/<slug>.json`: the class, the skill, and for each level the gem's level, the stand-in gear lines and the
stand-in weapon. Then the steps in order: `item` (put the weapon on), `support`, `passive`, `partner` (changes no
number). The words for each step live in `content/<slug>.json`, in the same order.

## Starting a new skill

`python3 tools/sums/newjob.py <id> <class> "<skill>" "<weapon kind>" <trade category> "<weapon word>"` writes a job with a stand-in weapon and its first step. Add the steps, run `tools/sums/run.sh <id>`, then write `content/<id>.json`.

## The builds

`content/builds/builds.json` is written by hand from dated, linked counts. `make-pages.py` adds the game's own words and writes `data/builds.json`. Never read poe.ninja's builds pages for it.

## The calculator's engine

`WIW_WORK=<work folder> python3 tools/calc/engine/pack.py` packs Path of Building and our own scripts into `site/static/calc/engine.bin`. After a change to our own scripts alone (`sums/treeserver.lua` and the ones beside it), `python3 tools/calc/engine/pack.py --ours` does it without the work folder: Path of Building's files are taken as they stand in the pack.

## The picture of the passive tree

`python3 tools/calc/tree-map.py` reads the tree out of the packed engine (`site/static/calc/engine.bin`) and writes `data/tree-map.json`: every passive and ascendancy, where it lies, what it says, and which passives change with the class. The opening page draws from it, so no engine is needed before a main skill is picked. It also writes `data/planner-ids.json`, the full tree of each build we have one for, which is what a build's card opens. Run it again whenever `engine.bin` or a file in `data/planner/` changes.

## What is assumed, for every page

- The enemy is Path of Building's default boss (50% Fire, Cold and Lightning Resistance), at the character's level.
- Gear other than the weapon is a stand-in: a flat amount of Life and Mana and some Mana Regeneration, nothing else.
  So Resistances show the campaign's penalty with nothing to answer it, and an attack's chance to hit has no
  Accuracy from gear.
- Critical hits, chance to hit and attack or cast time are Path of Building's.
- A sum on a page is shown only if hit × increases × multipliers × what the boss resists, plus other damage types,
  × critical hits × chance to hit ÷ time lands within 1 in 100 of Path of Building's own figure. `make-pages.py`
  stops if it does not. Where our own links do not reach the figure, the gap is one more link in the sum, named
  "Not explained", and the 1 in 100 is counted with that link in. Only Boneshatter has one: ×1.037 at level 41 and
  ×1.042 at level 52, so there our links alone land up to 5 in 100 away.
- A damage figure under 100 is kept to one decimal (28.6); from 100 up it is whole. The running totals in a sum
  are keyed from the figures as shown, the way a reader keys them, and `make-pages.py` lists any sum where that
  keying ends more than 1 in 100 from the figure shown (none today).
- A name's wording is taken from that thing's own record. Two things can share a name (Briarpatch the boots and
  Briarpatch the skill; three Grand Spectrums), and `make-pages.py` stops if a card's kind or base is not its
  name's.
- `"measure": "poison"` in a job counts the hits and the strongest Poison they leave together, each second, while attacking without stopping. Mind passives that pay only on a target with no Poison: the calculator counts them, and a steady fight never does.
- Poisonburst Arrow is two parts in the calculator, an arrow that hits and a burst that only Poisons. `sums/poison.lua` works out both and adds them. The calculator lets every burst land. The game’s words say it comes on a hit, so only as many bursts are counted as arrows that hit.
- `"measure": "dot"` in a job counts damage over time: what one enemy takes each second while the debuff is on it. No hit, critical hit, chance to hit or cast time goes into the sum, and Mana is paid once each time the debuff runs out. A `partner` step with a `group` (such as Despair) is counted from that step on.
- A skill you hold and release (Snipe) has the draw in its time, and pays its Mana every second.
- (No page shows this any more: the calculator tries both jewels itself.) `tools/sums/run-jewel.sh <id> ...` works out what the jewels From Nothing and Controlled Metamorphosis are worth to a worked skill, with 4 and with 8 points, and writes `data/sums/jewel/<id>.json`. Run it after the skill's own sums change: `make-pages.py` stops if the two disagree.
- `tools/sums/run-treekeys.sh` tries every keystone within 14 points of each full tree. Run it after `run-trees.sh`.
- `tools/sums/run-treeasc.sh` works out what a build’s ascendancy passives do together on its full tree, for no more than 8 points. Run it after `run-trees.sh`, then make the pages.
- `tools/sums/run-reach.sh <id> ...` reads what a tier needs beyond damage (how wide a skill hits, how much you can move, cooldowns, the damage left with a plain white weapon). What the calculator can’t tell is written by hand in `content/ratings.json`. `python3 tools/rate-inputs.py` puts it together with the full trees in `data/ratings.json`. The scoring itself, with every threshold, is `site/static/rate.js`.
- `WIW_ARMOUR=1 python3 tools/sums/wear.py <id> ...` tries every line that can roll on each piece of gear, one at a time, on the full tree; `python3 tools/wear-pages.py` picks what the page shows and what each trade search asks for. Run both after a skill’s tree changes.
- `tools/sums/run-trees.sh <id> ...` finds the full passive tree for each skill (every point at level 65) and checks it a passive at a time; then `python3 tools/sums/treewalk.py <id> ...` (with `WIW_ARMOUR=1`) adds the figures after each stretch and writes the files for the game’s Build Planner. Needs numpy and g++. About 4 minutes for four skills. Run both again after a skill’s own sums change: `treeplan.py` stops if it can’t reproduce the page’s figure.
- `tools/sums/run-ascendancy.sh <id> ...` works out what each passive of a build's ascendancy adds to a worked skill and writes `data/sums/ascendancy/<id>.json`. Which ascendancy, and what is taken as true for a passive that hangs on something you keep up, is in `sums/ascendancies.json`. Run it after the skill's own sums change; `make-pages.py` stops if a build's worked skill has none.
- `tools/sums/run-uniques.sh <id> ...` tries every unique item on a worked skill at level 65 and writes `data/sums/uniques/<id>.json` (about 4 seconds a skill). Run it after the skill's own sums change too. An item that raises a skill by a tenth or more needs its catch written in `content/uniques-tried.json`; `make-pages.py` stops and names it if it has none.
- `jobs/snipe-frozen.json` is Snipe's job with its third stat set, the explosion on a Frozen enemy. No page of its own: one sentence on Snipe's page uses its last figure, and a test compares them.
- `jobs/comet-fire.json` is Comet's job with its second stat set, "Fire-Infused", chosen (`"part": 2`). The Comet
  page's first step quotes its figures; the page's own sums are the plain Comet's.

## After a change: what to run again

Moved here from `CLAUDE.md` on 31 December 2026. Each line says what a piece of data is, and what to run when something it rests on has changed.

- **Jewel lines** the calculator suggests are Path of Building's. After a patch, `python3 -I tools/check-jewels.py <Path of Building's src> <mods.json>` compares them with the game's export (398 checked for 1.0, none different).
- **Our tree for a skill stands best first** (`sets.hard` in `data/calc.json` and `data/others.json`), because below level 65 the calculator opens as much of it as you have points for. After new trees: `node tools/tree-order.mjs --part 0/4 <file>` (four parts), then `--join <files>`, before the jewels below.
- **The gold line** is found by `site/static/calc/route.js`, on the page and beforehand alike. Each skill's line up to level 64 is in `data/gold-lines.json` (points in the order to take them, 30 Dec 2026). After a change of route.js, `RATE.held`, the engine or the finished trees: `node site/build.js`, then `WIW_WORK=<work folder> node tools/gold-line.mjs --part 0/3 <file>` (three parts, about an hour and a half; each picks up where it stopped, and says where a line falls below the finished tree's own order), then `--join <files>`, before the jewels below. One change is measured on eight or nine skills of different kinds before all are run again. What the search assumes is our judgement and is written at the top of route.js. **How good the search is, is measured, not claimed** (31 Dec 2026): `node tools/gold-line.mjs --prove <out.json>` tries every tree of 8 or 9 points for the 30 skills in `tools/gold-test-set.json` and says how near the search comes to the best of them (after its repair: 99.8% of the best order on average, 98.0% at worst; the lines of 30 Dec scored 92.4% and 21.7%). `--beside <new.json> <out.json>` sums two sets of lines the same way, level by level. `--order` puts a finished tree's points in an order that can be taken (`data/build-orders.json`). `python3 tools/gold-proofs.py` (needs sympy) proves the algebra the method rests on. Run `--prove` before and after any change to the search; a change that lowers it does not go in. Tried and dropped on 31 Dec: taking only the first step of the best road and planning again (better on small trees, twice as slow, and worse over whole lines). The 202 lines were made again with that search on 31 Dec and set beside the old ones (`--beside`): 71 came out better and were taken, the other 131 kept their line; over all 202 the new search alone was no better on average (+0.003), so a new line is only ever taken where it beats the old one. **Staying alive is weighed by how you fight** (the owner, 31 Dec 2026: ranged and spells need everything dead before it arrives and a hit that gets through not to kill outright; only what stands at arm's length has to last through big hits). route.js `WIW_ROUTE.safe`: a skill with the Melee tag (and no Totem) counts as safe at 12 ordinary boss hits of its level, anything else at 6, with one smooth discount below that (`HITS`, `STEEP`: our estimates, not the game's). `--settings` tries other values beside these.
- **The jewel in each finished tree** is in `data/tree-jewels.json`, asked of the calculator itself. After new trees, gear or engine: `node site/build.js`, then `node tools/tree-jewels.mjs --part 0/4 <file>` (four parts, each picks up where it stopped), then `--join`.
- **Builds whose main skill has no page** (`data/build-starts.json`): a full tree, gear, gems and figure for each, opened by the build's card. After a change to their kit: `WIW_WORK=<work folder> python3 tools/calc/build-starts.py --tree <build>`, then `--join`, then the jewels again. A **new** one with a figure of its own also needs its levelling line and its order (1 January 2027, when one was forgotten and `route.test.js` caught it): `node site/build.js`, `node tools/gold-line.mjs --part 0/1 <file> <build>`, `--join <file>`, `--order <build>`, then `build-starts.py --join` again. `--join` keeps a build as it stands when its tree file is not in the work folder, so a new build does not cost the old ones. A weapon the kit names is held as itself (Oro's Sacrifice), and a passive that asks for a choice takes the one its entry names under `pick`. `tools/rate-inputs.py` is not part of this: it drops the practice packs from `data/ratings.json`. What a figure leaves out goes under `no` in `content/ratings.json`; a build with a `no` keeps its letter only where players' ladder results prove it.
- **Is a template as good as our own search can make it?** `tools/settled.js` presses “Make the best changes for me” on every build's own link and writes what it still finds to `data/settled.json`. A test fails when a template has changed since, or when 5% or more is left on the table with no reason in `content/builds/unsettled.json`. After new kits, trees or jewels: `python3 tools/calc/tree-map.py` (the cards open the trees it lists: on 2 January 2027 it was forgotten, and they opened the old ones), `node site/build.js`, then `NODE_PATH=$(npm root -g) node tools/settled.js` (only the changed ones); after a change to the search or the engine, with `all` (about 10 minutes).
- **Does the advice help a stranger?** `tools/coach.mjs` makes up characters like none of ours, presses what "What to change next" offers, and notes what each row promised and did. Run it after a change to the suggestions, in parts: `node tools/coach.mjs --part 0/8 <file> 3 30,50,70`, then `--tell <files>`. "Rows that did not do what they said" must be 0.
- **Skills that work together** are in `data/combos.csv`. Change the chart, run `python3 tools/combos.py`, then `python3 tools/calc/engine/pack.py --ours`. After a patch, `python3 tools/combos.py --check <data folder>` names the rows the patch changed.
- **What a unique waits for** (the “One of its lines needs…” row under “Worth a second look”) is in `data/waits.csv`, a row for each such line. Change the chart, run `python3 tools/waits.py`, then `python3 tools/calc/engine/pack.py --ours`. After a patch `waits.py` stops at any row whose words are no longer on the item. What counts as giving each state is in `tools/sums/waits.lua`; in doubt it counts, so the page stays silent.
- **Uniques that work as a set** (the finder on the calculator): `data/unique-links.json` holds the pairs that do more together than apart, worked out by `tools/links.py` over 22 worked skills (about 8 minutes each; `--mine <skill>` and then `--join`). The calculator grows a set of any size from those pairs in `site/static/calc/sets.js` and works every figure out again for the build in hand. After a patch, run it again. **Read the words of both pieces before you trust a strong new pair**: Path of Building does not read every line, and on 2 January 2027 it counted Hinekora's Sight with Maligaro's Virtuosity at three to four times the real damage, because it passes over “cannot be Rerolled”. `tools/sums/misread.lua` puts right each such case found so far (also: Leeching with a Spell that Leeches nothing, and an Ignite that lasts no time). Pairs the words do not settle are kept apart by name in `NOT` in `tools/links.py`, with the reason.
- **Combos** (the opening page's box: what goes with a skill or a unique) are in `data/sets.json`, worked out by `tools/sets.mjs` for every skill at level 70: sets of two to four uniques, each piece against a good rare in its place, with the cost of each set. It grows them from the pairs above. After new uniques, trees or engine: `node site/build.js`, then `WIW_WORK=<work folder> node tools/sets.mjs --find 0/4 <folder>` (four parts, about 40 minutes, each picks up where it stopped), then `--join <folder>`. `--late` and `--late-join` add the pairs of uniques above level 65, which `links.py` leaves out: run them after `links.py --join`. Read the words of both pieces of any strong new set, as above. A set that needs more Spirit than there is, or a slot no good rare is known for, is left out.
- **The practice packs** the Mapping score is tried on are in `data/foes.csv`. Change the chart, run `node tools/foes.mjs`. After new skills, trees or engine: `node tools/foes.mjs --measure` (four parts can run at once: `--measure 0/4 <file>`). After a patch, `--check <mods.json>` names the rows the patch changed.

- **What stands above a support gem's lines** (cost multiplier, reservation, cooldown) is in `content/gem-heads.json`. After a patch: `WIW_WORK=<work folder> python3 -I tools/gem-heads.py`, then the pages.
- **Gems a player can no longer get** are named by hand in `content/gems-gone.json`, each with the patch note that says so (a last group rests on the owner's word and two lists, as the file says), and the Legacy gems come from Path of Building by `gem-heads.py`. Neither is in the library, and the engine offers neither to a skill (`tools/sums/gone.lua`, made by `gem-heads.py`; then `python3 tools/calc/engine/pack.py --ours`). After a patch: read the notes for "can no longer be obtained". A skill in `data/others.json` that used such a gem is summed again with `WIW_KEEP=<a json file of slug: the supports it keeps> WIW_OUT=<file> python3 tools/calc/others.py <names>`, and a build by taking the gem out of its kit and running `build-starts.py --gems`, `--tree` and `--join`, then its order, gold line and jewel.
- **The Spectres guides name** are in `content/spectres-named.json`, written by hand from guides read on 1 January 2027 (which monsters, and who names each; nothing else is taken from a guide). After a change to it or to Path of Building: `luajit tools/sums/spectres.lua tools/sums/jobs/skeletal-sniper.json 65 <work folder>/spectres.json` from Path of Building's `src` folder (under a minute), then `python3 tools/sums/spectres.py`, `python3 tools/setups.py`, `node tools/foes.mjs` (it puts the practice packs back into `data/setups.json`) and `make-pages.py`. `spectres.py` stops when a name is not a monster Path of Building holds at that Spirit.
- **Support gems the game has and Path of Building does not yet** are typed by hand into `content/gems-added.json` (three on 1 January 2027), each with the page it was read on; `make-pages.py` adds them to the library and stops when Path of Building holds one, which is the moment to take it out. After a patch: look for "New Support" in the notes, and check Path of Building for the three names.
- **Links on support gems, measured:** `WIW_WORK=<work folder> node tools/dev/check-links.js <RePoE's poe2 skill_gems.json>` holds them against the words the game underlines (RePoE is read to check, never copied in).
- **The game's terms** (what a tooltip underlines, and what each term means) are in `content/terms.json`. After a patch: `WIW_WORK=<work folder> python3 -I tools/terms.py --tell`, then the pages. `--tell` holds every link against the words the game underlines on its passive tree: read the words it counts under "another one". Everyday words that must never be a link are in `PLAIN` in that file.

- **Looking a thing up**: `node tools/lookup.js <name or term>` prints a skill's or item's own lines, or a term's explanation, with the game version. `--find <letters>` lists what there is. What it does not hold it says it does not hold.

## Small tools for the work itself (`tools/dev/`)

- `shard.js`: lets `check.sh` run every Nth site check in its own process.
- `make-preview.py <docs> <out>`: copies the built site to a folder for the private preview.
- `gold-score.py <files from --prove>` and `gold-beside.py <file from --beside>`: one-screen summaries of the gold-line measurements.
- `eye.cjs`: opens a Shadow at level 14 with Viper Strike on a wide screen and a phone and saves four pictures, to look at a change.
