# Library of combinations, Path of Exile 2 1.0.1

Sets of pieces that do more together than apart. Every step quotes a line from the game's data. Nothing here was played by us.

- **theory**: every step is quoted, something is still open
- **adds up on paper**: every step is quoted and there is a number
- **confirmed in game**: a named player is recorded doing it

Numbers come from Path of Building's calculator on bare test characters: read the change, not the size. 'Average damage survived' is the calculator's TotalEHP, an average over many enemy hits, not a hit you can take. Test cases with their output are in `combos.json` under `bench_cases`.

| # | Name | Kind | Status | Suits |
|---|---|---|---|---|
| 1 | The Burning Shield | obvious | confirmed in game | Anything that ignites |
| 2 | Catch and Shield | obscure | adds up on paper | Master at Arms first; any evasion character with Deflection |
| 3 | The Curse That Rings the Bell | obscure | theory | Any Low Life attacker or caster who already wears the belt |
| 4 | Drink to Raise the Shield | obscure | adds up on paper | A: everyone, strongest while levelling |
| 5 | Five Hollow Curses | obscure | theory | Spell hitters: Lich best (body armour stays free), then any Witch, Sorceress or Druid caster |
| 6 | Dying With a Full Bar | obvious | adds up on paper | Attackers near Monk or Shadow; any attacker by anoint |
| 7 | Both Bars Low, One of Them Full | obscure | theory | Infernalist casters only |
| 8 | The Magus Lights the Spirits | obvious | adds up on paper | Infernalist |
| 9 | The Servant's Bill | obscure | theory | Infernalist |
| 10 | The Squire Takes a Share | obscure | adds up on paper | Knight |
| 11 | Borrowed Rage | obscure | adds up on paper | Fire attackers of any class with no other Rage source; Shaman casters |
| 12 | Spirit Paid Twice | obvious | adds up on paper | Shaman and Infernalist casters; any caster while levelling, from 6 |
| 13 | The Furnace That Relights Itself | obscure | theory | High-life characters in the campaign from level 33: Warrior, Druid |
| 14 | The Small Cup | obscure | adds up on paper | Life-based characters with a shield: Warrior, Druid, Knight |
| 15 | One Cap, Three Walls | obvious | adds up on paper | Smith of Kitava only |

## 1. The Burning Shield

*obvious, confirmed in game.* One player on one video: Pohx, about 2,300 Guard. The loop on a lone boss is not recorded.

**What it gives.** 2,970 Guard with five empty slots, 1,485 with two; biggest physical hit survived 2,810 to 5,780 (or 4,295).

**Pieces**

- Fireflower: unique amulet, general drop; level 52
- Ruby Charm with the Guard prefix: charm base; best prefix needs item level 75; level 5
- Magnum Opus: amulet anoint only (not on the tree): Ferocity + Despair + Isolation

**The chain**

1. Fireflower: "Take 100 Fire Damage when you Ignite an Enemy" - you hurt yourself on purpose
2. glossary: Hit: "Any damage that isn't damage over time is Hit damage." - so it counts as a Hit
3. Ruby Charm: "Used when you take Fire damage from a Hit" - the charm goes off
4. Sunburst: "Also grants (355-500) Guard" - you get a shield
5. Magnum Opus: "Charms applied to you have 100% increased Effect per empty Charm slot" - each empty slot adds the whole Guard again

**Where the number comes from.** bench.sh. The calculator does not read the Magnum Opus line, so its total was typed in by hand (500% / 200%).

**Test set-up.** Level 90 Ranger, +1,700 life (2,810 total), +100% elemental resistances, 2-slot belt, one Ruby Charm with 495 Guard, 6 (or 3) charm slots, '500% (or 200%) increased charm effect' by hand. Cases: t1.0, t1.1, t1.2, t1.3, t1.4.

**Needs.** A use costs 20 charges; a normal monster gives half a charge, so about 40 normal kills per use without help. Charm slots: belt 1-2, Clan Relics (Act 2 quest Ancient Vows) 1, Hunter's Talisman 1 (17 points from Duelist, Huntress, Mercenary or Ranger; needs points because the amulet anoint is taken), Rune of Liberation 1 (weapon), Idol of Maxarius 1 (body armour). Cap 6 per the calculator and a second project; the game glossary file still says 3.

**Guard limits.** the (355-500) Guard line is a rolled charm modifier that needs an item level 75 charm (lower tiers from item level 10 start at 44-66). Guard is capped at 200% of maximum Life (5,620 at the 2,810 life used here). Only one Guard buff counts at a time: the bigger one is kept and its time refreshed, they never add up. Guard stops Hits, not damage over time.

**Costs.** Amulet slot and its anoint, 100 fire damage (before resistance) per ignite, empty charm slots.

**Weakest link (yes or no).** On a lone boss, does the charm go off a third time without any kills?

**Already known?** Pohx: CARD-KEEP-1664, CARD-FEED-0678 (video j2FJi2NjP3k). He says it works with a plain +4 Fireflower and no Magnum Opus too (CARD-COST-0067).

**Suits.** Anything that ignites. Best on Ritualist: Mind Phylacteries pays with 20% of maximum Mana when charges run out (Pohx, CARD-FEED-0984).

## 2. Catch and Shield

*obscure, adds up on paper.*

**What it gives.** 2,580 Guard (average prefix) each time a deflect sets it off; biggest physical hit survived 2,810 to 5,390.

**Pieces**

- Elevore: unique helmet, general drop; level 33
- Exactly one charm, any base, with the Guard prefix: best prefix needs item level 75; level 5+
- Magnum Opus: amulet anoint only (not on the tree): Ferocity + Despair + Isolation
- Bait and Switch (a choice inside Defensive Styles): Master at Arms ascendancy; optional, makes it certain

**The chain**

1. Defensive Styles: "Deflect Hits you take if you haven't Deflected Recently" - the first hit in any 4 seconds is always deflected (glossary: 'Recently refers to the past 4 seconds')
2. Elevore: "Use a Random Charm when you Deflect a Hit" - with one charm worn, 'random' always means that one
3. Elevore: "Charms use no Charges" - so it never runs dry, bosses included
4. Sunburst: "Also grants (355-500) Guard" - shield up
5. Magnum Opus: "Charms applied to you have 100% increased Effect per empty Charm slot" - wearing one charm is now the point, not a loss

**Where the number comes from.** bench.sh, Magnum Opus typed in by hand. Deflecting itself (40% less from that hit) is left out.

**Test set-up.** Level 90 Ranger, +1,700 life (2,810 total), 2-slot belt, one charm with 430 Guard, 6 charm slots, '500% increased charm effect' by hand. Benched on a Grounding Charm; the base does not matter for Guard. Cases: t5.4, t4.8.

**Needs.** Without Master at Arms you need Deflection: 7,518 Evasion with 40% of it as Deflection is only a 22% chance. Charm slots: belt 1-2, Clan Relics (Act 2 quest Ancient Vows) 1, Hunter's Talisman 1 (17 points from Duelist, Huntress, Mercenary or Ranger; needs points because the amulet anoint is taken), Rune of Liberation 1 (weapon), Idol of Maxarius 1 (body armour). Cap 6 per the calculator and a second project; the game glossary file still says 3.

**Guard limits.** the (355-500) Guard line is a rolled charm modifier that needs an item level 75 charm (lower tiers from item level 10 start at 44-66). Guard is capped at 200% of maximum Life (5,620 at the 2,810 life used here). Only one Guard buff counts at a time: the bigger one is kept and its time refreshed, they never add up. Guard stops Hits, not damage over time.

**Costs.** Helmet slot, amulet anoint. The hit that starts it lands before the Guard.

**Weakest link (yes or no).** Deflect twice within 3 seconds: does the second deflect refill the Guard while the charm is still running?

**Already known?** Not in the open cards: none names Elevore.

**Suits.** Master at Arms first; any evasion character with Deflection.

## 3. The Curse That Rings the Bell

*obscure, theory.*

**What it gives.** 1,720 Guard every 3 seconds with nobody touching you, and the belt's Low Life without its 30% Chaos Resistance penalty.

**Pieces**

- Coward's Legacy: unique belt, general drop; level 40
- Cleansing Charm with the Guard prefix: charm base; level 40
- Elevore: unique helmet, general drop; level 33
- Magnum Opus: amulet anoint only (not on the tree): Ferocity + Despair + Isolation

**The chain**

1. Coward's Legacy: "You are Cursed with Despair" - a curse that never leaves
2. Cleansing Charm: "Used when you become Cursed" - the belt sets off the charm by itself
3. Cleansing Charm: "Grants Immune to Curses" - Despair is off while it runs
4. Cleansing Charm: "Lasts 3 seconds, uses 20 of 40 charges" - then the curse comes back and rings it again
5. Elevore: "Charms use no Charges" - without this it stops after two uses
6. Coward's Legacy: "You count as on Low Life" - a separate line, so the reward stays while the penalty is off

**Where the number comes from.** bench.sh, Magnum Opus typed in by hand. The 3-second repeat is read from the charm's text, not calculated.

**Test set-up.** Level 90 Ranger, +1,700 life (2,810 total), Coward's Legacy with 2 slots plus 2 more, one Cleansing Charm with 430 Guard, '300% increased charm effect' by hand. Cases: t4.12, t4.13.

**Needs.** Without Elevore: 40 charges is two uses, then about 40 normal kills for each more.

**Guard limits.** the (355-500) Guard line is a rolled charm modifier that needs an item level 75 charm (lower tiers from item level 10 start at 44-66). Guard is capped at 200% of maximum Life (5,620 at the 2,810 life used here). Only one Guard buff counts at a time: the bigger one is kept and its time refreshed, they never add up. Guard stops Hits, not damage over time.

**Costs.** Belt, helmet, amulet anoint, 10-20 Strength.

**Weakest link (yes or no).** Put on Coward's Legacy and a Cleansing Charm in town: does the charm go off a second time after its 3 seconds end?

**Already known?** The belt is widely used (CARD-FEED-0903, CARD-STAT-3001). No card names a Cleansing Charm.

**Suits.** Any Low Life attacker or caster who already wears the belt.

## 4. Drink to Raise the Shield

*obscure, adds up on paper.* Main version A. The two charm ideas from the brief (B Redflare, C Melting Maelstrom) are compared here.

**What it gives.** A: about 660 Guard, up 52-100% of the time, bosses included; about 160 at level 10. B: 2,580 Guard per 30 hits you land. C: one Guard per 9-10.5 seconds, after paying 25% of your current mana as damage.

**Pieces**

- A: Glowswarm: unique ring, general drop
- A: Keelhaul: unique belt, general drop
- B: Redflare Conduit + Grounding Charm (Guard prefix) + Magnum Opus + Elevore: unique body armour + charm + anoint + unique helmet; level 33 / 32 / any / 33
- C: Melting Maelstrom + Amethyst Charm (Guard prefix): unique flask, drops from Kosis, The Revelation; level 60 / 40

**The chain**

1. Glowswarm: "Using a Mana Flask grants Guard equal to 100% of Flask's recovery amount for 4 seconds" - A: a drink is a shield
2. Keelhaul: "(30-40)% increased Mana Recovery from Flasks" - A: bigger drink, bigger shield
3. Keelhaul: "Mana Flasks gain (1-2) charges per Second" - A: with the ring's own (0.3-0.5) that is a drink every 4 to 7.7 seconds, no kills needed
4. Keelhaul: "50% reduced Flask Mana Recovery rate" - A: the downside slows the mana, not the amount, and Guard counts the amount
5. Redflare Conduit: "Shocks you when you reach maximum Power Charges" - B: a shock you control by hitting
6. Grounding Charm: "Used when you become Shocked" - B: the shock rings the charm
7. Melting Maelstrom: "Deals 25% of current Mana as Chaos Damage to you when Effect ends" - C: one self-hit per flask
8. Amethyst Charm: "Used when you take Chaos damage from a Hit" - C: rings the charm once

**Where the number comes from.** A is a sum: Ultimate Mana Flask 310 x (1 + 0.78 best flask prefix + 0.35 belt) = 660; at level 10, Greater 90 x (1 + 0.45 + 0.35) = 162. Charges: 10 a drink over 1.3-2.5 a second. B: 3 base + 3 Power Charges at 20% a hit averages 30 hits (simulated); Guard from bench.sh. C is a sum: 3 seconds x (3.0 to 3.5).

**Test set-up.** A and C need no calculator. B: level 90 Ranger, 2,810 life, one Grounding Charm with 430 Guard, 6 slots, '500% increased charm effect' by hand. Cases: t5.4.

**Needs.** A: the flask needs an Amount Recovered prefix, not a rate one. B: ten hits a second gives Guard every 3 seconds, three a second every 10; without Elevore it costs 30 charges a time.

**Guard limits.** the (355-500) Guard line is a rolled charm modifier that needs an item level 75 charm (lower tiers from item level 10 start at 44-66). Guard is capped at 200% of maximum Life (5,620 at the 2,810 life used here). Only one Guard buff counts at a time: the bigger one is kept and its time refreshed, they never add up. Guard stops Hits, not damage over time. A's flask Guard is not a charm, so Magnum Opus does not touch it, and it will not add to a charm's Guard.

**Costs.** A: ring and belt. B: body armour, helmet, anoint, and you never keep Power Charges. C: not worth it as a shield.

**Weakest link (yes or no).** With a full mana bar, can you still drink a Mana Flask and get Glowswarm's Guard?

**Already known?** No card names any of these uniques.

**Suits.** A: everyone, strongest while levelling. B: fast hitters. C: nobody; listed so no one has to work it out again.

## 5. Five Hollow Curses

*obscure, theory.* The half on the enemy adds up on its own; the half on you is the open part.

**What it gives.** Average hit 790 with the wand alone, 4,474 with five curses on the enemy, 6,942 with five on you as well. A strong rare wand gives 2,415.

**Pieces**

- Liminal Coil: unique wand (Runes of Aldur); level 65
- Shackles of the Wretched: unique gloves, general drop; level 16
- Warding Fetish: 18 points from Druid, Sorceress or Witch, or anoint Fear + Suffering + Envy
- Vulnerability, Despair, Temporal Chains, Elemental Weakness, Enfeeble: curse gems
- Cospri's Will, or Lich's Incessant Cacophony: unique body armour (Rise of the Abyssal), or ascendancy; level 73 / ascendancy
- Veilpiercer: unique ring (Runes of Aldur), optional, for packs; level 20

**The chain**

1. Liminal Coil: "Curses you inflict ignore Curse limit" - put all five on one enemy
2. Liminal Coil: "Spell Hits Gain (23-31)% of Damage as Extra Chaos Damage per Curse on target" - and the same again as Physical: 270% extra with five
3. Liminal Coil: "Magnitudes of Curses you inflict are zero" - the curses do nothing themselves, which is the price
4. Shackles of the Wretched: "Curses you inflict are reflected back to you" - normally a punishment, but these curses are empty
5. Warding Fetish: "30% increased Damage per Curse on you" - five empty curses, 150% increased damage
6. Cospri's Will: "Curses you inflict have infinite Duration" - cast them once and they stay
7. Veilpiercer: "Curses you inflict spread to enemies within 3 metres when Cursed enemy dies" - the set jumps through a pack

**Where the number comes from.** bench.sh. The calculator reads the wand and counts the five curse gems itself (263 to 1,311 with no other damage; typed by hand it gives the same 1,311). The half on you is typed by hand as 150% increased damage: it does not read the reflect line.

**Test set-up.** Level 90 Sorceress, level 20 Fireball, no supports, no other gear, 200% increased spell damage. Wand rolled mid: 27% per curse, 48% more, 10% cast speed. Rare wand for scale: +5 spell levels, 110% spell damage, three 25% extra lines. Cases: t2.0, t2.1, t2.2, t4.0, t4.1, t4.3, t4.4, t2.6.

**Needs.** Five casts to set up, once per boss. Curse gems state an enemy level limit, so keep them levelled.

**Costs.** Gloves; body armour unless Lich; the curses weaken nobody. If the reflected curses are NOT empty you lose: 5,437 a hit but slower casting (3,688 a second against 4,101 without the gloves) and 30% less of each resistance. Never add a Cleansing Charm: it removes the bonus.

**Weakest link (yes or no).** With wand and gloves on, curse one monster with Despair and then Enfeeble: do you see two curse icons on yourself?

**Already known?** No card names Liminal Coil or the gloves. GhazzyTV takes Warding Fetish for its Energy Shield and calls the curse half largely wasted (CARD-COST-0072).

**Suits.** Spell hitters: Lich best (body armour stays free), then any Witch, Sorceress or Druid caster.

## 6. Dying With a Full Bar

*obvious, adds up on paper.* Creators report the Low Life half working (jungroan, Peuget2). 'Both halves at once' is our reading.

**What it gives.** Damage per second 235 to 474 (+102%) from the belt, Killer Instinct and Direstrike II. Execute III's 30% more is not in that figure.

**Pieces**

- Coward's Legacy: unique belt, general drop; level 40
- Killer Instinct: 12 points from Monk or Shadow, 16 from Huntress, Ranger, Witch or Sorceress; or anoint Greed + Paranoia + Greed
- Direstrike II or Execute III: support gems

**The chain**

1. Coward's Legacy: "You count as on Low Life" - without losing any life
2. Killer Instinct: "40% increased Attack Damage while on Full Life" - true, your bar is full
3. Killer Instinct: "60% increased Attack Damage while on Low Life" - also true: a one-or-the-other passive pays both
4. Direstrike II: "Deal 70% increased Attack Damage while on Low Life while a Supported Skill is active" - always on
5. Execute III: "Supported Skills deal 30% more Damage with Hits while you are on Low Life" - always on

**Where the number comes from.** bench.sh; every line read literally.

**Test set-up.** Level 90 Monk, level 20 Quarterstaff Strike, no supports, 200% increased attack damage, 100-200 added physical, 'On Full Life' ticked. Cases: t2.12, t2.13.

**Needs.** Full Life must really be full: missing life loses the 40%.

**Costs.** Belt; Despair on you (30% less Chaos Resistance, see The Curse That Rings the Bell); Spirit for the skill holding Direstrike.

**Weakest link (yes or no).** Belt on, life full: does the skill panel's damage go up by 100% increased when you take Killer Instinct, not 40% or 60%?

**Already known?** Jungroan CARD-STAT-3001 (Execute, Killer Instinct); Peuget2 CARD-STAT-3108 and CARD-FEED-1123 (Direstrike).

**Suits.** Attackers near Monk or Shadow; any attacker by anoint.

## 7. Both Bars Low, One of Them Full

*obscure, theory.*

**What it gives.** Average hit 178 to 277 (+56%) and cost 114 to 76. The two Beidat nodes also give 936 Mana and 224 Spirit at 5,620 maximum life.

**Pieces**

- Beidat's Gaze and Beidat's Will: Infernalist ascendancy
- Serpent's Lesson: unique focus, general drop; level 22
- Potent Incantation and Mental Toughness: 11 and 19 points from Witch
- Pain Attunement: keystone, 19 points from Witch
- Execute III: support gem

**The chain**

1. Beidat's Gaze: "Reserves 33% of Life" - Beidat's Will reserves the same again: 66%
2. glossary: Low Life: "35% of its Maximum Life or less" - 34% left, so Low Life for good
3. Serpent's Lesson: "You count as on Low Mana while at 35% of maximum Life or below" - the life you locked away also counts as Low Mana, with a full mana bar
4. Potent Incantation: "25% increased Mana Cost Efficiency while on Low Mana" - Mental Toughness gives the same again
5. Execute III: "Supported Skills deal 30% more Damage with Hits while you are on Low Life" - always on
6. Pain Attunement: "Deal 20% more Damage for 8 seconds when you are Hit by an Enemy when on Low Life" - on after the first hit

**Where the number comes from.** bench.sh; Beidat lines read literally (34% left). Pain Attunement and the 50% cost efficiency typed in by hand as always on.

**Test set-up.** Level 90 Witch, level 20 Fireball with Execute III, no gear. Life test: +1,700 life, 100% increased life. Cases: t3.7, t3.8, t3.9, t3.10.

**Needs.** Needs Energy Shield or Runic Ward as the real life bar: 1,910 of 5,620 life is left. GhazzyTV waits for 5,000 Energy Shield before taking them (CARD-HIDD-1337).

**Costs.** Two ascendancy notables, the focus slot, and hits on you get 50% more Critical Damage Bonus.

**Weakest link (yes or no).** With both Beidat nodes and Serpent's Lesson on and mana full, do skill costs drop when you take Potent Incantation?

**Already known?** Lazy Exile reports the 34% (CARD-STAT-2994). No card names Serpent's Lesson.

**Suits.** Infernalist casters only.

## 8. The Magus Lights the Spirits

*obvious, adds up on paper.* GhazzyTV reports the Raging Spirits half. The Solerai half is read from its gem text only.

**What it gives.** A full crowd without a cast of your own: 10 Raging Spirits from five Magus casts in 5 seconds, 9 Spirits of Solerai from nine fire area casts in 12 seconds. Four different spells: 60% more Magus damage.

**Pieces**

- Vassal of K'Tash (Demon Magus): Infernalist ascendancy
- Raging Spirits: persistent skill gem
- Spirits of Solerai: persistent skill gem

**The chain**

1. Vassal of K'Tash: "Grants Skill: Demon Magus" - a companion that casts the spells you socket
2. Raging Spirits: "Fire Spells you or your Meta Minions use will also summon Raging Spirits" - the Magus is a Meta Minion (its gem carries both tags in the data)
3. Spirits of Solerai: "Fire Spells you or your Meta Minions use will also manifest a Spirit of Solerai for a short time" - the same cast feeds both
4. Raging Spirits: "[gem level 20] Maximum 2 Spirits summoned per Spell cast" - so five casts in 5 seconds fill the limit of 10
5. Demon Magus: "[gem level 20] Minion deals 15% more Damage per different socketed Skill" - so give him different spells, not copies

**Where the number comes from.** Sum from the gem lines (limit 10, 2 a cast, 5 seconds; limit 9, 12 seconds; 4 x 15%). The calculator does not model it.

**Test set-up.** None needed: gem level 20 text.

**Needs.** Socket fire area spells. You pay his mana, at half cost.

**Costs.** Spirit for both gems, your mana.

**Weakest link (yes or no).** Stand still while the Magus casts fire area spells: do Spirits of Solerai appear as well as Raging Spirits?

**Already known?** GhazzyTV: CARD-COST-0087, CARD-COST-0253, CARD-FEED-1149 (video 62nep7UI0Ro); he also asks whether the 2-a-cast limit holds for the Magus.

**Suits.** Infernalist.

## 9. The Servant's Bill

*obscure, theory.*

**What it gives.** A 366-548 fire nova that Blinds, up to once a second, with no button and against a lone boss. Price per Living Bomb the Magus casts: 42 mana and 11-42 physical damage, 2-6 of it as fire.

**Pieces**

- Vassal of K'Tash (Demon Magus): Infernalist ascendancy
- Scold's Bridle: unique helmet (Dawn of the Hunt); level 50
- Solerai's Radiance: unique belt (Conquerors of Wraeclast); level 45
- Altered Flesh, optional: Infernalist ascendancy
- Ruby Charm with the Guard prefix, optional: charm base; level 5

**The chain**

1. Demon Magus: "[gem level 20] Cost of Spells cast by Minion are paid by you" - he casts by himself, you get the bill
2. Scold's Bridle: "Take (25-100)% of Mana Costs you pay for Skills as Physical Damage" - each bill hurts you a little (glossary: damage that is not over time is a Hit)
3. Blazing Glare: "[gem level 20] Trigger this Spell when you're Hit" - the belt answers each hurt with a blinding fire nova
4. Altered Flesh: "15% of Physical Damage taken as Fire Damage" - part of it is now Fire damage
5. Ruby Charm: "Used when you take Fire damage from a Hit" - which also rings a Ruby Charm for Guard

**Where the number comes from.** Nova from gem text at level 20 (1 second cooldown from the calculator's gem data). Living Bomb's cost of 85 from bench.sh, halved by the Magus line, times 25-100%.

**Test set-up.** Level 90 Witch, level 20 Living Bomb, no supports or gear. For scale the same character's level 20 Fireball averages 178. Cases: t3.3, t3.5, t3.2.

**Needs.** Mana regeneration for two casters. The Guard part spends charm charges, so it is a bonus in maps, not the point.

**Guard limits.** the (355-500) Guard line is a rolled charm modifier that needs an item level 75 charm (lower tiers from item level 10 start at 44-66). Guard is capped at 200% of maximum Life (5,620 at the 2,810 life used here). Only one Guard buff counts at a time: the bigger one is kept and its time refreshed, they never add up. Guard stops Hits, not damage over time. With no empty slots one charm is worth 355-500.

**Costs.** Helmet and belt slots, a trickle of life.

**Weakest link (yes or no).** Wearing Scold's Bridle and standing still, do you lose life each time the Magus casts?

**Already known?** The self-damage nova is known with Fireflower: jungroan CARD-FEED-0801, CARD-STAT-2898 (any size of damage is enough), CARD-FEED-0841 (stalls on lone bosses); Pohx CARD-FEED-1017. No card names Scold's Bridle.

**Suits.** Infernalist. Your own casts start it too, so it survives a 'no' on the weakest link.

## 10. The Squire Takes a Share

*obscure, adds up on paper.*

**What it gives.** With 35% shared: biggest physical hit survived 2,818 to 4,335; average damage survived 5,454 to 8,426 (+54%).

**Pieces**

- Esteemed Mentor (Summon Squire): Knight ascendancy
- Starkonja's Head: unique helmet (Dawn of the Hunt); level 50
- Romira's Requital on the Squire (Loyalty is the plain version; only one of the two): support gem
- Captivating Companionship: 21 points from Duelist, or anoint Isolation + Guilt + Greed
- Sturdy Ally: 19 points from Duelist, or anoint Fear + Greed + Despair
- Emergency Aid: keystone, 17 points from Duelist
- Trusted Partner: 29 points from Duelist: usually skip

**The chain**

1. Starkonja's Head: "15% of Damage from Hits is taken from your Damageable Companion's Life before you" - he pays first
2. Romira's Requital: "10% of Damage you take from Hits is taken from Supported Companions' Life before you" - and more
3. Romira's Requital: "You Recoup 200% of Damage taken from Supported Minions' Life this way as Life" - you are paid back double for that part
4. Captivating Companionship: "5% of Damage from Hits is taken from your Damageable Companion's Life before you" - 30% in all, 35% with Trusted Partner
5. Summon Squire: "[gem level 20] Increases and Reductions to Squire's maximum Life instead apply to Toughness" - THE TRAP: 'companions have more life' passives do not give him life
6. Sturdy Ally: "Companions gain your Strength" - so feed him Strength instead
7. Emergency Aid: "Your Companions use your Life Flasks when reaching Low Life" - and let him drink

**Where the number comes from.** bench.sh; the four sharing lines read literally. 'Average damage survived' is the calculator's TotalEHP, an average over many enemy hits, not a hit you can take.

**Test set-up.** Level 90 Mercenary, +1,700 life (2,818 total), +135% elemental resistances, no armour, no gear. Companion life set to 2,000; the Squire's own '80% less Damage' not counted. Raising it to 10,000 changed nothing. Cases: t4.5, t4.6, t4.7.

**Needs.** A hit of 4,335 takes 1,517 from him, and creators report him at 1,700 to 2,000 life (CARD-HIDD-1264, CARD-KEEP-1508). A creator reports a 1.0 cap on Loyalty sharing, size not given (CARD-KEEP-1579).

**Costs.** Helmet, one of the Squire's supports, 19-21 points a notable; Romira's gives him 30% less Life.

**Weakest link (yes or no).** When a hit is shared, does the Squire's own '80% less Damage' shrink his part?

**Already known?** Jorgen on Captivating Companionship: attractive (CARD-KEEP-1613), later dropped as unsafe (CARD-HIDD-1264); on Sturdy Ally CARD-FEED-0794. GhazzyTV uses Romira's on the Demon Magus (CARD-KEEP-1613). The four together and the life trap are ours.

**Suits.** Knight. The sharing also works for an Infernalist's Magus.

## 11. Borrowed Rage

*obscure, adds up on paper.*

**What it gives.** Attacks: damage per second 309 to 441 (+43%) with Ichlotl's Inferno, +30% without. Shaman spells: average hit 534 to 736 (+38%); other casters +20%.

**Pieces**

- Fireflower: unique amulet, general drop; level 52
- Ngamahu's Chosen: unique Ruby Charm (Dawn of the Hunt); level 5
- For attackers: Ichlotl's Inferno: 14 points from Duelist, Mercenary or Warrior
- For casters: Mystical Rage; Shaman's Druidic Champion: 18 points from Druid, 22 from Witch, Sorceress or Warrior; ascendancy

**The chain**

1. Fireflower: "Take 100 Fire Damage when you Ignite an Enemy" - one ignite, one self-hit
2. Ngamahu's Chosen: "Used when you take Fire damage from a Hit" - the charm goes off
3. Ngamahu's Chosen: "Grants up to your maximum Rage on use" - zero to 30 in one step
4. glossary: Rage: "Rage loss is paused for 4 seconds upon gaining Rage, or after taking damage." - every later self-hit freezes your Rage, so one charm use can last the whole fight
5. glossary: Rage: "Rage grants 1% more Attack damage per 1 Rage." - 30% more for attacks
6. Mystical Rage: "Every Rage also grants 2% increased Spell Damage" - 60% for spells
7. Druidic Champion: "Every 2 Rage also grants 1% more Spell damage" - 15% more for a Shaman

**Where the number comes from.** bench.sh with the Rage bonuses typed as their totals at 30 Rage; typing the literal Rage lines changed nothing. The +20% is a sum: (100+200+60)/(100+200).

**Test set-up.** Attack: level 90 Mercenary, level 20 Quarterstaff Strike, 200% increased attack damage, 100-200 added fire. Spell: level 90 Druid, level 20 Fireball, no supports, no other gear, 200% increased spell damage. Cases: t4.10, t4.11, t2.14, t2.15, t2.16.

**Needs.** Ignite something at least every 4 seconds.

**Costs.** Amulet, a charm slot, 100 fire damage (before resistance) per ignite.

**Weakest link (yes or no).** After the charm fires, does Rage stay at 30 for as long as you keep igniting?

**Already known?** Fireflower with a normal Ruby Charm is Pohx's (CARD-KEEP-1664). No card names Ngamahu's Chosen.

**Suits.** Fire attackers of any class with no other Rage source; Shaman casters.

## 12. Spirit Paid Twice

*obvious, adds up on paper.*

**What it gives.** 200 Spirit: average hit 534 to 889 (+66%). 224 Spirit: 925 (+73%). At level 12, 60 Spirit takes 11 to 17.

**Pieces**

- Threaded Light: unique focus, general drop; level 6
- Sacred Flow: Shaman ascendancy
- or Beidat's Will: Infernalist ascendancy

**The chain**

1. Sacred Flow: "+40 to Spirit for each of your empty Charm slots" - slots you leave empty pay you
2. Beidat's Will: "+1 to Maximum Spirit per 25 Maximum Life" - the Infernalist's way to the same place
3. Threaded Light: "(8-12)% increased Spell Damage per 10 Spirit" - it says Spirit, not unreserved Spirit
4. The Sands of Time: "10% increased Spell Damage per 10 Unreserved Spirit" - another item does say Unreserved, so the wording looks deliberate: spend the Spirit and keep the damage

**Where the number comes from.** bench.sh; focus and Sacred Flow lines read literally. With 30 of the 200 Spirit reserved the hit stayed 889.

**Test set-up.** Level 90 Druid (224 Spirit: Witch), level 20 Fireball, no supports, no other gear, 200% increased spell damage, Threaded Light at 10%. Level 12 Witch: level 3 Fireball, nothing else. Cases: t3.15, t3.16, t3.17, t5.5, t5.6, t5.7, t1.8.

**Needs.** Charm slots: belt 1-2, Clan Relics (Act 2 quest Ancient Vows) 1, Hunter's Talisman 1 (17 points from Duelist, Huntress, Mercenary or Ranger; needs points because the amulet anoint is taken), Rune of Liberation 1 (weapon), Idol of Maxarius 1 (body armour). Cap 6 per the calculator and a second project; the game glossary file still says 3. Magnum Opus wants the same empty slots: one Guard charm and five empty is 200 Spirit AND five times the charm effect.

**Costs.** Off-hand slot; the charms you do not wear.

**Weakest link (yes or no).** Turn a Spirit skill on and off while holding Threaded Light: does your spell's tooltip damage stay the same?

**Already known?** Sacred Flow's 240 Spirit is known, and both creators warn that slots are hard to get: Fubgun CARD-HIDD-1307, Nova Gaming CARD-HIDD-1456. No card names Threaded Light.

**Suits.** Shaman and Infernalist casters; any caster while levelling, from 6.

## 13. The Furnace That Relights Itself

*obscure, theory.*

**What it gives.** Enemies standing in it burn for 100% of your maximum life a second before bonuses. Level 33 with 576 life: 576 a second against a normal monster's 731. Level 82 with 4,000 life: 4,000 against 32,956, so it needs ignite scaling by then.

**Pieces**

- Beira's Anguish: unique Dousing Charm (Dawn of the Hunt); level 32
- Self Immolation: 21 points from Druid or Warrior, 27 from Witch or Sorceress; or anoint Suffering + Despair + Fear
- Elevore: unique helmet, general drop; level 33

**The chain**

1. Self Immolation: "Ignites you cause are reflected back to you" - you ignite something, you catch fire
2. Beira's Anguish: "Used when you become Ignited" - the charm puts you out
3. Beira's Anguish: "Creates Ignited Ground for 4 seconds when used, Igniting enemies as though dealing Fire damage equal to 500% of your maximum Life" - and sets the floor on fire
4. glossary: Ignite: "20% of the Fire damage dealt by the Hit" - 20% of 500% is your whole life bar, every second
5. Elevore: "Charms use no Charges" - those ignites come back to you and the charm fires again, for free

**Where the number comes from.** Sum from the two lines (500% x 20%). Your life from bench.sh; monster life from the calculator's level table, normal monsters, no map bonuses.

**Test set-up.** Level 33 Ranger with +150 life (576 total). Cases: t4.9.

**Needs.** The glossary says Ignited Ground builds up to the ignite, it is not instant, and has a 2 metre radius. Elevore also fires the charm when you deflect.

**Costs.** Helmet, a charm slot, the notable. If the loop breaks, the reflected burn is on you.

**Weakest link (yes or no).** With Self Immolation, does an enemy ignited by Beira's burning ground set you on fire?

**Already known?** No card names Beira's, Elevore or Self Immolation. Jorgen proposes reflected ignites for Molten Carapace (CARD-FEED-1021).

**Suits.** High-life characters in the campaign from level 33: Warrior, Druid.

## 14. The Small Cup

*obscure, adds up on paper.*

**What it gives.** 155 Energy Shield refilled at 286 a second, about twice a second, so +5% to all maximum Resistances all the time. Biggest fire hit survived 14,129 to 17,200 (+22%), chaos 15,824 to 19,780 (+25%).

**Pieces**

- Mahuxotl's Machination: unique shield, drops from the Trialmaster in the Trial of Chaos; level 48
- Ligurium Talisman: unique amulet, general drop; level 35
- Cat O' Nine Tails: unique belt (Runes of Aldur), optional; level 55

**The chain**

1. Mahuxotl's Machination: "Everlasting Sacrifice" - glossary: at full Energy Shield, give it all up for +5% to all maximum Resistances for 4 seconds
2. Ligurium Talisman: "Life Regeneration is applied to Energy Shield instead" - your life regeneration now fills the cup
3. Cat O' Nine Tails: "Regenerate 5% of maximum Life per second if you have been Hit Recently" - being hit fills it faster
4. Cat O' Nine Tails: "Life Recovery other than Flasks cannot Recover Life to above Low Life" - the belt's punishment is about life, and none of this goes to life

**Where the number comes from.** bench.sh: the three items read literally for the 155 and the 286; the +5% then typed by hand on the plain character.

**Test set-up.** Level 90 Warrior, +1,700 life and 40% increased (3,956 total), +200% elemental and +120% chaos resistance so all sit at the cap. Shield at 500% increased armour and Energy Shield, amulet +35 Energy Shield, belt 37% recovery rate, 'Hit Recently' ticked. Cases: t5.0, t5.1, t5.2, t5.3.

**Needs.** Keep Energy Shield SMALL: 155 needs only 39 a second (1% of 3,956 life) to refill inside 4 seconds, so the belt is a comfort. Every Energy Shield item you add slows it. Your resistances must fill the higher cap.

**Costs.** Shield, amulet, all your life regeneration.

**Weakest link (yes or no).** With about 150 Energy Shield, does the bar empty itself again every time it fills, without a wait?

**Already known?** No card names any of the three.

**Suits.** Life-based characters with a shield: Warrior, Druid, Knight.

## 15. One Cap, Three Walls

*obvious, adds up on paper.*

**What it gives.** 75% to 89% in fire, cold and lightning. Biggest elemental hit survived doubles: 10,093 to 20,186.

**Pieces**

- Forged in Flame and Coal Stoker: Smith of Kitava ascendancy
- Rise of the Phoenix: unique shield, general drop; level 36
- Soul Core of Puhuarte in gloves: augment
- Unnatural Resilience: 20 points from Warrior, or anoint Isolation three times
- Three jewels with 'of the Phoenix': jewel suffix
- Molten Carapace: 19 points from Warrior, only while you are Ignited

**The chain**

1. Forged in Flame: "Modifiers to Maximum Fire Resistance also grant Maximum Cold and Lightning Resistance" - buy one, get three
2. Rise of the Phoenix: "+5% to Maximum Fire Resistance" - +5
3. Soul Core of Puhuarte: "+2% to Maximum Fire Resistance" - +2
4. Unnatural Resilience: "+2% to Maximum Fire Resistance if you have at least 5 Red Support Gems Socketed" - +2
5. of the Phoenix: "+1% to Maximum Fire Resistance" - +1 a jewel
6. Molten Carapace: "+2% to Maximum Fire Resistance while Ignited" - +2 while burning

**Where the number comes from.** bench.sh; Forged in Flame and Coal Stoker read literally, the +14% typed as plain maximum Fire. Without Molten Carapace it is 87%.

**Test set-up.** Level 90 Warrior, +1,700 life (2,826 total), +300% fire resistance (compared with +200% to each element and no ascendancy), no armour. Cases: t3.0, t3.1.

**Needs.** You must still fill the higher cap; Coal Stoker carries your ordinary Fire Resistance over to help. The calculator's hard cap is 90%.

**Costs.** Shield, glove augment, three jewel suffixes.

**Weakest link (yes or no).** As a Smith with Forged in Flame, put on Rise of the Phoenix: do maximum cold and lightning on the character sheet rise by 5?

**Already known?** One card covers ordinary resistance (CARD-COST-0351, video yojx8nv6o28). The maximum-resistance stack is in none.

**Suits.** Smith of Kitava only.

## Thrown out, and why

- **Melting Maelstrom + Amethyst Charm as a main plan.** Works on paper, but you pay 25% of current mana as damage first (1,000 at 4,000 mana), once per flask, and the Guard comes after the hit. Kept only as version C of Drink to Raise the Shield.
- **Elevore + Cast on Charm Use.** The meta gem gains energy 'per Charge used' and Elevore's charms use none: zero energy.
- **Pillar of the Caged God on the Squire.** It multiplies an 8-17 damage stick. At 407 Strength it loses to a plain rare staff (15 against 20 a hit); at 987 it does 60 a second against Brutus' Lead Sprinkler's 200.
- **Empty cup (Forgotten Warden + missing Energy Shield).** 3,000 missing Energy Shield buys a 34% deflect chance, about 14% less damage. You gave up 3,000 Energy Shield for it.
- **Oasis + Sacred Flow.** The downside does become free, but it is 29 points from the Druid start.
- **Cleansing Charm with Five Hollow Curses.** 'Immune to Curses' deletes your own damage bonus.
- **Beira's or a Dousing Charm + 'while Ignited' rewards such as Molten Carapace.** The charm removes the Ignite that the reward needs.
- **Doryani's Prototype, Brutus', Crown of Eyes + Iron Grasp on the Squire.** Real, but Jorgen and Lazy Exile already cover them; nothing to add.
- **Redflare Conduit on the Squire + Lochtonial Caress to share his charges.** The data's current gloves say 'Share Charges with Allies in your Presence', but a creator describes a 5-10% charge-chance roll on them in 1.0 (CARD-STAT-3072). The two disagree, so not confirmed. Kept as an idea.
- **Two Guards at once (flask + charm).** Only one Guard buff counts at a time; the smaller is wasted.
- **'Companion life' passives for the Squire.** His gem turns increased life into Toughness, so they add no life to share your hits with.

## Credits

Tooltip text and calculator: Path of Building (PoE2), MIT. Creator reports: PoE2 Companion cards, MIT, Copyright (c) 2026 PoE2 Companion Contributors.
