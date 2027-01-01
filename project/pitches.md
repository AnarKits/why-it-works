# Pitches to consider at the next change

From the practice round of 30 December 2026. **None of this is approved or built.** At the next change the producer picks from here first, and the chosen idea goes through the relay in `team.md`.

Every role answered one question on the site as it stood at commit `ca75aaa`: "I'm a level 14 Ranger with a bow and I keep dying. What do I change?" Numbers are Path of Building sums from that version, for a level 14 Deadeye with Lightning Arrow, unless a row says otherwise. How a player would feel is the team's guess.

## The fault behind the round

The calculator assumes 75% Fire, Cold and Lightning Resistance and says "your gear and passives bring" it, although the player never said so. The box sits far down the page. Four roles hit this separately, and the producer repeated it:

| Resistances | First advice under "For staying alive" |
|---|---|
| 75%, as assumed | Enfeeble, which asks for 21 Intelligence more than the character has |
| 0%, typed in | "Fill your Fire, Cold, Lightning Resistance to 75%", +141% |

**Careful with +141%.** It fills all three at once, which is probably out of reach at level 14. From 0%, single changes give:

| One change | Staying alive |
|---|---|
| +15% Fire Resistance | +4% |
| +25% Fire Resistance | +7% |
| +20 Life | +7% |
| +15% to all three | +12% |

What Resistances players usually have at level 14 is not known, and nothing in this repository says.

## Leading idea: "Stay alive"

Press "Stay alive" beside the tree. One path lights up from where the character starts. Press a point, and see how much harder the character is to kill. It joins pitches 1, 2 and 3.

- **Gives up:** damage takes a back seat until the player switches.
- **Backed by the sums:** seven points along the Evasion path take "Staying alive" from 902 to 1,065. The site's own seven-point road to Catlike Agility reaches 1,002.
- **Sketch:** [`concept/sketch-stay-alive.png`](../concept/sketch-stay-alive.png), a rough placeholder. It lights far too much; only the path that touches the start should light.
- **Smallest first step:** move the switch up to the tree, mark the assumed Resistance "our guess", and offer one line a level 14 could find in place of "fill all three".

## The pitches

| # | From | Idea | Why they say to heed it | Reviewer |
|---|---|---|---|---|
| 1 | Product lead, writer, UI designer, first-time player | Put "For damage" and "For staying alive" by the tree, and ask for the real Resistances | Wrong advice that looks sure is worse than none. The switch sits about 1,900 pixels below the tree it recolours | **Keep, smaller.** Don't hold back advice until the player types. No gauges, picture and sentence all at once |
| 2 | Artist | Light the path that keeps this class alive; take the glow out of the corners | The colour is on decoration while the tree is grey | **Keep, smaller.** Light one path only, after "Stay alive" is pressed. The word "Evasion" may mean nothing to a newcomer |
| 3 | Architect | Take the suggested tree one point at a time, seeing what each point does | A finished tree gets copied; a walk shows why. The order and the drawing already exist in the code | **Keep, changed.** No "Next" button: the next point stands out and the player presses it. Skip points that don't serve the goal |
| 4 | Tester | The character is still there tomorrow | Levelling is many short visits, and today nothing is kept unless the link was saved | **Split.** Fix the bow (below) first. Remembering is the owner's call: `concept.md` left it out, and the opening is meant to be bare |
| 5 | Game designer | Light two roads for the same points, one for damage and one for staying alive, and swap between them | A fair trade teaches what points buy. Such pairs exist for all ten classes (one skill each, level 14) | **Not yet.** Someone who is dying has already chosen |
| 6 | Researcher | Draw "increased" as blocks on a bar and "more" as stretching the whole bar | The player can take that into the game without us | **Not yet.** It won't stop the dying, and one bar misleads where damage has several parts |

## Plain faults found on the way

Seen by one role in Chromium unless marked. Not fixed.

- The assumed bow changes with level: going from 14 to 17 with no points spent takes damage from 19 to 41, which credits the player with a gain they did not make (seen by two roles).
- "Start over" clears everything without asking, and neither undo nor Back returns it (seen by the producer too).
- A skill opens at level 65, and there is no level box until a skill is picked.
- Back from an opened skill leaves the calculator, because opening a skill adds no step to the browser's history.
- After a level change, the percentages compare with an untouched build at the new level, not with the player's last figures.
- Suggestions a level 14 may not be able to use: Soul Core of Citaqualotl (unchecked), curses that need 21 more Intelligence, and at 17 Elemental Conflux for 60 Spirit without saying whether the character has it.
- Typing level 0, 101 or letters puts the old level back with no message.
- A class name on the wheel, such as "Ranger", does nothing when pressed; only ascendancy names work (producer).
- A wrong Path of Building code puts its message far above the visible screen (producer).

## What the round missed

What could this player get tonight? No pitch named one thing a level 14 could find in the next hour and showed what it is worth.

## Before any of these is built

The researcher has not yet judged which are established, adapted or new, and none has a risk table. Both come first.

## Parked

Ideas that turn up during a change go here, one line each, with the role and the date.

- **A list of the keystones**, as skills, support gems and items have one: today the 38 are found by name or by typing "keystone", and a keystone's page goes back to the home page (reviewer and cold reader, 1 January 2027).
- **Where a keystone is, and who takes it:** its place on the tree and the builds here that use it. The cold reader expected both on its page (1 January 2027).
- **A unique item that names a keystone links to it** (Blood Price and Blood Magic, Treefingers and Giant's Blood: 15 items, 10 keystones; reviewer, 1 January 2027).
- **Spectres guides name and Path of Building cannot count** (producer, 1 January 2027): Bladelash Transcendent, Plague Harvester and Gargantuan Wasp are held with a plain attack only, so the guides' three main picks for 1.0 have no figure of ours. Their real skills would have to come from the game's data by another road, or wait for Path of Building.
- **Weeping Monument** (the same day): one 1.0 build on the official forum runs fifteen of it; Path of Building's list has no such monster.

- **Accounts that remember more, with the player's say** (owner, 30 December 2026). Needs a server and a privacy page, and probably money. It waits with the AI helper.

## Builds from older patches, looked at on 30 December 2026

Waiting for the owner's pick. Figures are level 65, on our plain gear, with the best of our finished trees for the class (none was made for these skills) and five supports picked by trying them all. Nobody has played them to check.

| Build | Then | Now |
|---|---|---|
| Explosive Concoction Pathfinder | On the Builds page since 30 December 2026. Same passive as the poison one | 14,800 a throw. A full 75-charge Mana Flask is 15 throws, and our level 65 boss falls to 13. Kills refill the flask, a long boss fight may not |
| Acidic Concoction Pathfinder (was Poisonous) | Never counted in any league | 7,100 a throw, plus a poison cloud. About half that boss in one flask before the cloud |
| Lightning Arrow Deadeye | A third of top players were Deadeyes in 0.3, 70 to 80% of them on it | 54th of our 104 skills for damage. Ice Shot took its place |
| Lightning Spear Amazon | Amazon was 24% of players in 0.2 | 49th of 104. Amazon is 0.4% |
| Ice Strike Invoker | On the Builds page since 30 December 2026. Invoker was 19% in 0.1 | 17th of 104. Invoker is 0.4% |
| Skeletal Storm Mage Infernalist | On the Builds page since 30 December 2026. Over 70% of Infernalists in 0.3 | 23rd of 104 |
| Weapon and shapeshift skills | No counts found | Maul 20,400 and Shred 14,200 a second. Reap 14,700, Spear Throw 14,300, Firebolt 10,100. The others tried came to less |

Pathfinder is 2% of all players and 11% of the top 1,000, so a rare build can still be a strong one. Leads: maxroll.gg/poe2/meta/the-build-meta (0.3), Grinding Gear Games' own counts for 0.2 (pathofexile.com/forum/view-thread/3777214), timesaver.gg/guides/poe-2/builds (top 1,000).

## Parked by the owner, 31 December 2026

- **Jewels that change what the tree can reach.** Measure a special jewel the way everything else is measured: put it in, sum again, and set it beside the best use of the same points without it. First the ones that take passives without a road to them (Controlled Metamorphosis, From Nothing, Split Personality), since only a path-finder can answer that; a rolled Megalomaniac or Flesh Crucible only for the roll the visitor names; The Adorned, Grand Spectrum and Voices only as a set; Timeless jewels once it is known whether the engine carries their table. The owner: "keep it in mind for now".
- **Builds looked at and not made.** Furious Slam Shaman: Shamans play Thunderstorm (31%) and Sunder (29%) on MetaRoad's count of 26 December, and our sums give the ascendancy 3% on Furious Slam because Rage is not counted. Unearth Blood Mage: Unearth's Critical Hit chance is already the 15% that Sunder the Flesh would give it. A Thunderstorm or Sunder Shaman would be the build to make instead.

## Builds looked at on 1 January 2027 (the owner: "start compiling good builds that are popular like the radiant grief build and flicker strike")

- **Made:** Shield Wall Smith of Kitava (Maxroll's guide for 1.0; 34% of the 1,334 Smiths on MetaRoad's count of 26 December) and Infernal Step Knight, which is what 1.0 calls "Flicker": the skill the sword Oro's Sacrifice gives. Nothing counts how many play the second, and its page says so. The guide holds that sword in one hand with a shield; the tree our search found cannot (no Giant's Blood, too little Strength), so the page and the figure hold it in both hands, and its letter is a C. A tree searched with Giant's Blood and the shield would be the next step.
- **Not made: Exsanguinate Blood Mage** (30% of 3,829 Blood Mages on the same count). The only guide for 1.0 that could be read says it was written by a program from the game's data, and it puts a Mana support on a skill that costs Life. The counted version pairs Exsanguinate with Bonestorm, and no readable guide describes it. A guide the owner opens himself would be a lead.
- **Not made: Flicker Strike itself.** The game's words still make its repeats spend Power Charges, and no guide written for 1.0 that could be read plays it; the ones found are older, or a write-up whose tree is from 0.5.
- **Radiant Grief** is already a build here (Ritualist). Other versions (Shaman, Infernalist, Lich, Gemling) were found only as videos with view counts, which count watchers, not players.
- **Leads with a dated count, not yet looked at:** Elemental Expression Invoker, Dart Traps Infiltrator, Boneshatter Titan, Sunder Master at Arms, Thorns Ritualist, Rage Totems Warbringer, Galvanic Rounds Deadeye, Falling Thunder Martial Artist.
- **Infernal Step Master at Arms:** the guide's author now prefers it. It rests on one roll of the jewel Pale Sovereign's Demand.
- **Radiant Grief, rebuilt (1 January 2027):** the earlier page left out the belt, the amulet and the curse that make it work. Parked from it: a "what's missing" line on every build (which worn piece waits for something the build lacks), searching the passives again around a set of uniques, and a build of its own for Radiance with Collapsing Horizon, which our sums put 10% ahead of the wand and shield and no guide we read names.
- **Made the same evening: Permafrost Bolts Witchhunter** (PoE Vault's guide for 1.0; 37% of 467 Witchhunters on MetaRoad's count). Its figure is a floor: Path of Building counts one of a shot's ten fragments.
