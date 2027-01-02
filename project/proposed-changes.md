# RespeKit: proposed changes

Examined 30 December 2026, ten portions, on the site as it stands. Nothing here is built. Damage figures are Path of Building sums.

## The road to "light maintenance only" (2 January 2027)

The mission is the owner's and stands in `CLAUDE.md`. Step 1 has the owner's yes (2 January 2027). The others are **proposed, not approved**; each waits for its own.

What was found, using the calculator as a visitor would (Chromium, level 65):

- **Our own templates are not finished.** "Make the best changes for me" was pressed on seven of them. Every one gained damage: Gas Arrow Infiltrator 4%, Lightning Arrow Deadeye 33% (4.8% less staying alive), Sunder Titan 40%, Ice Shot Deadeye 54%, Essence Drain Lich 56%, Cyclone Master at Arms 108%, Plants Oracle 327%. The other 38 were not tried.
- **Part of that is the button's fault.** It counts damage to one enemy, so it throws out what only helps against a pack (Chain on Essence Drain, Ricochet on Ice Shot).
- **Three buttons do nearly one job**: "Improve my tree", "Make the best changes for me", "Find uniques worth wearing". A finished build's page is 4,600 pixels tall on a phone, with over 100 things to press.
- **Trade links are fixed per skill and slot**, made for levels 41, 52 and 65. They do not ask for the line the gold line just named, and there is none for a character pasted from Path of Building or a skill without a page.
- **Gold lines stop at level 64, and nothing is measured against T15 maps.**

| Step | What changes | Done when |
|---|---|---|
| 1. Templates and gold line agree | Packs count as well as a boss; every template is improved by our own search | Pressing the button on any template finds nothing worth having, and a check holds it so |
| 1b. Start from anything | Name a skill or an item; the calculator finds the sets that compound with it, across gems, passives, ascendancy and uniques, and says why each works | A skill or item with a known strong set has it named, without being told |
| 1c. Heat (the owner's idea and yes, 2 January 2027) | One scale from dark to glowing for how much each of your picks carries the build, the same on passives, gems and gear: cold grey does nothing here, glowing carries it. The star stays “take this next”. It replaces the three shades of violet on your passives, adds no control, and red is never used, because red says “bad”. What the sums can't judge is not grey: it gets a mark of its own. | The strongest and the idle picks of a build are seen without reading a figure |
| 2. One way to improve | The three buttons become one list, best first; the page gets shorter | One press takes a visitor from a build to its next change |
| 3. Trade links that match | Each gear suggestion opens a search for that very line, on any character; how to turn on live search is said once | Every gear row has a link that asks for what the row says |
| 4. Templates to the endgame | Each build in stages: campaign, first maps, T15, on ordinary gear first | A player can follow one from level 1 to farming |
| 5. Patch day | One command re-runs every sum and names what changed | A patch is one run and one read |

## The short answer

**The look stays. The engine can be trusted.** About 30 suggestions were pressed, with four skills at two levels, and every one gave the gain it promised.

Three things hold the tool back:

1. **The answer is buried.** "What to change next" is the last panel on the page, 1,900 pixels down, beside an empty column.
2. **It loses your work.** One stray press can empty a character, and in several cases Undo can't bring it back.
3. **It guesses without saying so.** It assumes 75% Resistance, so a ring with +25% Fire, +20% Cold and +20% Lightning Resistance is told "no change".

## What the owner decided

30 December 2026, by question.

| Question | Decision |
|---|---|
| Who comes first | A new player with nothing to paste |
| The heart of the tool | **The tree and the options under it mirror each other.** Change a gem, gear or anything else, and the suggestions on the tree move, in their own colour |
| Gems | The tree marks the passives that match the gem's tags, and which of them help most |
| The balance | "A healthy mix of guidance and independence." Meaningful complexity, not complexity for its own sake |
| How much is suggested | The best few, always on. One switch shows everything that helps, another hides all of it |
| A build picked at level 20 | A gold path to follow, points taken by the player. It bends to fit the gear they have. Once they can equip the build's core items, it shows what to respec |
| Unknown gear | Assume the player doesn't know their stats, and that the gear is neither good nor bad. Guide without being pedantic or condescending |
| Danger of being one-shot | Not shown as an alarm. The suggestions quietly shift towards staying alive |
| Advice that can't be used yet | Folded, saying what is missing |
| The enemy | A boss of the player's level. In the campaign, areas are assumed to sit a few levels under the character, across the join between acts |
| Tier letters | Only when earned. The rest sit below as "Still working on" |
| Remembering | The browser remembers the character. Accounts, later, remember more |

**Still open:** whether the advice sits beside the tree, as in the sketch.

## The five changes worth making

### 1. The living tree

Sketch: `concept/living-tree/index.html`. Its figures and gold marks come from the site's own engine, for a level 41 Ranger with ordinary gear.

- **Violet** is what you have taken. A **gold star** helps you most now, a gold dot helps, and a hollow gold ring only matches your gem's tags.
- The panel beside the tree holds the same answer in words: two figures and three things to change.
- Gems, gear and the rest sit under the tree. Changing one moves the gold.
- **Staying alive is mixed in quietly.** When the character is easy to kill, more stars point to survival. Pressing one says why in a few words, such as "Lets you survive a bigger hit", because a star that gives no damage would look like a mistake.
- **Goes away:** the green colouring, the radar beside the figures, "Worth a look" as a box of its own, and "Compare from here". Four of the six figures fold.
- **Where it already works:** Path of Building colours the tree by worth. Tag marks beside measured worth were not found elsewhere, so that part is new.
- **Risk:** matching a tag is not the same as helping. The two marks must never look alike.
- **Size:** large. It is built in steps: gold marks, then the panel, then tags, then the quiet shift.

### 2. A path that grows with you

Pick a build and its route glows gold up to your level. You take the points.

- **While levelling,** the route bends to the gear you have entered.
- **When you can equip the build's core items,** the tree shows the change: points to give back, points to take, and how many of each.
- **Goes away:** the tree that empties below level 65.
- **Built (30 Dec 2026).** Lower the level of a build or a skill and the tree is bare, with a gold line as far as your points go. The line is picked live from the skill's own three trees and strong passives close by, with the gear you have on, so other gear moves it. At level 65, or later where a build's own items ask for more, it turns into "Give back 14, Take 75", and one button makes the change.
- **Measured** against "Improve my tree" on 16 skill and level pairs (nine skills, at levels 14, 20 and 40): in 7 the full search found nothing better, and in the rest it found 3% to 18% more damage. The line took 0.4 to 1.4 seconds, the full search 1.6 to 7.
- **Judgement calls:** a passive you would have to give back later has to be worth 15% more before the line goes there. A picked build's own items are put aside until its finished tree is within reach. A skill page's link at level 41 still opens with that page's steps taken, because its figures are for them. With every point spent, a star's card rings in red the passives that do least. What a respec costs in the game is not sourced, so it isn't said.
- **Not in it yet:** builds with no main skill we can count have no line, because there is nothing to measure. Comet's page still shows a different finished tree from the one its button opens; the line leads to the one that is open.
- **Risk:** the build orders we hold were made for level 65. Each is compared with "Improve my tree" at levels 14, 20 and 40, and Comet's file is corrected first. What a respec costs in the game must be sourced.
- **Size:** large.

**Skill slots (the owner, 30 Dec 2026): built.** A build has nine skill slots for skills and Spirit gems. The count comes from Path of Building's 1.0 data: 9 for everyone, 1 more for each Unset Ring, 2 more for the anoint Augmented Flesh, which makes 13.

- **To settle:** the owner says 13 and 16 with Gemling Legionnaire. Early access gave Gemling 3 more slots, which would make the 16, but the 1.0 passive tree in Path of Building shows no such line. The calculator follows the owner: 3 more when Gemling Legionnaire is chosen (`GEMLING` in `also.js`).
- A Spirit gem or a curse counts in the sums. Any other skill holds its slot and is marked "not counted": Path of Building would treat it as always on, and Barrage alone would then double the damage.

### 3. Assume ordinary gear, and say so once

Empty slots hold plain gear for the level, not good and not bad. A real item replaces it, so the item's worth shows. Resistances start from what plain gear would give, not from 75%.

- **Goes away:** the boxes for assumed Life and Resistances.
- **Risk:** "ordinary at level 14" is our judgement, and gets one short label: "our guess".
- **Enemy level:** the known formula puts the window at 3 levels early on, 5 from level 32 and 6 from level 48 (3 plus a sixteenth of your level). Guides say it holds in this game; no official source was found.
- **Size:** medium.

### 4. Make Builds help you choose

![Proposed](../concept/changes/builds.png)

The radar's corners get names. Each card says what level it starts from, because only 5 of 28 are playable by level 22. A class filter goes on top. Builds with no tree or no figures yet sit below as "Still working on".

A letter has to be earned: a tree you can follow, and most of the damage counted or proof that players do well with it. Plants Oracle is A although most of its damage isn't counted, while Kelari Disciple has the same average and is held at B.

- **Goes away:** 28 copies of the same link, and the empty boxes round each tier.
- **Where it already works:** Maxroll filters by class and marks levelling builds.
- **Size:** small.

### 5. One plan for each skill, not two

Comet's page builds to 3,093 damage with 27 points. Its button "Change this build in the calculator" opens a different build with 88 points and 7,406. The player can't tell which one to follow.

The living tree becomes the one plan. The page keeps what the calculator lacks: "How it plays" and "If yours isn't working".

- **Goes away:** the three level copies on 104 pages.
- **Risk:** this is the largest job here. The ordered steps must work in the calculator before anything is taken off the pages.
- **Where it already works:** ExileSmith shows levelling steps inside its planner.
- **Size:** large.
- **Built so far, 30 December 2026:** the ordered steps in the calculator ("What to do in the game"): gems by what each adds, then every passive in order of what its road gives for the points, with the damage after it and the level it fits. The file for the game uses the same order.
- **The smaller menu, 30 December 2026.** Three links: Calculator, Builds, Look up. "What a patch changed" and "How we work it out" are at the foot of every page. Look up holds the skills and the unique items, with a switch between them. Skills ask your class first (a Witch sees 21), then what you hold; the game's other tags are folded. "Good for maps" and "Good for bosses" stand beside the name. The page comparing skills and the jewels page are gone, and the items page no longer asks "Keep it or sell it?".
- **Your character is remembered, 30 December 2026.** The build you make or paste is kept as you go, and is open when you come back. A link you only look at does not take its place until you change something on it. "Start a new build" clears the screen, and "Your characters" lists the last 8, each with Forget. It all stays in the browser; nothing is sent.
- **The old plans are off the 104 skill pages, 30 December 2026.** A page holds how the skill plays, what to try when it isn't working, its star, and one button to the calculator. Below level 65 the calculator now opens our one tree up to your points, best first, in place of a second small tree. Against the old 27-point plan, by damage: at level 20 between 0.80 and 1.96 times as much for the lowest and the middle skill, at 41 from 1.26 and 2.56, at 52 from 1.99 and 3.37. The trade searches moved into the calculator's gear rows.
- **Gone with the old plans:** the list of unique items and helping skills on each skill page. The items page and the calculator still have them.
- **Advice tried on made-up characters** (`tools/coach.mjs`: other classes, stray points, poor supports). Every row gave what it said. Two faults found and mended: staying alive never came up, and a tree that went astray was never offered our finished one. Not tried: pasted gear, bad gear, a level below 65 with a finished tree in mind.

## Repairs that need no decision

Plain faults, fixed in small groups, worst first.

| What is wrong | Harm |
|---|---|
| Choosing another class wipes the tree, with no Undo | High |
| Pasting a code over a build loses that build, with no Undo | High |
| Pressing "Calculator" in the menu empties the character | High |
| No game build file opens, not even our own (one broken line of code) | High |
| It spends Spirit you don't have: Comet reached 160 below zero and showed a gain | High |
| Danger doesn't show under "For damage": a character with −30% Resistances saw "Nothing wasted" | High |
| "Nothing wasted" beside waste: of 11 useless passives, 1 was caught | High |
| Item search says our own two best items don't exist | High |
| Shared links can silently show a different build after we improve a tree | High |
| 10 of 28 build cards lead to a view with no skill and no figures, without warning (3 opened, 7 read from their links) | High |
| The code for Path of Building carries our guesses inside it, and the boxes to undo them disappear | High |
| "What to do in the game" lists nothing from Comet's 88 points | High |
| Spectre costs are out of date for 470 of 609 (Path of Building corrected them on 29 December) | High for minion players |
| Nine builds have no order of points and no game file: label them now | High for those |
| Full screen has no Undo and doesn't show points left | High |
| The same build shows two damage figures (Sunder: 29,158 and 55,586) | Medium |
| Search finds nothing for "coment" | High |
| Ascendancy points say nothing of where they come from. *Settled by the owner, 30 December 2026: no level unlocks them. They come from the Trial of the Sekhemas and the Trials of Chaos, first in Act 2 (early to mid 20s), next in Act 3 (around the mid 30s). So nothing is blocked, and below level 35 the page says it in one line* | Medium |
| "Start over" and "Start again" sit together and do different things | High |
| The team's brief still describes the site as it was before the calculator | High for us |
| Orb prices are from 27 December and never refresh | Low, growing |

## Portion by portion

| Portion | Verdict | Keep | Change |
|---|---|---|---|
| **Opening** | Works, with faults | The logo in the tree, and the ascendancy travelling to the middle | Class names on the ring can be pressed. Phones get ten class buttons, because the ring there has no names |
| **Tree** | Works, with faults | Speed: a passive's worth shows in 0.3 seconds. The dotted way to a far passive | Names show near where you stand. The best picks become gold stars, since green alone disappears in greyscale |
| **Figures and advice** | Right sums, wrong order | Opening a figure to see its sum | Change 1 |
| **Gems, gear, sharing** | One part broken | Pasting several items at once | Change 3, and one button to wear everything pasted |
| **Builds** | Fine at 65, drops levellers | Letter tiers. The top of each build page | Changes 2 and 4. Each build page gets one main button: open this tree |
| **Skills** | Accurate, but a second plan | "How it plays", "If yours isn't working" | Change 5. A Witch sees her 21 skills first, not all 192 |
| **Unique items** | Weak | The game's wording beside ours | "Keep it or sell it?" is answered for 2 of 507 items, so the page stops asking it |
| **Look and words** | Strong at the opening, fades after | Colours, contrast, the star chart | The star chart reaches laptops and phones. The ten wordiest places go from 482 words to 92 |
| **Facts** | Current with game 1.0.1, apart from Spectre costs and two new support gems | Dates and sources | One line on each page: game version and date of the data |
| **Under the hood** | Sound, but unguarded | Quick to build, same result twice | No test opens the calculator, so a redesign could break it unseen. One browser check comes first |

## What I would take away

- **From the menu:** six links become three: Calculator, Builds, Look up. "Patch" and "How we work it out" stay at the foot of each page.
- **Dropped:** the page comparing skills, and the jewels page. The calculator already tries both jewels. "Good for maps" and "Good for bosses" stay as tags on the skill list.

## Settled unless you object

- One click takes a passive and one click gives it back, for mouse users, with Undo and Redo. Phones keep the preview.
- An old link opens what still exists and names what is gone.
- Weapon Set points are marked on pasted characters but can't be edited yet.
- Search offers "Did you mean Comet?"

## Order of work

1. **A browser check** that guards the figures, then **links that can't change build**, then the other repairs. *Built 30 December 2026.* Left for later steps: a Path of Building copy that carries our guesses (step 2, done), and two damage figures for one build (steps 4 and 5).
2. **Ordinary gear and the right enemy** (change 3). The suggestions are only as good as these. *Built 30 December 2026.* Our judgement in it: how much Resistance plain gear holds at each level, and the enemy put at the middle of the experience window (2 levels under you early, 4 by level 64). At 65 and above no damage, Life or score changed. Spirit from gear is still a figure you can change, and still travels to Path of Building as a line.
3. **The living tree** (change 1). **Built 30 Dec 2026.** Judgement calls made on the way:
   - The panel sits beside the tree as in the sketch, and on a phone the tree comes first, then the figures, then what to change.
   - A star is given for the most gain for each point, at most five, each on a way of its own. A passive that asks for something, such as an enemy within 2 metres, never gets a star; it still shows as a dot.
   - Easy to kill is measured in ordinary boss hits, because Path of Building's sums hold no size for a boss's big slam. Under twenty of them to die gives one of the five stars to staying alive, and under ten gives two. Those limits are ours. Every figure shown is the plain one.
   - Tags are read from each passive's own words. The best few show rings on the big passives only.
   - "Worth a look" is now a folded line under what to change next, and passives that do nothing are ringed red.
   - On a phone (the owner, 30 Dec 2026): the button stands beside the passive, a second tap on the same passive takes it or gives it back, it lights up before the sums are done, and scrolling past the tree no longer opens it.
4. **The path that grows with you** (change 2), then **Builds** (change 4). The path and the nine skill slots: *built 30 December 2026.* Before Builds, the owner asked for **skills that work together** and **a main skill**. *Built 30 December 2026.*
   - The chart is `data/combos.csv`: what gives a state (Overgrown, an Infusion, a charge), what uses it, and which uniques stand in for it. Every row names the line in the game's data it rests on, and all were checked against Path of Building's 1.0 data and an export of game version 1.0.1.
   - A skill in a slot that always gives the state turns it on. One that gives it by chance, on a kill or only now and then is drawn with a broken line and not counted; it can be switched on by hand. An Infusion or a charge is counted as ready for every use, and the page says so.
   - Entangle's vines are counted in the calculator: three hits a second on one enemy, six when Overgrown. That rate is our reading of the gem's lines, and the page says so. Its own page still leaves them out.
   - Where nobody can say how many of the extra hits land (Fireball's ring, Rain of Arrows), the slot says what happens and that it is not counted.
   - The first slot is the main skill, and any skill in a slot can be made the main one. A passive that keeps you alive only by way of a gem beside it (a curse, a shield) is never suggested.
   - Plant passives light up for Plant skills.
   - **Practice packs** (the owner, 30 Dec 2026). *Built 30 December 2026.* Mapping scores are tried on packs of 3 to 6 at three stages: the last acts (level 60), Tier 1 maps with no modifiers (65) and Tier 15 maps with six (79). Each pack can be ordinary, Magic or have a Rare monster. The chart is `data/foes.csv`.
   - From the game's data: Life by level and rarity, what each modifier does, how many can be rolled. Our judgement: how many packs are Magic or Rare, and that a Rare monster has two modifiers before hard maps and four in them. Not counted: modifiers that heal, shield the pack, only let you hurt it from close by, or weaken Critical Hits and Curses.
   - Packs take longer to kill than the old six, so the marks for 10 and 0 moved with them (3.3 and 18 seconds). It stays in the background. Under Damage, "If they resist it" shows what is left at 0, 25, 50 and 75% Resistance.
   - **Jewels** (the owner, 30 Dec 2026). *Built 30 December 2026.* From level 20 the list of what to change next can name a jewel: the best two lines that come on one kind, at their lowest rolls, in your empty socket or in one up to five points away. The way there and the points given back for it are counted, and it is left out where the points do more elsewhere. Lines that need a condition are left out, and so is taking damage from Mana before Life, because our figures can't show the Mana it costs. A Time-Lost jewel is tried the same way and named only where it does clearly more. No passive that saves Mana is given back for one.
   - Tried by hand on all 104 finished trees first: a socket and a two-line jewel beat the passives it replaced on 85, by 2.6% damage at the middle, and lost on 14, mostly where the socket is four or five points off. The finished trees on the skill pages don't hold jewels yet: that comes with the Builds page.
   - A mend, found while filling the finished trees: on Blood Hunt and Molten Blast the passive given back held up another one, so "Use it" lost damage. The way to the socket is now taken first.
   - **The Builds page.** *Built 30 December 2026.* Corners named, start level on every card, a class filter, no boxes, and "Still working on" below. A card opens the build's own page, which has one main button: Open this tree. The corners use the same words as the "Best at" buttons, not the sketch's shorter ones.
   - The letter rule, held for every build alike: a tree and figures, and either most of the damage counted or proof from players. 14 of 28 earn one. Plants Oracle lost its A until its damage is counted, and Demon Magus and Squire Knight theirs until they have figures. "Best at" sorts only the lettered ones.
   - **Five of the fourteen builds left are lettered** (30 December 2026): Plants Oracle, both Whirling Blades builds, Doom Toads and Radiant Grief. Shrapnel Trap and Companion have a tree and stay below, since most of their damage isn't counted.
   - **An A needs backing** (the owner, 2 January 2027): players, the ladder, or a sum that holds all of the main skill's damage has to speak for the build, not our own reading alone. Arc went from A to B; no other letter moved.
   - **Popularity counts as proof** (the owner, 30 December 2026): a build that 2% of all players run gets its letter even where our damage is an estimate or half counted. Few players never lower a build. This letters Squire Knight, Oil Grenade and Demon Magus.
   - **Finished trees hold a jewel now:** 14 of the 18 builds with figures, and named on 90-odd skill pages with the damage before and after. It is the very jewel the calculator names there, kept in `data/tree-jewels.json`. Skill scores are still measured without it.
   - Not in the skill chart yet: what ascendancies and passives give, supports in other slots, and how often a state really comes round.
5. **One plan for each skill** (change 5), the smaller menu, and remembering the character.
6. **The look carried through** to every page. *Built 30 December 2026.*
   - The star chart shows on laptops and phones too, faint, in the top corner. "How we work it out", the Minion pages and the build pages fold their long parts, and a link to a folded part opens it.
   - The game version and the date of the data are in one line at the foot of every page.
   - The original ten wordiest places had mostly gone with the pages dropped in step 5, so the count was taken again: the ten longest notes under "How it plays" show 127 words where they showed 749, the rest one press away.
   - **Credits and licences have one page** (the owner, 30 December 2026), linked from every foot, with each licence in full. The other pages no longer carry them. Grinding Gear Games' sentence stays at every foot: it is a notice, not a credit.

One at a time. Each is shown to the owner before the next starts.

## The three main risks

| What could happen, and to whom | How we would notice | Answer |
|---|---|---|
| Moving panels breaks a sum, and a player trusts a wrong number | The browser check compares figures before and after each change | Shrink |
| A newcomer still meets too much, because things folded instead of going | Words on the first view are counted before and after. They must drop | Avoid |
| Early levels show weak trees, because the order was made for level 65 | Damage at 14, 20 and 40 is compared with "Improve my tree" | Shrink. Where it is far worse, that build says so |

## Not checked

- The live game, including whether it accepts our build files.
- Real phones, Safari and Firefox.
- What a level 14 character can really own: Path of Building doesn't say.
- Mobalytics' planner, which refused us. No rival tool was used hands-on.
