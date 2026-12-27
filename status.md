# Status

Owner: producer. First filled in Concept, at kickoff.

A new session starts cold and reads this file first. Update it at every checkpoint and whenever something in it changes.

## Stage

Design. Updated 27 December 2026, about noon US Central. The owner signed off the concept by telling the team to "develop this in full" and to "fulfill with your best ideas"; every stage after Concept now shares one checkpoint, at 5pm US Central (23:00 UTC) the same day. An hourly scheduled task restarts the work after any stop; a one-off wrap-up fires at 22:35 UTC.

## Done

- Kickoff terms agreed with the owner, 27 December 2026 (decision log below).
- A clickable concept drawing, `concept/drawing/index.html`: a home page, a worked skill (Comet), a found item (The Hallowed Monarch). Checked in a browser at four widths with no script errors. Its trade links for the three unique items build the same search Rook builds; the new staff and gear-slot links were not pressed. Nothing in it was played in the game.
- The sums behind the drawing, `concept/sums/`: Path of Building run without its window, for a level 41, 52 and 65 Sorceress. The page's own sum matches the calculator within 0.4% at every step. Not tested in game.
- Our own list of about 10,600 game pieces, `concept/lists/pieces.json`, made from Path of Building's open data.
- Earlier research and reviews, `concept/research/`.
- `concept.md`, completed by the product lead (27 December 2026). Signed off by the owner's instruction to develop in full, the same day.

## Open

Decisions the producer made for the owner, under "fulfill with your best ideas". Each is his to overturn at the checkpoint:

- Distance from convention: medium.
- Licence for our own work: MIT (`LICENSE`). The other real option is GPL-3.0, as Rook has.
- The five skills and two items worked out: see the decision log once chosen.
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

1. Design, now: researcher (`research.md`), writer (`feel-guide.md`, `glossary.md`) and UI designer (`screens.md`) at the same time. The producer, working as the data builder, chooses the skills, makes the sums repeatable (`tools/`) and writes `build-plan.md` with the contract for page data.
2. Plan review, one round, by the jobs that build from the plan. Accepted changes go to each file's owner.
3. First playable: the site builder makes the generator, the home page with search, and the Comet page from the contract; the reviewer runs what can run.
4. Full build: the other skill and item pages, staying alive, "I played this", final text.
5. Polish and release: reviewer, first-time player, fixes, `release-guide.md`, a private preview for the owner, the checkpoint at 5pm.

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

## Snapshots

None yet. The first is saved at the First playable checkpoint.

## Retro

Filled at the end of Polish and release.
