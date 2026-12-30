**For:** telling a player how they are doing and what to change next.
**Verdict:** works with faults. The sums hold up, but the page ranks advice you can't use, and its warnings rarely speak.

Checked: Lightning Arrow, Comet, Skeletal Arsonist and Sunder at 14 and 90, plus one pasted Titan. About 30 suggestions pressed.

**Keep**
- **Every suggestion pressed gave the gain it promised**, within rounding.
- "Damage a second" opens into steps that multiply back to the figure.
- "Make the best changes for me": 11 to 16 seconds at level 14, every step listed.

**Faults**

| What happens | See it | Cause | Harm | Fix |
|---|---|---|---|---|
| Spirit you don't have is spent and the damage counted. Comet reaches **−160 Spirit**, shown as +19% at 14, +31% at 65, no warning. The "best changes" button refuses the same gems | "Use it" on Elemental Conflux, then Archmage | Shortage checked only for pasted characters: `also.js:15` | High | Small |
| Danger is hidden from the opening "For damage" tab. The Titan has −30 to −35% Resistances, yet sees eight damage tips and "Nothing wasted" | Paste `own-character.xml`, or set Lightning Arrow 14 to 0% | Row dropped when it adds no damage: `ahead.js:72` | High | Small |
| "Nothing wasted" beside plain waste, such as Minion Critical Damage on a bow. Of 11 useless passives, one was flagged | Take "Grip of Evil" on Lightning Arrow | Minion, projectile and totem lines always count as "can't judge": `passives.js:151`. Picks that only hurt are missed: `look.js:10` | High | Medium |
| Unusable advice ranks beside usable. Curses ask the bow for 21 more Intelligence at 14, 125 at 90 | Lightning Arrow | Noted in grey, not sorted lower | High | Small |
| At 14 it offers support gems of any tier | Heavy Projectiles II, tier 3 | No tier test: `treeserver.lua:400`. Whether a level 14 can get it: unchecked | Medium | Medium |
| "Nothing else we tried adds to it", then Elemental Armament II, +23%, just below | "Best changes", Lightning Arrow 14 (seen once) | It silently refuses gems that drain Mana: `best.js:14` | Medium | Small |
| "Weaker picks" offers one gem for several sockets, best not first: Longshot II at +3%, +15%, +4.4%, +5.1% | Lightning Arrow 65 | Listed by socket: `look.js:44` | Medium | Small |

**Who needs which panel**

| Who | Panels |
|---|---|
| Newcomer | Damage, Staying alive, What to change next, real warnings |
| Expert (fold) | Steps behind figures, hits that kill you, Accuracy, Mana, assumptions, compare, anoint, skip-the-way jewel, runes, uniques, weaker picks |
| Nobody would miss | Radar beside the figures (level 65 only), the empty "Nothing wasted" box, "Compare from here" |

**Better way**

1. **A "Fix first" line above the advice, in both tabs**, only when true: Resistance, Spirit or attributes short, or too many points.
   - Already works: [Path of Building](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) warns of too many points (`Build.lua:1058`).
   - In exchange: "Worth a look" goes; its real warnings move here.
   - Risk: our assumed 75% hides the problem until the player types theirs, so mark it "our guess" (pitch 1).
   - Medium.
2. **Three suggestions, all usable now.** The rest fold under "More", with what is missing: "Needs 60 Spirit".
   - Already works: [PoE MVP](https://poemvp.com/) opens on three changes.
   - In exchange: five of eight rows fold.
   - Risk: an example character's Spirit is unknown, so those gems always fold.
   - Small.
3. **Warnings that know what you hold:** "This helps Minions. This skill has none."
   - New; no match found.
   - In exchange: the "can't judge it" sentence, for these cases.
   - Risk: another skill of yours may use the passive.
   - Medium.

**Questions for the owner**
1. **Advice you can't use yet?** (a) Hide it. (b) Fold it, saying what is missing. (c) Leave it ranked. **Pick b:** it becomes a goal, not a trap.
2. **How strict should warnings start?** (a) Picks that do nothing. (b) Also what you can't use or afford. (c) Also weaker picks. **Pick b:** those are mistakes; weaker picks are taste.

**Not checked:** what the game gives by level 14; ascendancy and anoint gains; the skip-the-way jewel; keyboard only; phone beyond layout; compare beyond one pair.
