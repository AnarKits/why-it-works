#!/usr/bin/env python3
"""
terms.py: the game's own explanations of its terms, and which words on a tooltip mean which term.

  WIW_WORK=<work folder> python3 -I tools/terms.py        writes content/terms.json
  WIW_WORK=<work folder> python3 -I tools/terms.py --tell also says how the words did against the passive tree

Everything is Path of Building's: Data/KeywordPopups.lua (the pop-ups), TreeData (for every passive, the words the game
underlines and the term each opens) and Data/Gems.lua (skill names, so that "Supporting Fire" is not read as Fire).

A word is linked only where the game itself links it, on a passive or inside another pop-up. Where the game gives one word
two terms, the commoner one is taken if it is at least nine in ten; if not, the word is left alone, unless FIXED settles it.
"""
import collections
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(os.environ['WIW_WORK'], 'pob', 'src', 'src')
TREE = '1_0'

# Words that say something else as often as they name the term. Read by hand, 31 December 2026: each was seen on a tooltip meaning something else.
PLAIN = set('''Damage|Life|Mana|Skill|Effect|effect|Cast|Extra|extra|Maximum|Equipped|Equipment|Gain|Gains|Gained|Gaining|Charges|Charge|Power|Red|Blue|Purple|Type|Total|
Item|Boss|Raised|Iron|Stone|Ice|Crystal|Shards|Pack|Limit|Lose|Normal|Magic|hits|allied|Return|Activated|Modifier|Modifiers|Monster|Broken|Boost|Spread|spread|Ignore|Inflicted|
Connected|Reveal|Revealed|Retaliate|Category|Affinity|Ritual|Breach|City|Oil|Copper|Desecrated|Weapon|Weapons|Weapon's|Beasts|Element|same amount|Upgrades|Upgraded|Influenced|
Necrotic|Recharges|slows|contributes|Slower|Splitting|Overflow|Heat|Exploration|Deadly|Convert|Converted|Converts|Detonate|Non-Fire|Consumable'''.replace('\n', '').split('|'))
# One word, several terms: the general one, whose explanation is true of each.
# Words the game itself underlines on support gems' descriptions, with the pop-up it opens there. Path of Building strips those marks; RePoE's export keeps them
# and was read to check on 31 December 2026 (tools/dev/check-links.js). The same reading put "Consume" back, except of a Charge or a Corpse, where the game mostly leaves it plain on skills (site/static/terms.js).
GAME = {'Attacks': 'Attack', 'Attacking': 'Attack', 'Ammunition': 'Ammunition', 'Ancestral Boost': 'AncestralBoost', 'Usage Condition': 'Conditional', 'Fully Breaking Armour': 'ArmourBreak', 'Breaking Armour': 'ArmourBreak', 'Fully Breaking': 'ArmourBreak', 'Fully Break': 'ArmourBreak', 'Sealing': 'Seal', 'Seals': 'Seal', 'Infusible': 'ElementalInfusion', 'Cold Infusion': 'ElementalInfusion', 'Fire Infusion': 'ElementalInfusion', 'Lightning Infusion': 'ElementalInfusion', 'Cull': 'CullingStrike', 'Culls': 'CullingStrike', 'Stunning': 'Stun', 'Penetrate': 'Penetration', 'Dismember': 'Dismember', 'Cooldowns Recover': 'CooldownRecovery', 'Cooldown Recovery Speed': 'CooldownRecovery', 'Retaliate with Thorns': 'ThornsRetaliation', 'Retaliated with Thorns': 'ThornsRetaliation', 'Incision': 'Incision', 'Wind Skills': 'Wind', 'Bladed': 'Bladed', 'Hobble': 'Hobble', 'Freezes': 'Freeze', 'Detonation': 'DetonationTime', 'Perfectly Timing': 'PerfectTiming', 'Earthen Formations': 'Earthen', 'Volatility': 'Volatility', 'Runic Inscriptions': 'RunicInscription', 'Vampiric Boost': 'VampiricBoost', 'Leech Mana': 'ManaLeech', 'Leech Rage': 'RageLeech', 'Leech Life': 'LifeLeech', 'Melee Splash': 'MeleeSplash', 'Critical damage Bonus': 'CriticalDamageBonus', 'Electrocutes': 'Electrocute', 'Pacified': 'Pacify', 'Sundered Armour': 'SunderedArmour', 'Easy Target': 'EasyTargetDebuff', 'Hindering': 'Hinder', 'Crush': 'Crushed', 'Crushed': 'Crushed', 'Isolated': 'Isolated', 'Shattering': 'Shatter', 'Primed for Electrocution': 'PrimedElectrocution', 'Jolt': 'Jolt', 'Verisium Infusion': 'VerisiumInfusion', 'Sand-Ingrained': 'SandIngrained', 'Forged in Flame': 'ForgedInFlame', "Helbrym's Composure": 'HelbrymsComposure', "Khatal's Rejuvenation": 'KhatalsRejuvenation', 'Overflowing Chalice': 'OverflowingChalice', 'Commandable Minions': 'Command', 'Ambush': 'Ambushing', 'Travel Skill': 'Travel', 'Travel Skills': 'Travel', 'Nova Skills': 'Nova', 'Consume': 'Consume', 'Consumed': 'Consume', 'Consuming': 'Consume', 'Consumes': 'Consume'}

FIXED = {**GAME, 'Leech': 'Leech', 'Leeched': 'Leech', 'Leeching': 'Leech', 'Leeches': 'Leech', 'Life Leeched': 'LifeLeech', 'Frozen': 'Freeze', 'Heavy Stun': 'HeavyStun', 'Heavy Stunned': 'HeavyStun',
         'Heavily Stunned': 'HeavyStun', 'Heavily Stun': 'HeavyStun', 'Heavily Stunning': 'HeavyStun', 'Ailment': 'Ailments', 'Unique': 'Rarity', 'Rare': 'Rarity', 'Minion': 'Minion', 'Minions': 'Minion',
         'Remnant': 'Remnant', 'Remnants': 'Remnant', 'Block': 'Block', 'Hits': 'Hit', 'Rage': 'Rage', 'Armour': 'Armour', 'Energy Shield': 'EnergyShield', 'Stun': 'Stun', 'Unarmed': 'Unarmed',
         'Ailments': 'Ailments', 'Chaos Resistance': 'Resistances', 'Elemental Resistances': 'Resistances', 'Stun Threshold': 'StunThreshold', 'Parried': 'ParriedDebuff', 'Rarity of Items': 'ItemRarity', 'Fragment of Divinity': 'DivineFragment', 'Open Weakness': 'Weakness', 'Possessed': 'PlayerPossessed', 'Plant Skills': 'Plant', 'Elemental Ground Surfaces': 'ElementalGround',
         'Energy Shield Recharge': 'ESRecharge', 'Energy Shield Recharge Rate': 'ESRechargeRate'}
# Names on a tooltip that no list of gems holds, and that would be cut up
NAMES = ['Grasp of Darkness', 'Engulfed in Darkness', 'Earthen Shield', 'Skeletal Storm Mages', 'Shield Wave', 'Shield Charge', 'Shield Charges', 'Spirit duration',
         # found by the reviewer, 31 December 2026: the word stands for something else here, and is left plain
         'Chaos Surges',
         # found by the second reviewer, who read every linked word, 31 December 2026: a thing of the skill's own, or part of a longer name
         'are Empowered', 'Empowered Zombies', 'each Fragment', 'Fragment duration', 'enemies in Darkness', 'Mark a Corpse', 'Spears emerge', "Predator's Mark", 'Floating Sword', 'Seething Sword',
         'Riven Armour', 'Avatar of Fire', 'Chaos Incarnate', 'Everlasting Sacrifice', 'Divine Strikes', 'Guided Freezing Shrine', 'Cold Surges', 'Fire Surges', 'Spectral Fire',
         'summon a Spirit', 'Spirits summoned', 'Spirit of Solerai', 'Spirit of Ngamahu', 'Shield is lost', 'Plant a seed', 
         # found by the third reviewer in the support gems, 31 December 2026
         'Critically Striking', 'Inexorable Critical', 'Burning Inscription', 'Relentless Rage', 'Elemental Discharge', 'Storm length', 'Storm width', 'less Stun Threshold']
# A gem's tag whose term goes by another name in the data
# the pop-up each tag opens is the one the game's own list of gem tags gives it (RePoE's gem_tags.json, read to check on 31 December 2026)
TAGS = {'Pack': 'PackCompanion', 'Blocking': 'ActiveBlocking', 'AoE': 'AoESkill', 'Staged': 'GainsStages', 'Duration': 'DurationSkill', 'Lineage': 'LineageSupports', 'Bone': 'BoneSkill', 'Repeatable': 'Repeat', 'Chaining': 'Chain'}


def text(*p):
    with open(os.path.join(SRC, *p), encoding='utf-8') as f:
        return f.read()


def lua(s):
    return re.sub(r'\\(13|\n|"|\\)', lambda m: {'13': '', '\n': '\n', '"': '"', '\\': '\\'}[m[1]], s)


def plain(s):
    """The words a player sees: the marks for links, colours and pictures taken off."""
    s = re.sub(r'\[([^\]|]*)\|([^\]]*)\]', r'\2', s)
    s = re.sub(r'\[([^\]]*)\]', r'\1', s)
    return s


def words_rx(words):
    return re.compile(r"(?<![\w'-])(" + '|'.join(map(re.escape, sorted(words, key=lambda w: (-len(w), w)))) + r")(?![\w-])")


def read():
    pops = {}
    for i, d, name in re.findall(r'^\t\["([^"]+)"\] = \{\n\t\t\["description"\] = "(.*?)",\n\t\t\["name"\] = "(.*?)",\n\t\}', text('Data', 'KeywordPopups.lua'), re.S | re.M):
        d, name = lua(d), plain(lua(name))
        if d.strip() and name.strip() and not re.search(r'[<{]|DNT', d + name):     # empty, drawn with pictures, or not for players
            pops[i] = (name, d)
    nodes = [x for x in json.loads(text('TreeData', TREE, 'tree.json'))['nodes'].values() if x.get('stats')]
    said = collections.defaultdict(collections.Counter)
    for x in nodes:
        for w, i in (x.get('keywords') or {}).items():
            said[w][i] += 1
    inside = collections.defaultdict(collections.Counter)
    for name, d in pops.values():
        for i, w in re.findall(r'\[([A-Za-z0-9_-]+)(?:\|([^\]]+))?\]', d):
            inside[w or i][i] += 1
    word, how = {}, {}       # how: why each word is a link. all: every passive that marks it opens this term. most: nine in ten do. hand: FIXED. own: no passive marks it, it is a pop-up's own id. inside: only a pop-up links it
    for w in {*said, *inside}:
        if w in PLAIN or w[:1].islower():
            continue
        if w in FIXED:
            word[w] = FIXED[w]
            how[w] = 'hand'
            continue
        if w not in said and w in pops:       # no passive marks it and it is a pop-up's own id: that pop-up, whatever another pop-up does with the word ("Corrupted" is an item's state, though the pop-up of a map uses the word for its own)
            word[w] = w
            how[w] = 'own'
            continue
        c = said.get(w) or inside[w]          # what the game does on a passive goes before what it does inside a pop-up
        i, n = c.most_common(1)[0]
        if n >= 0.9 * sum(c.values()) and i in pops:
            word[w] = i
            how[w] = 'inside' if w not in said else 'all' if n == sum(c.values()) else 'most'
    for w, i in FIXED.items():
        if i in pops:
            word[w] = i
            how[w] = 'hand'
    gems = re.findall(r'^\t\["Metadata/[^"]+"\] = \{\n(.*?)^\t\},', text('Data', 'Gems.lua'), re.S | re.M)
    skills = {re.search(r'name = "([^"]+)"', g)[1] for g in gems if 'gemType = "Support"' not in g}
    # a skill that a support gem triggers is named in the gem's lines after "Trigger": its name is not cut up either
    trig = re.compile(r"\bTrigger(?:s|ing|ed)? (?:the Matching )?((?:[A-Z][a-z']+)(?: (?:of|the|[A-Z][a-z']+))+)")
    for x in json.load(open(os.path.join(ROOT, 'concept', 'lists', 'pieces.json'), encoding='utf-8')):
        if x['kind'] == 'support':
            skills |= {m.rstrip() for l in x['lines'] for m in trig.findall(l) if not m.endswith((' the', ' of'))}
    skills = {n for n in skills if ' ' in n and '{' not in n}
    rx = words_rx(word)
    skills = sorted({n for n in skills if n not in word and rx.search(n)} | set(NAMES))
    return pops, nodes, word, skills, how


def tell(nodes, word, skills):
    rx = words_rx([*word, *skills])
    same = quiet = other = 0
    odd = collections.Counter()
    for x in nodes:
        k = x.get('keywords') or {}
        for w in set(rx.findall('\n'.join(x['stats']))) - set(skills):
            if word[w] in k.values():
                same += 1
            elif w in k:
                other += 1
                odd[w, word[w], k[w]] += 1
            else:
                quiet += 1
    print(f'on {len(nodes)} passives: {same} words open the term the game opens, {other} another one, {quiet} the game leaves unmarked there')
    print(odd.most_common(12))


def main():
    pops, nodes, word, skills, how = read()
    first = {}      # two pop-ups can share a name: the one the words lead to keeps it
    for i in sorted(pops, key=lambda i: (i not in word.values(), i)):
        first.setdefault(pops[i][0], i)
    keeps = {i for i in first.values()}
    lines = lambda d: [re.sub(r'\s+', ' ', l).strip() for l in plain(d).split('\n') if l.strip()]
    tags = {t: i for t, i in TAGS.items() if i in pops}
    out = {
        'from': 'Path of Building (MIT), the game\'s own keyword pop-ups and the words its passive tree underlines. Made by tools/terms.py; not typed by hand',
        'terms': {n: lines(pops[i][1]) for n, i in sorted(first.items())},
        'words': {w: pops[i][0] for w, i in sorted(word.items()) if i in keeps},
        'tags': {**{i: pops[i][0] for i in sorted(pops) if i in keeps and re.fullmatch(r'[A-Z][a-z]+', i) and TAGS.get(i, i) is not None}, **{t: pops[i][0] for t, i in tags.items() if i in keeps}},
        'skills': skills,
        'how': {w: how[w] for w, i in sorted(word.items()) if i in keeps},
    }
    with open(os.path.join(ROOT, 'content', 'terms.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=0)
        f.write('\n')
    print({k: len(v) for k, v in out.items() if k != 'from'})
    if '--tell' in sys.argv:
        tell(nodes, word, skills)


main()
