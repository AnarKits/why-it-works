# Research

Owner: researcher.

**Platform and versions these notes are for:** a static website on GitHub Pages (free plan, public repository `AnarKits/why-it-works`, branch `main`); Path of Exile 2 version 1.0.1 or later (released 1.0 on 11 December 2026); Path of Building for PoE2 version 0.28.1 (24 December 2026, the local copy); the `@fontsource` font packages at version 6.0.1.

**Rounds of work**

- 27 December 2026, Design stage: web search and page reading worked. About 12 minutes. Each line below says how it was checked: **proven here** (run on this machine for this project), **read** (in a dated source, link given), or **unverified** (remembered, or seen only in a search summary).

Sites that refused an automated reader this round, not retried and not worked round: `exljbris.com` (a "please wait while your request is being verified" page). Pages that loaded but are drawn by script, so only an empty shell came back: `pathofexile2.com/community/post/683` (the new PoE2 patch-notes forum).

---

## Notes

### Note 1. Publishing the site on GitHub Pages (asked by: site builder)

27 December 2026. Feeds: where the generator writes its files, how links are written, what the owner must press at release.

**Answer: put the finished files in a `docs/` folder on `main`, with an empty file `docs/.nojekyll`, and write every link as a relative link. The owner switches the site on with one setting. Nothing costs money.**

| Point | Answer | How checked |
| --- | --- | --- |
| Simplest way | Settings, Pages, Build and deployment, Source: **Deploy from a branch**; branch `main`, folder `/docs`. The only folders offered are `/` (the whole repository) and `/docs`. | read: [configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), 27 Dec 2026 |
| First page | `docs/index.html`. The entry file "must be at the top level of the source folder". | read: [creating a Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site), 27 Dec 2026 |
| Switch off GitHub's own page builder (Jekyll) | An empty file named `.nojekyll` "in the root of your publishing source", so `docs/.nojekyll`. Without it, files and folders whose names start with `_` are skipped (this last part unverified, from memory). | read: same page |
| How long a change takes | "up to 10 minutes" after a push. | read: same page |
| The address | `https://anarkits.github.io/why-it-works/` (the pattern is `https://<owner>.github.io/<repositoryname>`). The `AnarKits` part may be typed in any case; the path after it is case-sensitive (unverified). | read: [what is GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), 27 Dec 2026. Not proven: the site is switched off. |
| Is it on now? | No. The repository reports `has_pages: false`, public, default branch `main`, issues on. | proven here: `gh api repos/AnarKits/why-it-works`, 27 Dec 2026 |
| Relative links | **Yes, required in practice.** The site sits under `/why-it-works/`, so a link that begins with `/` (for example `/css/site.css`) points at `anarkits.github.io/css/site.css`, which is outside our site and not found. Write `css/site.css`, `../index.html`, `./`. Relative links also let the same files open from a folder on disk and survive a rename. | read (the address pattern) plus reasoning; **not tested**. To settle before release: serve a folder named `why-it-works` from its parent (`python3 -m http.server`) and click through. |
| Custom "not found" page | A file `404.html` in the publishing source (`docs/404.html`). The docs page does not say "top level" in so many words; top level is the standard place (unverified wording). | read: [custom 404 page](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site), 27 Dec 2026 |
| Trap in the 404 page | It is shown for a missing address at **any depth** (`/why-it-works/skills/x/y`), so relative links inside it break. `404.html` alone should use full paths beginning `/why-it-works/` for its stylesheet, fonts and links. | unverified: reasoning, not tested |
| Limits | Repository: 1 GB recommended. Published site: no larger than 1 GB. Traffic: soft limit 100 GB a month. Builds: soft limit 10 an hour. A deploy stops after 10 minutes. Heavy use can get a `429` answer. Over the limits, GitHub may stop serving the site or send "a polite email". | read: [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), 27 Dec 2026 |
| Rules of use | Not for running an online business or shop, and not for taking passwords or card numbers. A free fan resource is within this. | read: same page |
| Cost | Free for a public repository on a free account ("for a repository owned by a GitHub Free account, the repository must be public"). A custom domain name would cost money and is not needed. | read: creating a Pages site, 27 Dec 2026 |

**The other way, GitHub Actions** (keep as a fallback): Source set to "GitHub Actions", and a workflow that uses `actions/configure-pages@v5`, `actions/upload-pages-artifact@v4`, `actions/deploy-pages@v4`, with permissions `pages: write` and `id-token: write`, environment `github-pages`. Read: [custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), 27 Dec 2026. More parts that can break; its one gain is that built files stay out of the repository. Not recommended for a one-day build.

**What only the owner can switch on**

- **The Pages setting itself.** This session cannot read or change it: `gh api repos/AnarKits/why-it-works/pages` is refused ("Access to this GitHub API path is not permitted through this proxy"). Proven here, 27 Dec 2026. The owner does it in the browser: Settings, Pages, Source "Deploy from a branch", `main`, `/docs`, Save. This matches the decision that switching it on is the release.
- Once on, the site is public to anyone with the address. A private Pages site is not available on a free account (unverified, from memory), so the owner's private preview has to be something else: the same files opened from disk or sent as a zip. Relative links make that possible.
- Possible trap (read, effect not tested): GitHub's docs say a branch-published site rebuilds on a push when "someone with admin permissions and a verified email address has pushed to the publishing source". If a push from a helper session ever fails to update the live site, the owner pressing Save on the Pages setting again, or the Actions route above, gets round it.

### Note 2. "I played this" with no server and no cost (asked by: site builder, product lead)

27 December 2026. Feeds: line 9 of In version one in `concept.md` ("somewhere free for reports to go: not decided").

**Answer: a link to a new GitHub issue can carry the title and the text. Do not put labels in the link. The visitor needs a GitHub account. Recommended: an issue form that carries the label itself, plus a "Copy this report" button for players without an account.**

| Point | Answer | How checked |
| --- | --- | --- |
| Pre-fill through the address | `https://github.com/AnarKits/why-it-works/issues/new?title=...&body=...` Documented parameters: `title`, `body`, `labels`, `milestone`, `assignees`, `projects`, `template`. | read: [creating an issue, "from a URL query"](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue), 27 Dec 2026 |
| **Labels in the link: a trap** | "You must have the proper permissions for any action to use the equivalent query parameter", with labels as the example; a link the visitor lacks permission for gives a "404 Not Found" page. A visitor cannot add labels. In practice GitHub may simply drop the label (unverified, from memory); the docs say 404, so do not risk it. | read: same page |
| How to label anyway | An issue form file, `.github/ISSUE_TEMPLATE/played.yml`, with top-level keys `name`, `description`, `body` and `labels: ["played"]`. Labels in the form are "automatically added to issues created with this template", but only if the label already exists in the repository. Link: `.../issues/new?template=played.yml&title=...`. The same docs page says query parameters can also fill the form's own fields (by each field's `id`). | read: [syntax for issue forms](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms) and the page above, 27 Dec 2026. **Not tested**: needs a signed-in browser and the file on `main`. |
| Labels that exist today | accessibility, bug, documentation, duplicate, enhancement, good first issue, help wanted, invalid, question, wontfix. **No `played` label yet**: it must be created first (Issues, Labels, New label; or the builder tries `gh api` and falls back to the owner). | proven here: `gh api repos/AnarKits/why-it-works/labels`, 27 Dec 2026 |
| Length of the link | Tested signed out, from this machine, against the real repository. Whole address 6,065 characters: accepted and carried through the sign-in step. 8,065: sign-in page shown but **the filled-in text is lost**. 8,215 and longer: error "414 URI Too Long". GitHub's docs name the 414 error and give no number. **Keep the whole encoded link under 2,000 characters**; a report (skill, step, level, game version, worked or not, one line) is a few hundred. | proven here: `curl`, seven lengths, 27 Dec 2026 |
| What the visitor needs | A free GitHub account, signed in. Signed out, the link goes to `github.com/login` first. The report is public and shows their GitHub name. Nothing is sent until they press Submit. | proven here (the redirect); the rest read |

**Free ways that need no account from the visitor, each with its catch**

| Way | Catch |
| --- | --- |
| "Copy this report" button: puts the same ready-made text on the clipboard, to paste on Reddit, Discord or anywhere | Reaches us only if they post it somewhere we look. No cost, no service, no rule to check. |
| A `mailto:` link with subject and text filled in | Needs the project's own mailbox, which does not exist yet (Open in `status.md`). The address is public on the page (spam). The visitor's email address reaches us. Works only where a mail app is set up, often not on a gaming PC. Reports are private, so nobody else can build on them. |
| A hosted form (Google Forms, Tally, Formspree and the like) | A third company holds the reports. The owner must open an account. Free plans have caps and their terms were **not read** (unverified). Reports are not public. |
| GitHub Discussions | Also needs a GitHub account; no gain. |

**Recommendation:** the issue form link as the main button, worded so the cost is plain ("Report on GitHub: needs a free account"), and beside it "Copy this report". Why: free, no server, public and reusable, the owner sorts reports with labels, and the pre-filled text names the exact step, level and game version so a one-press report is still useful. Honest catch: most players have no GitHub account, so expect few reports through it. Add `mailto:` when the mailbox exists.

### Note 3. Fonts we may keep in the repository (asked by: UI designer, site builder)

27 December 2026. Feeds: the two typefaces in the feel direction.

**Answer: all four are under the SIL Open Font Licence 1.1 and may be self-hosted. Keep each licence file beside the font files. Fontin: do not use.**

| Typeface | Licence | Copyright line and reserved name | How checked |
| --- | --- | --- | --- |
| IBM Plex Sans | SIL OFL 1.1 | "Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"" | read: the licence text, [IBM/plex LICENSE.txt](https://raw.githubusercontent.com/IBM/plex/master/LICENSE.txt), 27 Dec 2026 |
| Alegreya | SIL OFL 1.1 | "Copyright 2011 The Alegreya Project Authors"; no reserved name | read: [Alegreya OFL.txt](https://raw.githubusercontent.com/huertatipografica/Alegreya/master/OFL.txt), 27 Dec 2026 |
| Alegreya SC | SIL OFL 1.1 | Same project as Alegreya (unverified that the same file covers it); the npm package's licence field says `OFL-1.1` | proven here: `npm view @fontsource/alegreya-sc license`, 27 Dec 2026 |
| Alegreya Sans | SIL OFL 1.1 | "Copyright 2013 The Alegreya Sans Project Authors"; no reserved name | read: [Alegreya Sans OFL.txt](https://raw.githubusercontent.com/huertatipografica/Alegreya-Sans/master/OFL.txt), 27 Dec 2026 |

What the licence text allows and asks (read in the IBM Plex copy, which is the standard text): free "to use, study, copy, merge, embed, modify, redistribute, and sell" copies; the font may not be sold by itself; **every copy passed on must include the copyright notice and the licence**; a changed version may not use a reserved name; the font stays under this licence and no other.

What that means for us:

- Self-hosting the files in a public repository is allowed. It is passing copies on, so **put each font's `LICENSE` file in the same folder** (for example `docs/fonts/LICENSE-ibm-plex.txt`, `LICENSE-alegreya.txt`, `LICENSE-alegreya-sans.txt`) and credit the fonts in the README.
- The fonts are **not** covered by the project's MIT licence. One line in the README should say the files in `docs/fonts/` are under the SIL OFL 1.1. This is a licence condition (credit, keep the licence), so it is the owner's to accept; it is the same kind Rook already accepts for OFL material.
- Use the files as shipped. Do not cut them down or rename them ourselves: for IBM Plex that could count as a changed version under a reserved name (unverified reading; not a lawyer).

**Where the ready woff2 files come from** (proven here, 27 Dec 2026):

- `npm view @fontsource/ibm-plex-sans version` answers `6.0.1`. `npm view @fontsource/alegreya-sc version` answers `6.0.1`. Also at 6.0.1, licence `OFL-1.1`: `@fontsource/alegreya`, `@fontsource/alegreya-sans`, `@fontsource/alegreya-sans-sc`, `@fontsource/ibm-plex-mono`.
- Inside each package (`npm pack <name> --dry-run`): a `LICENSE` file and `files/<name>-latin-<weight>-normal.woff2`, each about 23 to 33 kB. Seen: IBM Plex Sans 400, 500, 600, 700; Alegreya 400, 500, 600, 700; **Alegreya SC 400, 500, 700 (no 600)**; **Alegreya Sans 400, 500, 700 (no 600)**. Italics and other weights were not listed (unverified).
- To fetch: `npm pack @fontsource/alegreya-sc`, unpack, copy the wanted `files/*.woff2` and `LICENSE` into `docs/fonts/`. Load them with our own `@font-face` rules and relative paths. Do not link a font service: the site should contact nobody else.
- Not checked: whether IBM Plex Sans lines its numbers up in columns with `font-variant-numeric: tabular-nums`. If it does not, `@fontsource/ibm-plex-mono` exists for the number columns.

**Fontin (exljbris): unclear, so not used.** The foundry's own site refused an automated reader. Search summaries of other sites' copies (not opened, unverified) disagree with each other: an older notice is said to allow use on a web page with a credit but adds "This font may not be distributed or sold -not online nor on any media- without my permission"; Font Squirrel is said to list a different agreement that forbids making the font "accessible to any other third parties". A font file in a public repository is distribution. Do not use Fontin.

### Note 4. Game facts (asked by: data builder)

27 December 2026. PoE2 only. Feeds: staying alive (Resistance targets), the game version and date printed on every sum, the league in trade links.

| Fact | Answer | How checked |
| --- | --- | --- |
| Cap on elemental Resistance | **75%** for a player by default. Path of Building's game data has `base_maximum_all_resistances_% = 75`, and a hard ceiling of 90 (`MaxResistCap = 90`) that items and passives can raise it towards. | proven here in the local Path of Building 0.28.1 copy: `src/Data/Misc.lua` lines 290 and 392, `src/Modules/Data.lua` line 261. Second source: search summaries of 1.0 guide sites say the same (not opened, unverified). |
| Resistance penalty: the total | **60% off Fire, Cold and Lightning by the end of the campaign; none on Chaos.** Path of Building sets `FireResist`, `ColdResist`, `LightningResist` to `resistancePenalty or -60` and `ChaosResist` to 0. | read: Path of Building 0.28.1, `src/Modules/CalcSetup.lua` lines 1005 to 1008. **No official second source**: see below. |
| Resistance penalty: when | Path of Building's list, rewritten for six acts: Act 1 (0%), Act 2 (-10%), Act 3 (-20%), Act 4 (-30%), Act 5 (-40%), Act 6 (-50%), Endgame (-60%). Read plainly: 10% more each time an act is finished. | read: Path of Building 0.28.1, `src/Modules/ConfigOptions.lua` line 43. **Timing in Acts 5 and 6 is unverified**: see below. |
| Game version and date | **1.0.1 or a later small patch.** 1.0.0 patch notes were posted on 7 December 2026 and the game launched on 11 December 2026. Path of Building 0.28.0 (24 December 2026) lists "Update 1.0.1 passive tree nodes". The exact newest patch letter and its date were **not found**. | read: [forum thread 4023062](https://www.pathofexile.com/forum/view-thread/4023062), 27 Dec 2026 (title "Content Update 1.0.0 — Path of Exile 2: Full Release", dated Dec 7, 2026); Path of Building `changelog.txt`; Rook's `data/game-version.json` (launch 2026-12-11T20:00:00Z) |
| Trade league name | **"Conquerors of Wraeclast": confirmed**, started 11 December 2026 with 1.0. | read: search results of 27 Dec 2026, several gaming news sites agreeing in their headlines (Dot Esports, MassivelyOP, KeenGamer, PoE Vault). Not seen on a Grinding Gear Games page: the forum post that loaded does not name it. The exact spelling the trade site uses in its address was not checked by machine (never visited); the owner pressed the drawing's trade links and they worked. |

**The penalty in detail: what is and is not known**

- The official 1.0.0 patch notes do **not** give the penalty's steps. Rook's notes of 9 December 2026 (`rook/docs/app-notes.md`, the 0.37.0 entry), written after reading the notes in a browser, say so in those words. Today the forum thread loaded but only points to the new patch-notes site, which came back empty to a machine reader.
- A search on 27 December 2026 found guide sites that agree on -60% in the endgame and **disagree or admit doubt** about Acts 5 and 6: one says the steps follow area level and -50% can arrive before Act 6; one says it is "assuming the -60% total still holds"; one says the Act 5 and 6 steps "are not published". These were search summaries only (pages not opened), and such sites may copy Path of Building or each other, so they do not count as a second source.
- **So: the 60% total rests on one good source (Path of Building, kept current to 1.0.1) and stays "unverified by a second source". The step-by-act timing is unverified.** What settles both in five minutes: the owner looks at the Resistance lines on the character sheet just before and just after finishing an act (already on the Waiting list in `status.md`).

**What this means for the build**

- State the Resistance target as **the number the game shows on the character sheet** ("75% Fire, Cold and Lightning shown in game"). The game's own sheet already has the penalty taken off, so the target needs no penalty table and is right whatever the steps are.
- Where a sum needs "how much Resistance your gear must add" (75 plus the penalty, so 135 from gear and passives at the end, less any campaign rewards), show the penalty as its own factor with its source, "Path of Building's figure", and give that step the label **theory** until the owner has seen it in game.
- The three level tabs (41, 52, 65): which act a level-41 or level-52 character is in, and so which penalty applies, is **not known**. Do not print a penalty per level tab as fact.

---

## Changed names

| Old | New | Source |
| --- | --- | --- |
| PoE2 campaign: four acts and Interludes (early access) | Six acts, Interludes removed (1.0) | Rook's notes of 9 Dec 2026 from the 1.0.0 patch notes; Path of Building's six-act penalty list |
| Path of Building penalty list in early-access wording | "Act 1 (0%)" to "Act 6 (-50%)", "Endgame (-60%)"; setting name `resistancePenalty`, default the last entry | Path of Building 0.28.1 |
| PoE2 patch notes on the pathofexile.com forum | Now at `pathofexile2.com/community/post/683` and after ("You will find all Path of Exile 2 Patch Notes posted at this location going forward") | forum thread 4023062, read 27 Dec 2026 |
| Pages actions at older version tags | `configure-pages@v5`, `upload-pages-artifact@v4`, `deploy-pages@v4` | GitHub docs, 27 Dec 2026 |

## Rules

- **GitHub Pages** (27 Dec 2026, read): free for a public repository; not for an online business or shop; no passwords or card numbers; the limits in Note 1. Our use fits.
- **GitHub Issues as a report box** (27 Dec 2026, read): reports are public, need an account, and the reporter's GitHub name shows. Say so beside the button.
- **Fonts** (27 Dec 2026, read): SIL OFL 1.1 for all four; keep the licence file with the font files; credit them; they stay outside the MIT licence. Owner to accept.
- **Fontin** (27 Dec 2026): site refused, terms unclear. Not used.
- **Path of Building's data** (MIT): already the project's base; not re-read this round.
- **Disclosing AI-made content:** no store or workshop is involved, so no store rule applies. GitHub Pages was not found to have one (not searched for specifically: unverified).
- **Grinding Gear Games' rules for fan sites** (use of the game's name and wording): not asked this round and **not checked**. See Unknowns.

## Unknowns

1. **The Resistance penalty in 1.0, total and steps, from an official or in-game source.** Looked: forum thread 4023062 (points elsewhere), `pathofexile2.com/community/post/683` (empty to a machine), `poe2db.tw/us/Resistance` (a list of modifiers, no rule), web searches "Path of Exile 2 1.0 resistance penalty -10% after each act six acts -60%". Settles it: the owner's character sheet before and after an act boss.
2. **The newest game patch number and its date.** Looked: the PoE2 forum index (shows posters and times only, last patch-notes post 12 Dec 2026), the new patch-notes site (empty to a machine). Settles it: the owner reads the version on the game's login screen, or opens the patch-notes page in a browser. Until then print "1.0.1" with Path of Building's date.
3. **Whether the issue form link fills its fields and applies the label** for a signed-in visitor without rights. Settles it: once `played.yml` and the `played` label are on `main`, the owner (or anyone signed in) presses one link.
4. **Whether relative links and the 404 page behave under `/why-it-works/`.** Settles it: a local server one folder up, before release; then one look at the live address after the owner switches Pages on.
5. **Fontin's real terms.** `exljbris.com` refused. Not needed: we do not use it.
6. **Fan-site rules of Grinding Gear Games: settled 27 Dec 2026** (added by the producer from a read of pathofexile.com/developer/docs, "Third-Party Notice", and the terms of use). Every public application should carry, in a visible location, the sentence "This product isn't affiliated with or endorsed by Grinding Gear Games in any way." A project may not be presented as developed or authorised by them; their logos may not be used "in a way that imitates official platforms"; their intellectual property may not be used "to generate commercial revenue". A link to their website may not use their logo or trade mark as part of the link (terms, clause 24). No fan-kit page exists (404). Nothing was found about a plain link to the trade site that a person presses. The terms page came back cut short at about four fifths; the quotes are from the part read in full.
7. Unverified small points, marked in the notes: names starting with `_` under Jekyll; case of the address path; private Pages on a free plan; tabular numbers in IBM Plex Sans; italics and extra weights in the font packages.

## Playbook start: GitHub Pages from a `/docs` folder

No separate playbook file was written this round (the brief allowed one file). What a later project could reuse, with its standing:

- Finished files in `docs/` on `main`; `docs/index.html` first; empty `docs/.nojekyll`. (read)
- Every link relative; `404.html` alone uses full paths from `/<repository>/`. (reasoned, not tested)
- The address is `https://<owner>.github.io/<repository>/`. (read)
- Only the owner can switch Pages on; a cloud helper session is refused the Pages API. (proven here)
- New-issue links: under 2,000 characters; no `labels=` in the link; a form file carries the label; the visitor must be signed in. (length and sign-in proven here; the rest read)
- Fonts from `@fontsource/<name>`, `files/*-latin-<weight>-normal.woff2`, with the package's `LICENSE` copied alongside. (proven here)
