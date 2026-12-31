# Putting things in, taking things out

**What it is for:** put in what you own, leave with something usable in game.
**Verdict:** broken in one place (no `.build` file opens); works with faults elsewhere.

**Whole job:** Lightning Arrow, level 14, five pasted pieces, one support, 13 passives, out as a `.build` file. 13 presses, one paste, about 480 words in the panels used. Damage 33 to 118.

| Out, then back in | Same build? |
|---|---|
| Link | Yes, all six figures |
| Path of Building code | Yes: six figures, gear, gems, tree |
| `.build` | Won't open |

**Keep**
- Several items in one paste, each weighed before it is worn. Ctrl+Alt+C text reads too.
- Plain refusals: unidentified, wrong weapon, too high a level, flask, unreadable line.
- Exact round trips by link and code.

## Faults

| What happens | How to see it | Cause | Harm | Fix |
|---|---|---|---|---|
| **No `.build` file opens**, ours or the site's own. Compare hangs on "Reading theirs" (seen once) | Open `planner/arc-tough.build` | `calc.js:165`: a comment swallows the rest of its line, since 29 Dec (`83227f5`). With the line split, in my browser only, it opened | High | Small |
| **Resistance on gear is worth nothing.** A ring with +25% Fire, +20% Cold, +20% Lightning says "no change"; with Resistances set to 0%, +24% | Paste one at level 14 | 75% is already assumed and pasting never lowers it. Assumed Life (103) also stays on top of pasted Life. A line of text asks the player to fix both: `gear.js`, `still()` | High | Medium |
| **The code for Path of Building bakes our guess in:** 103 Life and 135% Resistances. Pasted back, the boxes to lower them are gone, unmentioned | Copy the code, paste it here | `calc.js:491` saves the added lines; "Remember" (`:444`) strips them | High | Medium |
| **Pasting a code over a build loses that build:** no Undo, address emptied. A reload then loses the pasted one too, unless "Remember this character" was pressed | Paste over any build | `calc.js:189`, `begin()` empties the history | High | Small |
| **A pasted character's level can't change:** 14 can't become 15 | Paste a code; no level box | Hidden for pasted characters | Medium | Medium |
| **Worn items still say "Wear it", now "no change"**, as if useless | Wear a pasted piece | `gear.js`, `piece()` never checks what is on | Medium | Small |
| **The passive order can't be followed by eye:** "Projectile Damage, Projectile Damage…" | Improve the tree, "What to do in the game" | `todo.js` prints names only | Medium | Medium |
| **Our file lists five pieces of gear; our reader says it "holds no gear"** and shows 87 damage, not 118 | Line split, open our file | Reader skips gear | Low | Medium |

## Better way

1. **Put the guess in the slots.** Each empty slot holds its share of the assumed Life and Resistances. A pasted ring replaces that share, so its worth shows.
   - **Works in:** new. [Path of Building](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) always lists each Resistance (`BuildDisplayStats.lua:226`).
   - **In exchange:** the two assumption boxes and the "still count" line go.
   - **Risk:** the split is a guess, so mark it; weak pieces will show a loss.
   - **Size:** medium.
2. **"Wear all of these".** One press fills empty slots; pieces competing for a slot still ask. Five presses become one.
   - **Works in:** new; no match looked for.
   - **In exchange:** "Wear it" on worn rows becomes "Worn".
   - **Risk:** items only being considered go on too, so one Undo returns all.
   - **Size:** small.
3. **Number the passives on the tree**, 1 to 13, while the list is open.
   - **Works in:** route maps with numbered stops (common pattern, no source opened).
   - **In exchange:** repeated names leave the list.
   - **Risk:** clutter.
   - **Size:** medium.

## Question for the owner

**What should we assume about gear nobody has pasted?**
- A: A fair share in each slot, marked as our guess.
- B: Nothing; the character looks weak until gear goes in.
- C: As now, 75% whatever is pasted.

**Pick: A.** Every pasted piece then shows an honest worth.

## Not checked

- The `.build` file in the game, or the code in the real Path of Building.
- Runes, anoint, jewels and attribute shortfalls, beyond seeing the controls.
- Real phones; levels 65 and 90. I wrote the item text in the game's shape; none was copied from it.

The 29 December audit that had this file name is now `gear-2026-12-29.md`.
