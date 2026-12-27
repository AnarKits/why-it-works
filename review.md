# Review

## Header

- **Date.** 27 December 2026, 20:27 to 20:56 UTC. Polish and release.
- **Independent.** Yes. I built none of this and read none of the builders' explanations, `status.md` or `issue-board.md`. I worked from `concept.md`, the planning files named in my brief and the finished work.
- **What I reviewed.** `docs/` (what ships), `site/`, `data/`, `content/`, `tools/README.md`, `.github/ISSUE_TEMPLATE/`, `README.md`, `release-guide.md`, against `concept.md`, `feel-guide.md`, `glossary.md`, `writing.md`, `screens.md`, `build-plan.md` and `research.md`.
- **What I ran.** The page maker and its 28 tests. Every page in Chromium at a phone size (360 wide, touch) and a PC size: every level tab, every step, every Staying alive row, the search, twenty random names, both item pages, "I played this", the keyboard alone, scripts off, and the folder served under `/why-it-works/` with a not-found page. Every sum on every skill page redone from the figures on the screen. Every trade link decoded here, none pressed. Full results: `test-report.md`.
- **What I only read.** `tools/` (Path of Building is not set up here), the two GitHub forms, the three guides, `screens.md` (searched, not read end to end: it is 112,000 characters).
- **The first pass ran on a moving build.** `docs/` was rebuilt at least six times during it; the last build tested then was the one `test-report.md` calls E (20:48:09 UTC).
- **Re-check, 21:07 to 21:25 UTC, on the frozen build, commit `789f722`.** Nothing changed under it. I ran the whole test pass again (45 passed, 1 failed and accepted, 10 not tested), checked each owner's fix on the page, and looked at what is new. Each finding below now reads **fixed (re-checked)**, **not fixed** or **accepted as a known issue**. Still independent: I read the owners' one-line answers, not how they built the fixes.
- **Last look, 21:18 to 21:24 UTC, on commit `410ccd5`, the build that ships.** Two changes landed after the re-check: a base shown beside unique items that share a name (N5), and a tab icon. I built it clean (equal to `docs/`, 25 files), ran its 36 tests (all pass) and every sum again (318 runs, none wrong), and compared every built file with `789f722`: nothing differs but those two changes. `test-report.md` now reads 47 passed, 1 failed and accepted, 10 not tested. The icon is the site's own mark, a plain diamond, with nothing from the game.

## Asked for against built

**In version one**

| Line | Mark | Note |
| --- | --- | --- |
| 1. Five skill pages | present | Comet 12 steps, the other four 10 or 11, each with adds, costs and damage. The four say "Lightly reviewed"; Comet does not |
| 2. The promise | present | Every step and both Staying alive targets carry a sum, a label, a date and a version. Every sum now redoes to within 1 in 100. No label is "Seen working in game": nobody has played |
| 3. Staying alive | present | Two targets, three sums; "four hits" is labelled a judgement |
| 4. Level tabs | present | 41, 52, 65 |
| 5. Two item pages | present | Doedre's Tenure with a sum; The Hallowed Monarch as Theory with no sum, and says why |
| 6. Tree, wording, gear | present | The tree is a still drawing with no zoom and no step picker; the planning files now say so (S4). Its named passives open their wording. A tapped name shows the game's words. Ten gear rows on each skill page |
| 7. Trade links | present | 152 links of the right form. None pressed by anyone on the team |
| 8. Search | present | 797 names (290 skills, 507 unique items), each opening to its own wording, and 33 support gems and passives that are steps on worked pages |
| 9. "I played this" | present | On every step and both item pages; the filled GitHub link and "Copy this report" both work here |

**Success checks**

| Check | Mark | From |
| --- | --- | --- |
| 1. A step opens to a sum, version, date and label; the sum redoes to 1 in 100 | passed | 159 of 159 sums at both sizes on the frozen build (T3 to T7) |
| 2. A newcomer names the next step in three minutes on a phone | not tested | Needs a person (checklist step 11) |
| 3. Twenty random names are found and show a worked page or the game's wording | passed | 20 of 20 (T12); by list, all 797 show their own wording (T14) |
| 4. Phone and PC: every line works, no sign-in, nothing sideways, nothing paid | passed at both sizes in Chromium; not tested on a real phone or Windows | T24, T26, T27; T25 |
| 5. A newcomer says keep or sell for Doedre's Tenure in a minute | not tested | Needs a person (checklist step 8). The answer is the first heading on the page |
| 6. Either Staying alive target opens its sum | passed | T10 |

**The Signature shows.** One name goes in and an ordered road comes out, each step with a sum that can be keyed through. The sum is the best thing on the site.

**Built without being asked for.** Two things. First, from build E the search also finds a support gem or a passive that is a step on a worked page ("Elemental Penetration. Support gem. Step 3 on Comet's page"). `glossary.md` and `screens.md` 2.1 record it as added on 27 December. At the re-check it works at both sizes (33 names, 45 rows; T52). It helps the reader the concept describes; the owner should hear of it, and the product lead should see that `concept.md` line 8 names it (not re-read at the re-check). Second, "Ask for this one on GitHub" on every name that is not worked out, with its own form (`ask.yml`). `concept.md` asks only that such a name says "not worked out yet" and shows its wording. Small and in keeping; the owner decides whether it stays. Also the panels "If yours isn't working" and "How it plays", and the page "How we work it out": these serve lines 1 and 2 and I count them as part of those.

**Nothing from Out of version one was built.** No sign-in, comments, item prices, best-build lists, settings or remembered level (nothing is stored on the device).

## Findings

### Must-fix

**M1. Three names showed another thing's wording under "The game's own words".** Status: **fixed (re-checked)** on `789f722`. By list, each of the 797 wording entries has its own name, kind and base. Watched: Briarpatch the boots (Laced Boots, five lines of their own), Idle Hands the bracers, and Grand Spectrum as Ruby, Emerald and Sapphire, each with its own line. The dropped third Grand Spectrum is back (797 names). What follows is the finding as first written.
- Place: `data/names-words.json`, entries `briarpatch`, `grand-spectrum-unique`, `idle-hands`; made by `tools/make-pages.py`. Shows on `name.html#briarpatch`, `#grand-spectrum-unique`, `#idle-hands`.
- Wrong: the unique boots Briarpatch show the skill Briarpatch's line, under the heading "Unique item. Laced Boots". Grand Spectrum (Emerald) shows the Ruby's line. The bracers Idle Hands show a skill's line. The card's foot says "The game's own words".
- Backing: checked fact. Watched on the page for Briarpatch; compared by list for all 796 (kind and base of each wording entry against `data/names.json`): these three differ. Build A; the files have not changed since.
- Why must-fix: it fails success check 3 for those names, and it is a false statement of what the game says, on the one card the site promises never to reword.
- Fix: in `make-pages.py`, look the wording up by the thing's own record (its kind and base as well as its name), not by name alone. Add a test that every wording entry's kind and base equal the name's. Check whether a third Grand Spectrum is missing from the 506.
- Owner: data builder.

**M2. Small figures are rounded to whole numbers, so two sums miss the 1 in 100 and six "adds" disagree with the figures beside them.** Status: **fixed (re-checked)** on `789f722`. Boneshatter at level 41, steps 1 and 2, now read 28.6 in the row, the heading and the sum, and the sum keys to 28.6. All 159 sums pass at both sizes; all "adds" agree with the figures shown; the site's tests now compare each sum as shown. What follows is the finding as first written.
- Place: Boneshatter, level 41, steps 1 and 2 (`data/pages/boneshatter.json`; shown by `site/templates/skill.js`). "adds" on Boneshatter 41 steps 3 and 5, Comet 41 step 2, Ice Strike 41 step 2, Lightning Arrow 41 step 2, Lightning Spear 52 step 2.
- Wrong: `242 × 1.00 × 1.00 × 0.25 × 1.028 × 0.56 ÷ 1.25 × 1.027` gives 28.6; the page says 29. That is 1.3 in 100. "adds +47%" sits beside 29 and 42, which is +45%.
- Backing: checked fact. Watched on builds A, B and C at both sizes; the data's own unrounded figure is 28.6. `make-pages.py` checks the sum against the unrounded figure, so it does not stop.
- Why must-fix: success check 1, by the letter. It is the smallest must-fix here: the reader's 28.6 rounds to the 29 shown. The owner may prefer to accept it.
- Fix: show any damage figure under 100 to one decimal place (28.6, 42.0) in the row, the heading, the sum and the bar at the foot, and make the page maker's check compare the keyed sum with the figure as shown.
- Owner: data builder, with the site builder for the display.

### Should-fix

**S1. On the home page, Enter does not open the match.** Status: **fixed (re-checked)**. "comet" and Enter opens Comet; "light" and Enter opens the first row shown; with no match it stays. The guide's step 5 now reads true.
- Place: `site/static/app.js`, home search; `release-guide.md`, Setup and run, step 5.
- Wrong: type `comet`, press Enter: the page stays, narrowed to Comet. `screens.md` says "One match: that row alone; Enter opens it", and the guide's first thing to try says "type `comet`, press Enter, then press step 7".
- Backing: checked fact. Watched at both sizes, build A.
- Fix: on Enter, open the first row shown. Until then the guide's step 5 should read "type `comet`, press Comet in the list, then press row 7".
- Owner: site builder; producer for the guide.

**S2. The search puts a worked page above an exact match.** Status: **fixed (re-checked)**. "arc" lists Arc first and Enter opens Arc; "spear" lists the names that start with it before Lightning Spear; "ice" still opens Ice Strike.
- Place: the ordering rule in `screens.md` 2.1; built in `site/static/app.js`.
- Wrong: on any page but the home page, type `arc` and press Enter: The Hallowed Monarch opens, because "Monarch" holds "arc" and worked names come first. A player who types the name of their skill lands on a helmet.
- Backing: checked fact. Watched, build A. The build follows the rule, so the rule is the fault.
- Fix: order by match first, then by worked: a name equal to the text, then names that start with it, then names with a word that starts with it, then the rest. Worked names first only inside each group.
- Owner: UI designer for the rule, site builder to build it.

**S3. The item page used three labels the glossary retired.** Status: fixed and re-checked.
- Place: `site/templates/item.js`; showed on `docs/doedres-tenure.html`.
- Wrong on builds A to C: "The sum behind it", "without it: ×2.54, now better", "was 2,688 without it", where `writing.md` 3.21, 3.22 and 3.24 give other words.
- Backing: checked fact. Compared the glossary by list against the built pages.
- Re-check: its owner changed it while I was reviewing. On builds D and E the page reads "The sum behind what it adds", "this item: was ×2.54, now better" and "was 2,688 without this item", and its sum still gives the number shown.
- Owner: site builder.

**S4. The planning files describe a tree and a button that were not built.** Status: **fixed (re-checked)**, in the documents. `screens.md` 2.13 is headed "CUT from version one" and its tree notes begin "Cut from version one (27 December 2026)"; `glossary.md`'s tree row marks the five buttons cut and says what is built. The sketches in `screens.md` still draw the cut buttons, under those notes.
- Place: `glossary.md`, row *tree* ("Zoom in", "Zoom out", "Whole path", "Step before", "Step after"); `screens.md`, the tree section and every mention of "I have this" (2.13 and six other places), which the glossary retired on 27 December.
- Wrong: none of the five tree buttons is in `site/` or `docs/`. A later builder working from these files would build to a design that was cut.
- Backing: checked fact. Searched `docs/comet.html`, `docs/assets/app.js` and `site/templates/tree.js`: no occurrence.
- Fix: mark the five buttons and "I have this" as cut from version one in both files, with the date.
- Owner: writer (`glossary.md`), UI designer (`screens.md`).

**S5. With scripts off, 790 of the 797 names cannot be read.** Status: **accepted as a known issue** by the producer, as a limit of version one. Not fixed in the build: the page still says "With scripts off, this page can’t show a name. Every name is on the home page." `screens.md` ("Without script") and `release-guide.md` ("Known limits of version one") now say so. The owner should see it in that list.
- Place: `docs/name.html`.
- Wrong: it says "With scripts off, this page can't show a name." `screens.md` says "Without script: every page still shows its content", and the home page says each name "still opens to the game's own words for it". Every other page reads well with scripts off.
- Backing: checked fact. Watched, build A.
- Fix: either write the wording cards into plain pages (one a letter) that the home page's links fall back to, or say in `screens.md` and on the home page that the wording needs scripts.
- Owner: site builder; UI designer if the second.

**S6. The keyboard loses its place in two spots.** Status: **fixed (re-checked)**. With a card open, Tab reaches "Close" and stays in the card, and Escape or "Close" returns the focus to the name. "Show it on the tree" moves the focus to the heading "The passive tree", on screen and ringed.
- Place: `site/static/app.js`, the wording card and "Show it on the tree".
- Wrong: with a card open, Tab jumps to the top of the page and never reaches "Close" (Escape does close it and returns the focus). After "Show it on the tree" the focus stays on the link, now off the screen, so the next Tab scrolls back up.
- Backing: checked fact, watched, build A. Craft principle for the fix: focus follows what the press opened.
- Fix: put "Close" after the card's lines in the tab order and keep Tab inside the card while it is open; move the focus to the tree panel's heading.
- Owner: site builder.

**S7. `release-guide.md` had two empty sections.** Status: fixed and re-checked.
- Was: "What was built" and "Placeholders and known issues" both read "FILLED AT THE CHECKPOINT" at 20:27 UTC.
- Re-check: the producer filled both a minute later. Read again at 20:53: they are complete and agree with what I found (nothing played, no trade link pressed, the tree cannot be zoomed, Boneshatter's "Not explained" line).
- At the re-check: step 5 of Setup and run is true on the frozen build, and S5 is in the known limits. The `snapshots/` folder the guide names is still not in the project (checked fact, 21:14 UTC): the producer makes it after this re-check, from this build.
- Owner: producer.

**S8. A very long search entry makes the phone page scroll sideways.** Status: **fixed (re-checked)**. The box takes 60 letters, a 3,000-letter `?q=` is cut to 60, and the page stays 360 wide.
- Place: the "No skill or unique item is called …" line on `docs/index.html`.
- Wrong: 3,000 letters with no space make the page 19,800 wide.
- Backing: checked fact, watched at 360 wide, build A.
- Fix: let that line break anywhere, and cap the search box at about 60 letters.
- Owner: site builder.

**S9. `feel-guide.md` and the build now say opposite things about the look.** Status: **fixed (re-checked)**, in the document. `feel-guide.md` now carries "Changed in Polish, 27 December 2026", describes the warm near-black with bronze rules, and allows the serif "on the wording card and the page's own name". Whether the warm look stays is the owner's to accept or reverse at the checkpoint.
- Place: `feel-guide.md`, Look ("Blue-black slate panels, not neutral charcoal"; the serif "only on the wording card") and Ban list ("A serif anywhere but the wording card"). Against `screens.md`, the note "Changed in Polish, 27 December 2026", and builds D to F.
- Wrong: since build D the surfaces are a warm near-black with bronze rules, and the name at the top of a skill, item or name page is set in the serif's small capitals. `screens.md` records why. The feel guide, which every job that makes something visible must follow, still forbids both, and its Look is the owner's to overturn.
- Backing: checked fact. Read both files at 20:52 UTC; measured on build D (`--bg` is `#11100e`; the h1 is Alegreya SC).
- Fix: bring Look and the ban-list line into step with `screens.md` ("a serif only on the wording card and the page's own name"), and put the change to the owner at the checkpoint as his to accept or reverse. Taste, separately: I think the warm look is the better one. It sits with the wording card and no longer reads as a developer's dashboard.
- Owner: writer for `feel-guide.md`; producer to take it to the owner.

### Minor

**N1. "Three small passives" beside a list of six.** Comet, step 7: the sentence says "three small passives on the way"; "On the way" lists six (2 Elemental Damage, 3 Strength, 1 Spell Damage) and the tree says "6 small passives". Checked fact, read on the page. Fix: "three of the six small passives on the way add damage". Owner: data builder. **Fixed (re-checked)**: step 7 reads "the three small passives on the way that add damage. The three Strength ones are only the road."; step 9 reads "the three Spell Damage passives on the way".

**N2. "The small number … is what your calculator shows" is not quite so.** The running totals come from unrounded figures: Comet 65, step 7, shows 2,416 after ×2.57 where a calculator shows 2,418. Checked fact. Fix: work the running totals from the figures shown. Owner: data builder. **Fixed (re-checked)**: Comet 65, step 7, now shows 2,418 after ×2.57.

**N3. Small links on a phone.** The status links are 17 high, and the eight skill names on The Hallowed Monarch are 19 high, one under another. Craft principle: a thing to tap wants about 24 or more. Fix: more height on links that stand in a list. Owner: site builder. **Fixed (re-checked)**: at 360 wide no link or button on nine pages, or on the served not-found page, is under 24 high.

**N4. A sum with a "Not explained" link is still labelled "Adds up on paper".** Boneshatter carries ×1.02 to ×1.04 on every step, named and never hidden, and "How we work it out" allows it. Taste: I would label a sum we cannot fully explain "Theory" until the link is named. The owner decides. Owner: product lead, writer. **Not fixed**: not changed, held for the owner as a matter of taste.

**N5. New at the re-check: the three Grand Spectrums read the same in every list.** On the home page and in the search list each row is "Grand Spectrum", "Unique item", with nothing to say which is the Ruby, the Emerald or the Sapphire until it is opened. Checked fact: watched at both sizes on `789f722`. Each row does open its own page, which names its base. Fix: show the base beside a name that another name shares ("Grand Spectrum, Ruby"). Owner: site builder. **Fixed (re-checked)** on `410ccd5`: the home page's list and the search list on every page read "Grand Spectrum, Ruby", "Grand Spectrum, Emerald" and "Grand Spectrum, Sapphire" at both sizes and with scripts off; each row opens its own page; no other row changed.

**N6. New at the last look: typing a base finds nothing.** Type `ruby`, or `grand spectrum ruby` as the row now reads: "No skill or unique item is called “Grand Spectrum Ruby”." Checked fact: watched at both sizes on `410ccd5`. The line is true (the item's name is Grand Spectrum) and the builder kept matching on the name on purpose; typing `grand spectrum` finds all three. Craft principle: what a list shows should be findable as typed. Fix, for a later version: when a name is shared, match its base too. Owner: UI designer for the rule, site builder. Not fixed; small enough to leave.

**N7. New at the last look: on a phone the search list breaks two of the three rows.** At 360 wide "Grand Spectrum, Ruby" sits on one line and the other two break after the comma ("Grand Spectrum," then "Emerald"), so the rows are 49, 71 and 70 high where every other row is 44. Checked fact: measured and seen in a screenshot on `410ccd5`. The home page's own list and the PC size are even. Taste for the fix: put the base on the kind line, as the name's own page does ("Unique item. Emerald"). Owner: site builder. Not fixed; a matter of look, nothing is cut off.

### Does it read as hand-made or machine-made?

- **Hand-made:** the sum (a tape of boxes with the changed ones lit, a running total, "was ×1.00, now better"); the status line under every number; "If yours isn't working"; the Comet page's sentences, each with its own catch; "Skills that waste it" on the item pages; the plain way the site says what it does not know. No ban-list word or mark is in our own text anywhere (searched).
- **The look.** I reviewed the first look (blue-black slate) in full and the new one (warm near-black, from build D) from four screenshots and the sums pass. Both read as a tool: dense rows, numbers in columns, four marks, one lit thing. The new one is less like other dark dashboards (S9).
- **Stamped:** the gear panel on the four lightly reviewed pages (five rows reading "Life and Resistances", the same search each); the home page below "Worked out", which is a 789-name index; "How we work it out", the one page that reads as a document and not a tool.
- **One pattern on the ban list, kept for a reason:** the bar fixed to the foot of the phone screen is four numbers over small captions. It is a live reading and I would keep it. Taste.

## Not checked

- **Whether any number is true in the game.** Nobody can play here.
- **Whether the figures are Path of Building's.** Its set-up is not on this machine. I checked each sum against the figure the data carries, not the figure against Path of Building.
- **Game facts in sentences that the page data does not carry:** "You get it at level 41" for Comet; "Living Bomb's can be collected from any distance"; the staff line reading "more Spell Damage"; The Hallowed Monarch's figures at skill levels 1, 14 and 20. Each needs Path of Building's data or the game.
- **Trade links pressed, the trade site's meaning for each stat number, GitHub's forms and labels, the public address.** Nothing automated may visit them; they are on the checklist.
- **The four lightly reviewed pages' sentences against their data.** I checked Comet's twelve steps by hand and the other four by sum only.
- **`screens.md` end to end.** Searched for what I needed; sizes and spacing were not compared with the build.
- **A real phone, Windows, a screen reader.** The read-out text is in the pages; nobody listened to it.
- **At the last look (`410ccd5`):** only the build, its tests, the sums, the file-by-file comparison and the two changes were run. Everything else stands on `789f722` by that comparison. The tab icon was not seen in a real browser's tab.
- **At the re-check, not run again on the frozen build:** the "Copy this report" button, the whole glossary against the pages by list, and ten of Comet's twelve sentences against their figures. Each last passed on an earlier build.
- **The new search for steps:** tried with four entries at both sizes. A passive that is named in a step but is not itself a step (Raw Power) is not found, and the page says "No skill or unique item is called “raw power”", which is true.
- **The changed public text** (the home page's two lines, the item pages' sum words, "How we work it out") was read once and swept for the ban list. It was not compared line by line with `writing.md`.
