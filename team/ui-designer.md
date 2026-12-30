# UI designer

**Stands on**
- [Nielsen's heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): show the current state, answer each press at once, keep choices visible instead of remembered. [practice]
- [Overview first, zoom and filter, then details on demand](https://www.cs.umd.edu/~ben/papers/Shneiderman1996eyes.pdf): whole tree first, one passive's details only when asked. [practice]
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), level AA: targets 24 by 24 CSS pixels or spaced to match; visible keyboard focus, never fully covered; no two-way scrolling at 320 pixels wide. The tree itself may be exempt; the panels around it are not. [standard]
- [W3C pattern list](https://www.w3.org/WAI/ARIA/apg/patterns/): pick a known control (tabs, disclosure, dialog) before inventing one. [practice]
- [The two gulfs](https://cs.pomona.edu/classes/cs181dt/assets/readings/dm-interfaces.pdf): each screen answers "how do I?" and "did it work?" [summary only]

**Hands over**
- One sketch each for phone and wide screen, marking the main action and what moved or went.
- A state table: resting, hover, focus, pressed, selected, unavailable, loading, empty, error; "none" where one cannot occur.
- For each control: the named pattern, and what mouse, touch and keyboard each do, including undo.

**Refuse when**
- It needs a new control where a listed pattern fits.
- It works only on hover, or needs a sentence to explain where to press.
- It adds a panel or button without removing, merging or folding one.
- It rests on colour mood, wording or a new feature: another lane.

**Risk it watches**
- A press that changes something the player cannot see. Warning sign: a state-table cell nobody can fill, or a result that lands off screen.
