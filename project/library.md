# The library: what it is, and where it stops

Written 31 December 2026, after the owner's yes to step 1. This page is the change's card: a role reads it with `team.md` and its own card. It is rewritten when the owner changes it, not added to as work goes.

## The problem

A visitor meets a word on a tooltip and has to leave the site to learn what it means, or what else has to do with it. So does the team: a game fact looked up elsewhere, or recalled, is how a wrong fact gets in.

## In

Things a player picks, wears or takes, each with the game's own words:

1. **Links** (step 1, built 31 December 2026): a term or a gem's tag in a tooltip opens the game's explanation, and a page lists everything that carries it.
2. **Fill it** (step 2, not started): every support gem, the skills still missing, the named passives. Two things come first in this step (the owner, 31 December 2026): a look-up command for the team, so that a game fact is quoted from the data and not recalled; and the links of step 1 made again under the stricter rule below.
3. **Runes and Kalguuran things** (step 3, not started). It waits on a way to tell a Kalguuran gem from the data: none was found on 31 December 2026, and nothing is tagged by guess.

## Out

- Plain base items, and the modifiers gear can roll. Thousands of entries that would bury the rest.
- Monsters, areas, maps and league mechanics, though the game explains them. The library is about a character.
- Our own explanations. Where the game explains nothing, the page says so and stops.
- The calculator and the strip by the tree, until the owner asks: that strip has rules of its own.

An idea that fits none of these goes to Parked in `pitches.md`.

## Rules for every step

- **A word is a link only where the game links it**: on a passive, or inside one of its own explanations. A word that is a term's own name opens that term. Where the game gives one word two meanings, it is a link only if one meaning is at least nine in ten, or it is settled by hand in `tools/terms.py` with the reason beside it.
- **Stricter on items and skills** (the owner, 31 December 2026): only passives have a record of what the game underlines, so on an item or a skill a word is a link only if the game links it to the same term every time on passives. Fewer links, and fewer wrong ones. Step 1 was built before this rule and still links at nine in ten.
- **The words are the game's, from Path of Building's data**, made by a script, never typed. The checks fail if the file names another source.
- **Every list is counted from the data.** A name is under a term because its own lines or tags say so.
- **Measured, not claimed.** `tools/terms.py --tell` holds the links against the words the game underlines on its passive tree. At step 1: 7,993 open the term the game opens, 37 a close relative (Leech for Mana Leech), 343 are words the game leaves plain there.
- **A wrong link found is a test written.** The reviewer of step 1 found one word wrong everywhere ("Corrupted") and six bare nouns wrong in places ("summon a Spirit"). Each is now a case in the site's checks and can't come back unseen.
- **A step adds a kind of entry, never a new kind of screen.** Entries use the tooltip and the list that are there.

## What could go wrong

| What could happen, and to whom | How we would notice | Answer |
|---|---|---|
| A word links to an explanation that is false for that line, and a newcomer believes it | `--tell` after each patch; a helper who has not seen the work samples the tooltips before each step lands | Shrink: a doubtful word is left plain |
| A patch changes a term and the old explanation stays up | The foot of every page dates the data; `terms.py` is run with the other steps after a patch | Shrink |
| The lists grow until the useful entries are buried | The "Out" list above; each step is shown to the owner before the next | Avoid |

## Not checked

- Tooltips of items and skills have no record of what the game underlines: only passives do. Links there were read by eye twice, by the builder and by a reviewer who had not seen the work; the second reading found what the first missed, so a third would likely find more.
- How the game itself shows a term's pop-up. Nobody on the team can open the game.
- Real phones.
