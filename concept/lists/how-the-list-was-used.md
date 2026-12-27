# What the council works from (Path of Exile 2, version 1.0.1, December 2026)

Everything here is local. Folder: <work folder>/council
Write only inside your own folder: council/<your job>/ . Do not touch /home/user/rook (read only) or anyone else's folder.

- `pieces.json`: a list of about 10,600 pieces of tooltip text, exported from Path of Building's open data (MIT, v0.28.1, 1.0 tree).
  Fields: kind (passive_notable, passive_normal, passive_keystone, ascendancy, unique, skill, support, rune, charm, charm_modifier, flask, flask_modifier, item_modifier, jewel_modifier), name, lines,
  level (level needed, or item level for modifiers), points_from_start (passive points from each class's start, shortest path, nothing else allocated), anoint, ascendancy, tags, tier (gems),
  source / league (uniques: how it drops, whether it still can), not_read_by_calculator (lines Path of Building's calculator does not fully understand, so its numbers leave them out).
- `../pob/src`: the Path of Building source. `src/Data/KeywordPopups.lua` is the game's own glossary (what "Hit", "Guard", "Recently" mean). It can be a patch behind: it says charm slots are capped at 3; the calculator's code and a second project say 6.
- `bench.sh <absolute path to cases.json>`: runs cases through the real calculator, about 3 seconds plus 0.1 to 0.5 s a case. Copy `example.json`. A case has: name, class, level, mods (lines typed as Custom Modifiers), items (slot name -> item text), gems (list of "Skill 3/0 1\nSupport 1/0 1" groups), passives (notable names; the path is allocated too), config, show. Lines starting "!" are lines it did not read: the number is wrong without them. Slot names: Weapon 1, Weapon 2, Helmet, Body Armour, Gloves, Boots, Amulet, Ring 1, Ring 2, Belt, Charm 1-6, Flask 1, Flask 2.
- `../others/poe2-companion-public/kb/packs/poe2-1.0/cards_poe2_1_0.json`: 3,337 open knowledge cards (MIT) summarising what creators said, with video and time. "verified" there means two or more videos said it, NOT that it was tested. Use it to look up one doubtful link, and credit it. It is evidence, not proof.
- `../others/poe2-companion-public/kb/*.md`: that project's mechanics notes (MIT). Second source, may be wrong.

Rules for everyone
- Path of Exile 2 only. If a mechanic is one you remember from the first game, it needs a line in these files or it is out.
- Never state a game fact from memory. Quote the line it rests on and where it is. If you cannot, mark it "not confirmed".
- Do not open YouTube, Mobalytics, Maxroll or any trade site, and do not work round a site that refuses you. The local files are enough for this job.
- Statuses: "theory" (each link rests on a quoted line, something is still open), "adds up on paper" (every link quoted AND a number from bench.sh or a sum shown), "confirmed in game" (only if a named player is recorded as having done it; say who). Nothing else.
- Say what each idea needs to be true, and name the ONE weakest link.
- Uniques: check `source`, `league` and that it is obtainable. Item text here is the current version.
