# Status

Owner: producer. First filled in Concept, at kickoff.

A new session starts cold and reads this file first. Update it at every checkpoint and whenever something in it changes.

## Stage

Concept. Updated 27 December 2026. Waiting for the owner's sign-off on `concept.md`.

## Done

- Kickoff terms agreed with the owner, 27 December 2026 (decision log below).
- A clickable concept drawing, `concept/drawing/index.html`: a home page, a worked skill (Comet), a found item (The Hallowed Monarch). Checked in a browser at four widths with no script errors. Its trade links for the three unique items build the same search Rook builds; the new staff and gear-slot links were not pressed. Nothing in it was played in the game.
- The sums behind the drawing, `concept/sums/`: Path of Building run without its window, for a level 41, 52 and 65 Sorceress. The page's own sum matches the calculator within 0.4% at every step. Not tested in game.
- Our own list of about 10,600 game pieces, `concept/lists/pieces.json`, made from Path of Building's open data.
- Earlier research and reviews, `concept/research/`.
- `concept.md`, first full draft (27 December 2026). Not yet signed off.

## Open

Waiting on the owner:

- Sign-off on `concept.md`: what version one is, and the feel (direction and Distance from convention).
- Which five skills and two items version one works out (Comet and The Hallowed Monarch are the two drawn so far).
- The licence for our own work. Producer's pick: MIT. The other real option: GPL-3.0, as Rook has.
- In the game: does a Fire Infusion from Living Bomb double the next Comet as the gem text says? And is the Resistance penalty at the end of the campaign 60%, as Path of Building counts it?
- A contact mailbox of its own for the project (never the owner's own address).

The feel direction the owner picked on 27 December 2026 (kept here for the writer's second pass, because no other file holds it):

- **Direction: the drawing as it stands in `concept/drawing/index.html`.** A quiet, dark, text-first page set in Alegreya and Alegreya Sans. One column of plain sentences, with the numbers carried in small tables. Our own simple marks (a diamond for a gem, a ring for a passive, a box for an item), no game art, no mascot. Parts players know from other tools are kept where they help: a passive tree in dots and lines, gear slots, a card with the game's own words when a name is tapped.
- **What it draws on:** the owner's own words (below, in the decision log), and layout ideas only from his screenshots of poe.ninja, Mobalytics, Maxroll and Path of Building. None of their content, data or art.
- **Distance from convention proposed:** medium. A familiar frame (search, tree, gear slots, tooltips) with a voice of its own (ordered steps, each with its sum shown, in plain words). The owner has not yet chosen the level.
- **His reasons, in his words:** the old look was "horrific due to how noisy the page is visually"; the quiet redraw "still feels sparse with the critical information somehow"; "the mascot thing is tonally contrasting with the mature themes of the game".

Unfinished in the drawing, for Design to settle: staying alive (Life and Resistance targets), a scale for the damage number, what to play before level 41, item prices.

## Next

1. Producer: bring `concept.md` to the owner for sign-off, with the open decisions above.
2. Writer, second pass: write `feel-guide.md` from the direction above and the Distance the owner chooses, with a first ban list. Show the owner the guide.
3. Design, in this order: researcher (`research.md`: Path of Building's data and how it is run, the trade site's links, GitHub's free hosting, what changes with a game patch); writer (`glossary.md`) and UI designer (`screens.md`) together; builder (`build-plan.md`); plan review; sign-off together with the first usable version.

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
| 27 Dec 2026 | Rook (the overlay) is parked. Its hourly price job on GitHub keeps running; this project reads orb prices from the file it publishes. | | Owner |

## Snapshots

None yet. The first is saved at the First playable checkpoint.

## Retro

Filled at the end of Polish and release.
