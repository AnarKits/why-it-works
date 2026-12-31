# Code: can it change safely, and will it run in public?

**What it is for:** redesigning without breaking sums or saved links.

**Verdict:** works with faults. It will run in public. Shared links are weak, and no test operates the calculator page.

**Keep**
- The page maker: 511 files in 2.5 seconds, identical twice running, matching `docs/`.
- Repacking the engine from the repository gave an identical file.
- The engine loads only when a skill is picked.

**Faults**

| What happens | How to see it | Cause | Harm | Fix |
|---|---|---|---|---|
| A shared link can silently change build | One Shield Wall link: 3,009 damage with the 28 December trees, 3,977 with today's, no message (twice each). Eight skills' suggested trees changed since, by 8 to 60 of 88 passives | A link stores the tree's name ("hard"), not its passives or a version: `calc.js:55`, `:85` | High once public | Medium |
| One missing passive discards the whole build, and the link leaves the address bar | A link with one unknown passive opened the plain skill (twice). A tree with no skill opened empty (once) | All-or-nothing reading: `calc.js:153`, `:157`; `own.js:60` | High at the next game patch | Medium |
| A redesign can break the calculator while every test passes | Tests run the engine and parts of 5 of 19 calculator scripts, never `calc.js` (80 KB); some only search its text | No browser check in the repository | High | Medium |
| A new part of a build must be added by hand in many places | Separate lists for link, undo, level, hit, class, skill and start over | `calc.js:55`, `:273`, `:298`, `:301`, `:463`, `:467`, `:481`. Ten other scripts change the build directly, in 47 places | Medium | Medium |
| A failed build leaves `docs/` nearly empty | One bad data file: 150 entries became 3 (twice, scratch copy). Git restores it | `build.js:126` empties the folder before all data is read | Low | Small |

**Better way**

1. **Links that hold the build. Do this first.**
   - On screen: an old link opens with what still exists and names what is gone.
   - How: store the passives, a format number and the tree's version. One file reads and writes links, from one list of what a build is. Old links stay readable.
   - Already works: Path of Building stores the tree version in each build; our engine reads it (`treeserver.lua:41`).
   - In exchange: seven lists become one; the test link grows from 121 to 542 characters.
   - Risk: links already shared can't say which tree they meant, so do it before release.
   - Size: medium.
2. **One browser check before the redesign.**
   - On screen: nothing.
   - How: one script picks a skill, takes a point, undoes it, changes level, reloads a link and saves a `.build` file, at both sizes. It compares figures, not looks.
   - Already works: [Playwright](https://playwright.dev/).
   - In exchange: tests that only search the code's text go.
   - Risk: a development tool to install; the site needs none.
   - Size: medium.
3. **Build beside, then swap.** Replace `docs/` only after a full success. Common practice, no source looked up. Nothing goes. Risk: low. Size: small.

**Leave alone**
- **Dead styling and words:** 13 of 1,335 style rules and 22 calculator texts look unused.
- **Long lines:** 202 of `calc.js`'s 510 lines pass 160 characters. Split only what changes.
- **Size of `docs/`:** 75 MB, about 17 MB compressed. Pages are 65 MB, 15 MB of it the tree backdrop repeated on 125 pages. [GitHub allows](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) 1 GB.

**Running in public**
- **Traffic:** a first calculator visit is about 4.5 MB. GitHub's soft 100 GB a month is roughly 22,000 of them.
- **Engine:** in Node here, about 2.5 seconds to start and 300 MB for the whole process.
- **Tests:** nothing runs them on a push.
- **Fresh checkout:** no single file lists the needs (Node, Python, numpy, g++, Emscripten).

**Question for the owner:** when a patch removes passives, what should an old link do?
- **A. Open what still exists and name what is gone (my pick: the player keeps most of the build).**
- B. Open nothing and say why.
- C. Show the old build as a picture, without new sums.

**Not checked:** a real phone; GitHub's compression and caching; mixed old and new files during an update; the full test suite; a `.build` file in the game. Unused counts come from a script and may be off.
