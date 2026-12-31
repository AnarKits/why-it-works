# Looking things up: skills, items, jewels, patch, how, search

**What it is for:** a player holds a name (a skill, or an item that dropped) and wants to know what to do with it.
**Verdict:** works with faults. Skill steps match our data, but the items page asks "Keep it or sell it?" and answers it for 2 of 507 items.

| Page | Question | Answered | Serves another question |
|---|---|---|---|
| Skill | What do I change next? | Just over half a screen down | Radar, 88-point tree, sums: about 1,700 words |
| Worked item (2) | Keep or sell? | First panel | Little |
| Other item (505) | Same | No verdict; 99 list skills they raise | GitHub request |
| Skills compared | Which skill is good? | At once | Overlaps Builds |
| Jewels | Is it worth it? | First panel | Most of 8,800 pixels |
| Patch | Did my build change? | One paste | Nothing |
| How | Can I trust this? | First panel | Nothing |

**Keep**
- "How it plays" and "If yours isn't working": all 104 skills have both; the calculator has neither.
- "Keep it if you cast a slow spell": a verdict with its condition.
- Search ignores spaces, accents and apostrophes.

## Faults

| What happens | How to see it | Cause | Harm | Fix |
|---|---|---|---|---|
| "No skill or unique item is called doedre's tenure". Same for "hallowed monarch": the only two items with a verdict | Type it on Unique items (twice each). Skills page finds Doedre's; Enter still opens it | `app.js:404` hides worked names, expecting a panel this page lacks | High | Small |
| 505 items get no verdict. Headhunter: "None hits a tenth harder", with no price link. That can read as worthless | `name.html#headhunter`, `#kaoms-heart` | Verdicts handwritten for two | High | Medium |
| One wrong letter finds nothing: "coment", "lightning arow", "sprak" | Any search box | `app.js:103`, exact letters only | High | Small |
| "deadeye", "stormweaver", "bow", "ww", "hh" find nothing | Same | Classes, weapons, shorthand not listed | Medium | Small |
| Skill pages start at level 41 | Level buttons | Data holds 41, 52, 65 | Medium | Ends with the merge |

**Steps checked in `data/`** (Comet, Boneshatter, Lightning Arrow): every support and passive exists and its wording fits. Boneshatter's figures leave out its Shockwave (498% against the strike's 233%); the page says so.

## The merge proposal

- **Skill pages into the calculator: agree on the plan, object to removing the page.** Two plans must become one. But the play guide and fixes would go, and the calculator loads about 4.5 MB (`code.md`).
- **Drop skills compared: agree.** Keep "Good for maps" and "Good for bosses" as tags on the skill list; Builds covers about 25 main skills, this covers 104.
- **Drop jewels: agree.** The calculator tries both jewels on the player's own build. Repoint From Nothing's button (`app.js:585`).
- **Patch and How to the foot: agree.** Both are there already, and on a phone the top links run off the edge.

## Better way

1. **A short skill page at the same address:** how it plays, the fixes, "Open in the calculator".
   - Already works: this site's worked item pages, answer first.
   - In exchange: steps table, both trees, gear, radar, three level copies.
   - Risk: the calculator must show the ordered steps first, or players lose them.
   - Size: large, mostly in the calculator.
2. **One answer line on every item:** "Raises Cobra Lash by 15%", or "No damage gain we can count. Check its price before you sell", with a trade link.
   - Already works: our two worked items.
   - In exchange: the GitHub request button.
   - Risk: "no gain" read as "worthless", so the price link stays beside it.
   - Size: medium.
3. **"Did you mean Comet?"**, plus class and weapon names.
   - Already works: [Algolia's typo tolerance](https://www.algolia.com/doc/guides/managing-results/optimize-search-results/typo-tolerance).
   - Trial on our names: right first answer for all nine misspellings, none offered for three non-names.
   - In exchange: the "Search by the name the game gives it" message.
   - Risk: a wrong guess, so offer it and never open it. Size: small.

**Question for the owner:** what stays of a skill page? (a) The short page. (b) Nothing; the address opens the calculator. (c) All of it. **Pick: a.** It ends the two plans and keeps the help for "my build isn't working".

**Not checked:** the live game; prices; trade links (not opened); the other 101 skills' steps; screen readers; a real phone.
