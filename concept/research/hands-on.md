# Hands-on test of four rival sites, 27 December 2026

Tested with one Chromium browser on Linux, 1280 and 390 px wide, no accounts, invented character only.
Counts: 9 passed, 9 failed, 6 not tested. Everything about the live game is not tested.
Labels: SEEN = I saw it on screen or in the browser's own traffic. STATED = the site says so. INFERRED = my reading.

Rules check: robots.txt on all four allows the pages I opened (SEEN). I did not find a terms page on any of them, or a line ruling out automated visits. I called no /api/ address myself; pages made their own calls. Pastes: Exilebuild 0, PoE Engine 3 (A twice, B once), ExileSmith 2, Build Mentor 2.

## Results

| ID | Test | Exilebuild | PoE Engine | ExileSmith | Build Mentor |
|---|---|---|---|---|---|
| T1 | Accepts build A without an account | not tested (account needed) | passed | passed | passed |
| T2 | Shows 990 Guard | not tested | failed: only the charm's own text, 495 | failed: only the charm's own card, 495 | failed: no Guard figure in the verdict (charm card not opened) |
| T3 | Warns that a line was not read | not tested | failed | failed | failed |
| T4 | Does not advise filling the empty charm slot | not tested | not tested: gear changes were switched off in the run | passed (slot marked "empty" with a plus, no advice) | passed |
| T5 | Calls B worse than A | not tested | failed: same | failed: "The build's numbers won't change." | failed: same verdict |
| T6 | Fits 390 px, no sideways scroll | passed (published build page only) | passed (front page only) | passed (result page) | passed (result page) |

T2 and T5 are judged against tooltip arithmetic, not against the game.

## Faults in our own test character (fix before using it again)

1. SEEN in the file: build B holds the Ruby Charm twice, in Charm 1 and in Charm 3 (not active). Build Mentor counted 11 items; ExileSmith listed Charm 3 as a change. It did not alter any figure I saw.
2. STATED by ExileSmith: an Act 2 quest (Valley of the Titans) gives "+1 Charm Slot" with either choice, and the site shows three charm slots. If so, a real level 90 has three, A has two empty (1,485 Guard by the same sums) and B one (990). B is still worse, but 990 and 495 would be the wrong figures. Needs checking in the game.
3. SEEN: the character has 35 of the 137 Dexterity it needs, 11 passive points and no ascendancy. Those are its real first problems, and louder than the charm.

## Exilebuild

- SEEN: importing and the planner both lead to "Create your free account". "Open in the planner" on a published build does too. Stopped there. I read the front page, "How we measure", the build list and one published Deadeye.
- STATED: every number is "calculated on our servers by our own engine", built on Path of Building "and add rules of our own where a PoE2 mechanic isn't modelled yet".
- STATED: "Some lines can't be calculated at all yet (many charm triggers, Remnants, some ascendancy passives). Those count for nothing in the numbers, and the build page says so where it matters." On the one build I opened I found only: "A flask or charm counts in your numbers only while it's switched on."
- STATED: new uniques come from the game's files; which lines they carry from poe2db (CC BY-NC-SA 3.0) or the PoE2 wiki.
- Hosts SEEN: exilebuild.com, static.cloudflareinsights.com.
- Learn: a public, plain list of dozens of places where its numbers differ from Path of Building, each with the reason. Settings that depend on play are off unless set.
- Weak: the promise on the front page cannot be tried without an account; the published build page shows figures but no advice. "Never estimated" sits badly with its own list of assumptions.
- Look: dark blue-black, old-style serif, thin gold lines. Suits the game best of the four with ExileSmith (taste).

## PoE Engine

- STATED at the import box: "Your build is saved in this browser." SEEN: no request carried the code.
- SEEN: import took 3 actions and about 2 seconds. It showed 272 damage and 4.91k effective health. INFERRED: these are read from the code, not recalculated, because they match the figures saved in it.
- SEEN: it lists Magnum Opus under "Key passives & uniques" with its full line, and says nothing about whether it counts.
- SEEN: optimiser, "Quick Tune", supports, tree and anoint only (its default is the longer "Max Out"): 33.8 seconds on its own clock. Result: damage 159 to 1,618 (+917.6%), effective health +0.5%. It chose Deadeye and filled 111 passive points.
- SEEN: under "Amulet anoint diff": "− Allocates Magnum Opus", "+ Allocates Feathered Fletching". No word on what the old anoint did or that its charm bonus is lost. The swap may still be worth it (damage rose from 1,166 to 1,618 at that step); the fault is that the price is not mentioned.
- SEEN: the first screen says 272 damage, the optimiser's "original build" says 159. No explanation found.
- Good: "Unmet DEX 35/137" in the results; before and after table; exact list of what changed; Stop button; notes such as "Auto-optimizing Deadeye ascendancy (8 pts)".
- Weak: no reason per change; "Engine Score -256.6 to -23.0, +91.0%" means nothing to a newcomer; many switches before the button; "None" as the build's name when there is no ascendancy.
- Compare (SEEN): A and B both Fitness 14.0, 272, 4.91k. Charms are not in the comparison.
- Doubt (STATED): "Path of Building 2 still misses some sword, dagger, trap, Duelist, and Shadow bonuses. Affected builds may rank lower than they perform in game." and "Check the skills and gear in Path of Building 2 before spending currency."
- Method: runs its own copy of Path of Building with open community fixes and "temporary" patches (STATED), in the browser (STATED and SEEN: it loads a Lua engine and a Python engine). Hosts SEEN: poeengine.com, cdn.jsdelivr.net, unpkg.com, cloudflareinsights.com, static.cloudflareinsights.com.
- Look: dark, gold buttons, good at phone width; the result reads like a stock trading screen (taste).

## ExileSmith

- STATED: without an account, builds are "stored only in your browser"; the code "is sent to our server only for the calculation and is not stored". SEEN: the page posts the code to its own build-calc address.
- SEEN: 2 actions, first answer in under 5 seconds: 272 damage, life 1,870, effective health 5,333, survivability E.
- INFERRED: life is 1,870 and not the 1,680 in our code because it counts all the campaign's fixed life rewards ((1,680 + 20) x 1.10). It does show a list of quest rewards, but I saw no note that it changed the figure.
- Its nearest things to advice (it gives no ranked list): "Weak spot — physical damage: a single boss hit kills (you take 54% of such a hit)"; "Dexterity needs 137 ⚠ 35"; "103 unused: quest rewards not taken (+2 each) or points not allocated"; "8 short: about 4 ascendancy trials not done". All sound for this character.
- Why (SEEN): point at the grade and it shows the whole sum, the table of grades, "D needs 0.80 — 0.21 short. What raises it: armour, more life and ES, evasion, deflection or block." Best explanation of the four.
- Doubt (SEEN): "Not counted: Ghost Dance (PoB2 doesn't model it either), mana regen, flasks and damage over time." Guard and charms are not named there, so a reader may think they count.
- Compare (SEEN): "The build's numbers won't change." Then the changed charm slots. Flat wording, wrong by the tooltip.
- Weak: a long page and no single next step; "0.54^0.40 × 0.63^0.60" is too much for a newcomer; at phone width the grade box covers most of the screen.
- Sources: calculation by the Path of Building 2 engine, "checked against poe.ninja"; orb prices from poe2scout, hourly (STATED). Licences page credits Path of Building, Exiled Exchange 2 and NeverSink's filter (STATED). Hosts SEEN: exilesmith.com, web.poecdn.com (item pictures).
- Overlay (STATED, not tried): "One screenshot per manual key press. The program does not touch the game's memory, files or network and presses nothing for you."
- Look: near-black with warm gold and small capitals. Calm and serious.

## Build Mentor, Gear Check

- STATED: "Your gear and its history are kept in this browser only". SEEN: no request after pressing Load code. INFERRED: the check runs in the page and uses no damage engine.
- SEEN: 2 actions, under 4 seconds. "Offence Good", "Survival Good survivor", "Harmony Strong", "You're on the right track."
- That verdict is unsound here. The character cannot meet its gear's Dexterity, and ExileSmith measures one physical boss hit as deadly. Gear Check counts resistances and whether pieces carry life; it did not mention Dexterity, the empty second ring or the empty flasks.
- Advice, word for word: "Body armour (Test Vest): rolls about 2 tiers below what its item level allows · 2 open slots: room to craft more"; "Amulet (Fireflower): 1 stat that doesn't help: +4 to Level of all Fire Skills"; "Weapon (Test Bow): 3 open slots: room to craft more". The first and third are fair. The amulet one is true but silent on the anoint, so a player may swap the amulet and lose Magnum Opus.
- B against A: same verdict, word for word.
- Good: three lines and at most three slots, each with one reason; phone and console steps; an item-by-item tick or warning; keeps a history for the next visit.
- Doubt (STATED): "Your passive tree can add more, so treat a small shortfall as a check, not a verdict." It is said about resistances only, not about the green verdict.
- Sources: plans "from real guides by experienced players", "checked with Path of Building's own calculations", and its own engine, which builds the most requested skill sets overnight; poe.ninja prices fetched by its server (STATED). Badge says "Patch 1.0.0 data" while two others say 1.0.1. Hosts SEEN: buildmentor.org, fonts.googleapis.com, fonts.gstatic.com, cloudflareinsights.com, static.cloudflareinsights.com.
- Look: dark with a painted background; the drifting sparks cross the text and distract (taste).

## Across the sites

- Boss resistances disagree. Exilebuild: Fire 6%, Cold 6%, Lightning 9%, Chaos 0%, "read from the game's own files". PoE Engine: 24%, 0%, 12%, 0%, "client resistance mean". ExileSmith showed 50% Lightning for pinnacle bosses. Damage figures from different sites cannot be set side by side, and I do not know which is right.
- Ways round closed game accounts (STATED by ExileSmith): "Signing in with a Path of Exile account will come once GGG opens access for sites again." Until then the player copies the code from their own poe.ninja page (public profile, ranked character), or uses Path of Building's Import character.
- Ways round Path of Building's gaps: own rules on a server (Exilebuild), unmerged community fixes (PoE Engine), or no engine at all (Gear Check).

Screenshots: exilebuild-1280.png and -390.png (a published build), poeengine-1280.png (A) and -390.png (front page), exilesmith-1280.png and -390.png (B, grade open), buildmentor-1280.png (A) and -390.png (B).
