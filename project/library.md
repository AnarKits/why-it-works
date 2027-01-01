# The library: what it is, and where it stops

Written 31 December 2026, after the owner's yes to step 1. This page is the change's card: a role reads it with `team.md` and its own card. It is rewritten when the owner changes it, not added to as work goes.

## The problem

A visitor meets a word on a tooltip and has to leave the site to learn what it means, or what else has to do with it. So does the team: a game fact looked up elsewhere, or recalled, is how a wrong fact gets in.

## In

Things a player picks, wears or takes, each with the game's own words:

1. **Links** (step 1, built 31 December 2026): a term or a gem's tag in a tooltip opens the game's explanation, and a page lists everything that carries it.
2. **Fill it** (step 2; the support gems built 31 December 2026, the 38 keystones on 1 January 2027, the rest not started): every support gem, the skills still missing, the named passives. The support gems have a list of their own (`supports.html`), browsed by the game's tags, and their words are fetched only when one is opened. The look-up command for the team came first (`tools/lookup.js`, built 31 December 2026), so that a game fact is quoted from the data and not recalled.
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
- **The words are the game's, from Path of Building's data**, made by a script, never typed. One exception, on the owner's word (1 January 2027, "Add it from what you can find online"): a support gem the game has and Path of Building does not yet hold is typed into `content/gems-added.json` from poe2db.tw's page for it, held against RePoE's export, with where it was read; its card says so in its foot, and it comes out of that file when Path of Building holds it (`make-pages.py` stops until it does). The site's checks hold that exactly those three cards name another source.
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

- **Support gems (31 December 2026, checked against two more sources on 1 January 2027).** 583 are in the library: 580 from Path of Building and three added from poe2db.tw (below). A helper who had not seen the work made every gem's lines again from Path of Building and found no wrong figure. RePoE's export of the game files agrees on every tag and description, and on the cost multiplier of all but three; poe2db.tw settled those (Perpetual Charge is 130% as shown; Vanguard I and II change with the level, so their cards give no figure).
  - **Left out, 78** (`content/gems-gone.json`, each with the words it rests on): Mana Burst (the game's own mark for text not in use); the eight gems Path of Building marks "Legacy Gem"; 47 the patch notes say can no longer be got; and 22 with no patch note, on the owner's word (1 January 2027: "Assume Path of Building is correct about these gems being retired").
  - **How sure that is** (a check over several sources, 1 January 2027, each finding read again by a second helper who tried to overturn it). The 0.5.0 and 0.2.0 lines were read in Grinding Gear Games' own forum threads. The 1.0.0 notes are the post pathofexile2.com/community/post/683, which shows nothing to a plain reader: every 1.0.0 line was read in poe2db.tw's copy of them, and none in the official page. poe2db.tw and RePoE mirror the same game files, so they are one witness, not two. poe2wiki.net refused every reader. For the 22: Path of Building's tier 0 alone proves little (the words "never drop" are a programmer's comment in `Export/Scripts/skills.lua`, and tier 0 also holds Lineage gems), so they were held against poe2db.tw's table of support gems by tier and against the currency exchange's prices in Rook's price file: none is in either. That shows no uncut gem makes them and nobody trades them, not that nothing grants them.
  - **Tier 0 gems kept, 10:** seven the official 0.5.0 notes say are crafted from remnants (Concussive Runes, Fist Of Kalguur, Healing Runes, Runeforged Blades, Runic Extraction, Runic Infusion, Scouring Flame), and Bhatair's Vengeance, Lundara's Gale and Zarokh's Revolt, which are priced on the currency exchange in the current league.
  - **Seen in the game** (the owner's screenshots of the Gemcutting menu for support gems, all five tiers, 1 January 2027, version 1.0): 488 gems, 100, 110, 118, 86 and 74 by tier, the same counts as poe2db.tw's table. Every library gem Path of Building puts in tiers 1 to 5 is in the menu, in the same tier; no left-out gem is in it. The only menu gems the library lacked, until they were added (below), were Break Endurance, Toxic Residue and Scattered Fragments. This settles the 22 with no patch note as far as the menu goes (no uncut gem makes them), and shows Alignment I (tier 3) and Alignment II (tier 4) can be made, against the 1.0.0 line "Alignment I, II, and III:Can no longer be obtained.", so they are kept. Persistent Ground I is in tier 2. The names as read are in `concept/lists/menu-supports-1.0.txt`.
  - **Skill gems seen in the game** (the owner's screenshots of the Gemcutting menu for skill gems, the same day: tiers 1, 3, 5, 7, 9, 11 and 13, as far as they were shown): 231 skills. Every skill Path of Building puts in those seven tiers is in the menu, in the same tier, and the menu shows none it lacks. One name differs: the game says Bind Spectre where Path of Building says Summon Spectre. The names as read are in `concept/lists/menu-skills-1.0.txt`.
  - **Seen on the currency exchange** (the owner's screenshot, the same day; the first 45 Lineage Support Gems, the list runs on): all 45 are in the library and in Rook's price file, Bhatair's Vengeance among them.
  - **Added from outside Path of Building, 3** (`content/gems-added.json`, on the owner's word, 1 January 2027): Break Endurance (tier 2; the 1.0.0 notes say it was re-enabled), Toxic Residue (tier 3) and Scattered Fragments (tier 5), both new in 1.0.1. Path of Building's newest data did not hold them that day. Their words were read on poe2db.tw and agree with RePoE's export on description, tags, figures and cost multiplier; both copy the same game files, so that is one witness, and the owner's screenshots show the name and tier only. Not checked against the game's tooltip: the figures (10%, 15%, 30%, the 120% cost multiplier). Lines poe2db.tw shows only under the game's internal names are left out. No sum counts these gems. Each card's foot says where its words were read.
  - **In the game files and not in the library:** Atziri's Call, Dreamer's Knell and Styrn's Anthem, with text marked as not in use, and nothing shows they can be got.
  - **Spelt otherwise in the game:** Mórrigan's Insight and Oisín's Oath (official notes of 0.5.0 and 0.4.0b; Path of Building and so the library write them without accents).
  - **Four gems are called Elemental Penetration** in Path of Building: the old Fire, Cold and Lightning Penetration were turned into it (1.0.0), and all four grant the same effect, so the sums do not tell them apart.
  - A gem's card does not show its tier, its category or what it asks of Strength, Dexterity or Intelligence, which the game's tooltip does. 76 gems trigger a skill of their own, 30 of those with a cooldown, and the card shows nothing of that skill.
  - Vanguard I and II take the level of the gem they are socketed in; their lines show Path of Building's first level.
  - The labels above the lines ("Cost Multiplier") are Path of Building's; poe2db.tw uses the same.
  - **The engine offers none of the gems left out** (1 January 2027): `tools/sums/treeserver.lua` leaves Path of Building's Legacy gems and the names in `tools/sums/gone.lua` out of the supports a skill can use, in our sums and in the page's calculator alike. Eight builds and 25 skills that used Bleed III or Fire Penetration II were summed again that day: each kept its other four supports and the engine picked the fifth (Glacial Bolt alone was picked afresh, which came out higher). The seven builds that counted Bleeding lost 31% to 68% of their damage. Cobra Lash Assassin's fifth gem was picked before its new tree was searched; on that tree Heavy Projectiles II would give 1.6% more than the Rapid Attacks II it has. The sums assume those builds have no other way to make an enemy bleed.
  - **Links, measured** (`tools/dev/check-links.js`): on 730 support descriptions in RePoE, 2,293 of our links open what the game opens, 24 open a close relative, 216 the game links and we do not (words such as "Gain", "Limit", "Charges" and "Power", which mean other things elsewhere), and 74 we link where the game does not (mostly a shorter span of the same term).
- Tooltips of items and skills have no record of what the game underlines: only passives do. Links there were read by eye twice, by the builder and by a reviewer who had not seen the work; a third reading, of every linked word, found more again. Left as they are, because the data cannot settle them: "while Blocking" opening Blocking Skills, a minion's "Warcry", "Pin Buildup" explained through Ailments, and "Ignited" or "Poisoned" said of oil, an anvil or a plant. Words with over a hundred uses (Attack, Physical, Projectile, Spell, Melee, Minion, Trigger) were read by example, not line by line.
- How the game itself shows a term's pop-up. Nobody on the team can open the game.
- Real phones.
