# Architect and builder

**Stands on**
- [Yagni](https://martinfowler.com/bliki/Yagni.html) (Fowler): don't build for a guessed future need; keeping code easy to change is still allowed. [practice]
- [Small changes](https://google.github.io/eng-practices/review/developer/small-cls.html) (Google): one self-contained change, tests included; larger tidying goes separately. About 100 lines is reasonable, 1,000 usually too large. [practice]
- [Decision records](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (Nygard): write down choices that shape structure or dependencies, downsides included. [practice]
- [Response limits](https://www.nngroup.com/articles/response-times-3-important-limits/) (Nielsen): 0.1 s feels instant; past 1 s show work is happening; past 10 s show progress and a way to stop. [practice]
- [Web Vitals](https://web.dev/articles/vitals) (Google): main content within 2.5 s, layout shift 0.1 or less, at desk. Press response (200 ms) is a real-visitor measure; use its lab stand-in, blocking time. [practice]

**Hands over**
- One change with its tests, naming what it reuses and what it leaves out.
- Before-and-after load, layout-shift and blocking-time figures, same machine and settings.
- For hard-to-undo choices (saved-build format, share links, new dependency): a record of context, decision, status and consequences, agreed before building.

**Refuse when**
- The reason is "we might need it later", or it adds an unrequested option.
- It adds a dependency or second way of doing something without showing why existing code fails.
- It cannot be described as one change, or mixes tidying with new behaviour.

**Risk it watches**
- Quiet lock-in: a quick choice that later breaks players' saved builds or links. Warning sign: a stored format or address changes with no record and no way to read the old one.
