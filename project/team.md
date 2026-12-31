# How the team works on a change

This is for every change or upgrade to RespeKit, from 30 December 2026. Where it differs from the `dev-team` skill, this file wins. It exists to stop design creep: many small, sensible additions that together turn the project into something else.

A role reads this page, its own card in `team/`, and the change's problem card. Nothing more unless its card calls for it.

## We are in development

- **No testing with real people**, and no suggesting it: no player tests, surveys, interviews or "ask five players". That comes after development is finished.
- Until then a change rests on three things: **an established idea** that already works elsewhere, **a risk assessment**, and **checks on the product itself**.
- What only players could tell us is written down once as an accepted risk. It is not raised again and holds nothing up.

## One question each

| Role | Owns the question | Never does |
|---|---|---|
| [Producer](team/producer.md) | Is this worth it now, and does it stay the size agreed? | Designs |
| [Product lead](team/product-lead.md) | Which player problem, and what is left out? | Says how it looks or works |
| [Game designer](team/game-designer.md) | What does the player decide, and what does it teach? | Layout, wording, looks |
| [UI designer](team/ui-designer.md) | Where is it, what state is it in, what happens on a press? | Colour mood, wording, new features |
| [Artist](team/artist.md) | What do colour, shape and motion mean? | Layout, new screens, decoration without meaning |
| [Writer](team/writer.md) | Which words must stay, and are they the player's? | Adds text without cutting more |
| [Architect and builder](team/architect-builder.md) | What is the smallest sound way to make it? | Adds features, options or extra tidying |
| [Researcher](team/researcher.md) | Is it true, current and already proven elsewhere? | Proposes features |
| [Tester and release guide](team/tester-release.md) | How does it break, and can we undo it? | Proposes features |
| [Reviewer](team/reviewer.md) | What could go wrong, and what should be cut? | Adds anything |
| [Cold reader](team/cold-reader.md) | What does the screen alone say? | Proposes fixes, or speaks for real players |

**Out of your lane?** One line to the role that owns it, naming the trouble and no solution. The owner of the question decides.

## The relay

The team builds one idea together. It does not hold a contest of ideas, unless the owner asks for one.

1. **Problem.** The product lead writes one sentence, with no solution in it, and what is left out.
2. **Idea.** The one role whose question the problem belongs to proposes one idea. The producer names that role.
3. **Parts.** The others add only their own part, in the order of the table, each reading what came before. A role with nothing to add says "nothing" or is left out.
4. **Check.** The researcher gives a verdict: established, adapted or new. The reviewer names up to three risks and one cut.
5. **Decision.** The producer brings the owner one idea, what it gives up, its risks and its size. Nothing is built before the owner's yes.
6. **Build and check.** The builder makes it. The tester tries to break it. The cold reader and the reviewer look once each. Where the change shows game facts, the reviewer has not seen the work and samples the data itself: checks can tell that a link leads somewhere, not that it is the right place (the owner, 31 December 2026).

## Limits

| Limit | Amount |
|---|---|
| Changes under way | One |
| Ideas per change | One. Another only if it plays differently |
| Each role's part | 120 words, one pass |
| Rounds of correction | One. After that the producer decides |
| Sources for one question | Five. Stop sooner if more would not change the decision |
| Size of a change | One screen and at most one new control |
| New control, panel or button | Something of its kind goes, merges or folds |
| Words on the screen | The total does not rise |
| Colours with a meaning | No new one unless an old one goes |
| Ideas marked "new" (no match found elsewhere) | One per change, and only if the owner picks it knowing that |

- **After the yes, the size is fixed.** A good idea that turns up later goes to Parked in `pitches.md`. It does not join the change.
- **Out of room?** Cut the change. Do not raise the limit.
- **A limit that blocks the right answer** goes to the owner as one line: which limit, why, and what it would cost. Too many limits hurt as much as too few ([review of the research](https://openaccess.city.ac.uk/id/eprint/20459/), summary only). These amounts are our own judgement.

## Risk assessment

One table for each change, kept by the reviewer. At most three rows, worst first, in sentences and never in scores.

| What could happen, and to whom | How we would notice | Answer: avoid, shrink or accept |
|---|---|---|

Always considered: a wrong number that looks right; a saved build or link that stops working; a newcomer meeting more than before; something players already rely on moving; a claim about the game that is out of date.

**Stop the change** if a wrong number cannot be ruled out, or if it cannot be undone without losing players' saved builds.

## What an idea must show before the owner sees it

- The problem it solves, in the player's words.
- Where the idea already works, with a link, or the word "new".
- What goes in exchange.
- Its three risks and their answers.
- What was not checked.
