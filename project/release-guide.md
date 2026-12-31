# Release guide

Written by the producer (no release-guide job was staffed), 27 December 2026, for the owner. It describes the build saved under `snapshots/2026-12-27-polish/` on that day (commit `410ccd5`), which is the same as `docs/`. The team that made this site uses AI: code, text and the marks on the page were all made that way, and the numbers come from Path of Building.

## What was built

"AnarKit's RespeKit" is a website for Path of Exile 2 players whose character has stopped working. You look up the skill you use, or a unique item you found, and get what to do next, in order, with the sum behind every number. This is version one, built on 27 December 2026 for game version 1.0.1. It is finished as a set of files and **not public yet** (see Publish steps).

What is in it:

- **A home page** with a search box for 797 names (skills and unique items). Seven are worked out; each of the other 790 opens to the game's own words for it, marked "Not worked out yet", with a button to ask for it. The search also finds the support gems and named passives that are steps on a worked page, and opens that page at the step.
- **Five skill pages**: Comet, Lightning Arrow, Ice Strike, Lightning Spear and Boneshatter. Each has its steps in order with what each adds, three level tabs (41, 52, 65), the sum behind every step, a drawing of the passive tree path, the game's own wording on every gem and passive, links that open the official trade site with the search filled in, a first answer for staying alive, "If yours isn't working", and "I played this" on every step.
- **Two item pages**: Doedre's Tenure (keep or sell, with the sum on Comet and on Lightning Arrow) and The Hallowed Monarch (read from its wording: Path of Building cannot count its last line).
- **"How we work it out"**: where the numbers come from, what the three statuses mean (Theory, Adds up on paper, Seen working in game), what is left out, and that an AI team made it under your direction.
- **A "page not found" page**, and a foot on every page with Grinding Gear Games' required notice.

How it is made: the numbers are Path of Building's, run by scripts in `tools/`; the sentences are in `content/`; `site/build.js` turns both into the plain pages in `docs/`. The pages never work out a game number themselves.

## Placeholders and known issues

Nothing on the pages is a stand-in picture: the marks beside names are our own drawings and are final for version one. The gaps are these.

**Not tested by anyone (yours to try, or to accept)**

- Anything in the game. Every step is "Adds up on paper" or "Theory": none is "Seen working in game" until someone plays it and says so.
- Any trade link pressed. They are packed the same way as the ones you pressed in the first drawing.
- The reviewer's list of what only you can check: `playtest-checklist.md`, 12 steps, about 25 minutes.
- The GitHub forms behind "Report on GitHub" and "Ask for this one on GitHub", in a signed-in browser.
- The site on GitHub's hosting (it is off), on Windows, in Firefox or Safari, with a screen reader, and on a real phone (a phone-sized window was used).

**The look changed late.** On 27 December the surfaces went from blue-slate to a warm near-black with bronze rules, and a page's name is set in the game's serif small capitals. The first-time reader had taken the first look for "GitHub's dark theme or a developer's dashboard". It is yours to keep or reverse: ten colour values and one rule in `site/static/app.css`.

**Known limits of version one**

- Seven names are worked out, of 797.
- Four of the five skill pages are marked "lightly reviewed": their steps came from Path of Building's ranking and were read once. Comet had a second pass.
- At level 65 the pages assume a level 14 skill gem. A level 15 gem can be used from level 64, so your real figures can be a little higher.
- Boneshatter: our own sum lands up to 5 in 100 away from the calculator's figure at levels 41 and 52. The page shows the gap as its own line, "Not explained", and still reads "Adds up on paper". The reviewer would call it "Theory" until the gap is named: your call.
- Staying alive gives a first target only: Resistances at 75%, and Life for four of a boss's hits. The "four hits" is our judgement and is labelled Theory. We have no figure for a boss's Life.
- The Hallowed Monarch has no sum, and none of the minions it names is worked out.
- The passive tree drawing cannot be dragged or zoomed, and has no step-by-step picker. Its named passives open the game's wording when pressed, on the drawing or in the list under it.
- Orb prices are one day's figures (27 December 2026, the Conquerors of Wraeclast league). The pages say so. Nothing refreshes them yet.
- A page does not yet warn when the game has moved on from the version it was worked out for.
- There is no contact route but GitHub, and no place to post a copied report without a GitHub account.
- With scripts switched off in the browser, a name that is not worked out cannot show the game's words for it. The worked pages and "How we work it out" read in full without scripts.
- The three unique items named Grand Spectrum are told apart by their base in the lists ("Grand Spectrum, Ruby"), but typing "ruby" in the search finds nothing, and on a phone the search list breaks that row onto two lines.
- A visitor cannot tick off the steps they already have. The page says to start at the first step not yet done, and that the numbers are not their character's.

**Open questions only the game can answer**

- Comet: whether a Fire Infusion is reliably there for every cast in a real fight.
- Ice Strike: whether its hit counts as area damage for Concentrated Area.
- Boneshatter: which partner attack primes a boss for stun fastest.
- When the Resistance penalty after each act lands (the Staying alive targets assume the full −60%).

## Setup and run

You need nothing installed to look at the site. It is a folder of ordinary web pages.

**To look at it on your PC**

1. Open github.com/AnarKits/why-it-works in your browser. *You see the list of files.*
2. Press the green **Code** button, then **Download ZIP**. *A file named `why-it-works-main.zip` lands in Downloads.*
3. Right-click the zip, **Extract All**, **Extract**. *A folder `why-it-works-main` opens.*
4. Open the folder `docs` inside it and double-click `skills.html`. *The list of skills opens in your browser, with the pages along the top.*
5. First thing to try: type `comet`, press Enter, then press step 7. *The step opens and shows its sum, ending in 1,355 a second at level 65.*

The calculator does not run this way: browsers do not let a page opened from a folder load it, and the page says so. It runs once the website is switched on, or in the private preview.

To remove it, delete the zip and the folder. Nothing else was put on your PC.

Opened this way on Windows: not tested (it was opened from a folder on the team's Linux machine, in the Chromium browser).

**To rebuild the pages after a change** (only needed if someone edits the files under `site/` or `data/`)

Needs Node.js, the same one Rook uses. To check you have it: open a Command Prompt in the folder and type `node --version`; any version from 20 up is fine.

1. In the `why-it-works-main` folder, click the address bar, type `cmd`, press Enter. *A black window opens in that folder.*
2. Type `node site/build.js` and press Enter. *It lists the pages it wrote into `docs`.*
3. Type `node --test site/test/` and press Enter. *It ends with a line of counts; "fail 0" means every check passed.*

Run on Windows: not tested. Both commands were run on Linux.

**To work the numbers again after a game patch**

This is a job for a later session with the team, not for you by hand: it needs a Linux machine and about a minute a skill. `tools/README.md` says how. The script that sets it up from nothing, `tools/setup-work.sh`, was run on 27 December 2026 and reproduced Comet's figures.

## Publish steps

The site is **not public yet**. Switching it on is your decision and takes about two minutes. It costs nothing: GitHub's hosting is free for a public repository on a free account (read in GitHub's own help pages on 27 December 2026).

**Before you switch it on**

- Read "Placeholders and known issues" above and decide which you accept.
- Open the pages as in Setup and run and press a few trade links yourself. Nobody on the team pressed one.
- Once it is on, anyone with the address can read it. There is no private setting on a free account (not checked: stated from memory in the research notes). To take it down again, see the last step.

**Steps**

1. Sign in to GitHub and open github.com/AnarKits/why-it-works.
2. Press **Settings** (top row of the repository), then **Pages** in the left column.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Under **Branch**, choose `main` and the folder `/docs`, then press **Save**. *The page says a site is being built. This is the step that makes it public.*
5. Wait a minute or two and reload the Pages setting. *It shows "Your site is live at https://anarkits.github.io/why-it-works/".*
6. Open that address. Try the search, a skill page, an item page, and a made-up address such as `…/why-it-works/nothing-here` to see the "page not found" page. Not tested: the team could not switch hosting on, so links and the not-found page were only checked from a folder and a local server.
7. Reports from "I played this" arrive under **Issues** with the label `played`; requests from "Ask for this one" arrive with the label `asked`. Both labels were made on 27 December 2026. Not tested: whether GitHub puts the label on an issue sent by a visitor (it needs a signed-in browser). If reports arrive without one, they are still there, just unsorted.
8. To take the site down: **Settings**, **Pages**, set the branch to **None**, **Save**.

**What goes public:** the whole repository already is public. The website itself is only the `docs` folder. Nothing private of yours is in either: the files call you "the owner" and hold no email address.

**If anyone asks whether AI was used:** yes. The code, the text, the marks and the page layouts were made by an AI team that you directed; the numbers are Path of Building's, run by that team. The site's own "How we work it out" page says so.

**Licences to keep with the files:** `LICENSE` (MIT, for our own work: your choice to confirm or change), the fonts' licence files in `docs/assets/fonts/` (SIL Open Font License: the fonts may be used and shipped free, and must keep their licence file beside them), and the credit to Path of Building (MIT) in `README.md`.

## Likely errors

1. **The pages open as plain black-on-white text with no layout.** You opened `index.html` from inside the zip without extracting it, so the page cannot find its styles. Right-click the zip, **Extract All**, and open the page from the extracted folder. If it still happens, note which page and which browser.
2. **After switching hosting on, the address says "404" or "There isn't a GitHub Pages site here".** GitHub needs a minute or two for the first build. Reload the **Settings, Pages** screen until it shows the green "Your site is live" line. If it never does, check that the branch is `main` and the folder is `/docs`, press **Save** again, and copy what the screen says.
3. **A trade link opens the trade site with an error or no search filled in.** Nobody on the team pressed these links: they are built the same way as the ones you pressed in the first drawing, for the league "Conquerors of Wraeclast". A new league or a change on the trade site breaks them. Note which page and which link, and what the trade site showed.
4. **"Report on GitHub" opens a sign-in page.** That is GitHub asking for an account; the report is filled in after signing in. With no account, use "Copy this report" beside it.
5. **`node` "is not recognized" when rebuilding.** Node.js is not installed on that PC. It is only needed to rebuild pages, not to read them. Install the LTS version from nodejs.org, close and reopen the Command Prompt, and try again.

## How to resume

Keep the repository: it is the whole project. To pick it up again, start a new conversation, attach github.com/AnarKits/why-it-works and say "continue Why it works". The team reads `status.md` first: it records the stage reached, what is open, every decision, and what comes next. The last build that was checked is under `snapshots/`, named in `status.md` under Snapshots.

After a game patch, ask for "the sums run again": each page carries the game version it was worked out for. It does not yet warn by itself when the game has moved on.
