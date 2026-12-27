# Build plan

Owner: the producer, covering for the architect (not staffed). Written in Design, 27 December 2026.
Read `concept.md`, `feel-guide.md`, `glossary.md`, `screens.md` and `research.md` with this.

## What is built

A website of ready-made pages. Nothing runs on a server. A script turns data files into the pages; the owner
switches on GitHub's free hosting when he wants it public.

## Tech, and why

| Choice | Why |
| --- | --- |
| Plain HTML, CSS and JavaScript, no framework | The pages are documents with a little behaviour. Nothing to install, nothing to keep up to date. |
| One Node script makes the pages (`site/build.js`), no packages needed to run it | Node is on every machine that will touch this. Checked here: Node runs. |
| The finished site is written to `docs/` on `main`, with an empty `docs/.nojekyll` | GitHub's free hosting can serve that folder as it stands (`research.md`, hosting). |
| Every link inside the site is relative (`comet.html`, `assets/site.css`) | The site will sit under `/why-it-works/`. Only `404.html` needs full paths. |
| Fonts are files in the repository (`site/static/fonts/`), with their licence files | No request leaves the visitor's browser except the links they press. |
| Tests: Node's own test runner (`node --test`) and Playwright for the pages | Both are already here. Playwright: `require('playwright')`, `chromium.launch()` with no options. Never run "playwright install". |
| Numbers: Path of Building run without its window (`tools/sums/`) | The promise is "every number is a Path of Building sum". See `tools/README.md`. |

Nothing here costs money. Nothing is installed on a visitor's machine.

## Folders and who owns them

| Path | What | Owner |
| --- | --- | --- |
| `tools/` | Scripts that run Path of Building and write `data/` | data builder (the producer) |
| `content/` | The words and choices for each worked page, written by hand: one JSON file a page | data builder |
| `data/` | What the site is made from: `pages/*.json`, `names.json`, `sums/*.json`, `tree.json`. Made by `tools/`, never edited by hand | data builder |
| `site/build.js`, `site/templates/`, `site/static/` (CSS, JavaScript, fonts) | The page maker and everything a page looks like and does | site builder |
| `site/test/` | Tests of the page maker and the pages | site builder |
| `docs/` | The finished site. Made by `node site/build.js`. Never edited by hand | site builder (through the script) |
| `.github/ISSUE_TEMPLATE/played.yml` | The form behind "I played this" | site builder |

One rule between the two builders: **the site builder reads only `data/pages/*.json` and `data/names.json`.**
It never computes a game number. If a page needs a number the data does not hold, it asks for a field.

## The data contract

### `data/names.json`

```
{ "made": "2026-12-27", "gameVersion": "1.0.1",
  "names": [ { "name": "Comet", "kind": "Skill" | "Support gem" | "Unique item",
               "slug": "comet", "worked": true | false,
               "type": "cold" | "fire" | "lightning" | "chaos" | "physical" | null,   // colour of its mark
               "sub": "Spell, AoE, Cold" } ] ,                                       // the game's own tag line or base type
  "words": "names-words.json" }
```

`data/names-words.json` maps a slug to a wording card (form below) for every name, worked or not, so the page of
a name that is not worked out yet can still show the game's own words. It is large: load it only when needed.

### A wording card (the game's own words, never ours)

```
{ "name": "Breath of Ice", "kind": "Notable passive" | "Skill" | "Support gem" | "Unique item" | "Passive" | "Keystone",
  "sub": "Requires Level 41" | "Stitched Gloves" | null,       // the line under the name, as the game has it
  "lines": [ "15% increased Cold Damage", "Damage Penetrates 15% Cold Resistance" ],
  "groups": [ { "head": "Explosion", "lines": [ ... ] } ],        // only where the game splits its text into parts
  "flavour": "..." | null }
```

### `data/pages/<slug>.json`, a skill page

```
{ "slug": "comet", "kind": "skill", "name": "Comet", "class": "Sorceress",
  "mark": { "shape": "gem", "type": "cold" },
  "lead": "Call a mass of ice down from the sky.",                 // our one line
  "status": { "label": "paper" | "theory" | "seen", "workedOn": "2026-12-27", "gameVersion": "1.0.1",
              "review": "full" | "light",                           // light: less hand checking, the page says so
              "note": "..." },
  "facts": [ [ "Kind", "Cold spell that hits an area." ], ... ],   // label, our sentence; may hold {w:"Name"} marks, see Marks
  "levels": [ 41, 52, 65 ],
  "weaponWord": "staff",
  "steps": [ { "n": 1, "id": "living-bomb", "kind": "partner" | "weapon" | "support" | "passive",
               "name": "Living Bomb", "short": "Partner skill, from level 22",
               "status": "theory" | "paper",
               "why": "...", "catch": "..." | null, "get": "..." | null,
               "card": "Living Bomb" | null,                         // key into "words"
               "treeStep": 0 | null } ],                            // index into tree.steps, passives only
  "byLevel": { "41": {
      "gemLevel": 11,
      "weapon": { "lines": [ "+2 to Level of all Cold Spell Skills", "44% more Spell Damage", "19% increased Cast Speed" ],
                  "trade": { "label": "Find a staff like this on the trade site", "query": { ... } } },
      "rows": [ {                                                   // one for each step, same order
          "dps": 62, "adds": "+41%" | "next Comet ×2" | null,
          "time": 2.4, "cost": 67, "lasts": 53,                     // seconds a use, Mana a use, seconds until Mana runs out (-1: never)
          "points": 0, "ex": 0, "costs": "7 passive points" | null,
          "life": 1072, "res": -57,
          "sum": { ...see The sum... } | null } ],
      "alive": { ...see Staying alive... },
      "why": { "living-bomb": "text for this level" }               // optional per-level wording that replaces a step's why/catch/get
  } },
  "sockets": [ { "skill": "Comet", "type": "cold", "supports": [ { "name": "Elemental Penetration", "note": "step 3" } ] } ],
  "gear": [ { "slot": "weapon", "label": "Weapon", "text": "Staff with +2 to Cold spells", "sub": "...", "gain": "+34%" | null,
              "card": "Doedre's Tenure" | null, "trade": { "label": "...", "query": { ... } } | null,
              "byLevel": true } ],                                  // true: take the trade query from byLevel[..].weapon or gearTrade
  "plays": { "steps": [ { "name": "Living Bomb", "mark": { "shape": "gem", "type": "fire" }, "text": "..." } ], "note": "..." },
  "fixes": [ { "symptom": "You run out of Mana", "fix": "...", "step": 11 | null } ],
  "sure": [ "paragraph", "paragraph" ],                             // How sure are we?
  "tree": { "start": { "id": 123, "label": "Where a Sorceress starts" },
            "steps": [ { "step": 7, "name": "Elemental Force", "path": [ ids in the order taken ] } ],
            "nodes": [ { "id": 1, "x": 0, "y": 0, "t": "Normal" | "Notable" | "Keystone" | "Socket" | "ClassStart" | "AscendClassStart",
                         "n": "name", "sd": [ "the game's lines" ], "l": [ linked ids ] } ] },   // only the part of the tree near the path
  "words": { "Living Bomb": { wording card }, ... },               // every name the page marks
  "league": "Conquerors of Wraeclast" }
```

**Marks.** Any sentence of ours may hold `{w:Name}` or `{w:Name|shown text}`. It marks a name whose wording card
opens on a press. `Name` is a key in the page's `words`.

**The sum** (one for each row that has a number):

```
{ "result": 1040,                         // the calculator's own figure: the page shows this, never its own arithmetic
  "use": "cast" | "attack",
  "hitLabel": "Comet at level 11 hits for",
  "types": [ { "type": "Cold", "lo": 289, "hi": 433,              // the skill's hit of this type before anything
               "inc": 1.6, "incPct": 60, "incParts": [ { "name": "Breath of Ice", "value": 15 } ],
               "more": 1.87, "moreParts": [ { "name": "your staff", "value": 1.44 }, { "name": "Concentrated Area", "value": 1.3 } ],
               "resist": { "mult": 1.0, "enemy": 50, "pen": 57, "words": "none of it", "note": "57 penetration against 50%" },
               "avg": 1082,                                        // what one hit of this type does after all of the above
               "simple": true } ],                                 // false: the lines do not multiply out to avg; show avg and say so
  "crit": { "chance": 13, "mult": 2, "effect": 1.13 },
  "hitChance": 100,                                                // attacks can miss; 100 for spells
  "time": 2.02, "rate": 0.495,
  "other": 1.0,                                                    // what is left unexplained; show a line when it is not 1
  "changed": [ "Cold.more", "time" ],                              // the lines this step changed: light them
  "status": "paper" }
```

The chain a page shows is: hit, increases, multipliers, what the boss resists (once for each damage type), added
together, times critical hits, times chance to hit, divided by the time one use takes. `result` is always the
calculator's number. If a visitor's own arithmetic lands a few points off, the note under the sum says why.

**Staying alive** (one for each level):

```
{ "bossHit": 979, "bossHitFrom": "monster damage at level 65 (435) × 1.5 × 0.91",   // Path of Building's stand-in
  "resNow": -57, "resTarget": 75, "resNeed": 132,
  "takesNow": 1538, "takesAtTarget": 245,
  "lifeNow": 1810, "lifeTarget": 1958, "lifeTargetFrom": "twice the boss's hit: a judgement, not a rule of the game",
  "penalty": { "value": -60, "status": "theory", "note": "..." },
  "status": "paper", "lines": [ "sentence", "sentence" ] }
```

### `data/pages/<slug>.json`, an item page

```
{ "slug": "the-hallowed-monarch", "kind": "item", "name": "The Hallowed Monarch", "base": "...",
  "mark": { "shape": "item" }, "lead": "...", "status": { ... },
  "card": "The Hallowed Monarch",
  "lines": [ { "game": "the game's line", "means": "our sentence" } ],       // What it says, and what that means
  "verdict": { "say": "Keep it" | "Sell it" | sentence, "why": "..." },
  "useWith": [ { "name": "Comet", "slug": "comet" | null, "worked": true, "gain": "+34%" | null, "why": "...", "sum": { ... } | null } ],
  "wastes": [ { "name": "...", "why": "..." } ],
  "around": [ "sentence" ],
  "trade": { "label": "Find it on the trade site", "query": { ... } },
  "sure": [ "paragraph" ], "words": { ... }, "league": "..." }
```

### Trade links

`query` is the trade site's own search object. The page maker packs it when it makes the page (gzip, then
base64 with `-` and `_`, no padding) into `https://www.pathofexile.com/trade2/search/poe2/<league>/<packed>`,
the form the owner pressed and saw working in the concept drawing (`concept/drawing/f_defs.js` has the packing
code). No page ever calls the trade site: it is a link the visitor presses.

## Pieces and build order

1. **Riskiest part first: do the sums hold for skills that are not Comet?** Test: run `tools/sums/road.lua` on a
   bow attack and a melee attack and see whether hit × increases × multipliers × resist × critical hits × chance
   to hit ÷ time gives Path of Building's own number. **Result, 27 December 2026: passed** for Lightning Arrow,
   Ice Strike and Lightning Spear (the product equals the calculator's number, leftover ×1.00) and for Comet at
   all three levels (12 steps each, matching the drawing's figures). Boneshatter leaves ×1.02 unexplained: its
   page shows that line. Fallback if a later skill fails: show the calculator's number with the parts we can
   name and a plain "the rest is not broken down" line; never a made-up factor.
2. Data builder: `tools/sums/run.sh` and `tools/make-pages.py` write `data/pages/comet.json` to the contract.
3. Site builder: page maker, shared CSS and JavaScript, the Comet page, home with search, the "not worked out
   yet" page, "How we work it out", `404.html`. **First playable** is this much, opened in a browser.
4. Data builder: the other four skills and the two items. Site builder: item page, "I played this", staying alive.
5. Polish: reviewer, first-time player, fixes, release guide, private preview.

## Checks before anything is called done

- `node --test site/test/` passes.
- Each worked page opens at 360, 390 and 1280 wide with no script error and no sideways scrolling.
- No request leaves a page except when the visitor presses a link.
- No link inside the site starts with `/` (except in `404.html`).
- Every number on a page is a field of the data file, shown as the glossary says.

## Not decided here

- How Life and Resistance targets are reached slot by slot (version one states the target and its sum only).
- Who checks an "I played this" report before a label changes. Until decided: only the owner's own play.
