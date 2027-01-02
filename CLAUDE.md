# AnarKit's RespeKit (the repository is still called why-it-works): notes for Claude Code

A free public website for Path of Exile 2: start from a skill or a found item, get ordered steps with the sum behind each number. Run as a dev-team project (the `dev-team` skill). `project/proposed-changes.md` holds the owner's latest decisions and the order of work, and wins over `project/concept.md`, the older brief. `project/status.md` says the stage and where the earlier decision log is. `project/team.md` says how the team works on a change and wins over the skill where they differ: its last step, a look each by the tester, the cold reader and the reviewer, is not skipped (it was once, on 31 Dec 2026); `project/pitches.md` holds the ideas waiting for the next one.

The team's documents are in `project/` (moved there on 31 Dec 2026; inside them, a bare file name means a file beside it, and a path such as `concept/…` starts at the repository's root). `HANDOVER.md` says where the work stands and what waits on the owner: read it at the start of a session.

## The mission (the owner, 2 January 2027)

Do not ask for it again, and judge every idea by it. **The easiest Path of Exile 2 calculator there is**: what Path of Building can work out, without its confusing screens. In this order:

1. **The gold line is the heart**: what to change next on the build in hand, and the calculated gain. It must be right.
2. **The calculator is no hassle to use.**
3. **The builds page is templates**: enough to get a build online and feel comfortable, above all at a new league or after patch notes, on the way to an endgame where players farm what they enjoy.
   The pages teach how passives, skills, items and odd mechanics work together, so a player can make a build of their own instead of copying one everybody else is buying for.
   **Combos** (the owner's name for it: short): a player names a skill or an item they have, or want to have, and the calculator finds what compounds with it (unique and gem; notable, ascendancy passive and a unique's skill; any set of effects). The gold line does this quietly, even when they typed in little.
4. **Trade links** to the upgrades it names, and help setting up a live search for gear nobody is selling yet.
5. **Then light maintenance only.**

How many people play a build matters little to the owner: never let counts, permissions or another site hold the work up. Work round a closed door with our own sums, say so in a line, and carry on.

## The owner

Strong sense of product and of the game's economy, little coding experience. Explain in plain words, lead with the answer, keep replies short, and do the work instead of handing him steps. He wants critical pushback, not agreement. Call him "the owner" in files: this repository is public.

## Rules that hold

- **No running notes.** Don't add to `project/status.md` as you go. He wants one summary, when he says he has finished.
- **Nothing is built that he has not signed off.** The Concept sign-off is never skipped. Results are reported as passed, failed or not tested.
- **We are in development: no testing with real people, and no suggesting it** (the owner, 30 Dec 2026). No player tests, surveys or "ask five players", from any role or in any reply. That step comes after development. Until then: ideas that already work elsewhere, a risk assessment, and checks on the product itself. `project/playtest-checklist.md` waits for that later step.
- **One change at a time, inside the limits in `project/team.md`.** Each role answers only its own question. An idea that turns up after the owner's yes is parked in `project/pitches.md`.
- **No false numbers.** Every number is a Path of Building sum with the sum shown, dated by game version. Labels: theory, adds up on paper, seen working in game. Nobody on the team can play the game; only the owner or a visitor can.
- **Say what went beyond the yes** (the owner, 31 Dec 2026). A reply about a finished change ends with a line "Beyond what you approved:", naming each thing or saying "nothing".
- **Check it is Path of Exile 2, and current.** Game data ages fast (see `concept/README.md`, "A mistake worth remembering"). Never state a game fact from memory: `node tools/lookup.js <name or term>` prints what the library holds in the game's own words, and says so when it holds nothing.
- **Sources:** Path of Building's open data (MIT) and our own sums, and any other reliable source to check them against (the owner, 30 Dec 2026). RePoE's export of the game files is read to check and never copied in: its data belongs to Grinding Gear Games. Their own developer interface gives only the passive tree for PoE2 and takes no new applications (read 30 Dec 2026).
- **Outside guides are leads, not sources** (the owner, 30 Dec 2026). A figure or claim from a guide, wiki or forum is used only once the game's own data or an official Grinding Gear Games post backs it up. Another guide repeating it does not count: many copy each other. Where nothing backs it up, it stays out. Where a guide is worth pointing to, link whoever worked it out first.
- **A new gold line is only ever taken where it beats the old one**, and a change to the search that lowers `--prove` does not go in. How good the search is, is measured, not claimed. Staying alive is weighed by how you fight (the owner, 31 Dec 2026): melee must last through big hits, everything else needs a hit that gets through not to kill outright.
- **The tree in the hand** (the owner, 31 Dec 2026): a press on a passive takes it with the way to it, a press on one of yours gives it back; there is no menu. What a passive does is said in the strip `#c-node`, which is always there and never changes size. Nothing at the tree or above it may move when the tree is pointed at, pressed or searched (`site/checks/page.test.js` measures it). One finger drags the tree, the page scrolls from the margin on its right; the wheel zooms once the pointer has moved onto the tree. Far out, where a finger cannot aim, a tap only shows the passive. Under the tree: gems, gear, then the late things folded, then Start a new build and one line of small print.
- **The library** (the game's words for skills, items and passives, and its terms linked to each other) has its limits in `project/library.md`: read it before adding an entry or a link. A word is a link only where the game itself links it, and where the game explains nothing we say so and add no explanation of our own.
- **A build's letter** is earned in `lacks()` in `site/templates/builds.js`: a tree with figures, and the damage counted or proof from players. An A also needs backing beyond our own reading: players, the ladder, or a sum that holds all of the main skill's damage (the owner, 2 January 2027; `alone` in `buildscore.js`). No exceptions by hand.
- **What to run again after a change** (gold lines, jewels, trees, builds, combos, practice packs, the coach) is in `tools/README.md`, "After a change". Read that section before touching any of them.
- **Checks:** `tools/check.sh` runs all three kinds (site, other, browser) in small pieces and keeps each result on disk; `tools/check.sh again` re-runs only the browser tests that have not passed. Everything must pass before a push.
- **Other sites may be read to check** (the owner, 1 January 2027: "Do whatever reflects the most accurate game data"). poe2db.tw answers a plain reader and was read that day; what it says is held against the game's data before it is used, and nothing of it is copied in, with one exception (the owner, 1 January 2027: "Add it from what you can find online"): a gem the game has and Path of Building does not yet hold (three support gems, and Bind Spectre on his word the same day) is worded from poe2db.tw in `content/gems-added.json`, says so on its card, and comes out when Path of Building holds it.
- **Research:** any site may be read for research (the owner, 1 January 2027: "Im not barring you from looking at any sites"). A site that answers with a refusal is left alone. What a guide says is still a lead, held against the game's own data before it is used.
- **Copying:** Nothing copied from guide sites. A site that refuses automated readers is not read through a go-between; a page the owner opens himself may be read, and facts are restated in our words with a link. poe.ninja: economy lists only, only through the hourly job in the Rook repository, never from a visitor's device. No automated visit to the trade site: links are pressed by a person.
- **No Grinding Gear Games art or logos.** Our own marks.
- **Private stays private:** never the owner's email or anything private in this repository. A contact address must be a mailbox of its own.
- **No spending without the owner's say.**
- **`main` is pushed to directly, on the owner's yes** (27 Dec 2026; made plain 31 Dec 2026). A cloud session works on its own branch, passes every check there, and its work goes to `main` when the owner says so. Do not open pull requests unless asked.

## Working here

- `concept/drawing/`: the clickable drawing (one self-contained `index.html`, built by `build.py` from `page.html`, `f_*.js` and `data.js`). `concept/sums/`: how the numbers were made. `concept/README.md` explains both.
- The sister project Rook (AnarKits/Rook, parked) publishes the orb price file this project reads.
