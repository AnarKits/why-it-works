# A build's kit

One file for each build: what it holds, wears and presses. The build's page is written from it and the sums wear it, so the two cannot say different things. `node tools/check-kits.js` holds every kit to the game's own rules (read out of Path of Building into `data/game-rules.json`); the site's tests run the same check.

```json
{
  "level": 52,
  "flags": ["Giant's Blood"],
  "sets": [
    { "main": "Two Hand Sword", "off": "Two Hand Sword", "skills": ["Eviscerate", "Sandblast"] },
    { "main": "One Hand Sword", "off": "Greentusk", "skills": ["Engage"] }
  ],
  "wear": [{ "slot": "Helmet", "item": "Blood Price" }],
  "optional": [{ "item": "Ryslatha's Coil", "why": "more damage, less safe" }],
  "arrive": { "Blood Price": 60 },
  "gems": { "Eviscerate": ["Brutality II", "Rapid Attacks II"] },
  "also": ["War Banner"],
  "spirit": ["Herald of Blood"],
  "spiritFrom": "the rest from the body armour",
  "later": ["Mysterious Lineage"],
  "needs": [
    { "by": "Eviscerate", "need": "Frenzy Charges", "from": ["Engage"] },
    { "by": "Engage", "need": "a Parried enemy", "from": ["Greentusk"] },
    { "by": "Sandblast", "need": "Fully Broken Armour", "skip": "a bonus the build does not lean on" }
  ],
  "sources": ["where each choice was checked"]
}
```

- **level**: the character level the kit is whole at (the page's "comes together at"). Nothing in it may ask for a higher level, unless **arrive** gives that thing a later level of its own.
- **sets**: one or two weapon sets. `main` and `off` are a unique's name or a kind: `One Hand Sword`, `Two Hand Sword`, `One Hand Axe`, `Two Hand Axe`, `One Hand Mace`, `Two Hand Mace`, `Dagger`, `Claw`, `Flail`, `Spear`, `Quarterstaff`, `Bow`, `Crossbow`, `Staff`, `Wand`, `Sceptre`, `Talisman`, `Trap`, and for the second slot also `Quiver`, `Focus`, `Buckler`, `Targe`, `Crest Shield`, `Tower Shield`. `skills` lists what is pressed with that set (with one set, leave it out). `alt` lists other ways to hold the set, each held to the same rules.
- **flags**: a keystone that changes what may be held (`Giant's Blood`, `Instruments of Power`, `Lord of the Wilds`, `Arcane Archery`). The build has to take it (`keystones` in `builds.json` or `play.json`).
- **wear**: named uniques by slot: `Helmet`, `Body Armour`, `Gloves`, `Boots`, `Belt`, `Amulet`, `Ring 1`, `Ring 2`, `Jewel`. A slot not named is a rare. A unique the page names but the build does not rest on goes under **optional**, with why.
- **others**: what a follower wears, as `[{ "who": "Your squire wears", "wear": [{ "slot": "Helmet", "item": "Irongrasp" }] }]`. A follower has slots of its own, so its helmet and yours do not clash.
- **arrive**: the level a named thing joins at, where that is later than the kit's own level.
- **gems**: the support gems of each skill, as the sums count them.
- **also**: skills pressed that the build's own list (`parts`) does not carry.
- **spirit**: the lasting skills kept on. Past the build's own Spirit (60 from the campaign, 100 more with a sceptre held), **spiritFrom** says where the rest comes from.
- **later**: ascendancy passives the build names that do not fit in the first eight points.
- **needs**: for each skill that spends or needs something (the game's data marks them), where it comes from: a skill, a unique, a kind of item, a passive or a support of this build, whose own wording has to mention it; or `skip` with the reason the build does not lean on it. Corpses may come from `"slain enemies"`, but not in a boss's loop.

A fact about the game is never typed from memory. `data/game-rules.json` and `concept/lists/pieces.json` hold the game's own wording; `sources` says what else was checked.

`apart`: skills of the build whose own page counts them differently than this build plays them (other supports, or cast by hand where the build triggers them), so that page’s figures are not quoted here.
