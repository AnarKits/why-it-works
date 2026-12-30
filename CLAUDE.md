# AnarKit's RespeKit (the repository is still called why-it-works): notes for Claude Code

A free public website for Path of Exile 2: start from a skill or a found item, get ordered steps with the sum behind each number. Run as a dev-team project (the `dev-team` skill). `proposed-changes.md` holds the owner's latest decisions and the order of work, and wins over `concept.md`, the older brief. `status.md` says the stage and where the earlier decision log is. `team.md` says how the team works on a change and wins over the skill where they differ; `pitches.md` holds the ideas waiting for the next one.

## The owner

Strong sense of product and of the game's economy, little coding experience. Explain in plain words, lead with the answer, keep replies short, and do the work instead of handing him steps. He wants critical pushback, not agreement. Call him "the owner" in files: this repository is public.

## Rules that hold

- **No running notes.** Don't add to `status.md` as you go. He wants one summary, when he says he has finished.
- **Nothing is built that he has not signed off.** The Concept sign-off is never skipped. Results are reported as passed, failed or not tested.
- **We are in development: no testing with real people, and no suggesting it** (the owner, 30 Dec 2026). No player tests, surveys or "ask five players", from any role or in any reply. That step comes after development. Until then: ideas that already work elsewhere, a risk assessment, and checks on the product itself. `playtest-checklist.md` waits for that later step.
- **One change at a time, inside the limits in `team.md`.** Each role answers only its own question. An idea that turns up after the owner's yes is parked in `pitches.md`.
- **No false numbers.** Every number is a Path of Building sum with the sum shown, dated by game version. Labels: theory, adds up on paper, seen working in game. Nobody on the team can play the game; only the owner or a visitor can.
- **Check it is Path of Exile 2, and current.** Game data ages fast (see `concept/README.md`, "A mistake worth remembering"). Never state a game fact from memory.
- **Sources:** Path of Building's open data (MIT) and our own sums, and any other reliable source to check them against (the owner, 30 Dec 2026). RePoE's export of the game files is read to check and never copied in: its data belongs to Grinding Gear Games. Their own developer interface gives only the passive tree for PoE2 and takes no new applications (read 30 Dec 2026).
- **Outside guides are leads, not sources** (the owner, 30 Dec 2026). A figure or claim from a guide, wiki or forum is used only once the game's own data or an official Grinding Gear Games post backs it up. Another guide repeating it does not count: many copy each other. Where nothing backs it up, it stays out. Where a guide is worth pointing to, link whoever worked it out first.
- **Jewel lines** the calculator suggests are Path of Building's. After a patch, `python3 -I tools/check-jewels.py <Path of Building's src> <mods.json>` compares them with the game's export (398 checked for 1.0, none different).
- **Our tree for a skill stands best first** (`sets.hard` in `data/calc.json` and `data/others.json`), because below level 65 the calculator opens as much of it as you have points for. After new trees: `node tools/tree-order.mjs --part 0/4 <file>` (four parts), then `--join <files>`, before the jewels below.
- **The gold line** is found by `site/static/calc/route.js`, on the page and beforehand alike. Each skill's line up to level 64 is in `data/gold-lines.json` (points in the order to take them, 30 Dec 2026). After a change of route.js, `RATE.held`, the engine or the finished trees: `node site/build.js`, then `WIW_WORK=<work folder> node tools/gold-line.mjs --part 0/3 <file>` (three parts, about an hour and a half; each picks up where it stopped, and says where a line falls below the finished tree's own order), then `--join <files>`, before the jewels below. One change is measured on eight or nine skills of different kinds before all are run again. What the search assumes is our judgement and is written at the top of route.js.
- **The jewel in each finished tree** is in `data/tree-jewels.json`, asked of the calculator itself. After new trees, gear or engine: `node site/build.js`, then `node tools/tree-jewels.mjs --part 0/4 <file>` (four parts, each picks up where it stopped), then `--join`.
- **Builds whose main skill has no page** (`data/build-starts.json`): a full tree, gear, gems and figure for each, opened by the build's card. After a change to their kit: `WIW_WORK=<work folder> python3 tools/calc/build-starts.py --tree <build>`, then `--join`, then the jewels again. What a figure leaves out goes under `no` in `content/ratings.json`; a build with a `no` keeps its letter only where players' ladder results prove it.
- **Does the advice help a stranger?** `tools/coach.mjs` makes up characters like none of ours, presses what "What to change next" offers, and notes what each row promised and did. Run it after a change to the suggestions, in parts: `node tools/coach.mjs --part 0/8 <file> 3 30,50,70`, then `--tell <files>`. "Rows that did not do what they said" must be 0.
- **A build's letter** is earned in `lacks()` in `site/templates/builds.js`: a tree with figures, and the damage counted or proof from players. No exceptions by hand.
- **Skills that work together** are in `data/combos.csv`. Change the chart, run `python3 tools/combos.py`, then `python3 tools/calc/engine/pack.py --ours`. After a patch, `python3 tools/combos.py --check <data folder>` names the rows the patch changed.
- **The practice packs** the Mapping score is tried on are in `data/foes.csv`. Change the chart, run `node tools/foes.mjs`. After new skills, trees or engine: `node tools/foes.mjs --measure` (four parts can run at once: `--measure 0/4 <file>`). After a patch, `--check <mods.json>` names the rows the patch changed.
- **Copying:** Nothing copied from guide sites. A site that refuses automated readers is not read through a go-between; a page the owner opens himself may be read, and facts are restated in our words with a link. poe.ninja: economy lists only, only through the hourly job in the Rook repository, never from a visitor's device. No automated visit to the trade site: links are pressed by a person.
- **No Grinding Gear Games art or logos.** Our own marks.
- **Private stays private:** never the owner's email or anything private in this repository. A contact address must be a mailbox of its own.
- **No spending without the owner's say.**
- **`main` is pushed to directly** (the owner's instruction, 27 Dec 2026). Do not open pull requests unless asked.

## Working here

- `concept/drawing/`: the clickable drawing (one self-contained `index.html`, built by `build.py` from `page.html`, `f_*.js` and `data.js`). `concept/sums/`: how the numbers were made. `concept/README.md` explains both.
- The sister project Rook (AnarKits/Rook, parked) publishes the orb price file this project reads.
