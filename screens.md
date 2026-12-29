# Screens

Owner: UI designer. Written 27 December 2026, in Design. Builders build from this file; it is the one source for the interface.

**Read this first.**

- The look comes from `status.md`, Open, "The feel direction", and from `feel-guide.md` (Look and Ban list). Distance from convention: medium.
- `feel-guide.md`, `glossary.md` and `build-plan.md` were written while this file was being drafted. It was then redone to follow them. Where they and this file still differ, section 7 says so.
- **After the plan review of 27 December 2026** its eight accepted changes were folded in (2.1 to 2.5, 2.8, 2.11, 2.14, 3, 4.1, 4.2, 4.4, 4.6, Task 6, sections 6 and 7). Section numbers did not move. Where this file and the data contract in `build-plan.md` still disagree, the contract wins.
- **Words.** Where `glossary.md` has a row (as read on 27 December 2026), the sketches use its term. Every other word in a sketch is a **working label**; section 6 lists each one and the room it has. The writer's text replaces them.
- **Data.** Field names in `code type` are from the contract in `build-plan.md`. Each component ends with "Data needed"; anything the contract does not carry yet is marked **not in the contract**.
- Figures in the sketches are the concept drawing's (Comet at level 65, `concept/sums/st-65.out`; The Hallowed Monarch) or the contract's own examples. They show layout. The real figures come from the page data.
- Only Comet and The Hallowed Monarch are named, because the other five worked pages were not chosen when this was written.
- Sketch marks: `[ ]` can be pressed. `....` stretches. `◆` skill gem, `◇` support gem, `○` passive, `□` item. `+` or `−` at the end of a row: it opens, or is open. `[*65*]` is the chosen tab. A box drawn with `#` is a lit link of the sum. Names shown in CAPITALS are inside the wording card, where the game's names are set in small capitals; nothing of ours is in capitals.

**The obvious answer, and what was done with it.** Any team would draw a dark dashboard of rounded cards with one accent colour, capital-letter labels, a row of icons, and the sum as one line of formula in a monospaced face. The frame is kept on purpose (a top bar with search, tabs, tables, questions that open, a tooltip card): it is where people find their way, and it is what the owner's reference tools use. It is beaten where the project speaks. The sum is a tape you key in one link at a time, with the running total printed after every link, so it can be checked on any calculator. The link a step changed is the only light surface on the whole site. And there are no icons at all beyond our four marks: everything else is said in words.

---

## 0. The look and layout since 29 December 2026

The owner signed this off on 29 December 2026. Where it differs from a section below, this holds; the sections below stay for the components it does not touch.

**Name and mark.** AnarKit's RespeKit. The mark is an amber A and a violet K that share the outline of a five-point chart (`site/static/logo.js`). The small "AnarKit's" sits above "RespeKit", its A amber and its K violet, as is the K of RespeKit.

**Colour.** Cool darks (`--bg` #0e0f14, `--panel` #16181f, `--raise` #1f222c, `--well` #090a0e). Amber (#ffb020) means "press this first" and "worth a look". Violet (#a98bff) means "taken" and "chosen". Nothing else uses either. All tokens are at the top of `app.css`.

**Type.** Saira for headings and names, Hanken Grotesk for everything else, Bricolage Grotesque for the word "AnarKit's" alone.

**Behind the panels.** A soft blend, amber top left and violet top right, on every page. On windows of 1560 px and wider also a star chart in the margins (`stars.svg`). Neither lies behind body text: that stands on a panel.

**Moving between pages (Flow).** The logo stays, the old page fades in 0.22 s, the new one rises 18 px in 0.44 s. Browsers without cross-page transitions change pages at once, and so does anyone who asked for less motion.

**Pages.** `index.html` is the calculator and the page the site opens on. `builds.html`, `skills.html`, `items.html`, `patch.html` and `how.html` are along the top. The old home page became `skills.html` and `items.html`. Every page but the first has the search box.

**The opening page, in three states.**

1. *Nothing picked.* The whole tree with every ascendancy round it, each named; the logo in the middle; one card, "Class and ascendancy". Below it the main skills and "Start from your own character".
2. *A class picked.* The logo goes, and the ascendancy's own tree flies into the middle, as in the game. Passives that change with the class wear a thin grey ring and are listed in the card. No point is taken. Below the tree: main skill, passives. The engine is not loaded yet.
3. *A main skill picked, or a build opened.* The figures at the right, "Worth a look" under them, and gems, gear and what the sums assume below the passives.

**Points taken** light up their line and dot in violet at the same size as before: never bigger, never thicker.

**Worth a look.** Picks that do nothing: passive points, support gems, skills kept running and the main skill. Each says why, and what to take instead. "Also show weaker picks" adds picks something beats. A pick is only called wasted when its wording is plain damage or defence and the sums still don't move; anything that depends on a moment, a kind of enemy or how many you hit is listed as "these sums can't judge it".

**Build cards** open the calculator on that build's class, ascendancy, tree and gems. "How it plays and what to wear" goes to the build's page. Builds with no full tree of ours open on their class and ascendancy and say so.

## 1. Across the interface

### 1.1 Sizes, input, widths

| Thing | Value |
| --- | --- |
| Smallest screen | 360 px wide. No sideways scrolling at any width from 360 up. |
| Phone layout | below 720 px |
| Desktop layout | 720 px and up. The two-column skill page (main and rail) starts at 1080 px. From 720 to 1079 the page is one column with the desktop chain and the phone's bottom bar. |
| Largest content width | 1232 px, centred, 24 px gutters (12 px on phone). |
| Input | touch, mouse, keyboard. Nothing appears on hover only. |
| Tap target | at least 44 by 44 px on phone, 36 px high on desktop. A marked name inside a sentence: see 2.7. |
| Focus | every pressable thing shows `outline: 2px solid var(--focus); outline-offset: 2px` on `:focus-visible`. Never removed. |
| Motion | Nothing moves unless it was pressed. Opening and closing: 120 ms ease-out. With `prefers-reduced-motion: reduce`: none. No counting numbers, no hover lifts, no scroll effects. |
| Depth | No shadows, glows, blurs or gradients. Things stand apart by their fill and a 1 px edge. The one gradient is the fading rule inside the wording card. |
| Text alignment | Left. Numbers in columns share a right edge. Only the wording card is centred. |
| Without script | every worked-out page and the how page still show their content (a name that is not worked out needs script to show its wording: `name.html` is one page for all of them, and says so; review S5, accepted as a limit of version one on 27 December 2026): steps open, names as plain links, the tree as a still picture, the three levels one after another (2.2). Search, the floating card, the level tabs, "I have this" and "I played this" need script (see their states). |

### 1.2 Colours

Paste as they are. Each has one meaning and can be named in a legend; none is decoration. The game colours are our own nearest hues, not sampled from the game's files.

**Changed in Polish, 27 December 2026 (producer, covering the UI designer).** The first-time player read the first palette (blue-slate surfaces) as "GitHub's dark theme or a developer's dashboard"; only the wording card looked like the game. The surfaces, rules and our own text moved to a warm near-black with bronze rules, which sits with the card's bands and the parchment of the lit link. Contrast, checked: `--text` 14.4, `--text-2` 8.4, `--text-3` 5.6 on `--panel`; `--text-3` 5.1 on `--raise`; `--edge` 4.0 on `--panel`. The game's colours, gain, cost, orb and the bands are unchanged. And the page's name (the h1 of a skill, item or unworked-name page) is set in the game's voice: Alegreya SC 500, 26/30 (24/28 under 700 px wide). Everything else we say stays in IBM Plex Sans.

```css
:root {
  /* surfaces */
  --bg:        #11100e; /* the page */
  --panel:     #1a1815; /* a panel's body */
  --raise:     #25211c; /* a panel's head, the chosen tab, a button, an open row, a row under the pointer */
  --well:      #0a0908; /* sunk: the tree, the wording card, an unlit link of the sum, a text field */
  --lit:       #f1ead9; /* THE ONE LIGHT SURFACE: a link of the sum that this step changed.
                           Used for nothing else, anywhere. */
  /* lines */
  --line:      #3b342a; /* rules and panel edges. Never the only sign of a control. */
  --edge:      #84765f; /* the edge of anything pressed or typed in */
  /* our own text */
  --text:      #ece7dc; /* what the site says */
  --text-2:    #bbb2a3; /* second line, notes, panel heads */
  --text-3:    #9a907f; /* column heads, running totals */
  --ink:       #14110d; /* text on --lit */
  --ink-2:     #4a4338; /* second line on --lit */
  /* the game's colours */
  --unique:      #af6025; /* a unique item: the box mark and rules only (too dark for small text) */
  --unique-text: #d9905a; /* a unique item's name as text */
  --game-line:   #9aa2ff; /* the game's pale blue: its modifier lines on the wording card */
  --game-prop:   #c8c0ae; /* the game's property and requirement lines, and its description text */
  --fire:      #f0703f;
  --cold:      #6db9f0;
  --lightning: #ecd24a;
  --chaos:     #d56be0;
  --physical:  #c9c2b4;
  /* what a step does to you */
  --gain:      #5fcf8f; /* a figure that moved in your favour (always with a plus or the word) */
  --cost:      #f07a72; /* a figure that moved against you (always with a minus or the word) */
  --gain-ink:  #14663a; /* --gain on --lit */
  --cost-ink:  #a3271f; /* --cost on --lit */
  --orb:       #dcb65c; /* an orb price: the figure and the orb's name */
  --focus:     #ffffff; /* keyboard focus ring */
  /* head band of the wording card, by kind: flat fill, name, kind line */
  --band-unique:  #4a2812;  --band-unique-name:  #f3d2ae;  --band-unique-kind:  #d8b894;
  --band-gem:     #12303f;  --band-gem-name:     #d6ecf7;  --band-gem-kind:     #a9c9d8;
  --band-passive: #2f2c18;  --band-passive-name: #efe6c4;  --band-passive-kind: #cfc59c;
}
```

**Measured contrast** (WCAG ratio, worked out by script from these hex values, 27 December 2026). Text needs 4.5; marks and the edges of controls need 3.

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
| `--edge` (edges, marks: needs 3) | 3.7 | 3.4 | 3.1 | 3.9 |
| `--unique` (marks only: needs 3) | 4.1 | 3.8 | 3.4 | 4.3 |
| `--focus` | 19.1 | 17.5 | 15.8 | 19.9 |

On `--lit`: `--ink` 15.9, `--ink-2` 8.0, `--gain-ink` 5.9, `--cost-ink` 6.1. `--lit` against `--panel`: 14.6. On the bands: unique name 9.1, kind line 7.0; gem 11.3 and 7.9; passive 11.2 and 8.1. `--line` is 1.3 against a panel: it is a rule, never a control's only edge.

**Colour never speaks alone.** A damage type always has its word beside its colour ("Cold spell"). A gain has its plus, a cost its minus or its word. A unique item has the box mark. A status is always written out. A lit link carries the words "this step".

### 1.3 Type

Two voices, two families, both SIL Open Font Licence 1.1 (read from the `@fontsource` packages, 27 December 2026). Hosted by us as `woff2`, latin subset, `font-display: swap`. Five files, about 130 KB in all.

| File | Used for |
| --- | --- |
| IBM Plex Sans 400, 500, 600 | everything the site says, every number, and every name outside the wording card |
| Alegreya SC 500 | the name in the wording card's head band |
| Alegreya 500 | the game's lines on the wording card |

The serif appears on the wording card and nowhere else. Page titles are in the sans.

Fallbacks: `"IBM Plex Sans", system-ui, "Segoe UI", Roboto, sans-serif` and `"Alegreya", Georgia, "Times New Roman", serif`.

Read from the font files: IBM Plex Sans digits, and its `× ÷ − +`, are all one width, so numbers line up in columns with no extra setting and no third typeface. Alegreya's digits are old-style by default: set `font-variant-numeric: lining-nums` on the wording card. Neither subset holds arrows or triangles, and none are used.

| Role | Face | Size / line | Weight | Where |
| --- | --- | --- | --- | --- |
| `col` | Plex Sans | 12 / 16 | 500 | column heads, short names in the sum on desktop, captions on the phone bar. Lower or sentence case, as the glossary gives them. `--text-3`. |
| `small` | Plex Sans | 13 / 18 | 400 | second lines, notes, running totals, the status line |
| `head` | Plex Sans | 13 / 18 | 600 | a panel's head. Sentence case, `--text-2`. |
| `body` | Plex Sans | 15 / 22 | 400 | sentences; row names (500); buttons (500) |
| `figure` | Plex Sans | 15 / 22 | 500 | numbers in tables, right-aligned |
| `title` | Plex Sans | 22 / 28 desktop, 20 / 26 phone | 600 | the name at the top of a page |
| `link-value` | Plex Sans | 20 / 26 desktop, 18 / 24 phone | 600 | the value in a link of the sum; the damage figure in the desktop reading; a target in "Staying alive". 16 / 22 when a link's value is longer than 6 characters on desktop. |
| `result` | Plex Sans | 30 / 34 desktop, 28 / 32 phone | 600 | the result of the sum. **The only type on the site above 22 px.** |
| `game-name` | Alegreya SC | 18 / 22 | 500 | the wording card's head band |
| `game-kind` | Alegreya | 13 / 16 | 500 | the line under it |
| `game-line` | Alegreya | 15 / 21, lining figures | 500 | the game's lines |

There are no other sizes, no capitals of our own and no letter-spacing.

### 1.4 Spacing, corners, rows

```css
:root {
  --s1: 2px; --s2: 4px; --s3: 8px; --s4: 12px; --s5: 16px; --s6: 24px; --s7: 32px;
  --r0: 0;   /* table rows, the tape, the phone bar */
  --r1: 2px; /* links of the sum, text fields, tabs */
  --r2: 4px; /* panels, buttons, the wording card */
}
```

| Row | Phone | Desktop |
| --- | --- | --- |
| A row you press (step, name, slot, question) | 52 px with two lines, 44 px with one | 36 px, one line |
| A row you only read (a cost, a fact, a line of the reading) | 40 px least | 32 px least |
| Table head | 24 px | 28 px |
| Tab, button, text field | 44 px | 36 px |
| Panel head | 32 px | 32 px |
| Panel padding | 12 px | 12 px (16 px in the open step) |
| Gap between panels | 12 px | 12 px in a column, 24 px between main and rail |

A name is never cut short: a clipped game name cannot be looked up in the game. Long names wrap and the row grows.

### 1.5 Shared parts, drawn once

**Panel.** `--panel` body, 1 px `--line` edge, `--r2`. Head: `--raise`, 32 px, its name in `head` at the left, an optional note in `small` `--text-3` at the right. Every panel has a name and a job; what is inside differs (a table, a tape, a tree, a card), so no two look alike.

```
+--------------------------------------+
| What to do, in order                 |
+--------------------------------------+
| ...                                  |
+--------------------------------------+
```

**Button.** `--raise` fill, 1 px `--edge`, `--r2`, `body` 500. The main button of a view has a 1 px `--text` edge and weight 600. No button is ever filled light. States: pointer over (edge `--text`), pressed (fill `--well`), focus (ring), off (text `--text-3`, edge `--line`, `aria-disabled`, with a line beside it saying why).

**Row that opens.** The whole row is one button. A `+` in `--text-3` at its right end when closed, a `−` when open (the characters, from the font). Open: the row takes `--raise`.

**Row that goes to a page.** The whole row is one link. No mark at its end; the name is underlined.

**Marked name.** A game name that opens the wording card: its mark, the name, a dotted underline (1 px, `--text-3`, 3 px below). See 2.7.

**Label and value rows.** A label in `small` `--text-3` (96 px wide on desktop; above its value on phone) and a value in `body`. Used for facts, costs, the reading.

**Link inside the site.** `--text`, solid underline. **Link that leaves the site**: see 2.16.

### 1.6 Marks

Four marks tell the kinds of thing apart. There are no other icons: search, close, zoom and the rest are words. All are inline SVG, `currentColor`, 1.5 px stroke. There is no artist: the builder draws them.

| Mark | Size | Meaning |
| --- | --- | --- |
| filled diamond | 10 px (14 px beside a page title) | a skill gem, filled in its damage colour (`mark.type`) |
| hollow diamond | 10 px | a support gem |
| ring | 10 px | a passive. On the tree only: a notable is a larger ring, a keystone a double ring. |
| box | 10 px (14 px beside a page title) | an item; `--unique` stroke for a unique item |

One pattern: **the hatch** (6 px stripes at 45 degrees, `--line` on `--panel`), which means "not worked out yet" (2.15).

---

## 2. Components

### 2.1 Top bar, with search

**Shows:** the site's name (a link to the home page) and the search box. On desktop also the link "How we work it out".

Desktop, 48 px, stays at the top while scrolling:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ A skill, or an item you found            ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
```

Phone, 52 px, the same on every page, does not stay:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
```

Notes for the builder:
- The box is named "Find a skill or an item" (its label, read out but not shown). Its grey text is "A skill, or an item you found". 360 px wide on desktop; on phone it takes the row beside the name. `--well`, 1 px `--edge`, 44 px on phone. Once it holds text, a "Clear" button sits inside its right end.
- On phone the link "How we work it out" is not in the bar: it is in the page foot and on every status line.
- **Search rules.** It searches every name in the names list: the skills a player picks as a gem, and the unique items. Support gems and passives are not names of their own, but one that is a step on a worked-out page is found, and its row opens that page at that step (added 27 December 2026, from the first read; `names.json` `also`). Capitals, spaces, apostrophes, hyphens and accents are ignored on both sides ("doedres" finds Doedre's Tenure). Order (changed 27 December 2026, review S2: "arc" opened The Hallowed Monarch): a name equal to what was typed; then names that start with it; then names where a word starts with it; then names that hold it anywhere. Inside each group, worked-out names first, then A to Z. Searching starts at the first character. The box takes at most 60 letters.
- **On the home page** the results are the page itself: its lists narrow as you type (4.1).
- **On every other page** results open as a list under the box (on phone: the full width, under the bar): at most 8 rows of 44 px (36 on desktop), each a mark, the name, its kind ("Skill" or "Unique item"), and "Worked out" or "Not worked out yet". Under them, when there are more: "[All 23, on the home page]", which opens the home page with the search filled in. A worked-out name opens its own page; any other opens the one page for names not worked out, `name.html#slug` (4.4).
- Keys: Down and Up move through the results, Enter opens the one marked (the first if none is), Escape clears and closes. Build it as a combobox with a listbox (`role="combobox"`, `aria-expanded`, `aria-activedescendant`).
- States. Empty box: no list. Nothing found: one row, not pressable: "No skill or unique item is called "comett". Search by the name the game gives it, such as Comet." Loading and failed cannot occur: **nothing is fetched after the page has loaded.** The names are a script file written when the site is made (`assets/names.js`, which sets one global), loaded with the page like any other script. No script: the box is replaced by the link "[Find a skill or an item on the home page]".
- Data needed: the names list (`name`, `kind`, `slug`, `worked`, `type`, `sub`), as `site/build.js` writes it into `assets/names.js` from `data/names.json`.

### 2.2 Level tabs

```
 Your level  [ 41 ][ 52 ][*65*]   The steps stay the same. The numbers follow your level.
```

Phone: the three tabs fill the width, each at least 64 px wide and 44 px high; the line goes under them in `small`.

Notes for the builder:
- Three tabs from `levels`. The chosen tab: `--raise`, a 2 px `--text` top edge, weight 600, `aria-pressed="true"`. The others: `--panel`, 1 px `--edge`, weight 400.
- **The page holds all three levels**, printed when the site is made (`byLevel`); script shows one and hides the other two. Pressing a tab swaps which level is shown, in place: the steps, the open step, the sum, the reading, staying alive, the gear searches, and any wording that differs by level. The steps, their order, the open step and the place scrolled to do not move.
- The address carries the level and the open step, so a link carries both: `comet.html?level=52#step-7`. The level is **not** remembered between visits. On arrival with no level in the address: the highest tab, as in the drawing.
- A number that does not exist at a level reads "not worked out yet" (2.15).
- No script: the tabs are left out and the three levels follow one another, highest first, each under its own heading ("Level 65", "Level 52", "Level 41": working labels, set in `title`). Under each heading comes everything that follows the level: the steps with their open text and sums, the facts, staying alive, and the gear searches. What does not follow the level (the tree, the sockets, how it plays) is printed once, after them.

### 2.3 The steps, and one step row

The first thing on a skill page. One row for each step, in the order to do them.

Desktop (row 36 px):

```
+-------------------------------------------------------------------------------------------------+
| What to do, in order                                                                            |
+-------------------------------------------------------------------------------------------------+
|  #    step                     kind and costs                adds  damage  Mana   status        |
|                                                                            lasts                |
|  1 ◆  Cast Living Bomb first   Partner skill, from   next Comet ×2     99  2.5 min Theory     + |
|                                level 6                                                          |
|  2 □  Get a staff made for it  Weapon. Both hands            +172%    269   23 s  Adds up on  + |
|                                                                                    paper         |
|  3 ◇  Elemental Penetration    Support gem. A little more     +60%    430   16 s  Adds up on  + |
|                                Mana                                                paper         |
|  7 ○  Elemental Force          Passive. 8 points              +62%  1,355   12 s  Adds up on  + |
|                                                                                    paper         |
| 11 ○  Efficient Casting        Passive. 5 points           Mana ×2  2,688   22 s  Adds up on  + |
|                                                                                    paper         |
+-------------------------------------------------------------------------------------------------+
| All 11 steps                   27 passive points,     99 to 2,688                               |
|                                about 2 Exalted                                                  |
+-------------------------------------------------------------------------------------------------+
| If you can afford it                                                                            |
| 12 ◇  Considered Casting       Support gem. Fifth socket,     +15%  3,093   23 s  Adds up on  + |
|                                about 154 Exalted                                   paper         |
+-------------------------------------------------------------------------------------------------+
| Damage is per second, against a boss. Each number counts the steps above it as done. Mana       |
| lasts: how long you can cast without stopping before your own Mana runs out, with no flask.     |
| These numbers are for level 65, a boss with 50% Resistances.                                    |
| Prices: poe.ninja, through Rook's published price file, 27 December 2026, Conquerors of         |
| Wraeclast.                                                                                      |
+-------------------------------------------------------------------------------------------------+
```

(The sketch wraps cells that fit on one line at 1280 px. The columns are, in px: number 28, mark 20, name at least 180 and taking what is left, kind and costs 198, adds 100, damage 72, Mana lasts 76, status 116, the plus 24. The two widths were changed on 27 December 2026 from issue-board row 12: at 64 px a damage figure ran into "22.4 min".)

Phone (row 52 px, two lines; the status is in the open step, not in the row):

```
+--------------------------------------+
| What to do, in order                 |
+--------------------------------------+
|  # step                 adds, damage |
|  1 ◆ Cast Living Bomb   next Comet + |
|      first                      ×2   |
|      Partner skill, from        99   |
|      level 6                         |
|  2 □ Get a staff made      +172%   + |
|      for it                          |
|      Weapon. Both hands      269     |
|  7 ○ Elemental Force        +62%   + |
|      Passive. 8 points     1,355     |
| ...                                  |
+--------------------------------------+
| All 11 steps                         |
| 27 passive points, about 2 Exalted   |
| 99 to 2,688                          |
+--------------------------------------+
| (the list note; then the line "These |
| numbers are for"; then the prices    |
| line)                                |
+--------------------------------------+
```

Notes for the builder:
- **One row** holds: the step's number (`n`); its mark, by `kind` (a gem's in its damage colour); its name (`body` 500); its short line (the kind's word from the glossary, then `short`, in `small` `--text-2`; an orb price in `--orb`, always with "about"); what it adds (`adds`, in `figure`, `--gain` with its plus); damage a second after it (`dps`, `figure`); "Mana lasts" (`lasts`: desktop only, and in the reading on phone); the status, written out, in `small` (desktop only); the plus.
- **The bar.** Behind each damage figure sits a flat bar, `--raise` on `--panel`, as wide as that figure's share of the last row's figure. It shows how far along the road each step is. It does not say whether the damage is enough: nothing here can say that yet (section 7). The share is a width, not a game number, so the page maker may work it out.
- The whole row is one button (`aria-expanded`). Pressing it opens the step under the row (2.4) and closes any other open step; the pressed row stays where it was on the screen. Pressing it again closes it. The address gains `#step-7`, and arriving with that address opens that step. On first arrival every step is closed, so the whole road shows.
- **"I have this"** (2.13) changes a row: its name and figures go to `--text-2`, and its short line ends with the word "Done." The first row not yet marked has a 2 px `--text` rule down its left edge and the hidden text "next step". The panel's head follows the glossary: "What to do, in order" with nothing marked, "What to do next" with some, "You've done every step" with all.
- States of a row: closed; open; pointer over (`--raise`); focus (ring); done; next.
- **"If you can afford it"** is a second group, for every step with `optional: true`: drawn apart, after the others, under its own head. The totals row comes before it and counts only the steps that are not optional, from `byLevel[L].totals`: `points`, `exBeforeOptional` (with "about"), and the first row's `dps` to `dpsBeforeOptional`. "All 11 steps" counts rows, which the page maker may do. A page with no optional step has no second group.
- **Under the list note**, in `small` `--text-2`: what the numbers are for, from `byLevel[L].assumes` ("These numbers are for level 65, a boss with 50% Resistances."), then where the prices come from, from `prices` (`source`, `date`, `league`). This is the one place on the page the prices' date is said in view; "How sure are we?" repeats it. No price is typed into the site.
- One step or two hundred: the table has no height limit and never scrolls inside itself. The drawing's pages stop at 12.
- States of the table. Empty cannot occur: a name with no steps is a "not worked out yet" page (4.4). Loading cannot occur: the rows are in the page. A row with `sum: null` or a missing number: the row keeps its name and costs, and each missing number reads "not worked out yet".
- Data needed: `steps[]` (`n`, `id`, `kind`, `name`, `status`, `optional`); `byLevel[L].rows[]` (`dps`, `adds`, `lasts`, `short`, `bare`); `byLevel[L].totals` and `byLevel[L].assumes`; `prices`.

### 2.4 The open step

Opens under its row. Order: our reason; costs and the catch; the game's own words; the sum; the status; the buttons.

Desktop (16 px padding; two columns above the sum):

```
|  7 ○  Elemental Force          Passive. 8 points              +62%  1,355   12 s  Adds up on  − |
|                                                                                    paper         |
| +---------------------------------------------------------------------------------------------+ |
| | 20% increased Elemental Damage, and 68% increased  | +-----------------------------------+ | |
| | in all once you count ○ Raw Power and three small  | |          ELEMENTAL FORCE          | | |
| | passives on the way. They are your first           | |          Notable passive          | | |
| | increases, so they count in full.                  | +-----------------------------------+ | |
| |                                                    | | +3% to all Elemental Resistances  | | |
| | Costs       8 passive points, from where a         | |  20% increased Elemental Damage   | | |
| |             Sorceress starts.                      | +-----------------------------------+ | |
| | The catch   (left out when there is none)          | | The game's own words              | | |
| | On the way  ○ Raw Power, 2 Elemental Damage,       | +-----------------------------------+ | |
| |             3 Strength, 1 Spell Damage             |                                       | |
| | You'll find it on the passive tree.                |                                       | |
| |---------------------------------------------------------------------------------------------| |
| | How 1,355 is made                                                                           | |
| | (the sum, 2.5)                                                                              | |
| |---------------------------------------------------------------------------------------------| |
| | Adds up on paper. Worked out on 27 December 2026 for game version 1.0.1.                    | |
| | [I have this]   [Show it on the tree]                                      [I played this]  | |
| +---------------------------------------------------------------------------------------------+ |
```

Phone (one column, in this order):

```
|  7 ○ Elemental Force        +62%   − |
|      Passive. 8 points     1,355     |
| 20% increased Elemental Damage, and  |
| 68% increased in all once you count  |
| ○ Raw Power and three small passives |
| on the way. They are your first      |
| increases, so they count in full.    |
|                                      |
| Costs                                |
|   8 passive points, from where a     |
|   Sorceress starts.                  |
| On the way                           |
|   ○ Raw Power, 2 Elemental Damage,   |
|   3 Strength, 1 Spell Damage         |
| You'll find it on the passive tree.  |
| (the wording card, 2.6, full width)  |
| How 1,355 is made                    |
| (the sum as a tape, 2.5)             |
| Adds up on paper. Worked out on      |
| 27 December 2026 for game version    |
| 1.0.1.                               |
| [I have this]                        |
| [Show it on the tree]                |
| [I played this]                      |
```

Notes for the builder:
- **Our reason** (`why`): `body`, at most about 320 characters, with no heading: it is the first thing read. `{w:Name}` in it becomes a marked name.
- **Costs** (`costs`) and **The catch** (`catch`): label and value rows (1.5). "The catch" is left out when there is none. An orb price is in `--orb`, always with "about"; where the prices come from and their date are said once, under the steps (2.3, from `prices`). No price is typed: a step whose data has no price reads "not worked out yet" in `--text-3`, never a guessed figure.
- **On the way** (`onTheWay`; working label): a third label and value row, on passive steps: the passives taken on the way to this one. Those with `notable: true` come first, each a marked name (2.7) where the page holds its card; then the small ones as plain text, count first ("2 Elemental Damage, 3 Strength"). With the step's own passive they add up to the points in "Costs". Left out when `onTheWay` is null.
- **Where you get it** (`get`): one line in `body` `--text-2`, with no label; left out when empty.
- **The wording card** (`card`) is 2.6, fixed in place. For the weapon step the card's head reads "A staff with at least" (`weaponWord`), its lines are `byLevel[level].weapon.lines`, and its foot reads "The lines to look for, as the game words them".
- **The sum** is 2.5, and it is open as soon as the step opens: there is no second press. Its head is the glossary's line, "How 1,355 is made".
- **The status line** for this step (2.12), then the buttons. "I have this" is at the left (2.13). "Show it on the tree" is on passive steps (`treeStep`). The weapon step has its trade link (2.16) here. "I played this" is set apart at the right on desktop and last on phone (2.14).
- States: a step with `sum: null` shows 2.15 in the sum's place.

### 2.5 The sum

The one loud thing on the site. A chain of links: each link is one thing done to the number, in the order a person keys it. A link this step changed is lit. After every link the running total is printed, so the sum can be checked one link at a time on any calculator.

It draws on the paper tape of a desk adding machine: one operation to a line, the sign in its own column, the total ruled off with a double line. A lit link is the colour of that paper.

Desktop (a row of links; the result on its own row under a double rule):

```
| How 1,355 is made                                                                         |
+-------------------------------------------------------------------------------------------+
| +---------+ ############# +-----------+ +----------+ ############# +---------+ +--------+ |
| | Hit     | # Increases   # | Multi-    | | Boss     | # Chaos on    # | Critical| | Cast   | |
| |         | #             # | pliers    | | resists  | # top         # | hits    | | time   | |
| |   560   | #  × 1.68     # |  × 2.57   | |  × 0.80  | #  + 299      # |  × 1.13 | | ÷ 1.86 | |
| | Comet at| # this step:  # | your      | | a fifth  | # this step:  # | 13% of  | | sec-   | |
| | level 16| # was ×1.00   # | staff     | | of it.   | # was +230    # | hits    | | onds   | |
| | hits    | # +68%        # | ×1.58,    | | 50%,     | # a hit       # | land    | |        | |
| | for 448 | #             # | Concen-   | | less 30  | #             # | double  | |        | |
| | to 672  | #             # | trated    | | pene-    | #             # |         | |        | |
| |         | #             # | Area ×1.3,| | tration  | #             # |         | |        | |
| |         | #             # | Elemental | |          | #             # |         | |        | |
| |         | #             # | Focus     | |          | #             # |         | |        | |
| |         | #             # | ×1.25     | |          | #             # |         | |        | |
| | ....... | # ........... # | ......... | | ........ | # ........... # | ....... | |        | |
| |     560 | #         941 # |     2,416 | |    1,932 | #       2,231 # |   2,521 | |        | |
| +---------+ ############# +-----------+ +----------+ ############# +---------+ +--------+ |
| ========================================================================================= |
| Damage a second                                                                           |
| = 1,355                                                                                   |
| was 838 before this step                                                                  |
+-------------------------------------------------------------------------------------------+
| (560 × 1.68 × 2.57 × 0.80 + 299) × 1.13 ÷ 1.86 = 1,355                                    |
| Key one link at a time and check it against the number under each link.                   |
| The hit, times your increases, times your multipliers, less what the boss resists, plus   |
| the Chaos, times 1.13, divided by the cast time. The calculator rounds as it goes, so     |
| your own sum can land a few points off.                                                   |
+-------------------------------------------------------------------------------------------+
```

Phone (the same list as a tape: sign, value, what it is, running total):

```
+--------------------------------------+
| How 1,355 is made                    |
+--------------------------------------+
|        560  Hit                  560 |
|             Comet at level 16 hits   |
|             for 448 to 672           |
|######################################|
|# ×    1.68  Increases            941#|
|#            this step: was ×1.00    #|
|#            +68%                    #|
|######################################|
|  ×    2.57  Multipliers        2,416 |
|             your staff ×1.58,        |
|             Concentrated Area ×1.3,  |
|             Elemental Focus ×1.25    |
|  ×    0.80  Boss resists       1,932 |
|             a fifth of it. 50%, less |
|             30 penetration           |
|######################################|
|# +     299  Chaos on top       2,231#|
|#            this step: was +230     #|
|#            a hit                   #|
|######################################|
|  ×    1.13  Critical hits      2,521 |
|             13% of hits land double  |
|  ÷    1.86  Cast time                |
|             seconds                  |
|======================================|
| Damage a second                      |
| = 1,355                              |
| was 838 before this step             |
+--------------------------------------+
| (560 × 1.68 × 2.57 × 0.80 + 299)     |
| × 1.13 ÷ 1.86 = 1,355                |
| Key one link at a time and check it  |
| against the number at the right.     |
| (the sum note, as above)             |
+--------------------------------------+
```

Notes for the builder. A rough build of this was looked at in a browser at 1280 and 360 px, with the real fonts, the drawing's figures, and a worst case of ten links and a seven-figure result. The sizes below are the ones that held.

- **Structure.** One ordered list (`<ol>`). Each link is a list item holding, in this order: its short name, its sign and value, its detail, the running total. The result is the last item. The same markup serves both layouts: a wrapping row from 720 px, a stacked tape below.
- **The links are `sum.links[]`, in the data's order.** The page prints what each entry carries and works nothing out: `label` (the short name), `sign` and `shown` (the sign and value; a link whose sign is "start" prints no sign), `detail`, and `total` (the running total after it). The page never adds, drops, reorders or recomputes a link. What the data sends for a skill's damage:

  | Link | Short name (`label`) | Sign | Detail (`detail`) |
  | --- | --- | --- | --- |
  | the first damage type's hit | Hit | none: it starts the sum | the hit low to high, and the skill at its gem level |
  | its increases | Increases | × | what they are made of; "none yet" when ×1 |
  | its multipliers | Multipliers | × | each one named with its value; "none yet" when ×1 |
  | what the boss resists | Boss resists | × | the working ("50%, less 30 penetration") |
  | each further damage type, one link each | [Type] on top | + | its own hit and factors in one line |
  | critical hits | Critical hits | × | "13% of hits land double" |
  | anything else the data sends (chance to hit; a part not broken down) | the data's `label` | × | the data's `detail` |
  | the time one use takes | Cast time, or the attack's | ÷ | "seconds a cast" |
  | the result | Damage a second | = `result` | "was [`before`] before this step" |

- **A link, desktop.** A cell: `--well`, 1 px `--line`, `--r1`, padding 6 px 8 px 4 px. It grows to share the row (`flex: 1 1 96px`) and is never narrower than 96 px; 4 px between cells. Inside, top to bottom: the short name (`col`; may wrap to two lines); the sign and value (`link-value`; the sign in weight 400 `--text-3`, the value in `--text`; never wraps); the detail (`small`, `--text-2`, wraps freely); then, pushed to the foot of the cell above a dotted 1 px `--line` rule, the running total (`small`, `--text-3`, right-aligned). All cells in a row are the same height.
- **A link, phone.** A row at least 44 px high with a 1 px `--line` under it, in three columns: sign and value (92 px: the sign at the left edge, the value right-aligned, `link-value`); the short name (`body` 500) with the detail under it (`small`); the running total (72 px, right-aligned, `small` `--text-3`). No cell edges.
- **Running totals.** Every link shows the total so far (`total`), but the last link before the result shows none, because the result follows it, and the result is the calculator's own figure (`result`), never the page's arithmetic.
- **A lit link.** A link with `changed: true`: `--lit` fill and edge, text in `--ink`, second lines in `--ink-2`. Its detail starts "this step: was ×1.00", with the old value (`was`) in weight 600, in `--gain-ink` when `better` is true and in `--cost-ink` when it is false (a longer cast). Because colour may not speak alone, a change against you also says so in a word after the old value (the writer's). A step can light more than one link (step 7 lights two, as drawn). The first step of a page has nothing before it, so nothing is lit, and the head reads "How 99 is made, with Comet alone".
- **The result.** On its own row, under a 3 px double rule in `--text`: its name (`col`), then "=" and the value in `result`, then "was 838 before this step" (`before`) in `small` `--text-2`; left out on the first step, where `before` is null. On phone the name sits above the value, never beside it: a seven-figure value needs the width.
- **Nothing else on the site uses `--lit`, and nothing else is set in `result`.** The fill is the loudness: no glow, no shadow, nothing moving.
- **Under the sum**, in `small`: the whole sum once in figures, with brackets (`oneLine`, as the data gives it), selectable as text; one line saying how to check it; then the glossary's sum note. The brackets matter: keyed without them into a calculator that multiplies before it adds, step 7 comes to 2,116, not 1,355 (worked out for this file). The running totals are the safe way to check, and the line says so.
- **Signs** are the real characters `×`, `÷`, `+`, `−` (U+00D7, U+00F7, U+002B, U+2212), never the letter x. Each link also has hidden text for a screen reader: "times 1.68, running total 941".
- **How many.** 4 to 10 links. More than fit on one desktop row wrap to a second; the result always starts a new row.
- **Figures.** A value shows at most 2 decimals; running totals and results are whole numbers with a comma for thousands.
- **States.** `sum: null`: 2.15 in place of the list. The small version used in "Staying alive" (2.11) is this component with `link-value` at 16 / 22 and its result at 20 / 26.
- **Data needed.** From each row's `sum`, only these: `result`, `before`, `status`, `oneLine`, and `links[]` (`key`, `label`, `sign`, `shown`, `detail`, `total`, `changed`, `was`, `better`). The other fields in `sum` are the workings the links were made from: the page does not read them. Under the steps, `byLevel[L].assumes` says what every sum on the page is worked out for (2.3). The plan review's check applies: every row's links, multiplied through, land within 1 in 100 of `result`.

### 2.6 The wording card

The game speaks here, in its own typeface, built like its own tooltip. It holds only the game's text. Our voice appears once, in the foot, to say whose words these are.

```
+------------------------------------+
|        THE HALLOWED MONARCH        |   head band
|            Lavish Crown            |
+------------------------------------+
|  Grants Skill: Level (1–20)        |
|          Holyflame Link            |
|  (150–200)% increased Armour and   |
|          Energy Shield             |
|     +(10–15) to all Attributes     |
|   +(10–15)% to all Elemental       |
|            Resistances             |
|    50% increased Light Radius      |
|   ---------=============--------   |   fading rule
|  On Killing a Rare monster, a      |
|  random Linked Minion gains its    |
|      Modifiers for 60 seconds      |
+------------------------------------+
| The game's own words               |   our voice
+------------------------------------+
```

Notes for the builder:
- Width: 300 to 360 px on desktop; the full width of its column on phone. Body `--well`, 1 px `--line`, `--r2`. Everything inside is centred, and it is the only centred thing on the site.
- **Head band**: the name in `game-name` (true small capitals come with Alegreya SC: do not fake them in CSS); under it `sub`, or the `kind` when there is no `sub`, in `game-kind`. A flat fill by `kind`: unique item `--band-unique`, with a 1 px `--unique` rule under it; skill or support gem `--band-gem`; passive, notable or keystone `--band-passive`. Padding 8 px 12 px 6 px.
- **Lines** (`lines`): `game-line`, 6 px apart, in `--game-line`. A line that states a requirement or a property (it holds a colon, or starts "Requires") is in `--game-prop`. `flavour`, where there is one, comes last, in `--game-prop`. The words are the game's, letter for letter, dashes and capitals included.
- **Fading rule** between `groups`, each under its `head` in `game-kind`: 1 px high, 8 px above and below, `linear-gradient(90deg, transparent, <colour>, transparent)`: `--unique` for a unique item, `--edge` otherwise. It is the game's own device and stays on this card only.
- **Foot**: `small`, `--text-3`, left-aligned, a 1 px `--line` above it: "The game's own words". If the name has a page of its own, a second line links to it.
- Longest content in the list: a gem with about 14 lines. The fixed card grows; the floating card scrolls inside itself past 60% of the screen's height.
- States: no lines in the data: the band, then one line in our voice saying we do not hold this one's wording. Never an empty card.
- Data needed: the contract's wording card (`name`, `kind`, `sub`, `lines`, `groups`, `flavour`).

### 2.7 A marked name, and how the card opens from it

Any game name in our own text can be pressed to read it in the game's words.

```
 ...once you count [○ Raw Power] and three small passives...
                    ..........
```

Notes for the builder:
- A marked name (`{w:Name}` in our sentences) is a `<button>`: its mark, the name, a dotted underline. It takes the colour of the text around it, except a unique item's name, which is `--unique-text`. Its hidden text is the glossary's "Read it in the game's words".
- **Pressing it opens the wording card, floating.** Desktop: under the name, 320 px wide, kept inside the window, with a 1 px `--edge` so it stands off the page (no shadow). Phone: a sheet across the bottom of the screen, at most 70% of its height, with a 44 px bar on top holding the name and "[Close]"; the page behind is dimmed to half and cannot be pressed.
- It closes on: Escape, "[Close]", a press outside it, or a second press on the name. Focus goes into the card when it opens and back to the name when it closes. One card at a time.
- Nothing opens on hover: touch and mouse behave the same.
- **Tap size.** A name inside a sentence cannot be 44 px tall without breaking the line spacing. Give it a pressable area of 44 px: 11 px of padding above and below, and the same taken off as negative margin. Where two marked names sit on lines one above the other, their areas overlap by a few px and the nearer one wins. Marked names in rows and tables sit in rows that are already 44 px.
- The card opens from: a name in a reason, a cost, an answer, the sockets list, a gear slot, the "How it plays" strip, a dot on the tree. A row of search results does not open the card: it goes to the page.
- States: no script: the name is plain text with its mark.
- Data needed: the page's `words`.

### 2.8 The passive tree

```
+----------------------------------------------------------+
| The passive tree                      27 points in all   |
+----------------------------------------------------------+
| [Step before]  Step 7 of 12: Elemental Force [Step after]|
| [Zoom in] [Zoom out]   [ ] Whole path                    |
+----------------------------------------------------------+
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
| On this step                                             |
| [○ Raw Power]  [○ Elemental Force]  and 6 small passives |
+----------------------------------------------------------+
| Filled: this step. Solid path: what you have by the step |
| you are on. Dotted: still to come.                       |
+----------------------------------------------------------+
```

Notes for the builder:
- Our own drawing in dots and lines, on `--well`. **It is drawn into the page as SVG when the site is made** (`site/build.js`, from `tree`): nothing is fetched or drawn after load, and script only moves the view and restyles the path for the chosen step. No game art. The canvas is as wide as its column: 4 to 3 on desktop and at most 560 px high; square on phone.
- **Dots on the path.** This step's passives: filled `--text`, 1.3 times the plain size. Earlier steps': a 1.5 px ring in `--text`, joined by a solid 1.5 px `--text` line. Later steps': a ring in `--text-3`, joined by a dotted line. Everything off the path: dots and lines in `--line`. The start is a double ring with "You start here". Named passives on the path carry their name in `col`; on phone only this step's names show.
- **Cut from version one (27 December 2026): the step picker, "Whole path", "Zoom in", "Zoom out" and dragging.** The three notes below describe them and are not built. What is built: a still picture of the whole path; "Show it on the tree" on a step lights that step; a step's named passives can be pressed, on the picture or in the list under it, to open the game's wording.
- **Step picker.** "Step before" and "Step after" move through `tree.steps`, with the step's number and name between them. It also moves when a step row is opened, and "Show it on the tree" in an open step lands here. With no step open it shows the whole path.
- **Whole path** is a switch (a checkbox drawn as a switch, with its label). On: the view fits every step, and later steps are dotted. Off: the view fits the path up to the chosen step.
- **Moving it.** Buttons "Zoom in" and "Zoom out". Mouse: drag to move; the wheel zooms only with Ctrl held (a plain wheel scrolls the page). Touch: one finger scrolls the page, two fingers move and zoom the tree (`touch-action: pan-y`). The view starts fitted, so most people never need to move it.
- **Pressing a dot** on the path opens its wording card (2.7), made from the node's name and lines. Dots are small, so every named passive of the chosen step is also a marked name in "On this step", under the canvas: that list is how a thumb, a keyboard or a screen reader reaches them. The canvas itself is `role="img"`, with a label saying what it shows.
- States. A page whose `tree` is null: the panel is left out. Loading and failed cannot occur: the picture is in the page. No script: the still picture of the whole path, and the list.
- Data needed: the page's `tree` (`kinds`, `box` as the SVG viewBox, `start`, `nodes`, `edges`, `steps[]` with `step`, `name`, `path`). "27 points in all" is `byLevel[L].totals.points`.

### 2.9 What you wear (gear slots)

A table, not a figure with boxes around it: we have no item pictures, and empty boxes laid out like a body would be decoration.

Desktop:

```
+------------------------------------------------------------------------------------------+
| What you wear                                                                            |
+------------------------------------------------------------------------------------------+
| slot         look for                                        adds                        |
| Weapon       Staff with +2 to Cold spells                   +172%  [Find a staff like    |
|              58% more Spell Damage, 29% Cast Speed. Step 2.         this on the trade    |
|                                                                     site]                |
| Helmet     □ Crown of the Victor                             +15%  [Find it on the       |
|              One more level on every skill.                         trade site]          |
| Gloves     □ Doedre's Tenure                                 +34%  [Find it on the       |
|              A lot of Spell Damage. Each cast takes 0.1             trade site]          |
|              seconds longer.                                                             |
| Ring       □ Snakepit                                        +28%  [Find it on the       |
|              Spell Damage and Cast Speed.                           trade site]          |
| Off hand     Taken by the staff                                                          |
| Body armour  Life and Resistances                                  [Search body armour   |
|                                                                     on the trade site]   |
| Belt         Life and Resistances                                  [Search belts on the  |
|                                                                     trade site]          |
| (Boots, Amulet and the second Ring: the same)                                            |
+------------------------------------------------------------------------------------------+
| Opens the official trade site in a new tab, with the search filled in.                   |
| The three unique items are each counted at level 65, on top of all twelve steps.         |
+------------------------------------------------------------------------------------------+
```

Phone (one slot):

```
| Helmet                         +15%  |
| □ Crown of the Victor                |
| One more level on every skill.       |
| [Find it on the trade site]          |
```

Notes for the builder:
- A slot: its name (`label`, in `small` `--text-3`); what to look for (`text`: with a `card` it is a marked name, a unique item's in `--unique-text` with the box mark in `--unique`; otherwise plain `body`); one line of why (`sub`, `small`); what it adds (`gain`, `--gain`); the trade link (`trade`, 2.16). On desktop the trade link is a text link in the last column (220 px; on one line at 1280 px); on phone it is a button, full width, 44 px.
- A trade link always ends "on the trade site". The note under the table is the glossary's.
- Kinds of slot: a unique item; a kind of item with lines to look for; "Life and Resistances"; taken (`trade: null`: text in `--text-3`, no link).
- The search follows the level tab (`byLevel: true`). The link is made when the page is made; nothing visits the trade site until a person presses it. No preloading, and nothing fetched on hover.
- Data needed: the page's `gear[]` and `league`.

### 2.10 "How it plays" strip

```
+---------------------------------------------------------------------------+
| How it plays                                                              |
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
- 2 to 5 cells (`plays.steps`). Each: its number in a 24 px ring (`--edge`, `figure`), joined to the next by a 1 px `--edge` line; a marked name with its mark; up to 110 characters of what to do, `small`. Under the strip: `plays.note`, up to 240 characters, `body`.
- Nothing is pressable but the marked names.
- States: no `plays`: the panel is left out.

### 2.11 Staying alive

Two things to aim for at the chosen level, and the sums they rest on. The figures in the sketches are the data's own, for Comet at level 65 (`byLevel[L].alive` in `data/pages/comet.json`, read on 27 December 2026).

```
+--------------------------------------+
| Staying alive            at level 65 |
+--------------------------------------+
| Resistances                          |
| Aim for   75% in Fire, Cold and      |
|           Lightning                  |
| Against   the number on your         |
|           character sheet in game    |
| At 75% a boss's hit takes 72. With   |
| nothing on your gear it takes 455.   |
| Adds up on paper                     |
+--------------------------------------+
| Life                                 |
| Aim for   1,160 or more              |
| Against   this page's sums assume    |
|           1,810                      |
| Enough for four of the boss's hits   |
| that Resistances don't soften, such  |
| as a Physical hit.                   |
| Theory                               |
+--------------------------------------+
| How these are made                   |
| A boss's hit at 75% Resistance       |
| takes                         72   + |
|   Adds up on paper                   |
| The same hit with no Resistance on   |
| your gear takes              455   + |
|   Theory                             |
| Life to aim for            1,160   + |
|   Theory                             |
+--------------------------------------+
```

One tape, opened (the small version of 2.5):

```
| A boss's hit at 75% Resistance       |
| takes                         72   − |
|   Adds up on paper                   |
|        212  Monster damage       212 |
|             what Path of Building    |
|             holds for a monster at   |
|             level 65                 |
|  ×    1.36  A boss               290 |
|             Path of Building's       |
|             allowance for one hit    |
|             from a boss: 1.5 × 0.91  |
|  ×    0.25  Gets past 75%            |
|             a quarter of a Fire,     |
|             Cold or Lightning hit    |
|             gets past 75% Resistance |
|======================================|
| = 72                                 |
| 212 × 1.36 × 0.25 = 72               |
| Path of Building's stand-in for a    |
| boss, not a boss we measured in      |
| game.                                |
```

While a level has no `alive`:

```
+--------------------------------------+
| Staying alive            at level 65 |
+--------------------------------------+
|//////////////////////////////////////|
|/ Not worked out yet.                /|
|/ (one line: what is missing)        /|
|//////////////////////////////////////|
| (what the steps themselves add, if   |
|  known)  See [What you wear].        |
+--------------------------------------+
```

Notes for the builder:
- Desktop: in the rail, under the reading. Phone: its own panel, after the facts.
- **Two targets**, from `alive.targets[]`, in the data's order: Resistances (75%), then Life (enough for four of the boss's hits). Each: its `label` as a small head (`head`); two label and value rows (1.5), "Aim for" with `target` (the value in `figure`) and "Against" with `against`; then `why` in `body`; then its status label alone, written out (2.12).
- **"Four" is our judgement, not a rule of the game.** The Life target is therefore labelled Theory, and the data's own words say so twice (the link "Four hits" and the tape's note). The page adds no wording of its own here, and never shows the target without them.
- **The tapes**, from `alive.sums[]`, in the data's order, under the head "How these are made". Each is a row that opens (a button with `aria-expanded`; 44 px on phone, 36 on desktop): its `label`, its `result` in `figure`, the plus; and under the label its status label, written out, so it is in view while the row is closed.
- **The tape that rests on the campaign's Resistance penalty is labelled Theory** (in the data: the hit "with no Resistance on your gear"). Its label is never hidden, shortened or given a colour of its own; its `note` says why.
- **Opened**, in place: the small version of 2.5 made from `links` (the same shape as a step's; none is ever lit, and there is no "was" line); under the double rule, "=" and `result`; then `oneLine`, selectable; then `note` in `small` `--text-2`. Opening one tape does not close another.
- `lines[]` is the plain-text fallback: shown in `body`, in place of the targets and tapes, only where a level has `lines` and no `targets`.
- Everything here follows the level tab. A target is never shown without the tapes.
- States. No `alive` at a level: the hatched sketch above, with one line saying what is missing. No script: every tape is open.
- Data needed: `byLevel[L].alive`: `targets[]` (`label`, `target`, `against`, `why`, `status`), `sums[]` (`label`, `links`, `oneLine`, `result`, `status`, `note`), `lines[]`. The numbers beside them (`bossHit`, `resNow`, `lifeNow`, `hitsNow` and the rest) are workings: the page does not print them.
- **Not in the contract:** which tape belongs to which target. The data has two targets and three tapes, and nothing joins them, so the tapes are listed after both targets and not inside each. If the data gains the join (proposed: `targets[].sums`, a list of indexes into `sums`), each target row opens its own tapes in place and the head "How these are made" goes. How the targets are reached slot by slot is, by the build plan, not in version one.

### 2.12 Status

```
 Adds up on paper. Worked out on 27 December 2026 for game version 1.0.1.
```

Three labels exist, spelled only this way, weakest first: **Theory**, **Adds up on paper**, **Seen working in game**.

Notes for the builder:
- It is a sentence, not a badge: the label in `small` 600 `--text`, the rest of the line in `small` `--text-2`. No colour, no shape, no edge around it: the words carry it, and they are always written out.
- The label itself is a link to "How we work it out", at the part that explains the three.
- **Where it appears:** under a page's title (`status`); under every sum (the step's own); in the status column of the steps on desktop (the label alone); beside each name in the worked-out list on the home page (the label alone); under "Staying alive".
- When `status.review` is "light", the page's line is followed by `status.note` in `small` `--text-2`.
- **Out of date** (only if the idea in the hand-back is approved): when the sums were made for an older game version than `names.json` gives, a second line follows in `small` `--cost`: "The game has changed since. These sums are being redone." (working label).
- Data needed: `status` on the page and on each step and sum. **Not in the contract:** a status for each worked name in `names.json`, for the home page and search.

### 2.13 "I have this" (CUT from version one, 27 December 2026: not built)

**Cut.** Nothing in this section is built, and every other mention of "I have this" in this file is cut with it. A set of steps picked out of order has no sum of its own, so a figure that follows the ticks would be a guess. The page says instead: "Start at the first step you have not done. The numbers are not your character's." (`writing.md` 3.28).


A button in the open step. It marks the step done on this device, so the page shows what to do next. It sends nothing.

```
 [I have this]            pressed, it reads:   [I don't have this]
```

Notes for the builder:
- What changes at once when pressed: the step's row (2.3: dimmed text and the word "Done."), which row is marked as next, the panel's head, and the button's own words. Nothing else moves; the step stays open.
- Kept on the device for this skill, at every level. No account, nothing sent.
- Pressed again, everything goes back.
- No script, or the device refuses to keep it: the button is left out, and every step reads as not done.

### 2.14 "I played this"

A button in the open step. It lets the reader tell us they played this step in the game: the only way a step can reach "Seen working in game", since nobody on the team can play. A report is a GitHub issue (`.github/ISSUE_TEMPLATE/played.yml`, by the build plan). **The page cannot know whether a report was sent, so it never says that one was.**

Before:

```
 [I played this]
```

Pressed, it opens in place (nothing covers the page):

```
+--------------------------------------+
| Your report                          |
| Comet, step 7, Elemental Force, at   |
| level 65, game version 1.0.1.        |
| ( ) It worked    ( ) It didn't work  |
| [Report on GitHub (free account)]    |
| [Copy this report]                   |
| A person reads each report before a  |
| label changes. Nothing is sent from  |
| this page.                           |
+--------------------------------------+
```

After each button has been pressed, one word under it:

```
| [Report on GitHub (free account)]    |
| Opened                               |
| [Copy this report]                   |
| Copied                               |
```

Notes for the builder:
- **The report** is one line made from the page: the skill, the step's number and name, the chosen level tab, the game version. It is shown first, so the reader can change the level tab if it is wrong.
- **One question, with the glossary's two answers**: "It worked", "It didn't work", as a pair of radio buttons (44 px high on phone). Neither is chosen at first: a default would answer for the reader. The answer picked goes into the report. With none picked both buttons still work, the report leaves the answer open, and GitHub's form asks for it there.
- **"Report on GitHub (free account)"** opens a new issue in a new tab, already filled in with the report (`rel="noopener noreferrer"`, as 2.16). The word "Opened" then shows under it. It means the form was opened and nothing more.
- **"Copy this report"** puts the same text on the clipboard, for a reader who has no account. The word "Copied" then shows under it. If the browser refuses the clipboard, the report is shown in a box with its text selected, and no word is shown.
- **The only states are "Opened" and "Copied".** Each is in `small` `--text-2`, inside a `role="status"` region so that it is read out, and stays until the panel is closed or the page is left. Nothing is kept on the device. There is no "Send", no "Sent" and no "It didn't send", and nothing to wait for: the form is GitHub's.
- One line says that a person reads each report before a label changes, and that nothing is sent from this page.
- Pressing "I played this" again closes the panel (`aria-expanded`).
- It does not change the step's status or "I have this". The two buttons do different jobs and sit apart: "I have this" first among the buttons, "I played this" last.
- If reports have nowhere to go when the site is made: **leave the control out altogether.** A button that goes nowhere is worse than none.
- No script: the control is one plain link, "Report on GitHub (free account)", to the form, not filled in.

### 2.15 "Not worked out yet"

One look for everything we have not done, at three sizes. It is said plainly and never hidden.

```
 A whole panel:                         In a table:              In a sentence:
+--------------------------------------+
|//////////////////////////////////////|  | not worked |          What goes in its sockets
|/ Not worked out yet.                /|  | out yet    |          is not worked out yet.
|/ (one line: what is missing)        /|
|//////////////////////////////////////|
| (one line: what we do know, if any)  |
+--------------------------------------+
```

Notes for the builder:
- Panel: the hatch (1.6) as a 6 px frame inside the panel's edge; "Not worked out yet." in `body` 500; then what is missing, in `small` `--text-2`. Under the frame, on plain `--panel`, anything that is known.
- In a table: the words "not worked out yet" in `small` `--text-3`, on two lines where the column is narrow. Never a dash, a blank or a 0: an empty cell reads as nothing to pay or nothing gained.
- In the sum: the link for what is left unexplained is filled with the hatch.
- It has no colour of its own. It is not an error and never uses `--cost`.

### 2.16 A link that leaves the site

```
 [Find it on the trade site]
 Opens the official trade site in a new tab, with the search filled in.

 See what people are playing on poe.ninja
```

Notes for the builder:
- **No arrow.** The words do the work: every link that leaves ends with the name of the site it goes to ("on the trade site", "on poe.ninja", "on GitHub").
- A new tab (`target="_blank" rel="noopener noreferrer"`), with the hidden words "opens in a new tab".
- A trade link is a button on phone and in an open step, a text link in the gear table on desktop. The glossary's note, "Opens the official trade site in a new tab, with the search filled in.", stands in `small` `--text-3` under the first trade link on a page.
- Nothing about a link is fetched before it is pressed. For the trade site this is a rule of the project, not a matter of style.
- States: no `trade` for a slot: no link.

### 2.17 The reading beside the steps

It follows the open step: what the character has once the steps down to that one are done.

Desktop (in the rail, stays in view):

```
+-------------------------------+
| After step 7 of 12   level 65 |
+-------------------------------+
| 1,355  damage a second        |
| One cast ......... 1.86       |
|                    seconds,   |
|                    165 Mana   |
| Mana lasts ....... 12 s       |
| Spent so far ..... 8 passive  |
|                    points,    |
|                    about 2    |
|                    Exalted    |
+-------------------------------+
```

Phone (a bar fixed to the bottom of the screen, 56 px):

```
+--------------------------------------+
| Level 65, after step 7 of 12         |
| 1,355    1.86 s   12 s    8 pts, 2 Ex|
| damage   a cast   Mana    spent      |
|                   lasts              |
+--------------------------------------+
```

Notes for the builder:
- With no step open: "Before step 1" and the bare skill's figures (the first row's). It then follows whichever step was opened last, and keeps showing it after that step is closed. On an attack page there is no bare row (step 1 is the weapon, and an attack with no weapon has no figures): there the reading starts at "After step 1 of [n]" with the first row's figures. (Added by the producer on 27 December 2026 from issue-board row 11; no UI designer was at work.)
- The damage figure (`dps`) is in `link-value` on desktop. On the phone bar every figure is `figure` at weight 600 with its caption in `col` under it: four small figures, not a row of big numbers. "pts" and "Ex" are used on the phone bar only.
- The other lines: one cast (`time`, `cost`), Mana lasts (`lasts`; "never runs out" when it is −1: working label), spent so far (`points`, `ex`).
- The phone bar is `--raise` with a 1 px `--edge` line on top. Give the page 64 px of bottom padding and `scroll-padding-bottom: 64px`, so the bar never covers the thing in focus. The bar is not pressable.
- Skill pages only.

### 2.18 Sockets list

```
+--------------------------------------+
| In Comet's sockets                   |
+--------------------------------------+
| ◆ Comet                              |
| |- ◇ Elemental Penetration   step 3  |
| |- ◇ Concentrated Area       step 4  |
| |- ◇ Elemental Focus         step 5  |
| |- ◇ Chaos Attunement        step 6  |
| '- ◇ Considered Casting     step 12  |
| ◆ Living Bomb                        |
|    What goes in its sockets is not   |
|    worked out yet.                   |
+--------------------------------------+
```

Notes for the builder: from `sockets[]`. Each name is a marked name; "step 3" (`note`) is a link that opens that step. The joining lines are 1 px `--edge`. Rows 44 px on phone, 32 on desktop. A skill with no supports listed gets the "not worked out yet" sentence. Beside it on desktop, under it on phone: "On your passive tree", the named passives of `tree.steps` with their step and points, built the same way.

### 2.19 Questions that open ("If yours isn't working")

```
+--------------------------------------+
| If yours isn't working               |
+--------------------------------------+
| You run out of Mana                + |
+--------------------------------------+
| You die while casting              − |
|   A cast holds you still for 2.4     |
|   seconds. Cast Speed on your staff  |
|   and ○ Practiced Signs bring that   |
|   down to 1.71.                      |
|   [Step 10]                          |
+--------------------------------------+
| Your own skill is killing you      + |
+--------------------------------------+
| The big blast feels weak           + |
+--------------------------------------+
```

Notes for the builder:
- From `fixes[]`. Each is a `<details>`: the symptom, in the reader's words, in `body` 500, with the plus at the right; a row of 44 px (36 on desktop; taller when it wraps). The answer (`fix`) is `body`, indented 12 px, at most about 300 characters, and can hold marked names. Where `step` is given, a link under the answer opens that step and scrolls to it.
- Several can be open at once. All closed on arrival.
- 1 to 8 of them. None: the panel is left out.
- Works without script.

### 2.20 Page foot

```
+----------------------------------------------------------------------------------------+
| Why it works is not made by or connected with Grinding Gear Games. Path of Exile 2 is  |
| their game.                                                                            |
| The sums are done with Path of Building. Its data is used under the MIT licence.       |
| [How we work it out]    [The source, free to reuse, on GitHub]                         |
+----------------------------------------------------------------------------------------+
```

`small`, `--text-3`, a 1 px `--line` above, 24 px above and below. On every page. The first two lines are the glossary's.

---

## 3. Map

```
 Home page ------------------- the first thing anyone sees
   |-- search, or a row -----> Skill page (one for each worked-out skill)
   |-- search, or a row -----> Item page (one for each worked-out item)
   |-- search, or a row -----> A name that is not worked out yet (one page for every other name)
   '-- top bar, page foot ---> How we work it out

 Skill page --- a marked name -----> the wording card (floats; same page)
            --- a gear slot -------> the trade site (new tab)
            --- a status label ----> How we work it out
            --- "I played this" ---> GitHub (new tab)
 Item page ---- a row in "Skills to use it with" --> a skill page, or a name not worked out yet
            --- the trade link ----> the trade site (new tab)
 A name not worked out yet -- a row --> any worked-out page
 An address that is no page -------> Page not found --> the home page
```

The top bar and the page foot are on every page. Every skill page, item page and "not worked out yet" page has, above its title, a link back to its list on the home page ("All skills", "All unique items"). The browser's Back always leaves the page: opening a step, changing level and opening a card do not pile up steps to go back through.

What the screens need from addresses: one page for each worked-out name (`comet.html`); one page for every other name, with the name's slug after `#` (`name.html#arc`); the level and the open step in the address of a skill page (`comet.html?level=52#step-7`); the search in the address of the home page. No link inside the site starts with `/`.

---

## 4. Screens

### 4.1 Home page

**Changed 28 December 2026, on the owner's word ("set it up with tags instead of alphabetical order").** The two A to Z lists are gone; the sketches and notes below that show letters are out of date. "All skills" and "All unique items" now open on rows of tags. No name shows until a tag is pressed; pressing more narrows the list to names that carry them all. Each tag shows how many names pressing it would leave, and one that would leave none is greyed. A skill's tags are the game's own; a unique item's are its slot (one at a time) and the terms its own lines name. Worked-out names come first and say so. The address keeps the pressed tags, so Back returns to them. A search looks past the tags. Without script there are no tags and every name is listed. The rows are in `site/templates/tags.js`.

**Purpose.** Find the skill you play or the item you found.

**First glance lands on:** the search box. Then the worked-out pages.

Phone, first view:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
| Start from one skill, or one item    |
| you found. You get what to do next,  |
| in order, with the sum behind every  |
| number.                              |
+--------------------------------------+
| Worked out                         7 |
+--------------------------------------+
| ◆ Comet                              |
|   Skill. Spell, AoE, Cold            |
|   Adds up on paper                   |
| □ The Hallowed Monarch               |
|   Unique item. Lavish Crown          |
|   Theory                             |
| (five more rows, the same)           |
+--------------------------------------+
| All skills                       285 |
| Not worked out yet.                  |
+--------------------------------------+
| A                             31   + |
| B                             18   + |
| C                             27   + |
| ...                                  |
+--------------------------------------+
```

Desktop, first view:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ A skill, or an item you found            ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
| Start from one skill, or one item you found. You get what to do next, in order, with the sum |
| behind every number.                                                                         |
+----------------------------------------------------------------------------------------------+
| Worked out                                                                                 7 |
+----------------------------------------------------------------------------------------------+
|    name                     kind                                        status               |
| ◆  Comet                    Skill. Spell, AoE, Cold                     Adds up on paper     |
| □  The Hallowed Monarch     Unique item. Lavish Crown                   Theory               |
| (five more rows, the same)                                                                   |
+----------------------------------------------------------------------------------------------+
| All skills                                    Not worked out yet.                        285 |
+----------------------------------------------------------------------------------------------+
| [A][B][C][D][E][F][G][H][I][L][M][P][R][S][T][V][W]                                          |
| A                                                                                            |
| ◆ Arc                   ◆ Arctic Armour         ◆ Armour Breaker        ◆ Artillery Ballista |
| (four columns, rows of 32 px, every name a link)                                             |
| B                                                                                            |
| ...                                                                                          |
+----------------------------------------------------------------------------------------------+
| All unique items                              Not worked out yet.                        504 |
+----------------------------------------------------------------------------------------------+
| [A][B][C] ...                                                                                |
+----------------------------------------------------------------------------------------------+
```

**On it.**
- **Top bar** (2.1).
- **One line of what the site is**: `body`, at most 140 characters, from `writing.md`.
- **Worked out**: one row for each name with `worked: true`, skills first, then items. A row: the mark in its damage colour (or the box in `--unique`); the name (an item's in `--unique-text`); its `kind` and the game's own line for it (`sub`); its status label, written out. The whole row is a link to the page. The count in the head comes from the data.
- **Two lists** of the names not worked out yet, A to Z, under letters: "All skills" and "All unique items". There is no list of support gems: they are not names of their own. Every name is a link to the one page for names not worked out, with its slug: `name.html#arc` (4.4). Desktop: four columns, every letter open, and above each list a row of letters that jump to their letter (only letters that have names). Phone: each letter is a `<details>` row of 44 px showing the letter and how many names it holds; opened, it lists them in rows of 44 px. Names are `body`, each with its mark.
- **Every count on this page is read from the names list when the site is made. None is typed.** The figures in the sketches only show layout: they stand for a names list of 796 (the 290 skills a player picks as a gem and the 506 unique items) with five skills and two unique items worked out; the counts beside the letters are made up.

**Searching here** narrows the page in place as you type: the worked-out rows and the lists are filtered by the rules in 2.1, worked-out rows first; letters with a match open themselves and the rest are hidden; a line above the lists says how many names match, with "[Clear]". Enter opens the first match. No list drops from the box on this page.

**States.**
- Nothing found: the glossary's line, "No skill or unique item is called "comett". Search by the name the game gives it, such as Comet.", with "[Clear]", and the worked-out list under it as usual.
- One match: that row alone; Enter opens it.
- Loading and failed: cannot occur for the lists, which are in the page. If the script fails, the lists stay whole and the letters still work.
- No script: every name is listed; the search box is replaced by one line telling the reader to pick a name from the lists.
- Arriving with a search in the address: the box is filled and the page already narrowed.

### 4.2 A skill page

**Purpose.** See what to do next for this skill, what it adds and costs, and check the sum.

**First glance lands on:** the steps. The main action is pressing one.

Phone, first view:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
| [All skills]                         |
| ◆ Comet                              |
| Call a mass of ice down from the     |
| sky.                                 |
| Adds up on paper. Worked out on      |
| 27 December 2026 for game version    |
| 1.0.1.                               |
+--------------------------------------+
| Your level                           |
| [   41   ][   52   ][  *65*  ]       |
| The steps stay the same. The numbers |
| follow your level.                   |
+--------------------------------------+
| What to do, in order                 |
+--------------------------------------+
|  # step                 adds, damage |
|  1 ◆ Cast Living Bomb   next Comet + |
|      first                      ×2   |
|      Partner skill, from        99   |
|      level 6                         |
+--------------------------------------+
| Level 65, before step 1              |
| 99       2.4 s    2.5 min  nothing   |
| damage   a cast   Mana     spent     |
|                   lasts              |
+--------------------------------------+
```

Then, scrolling, in this order: the rest of the steps (2.3); the facts; If yours isn't working (2.19); Staying alive (2.11); What you end up with: In Comet's sockets and On your passive tree (2.18); The passive tree (2.8); What you wear (2.9); How it plays (2.10); How sure are we?; the page foot.

Desktop at 1280, first view:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ A skill, or an item you found            ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
| [All skills]                                                 | +--------------------------+ |
| ◆ Comet                                                      | | Before step 1   level 65 | |
| Call a mass of ice down from the sky.                        | +--------------------------+ |
| Adds up on paper. Worked out on 27 December 2026 for game    | | 99  damage a second      | |
| version 1.0.1.                                               | | One cast .. 2.4 seconds, | |
|                                                              | |             93 Mana      | |
| Your level [ 41 ][ 52 ][*65*]  The steps stay the same. The  | | Mana lasts  2.5 min      | |
|                                numbers follow your level.    | | Spent so far  nothing    | |
| +----------------------------------------------------------+ | +--------------------------+ |
| | What to do, in order                                     | | +--------------------------+ |
| +----------------------------------------------------------+ | | Staying alive   level 65 | |
| |  #   step                    kind and costs  adds  damage| | +--------------------------+ |
| |  1 ◆ Cast Living Bomb first  Partner skill   ×2      99 +| | | (2.11, every tape closed)| |
| |  2 □ Get a staff made for it Weapon         +172%   269 +| | |                          | |
| |  3 ◇ Elemental Penetration   Support gem     +60%   430 +| | +--------------------------+ |
| |  4 ◇ Concentrated Area       Support gem     +30%   559 +| | On this page               | |
| |  ...                                                     | | [If yours isn't working]   | |
| |  (the whole table, with every column, is 2.3)            | | [What you end up with]     | |
| +----------------------------------------------------------+ | [The passive tree]         | |
|                                                              | [What you wear]            | |
|                                                              | [How it plays]             | |
|                                                              | [How sure are we?]         | |
+----------------------------------------------------------------------------------------------+
```

By the row heights in 1.4, the eleven main steps show in the first view of a 1280 by 720 window. Worked out from the sizes, not built.

**On it.**
- **Head**: the link back, "All skills"; the mark (14 px, `mark.type` colour) and the name in `title`; our one line (`lead`, `body`); the page's status line (2.12).
- **Level tabs** (2.2).
- **The steps** (2.3), with the open step (2.4) and the sum (2.5).
- **The facts** (`facts`): a panel of label and value rows (1.5), straight after the steps, with no head of its own on phone and the skill's name as its head on desktop. They are the drawing's: Kind, You get it, One cast, Damage before, Damage after, The steps take, They leave out. They sit after the steps, not before, so that the road is the first thing seen. Values can hold marked names.
- **Rail** (desktop from 1080 px, 352 px wide, stays in view as one block): the reading (2.17), staying alive (2.11), and "On this page", links that jump to each panel. On phone the reading is the bottom bar, staying alive is a panel in the page, and "On this page" is left out. If an opened "Staying alive" row makes the rail taller than the window, the rail stops staying in view and scrolls with the page.
- **Main column, after the facts**, each a panel: If yours isn't working (2.19); What you end up with (2.18); The passive tree (2.8); What you wear (2.9); How it plays (2.10).
- **How sure are we?** The last panel: the page's status line, then `sure` (up to 600 characters in `body`), then the link "See what people are playing on poe.ninja".

**States.**
- First arrival: every step closed; the level in the address, or else the highest; the reading at "Before step 1".
- Arriving with a step in the address: that step open and scrolled to, clear of the bottom bar.
- A level with missing figures: names and costs stay; each missing number reads "not worked out yet"; the sum shows 2.15.
- Loading: the page arrives whole, the tree included (it is SVG in the page); only the fonts can be late. Text shows at once in the fallback faces and swaps.
- Failed: panel by panel, as each component says. One panel failing never blanks another.
- No script: every step open; the three levels one after another, each under its own heading (2.2); marked names plain; the tree a still picture; "I have this" left out; "I played this" a plain link; the reading shows the last step's figures and does not follow.

### 4.3 An item page

**Purpose.** You found this unique item: what does it do, keep or sell, and what to play it with.

**First glance lands on:** the verdict, keep or sell.

Phone, first view:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
| [All unique items]                   |
| □ The Hallowed Monarch               |
| A helmet for someone who fights      |
| beside minions that attack.          |
| Theory. Worked out on 27 December    |
| 2026 for game version 1.0.1.         |
+--------------------------------------+
| Keep or sell                         |
+--------------------------------------+
| Keep it if you play attacking        |
| minions, or want to. Otherwise sell  |
| it.                                  |
| (one or two sentences of why)        |
| [Find it on the trade site]          |
| Opens the official trade site in a   |
| new tab, with the search filled in.  |
+--------------------------------------+
| What it says, and what that means    |
+--------------------------------------+
|        THE HALLOWED MONARCH          |
|            Lavish Crown              |
|   Grants Skill: Level (1–20)         |
|          Holyflame Link              |
| You get a skill that links you to    |
| one ally. This is the reason to wear |
| it, and its level is the roll to     |
| look at: higher adds more.           |
+--------------------------------------+
```

Desktop, first view:

```
+----------------------------------------------------------------------------------------------+
| Why it works   [ A skill, or an item you found            ]             [How we work it out] |
+----------------------------------------------------------------------------------------------+
| [All unique items]                                                                           |
| □ The Hallowed Monarch                                                                       |
| A helmet for someone who fights beside minions that attack.                                  |
| Theory. Worked out on 27 December 2026 for game version 1.0.1.                               |
+----------------------------------------------------------------------------------------------+
| +----------------------------------------------------------+ +---------------------------+ |
| | What it says, and what that means                        | | Keep or sell              | |
| +----------------------------------------------------------+ +---------------------------+ |
| | +-----------------------------+                          | | Keep it if you play       | |
| | |    THE HALLOWED MONARCH     |                          | | attacking minions, or     | |
| | |        Lavish Crown         |                          | | want to. Otherwise sell   | |
| | +-----------------------------+                          | | it.                       | |
| | | Grants Skill: Level (1–20)  | You get a skill that     | | (one or two sentences of  | |
| | |       Holyflame Link        | links you to one ally.   | |  why)                     | |
| | |                             | This is the reason to    | | [Find it on the trade     | |
| | |                             | wear it, and its level   | |  site]                    | |
| | |                             | is the roll to look at.  | | Opens the official trade  | |
| | | (150–200)% increased Armour | Two and a half to three  | | site in a new tab, with   | |
| | |      and Energy Shield      | times the plain helmet's | | the search filled in.     | |
| | |                             | defences.                | +---------------------------+ |
| | | +(10–15) to all Attributes  | Helps you meet what gems | +---------------------------+ |
| | |                             | and gear ask for.        | | Skills to use it with     | |
| | | +(10–15)% to all Elemental  | Useful on any character. | +---------------------------+ |
| | |         Resistances         |                          | | ◆ Skeletal Reaver       + | |
| | | 50% increased Light Radius  | Nothing that matters.    | |   Start here. They attack | |
| | +-----------------------------+                          | |   faster as they rage.    | |
| +----------------------------------------------------------+ | (five more rows)          | |
+----------------------------------------------------------------------------------------------+
```

Then, scrolling: Skills that waste it; What to build around it; How sure are we?; the page foot.

**On it.**
- **Head**: the link back, "All unique items"; the box mark in `--unique`; the name in `title`, `--unique-text`; our one line (`lead`); the status line.
- **Keep or sell** (in the rail on desktop; the first panel on phone): the verdict (`verdict.say`) in `body` 500, at most 160 characters; its reason (`verdict.why`) in `body`; the trade link (`trade`, 2.16) as the page's main button, with the trade link note.
- **What it says, and what that means** (`lines[]`): the item's wording card, opened out so that each of its lines has our meaning beside it.
  - Desktop: the card (2.6, 320 px) stands at the left, and each meaning (`means`) sits in a second column level with the top of its line (`game`). The card's lines are spaced out to make room: each line's row is as tall as the taller of the two.
  - Phone: the card is cut into strips. Each strip is one line of the game's, full width, on `--well`, centred, in the card's type; under each strip, on `--panel`, left-aligned in `body` `--text-2`, is our meaning. The head band is the first strip and the foot the last.
  - Either way the card holds only the game's words; ours are always outside it, in our own type. A meaning is at most 200 characters.
- **Skills to use it with** (`useWith[]`): rows of mark, skill name, what the item adds for it (`gain`, in `--gain`), and one reason (`why`, at most 80 characters). A row with a `sum` is a row that opens: under it, the sum (2.5) and its status line, then a link to the skill's page where it has one. A row with no sum is a link to the skill's page, or plain text when it has none; a skill not worked out says "Not worked out yet" in `small` `--text-3`. 1 to 8 rows. The first is marked by its words ("Start here."), not by colour.
- **Skills that waste it** (`wastes[]`) and **What to build around it** (`around[]`): `body`, with marked names.
- **How sure are we?** (`sure`): as on a skill page.
- No level tabs and no reading on an item page.

**States.**
- No row has a sum: the rows are plain links, and the page's status is Theory.
- No `trade`: the button and its note are left out.
- Loading, failed, no script: as 4.2. The opened-out card is in the page and needs no script.

### 4.4 A name that is not worked out yet

**Purpose.** Say at once that this name is known but has no steps, and give somewhere to go.

**First glance lands on:** "is not worked out yet".

**One page, `name.html`, serves every name that is not worked out.** The slug after `#` says which (`name.html#arc`). Script reads it and fills the head, the state line and the wording card from two script files written when the site is made (`assets/names.js`, `assets/names-words.js`; each sets one global and loads with the page). Nothing is fetched after load. The tab's title follows the name.

Phone:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
| [All skills]                         |
| ◆ Arc                                |
| Skill. Spell, Lightning, Chaining    |
+--------------------------------------+
|//////////////////////////////////////|
|/ Arc is not worked out yet. So far  /|
|/ we have worked out five skills and /|
|/ two unique items.                  /|
|//////////////////////////////////////|
+--------------------------------------+
| (Arc's wording card, 2.6, full       |
|  width)                              |
+--------------------------------------+
| Worked out                           |
+--------------------------------------+
| ◆ Comet                              |
|   Skill. Spell, AoE, Cold            |
|   Adds up on paper                   |
| □ The Hallowed Monarch               |
|   Unique item. Lavish Crown          |
|   Theory                             |
| (five more rows)                     |
+--------------------------------------+
| See what people are playing on       |
| poe.ninja                            |
+--------------------------------------+
```

Desktop: the same, with the state panel and the card side by side (the card 360 px, at the right) and the worked-out list beneath, the full width.

**On it.**
- **Head**: the link back to its list; the mark; the name in `title` (a unique item's in `--unique-text`); its `kind` and `sub`. No status line: there is nothing here to be sure of.
- **The state panel** (2.15) with the glossary's line; its counts are read from the names list, never typed.
- **The wording card** (2.6), fixed in place, from the wordings (`assets/names-words.js`). If the name has no card there, it is left out and nothing else changes.
- **Worked out**: the same rows as on the home page.
- **One link out**, to poe.ninja (2.16).

**States.**
- Empty: this page is the empty state. Loading and failed cannot occur: both files load with the page.
- Another name is picked while on the page (from the search): the `#` changes and the page is refilled in place, scrolled to its top.
- The slug is a worked-out name: go to that name's own page, replacing this one so that Back is not trapped.
- No slug, or one that is no name: the line "There is no page at this address." in the state panel's place, no card, and the worked-out list.
- No script: the page cannot tell which name was asked for. It says so in one line (working label: "This page needs script to show a name. Every name is on the home page.") and lists what is worked out.

### 4.5 How we work it out

**Purpose.** Say how the numbers are made and what the three labels mean, so a doubter can check us.

**First glance lands on:** the three labels.

Phone:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
| How we work it out                   |
+--------------------------------------+
| How sure we are                      |
+--------------------------------------+
| Theory                               |
|   It follows from the game's         |
|   wording. There is no sum behind    |
|   it yet.                            |
| Adds up on paper                     |
|   Nobody has played it yet.          |
| Seen working in game                 |
|   A player did this in the game and  |
|   told us.                           |
+--------------------------------------+
| Where the numbers come from          |
+--------------------------------------+
| (up to five short parts, each a      |
|  first sentence in weight 600 and    |
|  one or two more)                    |
+--------------------------------------+
| What every sum rests on              |
+--------------------------------------+
| The boss                             |
|   50% Resistances                    |
| Critical hits                        |
|   13% of hits land double            |
| ...                                  |
+--------------------------------------+
| The sums are done with Path of       |
| Building                             |
| The source, free to reuse, on GitHub |
+--------------------------------------+
```

Desktop: the same panels in one column, 720 px wide at most and left-aligned to the content edge: the one reading page on the site. Its title is in `title`.

**On it.**
- **How sure we are**: the three labels, weakest first, each in `body` 600 with up to 120 characters of what it means. This part has the address every status label links to.
- **Where the numbers come from** and **What every sum rests on** (label and value rows): text from `writing.md`. Marked names work here too.
- **Links out**: Path of Building, the source on GitHub, poe.ninja, each as 2.16.

**States.** Static: no empty, loading or failed state. No script: unchanged.

### 4.6 Page not found

**Purpose.** Say there is no page here, and get the reader to a real one in one press.

**First glance lands on:** the one line, then the search box above it.

Phone:

```
+--------------------------------------+
| Why it works [ A skill, or an item ] |
+--------------------------------------+
| There is no page at this address.    |
+--------------------------------------+
| Worked out                           |
+--------------------------------------+
| (the same rows as on the home page)  |
+--------------------------------------+
| [All skills]   [All unique items]    |
+--------------------------------------+
```

Desktop: the same panels in one column, 720 px wide at most.

**On it.**
- The top bar, as everywhere.
- One line saying what happened, `body` 500.
- The worked-out list, and links to the lists on the home page.

**States.** None of its own. There is no guess at what was meant ("Did you mean" was cut in the plan review): the reader searches, or picks from the lists. No script: unchanged, but for the search box (2.1).

---

### Builds (added 28 December 2026)

- `builds.html`: two lists, "Played before 1.0 too" and "Popular now", most played first in each. Reached from the bar, the foot and the home page.
- `build-<slug>.html`: what you need, the skills with their shares, our steps where a skill is worked out, the ascendancy's passives, a unique item if there is one, whether it was played before 1.0, and what isn't worked out. Every name opens the game's own words.

## 5. Tasks

**1. "My skill feels weak. What do I do next, and what does it add?"** (Success check 2)
1. Home page: type the skill's name, or press its row. Sees the skill page.
2. Skill page: the steps are the first thing shown. Reads down to the first step not yet done. Its row gives what it adds and the damage after it.
3. Presses the row. Sees why, what it costs, the game's own words and the sum.
4. Presses "I have this" for steps already done; the next one is then marked.
5. Back: press the row again to close it, or the browser's Back, which goes to the home page.
- The name is not found: the "nothing found" line; pick from the lists.
- The name is not worked out: its page says so (4.4) and lists what is.
- Presses from the home page to the answer: two (the row, the step). The path used most is the shortest.

**2. "Is that number real?"** (Success check 1)
1. Skill page: press any step. The sum is open, with its status, date and game version under it.
2. Keys the first link into a calculator, then each next link, checking the running total after each. The last step gives the result shown.
3. Or keys the one-line form, with its brackets.
- A step has no sum: 2.15 says what is missing.

**3. "Is my skill or item on here at all?"** (Success check 3)
1. Any page: type part of the name in the box at the top.
2. Sees it listed as "Worked out" or "Not worked out yet". Presses it.
3. Sees a worked-out page, or the "not worked out yet" page.
- Mistyped: the "nothing found" line, which says to search by the game's own name.

**4. "I just found a unique item. Keep or sell?"**
1. Home page: type its name. Press its row.
2. Item page: the verdict is the first panel.
3. For its price: "Find it on the trade site" opens the official trade site in a new tab, with the search filled in. Back: close that tab.
4. To use it: "Skills to use it with"; open a row for its sum, or go to the skill's page.

**5. "Where do I get that piece of gear?"**
1. Skill page: "What you wear", or the trade link in the weapon step.
2. Press the slot's link. The trade site opens in a new tab, searched for this level.
- No search for a slot: there is no link.

**6. "I did the step. Tell them."**
1. In the open step: "I played this".
2. Sees the report (the skill, the step, the level, the game version) and picks "It worked" or "It didn't work".
3. With an account, or willing to make a free one: "Report on GitHub (free account)". GitHub opens in a new tab with a new issue filled in, and the reader sends it there. Back on the page the word "Opened" is under the button.
4. Without one: "Copy this report". The word "Copied" is under the button.
- The page never says a report was sent: it cannot know. It says a person reads each report before a label changes.
- Changed their mind: press "I played this" again, or leave. Nothing was sent.
- The level is wrong: change the level tab; the report follows it.

---

## 6. Working labels, and the room each has

For the writer. Redone after the plan review of 27 December 2026. Wherever `glossary.md` (as read that day) has a name for a thing, the sketches now use it, and only what is listed below is still a working label. Counts include spaces.

**Swapped for the glossary's names in this pass.** A missing price reads "not worked out yet" (was "price not fetched"). The kinds beside a search result are the glossary's "Skill" and "Unique item". The tree's legend uses the glossary's "Solid path: what you have by the step you are on. Dotted: still to come." The short names and details of the sum's links now come from the data, which follows the glossary's short names ("Hit", "Increases", "Multipliers", "Boss resists", "[Type] on top", "Critical hits", "Cast time").

**Gone, with the thing each named.** The search's two lines for waiting and failing; "All support gems"; the tree's two lines for waiting and failing; "Close to what you asked for"; "Never mind"; the two answers that ended "tell us on GitHub"; "You need", "You have" and the other figure labels in Staying alive.

**Decided in the plan review and not yet in `glossary.md`** (used as written; the writer adds them): "Report on GitHub (free account)", "Copy this report", "Opened", "Copied".

**Still working labels:**

| Where | Working label | Room |
| --- | --- | --- |
| Search, results foot | All 23, on the home page | 30 |
| Search, clear | Clear | 8 |
| Home page, opening line | Start from one skill, or one item you found... | 140 |
| Home page, match line | (how many names match) | 40 |
| Home page, worked-out columns | name, kind, status | 16 each |
| Level tabs, no script | Level 65; Level 52; Level 41 (the headings the levels follow one another under) | 10 each |
| Steps, columns | #, step, kind and costs (adds, damage, Mana lasts are the glossary's) | 16 each |
| Steps, totals and second group | All 11 steps; If you can afford it | 14; 24 |
| Steps, what the numbers are for | These numbers are for (then the data's line); Prices: (then source, date, league) | 24; 10 |
| Steps, a done row | Done. | 6 |
| Open step, passives on the way | On the way | 12 |
| The sum, a lit link | this step: was ×1.00; and a word for a change against you | 22; 8 |
| The sum, result's second line | was 838 before this step | 30 |
| The sum, how to check | Key one link at a time and check it against the number under each link. | 90 |
| Wording card, no lines | (we do not hold this one's wording) | 40 |
| Wording card, link to its page | (go to this name's page) | 24 |
| Floating card | Close | 8 |
| Tree | Step before; Step after; On this step; 27 points in all; Filled: this step. | 12; 12; 14; 20; 20 |
| What you wear, columns | slot, look for (adds is the glossary's) | 10 each |
| Staying alive | at level 65; Aim for; Against; How these are made | 12; 10; 10; 22 |
| Status, out of date | The game has changed since. These sums are being redone. | 70 |
| I played this | Your report; (the report: skill, step, level, game version); A person reads each report before a label changes. Nothing is sent from this page. | 14; 80; 100 |
| Reading | After step 7 of 12; Before step 1; nothing; never runs out | 20; 14; 8; 16 |
| Skill page, rail | On this page | 14 |
| Item page | (the verdict); (its reason); (each meaning); (each reason in "Skills to use it with") | 160; 200; 200; 80 |
| How sure are we? | (the text) | 600 |
| How we work it out | How sure we are; Where the numbers come from; What every sum rests on; (each label's meaning) | 30 each; 120 |
| A name not worked out yet, no script | This page needs script to show a name. Every name is on the home page. | 80 |
| Page not found | There is no page at this address. | 40 |
| Page foot | The source, free to reuse, on GitHub | 40 |

Room for the glossary's own terms, where a layout limits them:

| Term | Room |
| --- | --- |
| A step's short line ("Passive. 8 points") | 34 on one desktop line; wraps on phone |
| adds ("+62%", "next Comet ×2") | 14 |
| A step's name | no limit: it wraps |
| Our one line under a page's name | 90 |
| Our reason in an open step | 320 |
| Costs; The catch | 120 each |
| Short names in the sum ("Boss resists", "Chaos on top") | 14; two words at most |
| A link's detail in the sum | 60 |
| The sum note | 240 |
| A symptom in "If yours isn't working"; its answer | 60; 300 |
| The status line | 80 |
| The empty search line | 110 |
| The not worked out line | 110 |
| A trade link | 42 |

---

## 7. Checked, not checked, and where the files differ

**Checked for this file (27 December 2026):**
- The concept drawing was opened in a browser at 1280 and 390 px and every page read.
- The eleven reference screenshots were looked at, for layout only.
- Contrast of every pair in 1.2: worked out by script from the hex values.
- Font licences (OFL 1.1), digit widths, the `lnum` feature and which signs each font holds: read from the font files.
- The sum (2.5) and the wording card (2.6) were built once as a rough page with the real fonts and looked at, at 1280 and 360 px, with the drawing's figures and with ten links and a seven-figure result. No sideways scrolling at 360. Faults that showed, and are fixed in the sizes above: 84 px cells were too narrow; a seven-figure result ran into its name on phone; a triangle character fell back to another font (no such characters are used now). That rough build had capital-letter labels and a gradient band, which this file no longer has. It was not rebuilt afterwards.
- The two ways of keying step 7's sum: 1,355 with brackets or link by link; 2,116 without.
- Plan-review pass: the fields named in 2.3 to 2.5 and 2.11, and the figures in 2.11, were read from `data/pages/comet.json`; the names list was counted (796: 290 skills, 506 unique items; one worked out on that day). Nothing was rebuilt or looked at in a browser in this pass.

**Not checked:**
- Nothing here was seen on a real phone, or used by a person with a screen reader.
- Whether the padded tap area of a marked name in a sentence (2.7) feels right under a thumb.
- Two-finger moving of the tree on a phone.
- Every sketch other than 2.5 and 2.6 is drawn, not built.
- The game colours are our own hues; whether they read as the game's to a player is the owner's eye to settle.
- 44 px as the tap size is the brief's figure; `research.md` was not read for the platforms' current numbers.
- Nothing can yet say whether a damage figure is enough ("a scale for the damage number" in `status.md`). The bar in the steps shows only each step's share of this page's own last step.

**Settled by the plan review** (27 December 2026): the sum's running totals, old values and one-line form (`links[]`, `oneLine`); optional steps and the totals row (`optional`, `totals`); what the search holds (skills and unique items only); where reports go (a GitHub issue).

**Where this file and the others still differ:**

| With | What differs | What this file does |
| --- | --- | --- |
| `build-plan.md`, Staying alive | `alive` has two targets and three tapes, and nothing joins a tape to its target. | Lists the tapes after both targets (2.11). Asks for `targets[].sums`; with it, each target opens its own tapes. |
| `build-plan.md`, `names.json` | A worked name has no status. | Asks for it (2.12): the home page and the search show it. Without it, the status beside a worked-out name is left out there. |
| `build-plan.md`, What you wear | The contract now has `byLevel: "weapon"` and `gearTrade`; 2.9 was written against `byLevel: true`. | Not in the plan review's list, so 2.9 is unchanged: the contract wins. |
| `glossary.md`, search kinds | It lists "Skill, Support gem, Unique item" as the kinds beside a found name; the names list holds no support gems. | Shows "Skill" or "Unique item" only (2.1). |
| `glossary.md`, sum note | In words, the note reads as one run of operations; on a calculator that multiplies before it adds, that gives 2,116 for step 7, not 1,355. | Keeps the note, and puts the sum in figures with brackets above it (2.5). |
| `glossary.md`, "I played this" | "Sends us a report"; the page cannot know that one was sent. It has no row for the plan review's four labels. | Draws two buttons and two words (2.14), and lists the labels in section 6. |
| `glossary.md`, not worked out line | It types "five skills and two unique items". | Reads the counts from the names list (4.4). |