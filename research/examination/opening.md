# The first minute

**What it is for:** taking a newcomer from a blank page to a class, an ascendancy and a main skill.
**Verdict:** works with faults. The route completes on desktop and phone, but a phone's ring has no names, and one press on the bar empties the character.

**Cold read (pictures only, before any code).** It is a "Calculator", but the page never says of what. First press: a ring name on desktop, "Pick one" on a phone. The trail breaks at choosing: 26 ring names with nothing to tell them apart, and none on a phone.

| Moment | Local | Slow line* |
|---|---|---|
| Panel shows | under 0.5 s | 0.9 s |
| Tree shows, class can be picked | 0.7 to 0.9 s | 3.4 s |
| Skill pressed to figures | 3.3 to 3.4 s | not timed (3.8 MB more) |
| New page can be pressed | 0.75 s | not timed |

*Stands in for 1.6 Mbit/s with files compressed four to one.

**Keep**
- The swap: the ascendancy travels to the middle, showing where it came from.
- Class first or skill first both work.
- Reload and Back keep a character without a skill.

## Faults

| What happens | How to see it | Cause | Harm | Fix |
|---|---|---|---|---|
| "Calculator" in the bar empties the character, also when returning from Builds. Back restores it, but nothing says so | Pick Deadeye, press "Calculator" | Plain link; `calc.js:490`, `route()` calls `leave()` | High | Small |
| On a phone the page says "Or click it on the tree", but the ring has no names and a tap picks at once | Tap the ring's upper left: Infernalist | `map.js:141` skips names when small | High | Medium |
| While loading, the logo sits top left over an empty page, then jumps to the middle. Nothing says it is loading | Slow the connection | `app.css:1291`; only `map.js` `paint()` moves it | Medium | Small |
| Pressing "Abyssal Lich" on the ring gives Lich | Press the label's lower line | `map.js`: one press area for both | Medium | Small |
| While a skill loads, a chosen ascendancy snaps back and "Start over" does nothing | Pick a skill, then Deadeye within 3 s | `own.js:49`, `calc.js:295` stop when busy | Medium | Small |
| Up arrow on the class list goes from Deadeye to "Pick one" and clears everything. Ctrl+Z doesn't help | Tab to the list, press Up | `own.js:79` | Medium | Small |
| The skill list ignores the class: a Witch sees all 192, bows first | Pick Lich, "Pick a main skill" | `templates/calc.js` `doorsOf` | Medium | Small |

A level 1 player has no ascendancy, and "Ranger, no ascendancy yet" comes last in its group.

## Better way

| What changes on screen | Where it works | In exchange | Risk | Size |
|---|---|---|---|---|
| **Class first, then ascendancy.** Ten class names, readable on a phone, each with its weapon. Pressing one turns the tree there and shows its two to four ascendancies, plus "not yet" | [D&D Beyond](https://www.dndbeyond.com/posts/1787-how-to-create-a-character-using-the-2024-players) (search summary only); [staged choices](https://www.nngroup.com/articles/progressive-disclosure/) | The 37-line list, and the phone's unnamed ring as a control | One more press for experts; our weapon per class isn't the only one allowed | Medium |
| **The class's skills first**, the rest behind "All skills". Witch: 21, not 192 | Same pattern | The 192-name first view | Hides odd pairings; search must still find all | Small |
| **The character stays while the tab is open**; only "Start over" clears it | [Session storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage) | "Calculator" as a hidden reset | Small: a new visit still opens bare | Small |
| **Logo centred from the start**, tree file fetched early | [Preloading](https://web.dev/articles/preload-critical-assets) | The empty screen | May slow other files; time it | Small |

## Questions for the owner

1. **How does a newcomer choose?** (a) Class, then ascendancy. (b) All ascendancies at once, with names added on phones. (c) Skill first; the class follows. **Pick: a.** It suits a level 1 player.
2. **"Calculator" with a character open?** (a) Return to it. (b) Ask, then clear. (c) Clear, as now. **Pick: a.** Nobody expects the page they are on to erase their work.

**Not checked:** real phones, Safari, Firefox, screen readers, the engine on a slow line, whether the final host compresses files.
