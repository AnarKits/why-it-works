# RespeKit: proposed changes

Examined 30 December 2026, ten portions, on the site as it stands. Nothing here is built. Damage figures are Path of Building sums.

## The short answer

**The look stays. The engine can be trusted.** About 30 suggestions were pressed, with four skills at two levels, and every one gave the gain it promised.

Three things hold the tool back:

1. **The answer is buried.** "What to change next" is the last panel on the page, 1,900 pixels down, beside an empty column.
2. **It loses your work.** One stray press can empty a character, and in several cases Undo can't bring it back.
3. **It guesses without saying so.** It assumes 75% Resistance, so a ring with +25% Fire, +20% Cold and +20% Lightning Resistance is told "no change".

## The five changes worth making

### 1. Put the answer beside the tree

![Today](concept/changes/before.png)

![Proposed](concept/changes/after.png)

The two figures that matter stay on top. Under them: what to fix first, then three things this character can use now. Everything else waits in four tabs under the tree. On a phone, this panel sits straight under the tree. Your choice of how strict the warnings are moves here too.

- **Goes away:** the radar beside the figures, "Worth a look" as a box of its own (its warnings become "Fix first"), and "Compare from here". Four of the six figures fold.
- **Where it already works:** PoE MVP opens on three changes to make first.
- **Risk:** wrong advice in a better place looks surer. So the bad advice and the hidden guesses are repaired before this is built. Which support gems a level 14 can get still has to be looked up.
- **Size:** medium.

### 2. Let the tree follow the level

Today the Comet build opens with 88 points lit. Type level 20 and they all go: "0 of about 23 points spent". New players spend their whole first run levelling.

Instead, level 20 lights the first 23 points, in the order the build takes them. That order already exists for 19 of the 28 builds, inside their game files.

- **Goes away:** the empty tree, and the note explaining it.
- **Risk:** the order was made to be good at level 65, so early figures may look poor. If they do, the page says so. Comet's file also holds a wrong skill, so each file is checked first.
- **Where it already works:** the game's own build files give each passive a level.
- **Size:** medium. A pasted character needs its level unlocked as well.

### 3. Stop guessing in silence

Our guess about your gear moves into the gear slots, marked as a guess. Paste a ring and it replaces the guessed one, so you see what it is really worth.

- **Goes away:** the boxes under "What these sums assume" for Life and Resistances.
- **Risk:** how much each slot should hold is our judgement. No other tool was found doing this, so it counts as new.
- **Size:** medium.

### 4. Make Builds help you choose

![Proposed](concept/changes/builds.png)

The radar's corners get names. Each card says what level it starts from, because only 5 of 28 are playable by level 22. A class filter goes on top. Builds with no tree or no figures yet say so.

The letters also need one honest rule. Plants Oracle is A although most of its damage isn't counted, while Kelari Disciple has the same average and is held at B.

- **Goes away:** 28 copies of the same link, and the empty boxes round each tier.
- **Where it already works:** Maxroll filters by class and marks levelling builds.
- **Size:** small.

### 5. One plan for each skill, not two

Comet's page builds to 3,093 damage with 27 points. Its button "Change this build in the calculator" opens a different build with 88 points and 7,406. The player can't tell which one to follow.

The calculator becomes the one plan. The page keeps what the calculator lacks: "How it plays" and "If yours isn't working".

- **Goes away:** the three level copies on 104 pages.
- **Risk:** this is the largest job here. The ordered steps must work in the calculator before anything is taken off the pages.
- **Where it already works:** ExileSmith shows levelling steps inside its planner.
- **Size:** large.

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
| All 8 ascendancy points can be spent at any level | Medium |
| "Start over" and "Start again" sit together and do different things | High |
| The team's brief still describes the site as it was before the calculator | High for us |
| Orb prices are from 27 December and never refresh | Low, growing |

## Portion by portion

| Portion | Verdict | Keep | Change |
|---|---|---|---|
| **Opening** | Works, with faults | The logo in the tree, and the ascendancy travelling to the middle | Class names on the ring can be pressed. Phones get ten class buttons, because the ring there has no names |
| **Tree** | Works, with faults | Speed: a passive's worth shows in 0.3 seconds. The dotted way to a far passive | Names show near where you stand. The best picks become small stars, since green alone disappears in greyscale |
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

1. **A browser check** that guards the figures, then **links that can't change build**, then the other repairs.
2. **Honest guesses** (change 3).
3. **The answer beside the tree** (change 1).
4. **The tree follows the level** (change 2), then **Builds** (change 4).
5. **One plan for each skill** (change 5) and the smaller menu.
6. **The look carried through** to every page.

One at a time. Each is shown to you before the next starts.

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
