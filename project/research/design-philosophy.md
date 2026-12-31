# Let the build do the talking

> **Read with this in mind.** We are in development. Wherever this report suggests testing with players, that belongs after development and is not a step of ours (see `team.md`). The rules it proposes are proposals: the owner has not signed them off. Written 30 December 2026.

## The answer

Start every screen from one decision a Path of Exile 2 player faces, make one thing stand out, and show what each choice changes. Keep short words for names, actions and reasons, because pictures alone often fail. Use psychology only where the visitor would thank you for it, and judge the finished screen by checks it can fail.

Labels: **[Study]**, **[Preprint]** (not known to be peer reviewed), **[Vendor]**, **[Opinion]**, **[Taught]** (design-school tradition), **[Ours]** (our inference). We found no study of build planners, so every use on this site is our judgement.

## Six principles

### 1. Start from this game
Shapes, words and pictures come from Path of Exile 2 and the decision at hand. A ban on purple gradients will not last: Anthropic found that steering a model off one default [moved it to the next](https://claude.com/blog/improving-frontend-design-through-skills) [Vendor].

**Evidence:** AI pages used nearly the same parts as real sites but 17–34% fewer distinct combinations. A page's text identified its source best (82%), well ahead of its pixels (about 52%) ([2026 comparison](https://arxiv.org/abs/2612.04369)) [Preprint].

**Broken when:** another product's name fits the page and nothing looks wrong.

### 2. One thing first
Each view has one strongest signal, and it marks the next useful action.

**Evidence:** The eye picks out a single difference, such as colour or size, in about a quarter of a second. A combination of differences usually [has to be searched for](https://www.csc2.ncsu.edu/faculty/healey/PP/) [Study review]. In a small test, AI-made screens had [few elements standing out](https://www.nngroup.com/articles/ai-prototyping/) [Study by a consultancy].

**Broken when:** in a blurred screenshot, the strongest shape is something other than the next action, or two shapes tie.

### 3. Show it, then name it
Pictures carry place, grouping and change. A word or two carries the name.

**Evidence:** This is where the research refines "show, don't tell". People understood phone icons **45% of the time alone, 78% with a label, and 79% from the label alone** ([36 people](https://www.cs.ubc.ca/labs/edapt/papers/leung2011.pdf)) [Study]. The principle still holds for explanations: the *Into the Breach* team swapped a confusing tooltip for a small animation and called it ["a thousand times more effective"](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-) [Opinion].

**Broken when:** an icon has no visible word, or a sentence repeats what the picture already shows.

### 4. Every choice answers back
Picking a passive changes something visible at once, with before and after in view together.

**Evidence:** People [miss large changes](https://www.csc2.ncsu.edu/faculty/healey/PP/) across a blink or blank screen [Study review]. Feedback helps learning by [a medium amount on average](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full), though results vary widely [Study].

**Broken when:** the visitor must remember the old state to notice the new one.

### 5. Help on the spot, then step back
Give one short hint where and when it is needed, and drop it once the player has learned.

**Evidence:** Across three games and 45,000 players, tutorials helped only the most complex one. There, help at the moment of use beat an up-front manual by [40% more levels completed](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf) [Study]. Path of Exile 2 is closer to that game, so removing all guidance would misread "show, don't tell" [Ours]. Hiding has a cost too: desktop visitors used hidden menus 27% of the time, against [48% for visible ones](https://www.nngroup.com/articles/hamburger-menus/) [Study by a consultancy]. Hints that help beginners [can hinder experts](https://link.springer.com/article/10.1007/s10648-025-10071-x) [Study].

**Broken when:** the next step cannot be done without opening a "?", a tour or a menu.

### 6. Familiar to use, with a reason for every difference
Buttons, search and undo work as people expect. Every change of colour, size, border or movement means something.

**Evidence:** Sites that were simple and typical of their kind [made the best first impression](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/) [Study]. In 120 AI-made interfaces, about a quarter of the stated design reasons were [not fully built](https://arxiv.org/html/2607.22928v1) [Preprint].

**Broken when:** nobody can say what a glow, card or colour means, or a claimed reason cannot be pointed to on screen.

**What makes work feel made by a person?** We found no study that measures this. Designers mostly describe [decisions and care](https://news.ycombinator.com/item?id=47864393) [Opinion]: something chosen, something good left out, a detail only someone who knows the game would include.

### How your list of principles holds up

| Support | Principles |
|---|---|
| Firmest | Emphasis, contrast, hierarchy, proximity. White space helps most as grouping, because [relative gaps](https://pmc.ncbi.nlm.nih.gov/articles/PMC3482144) show what belongs together. |
| Supported with limits | Simplicity: calm and familiar did well, but students preferred [ordinary charts to stripped-down ones](https://cris.bgu.ac.il/en/publications/minimalism-in-information-visualization-attitudes-towards-maximiz/). Repetition: likeness groups things. |
| Mostly taught | [Alignment](https://ocw.mit.edu/courses/6-831-user-interface-design-and-implementation-spring-2011/pages/in-class-activities/graphic-design), [proportion](https://web.mit.edu/6.813/www/sp17/classes/13-graphic-design), [function](https://www.vitsoe.com/us/about/good-design). |
| Weak | Balance: rigorous tests found [no support for the classic theory](https://pmc.ncbi.nlm.nih.gov/articles/PMC3485801), and people did not prefer balanced versions. |
| No test found | Movement (as a path for the eye), pattern, rhythm, variety, unity, harmony. Treat them as taste. |

## Psychology that serves the visitor

Published effects run high. The average "nudge" (a small design push) shrank from medium to [almost nothing](https://pmc.ncbi.nlm.nih.gov/articles/PMC9351501/) once corrected for unpublished failures.

| Effect | Verdict | On the planner [Ours] |
|---|---|---|
| Good default | Works: [strong on average, varies](https://ideas.repec.org/a/cup/bpubpo/v3y2019i02p159-186_00.html) | Open on a recommended first build, say why, change it in one press |
| Finished example | Works for beginners, [mostly in maths](https://link.springer.com/content/pdf/10.1007/s10648-023-09745-1.pdf) | Show a complete build, then let them alter it |
| Seeing real progress | Works: [138 studies](https://eprints.whiterose.ac.uk/id/eprint/87431/) | Count only steps truly done |
| "When X, do Y" plans | Works, [size varies](https://informahealthcare.com/doi/full/10.1080/10463283.2024.2334563?src=exp-la) | "At level 12, take this" |
| Having a say | Modest; [two to four choices did best](https://selfdeterminationtheory.org/wp-content/uploads/2019/10/2008_PatallCooperRobinson_PsychBulletin.pdf) | Ask how they want to fight, then show a result |
| "Fewer options is always better" | Oversold: [average effect near zero](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf); [harder, unclear choices](https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual) do overload | Say which options are good; keep the full tree |
| "People remember unfinished tasks" | Oversold: [no memory advantage](https://www.nature.com/articles/s41599-025-05000-w), though people do tend to resume | Save their place, invite them back once |
| Progress bars | Oversold: [steady bars did not cut drop-off](https://research.google/pubs/where-am-i-a-meta-analysis-of-experiments-on-the-effects-of-progress-indicators-for-web-surveys/) | Skip unless short and honest |

Fear of mistakes deserves special care. One PC Gamer writer felt "instinctual dread" at the tree because every choice seemed [vital and irreversible](https://pcgamer.com/games/rpg/path-of-exile-2s-huge-passive-skill-tree-used-to-scare-me-but-now-ive-started-treating-it-as-open-world-character-creation-ive-fallen-in-love-with-the-whole-thing) [Opinion]. Visible undo, and "you can change this later" where the game allows it, should calm that [Ours].

**The line with manipulation.** Use a technique only if all five answers are yes. We combined these from published [ethics](https://cacmb4.acm.org/magazines/1999/5/7904-toward-an-ethics-of-persuasive-technology/fulltext) and [nudge](https://think.ing.com/articles/when-nudging-becomes-sludging) guidance:

1. Is it true?
2. Could we state the reason openly on the page?
3. Is refusing or undoing it as easy as accepting?
4. Does it serve the player's goal, even if they leave sooner?
5. Would we accept it done to us?

Then judge the whole page: US regulators look at the [overall impression](https://www.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf). Silence proves nothing: in one experiment mild tricks raised sign-ups from 11% to 26% [without a backlash](https://cppa.ca.gov/meetings/materials/20220329_30_day_1_item_2c_strahilevitz.pdf) (read from slides).

## How the AI designer must work

1. **Write one sentence first:** "This screen lets the player see ___ by showing ___." If the second blank is "a card" or "a panel", there is no idea yet [Ours].
2. **Gather real material:** the actual tree, game words and awkward cases.
3. **Make three candidates privately** that differ in what the player does or sees change. Making several before feedback [helped novice ad designers](https://cs303.stanford.edu/papers/ParallelPrototyping2010-final.pdf), but [other tests found no gain](https://edrl.engr.wisc.edu/wp-content/uploads/sites/142/2022/02/Murphy2022_Article_ComparingParallelAndIterativeP.pdf) [Studies, mixed].
4. **Bring you one recommendation** and what it gives up. Add a rival only if it behaves differently, and ask only questions whose answers change the design. We found no study of menus against single recommendations; this is our rule.
5. **Build it, take screenshots, run the checks, fix, then show you.**

All pass marks below are ours.

| Check | Pass | Origin |
|---|---|---|
| Blur the screenshot | The next action is strongest; about three levels at most | Established ([MIT](https://web.mit.edu/6.813/www/sp17/classes/13-graphic-design)) |
| Remove each element | Something is lost; otherwise it goes | Established ([MIT](https://web.mit.edu/6.813/www/sp17/classes/13-graphic-design)) |
| Show a fresh reader the picture alone | They can say what it is for and what to press | Established for people ([Kent State](https://www.kent.edu/ctl/critiques)); using a separate AI is ours |
| Try undo, exits and errors | Each works and shows its state | Recommended by [researchers](https://arxiv.org/html/2607.22928v1); adding empty and overlong builds is ours |
| Remove colour | Order of importance and better/worse still read | Ours |
| Cover the words | Where to look and what belongs together still read | Ours |
| Read only the words | Nothing repeats the picture or explains our reasoning | Ours |
| Measure the gaps | Space between groups is clearly larger than within | Ours, from grouping research |
| Swap the product name | The page looks wrong | Ours |

An AI's first glance differs from a person's, so these checks filter out failures. Only new players using the site can prove it works.

## What remains uncertain

- **Reddit refused automated reading**, so nothing here rests on it. Community views come mainly from Hacker News, which leans toward developers.
- **Design books were known through summaries, excerpts and course pages.** Several studies were read only as abstracts or search summaries, including those on defaults, examples, progress, first impressions and making several candidates.
- **We found no study of build planners**, and none showing whether players notice or mind an "AI look", or whether design instructions given to an AI improve results for users.
- **Icon results come from phones.** Players may read game icons better.
- **Some "slop" is fashion.** Purple, cream and card grids go in and out of style. Unclear priority, faint text and missing error states are faults in any year [Ours].
