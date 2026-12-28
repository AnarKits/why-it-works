# Writing

Owner: writer. Started in Full build, 27 December 2026. Read `feel-guide.md` for the voice and `glossary.md` for the fixed names. This file holds the site's own fixed text: everything a visitor reads that is not a label in the glossary, not the game's wording, and not a sentence in `content/` or written by `tools/make-pages.py`.

How to read it:

- Sections run in the order a newcomer meets them. There is no store page: the home page's first lines do that job.
- **Text** is final and ready to paste, unless the row says `PLACEHOLDER` or `GAP`. Search for those two words to find what is not settled.
- Square brackets are slots the site fills from the data: `[n]`, `[Name]`, `[date]`. No count, date, version or price is typed.
- **Limit** counts characters with spaces, from `screens.md` section 6. "assumed" means no file gave one and the line was kept short on my own judgement. A slot is counted at the longest value it holds today.
- **Number from** says where each number comes from.
- Apostrophes are typed straight here, as in the glossary. On the page print the curly one (’), as the page data does. The report's own text (section 5) stays straight, so that it survives an address and a paste. Line 7.1 is Grinding Gear Games' sentence and is printed character for character as typed here (4.30, the same sentence, is no longer shown).
- Game terms keep the game's capitals: Resistances, Life, Mana, Accuracy, Critical hits is ours and lower case after its first letter.

## 1. Home page

| # | Text | Where | Limit | Number from |
| --- | --- | --- | --- | --- |
| 1.1 | Build not working? Look up the skill you use, or an item you found. You get what to do next, in order, with the sum behind every number. | Under the top bar, the page's only opening text | 140 | none |
| 1.2 | Find a skill or an item | The search box's label (read out, not shown) | glossary | none |
| 1.3 | A skill, or an item you found | Grey text in the empty box. An empty box shows nothing else: no list, no line. | glossary | none |
| 1.4 | No skill or unique item is called "[typed]". Search by the name the game gives it, such as Comet. | Nothing found, here and under the box on other pages. Then "Clear". | 110, with up to 20 typed characters; longer wraps | none |
| 1.5 | [n] names match. | Above the lists while searching. One: "1 name matches." Then "Clear". | 40 | counted from the names list |
| 1.6 | Worked out | Heading over the worked pages, with their count at its right | glossary | `names.json`, names with `worked` |
| 1.7 | These have steps, sums and a status. | One line under 1.6 | 60, assumed | none |
| 1.8 | Not worked out yet | Beside the heads "All skills" and "All unique items", each with its count | glossary | `names.json` |
| 1.9 | Most names are not worked out yet: [n] of [total]. Each still opens to the game's own words for it. | Retired 27 December 2026, not shown: the lead says it now (1.11). Was: one line between the worked-out list and "All skills" | 110, assumed | `names.json`: names without `worked`, and all names |
| 1.10 | Pick a name from the lists below. | In place of the search box when scripts are off, on this page | 40, assumed | none |
| 1.11 | So far we have worked out [n] of [total] names. The rest show only the game's own words. | The lead's second line, straight under 1.1 and above the worked-out list, so that it is on the first phone screen. Figures, not words: "7 of 797". It replaces 1.9, which said the same below the list and is no longer shown. Answers the first read, lost 2. | 110, assumed, as 1.9; 82 today | `names.json`: names with `worked`, and all names |
| 1.12 | What each status means | A link at the end of 1.7's line, to the part "How sure we are" of "How we work it out" (`how.html#how-sure`), so that a phone visitor reaches the three without going to the page foot. Answers the first read, lost 12. | 30, assumed, as a part heading; 22 | none |
| 1.13 | Support gem; Passive | The kind beside a search result that is not a name of its own but a step on a worked page. They are the glossary's kinds of step, each with its mark (hollow diamond, ring). A skill that is a step keeps "Skill". The result leads to the step. | glossary | none |
| 1.14 | Step [n] on [Page]'s page | The second line of such a result: "Step 5 on Comet's page". A step on several pages: "A step on [n] pages: [Page], [Page] and [Page]", with figures ("4 pages"). If each page is shown as a result of its own, each takes the first form. | 60, assumed; 33 with the longest page name today. The several form wraps (73 with four pages). | the worked pages' steps |
| 1.15 | Steps on worked-out pages | Heading over the search results that are steps on worked pages (support gems and named passives, rows 1.13 and 1.14), with their count at its right, as 1.6 has. The site builder's line, accepted as it stands. | glossary; 25 | counted from the worked pages' steps |
| 1.16 | Press the tags you like. Press more than one to narrow it down. | Home, "All skills", above the tags | none | none |
| 1.17 | Press where it goes, or what its lines mention. Press more than one to narrow it down. | Home, "All unique items", above the tags | none | none |
| 1.18 | Clear tags | Home, beside "[n] names match." when a tag is pressed | none | none |
| 1.19 | Damage; Kind; How it hits; More tags. Worn; Weapon; Off hand; Other; Mentions. | Home, the rows the tags stand in (skills; unique items) | none | none |

Notes: 1.1 keeps the owner-accepted opening question from the feel guide and adds the item, since two of the seven pages are items. 1.9 is the line the brief asked for; it promises only what `name.html` does.

## 2. A name that is not worked out

In the order the page shows them (`screens.md` 4.4).

| # | Text | Where | Limit | Number from |
| --- | --- | --- | --- | --- |
| 2.1 | [Name] is not worked out yet. So far we have worked out [n] skills and [n] unique items. | The state panel, above the wording card | 110; the longest name today, 26 characters, gives 108 | `names.json`. Figures, not words: "5 skills and 2 unique items". One: "1 skill", "1 unique item". |
| 2.2 | No steps, no sums and no status for it yet. | The panel's second line: what is missing | 60, assumed | none |
| 2.3 | What we do have is how the game words it. | Under the panel, straight above the wording card. Left out when the name has no card. | 60, assumed | none |
| 2.4 | The game's own words | The card's foot line | glossary | none |
| 2.5 | We have not checked these lines against a build, and nothing here says whether [Name] is worth using. | Under the wording card | 120, assumed | none |
| 2.11 | Ask for this one on GitHub (free account) | One button under 2.5, only when the page shows a name. It opens GitHub in a new tab with the request in 2.14 and 2.15 filled in. Nothing is sent from this page: the visitor presses GitHub's own button. There is no second route, no copy button and no address. | 44, assumed | none |
| 2.12 | Opens GitHub in a new tab, with the request filled in. It needs a free account and is public under your account's name. We count these when we choose what to work out next, and can't say when. | Under the button, small. It promises the order and nothing about when. | 200, assumed | none |
| 2.13 | Opened | Under the button once pressed: the glossary's word, as on "I played this". The only state. It means the form was opened and nothing more. Never "Sent", never "Asked", never a thank-you. Nothing is kept on the device. | glossary | none |
| 2.6 | Worked out | Heading over the list of worked pages | glossary | `names.json` |
| 2.7 | These have steps, sums and a status. | Under 2.6, as 1.7 | 60, assumed | none |
| 2.8 | See what people are playing on poe.ninja | The one link out | glossary | none |
| 2.9 | There is no page at this address. | In the panel's place when the address names nothing | 40 | none |
| 2.10 | With scripts off, this page can't show a name. Every name is on the home page. | Scripts off | 80 | none |
| 2.21 | [Name] is step [n] on [Page]'s page. | In the state panel, straight after 2.1, when a worked page uses this name as a step: "Living Bomb is step 1 on Comet's page." On several pages: "[Name] is a step on [n] pages: [Page] (step [n]), [Page] (step [n]) and [Page] (step [n])." Each page's name with its step is a link to that step. Figures, not words: "4 pages". Left out when no worked page uses the name. Answers the first read, lost 9. | 110, as 2.1; 38 for Living Bomb. The several form wraps. | the worked pages' steps |
| 2.22 | [Name] is in what you wear on [Page]'s page. | In the state panel, in 2.21's place, when a worked page names this item in its "What you wear" and not as a step: "Snakepit is in what you wear on Comet's page." The words "what you wear on [Page]'s page" are the link, to that page's "What you wear" panel. On several pages, one line for each. The site builder's line, accepted as it stands. | 110, as 2.1; 45 for Snakepit | the worked pages' gear |

Rows 2.11 to 2.13 were added after the others (the "Ask for this one" button, accepted 27 December 2026) and are numbered last so that the older numbers still point at the same lines. On the page they stand where the table puts them, after 2.5.

### 2.1 The request itself

What "Ask for this one on GitHub (free account)" fills in. Plain characters only, so that it survives an address. A sender can leave every line as it is.

2.14, the title of the issue:

```
Asked for: [Name]
```

2.15, the text:

```
Why it works: please work this out
Name: [Name]
Kind: [Skill | Unique item]
What I play it with (leave this empty if you like):
```

- `[Name]` is the name exactly as the game writes it, from the names list. `[Skill | Unique item]` is its `kind` there.
- The last line is the only one a sender is invited to add to. Nothing is added about the sender or their device.
- The title always starts the same way, so that requests for one name can be counted by searching for it.

### 2.2 GitHub's form (`.github/ISSUE_TEMPLATE/ask.yml`)

The words a sender reads on GitHub. The form carries the label `asked`, so GitHub puts it on every issue made this way. By `research.md` (Note 2) a form's label is applied only if that label already exists in the repository, so `asked` has to be made there first, as `played` was to be.

| # | Text | Where |
| --- | --- | --- |
| 2.16 | Ask for a name | The form's name |
| 2.17 | Ask us to work out a skill or a unique item next. | The form's description |
| 2.18 | The name you want worked out | Field, required. Help: "As the game writes it, and whether it is a skill or a unique item." Filled in from the page: "[Name] ([Skill or Unique item])". |
| 2.19 | What you play it with | Field, not required. Help: "Your class, your weapon, or the skill you use it with. Leave it empty if you like." |
| 2.20 | We count these when we choose what to work out next, and can't say when. This request is public. | A line at the foot of the form |

Scripts off: the page cannot tell which name was asked for (2.10), so the button is left out. If a plain link is wanted there all the same, it reads "Ask for a name on GitHub (free account)" and opens the form with nothing filled in.

## 3. A skill page and an item page: the fixed lines

Everything else on these pages is a glossary label, the game's wording, or a sentence from the page data.

| # | Text | Where | Limit | Number from |
| --- | --- | --- | --- | --- |
| 3.1 | [Label]. Worked out on [date] for game version [version]. | The status line | 80 | `status.workedOn`, `status.gameVersion` |
| 3.2 | [Label]. Step [n] is [Label]. Worked out on [date] for game version [version]. | The status line when `status.except` holds a step. Two or more: "Steps [n] and [n] are [Label]." | 80; with the exception it runs to about 95 and wraps | `status.except` |
| 3.3 | Lightly reviewed: the steps come from a ranking and were read through once. | The line shown on a lightly reviewed page, straight after the status line. It is the data's `status.note`, unchanged. "Lightly reviewed" links to 4.7. | 80 | none |
| 3.4 | The steps stay the same. The numbers follow your level. | Beside the level tabs | glossary | none |
| 3.5 | Damage is per second, against a boss. Each number counts the steps above it as done. Mana lasts: how long you can cast without stopping before your own Mana runs out, with no flask. | Under the steps, on a spell page | 240 | none |
| 3.6 | Damage is per second, against a boss. Each number counts the steps above it as done. Mana lasts: how long you can attack without stopping before your own Mana runs out, with no flask. | The same, on an attack page | 240 | none |
| 3.7 | Key in one figure at a time. The small number under each is what your calculator shows. | Above a sum, where its figures stand in a row with the running total under each (the wide layout). Where they stand one to a line, use 3.14. | 90 | none |
| 3.8 | The hit, times increases, times multipliers, times what the boss lets through. Add the [Type] on top. Then times critical hits, divided by the cast time. The calculator rounds as it goes, so your sum can land a few points off. | Under a sum, spell page. With nothing on top, leave the second sentence out. | 240 | none |
| 3.9 | The hit, times increases, times multipliers, times what the boss lets through. Add the [Type] on top. Then times critical hits, times chance to hit, divided by the attack time. The calculator rounds as it goes, so your sum can land a few points off. | Under a sum, attack page. Where the sum ends in "Not explained", add 3.10. | 240; with "Lightning" on top it is a few characters over and wraps | none |
| 3.10 | The last figure is the gap between our lines and Path of Building's own result. | After 3.9, only on a sum that has "Not explained" | 90, assumed | none |
| 3.11 | Opens the official trade site in a new tab, with the search filled in. | Under the first trade link on a page | glossary | none |
| 3.12 | Path of Building does not count this line, so there is no number for it. | Beside an item's line where `read` is false | 80, assumed | none |
| 3.13 | The game has changed since. These sums are for the older version. | Under a status line, only if the producer approves the out-of-date line | 70 | `names.json` `gameVersion` against the page's |
| 3.14 | Key in one figure at a time. The small number at the right is what your calculator shows. | Above a sum, where its figures stand one to a line with the running total at the right (the phone layout). One line for each layout, so each is exactly true. Answers board row 13. | 90 | none |
| 3.15 | this step: was [figure], now better | Under a lit figure this step changed for the better: "this step: was ×1.00, now better". Where it changed against you: "this step: was 1.71, now worse". The word "now" ties "better" to the new figure, not the old one. Answers board row 14. | 22 for "this step: was ×1.00", then 10 for the two words | the link's `was` |
| 3.16 | this step: new | Under a lit figure that was not in the sum before this step, such as damage on top the first time it appears. No "better" or "worse": there is no older figure to hold it against. Replaces the stand-in "this step: added", which sat too close to the column "adds". | 22 | none |
| 3.17 | This step has no sum. It changes none of the numbers on this page. | In the open step, where a step's `sum` is null. A plain line, not under "Not worked out yet.": nothing is missing. No step has this today. Replaces the stand-in "The sum behind this step." | 80, assumed | none |
| 3.18 | The data we use holds no lines for it. | On a wording card whose list of lines is empty. Replaces the stand-in "We do not hold the game's wording for this one." and the glossary's earlier line. It does not say "yet": we cannot tell an item with no lines from lines we are missing. | 40 | none |
| 3.19 | Orb prices: [source]'s figures from [date], for the [league] league. | Under the steps, after "These numbers count". Today: "Orb prices: poe.ninja's figures from 27 December 2026, for the Conquerors of Wraeclast league." As a label and value row, the label is "Orb prices" and the value starts at "[source]'s". | 100, assumed; 94 today | `prices.source`, `prices.date`, `prices.league` |
| 3.20 | [Name]: Why it works | The browser tab's title on a worked page, and on the page of a name not worked out once it shows a name: "Comet: Why it works". The name comes first because a tab is cut short from the right. Home: "Why it works". The other pages take a full stop, since a colon after them would read as a claim: "How we work it out. Why it works", "Page not found. Why it works", and before a name is known "Not worked out yet. Why it works". Replaces the stand-in "[Name]. Why it works". | none given; 40 with the longest name today | none |
| 3.21 | The sum behind what it adds | Heading of the panel that holds an item's sum, on an item page. "It" is the item, as in every other heading on that page, and the sum belongs to the number the item adds, not to the item. Two or more sums: "The sums behind what it adds" (no item has two today). Replaces the stand-in "The sum behind it". | none given for an item page's headings; 27, inside its longest neighbour's 33 ("What it says, and what that means") | none |
| 3.22 | this item: was [figure], now better | Under a lit figure the item changed for the better, in an item's sum: "this item: was ×2.54, now better". Where it changed against you: "this item: was ÷1.714, now worse". The item's form of 3.15, word for word but for "item": a lit figure always carries the words that say what lit it, and "was" and "now" stay a pair. Replaces the stand-in "without it: [figure], now better", where "without it" and "now worse" stood side by side. | 22 for "this item: was ×2.54" (20; 21 with "÷1.714", the longest figure today), then 10 for the two words | the link's `was` |
| 3.23 | this item: new | Under a lit figure that is in the sum only because of the item. The item's form of 3.16. No "better" or "worse". No item has one today. Replaces the stand-in "with it: new". | 22; it is 14 | none |
| 3.24 | was [number] without this item | The second line of an item's result, under the total: "was 2,688 without this item". The item's form of "was [number] before this step". Not "before": an item is not a place in an order. Replaces the stand-in "was [number] without it". | 30; 27 today, 29 with a six-figure number. A seven-figure number makes 31 and wraps; no item has one. | the sum's `before` |
| 3.25 | Changed by this item | Read out, not shown: before 3.22 or 3.23 on a lit figure of an item's sum. The item's form of 8.4. The stand-in, kept as it is: the same words as 8.4 with one changed, so a listener hears one pattern on both kinds of page. | assumed, as 8.4; 20, the same as 8.4 | none |
| 3.26 | [Item], game version [version]. | The report, in one line, in the "I played this" panel on an item page: "Doedre's Tenure, game version 1.0.1." It is 5.3 with the step and the level left out, since an item has neither, and it names nothing the report does not carry. Line 5.4 is left out there. The stand-in, kept as it is. | 80; the longest today is 41 (The Hallowed Monarch) | the page's name, `status.gameVersion` |
| 3.27 | [Item]: [It worked \| It didn't work \| not said] | The title of the issue for a report from an item page: "Doedre's Tenure: It worked". It is 5.1's title with the step left out. The name comes first, so that reports for one name can be counted by searching for it; a title with no ", step" is an item's. The stand-in, kept as it is. | none given; 36 with the longest today | the page's name, the answer picked |
| 3.28 | Start at the first step you have not done. The numbers are not your character's. | One line under the heading "What to do, in order", above the column heads. It says where to start and promises no number. Whose the numbers are is said by the fact row 3.31 and by "These numbers are for". Answers the first read, lost 1. | 90, as 3.7; it is 80 | none |
| 3.29 | Between two? Pick the highest level you have reached. | Straight after 3.4, beside the level tabs. Each tab's numbers assume only what a character of exactly that level can use (the producer's fact, 27 December 2026). Answers the first read, lost 14. | as 3.4, which is 56; it is 53 | none |
| 3.30 | [Class] start | The label of the starting point on the tree's drawing: "Sorceress start". It replaces "You start here", which named no class. It says nothing about any other class. Answers the first read, lost 7. | 20, as the tree's other labels; 15 with the longest today | the page's class |
| 3.31 | Worked out for | A fact row on a skill page, the first, before "Kind", as the data orders it and the page prints it. Its value: "a level [level] [Class]. The passives are counted from where a [Class] starts." Today: "a level 65 Sorceress. The passives are counted from where a Sorceress starts." It says nothing about any other class: we have no checked fact about them. | label 16, as a column head; it is 14. The value is 77 today, inside a fact's line. | the level tab, the page's class |
| 3.32 | your Life on your character sheet in game | The value of "Compare" in the Life row of "Staying alive", in the pattern of the Resistances row. It replaces "this page's sums assume [n]", which read as a second target. Answers the first read, lost 6. | as the Resistances row's 42; it is 41 | none |
| 3.33 | This page's stand-in character has [n] Life: a figure in our sums, not a second target. | In the Life row's note, after the sentence it has now. | 120, assumed; 89 today | the page's Life figure for that level |

Rows 3.21 to 3.27 were added on 27 December 2026, in Polish and release, for the two item pages, which were built after the earlier rows. They replace the stand-ins marked PLACEHOLDER in `site/templates/words.js`. An item is not a step, so nothing in an item's sum says "step".

The report's text from an item page is 5.1's with the lines "Step:" and "Level:" left out, and "Page:" is the page's address alone.

## 4. How we work it out

One page. Three part headings are the designer's (`screens.md` 4.5); two more are added here because the brief asks for their content (see hand-back). A first sentence in bold is set in weight 600. Rows stand in page order; 4.32 and 4.33 were added later and numbered last, so that older numbers still point at the same lines.

### 4.1 Title and opening

| # | Text | Limit |
| --- | --- | --- |
| 4.1 | How we work it out | glossary |
| 4.2 | Every number on this site is a sum you can redo. This page says where the sums come from, what they assume and what they leave out. | 140, assumed |
| 4.32 | The team that makes these pages uses AI, and the site's owner directs it. That is who "we" means on this site. | 120, assumed. Under 4.2, as a line of its own. Said here once and nowhere else. |

### 4.2 How sure we are

The address every status label links to. Each meaning is at most 120 characters.

| # | Label | Meaning |
| --- | --- | --- |
| 4.3 | Theory | It follows from the game's own wording. There is no sum behind it yet, or the calculator cannot count it. |
| 4.4 | Adds up on paper | The sum is on the page and lands within 1 in 100 of Path of Building's own figure. Nobody has played it yet. |
| 4.5 | Seen working in game | A player did this in the game and told us, and a person read the report. |

Then, as plain paragraphs:

| # | Text | Number from |
| --- | --- | --- |
| 4.6 | **What moves a status.** Theory becomes Adds up on paper when the calculator can count the step and our sum of it lands within 1 in 100 of the calculator's own figure. Adds up on paper becomes Seen working in game only through play: someone does the step in the game and tells us with "I played this". No sum can earn it. A page carries the status of its sums. A step that is less sure is named beside it: "Adds up on paper. Step 1 is Theory." | "1 in 100": `tools/README.md`, What is assumed |
| 4.7 | **Lightly reviewed.** One page was gone over step by step. On a page marked "Lightly reviewed" the calculator ranked what helps the skill most, we picked the steps from its ranking and read them through once. Its sums pass the same check as any other page's. What is less sure is the choice of steps and their order: treat it as a first answer. | none |
| 4.8 | **Every status has a date.** A number is worked out for one game version on one day, and the page says which. When the game changes, the sums have to be done again. | none |

### 4.3 Where the numbers come from

Five parts.

| # | Text | Number from |
| --- | --- | --- |
| 4.9 | **The names and the game's words come from Path of Building's open data.** Path of Building is the free calculator these sums are done with. Its data is open under the MIT licence. Every skill you can pick as a gem and every unique item in it can be searched here: [n] names. Each one's wording is shown as the game writes it, never reworded. We used Path of Building as it stood on [date]. | `names.json` (count of names); `pob.date` |
| 4.10 | **The calculator ranks, then we write the steps.** For each skill, Path of Building ranks what helps it most: support gems first, then passives for each point they cost, then unique items. We read that ranking and write the steps from it, in the order to take them. | none |
| 4.11 | **Every number is shown as its sum.** Path of Building works the number out. We rebuild it from its parts: the hit, your increases, your multipliers, what the boss lets through, any other damage on top, critical hits, your chance to hit, and how long one cast or attack takes. A sum goes on a page only if those parts land within 1 in 100 of the calculator's own figure. Where something is left over, it is shown as a line of its own, "Not explained", and never hidden. | "1 in 100": `tools/README.md` |
| 4.12 | **Orb prices are poe.ninja's figures, with their date.** One job on GitHub reads poe.ninja's economy lists hourly and publishes a price file. Our pages take orb prices from that file when they are made: today's are from [date], for the [league] league. Your device never asks poe.ninja for anything. A price is always "about", because it moves. We price orbs only. What an item costs changes by the day, so the trade search shows it and we do not. | `prices.date`, `prices.league` |
| 4.13 | **Trade links are followed only when you press them.** A trade link opens the official trade site in a new tab, with the search filled in. This site never visits the trade site itself. Nothing leaves a page until you press a link that leaves it. | none |

### 4.4 What every sum rests on

Label and value rows.

| # | Label | Value | Number from |
| --- | --- | --- | --- |
| 4.14 | The boss | Path of Building's stand-in boss, at your character's level, with 50% Fire, Cold and Lightning Resistance. It is not a boss we measured in the game. | `tools/README.md`, What is assumed |
| 4.15 | Your level | One of three levels on each skill page. The skill gem's level follows it. | `levels` |
| 4.16 | Your weapon | A stand-in you could find at that level, not a perfect one: the newest plain base, with each line we ask for one tier below the highest that level can roll, at that tier's lowest roll. It is the least the page's trade search asks for. | none |
| 4.17 | The rest of your gear | A stand-in: a flat amount of Life and Mana and some Mana Regeneration, and nothing else. | none |
| 4.18 | Resistances | None from gear. So the Resistances worked out for you are the campaign's penalty with nothing to answer it. | none |
| 4.19 | Accuracy | None from gear. On an attack page, fewer attacks land in the sums than will for you once your gear has some. | none |
| 4.20 | Critical hits, chance to hit, cast and attack time | Path of Building's own figures. | none |
| 4.21 | Rounding | The calculator rounds as it goes, so your own sum can land a few points off. | none |

### 4.5 What the numbers leave out

Added heading. Plain paragraphs.

| # | Text |
| --- | --- |
| 4.22 | **Most of staying alive.** Each skill page gives two targets, one for Resistances and one for Life, each with its sum. Armour, Evasion and Energy Shield are not worked out yet. |
| 4.23 | **Whatever a page says it leaves out.** Under its steps each page says what its numbers count. Damage is for one enemy, a boss, with the skill used over and over. A second effect that only happens some of the time is named there and not counted. |
| 4.24 | **Lines the calculator cannot count.** Where Path of Building does not count a line, we say so beside it and give no number for it. |
| 4.25 | **The price of items.** Orbs are priced. Weapons, gear and unique items are not: the trade search shows what they cost today. |
| 4.26 | **Play.** A sum is not a test. Until a step's status is Seen working in game, nobody has told us it holds up in a fight. |

### 4.6 Tell us whether a step worked

Added heading.

| # | Text |
| --- | --- |
| 4.27 | Open a step on a skill page, or go to the foot of an item page, and press "I played this". Say whether it worked, then send the report on GitHub, which needs a free account, or copy it. A person reads each report before a status changes. |

### 4.7 Free and open

Sits last, above the page foot.

| # | Text | Number from |
| --- | --- | --- |
| 4.28 | Why it works is free. It takes no money and carries no adverts, and uses none of the game's art or logos. The game's names and wording belong to Grinding Gear Games. | none |
| 4.30 | This product isn't affiliated with or endorsed by Grinding Gear Games in any way. | none. Retired from this page 27 December 2026, not shown here: the page foot (7.1) already carries the sentence on this page as on every other, and the first read found it twice. Where it stays, in 7.1, it stays word for word. See 10.1. |
| 4.33 | There is no sign-in. Our own files are open under the MIT licence, for anyone to reuse. | none |
| 4.29 | Our files, free to reuse, on GitHub | none |
| 4.31 | See what people are playing on poe.ninja | none |

`GAP 4-A`: there is no way to reach us other than GitHub. No file names a mailbox, so this page gives no address.

## 5. "I played this"

On each step of a skill page (`screens.md` 2.14). In the order shown.

On an item page the button stands once, at the foot of the page. Its report line and its issue title are rows 3.26 and 3.27; every other line here is used as it stands, and 5.4 is left out.

| # | Text | Where | Limit | Number from |
| --- | --- | --- | --- | --- |
| 5.1 | I played this | The button that opens the panel | glossary | none |
| 5.2 | Your report | The panel's heading | 14 | none |
| 5.3 | [Skill], step [n], [step name], at level [level], game version [version]. | The report, in one line | 80; the longest today is 97 (Boneshatter, step 1) and wraps | the page, the open step, the chosen level tab, `status.gameVersion` |
| 5.4 | Wrong level? Change the level tab at the top of the page. | Under 5.3, small | 60, assumed | none |
| 5.5 | How it went in the game | The name of the pair of answers (the legend of the two radio buttons) | 30, assumed | none |
| 5.6 | It worked | First answer. Neither is chosen for the reader. | glossary | none |
| 5.7 | It didn't work | Second answer | glossary | none |
| 5.8 | Report on GitHub (free account) | First button | glossary | none |
| 5.9 | Opened | Under 5.8 once pressed | glossary | none |
| 5.10 | Copy this report | Second button | glossary | none |
| 5.11 | Copied | Under 5.10 once pressed | glossary | none |
| 5.12 | A person reads each report before a status changes. Nothing is sent from this page. | Under the buttons | 100 | none |
| 5.13 | GitHub needs a free account. Your report is public there, under your account's name. | Under 5.12 | 100, assumed: a second line the sketch does not have | none |
| 5.14 | No account? Copy the report and post it where you like. Only GitHub is sure to reach us. | Under 5.13 | 100, assumed: a third line | none |
| 5.15 | Your browser would not copy it. Select the text below and copy it yourself. | Over the box shown when the clipboard is refused | 80, assumed | none |

Why 5.13 is there: `research.md`, Rules, says reports on GitHub are public and show the reporter's name, and asks that the page say so beside the button.

`GAP 5-A`: 5.14 cannot name a place to post a copied report, because no file names one where we look. If one is chosen, the line becomes "No account? Copy the report and post it [there]."

### 5.1 The report itself

The same text goes into the GitHub form and onto the clipboard. Plain characters only. Well under the 2,000 characters `research.md` allows for the whole address.

Title of the issue:

```
[Skill], step [n], [step name]: [It worked | It didn't work | not said]
```

Text:

```
Why it works: I played this
Played: [Skill]
Step: [n], [step name]
Level: [level]
Game version: [version]
Result: [It worked | It didn't work]
Page: [the page's address, with the level and the step]
Note:
```

- With neither answer picked, "Result:" is left empty and the title ends "not said". GitHub's form then asks.
- "Note:" is left empty for the reader. Nothing is added about the reader or their device.
- "Page:" is the address in the browser, so a copied report still says where it came from once the site has a public address. Opened from a folder, leave the line out.

### 5.2 GitHub's form (`.github/ISSUE_TEMPLATE/played.yml`)

The words a reader sees on GitHub.

| # | Text | Where |
| --- | --- | --- |
| 5.16 | I played this | The form's name |
| 5.17 | Tell us whether a step or a unique item worked when you played it. | The form's description |
| 5.18 | What you played | Field. Help: "The skill or unique item, as its page names it." |
| 5.19 | Step | Field. Help: "The step's number and name." |
| 5.20 | Level | Field. Help: "Your character's level when you played it." |
| 5.21 | Game version | Field |
| 5.22 | How it went in the game | Choice, required: "It worked", "It didn't work" |
| 5.23 | Note | Field, not required. Help: "Anything that would help: your weapon, what you fought, what happened." |
| 5.24 | A person reads each report before a status changes. This report is public. | A line at the foot of the form |

### 5.3 Scripts off

One plain link, 5.8, to the form with nothing filled in.

## 6. Page not found

| # | Text | Where | Limit |
| --- | --- | --- | --- |
| 6.1 | There is no page at this address. | The one line | 40 |
| 6.2 | Search for a skill or an item above, or pick one below. | Under 6.1 | 60, assumed |
| 6.3 | Worked out | Heading of the list | glossary |
| 6.4 | All skills; All unique items | The two links to the home page's lists | glossary |

## 7. Page foot

On every page, in this order (`screens.md` 2.20).

| # | Text | Limit |
| --- | --- | --- |
| 7.1 | This product isn't affiliated with or endorsed by Grinding Gear Games in any way. | 82 characters, exact. Grinding Gear Games' own sentence, word for word: a line of its own, in plain view on every page, never behind a press. No second line of ours says the same thing beside it. See 10.1. |
| 7.2 | The sums are done with Path of Building. Its data is used under the MIT licence. | glossary |
| 7.3 | How we work it out | glossary |
| 7.4 | Our files, free to reuse, on GitHub | 40 |

## 8. Read-out names

Words a screen reader says and a sighted reader does not see. Assumed limits throughout.

| # | Text | Where |
| --- | --- | --- |
| 8.1 | Clear the search | The "Clear" button |
| 8.2 | opens in a new tab | Added to every link that leaves the site |
| 8.3 | Skill gem; Support gem; Passive; Item | The four marks, where a mark stands without its word |
| 8.4 | Changed by this step | A lit figure in a sum, before "this step: was [figure]" |
| 8.5 | times; plus; minus; divided by; equals | Read out in place of the signs ×, +, −, ÷ and = in a sum. The signs themselves are hidden from the read-out. |
| 8.6 | running total | Read out before the small number that goes with each figure of a sum |
| 8.7 | Our drawing of the part of the passive tree that [Skill]'s steps take. | The name read out for the tree's picture. The builder's stand-in, kept as it is. |

Rows 3.14 to 3.20 and 8.5 to 8.7 were added on 27 December 2026 for the labels the site builder had to invent (`site/templates/words.js`, STAND_IN). Older numbers are unchanged.

## 9. Builds

The fixed lines are the `BUILDS` list in `site/templates/words.js`. Each build's own sentences are in `content/builds/builds.json`. Three rules for them:

- A share is a count somebody else published. It is dated, linked and never called proof.
- "Played before 1.0" rests on guides or lists we found. The sentence says so, and says when we have seen only a title.
- What isn't worked out is listed on every build page. A figure we don't have is never filled in.

## 10. Not written here, and why

- A store page: there is no store. The README and line 1.1 do that job.
- Patch notes: nothing is released yet.
- Sentences on worked pages: `content/*.json` and `tools/make-pages.py`.
- "After a report" lines from the feel guide's samples ("Your report is sent. Thank you."): retired by the plan review. The page cannot know.

### 10.1 The one sentence that is not ours

Lines 7.1 and 4.30 are not written by us and are never edited. The open question once marked 4-B is closed.

- **The sentence:** "This product isn't affiliated with or endorsed by Grinding Gear Games in any way."
- **Where it comes from:** Grinding Gear Games' developer documents, pathofexile.com/developer/docs, under "Third-Party Notice". Read by the producer on 27 December 2026 and passed to the writer as a checked fact; the writer has not opened the page.
- **What it asks:** every public application includes exactly this sentence in a visible location. So it stands in the page foot on every page, "How we work it out" included, and once on each page. The second copy in that page's body (4.30) was taken out on 27 December 2026.
- **The same notice also says**, in its words: a project may not be presented "in a way that could be construed as it being developed or officially authorised by Grinding Gear Games"; it bars "using our company or game logos in a way that imitates official platforms"; and "we cannot allow our Intellectual Property to be used to generate commercial revenue". Line 4.28 answers each in our own voice: no art or logos, no money, no adverts, and the game's names and wording are theirs.
- **Retired with this:** our own line "Why it works is not made by or connected with Grinding Gear Games. Path of Exile 2 is their game." It is not shown anywhere, so that the notice is not said twice in two wordings.
- **If the notice changes,** the sentence here changes with it, and the date above with it.
