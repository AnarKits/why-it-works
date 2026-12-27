# Test report

Written by the reviewer, covering the tester (none is staffed). Polish and release, 27 December 2026. Brought up to date at the re-check, 21:07 to 21:25 UTC.

## Top lines

- **Build.** The frozen build: commit `789f722` ("Polish: round three of the site, the review's fixes, the warmer look", 21:06:40 UTC). Its `docs/comet.html` has a SHA-256 beginning `7eedd3be886c`, `docs/assets/app.js` `6bdaa1f9e0a1`, `docs/index.html` `f9811410809e`. Nothing changed under it while the pass ran. **Every result below is from this build unless its Evidence names an earlier one** (the first pass ran on builds it called A to E, 20:26 to 20:48 UTC; see Re-tests).
- **Ran on.** Linux, Node 22, Playwright's Chromium: a phone-sized window with touch (360 by 740) and a PC-sized one (1280 by 800). The owner's own system is a Windows PC and a phone: nothing was run on either.
- **Could run.** The page maker in a clean copy, its 34 tests, every page from the folder, the folder served under `/why-it-works/` by a local server (with a not-found page served the way GitHub does), every press a visitor can make that stays on the site.
- **Could not run.** The game. The trade site, GitHub and poe.ninja (nothing automated may visit them). The public address (hosting is off). Path of Building (its set-up is not here), so no figure was worked again from the game's data. A real phone, Windows, and a person new to the site.
- **To run the automated tests again.** `node site/build.js`, then `node --test site/test/`. My own scripts are outside the project, in `/tmp/claude-0/s/146388108917/scratchpad/review/` (`pass1z.js` redoes every sum; `datacheckz.py` checks the page data).
- **Counts: 45 passed, 1 failed, 10 not tested.** The one failure (T38) is accepted by the producer as a known limit of version one.

## Results

| ID | Test | Source | Result | Evidence |
| --- | --- | --- | --- | --- |
| T1 | The page maker builds with no error, and what it writes equals the `docs/` that ships | brief; `build-plan.md` | passed | Built in a clean copy outside the project: 24 files, no difference from the frozen `docs/` |
| T2 | The page maker's own tests | `build-plan.md` | passed | 34 ran, 34 passed, none skipped (in a clean copy that holds `site/`, `data/`, `content/` and `.github/`) |
| T3 | Every step on the five skill pages, at each of the three levels, opens to a sum when pressed | `concept.md`, Success checks, 1 | passed | 159 steps pressed on the phone size and again on the PC size; each opened and showed a sum |
| T4 | Every open step shows a status label, a date and a game version | Success checks, 1 | passed | 159 of 159, both sizes: "Adds up on paper" or "Theory", then "Worked out on 27 December 2026 for game version 1.0.1." |
| T5 | Keyed through as shown, a step's sum gives the number shown to within 1 in 100 | Success checks, 1 | passed | 159 of 159 sums redone from the figures on the screen, both sizes (318 runs) |
| T6 | The same, for Boneshatter at level 41, steps 1 and 2 (failed before) | Success checks, 1 | passed | The row, the heading and the sum now all read 28.6, and the sum keyed through gives 28.6 |
| T7 | The number in a step's row, in the heading "How … is made" and at the end of its sum are the same | Success checks, 1 | passed | 159 of 159 |
| T8 | The parts named under a figure give that figure (increases add up, multipliers multiply, critical hits, what the boss resists) | `concept.md`, In version one, 2 | passed | Every part in `data/pages/` recomputed for 204 sums (159 steps, 45 Staying alive); none differed |
| T9 | A step's "adds" matches the two damage figures beside it (failed before) | In version one, 1 | passed | Recomputed for every step from the figures as shown; none differs. The six rows that failed now agree |
| T10 | Pressing either Staying alive target opens its sum, and the sum gives the number shown | Success checks, 6 | passed | 45 rows pressed on both sizes (90 runs); each opened; each line redone (for example "212 × 1.36 × 0.25 = 72") |
| T11 | Pressing a level tab shows that level's steps and numbers | In version one, 4 | passed | 15 presses on each size; Comet step 7 reads 735 at level 41 and 1,355 at 65 |
| T12 | Twenty names picked at random from the list are found and open a page that says "not worked out yet" with the game's wording, or a worked page | Success checks, 3 | passed | 20 of 20 on both sizes (a seeded draw from 797; all 20 were not worked out) |
| T13 | The list holds 797 names: 290 skills and 507 unique items | In version one, 8 | passed | Counted in `data/names.json`; no two share an address; with scripts off the home page shows 797 links. (It was 796: one Grand Spectrum had been dropped) |
| T14 | Every name's page shows that name's own wording (failed before) | Success checks, 3 | passed | By list, all 797: each wording entry's name, kind and base equal its name's. Watched: Briarpatch the boots, Briarpatch the skill, Idle Hands, and the three Grand Spectrums each show their own lines. Tabula Rasa, which has no lines in the game, says "The data we use holds no lines for it." |
| T15 | The seven worked names open their pages | In version one, 8 | passed | All seven load when served; Comet, Ice Strike, Doedre's Tenure and The Hallowed Monarch also opened through the search |
| T16 | Search edges: nothing typed, a name that does not exist, a missing apostrophe, a split word, page code typed in | `feel-guide.md`, Voice samples; `screens.md` | passed | Empty and Enter: stays. "zzzz": "No skill or unique item is called “zzzz”…". "doedres" finds Doedre's Tenure; "fire ball" finds Fireball; `<img …>` as an address shows the not-found words and runs nothing |
| T17 | A very long entry in the search does not make the page scroll sideways (failed before) | Success checks, 4 | passed | The box takes 60 letters; a 3,000-letter `?q=` is cut to 60; the page stays 360 wide, on the home page and in the bar of other pages |
| T18 | On the home page, Enter opens the first match (failed before) | `screens.md`, home page | passed | "comet" and Enter opens Comet; "light" and Enter opens Lightning Arrow, the first row shown; with no match Enter stays |
| T19 | In the search at the top of other pages, typing a name and pressing Enter opens that name (failed before) | In version one, 8 | passed | "arc" lists Arc first and Enter opens Arc's page. "comet", "doedre", "monarch", "ice" each open the worked page of that name |
| T20 | Each item page gives every line in the game's words beside its meaning, then keep or sell, and the skills it suits | In version one, 5 | passed | Both pages read on this build; all three parts present |
| T21 | The sum on the Doedre's Tenure page gives the number shown | Success checks, 1; In version one, 2 | passed | "(560 × 3.54 × 2.57 × 1.00 + 656) × 1.13 ÷ 1.814" gives 3,582; the page shows 3,579 (0.1 in 100) |
| T22 | Someone new, told "you found Doedre's Tenure", says keep or sell and names a skill within a minute | Success checks, 5 | not tested | Needs a person who has not seen the site. Checklist step 8 |
| T23 | Someone new, told "you play this skill and it feels weak", names the next step and what it adds within three minutes, on a phone | Success checks, 2 | not tested | Needs a person and a phone. Checklist step 11 |
| T24 | Nothing scrolls sideways at 360 wide | Success checks, 4 | passed | Nine pages measured, and every step open at every level on the five skill pages: each stayed 360 wide |
| T25 | The same on a real phone and on a Windows PC | Success checks, 4 | not tested | No such device here. Checklist steps 1 and 10 |
| T26 | Nothing needs a sign-in to read, and no page asks another site for anything unless a link is pressed | Success checks, 4; In version one, 7 | passed | No request left the folder during any run; no cookie and nothing stored; the style sheet loads only the five font files in the folder |
| T27 | Nothing is paid for | Success checks, 4 | passed | Searched the built pages: the only hit is "It takes no money and carries no adverts" |
| T28 | Every trade link has the trade site's address, the league "Conquerors of Wraeclast" and a search that matches its label | In version one, 7 | passed | 152 links decoded here, none visited. The staff search at level 65 asks for the three lines on the page (2, 58 and 29 at least) |
| T29 | A pressed trade link opens the official trade site with the search filled in | In version one, 7 | not tested | Nothing automated may visit the trade site. Checklist step 4 |
| T30 | "I played this" opens a report with the skill, step, level and version filled in; the GitHub link carries them; "Copy this report" copies them | In version one, 9 | passed | Comet, step 7, level 65: after "It worked" the link ends "…played=Comet&step=7%2C%20Elemental%20Force&level=65&version=1.0.1&result=It%20worked". The copy button last ran on build E |
| T31 | GitHub opens its form with those fields filled in, and puts the label on the report | In version one, 9 | not tested | Needs GitHub and an account. Checklist step 9 |
| T32 | Served under `/why-it-works/`, every link between pages holds, and a wrong address shows the not-found page with working links and search, one folder deep and three | brief | passed | Local server: 11 link targets, none broken; the not-found page loaded its styles at both depths and opened Comet from its search |
| T33 | The same at the public address | Success checks, 4 | not tested | Hosting is off. Checklist step 12 |
| T34 | By keyboard alone every control on the Comet page can be reached and seen | brief | passed | 93 stops, each with a visible ring |
| T35 | With a wording card open, Tab reaches its "Close" and stays in the card (failed before) | `screens.md`, the floating card | passed | Tab goes to "Close" and stays there; Shift and Tab goes back to the card's lines; Escape, or Enter on "Close", shuts it and returns the focus to the name |
| T36 | After "Show it on the tree" by keyboard, the focus is at the tree (failed before) | `screens.md`, tree | passed | The focus is on the heading "The passive tree", on screen, with a ring; the next Tab is the first named passive |
| T37 | With scripts off, skill pages, item pages and the home page show their content | `screens.md`, "Without script" | passed | Comet shows three levels, 36 open steps and 45 sums; the home page lists 797 names; nothing scrolls sideways |
| T38 | With scripts off, a name that is not worked out shows the game's wording | `screens.md`, "Without script" | failed | Still shows "With scripts off, this page can’t show a name. Every name is on the home page." **Accepted as a known issue** by the producer: `screens.md` and the release guide's known limits now say so. See Failures |
| T39 | No word or mark from the ban list in our own text | `feel-guide.md`, Ban list | passed | Every entry searched in all eleven pages and the two name files. The one hit, "powerful", is in the game's own words |
| T40 | No game art, logo or picture; the fonts carry their licences | `concept.md`, Out of version one | passed | No image in any page; the style sheet's only files are the five fonts; three licence files beside them |
| T41 | Nothing says or hints the site was made without AI | `feel-guide.md`, Ban list | passed | "How we work it out" says "The team that makes these pages uses AI, and the site’s owner directs it."; `release-guide.md` says the same |
| T42 | Grinding Gear Games' required sentence is on every page | `research.md`, item 6 | passed | 11 of 11 pages, in the foot, once each |
| T43 | No leftover marker or filler in what ships | reviewer's sweep | passed | None in `docs/` |
| T44 | The labels that differed between `glossary.md` and the page now agree | `glossary.md` | passed | The glossary's tree row marks the five buttons cut and says what is built; none of them is on the page; the item page shows the written labels. The whole glossary was last compared with the pages by list on build E, not again |
| T45 | Comet's sentences agree with its figures at level 65 | `writing.md`; In version one, 1 | passed | 12 steps and 4 fixes checked by hand on build B. Steps 7 and 9, which changed, read again on this build: "68% increased in all" beside ×1.68. The other ten were not read again |
| T46 | Step 5 of "Setup and run" in `release-guide.md` does what it says (failed before) | `release-guide.md` | passed | "comet", Enter, step 7: the step opens to a sum ending 1,355 |
| T47 | Only the three status labels are used, unreworded | `feel-guide.md`, Ban list | passed | "Adds up on paper" and "Theory" on pages; "Seen working in game" only where it is explained. "Lightly reviewed" is a separate mark on four pages, in the glossary and explained on "How we work it out" |
| T48 | The numbers hold in the game | In version one, 2 | not tested | Nobody on the team can play. Only the owner's play can show it |
| T49 | Path of Building gives the figures the pages show | In version one, 2 | not tested | Path of Building is not set up here. I checked that each sum agrees with the figure the data carries, not that the figure is Path of Building's |
| T50 | The stat numbers inside the trade searches mean the lines the page names | In version one, 7 | not tested | The trade site's own list cannot be read from here. Checklist step 4 shows it |
| T51 | The two commands in "Setup and run" work on Windows | `release-guide.md` | not tested | Run on Linux only. Not on the checklist: the owner needs them only to rebuild |
| T52 | New: the search finds a support gem or named passive that is a step on a worked page, and its row opens that page at that step | `screens.md` 2.1; `glossary.md` | passed | 33 names, 45 rows in `data/names.json`. "elemental penetration" lists four rows on both sizes; on the home page Enter opens Comet at step 3, with the step open |
| T53 | New: a name that is not worked out but is used on a worked page says so | producer's re-check brief | passed | Living Bomb: "Living Bomb is step 1 on Comet’s page." Snakepit: "Snakepit is in what you wear on Comet’s page." |
| T54 | New: a named passive in the tree's picture opens its wording | producer's re-check brief | passed | Six on Comet. By tap on the phone size (a 28 by 28 target), by click on its name, and by Tab and Enter: the card opens with the game's lines; nothing sideways |
| T55 | New: on a phone, the jump links under the status line go where they say, at each level | producer's re-check brief | passed | Six links, each 44 high. Pressed at levels 41 and 52: each lands on its own heading for the level shown |
| T56 | New: the line "Start at the first step you have not done. The numbers are not your character’s." is on the skill page | `screens.md` 2.13 | passed | On the Comet page |

## Failures

One row fails on this build. It is not on the issue board (the reviewer stays off it): it is in the hand-back and in `review.md`.

1. **T38. A name that is not worked out cannot be read with scripts off.** Start: scripts off, home page, press Arc. Shows "With scripts off, this page can’t show a name. Every name is on the home page." That is 790 of the 797 names. The seven worked pages, the home page and "How we work it out" read in full. **Accepted as a known issue**: the producer keeps it as a limit of version one, and `screens.md` ("Without script") and `release-guide.md` ("Known limits of version one") both say so. `review.md` S5.

Failures of the first pass, now passing on this build: T6 and T9 (`review.md` M2), T14 (M1), T17 (S8), T18 and T46 (S1), T19 (S2), T35 and T36 (S6), T44 (S3, S4).

## Re-tests

- 27 December 2026, 20:40 to 20:50 UTC, builds B to E. The first pass ran again on each as the build changed under it. On E, the last of them, 30 passed, 11 failed, 10 not tested. Builds after E were not tested then.
- **21:07 to 21:25 UTC, the frozen build, commit `789f722`. The whole pass ran again.** A clean build compared with `docs/` (equal); the 34 tests (34 passed); every sum, status line and Staying alive row on both sizes with the sideways check (318 and 90 runs, none wrong); the data check (204 sums, none wrong); the 797 names against their wording by list; twenty random names on both sizes; the search on the home page and in the bar; the link check and the not-found page under `/why-it-works/`; the ban-list sweep; the required sentence; the keyboard pass; scripts off; the 152 trade links; "I played this"; the phone reach of nine pages; and each earlier failure. Every earlier failure passes but T38, which is accepted. Five tests were added for what is new (T52 to T56).
- **Not run again on the frozen build:** the copy button of T30, the by-list glossary comparison of T44, and ten of Comet's twelve sentences in T45. Each last passed on build B or E, as its row says.
- A note on T2: my first run of the tests showed 3 failing. The cause was mine: the copy I made lacked `.github/`, which three tests read. With the folder in place all 34 pass.
