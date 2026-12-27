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

Written from the real files on 27 December 2026, after the plan review. `tools/make-pages.py` is the only writer.
The site reads these and never works out a game number, a price or a trade address of its own. Where this section
and `screens.md` disagree, this section wins (the list of differences is under "Plan review" below).

### `data/names.json`

`{made, gameVersion, league, words: "names-words.json", names: [...]}`. 797 names: the 290 skills a player can
pick as a gem and the 507 unique items. Support gems are not names of their own (they appear on the pages that
use them). Each name: `{name, kind: "Skill" | "Unique item", slug, worked, type, sub}`. `type` is `fire`, `cold`,
`lightning`, `chaos`, `physical` or null (the colour of its mark); `sub` is the skill's tags or the item's base.
Worked names sort first. Counts shown on Home come from this file, never typed.

### `data/names-words.json`

`{slug: card}` for every name: the wording card shown on "not worked out yet". About 300 KB, so it is loaded
only where it is needed.

### A wording card (the game's own words, never ours)

`{name, kind, sub, req?, lines: [...]}`. `kind` is what the piece is ("Skill", "Support gem", "Notable passive",
"Unique item", "Game term"...). Lines are verbatim: never reworded, never trimmed. Every page carries its own
cards in `words` (`{name: card}`).

In our text a marked name is written `{w:Name}` or `{w:Name|the words shown}`. The site turns each into a
button that opens the card `words[Name]`. A mark with no card becomes plain text.

### `data/pages/<slug>.json`, a skill page

Top level:

| Field | What it is |
| --- | --- |
| `slug, kind: "skill", name, class, lead, use` | `use` is `"cast"` or `"attack"`: use it for "one cast" / "one attack" |
| `mark` | `{shape: "gem", type}` |
| `status` | `{label: "theory" \| "paper" \| "seen", workedOn, gameVersion, review: "full" \| "light", note}`. The page's label is the label of its sums. A weaker step is listed in `except`. `review: "light"` must be said on the page (`note` has the sentence). |
| `levels` | `[41, 52, 65]`; the first tab shown is the highest |
| `steps[]` | `{n, id, kind: "partner" \| "weapon" \| "support" \| "passive", name, card, type, status, optional, treeStep}`. `id` is the anchor (`#step-<n>` is fine too). `optional` steps are drawn apart, after the others. `treeStep` indexes `tree.steps`. |
| `sockets[]` | "What you end up with": `{skill, type, supports: [{name, note}], note}` |
| `gear[]` | "What you wear": `{slot, label, text, sub, gain, card, trade, byLevel}`. `byLevel: "weapon"` means take text and link from `byLevel[L].weapon`; a slot named in `byLevel[L].gearTrade` takes its link from there. |
| `gearNote, plays: {steps: [{name, card, mark, text}], note}` | "How it plays" |
| `tree` | see below; null if the page has no passives |
| `words` | the cards this page needs |
| `league, prices: {source, date, league}, pob: {commit, date}, counts` | `counts` finishes the sentence "These numbers count ..." |
| `byLevel` | one entry per level, below |

`byLevel[L]`:

| Field | What it is |
| --- | --- |
| `gemLevel, gemLevelEnd, mana, life, assumes` | `assumes` is the line under the steps table ("level 65, a boss with 50% Resistances") |
| `facts[]` | `[label, text]` pairs for the head of the page, already filled with this level's numbers |
| `rows[]` | one per step, same order as `steps` |
| `totals` | `{points, ex, dps, exBeforeOptional, dpsBeforeOptional}` |
| `weapon` | `{lines[], base, trade: {label, url}}` |
| `gearTrade` | `{slot: {label, url}}` |
| `alive` | Staying alive, below |
| `fixes[]` | "If yours isn't working": `{symptom, fix, step}` |
| `sure[]` | paragraphs for "How sure this is" |

A row: `{dps, adds, bare, time, cost, lasts, points, ex, short, costs, why, catch, note, get, onTheWay, life,
res, hitChance, sum}`.

- `dps` is damage a second after this step; `adds` is the text for the "adds" column ("+62%", "Mana ×2",
  "next Comet ×2"); `bare` is true while the row is the skill with nothing helping it.
- `lasts` is seconds of use before Mana runs out; `-1` means it never runs out.
- `short` is the few words for the table row ("8 points", "Fourth socket, about 2 Exalted"). `costs` is the
  sentence under "Costs"; `catch` under "The catch" (null: leave the heading out); `why` is why it helps;
  `note` is a smaller aside; `get` says where to find it.
- `onTheWay` is `[{name, count, notable}]`: the passives taken on the way to this one (null when none).
- `sum` is null only for a step that changes no number (a partner skill, or a weapon step drawn as the start).

`sum`, for the tape (`screens.md` 2.5). **The page reads only these:** `result`, `before` (the row before; null
on the first), `status`, `oneLine`, and `links[]`: `{key, label, sign: "start" | "×" | "+" | "÷", value, shown,
detail, total, changed, was, better}`. `shown` is the figure as printed; `total` is the running total after the
link; on a changed link `was` is the figure before this step and `better` says which way it moved. The other
fields in `sum` (`types`, `crit`, `rate`, `other`, `check`, `hitLabel`...) are the workings the links were made
from: the tests may read them, the page does not.

`alive`: `{bossHit, resNow, resTarget, lifeNow, lifeTarget, hitsNow, hitsAtTarget, targets[], sums[], lines[]}`.
`targets[]` are the two things to aim for: `{label, target, against, why, status}`. `sums[]` are their tapes:
`{label, links, oneLine, result, status, note}` (same link shape; none is ever "changed"). `lines[]` is the
plain-text fallback.

`tree`: `{kinds[], box: [x, y, width, height], start, nodes, edges, steps}`. `box` is the picture's own
coordinate box (use it as the SVG viewBox). A node is `[x, y, kind index, name, lines[]]`. An edge is
`[from index, to index, arc]`: `arc` 0 is a straight line; otherwise draw a circular arc of radius `|arc|`
between the two nodes, the short way round, clockwise on screen when `arc` is positive (SVG:
`A r r 0 0 1 x y`) and anticlockwise when negative (`A r r 0 0 0 x y`). `steps[]` is
`{step, name, path: [node indexes]}`: the points a passive step takes, starting on the named passive and running back to where the last step ended (as the data is; the site reads a path in either order).

### `data/pages/<slug>.json`, an item page

`{slug, kind: "item", name, mark: {shape: "item"}, base, req, status, lead, lines: [{text, means, read}],
verdict: {keep, text}, with: [{name, slug, worked, gain, text}], waste: [{name, text}], build: [{text}],
trade: {label, url}, sums: [...], words, league, pob}`. `lines[].read` is false where Path of Building does not
count that line: say so beside it. `sums[]` uses the same tape shape as a step.

### Added after the first contract (27 December 2026, 18:30 UTC)

- `status.except`: `[{n, label}]`, the steps whose label is weaker than the page's. Print it with the status line
  ("Adds up on paper. Step 1 is Theory.").
- `alive.targets[].sums`: indexes into `alive.sums`, so each target opens its own tapes.
- `sockets[].plain`: true where the "skill" is a plain phrase, not a game name (no mark, no card).
- A worked name in `names.json` also carries `status`, `lead` and `class`.
- An item page, as built: `{slug, kind: "item", name, base, slot, req, mark, lead, status, facts[[label, text]],
  card, lines[{text, means, read}], verdict{keep, text}, paras[{heading, status, text[]}], sums[{label, status,
  result, before, adds, links, oneLine}], with[{name, slug, worked, text, gain, card, type}], withNote,
  waste[same shape], build[], trade{label, url}, sure[], words, league, pob}`. `with` and `waste` entries link
  to `<slug>.html` when `worked`, else to `name.html#<slug of the name>` when the name is in `names.json`,
  else they are plain text.
- Seven pages exist: `comet`, `lightning-arrow`, `ice-strike`, `lightning-spear`, `boneshatter` (skills) and
  `doedres-tenure`, `the-hallowed-monarch` (items). The four new skills are attacks: their tapes carry a
  "Chance to hit" link, Boneshatter's a "Not explained" link, and their first step is the weapon (`adds`: "the start").

### Added in Polish (27 December 2026, about 20:40 UTC), after the first-time player's read

- **After the review (27 December 2026, about 21:00 UTC).**
  - A damage figure under 100 carries one decimal (28.6, 42.0, 98.6); from 100 up it is whole. This holds for `rows[].dps`, a sum's `result` and `before`, every link's `total`, `totals.dps` and an item's sums. The site shows a figure under 100 with one decimal, always. "adds" is worked from the two figures as shown.
  - A sum's running totals (`links[].total`) are keyed from the figures shown, as a reader would key them. `sum.keyed` is where that keying ends. The page maker lists any sum whose `keyed` misses its `result` by more than 1 in 100; today none does.
  - A name's wording card is taken from that thing's own record, not looked up by name (Briarpatch the boots and Briarpatch the skill share a name). Unique items that share a name carry their base in the slug: `grand-spectrum-ruby`, `grand-spectrum-emerald`, `grand-spectrum-sapphire`. The page maker stops if a card's kind or base differs from its name's.
- `data/names.json` gains a top-level `also`: support gems and named passives that are a step on a worked page and are not among `names`. Each is `{name, kind ("Support gem" | "Notable passive" | "Keystone passive"), slug, usedOn}`. They are not counted in the 796. Their wording card is in `names-words.json` under `slug`, so `name.html#<slug>` can show it.
- A name in `names` that is not worked may carry `usedOn`. In both places `usedOn` is a list of `{slug, name, step, optional}` (a step on that page) or `{slug, name, step: null, gear}` (in that page's "What you wear", `gear` being the slot's label).
- A skill page's `byLevel[L].rows[i].short` may now carry a figure (Comet's step 1: "Partner skill. With it, 197").
- `content/<slug>.json` may name `alt`, a second run of the same steps (`comet-fire`): the page maker fills `{alt.rN}` (damage after step N in that run) and `{alt.xN}` (how many times the plain figure) into sentences. Nothing of it reaches the page file but those sentences.
- A gear line may name `gainJob` in `content/`: its `gain` is then worked out from that item's own sums, so the item's page and the skill's page show one figure.

### Trade links

Every link is finished in the data: `{label, url}`. The site prints it as a link that opens in a new tab with
`rel="noopener noreferrer"`, and never fetches it. The packing (the search as JSON, gzipped, base64 with `-` and
`_`) lives in `tools/make-pages.py` only.

## Plan review, 27 December 2026: what was decided

One round; critiques from the product lead and a builder. Each is in the decision log in `status.md`. The ones
that change what is built, and that override `screens.md` until its owner has folded them in:

1. **A flat site that opens from a folder.** No `fetch`. `site/build.js` writes `assets/names.js` and
   `assets/names-words.js` (each sets one global) and draws each tree into its page as SVG. One page serves
   every name that is not worked out: `name.html#<slug>` (script reads the slug; without script the page says
   so and lists what is worked out). Fewer than 250 files in all.
2. **Level tabs.** A skill page prints all three levels; script shows one. The address carries it
   (`comet.html?level=52#step-7`). Without script the three levels follow one another under their own headings.
   The level is not remembered between visits.
3. **"I played this" cannot know whether a report was sent.** Two buttons: "Report on GitHub (free account)",
   which opens a ready-filled new issue in a new tab, and "Copy this report". The only states are "Opened"
   and "Copied". No "Sent", no "It didn't send". The page says a person reads each report before a label changes.
4. **Prices carry their source and date** (`prices`), from the price file Rook publishes. No price is typed.
5. **Staying alive** opens to its sums (`alive.sums`); the line that rests on the campaign's penalty is labelled
   theory.
6. **Kept, against the product lead's cut list:** "How it plays" and "If yours isn't working". Both were in the
   drawing the owner accepted, and the second answers the visitor he described (arriving frustrated with a
   build that failed). **Cut:** "Did you mean" on the not-found page; remembering the level.
7. **Checks added:** every row's links, multiplied through, land within 1 in 100 of `result`; no link inside
   the site starts with `/`; nothing is requested from another host on load.

## Pieces and build order

1. **Riskiest part first: do the sums hold for skills that are not Comet?** Test: run `tools/sums/road.lua` on a
   bow attack and a melee attack and see whether hit × increases × multipliers × resist × critical hits × chance
   to hit ÷ time gives Path of Building's own number. **Result, 27 December 2026: passed** for Lightning Arrow,
   Ice Strike and Lightning Spear (the product equals the calculator's number, leftover ×1.00) and for Comet at
   all three levels (12 steps each, matching the drawing's figures). Boneshatter leaves up to ×1.02 unexplained:
   its page shows that as a line of its own. Fallback if a later skill fails: show the calculator's number with
   the parts we can name and a plain "not explained" line; never a made-up factor.
2. Data builder: `tools/sums/run.sh` and `tools/make-pages.py` write `data/pages/*.json` to the contract. (Comet
   done; the other four skills and the two items follow while the site is built.)
3. Site builder, thin version first, in this order: `site/build.js` and the tokens; the steps table at level 65;
   the open step with its tape and the wording card; level tabs; the readout; the other panels of the skill
   page (sockets, gear, tree as a still picture with the step's points lit, how it plays, staying alive, if
   yours isn't working, how sure); Home with search; `name.html`. **First playable** is this much for Comet,
   opened in a browser from the folder.
4. Then: the item page, "I played this", "How we work it out", `404.html`, tree pan and zoom, the other pages
   as their data lands.
5. Polish: tester, reviewer, first-time player, fixes, release guide, private preview.

If time runs short, cut in this order: tree pan and zoom; levels 41 and 52 on the four lightly reviewed skills;
The Hallowed Monarch page.

## Checks before anything is called done

- `node --test site/test/` passes, including: every row's links multiply through to `result` within 1 in 100. The rule is for the figures a visitor reads (`shown`), which is the harder test: keyed through from the shown figures, a sum passes when it lands within 1 in 100 of `result`, or within one point of it where the result is small (Boneshatter at level 41: the shown figures come to 28.62 and the page says 29). The page maker shows a factor to three decimals only where two would throw the sum off. Amended 27 December 2026 after the first run of the test: 205 of 205 sums pass.
- Each worked page opens at 360, 390 and 1280 wide with no script error and no sideways scrolling.
- No request leaves a page except when the visitor presses a link.
- No link inside the site starts with `/` (except in `404.html`).
- Every number on a page is a field of the data file, shown as the glossary says.
- The site works opened from a folder (no server) and holds fewer than 250 files.

## Not decided here

- How Life and Resistance targets are reached slot by slot (version one states the target and its sum only).
- Who checks an "I played this" report before a label changes. Until decided: only the owner's own play.
- The public address: GitHub's free hosting stays off until the owner switches it on.
