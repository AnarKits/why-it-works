# Test report

Written by the reviewer, covering the tester (none is staffed). Polish and release, 27 December 2026.

## Top lines

- **Build.** The site in `docs/`. It was rebuilt at least six times while the pass ran, by other jobs still polishing. The builds, in UTC:
  - **A**, 20:26: where the pass started.
  - **B**, 20:39:55: wording on the Comet and Doedre's Tenure pages.
  - **C**, 20:42:55: wording in Staying alive and a new "Worked out for" line on the five skill pages.
  - **D**, 20:47:30: a new look (warm near-black, the page's name in the serif), two new lines on skill pages, and the item page's labels. Its `comet.html` has a SHA-256 beginning `bec4516c77fb`.
  - **E**, 20:48:09: the search also finds a support gem or passive that is a step on a worked page. Its `app.js` has a SHA-256 beginning `2ef6282c742b`. **The last build tested: everything that can be automated was run again on it.**
  - **F**, 20:50:59: the names in the tree's picture can be pressed. **Not tested.**
  - **G**, 20:51:30: not looked at. **Not tested.**
  A letter in the Evidence column says where a test first ran; Re-tests says what was run again on D and E. Anything build F or a later one touches is back to not tested until the pass is run again on the build that ships.
- **Ran on.** Linux, Node 22, Playwright's Chromium: a phone-sized window with touch (360 by 740) and a PC-sized one (1280 by 800). The owner's own system is a Windows PC and a phone: nothing was run on either.
- **Could run.** The page maker, its 28 tests, every page from the folder, the folder served under `/why-it-works/` by a local server (with a not-found page served the way GitHub does), every press a visitor can make that stays on the site.
- **Could not run.** The game. The trade site, GitHub and poe.ninja (nothing automated may visit them). The public address (hosting is off). Path of Building (its set-up is not here), so no figure was worked again from the game's data. A real phone, Windows, and a person new to the site.
- **To run the automated tests again.** `node site/build.js`, then `node --test site/test/`. My own scripts are outside the project, in `/tmp/claude-0/s/146388108917/scratchpad/review/` (`pass1.js` redoes every sum; `datacheck.py` checks the page data).
- **Counts: 30 passed, 11 failed, 10 not tested.**

## Results

| ID | Test | Source | Result | Evidence |
| --- | --- | --- | --- | --- |
| T1 | The page maker builds with no error, and what it writes equals the `docs/` that ships | brief; `build-plan.md` | passed | A: `node site/build.js` wrote 24 files; compared with the shipped folder, no difference |
| T2 | The page maker's own tests | `build-plan.md` | passed | A and B: 28 ran, 28 passed, none skipped |
| T3 | Every step on the five skill pages, at each of the three levels, opens to a sum when pressed | `concept.md`, Success checks, 1 | passed | B: 159 steps pressed on the phone size and again on the PC size; each opened and showed a sum |
| T4 | Every open step shows a status label, a date and a game version | Success checks, 1 | passed | B: 159 of 159 read "Adds up on paper" or "Theory", then "Worked out on 27 December 2026 for game version 1.0.1." |
| T5 | Keyed through as shown, a step's sum gives the number shown to within 1 in 100: every step but the two in T6 | Success checks, 1 | passed | B: 157 of 159 sums redone from the figures on the screen, both sizes. Worst passing case 0.5 in 100 |
| T6 | The same, for Boneshatter at level 41, steps 1 and 2 | Success checks, 1 | failed | The sum gives 28.6 and the page shows 29. See Failures |
| T7 | The number in a step's row, in the heading "How … is made" and at the end of its sum are the same | Success checks, 1 | passed | B: 159 of 159 |
| T8 | The parts named under a figure give that figure (increases add up, multipliers multiply, critical hits, what the boss resists) | `concept.md`, In version one, 2 | passed | B: every part in `data/pages/` recomputed for 159 sums; none differed |
| T9 | A step's "adds" matches the two damage figures beside it, to within one point | In version one, 1 | failed | Six rows differ by 1.2 to 2.5 points. See Failures |
| T10 | Pressing either Staying alive target opens its sum, and the sum gives the number shown | Success checks, 6 | passed | B: 45 rows (3 on each page at each level) pressed on both sizes; each opened; each line such as "212 × 1.36 × 0.25 = 72" redone, all within 1 in 100 |
| T11 | Pressing a level tab shows that level's steps and numbers | In version one, 4 | passed | B: 15 presses on each size; the same step names, other numbers (Comet step 7: 735, 1,078, 1,355) |
| T12 | Twenty names picked at random from the 796 are found and open a page that says "not worked out yet" with the game's wording, or a worked page | Success checks, 3 | passed | A: 20 of 20 on both sizes (picked by a seeded draw; all 20 were not worked out). Each page's lines were compared with `data/names-words.json` |
| T13 | The list holds 796 names: 290 skills and 506 unique items | In version one, 8 | passed | A: counted in `data/names.json`; with scripts off the home page shows 796 links |
| T14 | Every name's page shows that name's own wording | Success checks, 3 | failed | Three names show another thing's wording. See Failures |
| T15 | The seven worked names open their pages | In version one, 8 | passed | A: all seven rows on the home page lead to pages that load; Comet and Doedre's Tenure also opened through the search |
| T16 | Search edges: nothing typed, a name that does not exist, capitals, a curly apostrophe, page code typed in | `feel-guide.md`, Voice samples; `screens.md` | passed | A: "crossbow" gives the written line "No skill or unique item is called “crossbow”…"; `<img …>` is shown as text and runs nothing |
| T17 | A very long entry in the search does not make the page scroll sideways | Success checks, 4 | failed | See Failures |
| T18 | On the home page, Enter opens the first match | `screens.md`, home page ("Enter opens the first match") | failed | See Failures |
| T19 | In the search at the top of other pages, typing a name and pressing Enter opens that name | In version one, 8 | failed | "arc" opens The Hallowed Monarch. See Failures |
| T20 | Each item page gives every line in the game's words beside its meaning, then keep or sell, and the skills it suits | In version one, 5 | passed | A, and Doedre's Tenure again on B: both pages read in full on the phone size; all three parts present |
| T21 | The sum on the Doedre's Tenure page gives the number shown | Success checks, 1; In version one, 2 | passed | B: "(560 × 3.54 × 2.57 × 1.00 + 656) × 1.13 ÷ 1.814" gives 3,582; the page shows 3,579 |
| T22 | Someone new, told "you found Doedre's Tenure", says keep or sell and names a skill within a minute | Success checks, 5 | not tested | Needs a person who has not seen the site. Checklist step 8 |
| T23 | Someone new, told "you play this skill and it feels weak", names the next step and what it adds within three minutes, on a phone | Success checks, 2 | not tested | Needs a person and a phone. Checklist step 11 |
| T24 | Nothing scrolls sideways at 360 wide | Success checks, 4 | passed | A for nine pages, B for the two changed: all eleven pages, and every step open at every level; the page stayed 360 wide |
| T25 | The same on a real phone and on a Windows PC | Success checks, 4 | not tested | No such device here. Checklist steps 1 and 10 |
| T26 | Nothing needs a sign-in to read, and no page asks another site for anything unless a link is pressed | Success checks, 4; In version one, 7 | passed | A and B: no request left the folder during any run; no cookie and nothing stored; fonts are in the folder |
| T27 | Nothing is paid for | Success checks, 4 | passed | A: searched the built pages: no payment, advert or tracker |
| T28 | Every trade link has the trade site's address, the league "Conquerors of Wraeclast" and a search that matches its label | In version one, 7 | passed | A, and the 31 links of the two changed pages on B: 152 links decoded here, none visited. The staff search at level 65 asks for the three lines on the page (2, 58 and 29 at least) and level 65 at most |
| T29 | A pressed trade link opens the official trade site with the search filled in | In version one, 7 | not tested | Nothing automated may visit the trade site. Checklist step 4 |
| T30 | "I played this" opens a report with the skill, step, level and version filled in; the GitHub link carries them; "Copy this report" copies them | In version one, 9 | passed | B: Comet, step 7, level 65. After "It worked" the link ends "…&level=65&version=1.0.1&result=It%20worked"; the copied text holds the same six lines |
| T31 | GitHub opens its form with those fields filled in, and puts the label on the report | In version one, 9 | not tested | Needs GitHub and an account. Checklist step 9 |
| T32 | Served under `/why-it-works/`, every link between pages holds, and a wrong address shows the not-found page with working links and search, one folder deep and three | brief | passed | A: local server; 11 link targets, none broken; the not-found page loaded its styles and opened Comet from its search |
| T33 | The same at the public address | Success checks, 4 | not tested | Hosting is off. Checklist step 12 |
| T34 | By keyboard alone every control on the Comet page can be reached and seen; Enter and Space open a step; Enter opens a wording card and Escape closes it | brief | passed | A (controls unchanged in B): 88 stops, each with a visible ring; after Escape the focus is back on the name |
| T35 | With a wording card open, Tab reaches its "Close" | `screens.md`, the floating card | failed | See Failures |
| T36 | After "Show it on the tree" by keyboard, the focus is at the tree | `screens.md`, tree | failed | See Failures |
| T37 | With scripts off, skill pages, item pages and the home page show their content | `screens.md`, "Without script" | passed | A: Comet shows three levels, 36 open steps and 45 sums; the home page lists 796 names; nothing scrolls sideways |
| T38 | With scripts off, a name that is not worked out shows the game's wording | `screens.md`, "Without script: every page still shows its content" | failed | See Failures |
| T39 | No word or mark from the ban list in our own text | `feel-guide.md`, Ban list | passed | A and B: every entry searched in all eleven pages. The one hit, "powerful", is in the game's own words |
| T40 | No game art, logo or picture; the fonts carry their licences | `concept.md`, Out of version one | passed | A: no image in any page or style sheet; three licence files beside the five font files |
| T41 | Nothing says or hints the site was made without AI | `feel-guide.md`, Ban list | passed | A: "How we work it out" says "The team that makes these pages uses AI"; `README.md` and `release-guide.md` say the same |
| T42 | Grinding Gear Games' required sentence is on every page | `research.md`, item 6 | passed | A: 11 of 11 pages |
| T43 | No leftover marker or filler in what ships | reviewer's sweep | passed | A, B and E: none in `docs/` |
| T44 | Every label in `glossary.md` that is not retired is the label on the page | `glossary.md` | failed | The five tree buttons are not on the page. The item page's three labels failed on A to C and were right on D. See Failures |
| T45 | Comet's sentences agree with its figures at level 65 | `writing.md`; In version one, 1 | passed | B: 12 steps and 4 fixes checked by hand against `data/pages/comet.json` (for example 99 to 269 is +172%; 1.714 ÷ 0.85 is 2.017) |
| T46 | Step 5 of "Setup and run" in `release-guide.md` does what it says | `release-guide.md` | failed | See Failures |
| T47 | Only the three status labels are used, unreworded | `feel-guide.md`, Ban list | passed | A and B: "Adds up on paper" and "Theory" on pages; "Seen working in game" only where it is explained |
| T48 | The numbers hold in the game | In version one, 2 | not tested | Nobody on the team can play. Only the owner's play can show it |
| T49 | Path of Building gives the figures the pages show | In version one, 2 | not tested | Path of Building is not set up here. I checked that each sum agrees with the figure the data carries, not that the figure is Path of Building's |
| T50 | The stat numbers inside the trade searches mean the lines the page names | In version one, 7 | not tested | The trade site's own list cannot be read from here. Checklist step 4 shows it |
| T51 | The two commands in "Setup and run" work on Windows | `release-guide.md` | not tested | Run on Linux only. Not on the checklist: the owner needs them only to rebuild |

## Failures

Worst first. No row is on the issue board: the reviewer stays off it, so each is in the hand-back with its owner and in `review.md`.

1. **T14. Three names show another thing's wording under "The game's own words".** Start: home page. Type `Briarpatch`, press the one under "All unique items". Should show the boots' own lines (`concept.md`, In version one, 8). Shows instead the skill Briarpatch's line ("While active, a portion of the Physical Attack damage…") under the heading "Unique item. Laced Boots". The same for Grand Spectrum (the Emerald shows the Ruby's line) and Idle Hands (the bracers show a skill's). Every time. Compared by list: `data/names-words.json` against `data/names.json` for all 796; these three differ. Owner: data builder. `review.md` M1.
2. **T6. Two sums miss the 1 in 100.** Start: Boneshatter, level 41, step 1 (and step 2, the same figures). Key in `242 × 1.00 × 1.00 × 0.25 × 1.028 × 0.56 ÷ 1.25 × 1.027`. Should give the 29 shown, within 1 in 100 (Success checks, 1). Gives 28.6, which is 1.3 in 100 away. The data's own unrounded figure is 28.6: the page rounds it to a whole number. Every time, both sizes. Owner: data builder, with the site builder for how a small figure is shown. `review.md` M2.
3. **T18 and T46. Enter on the home page does not open the match.** Start: home page. Type `comet`, press Enter. Should open Comet (`screens.md`: "One match: that row alone; Enter opens it"; `release-guide.md`, Setup and run, step 5). Stays on the home page with the list narrowed to Comet. Every time, both sizes. Owner: site builder; the producer's guide then reads true. `review.md` S1.
4. **T19. "arc" and Enter opens The Hallowed Monarch.** Start: any skill page. Type `arc` in the search at the top, press Enter. Should open Arc. The list puts The Hallowed Monarch first (its name holds "arc" and it is worked out), then Arc. Every time. Built as `screens.md` orders it, so the rule is at fault. Owner: UI designer for the rule, site builder to build it. `review.md` S2.
5. **T44. Labels differ between the glossary and the page.** `glossary.md` names five tree buttons ("Zoom in", "Zoom out", "Whole path", "Step before", "Step after") that are not in the build. Owner: writer and UI designer. `review.md` S4. On builds A to C the item page also showed three retired labels ("The sum behind it", "without it: …", "was 2,688 without it"); on build D it shows the written ones ("The sum behind what it adds", "this item: was ×2.54, now better", "was 2,688 without this item"). `review.md` S3, fixed and re-checked.
6. **T38. A name that is not worked out cannot be read with scripts off.** Start: scripts off, home page, press Arc. Should show the game's wording. Shows "With scripts off, this page can't show a name." That is 789 of the 796 names. Owner: site builder. `review.md` S5.
7. **T35 and T36. Two places where the keyboard loses its place.** With a wording card open, Tab goes to the top of the page, not to "Close" (Escape does close it). After "Show it on the tree", the focus stays on the link, now off the screen. Nobody is stuck. Owner: site builder. `review.md` S6.
8. **T9. "adds" and the two figures beside it disagree in six rows.** Boneshatter at level 41, step 3: "+47%", and 29 to 42 is +45%. Also Boneshatter 41 step 5, Comet 41 step 2, Ice Strike 41 step 2, Lightning Arrow 41 step 2, Lightning Spear 52 step 2. The cause is the same rounding of small figures as T6. Owner: data builder. `review.md` M2.
9. **T17. A very long search makes the page scroll sideways.** Start: home page, phone size. Paste 3,000 letters into the search. The page becomes 19,800 wide. Every time. Owner: site builder. `review.md` S8.

## Re-tests

- 27 December 2026, 20:40 UTC, build B. Ran again: the 28 tests (28 passed), every sum at every level on both sizes (318 runs: the same two fail, T6), every Staying alive row (90 runs, all passed), the data check, and on the two changed pages the sideways check, the trade links, the item's sum and "I played this". No result changed.
- 20:46 UTC, build C. Ran again: every sum and every Staying alive row on both sizes, and the data check. No result changed.
- 20:48 UTC, build D (the new look). Ran again: the 28 tests (28 passed); every sum, status line and Staying alive row on both sizes, with the sideways check on every open step (318 runs: the same two fail; nothing sideways); the sideways check on the other six pages; and each failure above. Still failing on D: T6, T9, T14, T17, T18, T19, T35, T36, T38, and the tree buttons of T44. Right on D: the item page's labels. Not run again on D: the twenty random names (T12), the link check under `/why-it-works/` (T32), the ban-list sweep (T39), the keyboard count (T34), scripts off on the skill pages (T37), the trade links (T28) and "I played this" (T30): these last ran on A or B, and D changed text and styles on those pages.
- 20:50 UTC, build E. Ran again: every sum, status line and Staying alive row on both sizes with the sideways check (318 runs: the same two fail), the twenty random names on both sizes (20 of 20), the link check and the not-found page under `/why-it-works/`, the ban-list sweep (the same one hit, in the game's own words), the required sentence (11 of 11), the keyboard pass (87 stops, each with a ring), scripts off (3 levels, 36 open steps, 45 sums; 796 names), the 152 trade links, "I played this", and each failure. Still failing on E: T6, T9, T14, T17, T18, T19, T35, T36, T38, and the tree buttons of T44. Not run again on E: T1 (building would overwrite a folder others were changing), the hand checks T20 and T45 (their pages' sentences changed a little in B, C and D), and the search edges of T16 beyond two entries.
- 20:50:59 UTC, build F. Not run.
