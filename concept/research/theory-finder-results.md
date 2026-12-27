# Theory-finder, rebuilt on GGG's own tooltip links (27 Dec 2026)

Everything here comes from game text for patch 1.0.1. Nothing was tried in the game.

## How it works now
1. Every line on our list is matched to the game's own text, which marks the words that link to a tooltip. Matched: about 99% of passives, 92% of uniques, all rare-item lines, runes and skill lines, 64% of support lines, 33% of basic charm lines. The rest fall back to matching by wording.
2. Each line is read for what it needs, what it causes and what it multiplies, and on whom (you, an enemy, an ally).
3. Pieces join where one causes what another needs. Rare joins rank first.
4. It refuses two items for one slot, two ascendancies, and passives that are locked.

## How good is it
- Known combinations: it reconnects 12 of 15 with no names given. The reading rules were improved while looking at these 15, so this score flatters it.
- Unseen test: 3,000 pairs of pieces that PoE2 Companion's video cards list together, against 3,000 random pairs. Rare joins (score up to 200): 3.3% of real pairs, 0.3% of random ones. All joins: 20.8% against 5.7%.
- So a rare join is a real signal, but the finder misses most pairs, and most of what it lists is still noise. Of the 75 top leads read by eye, 3 were kept.

## New leads (all THEORY)
**1. Stand still and be safe.** Gifts from Above (ring, level 35): "You have Consecrated Ground around you while stationary". The game says that ground regenerates 5% of maximum Life per second and halves Curses on you. Emergent Vigour (boots rune): "Hits against you have no Critical Damage Bonus while on Consecrated Ground". Two pieces, no passives. For anyone who attacks standing still, from level 35.
Weakest link: do you count as stationary while attacking or casting on the spot? Not found together in the video cards.

**2. Bring your own Blood Ground.** Vaal Standard: placed Banners create Blood Fields. Sanguine Rite: "Gain 1 Satiated each second while standing on Blood Ground". Ten Satiated is 20% of damage as extra Physical and 10% Life. Vampiric Embrace: "You have Onslaught while at maximum Satiated" (20% skill speed, 10% movement speed).
Weakest link: a field comes every 8 seconds and Blood Ground lasts 4 by default, so does Satiated (8 seconds) stay at ten? Players already use Sanguine Rite with Blood Ground; the banner route was not found in the cards.

**3. One charge, two kinds of blast.** Spire of Ire (spear, level 61) and the Amazon's Elemental Surge both fire "When you Consume a Charge", and both are spent by the next thrown attack. Charge Regulation eats one of each Charge every 10 seconds by itself.
Weakest link: does Charge Regulation's own upkeep count as you consuming a Charge? Not found together in the video cards.

## Recheck of the two lists
- All 149 quoted lines are current. 148 were matched to the open game-text export; "Has 4 Augment Sockets" only to our own list.
- Squire Takes a Share: remove Trusted Partner. It is locked to one Druid ascendancy, the Oracle.
- Class table, Druid: remove Scent of Blood, for the same reason.
- Magnum Opus is anoint-only, and an amulet holds one anoint. Those entries already say so.
- Attribute needs to print: Foxshade 10 Dexterity, Wanderlust 17 Intelligence, Edyrn's Tusks 21 Strength, Thrillsteel 40 Strength, Greymake 7 Strength and 7 Dexterity, Crown of the Victor 7 Strength and 7 Intelligence, Doedre's Tenure 22 Intelligence, Elevore 48 Dexterity, Scold's Bridle 71 Intelligence, Starkonja's Head 71 Dexterity, Liminal Coil 114 Intelligence.

## Unsettled: how many charm slots can you have?
The game's own Charm text says "The maximum number of Charm slots is capped at 3". Path of Building allows six, and PoE2 Companion's notes say six. If it is 3, Burning Shield tops out at 1,485 Guard, not 2,970, and Spirit Paid Twice with six empty slots falls too. Use the 3-slot figures until someone sees more than three slots in the game.
The Act 2 quest at the Valley of the Titans gives one slot, so a two-slot belt already makes three.

## Sources
- GGG's passive tree export: https://github.com/grindinggear/poe2-skilltree-export
- RePoE (MIT): https://github.com/repoe-fork/poe2
- Path of Building PoE2 (MIT), PoE2 Companion (MIT)
