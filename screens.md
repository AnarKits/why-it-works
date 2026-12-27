# Screens

Owner: UI designer. Written 27 December 2026, in Design. Builders build from this file; it is the one source for the interface.

**Read this first.**

- The look comes from `status.md`, Open, "The feel direction" (`feel-guide.md` was still unfilled when this was written). Distance from convention: medium.
- **Every word inside a sketch is a WORKING LABEL** unless it is a game name. The writer's `glossary.md` and `writing.md` replace them; section 6 lists every slot and the room it has. Do not ship a working label once the writer's text exists.
- Figures in the sketches are the concept drawing's (Comet, level 65, `concept/sums/st-65.out`; The Hallowed Monarch). They show layout. The real figures come from the page data.
- Only Comet and The Hallowed Monarch are named, because the other five worked pages were not chosen when this was written.
- Sketch marks: `[ ]` can be pressed. `....` stretches. `◆` skill gem, `◇` support gem, `○` passive, `□` item. `●●○` is the "how sure" mark. `↗` leaves the site. A box drawn with `#` is the lit link of the sum. `[*65*]` is the chosen tab. `^` and `v` stand for the up and down triangles, `>` and `v` at the end of a row for its caret.

**The obvious answer, and what was done with it.** Any team would draw a dark dashboard of rounded cards with one accent colour, pill tabs, and the sum as a single line of formula in a monospaced face. The frame is kept on purpose (top bar with search, tabs, tables, questions that open, a tooltip card): it is where people find their way, and it is what the owner's reference tools use. It is beaten in three places close to the signature: the sum is a tape you key in one link at a time, with the running total printed after every link; the link a step changed is the only light surface on the whole site; and "how sure" is a three-dot mark on every row instead of a line of small print.

---

## 1. Across the interface

### 1.1 Sizes, input, widths

| Thing | Value |
| --- | --- |
| Smallest screen | 360 px wide. No sideways scrolling at any width from 360 up. |
| Phone layout | below 720 px |
| Desktop layout | 720 px and up. The two-column worked page (main and rail) starts at 1080 px. From 720 to 1079 the page is one column with the desktop chain and the phone's bottom readout. |
| Largest content width | 1232 px, centred, 24 px gutters (12 px on phone). |
| Input | touch, mouse, keyboard. Nothing appears on hover only. |
| Tap target | at least 44 by 44 px on phone, 36 px high on desktop. Marked names inside a sentence: see 2.7. |
| Focus | every pressable thing shows `outline: 2px solid var(--focus); outline-offset: 2px` on `:focus-visible`. Never removed. |
| Motion | opening and closing: 120 ms ease-out. With `prefers-reduced-motion: reduce`: none, everything switches at once. No number count-ups, no hover lifts, no scroll effects. |
| Without script | every page still shows its content: steps as `<details>`, names as plain links, the tree as a still picture. Search, the floating card and "I played this" need script and say so (see states). |

### 1.2 Colours

Paste as they are. Each has one meaning; none is decoration. The game colours are our own nearest hues, not sampled from the game's files.

```css
:root {
  /* surfaces */
  --bg:        #0c1016; /* the page */
  --panel:     #141a23; /* a panel's body */
  --raise:     #1b2330; /* a panel's head band, the chosen tab, a button, a row under the pointer */
  --well:      #07090d; /* sunk: the tree, the game's-words card, an unlit link of the sum, a text field */
  --lit:       #f1ead9; /* THE ONE LIGHT SURFACE: the link of the sum this step changed;
                           also this step's dots on the tree. Used nowhere else. */
  /* lines */
  --line:      #273140; /* rules and panel borders. Never the only sign of a control. */
  --edge:      #5f6f86; /* the edge of anything pressed or typed in; an empty "how sure" dot */
  /* our own text */
  --text:      #e7eaf0; /* what the site says */
  --text-2:    #aab4c3; /* second line, notes */
  --text-3:    #8a97aa; /* labels, column heads, running totals */
  --ink:       #0c1016; /* text on --lit */
  --ink-2:     #3d4654; /* second line on --lit */
  /* the game's colours */
  --unique:      #af6025; /* a unique item: fills, borders and the box mark only (too dark for small text) */
  --unique-text: #d9905a; /* a unique item's name as text */
  --game-line:   #9aa2ff; /* the game's pale blue: its modifier lines, in the card and the lines table */
  --game-prop:   #c8c0ae; /* the game's property and requirement lines, and its description text */
  --fire:      #f0703f;
  --cold:      #6db9f0;
  --lightning: #ecd24a;
  --chaos:     #d56be0;
  --physical:  #c9c2b4;
  /* what a step does to you */
  --gain:      #5fcf8f; /* a number that went up in your favour (always with an up mark or a plus) */
  --cost:      #f07a72; /* a number that went against you, or a price (always with a down mark or the word) */
  --gain-ink:  #14663a; /* --gain on --lit */
  --cost-ink:  #a3271f; /* --cost on --lit */
  --orb:       #dcb65c; /* orbs: the coin dot and the orb figure */
  --focus:     #ffffff; /* keyboard focus ring */
  /* header bands of the game's-words card: fill, then its text */
  --band-unique:      linear-gradient(#5a3115, #3b2110);  --band-unique-text:  #f3d2ae;
  --band-gem:         #12303f;                            --band-gem-text:     #d6ecf7;
  --band-passive:     #2f2c18;                            --band-passive-text: #efe6c4;
}
```

**Measured contrast** (WCAG ratio, worked out with a script from these hex values, 27 Dec 2026). Body text needs 4.5, marks and control edges 3.

| Colour | on `--bg` | on `--panel` | on `--raise` | on `--well` |
| --- | --- | --- | --- | --- |
| `--text` | 15.8 | 14.5 | 13.1 | 16.5 |
| `--text-2` | 9.1 | 8.3 | 7.5 | 9.5 |
| `--text-3` | 6.4 | 5.9 | 5.3 | 6.7 |
| `--unique-text` | 7.3 | 6.7 | 6.1 | 7.7 |
| `--game-line` | 8.2 | 7.5 | 6.8 | 8.5 |
| `--game-prop` | 10.5 | 9.7 | 8.7 | 11.0 |
| `--fire` | 6.4 | 5.9 | 5.3 | 6.7 |
| `--cold` | 8.9 | 8.2 | 7.4 | 9.3 |
| `--lightning` | 12.6 | 11.6 | 10.4 | 13.2 |
| `--chaos` | 6.4 | 5.8 | 5.3 | 6.7 |
| `--physical` | 10.8 | 9.9 | 8.9 | 11.3 |
| `--gain` | 9.8 | 9.0 | 8.1 | 10.3 |
| `--cost` | 7.0 | 6.4 | 5.8 | 7.3 |
| `--orb` | 9.9 | 9.1 | 8.2 | 10.3 |
| `--edge` (marks, edges: needs 3) | 3.7 | 3.4 | 3.1 | 3.9 |
| `--unique` (marks only: needs 3) | 4.1 | 3.8 | 3.4 | 4.3 |
| `--focus` | 19.1 | 17.5 | 15.8 | 19.9 |

On `--lit`: `--ink` 15.9, `--ink-2` 8.0, `--gain-ink` 5.9, `--cost-ink` 6.1. `--lit` against `--panel`: 14.6. Band text on its band: unique 7.8 (top) to 10.4 (bottom), gem 11.3, passive 11.2. `--line` is 1.3 against a panel: it is a rule, never a control's only edge.

**Colour never speaks alone.** A damage type always has its word beside its colour ("Cold spell"). A gain has an up mark or a plus, a cost a down mark or the word. A unique item has the box mark. "How sure" is dots and words. The lit link also carries the words "this step".

### 1.3 Type

Two voices, two families, both SIL Open Font Licence 1.1 (checked in the `@fontsource` packages, 27 Dec 2026), hosted by us as `woff2`, latin subset, `font-display: swap`. Five files, about 130 KB in all:

| File | Used for |
| --- | --- |
| IBM Plex Sans 400, 500, 600 | everything the site says, and every number |
| Alegreya SC 500 | the game's names: page titles, the card's header band |
| Alegreya 500 | the game's lines, inside the card and the lines table |

Fallbacks: `"IBM Plex Sans", system-ui, "Segoe UI", Roboto, sans-serif` and `"Alegreya", Georgia, "Times New Roman", serif`.

Checked in the font files: IBM Plex Sans digits, and its `× ÷ − +`, are all the same width, so numbers line up in columns with no extra setting and no third typeface. Alegreya's digits are old-style by default: set `font-variant-numeric: lining-nums` on all game text. Neither subset holds arrows or triangles: draw those as SVG (1.6), never as text characters.

| Role | Face | Size / line | Weight | Where |
| --- | --- | --- | --- | --- |
| `label` | Plex Sans | 12 / 16, capitals, tracking 0.06em | 600 | panel heads, column heads, link labels of the sum on desktop |
| `small` | Plex Sans | 13 / 18 | 400 | second lines, notes, running totals, the status line |
| `body` | Plex Sans | 15 / 22 | 400 | sentences, row names (500), buttons (500) |
| `figure` | Plex Sans | 15 / 22 | 500 | numbers in tables, right-aligned |
| `link-value` | Plex Sans | 20 / 26 desktop, 18 / 24 phone | 600 | the value in a link of the sum. 16 / 22 when the value is longer than 6 characters on desktop. |
| `result` | Plex Sans | 30 / 34 desktop, 28 / 32 phone | 600 | the result of the sum, and the readout's damage figure (20 / 26 in the phone bar). **The only type above 24 px on the site.** |
| `game-title` | Alegreya SC | 28 / 32 desktop, 24 / 28 phone | 500 | the name at the top of a page |
| `game-name` | Alegreya SC | 18 / 22 | 500 | the card's header band |
| `game-line` | Alegreya | 15 / 21, lining figures | 500 | the game's lines |
| `game-kind` | Alegreya | 13 / 16 | 500 | the kind line under a name in the band |

There are no other sizes. A page's own headings are panel heads in `label`.

### 1.4 Spacing, corners, rows

```css
:root {
  --s1: 2px; --s2: 4px; --s3: 8px; --s4: 12px; --s5: 16px; --s6: 24px; --s7: 32px;
  --r0: 0;   /* table rows, the tape, the readout bar */
  --r1: 2px; /* links of the sum, tags, text fields, tabs */
  --r2: 4px; /* panels, buttons, the game's-words card */
}
```

| Row | Phone | Desktop |
| --- | --- | --- |
| A row you press (step, name, slot, question) | 52 px with two lines, 44 px with one | 36 px, one line |
| A row you only read (line of an item, a cost, a readout line) | 40 px least | 32 px least |
| Table head | 24 px | 28 px |
| Tab, button, text field | 44 px | 36 px |
| Panel head band | 32 px | 32 px |
| Panel padding | 12 px | 12 px (16 px in the open step) |
| Gap between panels | 12 px | 12 px in a column, 24 px between main and rail |

A name is never cut short with dots: a clipped game name cannot be looked up in the game. Long names wrap and the row grows.

### 1.5 Shared parts, drawn once

**Panel.** `--panel` body, 1 px `--line` border, `--r2`. Head band: `--raise`, 32 px, the title in `label` at the left, an optional note in `small` `--text-3` at the right.

```
+--------------------------------------+
| WHAT TO DO, IN ORDER    press a step |
+--------------------------------------+
| ...                                  |
+--------------------------------------+
```

**Button.** `--raise` fill, 1 px `--edge` border, `--r2`, `body` 500. The main button of a view has a 1 px `--text` border and weight 600. No button is ever filled light: that is kept for the lit link. States: pointer over (border `--text`), pressed (fill `--well`), focus (ring), off (text `--text-3`, border `--line`, `aria-disabled`, and a line beside it saying why).

**Marked name.** A game name that opens the game's-words card: its mark, the name, a dotted underline (1 px, `--text-3`, 3 px below). It is a `<button>`. See 2.7.

**Link inside the site.** `--text`, solid underline. **Link that leaves the site**: see 2.16.

### 1.6 Marks to draw (our own; no game art)

All are inline SVG, `currentColor`, 1.5 px stroke, drawn on a square of the size given. There is no artist: the builder draws them.

| Mark | Size | Meaning |
| --- | --- | --- |
| filled diamond | 10 px (14 px beside a page title) | a skill gem; filled in its damage colour |
| hollow diamond | 10 px | a support gem |
| ring | 10 px | a passive; a notable has a dot in the ring; a keystone is a double ring |
| box | 10 px (14 px beside a page title) | an item; `--unique` stroke when it is a unique item |
| three dots | 3 dots of 6 px, 3 px apart | how sure: filled dot `--text`, empty dot `--edge` ring |
| up triangle, down triangle | 8 px | gain, cost |
| caret | 12 px | a row that opens: points right when closed, down when open |
| out arrow | 12 px | leaves the site: an arrow leaving the corner of a square |
| magnifier | 16 px | search |
| cross | 16 px | close, clear |
| plus, minus, frame | 16 px | tree: closer, further, fit |
| coin dot | 8 px filled `--orb` | an orb cost |
| hatch | 6 px stripes at 45 degrees, `--line` on `--panel` | not worked out yet |

---

## 2. Components

### 2.1 Top bar, with search

**Shows:** the site's name (link to Home), the search field, the link to "How we work it out".

Desktop, 48 px high, stays at the top while scrolling:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ Search a skill or a unique item          ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
```

Phone, on Home (two rows, does not stay):

```
+--------------------------------------+
| Why it works    [How we work it out] |
| [ Search a skill or a unique item  ] |
+--------------------------------------+
```

Phone, on every other page (one row, 44 px; `[⌕]` is the magnifier mark alone, with the hidden word "Search"; the field opens under the bar when it is pressed):

```
+--------------------------------------+
| Why it works [⌕] [How we work it out]|
+--------------------------------------+
```

Notes for the builder:
- The field is 360 px wide on desktop, full width on phone, `--well`, 1 px `--edge`. A cross inside it clears it once it holds text.
- **Search rules.** It searches the names of skill gems and unique items only (about 795 in the drawing's list). Capitals, apostrophes, hyphens and accents are ignored on both sides ("doedres" finds Doedre's Tenure). Order of results: worked pages first; then names where a word starts with what was typed; then names that hold it anywhere; A to Z inside each group. Searching starts at the first character.
- **On Home** the results are the page itself: the lists below narrow as you type (3.1).
- **On every other page** results open as a list under the field (on phone: full width under the bar), at most 8 rows of 44 px (36 on desktop), each a mark, the name, its kind, and either its "how sure" mark or "not worked out yet". Below them, when there are more: "[See all 23 on the home page]", which opens Home with the search filled in.
- Keys: Down and Up move through results, Enter opens the one marked (the first if none is marked), Escape clears and closes and puts focus back in the field. Build it as a combobox with a listbox (`role="combobox"`, `aria-expanded`, `aria-activedescendant`).
- States. Empty field: no list. No match: one row, not pressable, "No skill or unique item has that name. Check the spelling." Loading (the list of names is fetched on first focus on pages other than Home): one row, "Fetching the names..." after 300 ms. Failed: "The list of names didn't load. [Open the home page], where every name is listed." No script: the field is replaced by a link "[Find a name on the home page]".
- Data needed: one index of `{name, kind (skill | unique item), kind line, damage type, address, worked (yes | no), how-sure label}`.

### 2.2 Level tabs

```
 Your level  [ 41 ][ 52 ][*65*]   The steps stay. The numbers follow your level.
```

Phone: the three tabs fill the width, each at least 64 px wide and 44 px high; the note goes under them in `small`.

Notes for the builder:
- Three tabs from the page data (the levels can differ by skill). The chosen tab: `--raise` fill, 2 px `--text` top border, weight 600, `aria-current="true"`. The others: `--panel`, 1 px `--edge`, weight 400.
- Pressing a tab changes every number on the page in place: steps table, open step, sum, readout, staying alive, gear searches. The steps, their order, the open step and the place scrolled to do not move. Nothing animates.
- The level is kept in the address, so a link carries it, and the last choice is remembered on the device for the next worked page. On arrival with neither: the highest tab, as in the drawing.
- Each tab is a link, so it works without script.
- A number that does not exist at a level (the skill is not yet available) shows the "not worked out yet" cell (2.15) with the reason.

### 2.3 Steps table, and one step row

The first thing on a worked skill page. One row per step, in the order to do them.

Desktop (row 36 px):

```
+------------------------------------------------------------------------------------------+
| WHAT TO DO, IN ORDER                          press a step for its reason and its sum    |
+------------------------------------------------------------------------------------------+
|  #    STEP                          COSTS                 ADDS    DAMAGE   MANA    HOW   |
|                                                                 A SECOND   LASTS   SURE  |
|  1 ◆  Cast Living Bomb first        Partner skill   next Comet ×2     99  2.5 min  ●○○ > |
|  2 □  Get a staff made for it       Both hands            +172%      269     23 s  ●●○ > |
|  3 ◇  Elemental Penetration         A little more Mana     +60%      430     16 s  ●●○ > |
|  4 ◇  Concentrated Area             Half the area          +30%      559     16 s  ●●○ > |
|  5 ◇  Elemental Focus               Third socket           +25%      698     16 s  ●●○ > |
|  6 ◇  Chaos Attunement              Fourth socket, 2 Ex    +20%      838     11 s  ●●○ > |
|  7 ○  Elemental Force               8 points               +62%    1,355     12 s  ●●○ > |
|  8 ○  Breath of Ice                 7 points               +42%    1,919     13 s  ●●○ > |
|  9 ○  Potent Incantation            5 points               +29%    2,477     13 s  ●●○ > |
| 10 ○  Practiced Signs               2 points                +9%    2,688     11 s  ●●○ > |
| 11 ○  Efficient Casting             5 points            Mana ×2    2,688     22 s  ●●○ > |
+------------------------------------------------------------------------------------------+
| All 11 steps                        27 points, 2 Ex    99 to 2,688                       |
+------------------------------------------------------------------------------------------+
| IF YOU CAN AFFORD IT                                                                     |
| 12 ◇  Considered Casting            Fifth socket, 154 Ex   +15%    3,093     23 s  ●●○ > |
+------------------------------------------------------------------------------------------+
| ●○○ theory    ●●○ adds up on paper    ●●● seen working in game     [What these mean]     |
| Damage is a second, against a boss. Each number counts the steps above it as done.       |
+------------------------------------------------------------------------------------------+
```

Phone (row 52 px, two lines):

```
+--------------------------------------+
| WHAT TO DO, IN ORDER                 |
| press a step for its reason and sum  |
+--------------------------------------+
|  # STEP                 ADDS, DAMAGE |
|  1 ◆ Cast Living Bomb   next Comet > |
|      first                      ×2   |
|      Partner skill  ●○○         99   |
|  2 □ Get a staff made      +172%   > |
|      for it                          |
|      Both hands  ●●○          269    |
|  7 ○ Elemental Force        +62%   > |
|      8 points  ●●○          1,355    |
| ...                                  |
+--------------------------------------+
| All 11 steps  27 points, 2 Ex        |
|               99 to 2,688            |
+--------------------------------------+
```

Notes for the builder:
- **One row** holds: the step's number; its mark (gem in its damage colour, support, passive, item); its name (`body` 500); what it costs, short (`small` `--text-2`, an orb figure in `--orb` with the coin dot); what it adds (`figure`, `--gain` with a plus, or `--cost` with a minus or down mark when the step is a trade-off that lowers damage); damage a second after it (`figure`); one more measure the page data may name (here "Mana lasts"; shown on desktop, and in the readout on phone); the "how sure" dots; the caret.
- **The bar.** Behind each damage figure sits a flat bar, `--raise` on `--panel`, as wide as that figure's share of the last row's figure. It shows how far along the road each step is. It is not a judgement of whether the damage is enough: there is no yardstick for that yet (see "not checked").
- The whole row is one button (`aria-expanded`). Pressing it opens the step under the row (2.4) and closes any other open step; the pressed row stays where it was on screen. Pressing it again closes it. The address gains `#step-7`, and arriving with that address opens that step. On first arrival every step is closed, so the whole road shows.
- States of a row: closed; open (the row gets `--raise` and the caret points down); pointer over (`--raise`); focus (ring); reported (after "I played this", a small filled dot in `--text` after the name, with the hidden text "you reported this").
- The rule "If you can afford it" starts a second group, for steps the page data marks as optional. The totals row comes before it and counts only the main group.
- One step, two hundred steps: the table has no height limit and never scrolls inside itself. Nothing in the drawing's sums goes past 12 steps.
- States of the table. Empty cannot occur: a page with no steps is a "not worked out yet" page (3.4). Loading cannot occur: the rows are in the page. Failed: if a level's numbers are missing, the rows keep their names and costs and each number cell shows the "not worked out yet" cell.
- Data needed for each step, at each level: number, kind of mark, damage type, name, short cost, orb cost and its date, adds (text and whether it is a gain or a cost), damage after, the extra measure, label (theory, adds up on paper, seen working in game), optional group, plus everything in 2.4 and 2.5.

### 2.4 The open step

Opens under its row. Order: our reason; what it costs; the game's own words; the sum; then the actions.

Desktop (inside the table, 16 px padding, two columns over the sum):

```
|  7 ○  Elemental Force               8 points               +62%    1,355     12 s  ●●○ v |
| +--------------------------------------------------------------------------------------+ |
| | WHY                                          | +----------------------------------+  | |
| | 20% increased Elemental Damage, and 68%      | |         ELEMENTAL FORCE          |  | |
| | increased in all once you count ○ Raw Power  | |          Notable passive         |  | |
| | and three small passives on the way. They    | | -------------==========--------- |  | |
| | are your first increases, so they count in   | |  +3% to all Elemental Resistances|  | |
| | full.                                        | |  20% increased Elemental Damage  |  | |
| |                                              | |                                  |  | |
| | WHAT IT COSTS                                | | The game's own words, game 1.0.1 |  | |
| | ○ 8 passive points ..... from where a        | +----------------------------------+  | |
| |                          Sorceress starts    |                                       | |
| | On the way ............. 2 Elemental Damage, |                                       | |
| |                          ○ Raw Power,        |                                       | |
| |                          3 Strength,         |                                       | |
| |                          Spell Damage        |                                       | |
| | It also gives .......... ^ 3% to Resistances |                                       | |
| |--------------------------------------------------------------------------------------| |
| | HOW 1,355 IS MADE                             level 65, a boss with 50% Resistances  | |
| | (the sum, 2.5)                                                                       | |
| |--------------------------------------------------------------------------------------| |
| | ●●○ Adds up on paper   game 1.0.1, 27 Dec 2026                                       | |
| | [Show it on the tree]   [I played this]                                              | |
| +--------------------------------------------------------------------------------------+ |
```

Phone (one column, in this order):

```
|  7 ○ Elemental Force        +62%   v |
|      8 points  ●●○          1,355    |
| WHY                                  |
| 20% increased Elemental Damage, and  |
| 68% increased in all once you count  |
| ○ Raw Power and three small passives |
| on the way. They are your first      |
| increases, so they count in full.    |
| WHAT IT COSTS                        |
| ○ 8 passive points                   |
|   from where a Sorceress starts      |
| On the way                           |
|   2 Elemental Damage, ○ Raw Power,   |
|   3 Strength, Spell Damage           |
| It also gives                        |
|   ^ 3% to Resistances                |
| (the game's-words card, 2.6, full    |
|  width)                              |
| HOW 1,355 IS MADE                    |
| (the sum as a tape, 2.5)             |
| ●●○ Adds up on paper                 |
| game 1.0.1, 27 Dec 2026              |
| [Show it on the tree]                |
| [I played this]                      |
```

Notes for the builder:
- **Why**: our reason, `body`, at most about 320 characters. Game names inside it are marked names.
- **What it costs**: rows of label and value. A cost row has the down mark in `--cost` or the coin dot in `--orb`; a side gain has the up mark in `--gain`. An orb cost shows its source and date after it in `small`: "about 2 Exalted (poe.ninja's figure, 27 Dec)". If the price did not load: "price not loaded" in `--text-3`, never a guessed figure.
- **The card** is 2.6, fixed in place (not floating). For a step that is gear to find instead of one named thing (step 2, the staff), the card's band reads "A staff with at least" and its lines are the lines to look for.
- **The sum** is 2.5 and is open as soon as the step opens: it is not behind a second press. Its head reads "How 1,355 is made".
- **Under the sum**: this step's own status label (2.12), then the actions. "Show it on the tree" appears on passive steps, scrolls to the tree panel and sets it to this step. A step that is an item shows its trade link (2.16) here. "I played this" is 2.13.
- States: a step whose sum is not worked out shows the "not worked out yet" panel (2.15) in place of the sum, and its label is "theory".

### 2.5 THE SUM

The one loud element of the site. A chain of links: each link is one thing done to the number, in the order a person keys it. The link this step changed is lit. After every link the running total is printed, so the sum can be checked one link at a time on any calculator.

It draws on the paper tape of a desk adding machine: one operation to a line, the sign in its own column, the total ruled off with a double line. The lit link is the colour of that paper.

Desktop (a row of links; the result on its own row under a double rule):

```
| HOW 1,355 IS MADE                             level 65, a boss with 50% Resistances |
+-------------------------------------------------------------------------------------+
| +---------+ ########### +-----------+ +----------+ ########### +---------+ +------+ |
| | HIT     | # INCREASES # | MULTI-    | | BOSS     | # EXTRA     # | CRITICAL| | CAST | |
| |         | #           # | PLIERS    | | RESISTS  | #           # | HITS    | | TIME | |
| |   560   | #  × 1.68   # |  × 2.57   | |  × 0.80  | #  + 299    # |  × 1.13 | |÷ 1.86| |
| | 448 to  | # ^ was     # | staff     | | 50%,     | # ^ was     # | 13%     | | secs | |
| | 672,    | #   × 1.00  # | 1.58,     | | less 30  | #   + 230   # | land    | | a    | |
| | Comet   | # this step # | Concen-   | | pene-    | # this step # | double  | | cast | |
| | level   | #           # | trated    | | tration  | # Chaos,    # |         | |      | |
| | 16      | #           # | Area 1.3, | |          | # each hit  # |         | |      | |
| |         | #           # | Elemental | |          | #           # |         | |      | |
| |         | #           # | Focus 1.25| |          | #           # |         | |      | |
| | ....... | # ......... # | ......... | | ........ | # ......... # | ....... | | .... | |
| |     560 | #       941 # |     2,415 | |    1,932 | #     2,231 # |   2,521 | | 1,355| |
| +---------+ ########### +-----------+ +----------+ ########### +---------+ +------+ |
| =================================================================================== |
| DAMAGE A SECOND                                                                     |
| = 1,355                                                                             |
| was 838 before this step                                                            |
+-------------------------------------------------------------------------------------+
| In one line: (560 × 1.68 × 2.57 × 0.8 + 299) × 1.13 ÷ 1.86 = 1,355                   |
| Key one link at a time and check it against the small number under each.            |
| The calculator rounds as it goes, so your own sum can land a few points off.        |
+-------------------------------------------------------------------------------------+
```

Phone (the same list, turned into a tape: sign, value, what it is, running total):

```
+--------------------------------------+
| HOW 1,355 IS MADE                    |
| level 65, a boss with 50% Resistances|
+--------------------------------------+
|        560  Hit                  560 |
|             448 to 672, Comet        |
|             level 16                 |
|######################################|
|# ×    1.68  Increases            941#|
|#            ^ was × 1.00, this step #|
|######################################|
|  ×    2.57  Multipliers        2,415 |
|             staff 1.58, Concentrated |
|             Area 1.3, Elemental      |
|             Focus 1.25               |
|  ×    0.80  Boss resists       1,932 |
|             50%, less 30 penetration |
|######################################|
|# +     299  Extra              2,231#|
|#            ^ was + 230, this step  #|
|#            Chaos, each hit         #|
|######################################|
|  ×    1.13  Critical hits      2,521 |
|             13% land double          |
|  ÷    1.86  Cast time          1,355 |
|             seconds a cast           |
|======================================|
| DAMAGE A SECOND                      |
| = 1,355                              |
| was 838 before this step             |
+--------------------------------------+
| In one line:                         |
| (560 × 1.68 × 2.57 × 0.8 + 299)      |
| × 1.13 ÷ 1.86 = 1,355                |
| Key one link at a time and check it  |
| against the number at the right.     |
+--------------------------------------+
```

Notes for the builder. A quick build of this was rendered at 1280 and 360 px with the real fonts and worst-case figures (ten links, a seven-figure result); the sizes below are the ones that held.

- **Structure.** One ordered list (`<ol>`); each link is a list item holding, in this order: label, sign and value, detail, running total. The result is the last item. The same markup serves both layouts: a wrapping row from 720 px, a stacked tape below.
- **A link, desktop.** A cell: `--well` fill, 1 px `--line`, `--r1`, padding 6 px 8 px 4 px. It grows to share the row (`flex: 1 1 96px`), never narrower than 96 px, 4 px between cells. Inside, top to bottom: label (`label`, `--text-3`, may wrap to two lines); sign and value (`link-value`; the sign in weight 400 `--text-3`, the value `--text`; never wraps); detail (`small`, `--text-2`, wraps freely); then, pushed to the foot of the cell above a dotted 1 px `--line` rule, the running total (`small`, `--text-3`, right-aligned). All cells in a row are the same height.
- **A link, phone.** A row at least 44 px high, 1 px `--line` under it, in three columns: sign and value (92 px: the sign at the left edge, the value right-aligned, `link-value`); label (`body` 500) with the detail under it (`small`); running total (72 px, right-aligned, `small` `--text-3`). No cell borders.
- **The lit link.** The link whose value this step changed: `--lit` fill and border, text `--ink`, second-line text `--ink-2`. Its detail line starts with what the value was: an up triangle and "was × 1.00" in `--gain-ink` weight 600 when the change helps, a down triangle in `--cost-ink` when it hurts (a longer cast time), then the words "this step". A step can light more than one link (step 7 changes both Increases and Extra, as drawn): light each. The first step of a page has no "was", so nothing is lit and the head reads "How 99 is made, with Comet alone".
- **The result.** On its own row, under a 3 px double rule in `--text`: label `label`, then "=" and the value in `result`, then "was 838 before this step" in `small` `--text-2`. On phone the label sits above the value, never beside it (a seven-figure value needs the width).
- **Nothing else on the page uses `--lit` or the `result` size**, apart from the readout's damage figure. No glow, no shadow, no animation: the fill is the loudness.
- **The line under it** holds the whole sum once, with brackets where they are needed, selectable as text, in `small`. Brackets matter: keyed without them on a calculator that multiplies before it adds, step 7 comes to 2,116, not 1,355 (worked out for this file). The running totals are the safe way to check, and the line says so.
- **Signs** are the real characters `×`, `÷`, `+`, `−` (U+00D7, U+00F7, U+002B, U+2212), which the font holds at digit width. Each link also has hidden text for screen readers: "times 1.68, running total 941".
- **Links vary by skill.** The list is data: 4 to 10 links, any labels (an attack has "Attack time", a second "Extra" can follow the first). More than fit on one desktop row wrap to a second row; the result always starts a new row.
- **Figures.** Values show at most 2 decimals; running totals and results are whole numbers with thousands commas. The running total is worked from the unrounded factors, so a person keying the rounded values can be a few points off: inside 1 in 100, and the line under the sum says so.
- **States.** Not worked out: 2.15 in place of the list. A level with no figures: the same. The small version used in "staying alive" (2.11) is this component with `link-value` at 16 / 22 and the result at 20 / 26.
- **Data needed**, for each step at each level: the list of links, each `{label, sign (start | × | + | − | ÷), value as shown, detail, running total, changed (yes | no), value before, better or worse}`; the result and the result before; the one-line form; what it assumes (level, the boss).

### 2.6 The game's-words card

The game speaks here, in its own typeface, built like its own tooltip. Our voice appears once, in the foot, to say whose words these are.

```
+------------------------------------+
|        THE HALLOWED MONARCH        |   header band
|            Lavish Crown            |
+------------------------------------+
|         Requires Level 54          |
|   ---------=============--------   |   fading rule
|  Grants Skill: Level (1–20)        |
|          Holyflame Link            |
|  (150–200)% increased Armour and   |
|          Energy Shield             |
|     +(10–15) to all Attributes     |
|   +(10–15)% to all Elemental       |
|            Resistances             |
|    50% increased Light Radius      |
|  On Killing a Rare monster, a      |
|  random Linked Minion gains its    |
|      Modifiers for 60 seconds      |
+------------------------------------+
| The game's own words, game 1.0.1   |   our voice
| [Open its page]                    |
+------------------------------------+
```

Notes for the builder:
- Width: 300 to 360 px on desktop; the full width of its column on phone. Body `--well`, 1 px `--line`, `--r2`. Everything inside is centred.
- **Header band**: the name in `game-name` (true small capitals come with Alegreya SC: do not fake them with CSS), the kind line under it in `game-kind`. Band fill and text by kind: unique item `--band-unique` with a 1 px `--unique` rule under it; skill or support gem `--band-gem`; passive `--band-passive`. Padding 8 px 12 px 6 px.
- **Lines**: `game-line`, 6 px apart. Modifier lines in `--game-line`. Property and requirement lines ("Requires Level 54", "Cast Time: 2.40 sec") in `--game-prop` with their values in `--text`. A gem's description in `--game-prop`. The words are the game's, letter for letter, from the page data.
- **Fading rule** between groups (requirements, modifiers, description): 1 px high, 8 px above and below, `linear-gradient(90deg, transparent, <band colour>, transparent)`: `--unique` for a unique item, `--edge` otherwise.
- **Foot**: `small`, `--text-3`, left-aligned, a 1 px `--line` above it: whose words these are and the game version. If the name has a page of its own (a skill or a unique item), a link to it. Supports and passives have no page and no link.
- Longest content seen in the list: a gem with about 14 lines. The fixed card grows; the floating card scrolls inside itself past 60% of the screen height.
- States: lines missing from the data: the band, then "We don't hold this one's wording." in our voice. Never an empty card.
- Data needed: `{name, kind line, kind (unique | gem | support | passive), requirement lines, property lines, modifier lines, description, game version, address if it has a page}`.

### 2.7 A marked name, and how the card opens from it

Any game name in our own text can be pressed to read it in the game's words.

```
 ...once you count [○ Raw Power] and three small passives...
                    ..........
```

Notes for the builder:
- A marked name is a `<button>`: mark, name, dotted underline. It takes the colour of the text around it, except a unique item's name, which is `--unique-text`.
- **Pressing it opens the card floating.** Desktop: under the name, 320 px wide, kept inside the window, with a 1 px `--edge` border so it stands off the page. Phone: a sheet across the bottom of the screen, at most 70% of its height, with a 44 px bar on top holding the name and "[Close]"; the page behind is dimmed to half and cannot be pressed.
- It closes on: Escape, "[Close]", a press outside it, or a second press on the name. Focus goes into the card when it opens and back to the name when it closes. One card at a time.
- Nothing opens on hover: touch and mouse behave the same.
- **Tap size.** A name inside a sentence cannot be 44 px tall without breaking the line spacing. Give it a pressable area of 44 px by adding 11 px of padding above and below and taking the same off as negative margin. Where two marked names sit on lines one above the other their areas overlap by a few px; the nearer one wins. Marked names in rows and tables are in rows already 44 px or more.
- The same card opens from: a name in a reason, a cost, a question's answer, the sockets list, a gear slot, the "how it plays" strip, a dot on the tree. A row of search results does not open the card: it opens the page.
- States: no script: the name is plain text with its mark.

### 2.8 Tree panel

```
+----------------------------------------------------------+
| THE PASSIVE TREE                    27 points in all     |
+----------------------------------------------------------+
| [<] Step 7 of 12: Elemental Force [>]   [ ] Whole path   |
+----------------------------------------------------------+
| [+] [-] [Fit]                                            |
|            o                    o                        |
|     o - - ○ Potent Incantation        o                  |
|   ○ - - - o - - - - o - - - - o                          |
|   Breath of Ice      \         \ - - ○ Efficient Casting |
|          o            \    o                             |
|                  ● Elemental Force      o                |
|                  |                                       |
|                  ● - ●                                   |
|                       \                                  |
|                        o                                 |
|                         \                                |
|                          ◎ You start here                |
+----------------------------------------------------------+
| ON THIS STEP                                             |
| [○ Raw Power]  [○ Elemental Force]  and 6 small passives |
+----------------------------------------------------------+
| Filled: this step.  Ringed: steps before it.             |
| Dotted: still to come.                                   |
+----------------------------------------------------------+
```

Notes for the builder:
- Drawn by us in dots and lines (SVG), on `--well`. No game art. The canvas is as wide as its column: 4 to 3 on desktop and at most 560 px high; square on phone.
- **Three kinds of dot on the path.** This step's passives: filled `--lit`, 1.3 times the plain size. Earlier steps': a 1.5 px ring in `--text`, joined by a solid 1.5 px `--text` line. Later steps': a ring in `--text-3`, joined by a dotted line. Everything off the path: dots and lines in `--line`. The start is a double ring with its label. Named passives on the path carry their name in `small`; on phone only this step's names show.
- **Step picker**: back and forward move through the steps that take passives (two 44 px buttons and the step's name between). It also moves when a step row is opened, and "Show it on the tree" in an open step lands here. With no step open it shows the whole path.
- **Whole path** is a switch (a checkbox drawn as a switch, with its label): on, the view fits every step and later steps are drawn dotted; off, the view fits the path up to the chosen step.
- **Moving it.** Buttons: closer, further, fit. Mouse: drag to move, wheel with Ctrl held to zoom (a plain wheel scrolls the page). Touch: one finger scrolls the page, two fingers move and zoom the tree (`touch-action: pan-y`). The view starts fitted, so most people never need to move it.
- **Pressing a dot** on the path opens its game's-words card (2.7). Dots are small, so every named passive of the chosen step is also a marked name in "On this step" under the canvas: that list is how a keyboard or a screen reader reaches them. The canvas itself is `role="img"` with a label saying what it shows.
- States. No passives in this build: the panel is left out. A step with no passives chosen: the path up to it, and "This step takes no passive points." Tree data failed to load: the "On this step" list still shows, with "The picture of the tree didn't load." No script: the still picture of the whole path and the list.
- Data needed: dots `{x, y, kind, name}`, lines (with curves), the dots each step takes in order, the start, points in all.

### 2.9 Gear slots

A table, not a paper doll: we have no item pictures, and empty boxes arranged like a body would be decoration.

Desktop (one table, the width of the main column):

```
+-----------------------------------------------------------------------------------+
| WHAT YOU WEAR                             searches are for level 65               |
+-----------------------------------------------------------------------------------+
| SLOT         LOOK FOR                                   ADDS                      |
| Weapon       Staff with +2 to Cold spells               +172%  [Find one ↗]       |
|              58% more Spell Damage, 29% Cast Speed. Step 2.                       |
| Helmet     □ Crown of the Victor                        +15%   [Find it ↗]        |
|              One more level on every skill.                                       |
| Gloves     □ Doedre's Tenure                            +34%   [Find it ↗]        |
|              A lot of Spell Damage. Each cast takes 0.1 seconds longer.           |
| Ring       □ Snakepit                                   +28%   [Find it ↗]        |
|              Spell Damage and Cast Speed.                                         |
| Off hand     Taken by the staff                                                   |
| Body armour  Life and Resistances                              [Search ↗]         |
| Belt         Life and Resistances                              [Search ↗]         |
| Boots        Life and Resistances                              [Search ↗]         |
| Amulet       Life and Resistances                              [Search ↗]         |
| Ring         Life and Resistances                              [Search ↗]         |
+-----------------------------------------------------------------------------------+
| Every search opens the official trade site, pathofexile.com, in a new tab.        |
| The three unique items are each counted at level 65, on top of all twelve steps.  |
+-----------------------------------------------------------------------------------+
```

Phone (one slot):

```
| HELMET                         +15%  |
| □ Crown of the Victor                |
| One more level on every skill.       |
| [Find it on the trade site ↗]        |
```

Notes for the builder:
- A slot row: slot name (`label` on phone, `small` `--text-3` on desktop); what to look for (a unique item is a marked name in `--unique-text` with the box mark in `--unique`; anything else is plain `body`); one line of why (`small`); what it adds (`--gain`); the trade link (2.16) as a button, full width and 44 px on phone.
- On phone the button names the site in full; on desktop the short label has the site in its `aria-label` and in the line under the table.
- Kinds of slot: a unique item; a kind of item with lines to look for; "Life and Resistances" (until staying alive is worked out); taken ("Taken by the staff", `--text-3`, no button); not worked out yet (2.15 cell).
- The search changes with the level tab. The link is built on the page; nothing visits the trade site until a person presses it. No preloading, no prefetch on hover.
- Data needed: for each slot at each level `{slot, name or wording, kind, why, adds, the trade search}`; the league.

### 2.10 "How it plays" strip

```
+---------------------------------------------------------------------------+
| HOW IT PLAYS                                                              |
+---------------------------------------------------------------------------+
|  (1)----------------------(2)----------------------(3)                    |
|  ◆ Living Bomb            ○ Fire Infusion          ◆ Comet                |
|  Plant it on the enemy.   The bomb leaves one      Cast it, and it lands  |
|  It goes off once the     behind. You pick it up   as ice and fire        |
|  enemy has taken enough   from any distance, and   together.              |
|  damage, or dies.         it lasts 20 seconds.                            |
+---------------------------------------------------------------------------+
| Each Comet takes about two seconds and you can't move while it casts, so  |
| cast when nothing is about to hit you.                                    |
+---------------------------------------------------------------------------+
```

Phone: the same cells stacked, the numbers down the left edge joined by a vertical line.

Notes for the builder:
- 2 to 5 cells. Each: a number in a 24 px ring (`--edge`, `figure`), joined to the next by a 1 px `--edge` line; a marked name with its mark; up to 110 characters of what to do, `small`. Below the strip: up to 240 characters of advice, `body`.
- Nothing is pressable except the marked names.
- States: not worked out: the panel shows 2.15.

### 2.11 Staying alive

The method is not worked out yet. This is the container, and what it needs.

What ships if there is still no method:

```
+--------------------------------------+
| STAYING ALIVE            at level 65 |
+--------------------------------------+
|//////////////////////////////////////|
|/ Not worked out yet.                /|
|/ We have no Life or Resistance      /|
|/ target for this level that we can  /|
|/ show the sum for.                  /|
|//////////////////////////////////////|
| What we do know: these steps add 3%  |
| to your Resistances and barely any   |
| Life. The rest has to come from your |
| gear.  [See what you wear]           |
+--------------------------------------+
```

What it holds once there is a method (the figures are blanks on purpose: there are none yet):

```
+--------------------------------------+
| STAYING ALIVE            at level 65 |
+--------------------------------------+
| LIFE                                 |
| at least  _,___              ●○○   > |
| so that ________________________     |
+--------------------------------------+
| RESISTANCES                          |
| Fire __%  Cold __%  Lightning __%    |
|                              ●○○   > |
| so that ________________________     |
+--------------------------------------+
| These steps give you: ___ Life,      |
| __% to each Resistance. The rest     |
| comes from [what you wear].          |
+--------------------------------------+
```

Notes for the builder:
- Desktop: in the rail under the readout. Phone: its own panel after the steps table.
- **Two target rows.** Each: a `label`; the target as a `figure` at 20 / 26 (the three Resistances side by side, each with its word in its damage colour); the "how sure" dots; a caret. Under it one line in `small`: what the target is measured against. Each row is a button that opens **its sum** in place: the small version of 2.5, links and running totals and all, with its own status label under it.
- Both rows follow the level tab.
- The last block says what the steps already give and links to "What you wear".
- **What it needs from whoever works out the method**, for each level: a Life target (one number); a Resistance target (one number, or one for each of Fire, Cold and Lightning; whether Chaos has one); for each target, a list of links exactly as in 2.5; the one line saying what it is measured against; its label, game version and date; what the page's steps already give towards it. Until all of that exists for a level, that level shows the first sketch.
- Nothing in this panel is ever shown as a figure without its sum.

### 2.12 Status label

```
 [●●○ Adds up on paper]  game 1.0.1, 27 Dec 2026
```

| State | Dots | Words |
| --- | --- | --- |
| theory | ●○○ | Theory |
| adds up on paper | ●●○ | Adds up on paper |
| seen working in game | ●●● | Seen working in game |

Notes for the builder:
- A tag: 1 px `--edge` border, `--r1`, padding 2 px 8 px, the three dots then the words in `small` 500 `--text`. After the tag, outside it, the game version and the date in `small` `--text-2`. No colour is used: the dots and the words carry it.
- The tag is a link to "How we work it out", at the part that explains the three labels. In table rows the dots appear alone, with the words as hidden text and the key printed under the table.
- **Where it appears:** under a page's title (the lowest label of any step on the page); under every sum (that step's own); on each row of the steps table and of Home's worked list; in search results.
- **Out of date** (only if the idea in the hand-back is approved, and the site knows the game's current version): when the sums were made for an older game version, the line after the tag reads "game 1.0.1, 27 Dec 2026. The game has changed since: these sums are being redone." with a down triangle in `--cost`. The label itself drops to "theory".
- Data needed: label, game version, date, for each page and each step; the game's current version for the out-of-date state.

### 2.13 "I played this"

On each open step. It sends us a report; nobody on the team can play the game, so this is the only way a step reaches "seen working in game".

Before pressing:

```
 [I played this]
```

After pressing, it opens in place (no window over the page):

```
+--------------------------------------+
| YOU PLAYED STEP 7, ELEMENTAL FORCE   |
+--------------------------------------+
| Did it do what we said?              |
| ( ) Yes, about that much             |
| ( ) No, less than that               |
| ( ) I couldn't do the step           |
| Your level  [ 65 ]                   |
| Anything we should know (optional)   |
| [                                  ] |
| [                                  ] |
|                              0 / 500 |
| We get: the skill, the step, the     |
| level, your answer and your note.    |
| Nothing about you or your device.    |
| [Send]   [Never mind]                |
+--------------------------------------+
```

After sending, the form is replaced by:

```
+--------------------------------------+
| Sent, 27 Dec. Thank you.             |
| You said: yes, about that much, at   |
| level 65.                            |
| One report doesn't change the label. |
| We read each one, and say on this    |
| step when it has been seen working.  |
| [Change my report]                   |
+--------------------------------------+
```

Notes for the builder:
- **Valid input.** One of the three answers is needed: "Send" stays off, with the line "Pick one of the three." beside it, until one is chosen. Level: a whole number from 1 to 100, filled in from the level tab. Note: plain text, 0 to 500 characters, counted as typed; typing stops at 500.
- **Before:** the form says exactly what is sent. **During:** "Send" reads "Sending..." and cannot be pressed again. **After:** the thanks above. The report is also kept on the device, so the row shows its "reported" dot on later visits and "Change my report" opens the form filled in.
- **Failed:** the form stays, filled in, with "It didn't send. Nothing is lost: try again, or come back later." above the buttons.
- "Never mind" closes the form and sends nothing.
- **Where reports go is not decided.** The form is the same in each case; only the last button changes:
  - a free form service: "[Send]", as drawn;
  - a GitHub issue or an email, filled in for the visitor: the button becomes a link that leaves the site (2.16), "[Send it on GitHub ↗]" with the line "Opens github.com. Needs a GitHub account." The "sent" state then reads "Opened on GitHub. It is sent once you press Submit there.";
  - nowhere yet: **leave the control out altogether.** A button that goes nowhere is worse than none.
- No script: the control is left out.

### 2.14 Questions that open ("If yours isn't working")

```
+--------------------------------------+
| IF YOURS ISN'T WORKING               |
+--------------------------------------+
| You run out of Mana                > |
+--------------------------------------+
| You die while casting              v |
|   A cast holds you still for 2.4     |
|   seconds. Cast Speed on your staff  |
|   and ○ Practiced Signs, [step 10],  |
|   bring that down to 1.71. Life and  |
|   Resistances: see [Staying alive].  |
+--------------------------------------+
| Your own skill is killing you      > |
+--------------------------------------+
| The big blast feels weak           > |
+--------------------------------------+
```

Notes for the builder:
- Each question is a `<details>`: the question in `body` 500 with a caret at the right, a row of 44 px (36 on desktop, taller when the question wraps). The answer is `body`, indented 12 px, at most about 300 characters, and can hold marked names and links to steps. A link to a step opens that step and scrolls to it.
- Several can be open at once. All closed on arrival.
- 1 to 8 questions. None: the panel is left out.
- Works without script.

### 2.15 "Not worked out yet"

One look for everything we have not done, at three sizes. It is said plainly and is never hidden.

```
 A whole panel:                         A cell in a table:     A line:
+--------------------------------------+
|//////////////////////////////////////|    | not yet |          What goes in its sockets
|/ Not worked out yet.                /|                         isn't worked out yet.
|/ (one line: what is missing)        /|
|//////////////////////////////////////|
| (one line: what we do know, if any)  |
+--------------------------------------+
```

Notes for the builder:
- Panel: the hatch (1.6) as a 6 px frame inside the panel's border, "Not worked out yet." in `body` 500, then what is missing in `small` `--text-2`. Under the frame, on plain `--panel`, anything that is known.
- Cell: the words "not yet" in `small` `--text-3`, with the full reason as hidden text and as the cell's `title`. Never a dash, a zero or an empty cell: an empty cell reads as nothing to pay or nothing gained.
- Line: plain `small` `--text-2`.
- It uses no colour of its own. It is not an error and never uses `--cost`.

### 2.16 A link that leaves the site

```
 [Find it on the trade site ↗]  pathofexile.com
 See what people are playing on poe.ninja ↗
```

Notes for the builder:
- Always: the out arrow after the label; the site named in the label or, where the label is short, right after it in `small` `--text-3`; a new tab (`target="_blank" rel="noopener noreferrer"`); the hidden words "opens in a new tab".
- As a button (trade searches): the shared button with the arrow. As a link in a sentence: solid underline and the arrow.
- Nothing about a link is fetched before it is pressed. This is a rule of the project for the trade site, not only a style.
- States: the trade search could not be built for this slot at this level: no button, and the line "No search for this one yet."

### 2.17 Readout

It follows the open step: what the character has once the steps down to that one are done.

Desktop (in the rail, stays in view):

```
+-------------------------------+
| AFTER STEP 7 OF 12   level 65 |
+-------------------------------+
| 1,355                         |
| damage a second               |
| One cast ............ 1.86 s  |
| Mana lasts ............ 12 s  |
| Spent so far ....... 8 points,|
|                      2 Ex     |
+-------------------------------+
```

Phone (a bar fixed to the bottom of the screen, 56 px):

```
+--------------------------------------+
| Level 65, after step 7 of 12         |
| 1,355    1.86 s   12 s    8 pts, 2 Ex|
| damage   a cast   Mana    spent      |
+--------------------------------------+
```

Notes for the builder:
- With no step open: "Before step 1" and the bare skill's figures. It then follows whichever step was opened last, and keeps showing it after that step is closed.
- The damage figure is in `result` on desktop and 20 / 26 on phone. The other lines come from the page data (2 to 4 of them).
- The phone bar is `--raise` with a 1 px `--edge` line on top. Give the page 64 px of bottom padding and `scroll-padding-bottom: 64px`, so the bar never covers the thing in focus. The bar is not pressable.
- It appears on worked skill pages only.

### 2.18 Sockets list ("What you end up with")

```
+--------------------------------------+
| IN COMET'S SOCKETS                   |
+--------------------------------------+
| ◆ Comet                              |
| |- ◇ Elemental Penetration   step 3  |
| |- ◇ Concentrated Area       step 4  |
| |- ◇ Elemental Focus         step 5  |
| |- ◇ Chaos Attunement        step 6  |
| '- ◇ Considered Casting     step 12  |
| ◆ Living Bomb                        |
|    What goes in its sockets isn't    |
|    worked out yet.                   |
+--------------------------------------+
```

Notes for the builder: each name is a marked name; "step 3" is a link that opens that step. The joining lines are 1 px `--edge`. Rows 44 px on phone, 32 on desktop. Skills with nothing worked out show the 2.15 line.

### 2.19 Page foot

```
+--------------------------------------------------------------------------------+
| Not made by or connected with Grinding Gear Games.                             |
| Numbers: our own sums, made with Path of Building ↗ for game 1.0.1.            |
| Everything here is free to reuse: the source on GitHub ↗    [How we work it out]|
+--------------------------------------------------------------------------------+
```

`small`, `--text-3`, a 1 px `--line` above, 24 px above and below. On every page.

---

## 3. Map

```
 Home ( / ) ------------------ first thing anyone sees
   |-- search or a row ------> Worked skill page (5)
   |-- search or a row ------> Worked item page (2)
   |-- search or a row ------> A name not worked out yet (about 788)
   '-- top bar, page foot ---> How we work it out

 Worked skill page -- marked name --> the game's-words card (floats, same page)
                   -- gear slot ----> the trade site ↗ (new tab)
                   -- status label -> How we work it out
 Worked item page --- "skills it suits" row --> a worked skill page, or a name not worked out yet
                   -- trade link ---> the trade site ↗
 A name not worked out yet -- a row --> any worked page
 Any address that isn't a page ------> Page not found --> Home, or a name it guesses
```

The top bar (name to Home, search, "How we work it out") and the page foot are on every page. The browser's Back always works: opening a step, changing level and opening a card do not add steps to go back through, except that a step's `#step-7` address replaces the last one.

Addresses are the builder's to set in `build-plan.md`. What the screens need from them: one address for each name; the level and the open step in the address of a worked skill page.

---

## 4. Screens

### 4.1 Home

**Purpose.** Find the skill you play or the item you found.

**First glance lands on:** the search field. Then the worked pages.

Phone, first view:

```
+--------------------------------------+
| Why it works    [How we work it out] |
| [ Search a skill or a unique item  ] |
+--------------------------------------+
| Start from one skill or one item you |
| found. We show what to do next, in   |
| order, with the sum behind it.       |
+--------------------------------------+
| WORKED OUT                  7 of 795 |
+--------------------------------------+
| ◆ Comet                      ●●○   > |
|   Cold spell, from level 41          |
| □ The Hallowed Monarch       ●○○   > |
|   Unique helmet, level 54            |
| (five more rows, the same)           |
+--------------------------------------+
| ●○○ theory  ●●○ adds up on paper     |
| ●●● seen working in game             |
+--------------------------------------+
| EVERY OTHER NAME                 788 |
| These are found, but not worked out  |
| yet.                                 |
+--------------------------------------+
| SKILLS                           285 |
| A                             31   > |
| B                             18   > |
| C                             27   > |
| ...                                  |
+--------------------------------------+
```

Desktop, first view:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ Search a skill or a unique item          ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
| Start from one skill or one item you found. We show what to do next, in order, with the sum  |
| behind it.                                                                                   |
+----------------------------------------------------------------------------------------------+
| WORKED OUT                                                                          7 of 795 |
+----------------------------------------------------------------------------------------------+
|    NAME                     KIND                 YOU GET IT    AFTER THE STEPS    HOW SURE   |
| ◆  Comet                    Cold spell           level 41      2,688 a second     ●●○      > |
| □  The Hallowed Monarch     Unique helmet        level 54                         ●○○      > |
| (five more rows, the same)                                                                   |
+----------------------------------------------------------------------------------------------+
| ●○○ theory    ●●○ adds up on paper    ●●● seen working in game           [What these mean]   |
+----------------------------------------------------------------------------------------------+
| EVERY OTHER NAME                             found, but not worked out yet               788 |
+----------------------------------------------------------------------------------------------+
| SKILLS  285     [A][B][C][D][E][F][G][H][I][L][M][P][R][S][T][V][W]                          |
| A                                                                                            |
| ◆ Arc                   ◆ Arctic Armour         ◆ Armour Breaker        ◆ Artillery Ballista |
| (four columns, rows of 32 px, every name a link)                                             |
| B                                                                                            |
| ...                                                                                          |
| UNIQUE ITEMS  503   [A][B][C]...                                                             |
| ...                                                                                          |
+----------------------------------------------------------------------------------------------+
```

**On it.**
- **Top bar** (2.1). On Home the field is always open.
- **One line of what the site is**: `body`, at most 140 characters, from `writing.md`.
- **Worked out**: one row for each worked page, worked skills first, then items; in each group, the order the page data gives. A row: mark in its damage colour (or the box in `--unique`), the name (an item's in `--unique-text`), its kind, when you get it, the damage after the main steps (skills only; desktop only), the "how sure" dots, a caret. The whole row is a link to the page. The count in the head ("7 of 795") comes from the data.
- **The key** to the dots, and a link to "How we work it out".
- **Every other name**: two lists, Skills and Unique items, A to Z, each under letter heads. Every name is a link to its own page (4.4). Desktop: four columns, all letters open, a strip of letters above each list that jumps to the letter (only letters that have names). Phone: each letter is a `<details>` row of 44 px showing the letter and how many; pressing it lists its names in rows of 44 px. Names are `body`; a mark before each; no dots, since none is worked out.

**Searching here** narrows the page in place as you type: both worked rows and other names are filtered by the rules in 2.1, worked rows first; letter groups with a match open themselves and the rest are hidden; a line above the lists says "3 names match "mon"" with "[Clear]". Enter opens the first match. No list drops from the field on this page.

**States.**
- No match: "No skill or unique item has that name. Check the spelling. [Clear]", and under it the worked list as usual.
- One match: that row alone, and Enter opens it.
- Loading: cannot occur for the lists, which are in the page.
- Failed: cannot occur for the same reason. If the script fails, the lists stay complete and the letters work.
- No script: everything is listed; the field is replaced by the line "Pick a name from the lists below."
- Arriving with a search in the address (from "See all 23 on the home page"): the field is filled and the page is already narrowed.

### 4.2 A worked skill page

**Purpose.** See what to do next for this skill, what it adds and costs, and check the sum.

**First glance lands on:** the steps table. The main action is pressing a step.

Phone, first view:

```
+--------------------------------------+
| Why it works [⌕] [How we work it out]|
+--------------------------------------+
| ◆ COMET                              |
| Cold spell. You get it at level 41.  |
| [●●○ Adds up on paper]               |
| game 1.0.1, 27 Dec 2026              |
+--------------------------------------+
| Your level                           |
| [   41   ][   52   ][  *65*  ]       |
| The steps stay. The numbers follow.  |
+--------------------------------------+
| WHAT TO DO, IN ORDER                 |
| press a step for its reason and sum  |
+--------------------------------------+
|  # STEP                 ADDS, DAMAGE |
|  1 ◆ Cast Living Bomb   next Comet > |
|      first                      ×2   |
|      Partner skill  ●○○         99   |
|  2 □ Get a staff made      +172%   > |
|      for it                          |
|      Both hands  ●●○          269    |
+--------------------------------------+
| Level 65, before step 1              |
| 99       2.4 s    2.5 min  nothing   |
| damage   a cast   Mana     spent     |
+--------------------------------------+
```

Then, scrolling, in this order: the rest of the steps table (2.3); If yours isn't working (2.14); Staying alive (2.11); In Comet's sockets (2.18); The passive tree (2.8); What you wear (2.9); How it plays (2.10); How sure are we? (below); page foot.

Desktop at 1280, first view:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ Search a skill or a unique item          ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
| ◆ COMET                                                      | +--------------------------+ |
| Cold spell. You get it at level 41.                          | | BEFORE STEP 1   level 65 | |
| [●●○ Adds up on paper]  game 1.0.1, 27 Dec 2026              | +--------------------------+ |
|                                                              | | 99                       | |
| Your level [ 41 ][ 52 ][*65*]  The steps stay. The numbers   | | damage a second          | |
|                                follow your level.            | | One cast ........ 2.4 s, | |
| +----------------------------------------------------------+ | |                  93 Mana | |
| | WHAT TO DO, IN ORDER      press a step for its reason    | | | Mana lasts ..... 2.5 min | |
| |                           and its sum                    | | | Spent so far ... nothing | |
| +----------------------------------------------------------+ | +--------------------------+ |
| |  #   STEP                   COSTS         ADDS   DAMAGE  | | +--------------------------+ |
| |  1 ◆ Cast Living Bomb first Partner skill  ×2       99 > | | | STAYING ALIVE   level 65 | |
| |  2 □ Get a staff made for it Both hands  +172%     269 > | | +--------------------------+ |
| |  3 ◇ Elemental Penetration  More Mana     +60%     430 > | | | (2.11)                   | |
| |  4 ◇ Concentrated Area      Half the area +30%     559 > | | |                          | |
| |  ...                                                     | | +--------------------------+ |
| |  (the full table with every column is 2.3)               | | ON THIS PAGE               | |
| +----------------------------------------------------------+ | [If yours isn't working]   | |
|                                                              | [In Comet's sockets]       | |
|                                                              | [The passive tree]         | |
|                                                              | [What you wear]            | |
|                                                              | [How it plays]             | |
|                                                              | [How sure are we?]         | |
+----------------------------------------------------------------------------------------------+
```

By the row heights in 1.4, the eleven main steps show in the first view of a 1280 by 720 window. Worked out from the sizes, not built.

**On it.**
- **Head**: the mark (14 px, in the skill's damage colour); the name in `game-title`; one line of kind and when you get it (`body`, the damage type's word included); the page's status label (2.12).
- **Level tabs** (2.2).
- **Steps table** (2.3) with the open step (2.4) and the sum (2.5).
- **Rail** (desktop from 1080 px, 352 px wide, stays in view as one block): readout (2.17), staying alive (2.11), and "On this page", a list of links that jump to each panel. On phone the readout is the bottom bar, staying alive is a panel in the page, and "On this page" is left out.
- **Main column, after the table**, each a panel: If yours isn't working (2.14); In Comet's sockets, beside "On your passive tree", a list of the named passives with their step and points (desktop: side by side; phone: one after the other) (2.18); The passive tree (2.8); What you wear (2.9); How it plays (2.10).
- **How sure are we?** The last panel: the page's status label, then up to 600 characters in `body` saying what every sum on the page assumes (the class, the gem level, the staff, the boss) and what is not worked out, then the link out "See what people are playing on poe.ninja ↗".

**States.**
- First arrival: every step closed, the highest level chosen (or the remembered one), the readout at "Before step 1".
- Arriving with a step in the address: that step open and scrolled to, with the bottom bar not covering it.
- A level with missing figures: names and costs stay; number cells show "not yet" (2.15); the sum shows the 2.15 panel.
- Loading: the page arrives whole; only the fonts can be late. Text shows at once in the fallback faces and swaps. The tree's picture may arrive after the rest: its canvas holds its size with "Drawing the tree..." in `small` so nothing jumps.
- Failed: per panel, as each component says. One panel failing never blanks another.
- No script: steps are `<details>` and open; level tabs are links; marked names are plain; the tree is a still picture; "I played this" is left out; the readout shows the last step's figures and does not follow.

### 4.3 A worked item page

**Purpose.** You found this unique item: what does it do, keep or sell, and what to play it with.

**First glance lands on:** the keep-or-sell verdict.

Phone, first view:

```
+--------------------------------------+
| Why it works [⌕] [How we work it out]|
+--------------------------------------+
| □ THE HALLOWED MONARCH               |
| Unique helmet. You can wear it at    |
| level 54.                            |
| [●○○ Theory]  game 1.0.1, 27 Dec 2026|
+--------------------------------------+
| KEEP OR SELL                         |
+--------------------------------------+
| Keep it if you play attacking        |
| minions, or want to. Otherwise sell  |
| it.                                  |
| Good for    minions that attack, and |
|             that enemies can hit     |
| Wasted on   characters without       |
|             minions, and minions     |
|             that cast spells         |
| [See what it sells for on the trade  |
|  site ↗]                             |
+--------------------------------------+
| WHAT IT SAYS, AND WHAT THAT MEANS    |
+--------------------------------------+
| Grants Skill: Level (1–20)           |
| Holyflame Link                       |
|   You get a skill that links you to  |
|   one ally. This is the reason to    |
|   wear it, and its level is the roll |
|   to look at: higher adds more.      |
+--------------------------------------+
```

Desktop, first view:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ Search a skill or a unique item          ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
| □ THE HALLOWED MONARCH                                                                       |
| Unique helmet. You can wear it at level 54.     [●○○ Theory]  game 1.0.1, 27 Dec 2026        |
+----------------------------------------------------------------------------------------------+
| +----------------------------------------------------------+ +---------------------------+ |
| | WHAT IT SAYS, AND WHAT THAT MEANS                        | | KEEP OR SELL              | |
| +----------------------------------------------------------+ +---------------------------+ |
| | THE GAME'S WORDS             | WHAT THAT MEANS           | | Keep it if you play       | |
| | Grants Skill: Level (1–20)   | You get a skill that      | | attacking minions, or     | |
| | Holyflame Link               | links you to one ally.    | | want to. Otherwise sell   | |
| |                              | This is the reason to     | | it.                       | |
| |                              | wear it, and its level is | | Good for .. minions that  | |
| |                              | the roll to look at.      | |             attack, and   | |
| | (150–200)% increased Armour  | Two and a half to three   | |             that enemies  | |
| | and Energy Shield            | times the plain helmet's  | |             can hit       | |
| |                              | defences.                 | | Wasted on . characters    | |
| | +(10–15) to all Attributes   | Helps you meet what gems  | |             without       | |
| |                              | and gear ask for.         | |             minions       | |
| | +(10–15)% to all Elemental   | Useful on any character.  | | [See what it sells for on | |
| | Resistances                  |                           | |  the trade site ↗]        | |
| | 50% increased Light Radius   | Nothing that matters.     | +---------------------------+ |
| | On Killing a Rare monster, a | Kill a rare monster and   | | SKILLS IT SUITS           | |
| | random Linked Minion gains   | your linked minion        | +---------------------------+ |
| | its Modifiers for 60 seconds | borrows its powers for a  | | ◆ Skeletal Reaver       > | |
| |                              | minute.                   | |   Start here. level 31    | |
| +----------------------------------------------------------+ | ◆ Skeletal Sniper       > | |
|                                                              | (four more rows)          | |
+----------------------------------------------------------------------------------------------+
```

Then, scrolling: How much the link adds; Skills that waste it; What to build around it; How sure are we?; page foot.

**On it.**
- **Head**: the box mark in `--unique`; the name in `game-title`, `--unique-text`; one line of kind and the level it can be worn at; the status label.
- **Keep or sell** (rail on desktop; first panel on phone): the verdict in `body` 500, at most 160 characters; "Good for" and "Wasted on" as label and value rows; the trade link (2.16) as the page's main button.
- **What it says, and what that means**: one row for each line of the item. Left (desktop) or on top (phone): the game's line, in `game-line` type and `--game-line` colour on `--well`, left-aligned here so it reads against its meaning. Right or beneath: our meaning in `body` `--text-2`, at most 200 characters. The line that is the reason to own the item has a 2 px `--unique` rule down its left edge and the hidden text "the line that matters". Rows are divided by 1 px `--line`; each is at least 40 px.
- **How much the link adds** (the title names the item's own effect): a sentence in `body`, then **the sum** (2.5) for the item's own number where there is one (here: the Fire damage each hit gains). Where no sum exists yet, the sentence stays and the sum's place shows 2.15.
- **Skills it suits**: rows of mark, skill name, one reason (at most 80 characters), the level you get the skill at, a caret. Each row links to that skill's page: a worked page shows its dots; any other goes to its "not worked out yet" page and says so in the row ("not worked out yet" in `small` `--text-3`). 1 to 8 rows; the first is marked "Start here." by its reason, not by colour.
- **Skills that waste it** and **What to build around it**: `body`, with marked names.
- **How sure are we?**: as on a skill page, with what is not worked out listed.
- There are no level tabs and no readout on an item page.

**States.**
- No sum for the item's number: 2.15 in its place; the page's label is "theory".
- Trade link cannot be built: the button is left out and the line "No search for this one yet." takes its place.
- Loading, failed, no script: as 4.2. The lines table is in the page and needs no script.

### 4.4 A name that is not worked out yet

**Purpose.** Tell the visitor at once that this name is known but has no page of steps, and give them somewhere to go.

**First glance lands on:** "Not worked out yet."

Phone:

```
+--------------------------------------+
| Why it works [⌕] [How we work it out]|
+--------------------------------------+
| ◆ ARC                                |
| Lightning spell                      |
+--------------------------------------+
|//////////////////////////////////////|
|/ Not worked out yet.                /|
|/ We have worked out 7 of the 795    /|
|/ skills and unique items. This one  /|
|/ has no steps and no sums.          /|
|//////////////////////////////////////|
+--------------------------------------+
| (the game's-words card for this      |
|  name, 2.6, full width)              |
+--------------------------------------+
| WORKED OUT SO FAR                    |
+--------------------------------------+
| ◆ Comet                      ●●○   > |
|   Cold spell, from level 41          |
| □ The Hallowed Monarch       ●○○   > |
|   Unique helmet, level 54            |
| (five more rows)                     |
+--------------------------------------+
| See what people are playing on       |
| poe.ninja ↗                          |
+--------------------------------------+
```

Desktop: the same, with the state panel and the card side by side (the card 360 px at the right) and the worked list beneath, full width.

**On it.**
- **Head**: mark, name in `game-title` (a unique item's in `--unique-text`), its kind line. No status label: there is nothing to be sure about.
- **The state panel** (2.15), with the counts from the data.
- **The game's-words card** (2.6), fixed in place, **if the page data carries this name's lines** (the concept's list holds them). If it does not, the card is left out and nothing else changes.
- **Worked out so far**: the same rows as Home's worked list.
- **One link out** to poe.ninja (2.16).

**States.** Empty: this page is the empty state. Loading and failed: cannot occur, the page is static. No script: unchanged.

### 4.5 How we work it out

**Purpose.** Say how the numbers are made and what the three labels mean, so a doubter can check us.

**First glance lands on:** the three labels.

Phone:

```
+--------------------------------------+
| Why it works [⌕] [How we work it out]|
+--------------------------------------+
| How we work it out                   |
+--------------------------------------+
| HOW SURE WE ARE                      |
+--------------------------------------+
| ●○○ Theory                           |
|     The game's wording says it       |
|     should work. No sum yet.         |
| ●●○ Adds up on paper                 |
|     The sum is done and shown.       |
|     Nobody has played it for us.     |
| ●●● Seen working in game             |
|     A player did the step and told   |
|     us it did what the sum says.     |
+--------------------------------------+
| WHERE THE NUMBERS COME FROM          |
+--------------------------------------+
| (up to five short parts, each a      |
|  bold first sentence and one or two  |
|  more)                               |
+--------------------------------------+
| WHAT WE DON'T DO                     |
+--------------------------------------+
| (a short list)                       |
+--------------------------------------+
| WHAT EVERY SUM ASSUMES               |
+--------------------------------------+
| A boss with ....... 50% Resistances  |
| Critical hits ..... 13%, at double   |
| ...                                  |
+--------------------------------------+
| Made with Path of Building ↗         |
| The source, free to reuse, on        |
| GitHub ↗                             |
+--------------------------------------+
```

Desktop: one column of panels, 720 px wide at most (a reading page, the only one), left-aligned to the content edge. The title is `body` 600 at 18 / 24 in our own face: it is our page, not a game name, so it is not set in the game's face.

**On it.**
- **How sure we are**: the three labels, each with its dots, its words and up to 120 characters of what it means. This part has the address the status label links to.
- **Where the numbers come from**, **What we don't do**, **What every sum assumes** (label and value rows): text from `writing.md`. Each panel takes `body` text; marked names work here too.
- **Links out**: Path of Building, the source on GitHub, poe.ninja, each as 2.16.

**States.** Static: no empty, loading or failed state. No script: unchanged.

### 4.6 Page not found

**Purpose.** Say there is no page here and get the visitor to a real one in one press.

**First glance lands on:** the guess, when there is one; otherwise the search field.

Phone:

```
+--------------------------------------+
| Why it works    [How we work it out] |
| [ Search a skill or a unique item  ] |
+--------------------------------------+
| There's no page at this address.     |
+--------------------------------------+
| DID YOU MEAN                         |
+--------------------------------------+
| ◆ Comet                      ●●○   > |
|   Cold spell, from level 41          |
+--------------------------------------+
| WORKED OUT                           |
+--------------------------------------+
| (the seven rows, as on Home)         |
+--------------------------------------+
| [Every name, on the home page]       |
+--------------------------------------+
```

Desktop: the same panels in one column, 720 px wide at most.

**On it.**
- The top bar with the field open, as on Home.
- One line saying what happened, `body` 500.
- **Did you mean**: the last part of the address, with hyphens read as spaces, is run through the search rules (2.1). Up to 5 matches show as rows. No match, or no script: this panel is left out.
- The worked list, and a link to Home.

**States.** The list of names loading: "Did you mean" waits and appears only if there is a match, so nothing flickers. Failed: the panel is left out.

---

## 5. Tasks

**1. "My skill feels weak. What do I do next, and what does it add?"** (Success check 2)
1. Home: type the skill's name, or press its row. Sees the worked skill page.
2. Worked skill page: the steps table is the first thing shown. Reads down to the first step not yet done. Its row gives what it adds and the damage after it.
3. Presses the row. Sees why, what it costs, the game's words and the sum.
4. Back: press the row again, or the browser's Back (which goes to Home, not through each step).
- If the name is not found: the "no match" line; pick from the lists.
- If the name is not worked out: its page says so (4.4) and lists the seven that are.
- Presses from Home to the answer: two (row, step). The most-used path is the shortest.

**2. "Is that number real?"** (Success check 1)
1. Worked skill page: press any step. The sum is open, with its label, game version and date under it.
2. Keys the first link into a calculator, then each next link, checking the running total after each. The last total is the result shown.
3. Or keys the one-line form with its brackets.
- If a link is not worked out: the 2.15 panel says what is missing, and the step's label is "theory".

**3. "Is my skill or item on here at all?"** (Success check 3)
1. Any page: press Search (phone) or the field, type part of the name.
2. Sees it in the list with either its dots or "not worked out yet". Presses it.
3. Sees a worked page, or the "not worked out yet" page.
- Mistyped: "No skill or unique item has that name. Check the spelling."

**4. "I just found a unique item. Keep or sell?"**
1. Home: type its name. Press its row.
2. Worked item page: the verdict is the first panel.
3. To see the price: "See what it sells for on the trade site ↗" opens the official trade site in a new tab with the search filled in. Back: close that tab.
4. To use it: "Skills it suits", press a skill.

**5. "Where do I get that piece of gear?"**
1. Worked skill page: "What you wear", or the trade link inside an item step.
2. Press the slot's button. The trade site opens in a new tab, searched for this level.
- No search for a slot: the line "No search for this one yet."

**6. "I did the step. Tell them."**
1. In the open step: "I played this".
2. Pick one of three answers; change the level if needed; add a note or not. The form says what is sent.
3. "Send". Sees the thanks, and what was sent.
- Failed: the form stays filled in, with what to do.
- Changed their mind: "Never mind" before sending; "Change my report" after.

---

## 6. Working labels, and the room each has

For the writer. Every one of these is a working label. Character counts include spaces.

| Where | Working label | Room |
| --- | --- | --- |
| Top bar | Why it works; How we work it out; Search | name 14; link 20; button 8 |
| Search field hint | Search a skill or a unique item | 34 |
| Search, no match | No skill or unique item has that name. Check the spelling. | 70 |
| Search, loading; failed | Fetching the names...; The list of names didn't load. | 40; 90 |
| Home, opening line | Start from one skill or one item you found... | 140 |
| Home, panel heads | Worked out; Every other name; Skills; Unique items | 20 each |
| Home, note | found, but not worked out yet | 40 |
| Level tabs | Your level; The steps stay. The numbers follow your level. | 12; 50 |
| Steps table | What to do, in order; press a step for its reason and its sum | 24; 44 |
| Steps columns | #, Step, Costs, Adds, Damage a second, How sure | 16 each (two lines of 8) |
| Steps, totals and group | All 11 steps; If you can afford it | 14; 24 |
| Steps, note | Damage is a second, against a boss. Each number counts the steps above it as done. | 110 |
| A step's short cost | 8 points; Fourth socket, 2 Ex | 22 |
| Open step heads | Why; What it costs; On the way; It also gives | 16 each |
| Open step, reason | (written for each step) | 320 |
| The sum, head | How 1,355 is made; How 99 is made, with Comet alone | 40 |
| The sum, link labels | Hit; Increases; Multipliers; Boss resists; Extra; Critical hits; Cast time; Damage a second | 14 each, 16 for the result |
| The sum, link detail | 448 to 672, Comet level 16 | 60 |
| The sum, lit | was × 1.00; this step | 14; 10 |
| The sum, foot | In one line: ...; Key one link at a time and check it against the small number under each.; The calculator rounds as it goes... | 90 each |
| Card foot | The game's own words, game 1.0.1; Open its page | 36; 16 |
| Card, no lines | We don't hold this one's wording. | 40 |
| Tree | The passive tree; Whole path; On this step; Filled: this step. Ringed: steps before it. Dotted: still to come.; You start here | 20; 12; 14; 80; 16 |
| Gear | What you wear; Slot; Look for; Find it on the trade site; Find one; Search; Taken by the staff; No search for this one yet. | 16; 6; 10; 28; 10; 8; 24; 30 |
| How it plays | How it plays; (cell text); (advice) | 14; 110; 240 |
| Staying alive | Staying alive; Not worked out yet. We have no Life or Resistance target...; at least; so that ...; These steps give you ... | 16; 130; 10; 60; 120 |
| Status label | Theory; Adds up on paper; Seen working in game | 22 each |
| I played this | I played this; Did it do what we said?; Yes, about that much; No, less than that; I couldn't do the step; Your level; Anything we should know (optional); We get: ...; Send; Never mind; Sent, 27 Dec. Thank you.; One report doesn't change the label...; Change my report; It didn't send...; Pick one of the three. | button 16; question 30; answers 26 each; lines 110 each |
| Questions | If yours isn't working; (each question); (each answer) | 24; 60; 300 |
| Not worked out | Not worked out yet.; not yet | 20; 8 |
| Readout | After step 7 of 12; Before step 1; damage a second; One cast; Mana lasts; Spent so far; nothing | 20; 14; 16; 12 each |
| Item page | Keep or sell; Good for; Wasted on; See what it sells for on the trade site; What it says, and what that means; The game's words; What that means; Skills it suits; Skills that waste it; What to build around it | heads 34; button 42 |
| Item page, verdict; meaning | (written for each item) | 160; 200 each |
| How sure are we? | How sure are we?; (text) | 18; 600 |
| Unworked page | We have worked out 7 of the 795 skills and unique items. This one has no steps and no sums.; Worked out so far | 110; 20 |
| Not found | There's no page at this address.; Did you mean; Every name, on the home page | 40; 14; 30 |
| Page foot | Not made by or connected with Grinding Gear Games.; Numbers: our own sums, made with Path of Building for game 1.0.1.; Everything here is free to reuse: the source on GitHub | 80 each |

---

## 7. Checked, and not checked

**Checked for this file (27 Dec 2026):**
- The concept drawing was opened in a browser at 1280 and 390 px and every page read.
- Contrast of every pair in 1.2: worked out by script from the hex values.
- Font licences (OFL 1.1), digit widths, the `lnum` feature and which signs each font holds: read from the font files.
- The sum (2.5) and the card (2.6) were built once as a rough page with the real fonts and looked at, at 1280 and 360 px, with the drawing's figures and with ten links and a seven-figure result. No sideways scrolling at 360. Three faults showed and are fixed in the sizes above (84 px cells were too narrow; a seven-figure result ran into its label on phone; triangle characters fell back to another font).
- The two ways of keying step 7's sum: 1,355 with brackets or link by link, 2,116 without.

**Not checked:**
- Nothing here was seen on a real phone or by a person using a screen reader.
- Whether the padded tap area of a marked name inside a sentence (2.7) feels right under a thumb.
- Two-finger moving of the tree on a phone.
- Every sketch other than 2.5 and 2.6 is drawn, not built.
- The game colours are our own hues; whether they read as the game's to a player is the owner's eye to settle.
- 44 px as the tap size is the brief's figure; no `research.md` existed to confirm the platforms' current numbers.
- No yardstick exists for whether a damage figure is enough ("a scale for the damage number" in `status.md`). The bar in the steps table shows only the share of this page's own last step.
