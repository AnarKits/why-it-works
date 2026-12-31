# The library: what it is, and where it stops

Written 31 December 2026, after the owner's yes to step 1. This page is the change's card: a role reads it with `team.md` and its own card. It is rewritten when the owner changes it, not added to as work goes.

## The problem

A visitor meets a word on a tooltip and has to leave the site to learn what it means, or what else has to do with it. So does the team: a game fact looked up elsewhere, or recalled, is how a wrong fact gets in.

## In

Things a player picks, wears or takes, each with the game's own words:

1. **Links** (step 1, built 31 December 2026): a term or a gem's tag in a tooltip opens the game's explanation, and a page lists everything that carries it.
2. **Fill it** (step 2; the support gems built 31 December 2026, the rest not started): every support gem, the skills still missing, the named passives. The support gems have a list of their own (`supports.html`), browsed by the game's tags, and their words are fetched only when one is opened. The look-up command for the team came first (`tools/lookup.js`, built 31 December 2026), so that a game fact is quoted from the data and not recalled.
3. **Runes and Kalguuran things** (step 3, not started). It waits on a way to tell a Kalguuran gem from the data: none was found on 31 December 2026, and nothing is tagged by guess.

## Out

- Plain base items, and the modifiers gear can roll. Thousands of entries that would bury the rest.
- Monsters, areas, maps and league mechanics, though the game explains them. The library is about a character.
- Our own explanations. Where the game explains nothing, the page says so and stops.
- The calculator and the strip by the tree, until the owner asks: that strip has rules of its own.

An idea that fits none of these goes to Parked in `pitches.md`.

## Rules for every step

- **A word is a link only where the game links it**: on a passive, or inside one of its own explanations. A word that is a term's own name opens that term. Where the game gives one word two meanings, it is a link only if one meaning is at least nine in ten, or it is settled by hand in `tools/terms.py` with the reason beside it.
- **Why each word is a link is kept beside it** (`how` in `content/terms.json`): every passive agrees, nine in ten do, settled by hand, a term's own name, or only inside an explanation. A rule to link only where every passive agrees was tried on 31 December 2026 and dropped: it would have taken out 1,400 links that are right (Armour, Energy Shield, Hits) and kept five of the seven the reviewer found wrong, since "Spirit" and "Shield" are words every passive agrees on. A word goes wrong when a skill uses it for a thing of its own, and only reading finds that.
- **The words are the game's, from Path of Building's data**, made by a script, never typed. The checks fail if the file names another source.
- **Every list is counted from the data.** A name is under a term because its own lines or tags say so.
- **Measured, not claimed.** `tools/terms.py --tell` holds the links against the words the game underlines on its passive tree. After both reviews: 7,987 open the term the game opens, 38 a close relative (Leech for Mana Leech), 328 are words the game leaves plain there.
- **A wrong link found is a test written.** The reviewer of step 1 found one word wrong everywhere ("Corrupted") and six bare nouns wrong in places ("summon a Spirit"). Each is now a case in the site's checks and can't come back unseen. A second reviewer then read every linked word, all 431 pairs, and found ten more kinds: "Fire" as the verb on 22 skills, "Consume" explained as something done to enemies where the player's own charges were meant (the word is no longer a link), and names cut up ("Riven Armour"). Those are cases in the checks too.
- **A step adds a kind of entry, never a new kind of screen.** Entries use the tooltip and the list that are there.

## What could go wrong

| What could happen, and to whom | How we would notice | Answer |
|---|---|---|
| A word links to an explanation that is false for that line, and a newcomer believes it | `--tell` after each patch; a helper who has not seen the work samples the tooltips before each step lands | Shrink: a doubtful word is left plain |
| A patch changes a term and the old explanation stays up | The foot of every page dates the data; `terms.py` is run with the other steps after a patch | Shrink |
| The lists grow until the useful entries are buried | The "Out" list above; each step is shown to the owner before the next | Avoid |

## Not checked

- **Support gems (31 December 2026).** A helper who had not seen the work made every gem's lines again from Path of Building and found no wrong figure in 657. What the data could not settle:
  - 85 gems are of tier 0 and not Lineage (Bleed I to IV, Poison I to III, Armour Break and others). Path of Building calls tier 0 "gems that never drop" and names nothing that grants these. Three of them are in builds players post, so they are kept, and nothing on the page says how a gem is got. Mana Burst is left out: its own text carries the game's mark for words not in use.
  - What stands above a gem's lines (cost multiplier on 233 gems, added Spirit reservation on 33, reservation multiplier on 9, cooldown on 9) is on the card since 31 December 2026, from `tools/gem-heads.py`. The figures are Path of Building's; the labels ("Cost Multiplier") are the ones its own tooltip uses, and nobody here has held them against the game's screen. The level and attribute a gem asks for are not on the card.
  - Eight gems carry Path of Building's mark "Legacy Gem" (Bloodlust, Infernal Legion III, Shock Conduction II, Murderous Intent, Lasting Ground, Commandment, Overextend, Undermine). The card does not say so yet.
  - 30 gems trigger a skill that has a cooldown of its own, which the card does not show.
  - The game's tag "AoE" is shown as "Area", on skills as on support gems, and "Staged" as "Stages".
  - 76 gems trigger a skill of their own, and the card shows nothing of that skill.
  - Doubtful links left as they are: "Echoed" on Echoing Cry, "Verisium Infusion", "Magnitude of Ignite", "Trap Skills".

- Tooltips of items and skills have no record of what the game underlines: only passives do. Links there were read by eye twice, by the builder and by a reviewer who had not seen the work; a third reading, of every linked word, found more again. Left as they are, because the data cannot settle them: "while Blocking" opening Blocking Skills, a minion's "Warcry", "Pin Buildup" explained through Ailments, and "Ignited" or "Poisoned" said of oil, an anvil or a plant. Words with over a hundred uses (Attack, Physical, Projectile, Spell, Melee, Minion, Trigger) were read by example, not line by line.
- How the game itself shows a term's pop-up. Nobody on the team can open the game.
- Real phones.
