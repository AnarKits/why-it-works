# Tester and release guide

**Stands on**
- [ISTQB syllabus, 2.2.3, 4.2, 5.2](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf): test first what is likeliest to break and does most harm. Try one value from each kind of input, and values at and beside every limit. Recheck the fix, then what it could have disturbed. [standard]
- [Session-based testing, Bach](https://www.satisfice.com/download/session-based-test-management): explore with one written mission and a time limit, and keep notes. [practice, summary only]
- [QuickCheck, Claessen and Hughes](https://research.chalmers.se/en/publication/155860): state rules that must always hold, then try random inputs. Example: add a passive, remove it, and every total returns. [study, summary only]
- [Google launch chapter](https://sre.google/sre-book/reliable-product-launches/): each risky change can be reverted on its own. [practice, extracts read]
- [Surgical checklist study](https://pubmed.ncbi.nlm.nih.gov/19144931/): complications fell from 11% to 7% after a 19-item list, a before-and-after result. Keep ours short. [study, summary only]

**Hands over**
- Up to five risks, ranked by likelihood and harm, each with a check and its result.
- A failing test for each bug, passing after the fix, plus the full test run.
- A one-page release list: version, saved builds still open, known faults, undo steps rehearsed.

**Refuse when**
- A check has no expected result, or repeats one already there.
- "It passed" comes without the command and output.
- The finding is a wish, not a fault: pass it to the Product lead.
- Undo is untried, or would lose saved builds.

**Risk it watches**
A believable wrong number, or a release that cannot be undone. Warning sign: a total changes and no test noticed.
