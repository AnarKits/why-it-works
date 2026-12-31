# What RespeKit is for

**What it is for:** nothing current says. **Verdict:** works with faults: the calculator can carry the site, but an older skill guide sits beside it and gives a second answer.

**Proposed sentence:** RespeKit shows a new Path of Exile 2 player, on the real passive tree, the next change worth making and what it adds, before they own a planner.

**Three jobs**
1. **Start me:** a build I can open and change.
2. **Tell me the next change:** one, with its worth.
3. **Get it into my game:** the order to take things, and a file for the game.

**Keep:** the opening tree; an example that fills itself in, with nothing to paste; the game file and Path of Building export.

## Brief against site

| Written | Real site | Should win |
|---|---|---|
| Not for people wanting a build to copy (`concept.md`) | 28 tiered builds | Site |
| Start from a skill or item (`concept.md`, `README.md`) | Starts from class and tree | Site |
| "Tier list", glows and gradients banned (`feel-guide.md`) | Uses all three | Site |
| Site never works out a game number (`build-plan.md`) | Engine runs in the browser | Site |
| Every number shows its sum and its doubt | Mostly kept | **Brief** |

## Faults

| What happens | How to see it | Cause | Harm | Size |
|---|---|---|---|---|
| 10 of 28 build cards open with no main skill and no figures; two are A tier. The card doesn't warn | Press Demon Magus Infernalist: "can't count what this build runs on yet" (three opened) | Cards link to `index.html#own` | High | Small to warn, large to count |
| "Change this build" opens a different build | Comet: steps end at 27 points and 3,093 damage; the link opens 88 points and 7,406 | `site/templates/star.js:24` | High | Medium |
| The Comet page gives two plans. Going from steps to full tree refunds 13 points | "Every point placed" on that page | Two separate lists | Medium | Large |
| The team is told `concept.md` is "the one brief" | `CLAUDE.md` | Never updated | High, for every later decision | Small |

## What players use now

Read 30 December 2026.

| Tool | Does well | Needs from the player |
|---|---|---|
| [Path of Building](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases), 0.28.0, 24 Dec | The sums everyone borrows; 1.0.1 tree; reads and writes game files | A download, and knowing what to enter |
| [ExileSmith](https://exilesmith.com/en/builds), says 1.0.1 | Same engine in the browser; levelling steps; boss-hit grade | Your own choices; sign-in to save |
| [PoE MVP](https://poemvp.com/), "early version" | Opens on three changes to make first; trade links | A character code or guide file |
| [Maxroll planner](https://maxroll.gg/poe2/news/poe2planner-character-import-feature), 2025 page | Gear sets, shared builds; sums not stated | Account, to import |
| Mobalytics (search summary only) | Guides with game files | Choosing a guide |
| [Game's Build Planner](https://poe2launch.com/builds), third-party page, checked 29 Dec | Shows the plan in the game; no sums | A file made elsewhere |

**Truly different:** a counted example and ranked next changes with no code to paste. Not found together in the pages opened. **Not different:** the engine, browser use, game files, levelling steps. **Worse:** one skill at a time, no character import by account, and builds it can't count.

## Better way

| What changes on screen | Already works | In exchange | Risk | Size |
|---|---|---|---|---|
| **One next change** beside the tree, then two more | PoE MVP's first three | The radar beside the calculator's figures folds | Wrong advice looks surer; fix assumed Resistances first (pitch 1) | Medium |
| **One plan per skill:** its steps become the order in which the calculator's tree fills | ExileSmith's levelling steps | The 41, 52 and 65 copies of each skill page | Old links; keep the addresses | Large |
| **Three links on top:** Calculator, Builds, Look up | New arrangement | Four links become one | Unique items get harder to spot | Small |

**Where each part goes**

| Part | Serves | Do |
|---|---|---|
| Skills pages | 2, 3 | Merge into the calculator; keep "How it plays" |
| Unique items | 2 | Merge into Look up; keep "Keep or sell" |
| Skills compared | None | Drop; Builds already ranks |
| Jewels page | None | Drop; the calculator has "A jewel that skips the way" |
| Patch page | None | Move to the page foot |
| How page | Trust | Move to the foot, linked from figures |
| Rating of a tree | None | Fold; keep radars on build cards |

## Questions for the owner

1. **Who comes first?** (a) Someone with no planner or code. (b) Someone pasting a character. (c) Someone choosing a build. **Pick: a.** Others serve b well.
2. **The 104 skill pages?** (a) Fold into the calculator. (b) Keep as short "how it plays" pages. (c) Keep as they are. **Pick: a.** It ends the two answers.

**Not checked:** Mobalytics' planner, poe2k.com and conquestcapped.com refused us (403). exiles.build is closed for now. Maxroll's planner page showed only menus. No rival was used hands-on. Seven of the ten uncounted cards: read from their links, not opened. Phone and keyboard.
