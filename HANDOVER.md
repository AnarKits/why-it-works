# Handover: where the work stands

Written on 31 December 2026 at the owner's request, so that a new session starts with what the last one knew. It is not a diary: it is rewritten when the owner asks or before a session ends, not added to as work goes. The rules are in `CLAUDE.md`; this file holds decisions, the state of the work and what waits.

## What the project is now

**AnarKit's RespeKit**: a build and levelling calculator for Path of Exile 2. The repository is still called `why-it-works` (the owner may rename it to `respekit` on GitHub). A cloud session works on its own branch and its work goes to `main` on the owner's yes. GitHub Pages is off until the owner releases the site. A private preview is kept as a Claude artifact titled "AnarKit's RespeKit: preview"; it is updated after each push with `tools/dev/make-preview.py` and only the files that changed.

The selling point, in the owner's words: the gold line. It must name every per-point upgrade for the skill gem you have equipped, and be right.

## The owner's decisions, in force

Design (30 December 2026 unless dated):

- A new player with nothing to paste comes first.
- The tree and the options under it mirror each other; suggestions are gold. The best few are always on, one switch shows all, another hides them.
- A build picked at level 20 gives a gold path that changes as gear changes, and shows the respec at the end.
- Unknown gear: assume the player does not know whether it is good, and guide without being pedantic or condescending.
- The danger of being killed in one hit is not shown; it quietly shifts suggestions toward staying alive.
- Advice that cannot be used yet is folded, with what is missing.
- The enemy is a boss of your level. During the campaign, assume the player is within about five levels of the area.
- Tier letters only when earned; the rest say "Still working on". Popularity counts as proof that a build works.
- The browser remembers the character; accounts come later, with an AI helper for account holders later still.
- Ascendancy points come from the Trial of the Sekhemas and the Trials of Chaos (first in Act 2, early to mid 20s; next in Act 3, mid 30s). Points per trial are not sourced: do not state them.
- Opening screen: the AK logo in the centre of the tree, page links on top, no search bar there. Class picked: the logo goes. Points light up lines and nodes, never bigger. Selectors below the tree. Ready-made builds are a second page of tier-list cards with radar graphs. Star chart with colour blend, amber and purple; a quiet background accent; the Flow page transition.
- "Show, don't tell." No wordy buttons, no clever labels, no menus of shallow options, nothing that feels machine-made. Credits live only on the credits page.
- Sources: not only Path of Building; Grinding Gear Games' developer pages and any reliable source, or our own chart. Reference material from guides only when it cross-checks against something reliable that was not copied.

The gold line (31 December 2026):

- Staying alive is weighed by how a skill fights. Ranged and spells: everything dies before it gets close, and a hit that gets through must not clear the Life bar outright. Melee, or builds that stand and reflect: must last through big hits. "It depends on its capability of clearing T15s."
- A new line is taken only where it beats the old one.
- Jewels that change what the tree can reach (Controlled Metamorphosis, From Nothing, timeless jewels and the like) are parked: "keep it in mind for now". See `project/pitches.md`.
- "Keep compiling builds, and if you discover new methods as we develop builds and research popular reasoning why these builds are good, apply that thinking to things already completed."

The tree in the hand (31 December 2026): the four changes in `CLAUDE.md`, "The tree in the hand".

How to work with the owner: plain words, the answer first, short replies, critical pushback, do the work. Walls of text overwhelm. Approval questions go in their own last paragraph. Say "created" or "updated", never "published". Never suggest testing with real players during development. The owner dislikes paying for work that was not done: keep many-agent runs for independent reviews and large builds, and do routine work in small steps that keep their results on disk.

## State of the work at commit time

- 45 builds on the Builds page, 106 skill pages, 202 gold lines (123 re-made under the survival rule and taken on 31 December).
- Checks: `tools/check.sh`. At the last full run: 300 site, 49 other, 59 browser, all passed.
- Touch was only ever simulated. Nobody has tried the site on a real phone or in the game.

## Not finished, or known to be rough

- A long passive's text can overflow the strip on desktop; moving the mouse to the strip to scroll it can cross another passive and switch to that one. What the passive is worth is the strip's first line, so that is always in view.
- "Improve my tree" on a phone still opens full screen by itself. A phone outside full screen has no search box for the tree.
- The advice lists (`ahead.js`, `passives.js`) still weigh staying alive the old way, not by the new survival rule.
- Lines stop at level 64. Nothing is measured against T15 maps.
- The jewel in each finished tree (`data/tree-jewels.json`) was not re-run for the two newest builds (Lightning Arrow Deadeye, Tempest Flurry Invoker).
- The unique finder (1 January 2027) sets each unique against a good rare, names at most three, one a slot, and counts each with the ones before it on. It finds sets one piece at a time, so a pair where neither piece does anything alone is still missed. Where most slots already hold uniques, the few free ones are assumed to carry all the Life and Resistances, more than one real piece can, so a unique there may be turned down too readily. It does not know prices, and it does not search the passives again around what it found.
- Links on item and skill tooltips rest on reading, not on a record of the game's: two reviewers found seventeen kinds wrong after the builder had read them all (`project/library.md`, "Not checked", lists what is left open).
- Browser tests take 15 to 20 minutes; sharing one warmed-up page between tests could halve that.
- Formula steps not yet built: reach equal to the points left, a pair test, a shortcut pre-sort, named walks, wording rules as named situations, confidence as counts.

## Asked for next (the owner, 31 December 2026)

1. **A full library with in-game style tags**, so that neither a visitor nor Claude has to look outside it for core facts. Its plan, limits and rules are in `project/library.md`. Step 1 of 3 is built (31 December 2026): terms and gem tags in the game's own words open the game's explanation, and each term has a page of everything that names it. The explanations are made from Path of Building by `tools/terms.py`; the copy from RePoE is gone. Step 2 has the owner's yes and is begun: the look-up command is built (`node tools/lookup.js`), and a second review that read every linked word is put right. Its filling is large, so each part is shown to the owner first. The support gems are in (580, on `supports.html`, checked against RePoE, poe2db.tw, official patch notes and the currency exchange on 1 January 2027; 78 that can no longer be got are left out; what a third review could not settle is in `project/library.md`, "Not checked"). Still to fill: 298 skills Path of Building has that no gem menu shows (sorted on 1 January 2027 by where a character gets each, in `concept/lists/skills-not-gems.json`; which groups go in is the owner's to say), Bind Spectre (in the game's menu, not in Path of Building), 1,319 notables and 223 ascendancy passives. The 38 keystones are in (1 January 2027, built overnight on the owner's word to keep going with improvements: each has a page of its own with the game's words, found by search; on the session's branch, not yet shown to the owner or put on `main`). Step 3 (runes, Kalguuran things) needs the owner's yes. Not linked yet: the calculator and the strip by the tree. **1 January 2027, evening:** Bind Spectre is in (from poe2db.tw, on the owner's word), and the twenty Spectres guides name are on the Spectres page and found by name (`content/spectres-named.json`; limits in `project/library.md`). Two builds were added the same evening, 44 now: Shield Wall Smith of Kitava and Infernal Step Knight; what was looked at and not made is at the end of `project/pitches.md`.
2. Housekeeping first, to work more cheaply: done in part (tools in `tools/dev/`, `tools/check.sh`, a shorter `CLAUDE.md`, this file, the team's documents moved to `project/`). Still open: renaming the repository; renaming the `WIW_` names inside the code (137 files, no gain a visitor sees: last, or not at all).

## Waiting on the owner

- On a phone, "What it comes to", "What to change next" and the list of passives taken still sit between the tree and the gems. Where should they go?
- The owner's Shadow: what level, and Assassin or Infiltrator? (For the Viper Strike build they are playing.)
- Whether to rename the repository to `respekit`.
- Older: "Molten Shield" was most likely Magma Barrier; Gemling Legionnaire's extra skill slots (9 base, up to 13 and 16) are asked for and not built.

## Ideas for builds

Looked at and not made: Furious Slam Shaman, Unearth Blood Mage. Suggested instead: a Thunderstorm or Sunder Shaman. Counts behind this are in `project/pitches.md`.

## Pitfalls met, so they are not met twice

- `python3 tools/rate-inputs.py` breaks the site build. Change `content/ratings.json` and copy only its `builds` part into `data/ratings.json`.
- A gem cannot be in a kit before its tier's level: use `"arrive"`.
- The work folder (Path of Building and LuaJIT, about 1 GB) is rebuilt with `tools/setup-work.sh <folder>`; `WIW_WORK` must name it. The cloud environment "AnarKit projects" (made 31 December 2026) builds it at the start of a session as `respekit-work` beside the repository: `export WIW_WORK=$(cd .. && pwd)/respekit-work`. Not yet seen working in a fresh session.
- `data/sums/comet.json` as committed differs from what `tools/sums/run.sh comet` writes today (same Path of Building commit); the cause was not looked into.
- Re-making all gold lines takes more than two hours in three parts; each part picks up where it stopped.
- A panel in the calculator that is under a press is drawn a moment after the finger lifts (`paint` in `calc.js`). A browser test that reads the panel straight after a click fails now and then on a busy machine: wait for what the press brings first.
- A change is not done until the tester, the cold reader and the reviewer have each looked (`project/team.md`). On step 1 of the library that look found a wrong explanation on every press of one word, and a card that stayed over the list on a phone. Both had passed every check.
- One browser run at a time: the machine has four cores, and it restarted once under a batch of browser scripts.
- A site that refuses automated readers is not read through a go-between.
