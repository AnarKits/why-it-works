# AnarKit's RespeKit

A free, public build site for Path of Exile 2, in the making. (Until 29 December 2026 it was called Why it works; the repository keeps that address.)

It opens on the passive tree: pick a class and an ascendancy, then spend your own points and gems, or open one of the builds. Path of Building's own engine does the sums, in your browser.

You start from one thing you like, a skill gem or a unique item you just found. The site works a build up from there: what to do next, in order, what each step adds, what it costs, and the sum behind every number, so you can check it yourself.

**Where it stands (29 December 2026):** built and not yet released. 104 skills and two unique items (Doedre's Tenure, The Hallowed Monarch) are worked out, 28 builds have a page, and there is a calculator to change them or plan your own; the other 691 names are searchable and show the game's own wording. The numbers are sums run in Path of Building for game version 1.0.1. Nobody has played them in the game yet, and the public website is not switched on.

To look at it: download this repository and open [`docs/index.html`](docs/index.html) in a browser. [`release-guide.md`](release-guide.md) has the steps.

## How sure we are

Every claim carries one of three statuses:

- **Theory:** each link rests on the game's own wording; something is still open.
- **Adds up on paper:** the sum is shown and Path of Building agrees.
- **Seen working in game:** a named player did it.

## What is in this folder

- [`docs/`](docs/): the website as it will be served. Made by `node site/build.js`; do not edit it by hand.
- [`site/`](site/): the page maker, its templates, styles, script and tests (`node --test site/test/`).
- [`data/`](data/): the page data the site is made from, one file a page, with every sum.
- [`content/`](content/): the sentences and step lists a page is written from.
- [`tools/`](tools/): how the numbers are made from Path of Building ([`tools/README.md`](tools/README.md)).
- [`concept.md`](concept.md), [`build-plan.md`](build-plan.md), [`screens.md`](screens.md), [`feel-guide.md`](feel-guide.md), [`glossary.md`](glossary.md), [`writing.md`](writing.md), [`research.md`](research.md): the brief, the plan, the screens, the voice, the names, the fixed text and the checked facts.
- [`status.md`](status.md): the stage, and where the earlier notes are.
- [`release-guide.md`](release-guide.md): what was built, what is unfinished, and how to switch the website on.
- [`review.md`](review.md), [`test-report.md`](test-report.md), [`playtest-checklist.md`](playtest-checklist.md), [`first-read.md`](first-read.md): the independent review, what was tested and what was not, the checks only a player can make, and a first-time reader's notes.
- [`snapshots/`](snapshots/): the last build that was checked, as it stood at the checkpoint.
- [`concept/`](concept/): the first drawing, the sums behind it and earlier research.

The team that makes this uses AI, directed by the project's owner. Code, text and marks were made that way; the numbers are Path of Building's.

## Credits and sources

On the site these are on one page, `credits.html`, with every licence in full.

- Sums are made with [Path of Building for Path of Exile 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) (MIT licence), and the list of game pieces comes from its open data.
- Fonts: Saira, Hanken Grotesk and Bricolage Grotesque, each under the SIL Open Font License; their licence files sit beside them in `docs/assets/fonts/`.
- Orb prices come from poe.ninja's economy lists. One job on GitHub reads them hourly and publishes a price file; the pages take their prices from that file when they are made (today's are from 27 December 2026) and nothing refreshes them yet. A visitor's device never asks poe.ninja for anything.
- Game text and names belong to Grinding Gear Games, and none of its art or logos is used. This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
- Links to the official trade site are built on the page and only ever pressed by a person.

Our own work is under the MIT licence (`LICENSE`).
