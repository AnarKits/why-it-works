# Builds: the list and the build pages

**What it is for:** getting a player from "I like this one" to playing it.
**Verdict:** works with faults. Fine at level 65; it drops anyone still levelling.

**Keep**
- Letter tiers, and sorting that puts each score in figures on the card.
- The top of a build page: star, loop, "Best at", "Struggles with" on one screen.
- "What to take first": points in order, with levels.

## Faults

| What happens | How to see it | Cause | Harm | Fix |
|---|---|---|---|---|
| **The tree vanishes at any lower level.** Comet at 20: "0 of about 23 points spent". | Comet card, type 20 (seen twice) | `static/calc/calc.js:144` empties the tree when points don't fit. The order exists: `comet.build` gives every passive a level | High | Medium |
| **"What to do in the game" leaves out the tree.** Comet: "Take in Stormweaver: Refracted Infusion, Constant Gale", nothing on the 88 points | Comet card, press it | It lists changes from the starting tree | High | Small |
| **The card hides the level.** Only 5 of 28 are playable by 22, 12 only from 50 or later. | Build pages; `play.level` | `builds.js`, `card()` | High for newcomers | Small |
| **No way onward from the build page.** 22 of 28 never link to the calculator; the other 6 bury it under "The sums". The calculator names "the build's own page" without linking it | Any build page | `builds.js:98` | High | Small |
| **Nine pages have no order of points and no game file:** both daggers, Companion, Doom Toads, Kelari, Radiant Grief, Shrapnel Trap, Whirling Blades, Oil Grenade | Dagger Assassin | No plan made | High there | Large; label now |
| **Page and card give different damage.** Sunder 29,158 and 55,586; Comet 7,406 and 8,259 | Page, then card | The card adds the ascendancy (+12% and +91%, matching both gaps) | Medium | Small |
| **Comet's game file carries Living Bomb**, which its page mentions only under a folded "not worked out" list, and lacks Frost Bomb and Firestorm | `planner/comet.build` | File made from the skill, not the build | Medium | Medium |

## The radar

On a card it reads as "round or lopsided" only: no axis has a name or number. Radars are [harder to compare than bars, and exaggerate gaps](https://www.data-to-viz.com/caveat/spider.html). Keep it as the build's face; let words do the choosing.

## Better way

| What changes on screen | Where it works | In exchange | Risk | Size |
|---|---|---|---|---|
| **1. The tree follows the level.** Type 20 and the first 23 points light, in the build's order. "What to do in the game" lists the next few | The game's own build files hold a level per passive; ExileSmith shows levelling steps (see `purpose.md`) | The empty tree and its note | The order was made for level 65; early figures may look poor | Medium |
| **2. Card says "From level 31"**, or "No tree yet" | [Maxroll](https://maxroll.gg/poe2/build-guides) tags cards Leveling, League Starter, Endgame | The card's skill line, still on the build page | Levels rest on our judgement | Small |
| **3. Class filter** beside "Best at" | Maxroll filters by class and ascendancy | The six sort buttons become one menu | Some classes show few cards | Small |
| **4. Build page in playing order:** glance, one main button "Open this tree", what to take first (open), skills, gear. Fold the rest | New arrangement | Most of its 3,400 pixels (5,300 on a phone) | Regulars look for moved parts | Medium |

**How far it leads today:** level 1, nothing on what to play until "Playable from". Levels 20 and 40, an order of points on 19 pages, but an empty tree in the calculator. Level 65, tree, gear and game file on 19 of 28.

## Questions for the owner

1. **Pressing a card opens what?** (a) The calculator, as now. (b) The build page, with one button to the tree. (c) The calculator with the build's glance panel beside it. **Pick (b):** a newcomer needs "how it plays" before 88 lit points.
2. **Builds without a tree?** (a) Keep them ranked, labelled. (b) Move them below the tiers as "not worked out yet". (c) Hide them. **Pick (b):** a letter promises a build you can follow.

**Not checked:** game files inside the game; whether the "playable from" levels are right; 19 cards in the calculator; 21 pages by eye.
