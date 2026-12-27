# UI designer's pass on the "Why it works" concept

Driven with Playwright at 1280x900 and 390x844 on 27 December 2026. Nothing was changed on the page and no outside link was opened. Pictures and scripts are in `shots/ui/`. "Screens" means heights of the window at those two sizes. Every finding carries a label: checked fact, craft principle or taste.

**In one line:** the front page asks what you own, which I judge few visitors can answer usefully, and then hides the four things they need to choose by: is it for me, what do I gain, how proven is it, what does it cost.

## The tasks, as the page stands

| Task | What it takes now | Does it end in an answer? |
| --- | --- | --- |
| "I own a Coward's Legacy" | Type and one tick. Type it the way a keyboard types it (`coward's`) and the page says "Nothing here uses that yet." | Half. Two combinations use the belt. One is listed second. The other is last of 8, behind "Show 4 more" and 2.4 screens down (phone 3.5). |
| "Warrior, level 40, I die a lot" | Two presses: "What I want", then Warrior. "Survive" is already chosen. | No. There is nowhere to say 40. Choosing Warrior changes nothing in the list. |
| "I own none of these" | Two presses to untick items the page ticked for you, then "Show 4 more" to reach the only proven one | No. The only "Seen working in game" entry sits 6th of 8, 1.7 screens down (phone 2.5). |
| "What can I afford?" | Not possible | No. |
| "I've picked one, get me the pieces" | One press on the title, a scroll of 1.3 to 1.9 screens (phone 1.7 to 2.6), league and level to set, then one press a piece | Partly. Seven of the eight have a piece with no link, and three of those pieces aren't in the section at all. |

## 1. Findings, worst first

### 1. The front page starts from ownership and ranks by "pieces away"
- **Where:** the title, the panel, the order of the list.
- **What happens:** someone who owns nothing listed gets no useful order. Someone who does own something gets it badly: a short combination using none of your things beats a longer one using yours.
- **Who it stops:** newcomers most, and anyone with one interesting drop.
- **Evidence, checked fact:** with only Coward's Legacy ticked, "The curse that rings the bell", which uses it, ranks 8th of 8, below six that don't. In a test copy with 300 made-up combinations, 18 used one of my three ticked pieces; 14 of those landed between places 19 and 254. The page also opens with Fireflower and Ruby Charm already ticked, so a first visit shows someone else's answer.
- **Fix:** open on the best proven combinations, with nothing ticked. When a piece is named, show only the combinations that use it, under a heading that says so.

### 2. The list hides everything you would choose by
- **Where:** every entry on the front page.
- **What happens:** an entry shows a playful name, a sentence, large rings and an evidence mark. It leaves out who it is for, the level, the size of the gain and the price. The page already holds the first three.
- **Who it stops:** everyone, and the level 40 Warrior worst.
- **Evidence, checked fact:** with the two ticked-in-advance items cleared, the Warrior's first result is "One cap, three walls". It is for Smiths of Kitava only, and that appears only on its own page. The second is an untested theory. The third needs level 52. Judging the first four takes 8 presses, and each "All combinations" link drops you back at the top of the list (left at 1,585 pixels down, returned to 0).
- **Fix:** put those four facts on every entry and shrink the rings to one line of names. Picture: `d-t2-warrior.png`.

### 3. The search says "Nothing here uses that yet" when something does
- **Where:** "Find an item or passive".
- **What happens:** it matches only letters inside a piece's name, with curly apostrophes.
- **Who it stops:** anyone typing a possessive name, or thinking in slots.
- **Evidence, checked fact:** `coward's` and `cowards legacy` both return nothing. So do `belt`, `helmet`, `amulet`, `anoint`, `rage` and `spirit`. The search knows about pieces only, not combinations. Picture: `m-t1-straight.png`.
- **Fix:** ignore apostrophes and capitals. Match the name, the slot and the tooltip lines. When there is truly no match, say what to try.

### 4. Getting the pieces comes late, repeats itself and leaves gaps
- **Where:** the combination page.
- **What happens:** the same pieces are listed three or four times: rings, "Why it works", "Find the pieces", stash text. The buying part comes third.
- **Who it stops:** everyone who is convinced and wants to act.
- **Evidence, checked fact:**
  - Own the belt in "Dying with a full bar" and the section lists only the belt you already have. Killer Instinct, the piece you lack, is absent. So are Forged in Flame and Sacred Flow on their pages.
  - Set your level to 40 and "The Burning Shield" still offers a level 52 Fireflower with no word that you can't wear it.
  - At level 40 the shopping list asks for 205 Guard while the chain above still promises 355 to 500.
  - "Find one" on the front page uses the level set down here, 65 until you change it, and never says so.
- **Fix:** make the chain the shopping list. Each link shows the piece, its line, what it means, its price and its button, once. Pieces that aren't bought say how you get them.

### 5. The picker cannot grow
- **Where:** the panel of pieces.
- **What happens:** every piece is a button on the page, all the time.
- **Who it stops:** everyone, long before 500 pieces. With 14 it is already 836 pixels tall and fills a 900 pixel window; it stays put as you scroll, so a shorter laptop screen cuts off its end.
- **Evidence, checked fact:** with 500 pieces the panel is 13,688 pixels tall, 15 screens. On a phone the sideways strip is 24,673 pixels long, about 63 phone widths. "Show 296 more" opens 84 screens of results. With a keyboard, the first result is 23 presses of Tab away today and, by the count of buttons, about 510 then.
- **Fix:** no wall. One "+ Something I have" control that suggests as you type, and only your own pieces stay on screen. Results come 20 at a time.

### 6. The biggest thing on an entry does the wrong thing
- **Where:** the rings.
- **What happens:** they look like pictures or a way in. Pressing one ticks the piece, and the list reorders under your finger. The real way in is the title, which carries no underline, arrow or button.
- **Who it stops:** phone users most. The only hint appears on hover.
- **Evidence, checked fact:** pressing a ring on "Spirit paid twice", 4th in the list, sent it to 1st, out of sight above, and put other entries where it had been. Picture: `m-ring-pair.png`.
- **Fix:** the whole entry opens its page. Ticking happens only where a control says "I have it", and nothing moves while you look at it.

### 7. There is no way to ask what you can afford, and the words for it are taken
- **Where:** nowhere yet. "What it costs you" already means slots and drawbacks.
- **Who it stops:** trade league players, the main audience.
- **Evidence, checked fact:** no price and no currency field on any page.
- **Fix:** one optional "I can spend" field. Rename the drawbacks "You give up". Never count a combination with an unpriced rare as affordable: say what is left over for that rare and carry that sum into its trade search as the top price. That turns the gap in our prices into something the trade site can answer. **Uncertain:** I have not confirmed that the search link can carry a top price.

### 8. On a phone, ticking gets no visible answer
- **Who it stops:** every phone visitor: it looks as if nothing happened.
- **Where:** the front page at 390x844.
- **What happens:** the first result starts 827 pixels down an 844 pixel screen (743 without the concept notice), and a browser's own bars take more. The tick changes the panel; the answer changes below the edge.
- **Evidence, checked fact:** `m-tick-pair.png`. The sideways strip also jumps back to its start after each tick, and the ticked piece moves to the front.
- **Fix:** results start in the top half, and a line right under the controls says what changed: "2 combinations use Coward's Legacy".

### 9. The evidence comes after the shop
- **Where:** "How sure are we?" sits below "Find the pieces", and its mark is the last line of each entry.
- **Who it stops:** a newcomer who spends their savings on an idea nobody has shown.
- **Evidence, checked fact:** 7 of the 8 have not been seen working in game. "Stand still and be safe", a theory, is second for the dying Warrior. On "One cap, three walls" the bright bar (20,186) needs a glove augment, three jewels, five red support gems and being Ignited, none of which are in the combination.
- **Fix:** the evidence goes beside the name in words. Theories fold under "Untested ideas". A bright figure belongs to the listed pieces alone; without one, say "No number yet".

### 10. "What I own" and "What I want" shut each other out
- **Who it stops:** anyone with both an item and a goal, which is most endgame players.
- **Where:** the switch at the top of the panel.
- **What happens:** you can't say "I own this belt and I want damage". "Level faster" looks like a third choice but leaves the page.
- **Evidence, checked fact:** the site asks for class in two places and level in a third, and none tells the others. With Warrior chosen, the levelling page opened on Ranger.
- **Fix:** no switch. Class, level and league are asked once, for the whole site.

### 11. The levelling page doesn't use your level
- **Who it stops:** newcomers in the second half of the campaign.
- **Evidence, checked fact:** at level 40 a Warrior still sees switches meant to be dropped by 26 and 30, and Crown of the Victor, "Best for casters". What remains at 40 is one weapon rune, a caster item and a helmet the page itself says has no Life. Nothing helps someone who is dying, and none of its items has a trade link.
- **Fix:** filter by the same class and level, and give the items the same buttons. It needs survival entries for levels 30 to 60 (content, not layout).

### 12. The names are riddles
- **Who it stops:** newcomers first; everyone once the list is long.
- **Craft principle, a list has to be scannable:** "One cap, three walls" says nothing about a shield, and "Dying with a full bar" could be a warning. At 8 it is charming. At 300 it is a wall of riddles. "Pieces away" also counts 12 passive points, an ascendancy and a belt as equals. Guard, anoint, Ignite and Deflect are not explained.
- **Fix:** keep the names, always followed by the piece names and the gain. Explain a game term the first time it appears on a page.

### 13. One shape, four meanings
- **Who it stops:** anyone trying to read what is already theirs at a glance.
- **Checked fact:** a ring with a filled middle means "you own this" (top of the page), "a step in the reason" (always filled, owned or not), and "ticked" (the panel, where it looks like a pick-only-one button). A row of small circles means evidence.
- **Fix:** the ring means one thing, a link in the chain. Owned is a tick box. Evidence is words.

### 14. The site asks for help before it has given any
- **Who it stops:** first-time visitors, who came for help.
- **Checked fact:** "Can you settle one of these?" takes six tenths of a phone screen on the front page. On "The Burning Shield" as the page first opens, "Yes, it does" is the only filled button, ahead of every buying one.
- **Fix:** move the open questions to "Our proof". Keep one quiet line at the foot of each combination.

### 15. The look is softer than the game
- **Who it stops:** nobody outright. It colours the first impression.
- **Taste:** the oxblood, the lettering and the chain are right. The glossy pale balls, the round pills and pale blue on every reason pull it towards a friendly shopping app.
- **Fix:** flat dark iron links, square corners, and the pale steel kept for what can be pressed.
- **Taste:** "What works with what you have?" could sit unchanged on a recipe site.

### 16. Small ones, checked facts
- **Who it stops:** phone users, and anyone who sees poorly.
- Text contrast passes everywhere I measured: 9.05 for grey text on the page, 14.67 for main text. The edge of an input box is 1.65 to 1 against the panel, and the track behind the levelling bars 1.08; both need 3.
- The three links in the front-page band are 17 to 18 pixels tall, too small for a thumb.

## 2. What works, keep it

- The chain of tooltip lines with a plain sentence beside each. This is what sets the site apart; build everything around it.
- Every number beside what an ordinary item gives, even where the ordinary item wins ("Spirit paid twice").
- "We don't have a number yet" instead of a guess.
- The three evidence marks and their wording, and naming who showed it.
- Trade links that already size the roll to your level.
- The oxblood, the lettering, no mascot, and text no smaller than 14 pixels.
- The browser's own Back button, which returns you to the right spot.

## 3. The redesign

**What any team would do:** a filter column on the left and a grid of tagged cards. **What I propose:** the list is the front page and answers you in a sentence; the chain is both the explanation and the shopping list.

The way through: **say who you are (optional) → read a short list you can judge without opening → open one → work down its chain.** Every control is optional. The list is never empty on arrival.

All prices below are invented to show the layout. Combinations, levels and other figures come from the concept.

### Front page, desktop, first visit

```
+----------------------------------------------------------------------------------------+
| Why it works                                     Combinations   Levelling   Our proof  |
+----------------------------------------------------------------------------------------+
| Find a combination your character can use                                              |
|                                                                                        |
| [Any class v]  [Level  ]  [Survive] [Deal damage]  [+ Something I have] [+ I can spend]|
|                                                                                        |
| 6 combinations, best proven first                                                      |
|----------------------------------------------------------------------------------------|
| The Burning Shield                             Survive physical hits 28% bigger        |
| Set yourself on fire on purpose, and turn      than with a good rare amulet (level 90) |
| each burn into a shield.                       Seen working in game                    |
| Fireflower o-o Ruby Charm with Guard           Anyone who Ignites, from level 52       |
| o-o Magnum Opus                                About 9 Exalted, plus a charm         > |
|----------------------------------------------------------------------------------------|
| One cap, three walls                           +5% to three maximum Resistances        |
| Raise your maximum Fire Resistance and get     Adds up on paper                        |
| Cold and Lightning free.                       Smith of Kitava only, from level 36     |
| Forged in Flame o-o Rise of the Phoenix        About 3 Exalted                       > |
|----------------------------------------------------------------------------------------|
| ...                                                                                    |
| Untested ideas (2)                                                            [Show]   |
+----------------------------------------------------------------------------------------+
```

### Front page, desktop, answered: level 40 Warrior, survive, 40 Exalted

```
| [Warrior v]  [Level 40]  [x Survive] [Deal damage]  [+ Something I have] [Spend 40 Ex x]|
|                                                                                        |
| 2 for a level 40 Warrior who wants to survive                             [Start over] |
|                                                                                        |
| WITHIN 40 EXALTED                                                                      |
| One cap, three walls                           +5% to three maximum Resistances        |
| Raise your maximum Fire Resistance and get     Adds up on paper                        |
| Cold and Lightning free.                       Smith of Kitava only, from level 36     |
| Forged in Flame o-o Rise of the Phoenix        About 3 Exalted                       > |
|----------------------------------------------------------------------------------------|
| MIGHT FIT, ONE PIECE HAS NO PRICE                                                      |
| Catch and shield                               Survive physical hits 40% bigger        |
| Every hit you deflect puts a fresh shield up.  than with a good rare helmet (level 90) |
| Elevore o-o Ruby Charm with Guard              Adds up on paper                        |
| o-o Magnum Opus                                Evasion characters, from level 33       |
|                                                About 14 Exalted, 26 left for a charm > |
|----------------------------------------------------------------------------------------|
| Untested ideas (2)                                                            [Show]   |
| One more from level 52                                                        [Show]   |
```

### Front page, phone, after naming a piece

```
+------------------------------------------+
| Why it works   Combinations  Levelling   |
|                Our proof                 |
+------------------------------------------+
| Find a combination your                  |
| character can use                        |
| [Any class v] [Level  ] [Survive]        |
| [Deal damage] [Coward's Legacy x]        |
| [+ Something I have] [+ I can spend]     |
|                                          |
| 2 combinations use Coward's Legacy       |
|------------------------------------------|
| Dying with a full bar                  > |
| Count as nearly dead while your Life is  |
| full, and collect both bonuses.          |
| Coward's Legacy (have) o-o Killer        |
| Instinct                                 |
| 55% more damage than with neither        |
| Adds up on paper                         |
| Attackers near Monk or Shadow, level 40  |
| Nothing to buy: 12 passive points        |
|------------------------------------------|
| UNTESTED IDEA                            |
| The curse that rings the bell          > |
| ...                                      |
+------------------------------------------+
```

Naming a piece, on the phone:

```
+------------------------------------------+
| What do you have?                 [Done] |
| [cow                                   ] |
|  Coward's Legacy                         |
|  Unique belt, in 2 combinations          |
+------------------------------------------+
```

### Combination page, desktop

```
+----------------------------------------------------------------------------------------+
| Why it works                                     Combinations   Levelling   Our proof  |
+----------------------------------------------------------------------------------------+
| < Back to 2 combinations                                                               |
| Catch and shield                                                                       |
| Every hit you deflect puts a fresh shield up.                                          |
| Adds up on paper. We haven't seen a player show it.                                    |
|                                                                                        |
| Survive physical hits up to 4,100, against 2,930 with a good rare helmet               |
| Level 90 Ranger, 2,810 Life. At level 40 your charm is smaller, and so is the gain.    |
|                                                                                        |
| THE CHAIN                                                    | BEFORE YOU BUY          |
| (o) Elevore                              About 12 Exalted    | You need                |
|  8  Unique helmet, level 33              [Find on trade]     | A way to deflect often. |
|  8  "Use a Random Charm when you         [ ] I have it       | Master at Arms gets one |
|  8  Deflect a Hit"                                           | every 4 seconds.        |
|  8  With one charm worn, "random" always means that one.     |                         |
|  8  "Charms use no Charges"                                  | You give up             |
|  8  So it never runs dry, even on bosses.                    | Your helmet slot and    |
| (o) Ruby Charm with Guard                No price: rolls vary| your amulet's one       |
|  8  205 Guard or more, at level 40       [Find on trade]     | anoint.                 |
|  8  "Also grants (205-264) Guard"        [ ] I have it       |                         |
|  8  Up goes the shield.                  Looks up to 26 Ex   |                         |
| (o) Magnum Opus                          About 2 Exalted     |                         |
|     Anoint your amulet with Ferocity,    Buy in game, at the |                         |
|     Despair and Isolation                Currency Exchange   |                         |
|     "Charms applied to you have 100%     [ ] I have it       |                         |
|     increased Effect per empty Charm slot"                   |                         |
|     Wearing only one charm is now the point.                 |                         |
|                                                              |                         |
| About 14 Exalted for the two we can price. You said 40, so 26 is left for the charm.   |
|----------------------------------------------------------------------------------------|
| Got them all? [Copy the stash search]      Tried it? [It works] [It doesn't]           |
+----------------------------------------------------------------------------------------+
```

### Combination page, phone

```
+------------------------------------------+
| < Back to 2 combinations                 |
| Catch and shield                         |
| Every hit you deflect puts a fresh       |
| shield up.                               |
| Adds up on paper. We haven't seen a      |
| player show it.                          |
|                                          |
| Survive physical hits up to 4,100,       |
| against 2,930 with a good rare helmet    |
| Level 90 Ranger, 2,810 Life              |
|                                          |
| BEFORE YOU BUY                           |
| You need a way to deflect often.         |
| You give up your helmet slot and your    |
| amulet's one anoint.                     |
|                                          |
| THE CHAIN                                |
| (o) Elevore                              |
|  8  Unique helmet, level 33              |
|  8  "Use a Random Charm when you         |
|  8  Deflect a Hit"                       |
|  8  With one charm worn, "random"        |
|  8  always means that one.               |
|  8  About 12 Exalted                     |
|  8  [Find on trade]   [ ] I have it      |
| (o) Ruby Charm with Guard                |
|  8  ...                                  |
+------------------------------------------+
```

### Notes for the builder

- **Text sizes:** body 17 to 18 pixels, never under 16 for anything you act on. Buttons at least 44 tall. Control edges `#a07573` on `#1d0a0d` (4.80 to 1) instead of `#673a3c`.
- **An entry** opens its page wherever it is pressed. The gain line always names what it compares with: a good ordinary item in the same slot where we have that figure, otherwise "with neither". With no figure it says "No number yet".
- **Order:** best proven first, then cheapest, with unpriced pieces after priced ones. The heading says it; there is no sort control. Twenty at a time.
- **Class, level and league** are kept in this browser and used by the list, the chain, every trade link and the levelling page. League sits inside the class and level control and defaults to the current trade league.
- **Too high a level:** the piece says "You need level 52" where the button would be, with "Find one anyway" beside it.
- **Things you don't buy:** "12 passive points from Monk or Shadow", "Smith of Kitava only".
- **I have it** marks the piece in place, takes it off the total and adds it to "Something I have". Nothing moves.
- **Back** returns to the same list at the same place.
- **States:**
  - *No match:* "Nothing on the list fits a level 12 Warrior yet. The first one starts at 33. [See switches for level 12]"
  - *Piece not found:* "Nothing on the list uses that. Check the spelling, or try a slot such as belt."
  - *Prices missing:* the list stays as it is, prices read "No price today", and the spend field says "We can't check prices right now."
  - *Price old:* "Prices from 6 hours ago."
  - *Link can't be made:* the button becomes the item's name to copy.

### Removed

- The "What I own / What I want" switch, and "Level faster" posing as a choice.
- The wall of pieces and the two items ticked in advance.
- "1 piece away", and ranking by it.
- The large rings on entries and at the top of the page.
- "Find the pieces", "How sure are we?" and "Take it into the game" as sections of their own. Their contents move into the chain and the top.
- The three-bar chart. The two figures that matter go into one sentence.
- "Can you settle one of these?" from the front page. It moves to "Our proof".
- The second class picker on the levelling page.
- "I can't get this" and "Bring back what I ruled out". Price, level and class do that job.

### Added

- Level, class and league once, for the whole site.
- Gain, who it is for, level, evidence in words and price on every entry.
- "I can spend", with leftover money passed to the unpriced piece's search.
- A sentence over the list that says what you are looking at.
- Price and "I have it" on each link of the chain.

### Does it hold?

I put the same content into a rough throwaway page (`shots/ui/wire.html`) to measure it, without a footer or final spacing.

| | Now | Rough version |
| --- | --- | --- |
| Phone, first result starts at | 827 pixels (743 without the concept notice) | 368 pixels |
| Phone, first buying button on "Catch and shield" | 2.8 screens down | 0.7 of a screen down |
| Phone, length of "Catch and shield" | 4.2 screens | 1.4 before footer and final spacing |
| "I own a Coward's Legacy" | half answered | 2 presses and 3 letters, both combinations shown |
| "I own none" | 3 presses and a scroll | none, the proven one is first |
| "What can I afford?" | not possible | 1 press and a number |

The rows from "I own a Coward's Legacy" down are counted from the sketch, not tried with a person. Longest names fit at 390 wide: "Cleansing Charm with Guard" in a chain of four, over two lines.

## What the data must carry for this

- **"Who it is for" as separate fields:** class, ascendancy, what the character must already do. Today it is a sentence, so nothing can filter on it. This is what decides whether the Warrior's list is honest.
- **How each piece is got:** trade, Currency Exchange, passive points or ascendancy.
- **A price, its date and "no price" as a real value.**
- **A gain for the listed pieces alone,** against a named ordinary item.
- **Roll sizes by level,** both ends. My sketch's "205-264" guesses the top end from the next size up.

## Not checked

- No person has tried either version, and nothing was tried on a real phone, where the keyboard and browser bars take space.
- No trade link was pressed. Whether the search link can carry a top price needs the researcher.
- No screen reader was run. Reaching things with the Tab key was only counted.
- The 300-combination copy uses made-up pieces, so its places in the list show the pattern, not a forecast.
