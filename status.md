# Status

Owner: producer. First filled in Concept, at kickoff.

A new session starts cold and reads this file first. Update it at every checkpoint and whenever something in it changes.

## Stage

Full build. Updated 27 December 2026, 20:15 UTC. First playable was handed back at 18:55 UTC (decision log). Work stopped at about 19:05 UTC on the usage limit and started again at 20:12 UTC, when the owner wrote "Keep going till 5PM or done with project." Every stage after Concept shares one checkpoint, at 5pm US Central (23:00 UTC) the same day. An hourly scheduled task restarts the work after any stop; a one-off wrap-up fires at 22:35 UTC: from then on no new work, only status, snapshot, push, the private preview and the checkpoint summary, and the hourly task is turned off.

## Done

- Kickoff terms agreed with the owner, 27 December 2026 (decision log below).
- A clickable concept drawing, `concept/drawing/index.html`: a home page, a worked skill (Comet), a found item (The Hallowed Monarch). Checked in a browser at four widths with no script errors. Its trade links for the three unique items build the same search Rook builds; the new staff and gear-slot links were not pressed. Nothing in it was played in the game.
- The sums behind the drawing, `concept/sums/`: Path of Building run without its window, for a level 41, 52 and 65 Sorceress. The page's own sum matches the calculator within 0.4% at every step. Not tested in game.
- Our own list of about 10,600 game pieces, `concept/lists/pieces.json`, made from Path of Building's open data.
- Earlier research and reviews, `concept/research/`.
- `concept.md`, completed by the product lead (27 December 2026). Signed off by the owner's instruction to develop in full, the same day.
- Design, 27 December 2026: `research.md` (researcher), `feel-guide.md` and `glossary.md` (writer), `screens.md` (UI designer), `build-plan.md` (producer as builder).
- The sums are repeatable: `tools/` (see `tools/README.md`). Comet re-run at levels 41, 52 and 65: same figures as the drawing; our arithmetic lands within 1 in 100 of Path of Building's own figure on every row (the page maker stops if it does not). Not tested in game.
- Riskiest part, tested: the same sum holds for a bow attack, a spear throw and a melee strike (Lightning Arrow, Lightning Spear, Ice Strike: leftover ×1.00). Boneshatter leaves up to ×1.02, shown as its own line.
- Sums run for Lightning Arrow, Ice Strike, Lightning Spear and Boneshatter at all three levels (`data/sums/`). Their steps were chosen from a ranking, with lighter hand review than Comet's.
- Page data for all seven pages, `data/pages/` (five skills at levels 41, 52 and 65; Doedre's Tenure; The Hallowed Monarch), with `data/names.json` (796 names, 7 worked). The page maker passed its own check on every row: our arithmetic within 1 in 100 of Path of Building's figure. Doedre's Tenure on Comet: 2,688 to 3,579 a second at level 65 (run in Path of Building). The Hallowed Monarch's page is theory throughout: its figures are read from Path of Building's data, not run. Trade links are finished in the data; none was pressed. Nothing tested in game.
- `tools/setup-work.sh` run into an empty folder: passed (it rebuilt the calculator set-up and reproduced Comet's twelve figures at level 65).
- `writing.md` (writer): the site's fixed text. `glossary.md` brought up to date. `concept.md` brought in line with the decision log (product lead).

## Open

Decisions the producer made for the owner, under "fulfill with your best ideas". Each is his to overturn at the checkpoint:

- Distance from convention: medium.
- Licence for our own work: MIT (`LICENSE`). The other real option is GPL-3.0, as Rook has.
- The five skills: Comet (Sorceress), Lightning Arrow (Ranger), Ice Strike (Monk), Lightning Spear (Huntress), Boneshatter (Warrior). The two items: The Hallowed Monarch and Doedre's Tenure. Concept said the owner picks from ones he can play; he was not here to ask.
- "I played this" opens a ready-filled GitHub issue (needs a free GitHub account) or copies the report. Only the owner's own play moves a label to "seen working in game" until he says who else may.
- Staying alive: 75% Resistances, and Life for four boss hits. "Four" is the team's judgement and is labelled so.
- Kept against the product lead's advice: "How it plays" and "If yours isn't working".
- The look moves from "quiet page" to "a tool, not an article" (below).
- The public website (GitHub's free hosting) stays switched OFF. Switching it on is the release, and that is the owner's.

Waiting on the owner (none of these blocks the build):

- In the game: does a Fire Infusion from Living Bomb double the next Comet as the gem text says? Is the Resistance penalty at the end of the campaign 60%, as Path of Building counts it?
- A contact mailbox of its own for the project (never the owner's own address).

**The feel direction** (the writer's `feel-guide.md` and the UI designer's `screens.md` start from this):

The owner's instruction on 27 December 2026: "use screenshot provided to make UI look less AI". No new screenshot arrived with that message, so the team used the 53 he sent earlier the same day (poe.ninja, Mobalytics, Maxroll, Solved Exile, Buildlocker, Path of Building). Layout ideas only: none of their content, data, numbers or art.

- **A tool, not an article.** The earlier drawing was a quiet essay page: a serif headline, large type, wide margins, hairline rules, one soft accent. That is what reads as machine-made. The tools players trust are compact and panel-built: small type, tight rows, tabs, tables with the numbers lined up, and colour that means something.
- **Two voices, two typefaces.** The game's own words (names of skills, items and passives, and their lines) are set in a serif with small capitals, on a card built like the game's own tooltip: a header band, centred lines, a fading rule. Everything the site says itself is set in a plain technical sans. A reader can tell at a glance what is the game's wording and what is ours.
- **Colour carries meaning, as it does in the game:** unique items in the game's orange-brown, the game's lines in its pale blue, damage types in their colours (fire, cold, lightning, chaos, physical), a gain in green, a cost in red, orbs in gold. Blue-black slate panels, not neutral charcoal. No colour is decoration.
- **The sum is the one loud thing.** Every step carries its sum as a chain of factors (hit, increases, multipliers, what the boss resists, extra damage, critical hits, cast time, result), with the factor that step changed lit. Nothing else on the page competes with it.
- **Dense but ordered.** The owner called the first drawing "horrific due to how noisy the page is visually" and the quiet one "sparse with the critical information". So: much on screen, but on one grid, in few sizes, with numbers in columns.
- **Kept from the drawing:** our own marks (diamond for a gem, hollow diamond for a support, ring for a passive, box for an item), no game art, no mascot, the tree in dots and lines, plain sentences with the answer first.
- **Distance from convention:** medium.

Unfinished in the drawing, for Design to settle: staying alive (Life and Resistance targets), a scale for the damage number, what to play before level 41, item prices.

## Next

1. Full build, now (the site builder's round 2, brief in the decision log's words: the item page for the two items and both on Home, "I played this" with `.github/ISSUE_TEMPLATE/played.yml`, "Ask for this one" with `ask.yml`, "How we work it out", the page foot, `404.html`, the writer's fixed lines, the phone read-out fault, script that is safe in a sandboxed frame). Tree pan and zoom is cut from this round (first in the cut order). When it hands back: run `node site/build.js` and `node --test site/test/`, look at its `r2-` screenshots, commit, push, refresh the private preview.
2. A researcher is checking every hand-written sentence on the seven pages against the game's own wording in the page data and Path of Building's data. Its findings go to the producer as data builder: cut or soften, never add.
3. Polish: reviewer (also runs the tests: no tester is staffed) and first-time player at the same time; fixes; `release-guide.md` (begun: Setup and run, Publish steps, How to resume are written); the retro questions in each job's last brief; a snapshot under `snapshots/`; the private preview (exists: https://claude.ai/artifact/G6PTtL3GR2iNT8VvwaaRMX, made from `docs/` by copying it and adding one tag to each page).
4. Open gaps the writer marked in `writing.md` section 9: no contact other than GitHub; no named place to post a copied report.

## Decision log

One row per decision. "Owner" is the person the project belongs to. Rows dated "December 2026" were decided earlier in the same month and their day was not recorded.

| Date | Decision | Why | Decided by |
| --- | --- | --- | --- |
| December 2026 | Kind of project: a free public website for Path of Exile 2, for public release. The idea in the owner's words: "it should probably have skill gems listed so people can go, 'oh hey that looks cool' and then the calculations go into making that skill gem work to the best results possible, the build works itself up from the idea. This could also be done if someone sees a cool unique they just found". | An overlay was dropped: "too many better established tools already". | Owner |
| December 2026 | Who it is for, in the owner's words: "a lot of the users are going to be coming in blind and frustrated with their failed builds". Trade league players. | | Owner |
| December 2026 | Runs in a web browser, on phones and PCs. The owner plays on a Windows PC and reads drawings in the Claude app. | | Owner |
| December 2026 | How it should feel, in the owner's words: no mascot ("tonally contrasting with the mature themes of the game"); not noisy; not "sparse with the critical information"; the feel of the interface matters most. | | Owner |
| December 2026 | Comfort with code: little. Plain words, the answer first, short replies, the work done for him. | | Owner |
| December 2026 | Our own lists and sums only: nothing taken from guide sites. Being wrong is acceptable when it is labelled theory. Do not show every build. | "to be sure we arent getting bad information"; "I would like to avoid plastering every single build" | Owner |
| December 2026 | Do not repeat poe.ninja: it shows what people ended up with, we show the way there. Link to it. | "we dont want to create redundancy with the most popular build website" | Owner |
| December 2026 | Trade site links stay: built on the page, pressed only by a person. Nothing automated visits the trade site. | The owner tried them and they work. | Owner |
| December 2026 | The resource stays public and open for others to build on. | "so someone else can stand on our shoulders" | Owner |
| 27 Dec 2026 | A go-between service is not used to read sites that refuse automated readers. Pages a person opens may be read; facts are restated in our own words with a link. | The producer objected to the go-between; the owner asked why and accepted the answer. | Producer, accepted by owner |
| 27 Dec 2026 | The look: build from the drawing in `concept/drawing/` and adjust as we go. | | Owner |
| 27 Dec 2026 | Version one holds: five skills and two items worked out in full, chosen by the owner from ones he can play; every other name searchable and marked "not worked out yet"; on each worked page the steps, the sums, level tabs, the tree, the game's wording and trade links; a first answer for staying alive (Life and Resistance targets by level); an "I played this" button on each step. | The owner is the only tester, and dying is how most builds fail. | Owner |
| 27 Dec 2026 | Version one leaves out: item prices and "can I afford it", sign-in, reading a player's character, any overlay, anyone else's guide text. | | Owner |
| 27 Dec 2026 | Working name "Why it works". A public GitHub repository, AnarKits/why-it-works, with GitHub's free hosting. Nothing is spent. | | Owner |
| 27 Dec 2026 | What we promise: every number is a Path of Building sum with the sum shown, dated by game version, and carries one of three labels: theory, adds up on paper, seen working in game. | | Owner |
| 27 Dec 2026 | Team size small, one helper at a time, the count told before each stage. Three sign-offs: Concept; Design together with First playable; Full build together with Polish and release. | The owner's choice of fewer stops. | Owner |
| 27 Dec 2026 | Jobs staffed: producer, product lead, writer, UI designer, researcher, one builder, reviewer, first-time player. Not staffed: game designer (no game rules of our own), architect (the builder writes `build-plan.md`), artist (no art beyond our own marks), tester (the reviewer runs the tests), release guide (the producer writes it). The check left out: an independent tester. | Smallest team that covers the risks. The first-time player is added because the site is for newcomers. | Producer |
| 27 Dec 2026 | Helpers can be started in this setting. Work is pushed straight to the default branch, `main`. | The owner's instruction. | Owner |
| 27 Dec 2026 | Concept signed off. Every stage after it shares one checkpoint at 5pm US Central; work restarts after any stop until then. | The owner: "develop this in full using dev team, run it starting back up every time after using credit limit until 5pm ... fulfill with your best ideas". | Owner |
| 27 Dec 2026 | Up to three helpers at once from here on; the producer does the data builder's job itself (the sums), because the know-how sits in this session and a cold helper would have to be taught it. | Developing in full by 5pm needs parallel work. Reported to the owner at the checkpoint. | Producer |
| 27 Dec 2026 | The look changes to "a tool, not an article" (see Open). Distance from convention: medium. Licence: MIT. Hosting stays off until the owner releases. | The owner: "use screenshot provided to make UI look less AI"; "fulfill with your best ideas". Each is his to overturn. | Producer, for the owner |
| 27 Dec 2026 | Rook (the overlay) is parked. Its hourly price job on GitHub keeps running; this project reads orb prices from the file it publishes. | | Owner |
| 27 Dec 2026 | The five skills and the two items (see Open). | Five different classes and weapon kinds whose numbers Path of Building explains cleanly; Doedre's Tenure pairs with Comet so one item page leads into a worked road. Sixteen skills were screened; those whose sum left more than a rounding gap, or that the calculator returned nothing for, were left out. | Producer, for the owner |
| 27 Dec 2026 | Objection, product lead (Concept): "every number is a Path of Building sum" was already untrue in the drawing. Accepted: the promise reads "every number shows its sum: Path of Building's where it can count it, labelled theory where it cannot". | Checked fact: the Monarch page and Comet's step 1 carry numbers the calculator does not count. | Producer |
| 27 Dec 2026 | Objection, product lead (Concept): coverage is the weakest part (5 of about 290 skills), and demand is unproven. Held for the owner at the checkpoint. Partly answered: a name that is not worked out still shows the game's own wording for it. | His to weigh. | Producer |
| 27 Dec 2026 | Objection, researcher: do not put `labels=` in the report link; carry the label in the issue form. And a GitHub-only report loses most players. Accepted both: the form file carries the label; a "Copy this report" button sits beside it. | Checked fact (GitHub's documentation, read by the researcher); not tested by pressing. | Producer |
| 27 Dec 2026 | Objection, researcher: no table of the campaign's Resistance penalty by level exists that we may rely on. Accepted: the target is stated as 75%, and anything resting on the penalty is labelled theory. | Checked fact. | Producer |
| 27 Dec 2026 | Objection, writer: a status label on every step, the page showing its weakest; and say where a step's figure differs from its card. Accepted. | Craft principle. | Producer |
| 27 Dec 2026 | Plan review, builder: one page for every unworked name instead of 1,700 files; no `fetch` (the preview opens from a folder); all three levels printed in a page with the level in the address; missing fields added to the data (optional step, totals, passives on the way, price source and date, the assumption line, sums for staying alive); the contract rewritten from the real file. All accepted. | Checked facts (counted and searched in the data); craft principle for the rest. | Producer |
| 27 Dec 2026 | Plan review, product lead: a test that every row's links multiply to its result (accepted); "I played this" cannot show "Sent" (accepted: states are "Opened" and "Copied"); orb prices must carry a source and date and not be typed (accepted: read from the price file Rook publishes); the names list held 658 support gems and 293 skills no player picks (accepted: 796 names, counted from the data); the Resistance figures at levels 41 and 52 rest on an unverified penalty (accepted: labelled theory). | Checked facts. | Producer |
| 27 Dec 2026 | Plan review, product lead: cut "How it plays", "If yours isn't working", the Mana column, "Did you mean" and the remembered level as not in version one. Refused for the first three, accepted for the last two. | The first two were in the drawing the owner accepted, and "If yours isn't working" answers the visitor he described; Mana is a Path of Building figure with a sum. | Producer; the owner can overturn |
| 27 Dec 2026 | Plan review, product lead: `concept.md` has four success checks, not six; two proposed (a newcomer told "you found Doedre's Tenure" says keep or sell and names a skill within a minute; each Staying alive target opens to a sum). Accepted; the product lead's file is updated in its next brief. | | Producer |
| 27 Dec 2026 | The UI designer did not take part in the plan review as a reviewer: it was still finishing `screens.md`. The accepted changes that touch its file are listed in `build-plan.md` and sent to it to fold in. | Reported as a skipped step. | Producer |
| 27 Dec 2026 | Objections, UI designer: the contract lacked running totals on a sum (added); the Staying alive targets were not joined to their sums (added: each target names its sums); search names carried no label (added); the glossary's sum note keyed without brackets gives the wrong figure (the writer reworded it). All accepted. | Checked facts: read in the data. | Producer |
| 27 Dec 2026 | UI designer's question: "Copy this report" has nowhere to be pasted until there is a mailbox. Kept: a player can still send it to a friend or keep it, and the page says plainly that GitHub is the only place we read. A contact mailbox is the owner's to add. | Dropping it would leave players without a GitHub account no way at all. | Producer |
| 27 Dec 2026 | Objection, UI designer: "I have this" (a tick on a step) and "I played this" (the report) read alike. Held for the reviewer and the first-time player: if either trips on it, the tick is renamed. | Taste until someone trips. | Producer |
| 27 Dec 2026 | Objections, writer (issue board 1, 2, 3, 5): the script's sentence used "more" for an increase; prices named Rook to visitors; the plan said a page takes its weakest step's label; the yardstick sentence put its answer second and items were marked "lightly reviewed". All accepted and fixed the same hour. Row 4 (rooms for longer lines and two more parts on "How we work it out") routed to the site builder with the UI designer's file as it stands: the lines wrap. | Craft principle and checked facts. | Producer |
| 27 Dec 2026 | Objection, writer: "a person reads the ranking and writes the steps" is untrue of how the pages were made. Accepted: the site says "we", and "How we work it out" says the team uses AI. | Ground rule: never claim the work is human-made. | Producer |
| 27 Dec 2026 | Objection, product lead: success check 4 cannot be run at a public address before release. Accepted: it is run on the built folder now and once more after hosting is switched on. | Checked fact: hosting is off. | Producer |
| 27 Dec 2026 | The product lead changed one clause of Idea in `concept.md` ("through Path of Building where it can count it") to match the promise already accepted. Kept, and listed for the owner at the checkpoint. | Idea is the owner's; the change follows a logged decision. | Producer |
| 27 Dec 2026 | Added by the producer as data builder: a "For scale" line on each skill page (a plain monster's Life at that level, from Path of Building's table). It answers part of "a scale for the damage number"; a boss's Life is not known to us and the page says so. | The owner found the drawing "sparse with the critical information"; a damage figure with nothing beside it tells a newcomer little. | Producer |
| 27 Dec 2026 | Grinding Gear Games' fan-site rules read (pathofexile.com/developer/docs, "Third-Party Notice"): the foot of every page carries their own sentence, word for word, in readable text; our own "not connected" line is retired. The site takes no money, carries no adverts and uses none of their art or logos. | Checked fact, read 27 Dec 2026. Closes the writer's gap 4-B and research Unknown 6. | Producer |
| 27 Dec 2026 | Idea accepted for the owner (proposed separately by the product lead and the writer): "Ask for this one on GitHub (free account)" on the page of a name that is not worked out. It opens a ready-filled GitHub issue. | It measures which names players want, which answers part of the product lead's objection that demand is unproven. Owner's to overturn. | Producer |
| 27 Dec 2026 | Objection, writer: "We work out the names asked for most first" promises an order the concept does not give. Accepted: the line reads "We count these when we choose what to work out next, and can't say when." | Checked fact: `concept.md`, the worked names are the owner's pick. | Producer |
| 27 Dec 2026 | The two GitHub labels the report buttons need, `played` and `asked`, were made on the repository by the producer. | An issue form only applies a label that already exists (research Note 2). Small and undone in one press. | Producer |
| 27 Dec 2026 | A private preview of the site exists as an artifact (the owner cannot open files in this folder from the Claude app). Checked in the viewer stand-in: its pages link to each other and its fonts load. | The owner reads in the Claude app. | Producer |
| 27 Dec 2026 | First playable handed back by the site builder: five skill pages, Home with search, the page for a name not worked out. Its own checks: 146 of 146 passed in one browser (Chromium) at three widths; its node tests 19 of 20, the one failure being two small sums in the data. | | Producer |
| 27 Dec 2026 | Issue board rows 7 to 12 (site builder): the weapon line's unfilled token (fixed in the data); sums that miss when keyed from the shown figures (fixed: a factor shows three decimals only where two would throw the sum off; the rule is now for the shown figures and 205 of 205 pass); two sentences of the contract that did not match the data (corrected); the reading on an attack page starts at step 1 (decided by the producer in the UI designer's place); two column widths (taken as built). Rows 13 and 14 routed to the writer. | Checked facts. | Producer |
| 27 Dec 2026 | Cut: "I have this" (a tick on each step). It is not in In version one, it adds a second control beside "I played this" that reads like it (the UI designer's own objection), and it needs the browser to keep data. | The owner's complaint about noise; nothing in the concept asks for it. Owner's to overturn. | Producer |
| 27 Dec 2026 | Refused for version one, site builder's ideas: a print sheet; remembering the chosen level (already cut in the plan review). Accepted: the build refuses a sum that misses (it is a test already; the builder may make the build stop on it). | Scope. | Producer |
| 27 Dec 2026 | The owner, at about 20:10 UTC: "Keep going till 5PM or done with project." | | Owner |

## Snapshots

None yet. The first is saved at the First playable checkpoint.

## Retro

Gathered as each job hands back its last brief. The producer's own answers and the proposed changes to the skill are added at the checkpoint.

- **UI designer.** Slowed by: files that overrule the screens (the glossary, the data contract) landed while it was mid-draft. Brief lacked: the contract's real shape and the ban list, and it cited a section by a number that was not its own. Change: start the UI designer after a first glossary and contract exist; name sections by title, not number.
- **Product lead.** Slowed by: the picks, the report route and the Staying alive method were open when it wrote the brief, so `concept.md` went stale within hours. Brief lacked: whether Idea could be touched; and the plan-review brief said "six success checks" when the file held four. Change: `jobs/product-lead.md` should have the producer send a one-line update brief in the same round a decision changes In, Out or a check; and say that an accepted, logged objection counts as agreement to change the file.
- **Writer.** Slowed by: the sentences to write were scattered through `screens.md` instead of gathered in one section; the page script changed during its pass. Brief lacked: who read the rankings (a person or a helper), and rooms for the new lines. Change: `jobs/writer.md` names a `writing.md` template that `templates/` lacks: add one (columns Text, Where, Limit, Number from); sentences a script writes should live where the writer may edit them.
