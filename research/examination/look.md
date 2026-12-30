# The look and the words

**For:** making the site feel like one star chart, readable by a newcomer.
**Verdict:** works with faults. Legible throughout, but the look fades after the opening.

**Keep**
- Opening: 40 words, one picture.
- Every text pair measured passes, lowest 4.8:1.
- Every keyboard stop tried (48 on a character, 60 on each of three pages) shows a clear outline. Reduced motion works.

## Faults

| What happens | See it | Cause | Harm | Fix |
|---|---|---|---|---|
| **Advice vanishes without colour.** In greyscale the green dots sink into the tree (dimmest: 1.02:1 against ordinary dots); only slight size differences help | `look/d-tree-achromatopsia.png` | `map.js:16`, `map.js` `draw()` | High | Small |
| **The star chart is missing below 1560 px wide**, so laptops and phones get two corner glows and grey panels | Any page but the calculator | `app.css:1240` | Medium | Small |
| **Amber and violet have lost their meanings.** Amber should mean "press"; an open character shows no amber button, yet amber marks the current page, tier letters, radar dots and warnings. Violet should mean "taken"; it also fills every radar, the chosen filter and all unpicked ascendancies | Compare Builds, a build, a character | Rule: `app.css:6`; broken at 1251, 1262, 1265, 1282, 1301 | Medium | Medium |
| **"Start again" and "Start over" share a screen.** The first keeps the skill but drops the ascendancy; the second clears everything | Open a build's character | Labels in `templates/calc.js` | High | Small |
| **Radars can't be read on the cards**: no labels. The same shape means Easy and Cheap on builds, Moving and Ease on skills | Builds, Comet | `words.js:352`, `545` | Medium | Small |
| **Hierarchy is flat.** 20 text sizes, yet 85% of a character's words are 13 px, and every panel has the same title bar and grey note | Open character | `app.css` | Medium | Medium |
| **Phone menu is cut at "What a p…"**; the sixth link is out of sight | 390 px | `.bar-nav` | Low | Small |
| **18 passive names are 22 px high on a phone**, under the 24 px guide | Passives list | `.own-name`, `app.css:1297` | Low | Small |

**Machine-made signs:** corner glows, identical rounded panels, a grey aside on each, one link repeated on 28 cards. A confident designer lets one thing dominate each page, drawn from its content.

## Words

First view, desktop / phone: opening 40/48, character 166/112, Builds 169/101, build 234/80, Skills 377/177, Comet 421/222, Unique items 228/143, patch 91/91, How 417/238.

Ten shorter versions are in `look/words.md`: **482 words become 92**.

**Two names, one thing:** Easy / Ease. Survival / Staying alive. Two-handed mace / Two Hand Mace. "Class and ascendancy" and "Ascendancy" are two pickers for one choice.

**Can't be decoded:** "What it comes to", "without it", "otherwise", "A jewel that skips the way", "# of Tailwind Stacks:", "Stack", "Compare from here".

## Better way

1. **Advice as four-pointed stars.** Points worth taking become small stars; better ones have longer arms. Taken points still only glow.
   - **Works in:** [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) requires a second cue; the star is new.
   - **In exchange:** the three-shade green key. **Risk:** hundreds may clutter; star only the best, dot the rest. **Size:** small.
2. **One amber press per screen.** With a character: "Improve my tree". The current page turns violet; tier letters and radar dots turn white; warnings get a mark of their own.
   - **Works in:** [GOV.UK](https://design-system.service.gov.uk/components/button/): more than one main button reduces their impact.
   - **In exchange:** amber decoration. **Risk:** pages feel cooler; the logo keeps its amber. **Size:** small.
3. **Each page wears its own constellation.** Behind a build's title, its ascendancy's real tree, faint; the chart's margin at all widths.
   - **Works in:** our own opening; new elsewhere.
   - **In exchange:** both corner glows. **Risk:** noise behind text, so keep it beside. **Size:** medium.
4. **Builds as a chart, not a card grid.** Tier letter in the left margin, radar corners named, whole card pressable.
   - **Works in:** new.
   - **In exchange:** 28 repeated links (196 words) and the S row's empty two thirds. **Risk:** small labels on phones. **Size:** medium.

## Question for the owner

**What should amber mean?**
- A: Only the next press.
- B: The next press, plus warnings.
- C: Decoration too, as now.

**Pick: A.** The eye always knows where to go.

**Not checked:** real phones, Safari, Firefox, screen readers, high-contrast mode, text over the moving tree, jewel page, the game's own weapon names.
