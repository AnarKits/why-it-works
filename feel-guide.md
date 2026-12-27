# Feel guide

Owner: writer. Filled in Design, 27 December 2026, from the direction the producer set for the owner that day. The owner can overturn the direction, the Distance and the ban list at the 5pm checkpoint.

Every job that makes something a visitor will see or read follows this guide. The names and labels themselves are in `glossary.md`.

## References

The owner's own first.

- **The owner's 53 screenshots of the tools players already trust** (poe.ninja, Mobalytics, Maxroll, Solved Exile, Buildlocker, Path of Building), sent 27 December 2026. Taken: how a tool is laid out. Small type, tight rows, tabs, panels, tables with the numbers lined up in columns, colour that means something. Left behind: every word, number, build, icon and piece of art on them. The writer has not seen the screenshots; this line rests on the producer's summary in `status.md`.
- **The game's own tooltip.** Taken: its build (a header band, centred lines, a rule that fades at both ends), its serif with small capitals, and its colour language (a unique item's orange-brown, the pale blue of a Modifier line, a colour for each damage type). Used only on the card that shows the game's own words; since 27 December 2026 its serif is also on a page's own name (see Look). Left behind: its textures, frames, icons, logos and fonts. No Grinding Gear Games art.
- **The game's own wording**, from Path of Building's open data (MIT, credited). Taken: each skill, item and passive line exactly as the game writes it, capitals included. Never reworded on a card, never mixed into our own sentences without its capitals.
- **Path of Building's calculation breakdown.** Taken: a number is shown as the chain of things that made it. Left behind: its window, its jargon and its hundred other figures. We show one chain, in plain words, short enough to redo on a pocket calculator.
- **The drawing the owner accepted for its wording** (`concept/drawing/`, the Comet page). Taken: the voice (plain sentences, the answer first, a game term explained the first time), the four marks, the tree in dots and lines, and the labels he has already read. Left behind: its look, a quiet essay page.
- **The owner's own phrases.** "The build works itself up from the idea." "Blind and frustrated with their failed builds." "So someone else can stand on our shoulders." The site talks to the second of these and keeps the promise in the first.
- **A workshop manual's fault-finding table** (the writer's addition, taste). Taken: the form of "If yours isn't working": the symptom in the reader's words, then the fix, then the step that holds it. Left behind: the manual's warnings and boilerplate.
- **A marked maths answer that shows its working** (the writer's addition, taste). Taken: the sum sits under the number, line by line, with the line that changed picked out. Nobody is asked to take a total on trust.
- **What a newcomer said of the older drawing** (`concept/research/first-read.md`). Kept: the game's words beside plain words ("I understood every one the first time"), and saying what we do not know ("We don't have a number yet" made the reader believe the rest). Avoided: a headline that fits a cooking site, a search that answers "Nothing here uses that yet", a "cost" that turns out not to be a price, one shape for every kind of thing, asking a favour before doing one.

## Chosen direction

**A tool, not an article.** The owner did not pick this from a set. His words on 27 December 2026 were "use screenshot provided to make UI look less AI" and "fulfill with your best ideas", and the producer set the direction for him. It is his to overturn.

The site is a compact, panel-built reference tool that a player keeps open beside the game, on a phone or a second screen. Much is on screen at once, on one grid, in few sizes, with numbers in columns. It speaks in two voices that never blur. The game's voice is its own words, set on a card built like the game's tooltip. Our voice is plain, flat and exact: the answer first, then one reason, then the sum. The sum is the one loud thing on a page. Colour is used only where it means something, as it does in the game. Nothing is there to charm: no mascot, no jokes, no decoration. The game is grim and the reader is frustrated, so the site is calm and useful and says how sure it is every time it gives a number.

Kept from the drawing, at the owner's wish or with his acceptance: our own marks (a diamond for a skill gem, a hollow diamond for a support gem, a ring for a passive, a box for an item), no game art, no mascot, the tree in dots and lines, plain sentences with the answer first.

The owner's two verdicts mark the edges. The first drawing was "horrific due to how noisy the page is visually". The quiet one was "sparse with the critical information". So: dense, and ordered.

## Voice samples

How the voice works, in seven rules:

1. The answer first. What to do, then why, then the sum.
2. One idea to a sentence. A number, then what it means for the reader.
3. A game term is explained the first time it appears on a page, in the same sentence or the next.
4. "You" is the reader. "We" is the site. The game is "the game".
5. What we do not know is said in the same flat tone as what we do: "not worked out yet", "nobody has played it yet".
6. Every number carries how sure we are, on the page it sits on. "About" is for prices and for figures we rounded ourselves.
7. No jokes, no cheer, no exclamation marks, no address to the reader as a character. British spelling, as the game spells (armour, Jeweller's).

**The sample the owner accepted** (the drawing, word for word):

> The boss shrugs off half your Cold damage. This cuts through 30 of that 50%, so four fifths lands instead of half. Nothing else you can socket adds as much safely.

> Every number here is a sum, not a test. Nobody has played these steps through for us yet. Open any step to see how its number is made.

**One step, written out** (Comet, step 8, at level 41; every figure is from `concept/drawing/data.js`):

> **8** Breath of Ice
> Passive. 7 points
> adds +41%. Damage 1,040 a second. Mana lasts 11 s.
>
> The boss's Cold Resistance stops counting. Breath of Ice and two small passives on the way to it give 27 Cold penetration: the part of an enemy's Resistance your damage ignores. With Elemental Penetration's 30 that makes 57, more than the 50% the boss resists. The same seven points add 31% to your increases.
>
> Costs: 7 passive points.
> The catch: against enemies with less Resistance, the penetration is worth less.
>
> You'll find it on the passive tree. [Show it on the tree]
> [I played this]
>
> How 1,040 is made
>
> | | | |
> | --- | --- | --- |
> | Comet at level 13 hits for | 289 to 433 | |
> | Increases from your passives | +99% | was +68% (changed by this step) |
> | Multipliers | ×2.34 | your staff ×1.44, Concentrated Area ×1.3, Elemental Focus ×1.25 |
> | The boss resists | none of it | 57 penetration against 50% (changed by this step) |
> | Chaos damage on top | +176 a hit | |
> | Critical hits | ×1.13 | 13% of hits land double |
> | One cast takes | 2.02 seconds | |
> | Damage a second | 1,040 | |
>
> The hit, times your increases, times your multipliers, less what the boss resists, plus the Chaos, times 1.13, divided by the cast time. The calculator rounds as it goes, so your own sum can land a few points off.
>
> Adds up on paper. Worked out on 27 December 2026 for game version 1.0.1. Nobody has played it yet.

Beside it, the game's voice, on its card, untouched:

> Notable passive
> BREATH OF ICE (small capitals, as the game sets a name)
> 15% increased Cold Damage
> Damage Penetrates 15% Cold Resistance
> +10 to Intelligence
> The game's own words

**The dull lines**, where the voice is easiest to lose:

- A symptom and its fix: "You run out of Mana. Drink a Mana flask between casts. Then take Efficient Casting, step 11, which cuts what each cast costs by about a quarter."
- Something missing: "Staying alive: not worked out yet."
- An empty search: "No skill or unique item is called "crossbow". Search by the name the game gives it, such as Comet."
- A name with no page: "[Name] is not worked out yet. So far we have worked out five skills and two unique items."
- A link that leaves: "Find a staff like this on the trade site". Under it: "Opens the official trade site in a new tab, with the search filled in."
- After a report (sample only, until it is decided where reports go): "Your report is sent. Thank you." If it fails: "Your report was not sent. Check your connection and press it again."
- A button names what it does: "Show it on the tree", "Copy this report", "Ask for this one on GitHub (free account)".
- The first line of the home page: "Build not working? Look up the skill you're using."

## Look

For the UI designer. `screens.md` settles sizes and places; this says what the look is made of and where each part comes from.

**Changed in Polish, 27 December 2026.** The producer changed two things in the look after the guide was written: the surfaces went from blue-black slate to a warm near-black with bronze rules, and a page's own name is now set in the serif. The reasons were the first-time player's read of the first look ("GitHub's dark theme or a developer's dashboard") and the owner's instruction to make the pages look less machine-made. Colour, Type, The wording card and one ban-list line below now say what is built; `screens.md` section 1 has the note and the contrast figures. This change is the owner's to accept or reverse at the checkpoint.

- **Shape.** Panels on one grid, built like the tools in the owner's screenshots: tabs, tight rows, tables. Corners square or barely rounded. A panel has a job and a name, and no two panels look alike only because they are both panels. Our four marks (diamond, hollow diamond, ring, box) tell the kinds of thing apart at a glance; no other icons.
- **Type.** Two typefaces, one for each voice. The game's words: a serif with small capitals, on the wording card and on a page's own name (the h1 of a skill, item or unworked-name page), nowhere else. Our words: a plain technical sans, small, in few sizes, with figures that line up in columns. No game fonts and nothing paid for: typefaces with open licences.
- **Colour.** Warm near-black panels with bronze rules, not neutral charcoal and no longer blue-black slate. Every colour means one thing, taken from the game where the game has one: a unique item's orange-brown, the pale blue of the game's lines, fire, cold, lightning, chaos and physical each in their own colour, a gain in green, a cost in red, orbs in gold. If a colour cannot be named in a legend, it is not used. Meaning never rests on colour alone: the word is always there too.
- **The sum.** The one loud thing. A chain of factors across the step: hit, increases, multipliers, what the boss resists, extra damage, critical hits, cast time, result. The factor this step changed is lit. Nothing else on the page is as bright.
- **The wording card.** Built like the game's tooltip: a header band with the name, centred lines, a rule that fades at both ends, and the foot line "The game's own words". It is the only centred text on the site. The serif is on it and on a page's own name, nowhere else.
- **Spacing.** Dense, and ordered. Rows are close, groups are clearly apart, numbers share a right edge. No sideways scrolling on a phone.
- **The tree.** Dots and lines of our own. The path so far is solid, the part still to come is dotted.
- **Motion** (the writer's addition, taste). Nothing moves unless the reader pressed something. A step opens in place. No numbers that count up, nothing that fades in as the page scrolls.

## Distance from convention

**Medium.** A frustrated player has to find their way at once, so the frame is the one they know from the tools they already use: tabs, tables, a search box, the game's own terms and colours. The site's own voice sits in what it says (plain sentences, the sum shown, how sure we are) and in its marks and its two typefaces. Set by the producer for the owner on 27 December 2026; his to change.

## Ban list

One entry to a line. Each can be searched for in the text or looked for on a screen. The game's own names and lines are exempt wherever they hold one of these words. Other jobs propose entries to the producer; the writer adds them.

**Punctuation and marks**

- An em dash or an en dash, anywhere in our own text. A range is written "289 to 433".
- An exclamation mark.
- A middle dot joining facts ("Support gem · Half the area"). Use a full stop, or two columns.
- An arrow on a button or a link: →, ›, », ↗, or "->".
- Emoji, anywhere.
- An ellipsis that stands for "loading" or for a thought trailing off.
- The letter x for "times". The sign is ×.

**Sales words and boasts**

- unlock, unleash, ultimate, supercharge, elevate, seamless, effortless, powerful, game-changing, next-level
- best build, best in slot, BiS, meta, tier list, S-tier, god-tier, must-have, optimal, optimised
- broken, OP, busted, insane, crazy, cracked
- melt, shred, crush, destroy, delete, obliterate (of bosses or anything else)
- guaranteed, proven, trust us, never fails. "Proven" is spelled "seen working in game" and only where that label has been earned.
- AI-powered, smart, intelligent (of the site)
- handmade, handcrafted, made by humans, no AI, written by players. The site never says or hints that it was made without AI.

**Stock phrases**

- Welcome to
- Whether you're
- not just (as in "not just a guide")
- dive in, deep dive
- journey
- Let's
- Here's the thing, the truth is, in short
- simply, just (as in "just take"), easy, easily, obviously, of course
- Happy hunting, Good luck, Stay sane
- Exile, as a way to address the reader
- any joke, pun or meme, and any mascot or character speaking for the site

**Generic interface text**

- Submit, OK, Click here, Tap here
- Learn more, Read more, See more, View details, Show more
- Get started, Explore, Discover
- No results found, Nothing here uses that yet
- Oops, Whoops, Uh-oh, Something went wrong, An error occurred
- Coming soon, Stay tuned, TBD, N/A
- Loading (alone, with nothing said about what)
- A dash, a blank or a 0 where the truth is "not worked out yet"
- Lorem ipsum, Item 1, Example skill, or any stand-in name in sample data
- "Find one" or "Find it" with no "on the trade site" after it
- DPS. The site says "damage a second".

**False certainty**

- A number with no status label, game version and date on its page.
- A price with no "about" and no date.
- "the calculator most players use", "most players", "everyone", unless we can show the count.
- A status label reworded: only "Theory", "Adds up on paper" and "Seen working in game" exist.

**Visual habits that read as machine-made**

- A serif headline over a column of large text: the essay page.
- A serif anywhere but the wording card and the page's own name.
- One soft accent colour on near-black, or neutral charcoal panels.
- Hairline rules laid out like a newspaper. The fading rule on the wording card is the game's, and stays there.
- A grid of identical rounded cards.
- An all-caps eyebrow label: small, letter-spaced capitals above a heading. Our own labels are in sentence case. Small capitals belong to the game's names on the wording card.
- Two or three big numbers over small captions, as on a company front page.
- A row of three features, each with an icon and a sentence.
- A gradient, a glow, a blurred glass panel, or a shadow used for depth.
- A colour used for decoration, or one that means two things.
- One shape for every kind of thing. A gem, a support gem, a passive and an item each have their mark.
- A stock icon set, an icon above a heading, or a pill around every label.
- Centred text, apart from the wording card.
- Anything that moves without being pressed: fade-ins, counters, a carousel.
- Game art, a Grinding Gear Games logo, a mascot.
