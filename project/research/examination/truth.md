**For:** telling players things about the game that are true today.
**Verdict:** works with faults. The data matches the current patch, but the enemy silently changes at level 65, Spectre costs are out of date, and one tier rule contradicts itself.

**Keep**
- Data is Path of Building (PoB) 0.28.1, commit `cce19dd`, 24 Dec, tree 1_0, exported from game 1.0.1: still the newest on PoB's release branch. PatchBot's latest is 1.0.1 Hotfix 8; hotfix summaries show no player skill numbers changing.
- Skill pages show date and game version.
- The How page admits tier signs are our reading.

**Faults**

| What happens | See it | Cause | Harm | Fix |
|---|---|---|---|---|
| Damage falls a fifth to a third on reaching 65. Ice Shot, no points or supports: 856 to 568 | Engine, twice | Ordinary boss (30% Resistance) below 65, endgame boss (50%) from 65: `calc.js:133`. How page says 50% | High | Small |
| Vaal Guard Spectre: "5 of them, 50 Spirit". PoB now says 32, so 8 fit | `spectres.html` | PoB fix #3133, 29 Dec: 470 of 609 costs changed, 5 of our top 10 | High there | Medium |
| Gems are level 15 at 64, 14 at 65, 15 at 66 | Engine (Comet, Ice Shot, Lightning Arrow) | `level.lua` counts up from level 52; 65 is typed as 14 | Medium | Small; moves figures |
| Plants Oracle is A, though its page says most damage is uncounted. Kelari, same 8.7 average, is held at B. Demon Magus is A on an estimate | `builds.html` | `buildscore.js:38` asks only if any sum exists | Medium | Small |
| Letters ignore our sums' size: Agnar Assassin 51,283 (short burst) is B; Shield Wall 4,893 (part uncounted) is A | Build pages | By design; only the How page says so | Medium | Small |
| All 8 ascendancy points can be spent at any level | `calc.js:24`, `own.js:41` | One fixed number | Medium | Small |
| Calculator page shows no game version or data date | `index.html` | Never passed in | Medium after a patch | Small |
| Perfect Jeweller's Orb "about 154" on 100 pages; now 118 | `prices.json`, 27 Dec | Copied once. Rook's file is fresh (30 Dec); nothing here fetches it | Low, growing | Small |

**What sums rest on**

| Figure | Standing |
|---|---|
| 75% Resistance | 60 penalty sourced (PoB); reaching 75% judged |
| 900 Life, 300 Mana at 65, and other levels | **Unexplained**: `newjob.py:9`, `level.lua:18` |
| Weapon per level | Judged, rule written down |
| Passive points | Sourced (PoB's quest table) |
| Ascendancy points per level | **Unexplained** |
| Gem level 11/13/14 | First two match PoB for Comet; 14 **unexplained** |
| Boss | Sourced (PoB), but two different ones |

**No damage figure**
- Never run: both dagger builds, Companion, Kelari, Shrapnel Trap, Radiant Grief, Doom Toads, Whirling Blades.
- Estimates (PoB lacks them): Squire, Demon Magus.
- Uncountable: Oil Grenade.
- Far too low, by the site's own word: Plants, Spark, Whirling Assault.

**Re-importing touches** the engine and Spectres, then Rage, Soul Eater, Tailwind and Iron Will/Grip (swap already disclosed). New supports Toxic Residue and Scattered Fragments are missing from our copy; PoB's 12 later commits don't add them. Fix Spectres now; wait for PoB's next release for the rest.

**Stale silently:** player shares (26 Dec, some 14 Dec), ladder readings (29 Dec) and prices are dated, never flagged as old.

**Better way**
1. **One line per page: "Game 1.0.1, data 24 Dec"**, amber once the game moves on. [PatchBot](https://patchbot.io/games/path-of-exile-2) shows version and age. Exchange: the date repeated on every step. Risk: someone must record each patch. Small.
2. **Prices read from Rook's published file on opening**, as Rook does. Exchange: baked-in prices. Risk: file missing, so show none. Small.
3. **One enemy at every level**, named beside the damage. New. Exchange: the hidden switch. Risk: figures move. Medium.

**Questions for the owner**
1. Which enemy? (a) ordinary boss of your level; (b) endgame boss; (c) switch at 65, and say so. **Pick (a):** it is the fight a levelling player has. Skill pages need redoing.
2. What earns an A? (a) most damage counted, or players' proof; (b) as now; (c) no letter without a full sum. **Pick (a):** the page already claims it.

**Not checked:** the live game; Spectre costs beyond PoB; official patch notes; guides behind the signs; screens (no browser).

Sources: PoB's repository; PatchBot's list and [1.0.1 notes](https://patchbot.io/games/path-of-exile-2/articles/2837-101-patch-notes).
