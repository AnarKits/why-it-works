# The passive tree

**What it is for:** spend points on the real tree and see what each does. **Verdict:** works with faults: quick and sound, but one press can wipe a tree for good.

**Keep**
- Speed: worth shows within 0.3 s of pointing, a take is drawn in 0.2 s; "Improve my tree" takes 1.3 to 10 s.
- The dotted way to a distant passive, with its total cost.
- Drag, pinch and phone Back work.

## Faults

| What happens | How to see it | Cause | Harm | Fix |
|---|---|---|---|---|
| **Another class wipes the tree for good.** One press on a ring name is enough; Undo vanishes, Ctrl+Z does nothing | Deadeye, Lightning Arrow, take Blur, zoom out, press Tactician | `calc.js:301` starts an empty history (`:134`); before a skill is picked it is kept (`own.js:52`) | High | Small |
| **Full screen has no Undo and no budget**, yet a phone can only edit the picture there | Phone, level 14, Open the tree, Improve, Use this tree | Undo sits in the side panel; `passives.js`, `draw()` | High | Small |
| **No names at the opening zoom.** 265 big passives in view (164 on a phone), unnamed until + is pressed 2 or 3 times. With a skill, only good ones nearby are | Pick Deadeye | `map.js:109`: names need zoom 0.15, opens at 0.076 | High | Medium |
| **"Improve my tree" answers off screen**, below the tree; "Show it on the tree" then leaves most of the tree scrolled away | 1280x900, Lightning Arrow | Nothing scrolls to the result, or back | Medium | Small |
| **Search misses plain requests:** "crit chance", and "Bullseye", which is written on the tree | Tree search | `passives.js:83`: exact phrase only, no ascendancy passives | Medium | Small |
| **Brightest green isn't "best".** All worth 4% or more look alike: 350 of 617 greens | Level 65, 5 points, Colour the whole tree | `passives.js:95-100` | Medium | Small |
| **Too many points for the level is a grey note.** The extra 6 still count, unmarked | Take Iron Reflexes, set level 14 | `calc.js:377` | Medium | Small |
| **Ascendancy cards show no worth**; only a list below does | Point at Bullseye | `passives.js:35` | Low | Small |

## Better way

1. **One press takes, one gives back (mouse only).** Today a press only opens a card with the button, though the page says "Click a passive to take it".
   - **Works in:** [Path of Building](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/cce19dded62c037ef570ebbcb7080dc18adb83cb/src/Classes/PassiveTreeView.lua) (lines 520 to 645), with Ctrl+Z and Ctrl+Y.
   - **In exchange:** the card's buttons go for mouse users, except attribute choices. Touch keeps two steps: passives sit about 12 px apart.
   - **Risk:** slips, so fix Undo first and add redo. **Size:** medium.
2. **Names where you stand.** At the opening zoom, name notables within about 8 points, nearest first, never overlapping.
   - **Works in:** web maps, which rank labels and drop collisions ([MapLibre](https://maplibre.org/maplibre-style-spec/layers/)). On a passive tree: new.
   - **In exchange:** ascendancy names fade once those points are spent.
   - **Risk:** clutter. **Size:** medium.
3. **One search, not two.** Keep the tree's box, add a short result list (name, points away, worth), match words in any order, and show the whole way (today 6 of 19 points to Iron Reflexes are in view).
   - **Works in:** Path of Building matches word by word (same file, line 960).
   - **In exchange:** "Add a passive" below goes.
   - **Risk:** the list covers some tree. **Size:** medium.

## Question for the owner

**Weapon Set points** (passives that count for only one weapon set) can't be assigned here. A pasted character's are left alone by "Improve my tree", but nothing marks them.
- A: Leave out, and say so.
- B: Mark them on pasted characters, not editable.
- C: Full editing.

**Pick: B.** Honest, without a second kind of point for newcomers.

## Not checked

- The game's own tree: no source opened.
- The GitHub link; its code was read from a local copy.
- Real phones, timeless jewels, Weapon Set sums.
