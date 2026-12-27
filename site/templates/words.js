/*
  words.js: every fixed word the site itself says, in one place.

  Three groups, so the writer can see at a glance what is settled:
    1. GLOSSARY: taken letter for letter from glossary.md.
    2. WRITING: the writer's fixed lines, from writing.md, and labels that began as
       working labels in screens.md and now stand in glossary.md.
    3. STAND_IN: words no file gives, put in by the site builder so the page reads.
       PLACEHOLDER: each needs a row in glossary.md or writing.md, or to be cut.

  The game's own words are never here: they come from the data and are printed as they are.
*/
'use strict';

const GLOSSARY = {
  site: 'Why it works',
  searchName: 'Find a skill or an item',
  searchGrey: 'A skill, or an item you found',
  worked: 'Worked out',
  notWorked: 'Not worked out yet',
  notWorkedInline: 'not worked out yet',
  allSkills: 'All skills',
  allItems: 'All unique items',
  yourLevel: 'Your level',
  levelLine: 'The steps stay the same. The numbers follow your level.',
  fixes: "If yours isn't working",
  stepsHead: 'What to do, in order',
  kind: { partner: 'Partner skill', weapon: 'Weapon', support: 'Support gem', passive: 'Passive' },
  adds: 'adds',
  damage: 'damage',
  damageASecond: 'damage a second',
  manaLasts: 'Mana lasts',
  costs: 'Costs',
  theCatch: 'The catch',
  spentSoFar: 'Spent so far',
  spent: 'spent',
  oneCast: 'One cast',
  aCast: 'a cast',
  showOnTree: 'Show it on the tree',
  howMade: n => `How ${n} is made`,
  howMadeAlone: (n, skill) => `How ${n} is made, with ${skill} alone`,
  result: 'Damage a second',
  sumNoteEnd: 'The calculator rounds as it goes, so your sum can land a few points off.',
  listNote: 'Damage is per second, against a boss. Each number counts the steps above it as done. Mana lasts: how long you can cast without stopping before your own Mana runs out, with no flask.',
  endsUp: 'What you end up with',
  inSockets: skill => `In ${skill}'s sockets`,
  tree: 'The passive tree',
  onYourTree: 'On your passive tree',
  youStartHere: 'You start here',
  wear: 'What you wear',
  gamesWords: "The game's own words",
  readInWords: "Read it in the game's words",
  linesToLookFor: 'The lines to look for, as the game words them',
  slotWithAtLeast: slot => `${/^[aeiou]/i.test(slot) ? 'An' : 'A'} ${slot} with at least`,
  plays: 'How it plays',
  alive: 'Staying alive',
  sure: 'How sure are we?',
  tradeNote: 'Opens the official trade site in a new tab, with the search filled in.',
  poeNinja: 'See what people are playing on poe.ninja',
  emptySearch: typed => `No skill or unique item is called \u201c${typed}\u201d. Search by the name the game gives it, such as Comet.`,
  // Grinding Gear Games' own sentence (writing.md 7.1 and 9.1): printed character for character, never edited.
  footer: "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.",
  credit: 'The sums are done with Path of Building. Its data is used under the MIT licence.',
  status: { theory: 'Theory', paper: 'Adds up on paper', seen: 'Seen working in game' },
  statusLine: (label, date, version) => `${label}. Worked out on ${date} for game version ${version}.`,
  kindSkill: 'Skill',
  kindItem: 'Unique item',
};

// The writer's fixed lines (writing.md), and labels the glossary took over from screens.md, section 6.
const WORKING = {
  allOnHome: n => `All ${n}, on the home page`,
  clear: 'Clear',
  homeLine: 'Build not working? Look up the skill you use, or an item you found. You get what to do next, in order, with the sum behind every number.',
  workedLine: 'These have steps, sums and a status.',
  mostNot: (n, total) => `Most names are not worked out yet: ${n} of ${total}. Each still opens to the game\u2019s own words for it.`,
  clearSearch: 'Clear the search',
  findOnHome: 'Find a skill or an item on the home page',
  colName: 'name', colKind: 'kind', colStatus: 'status',
  colNumber: '#', colStep: 'step', colKindCosts: 'kind and costs',
  allSteps: n => `All ${n} steps`,
  ifAfford: 'If you can afford it',
  thisStepWas: 'this step: was',
  wasBefore: n => `was ${n} before this step`,
  checkUnder: 'Key in one figure at a time. The small number under each is what your calculator shows.',
  changedByStep: 'Changed by this step',
  better: 'better',
  worse: 'worse',
  close: 'Close',
  onThisStep: 'On this step',
  pointsInAll: n => `${n} points in all`,
  andSmall: n => `and ${n} small ${n === 1 ? 'passive' : 'passives'}`,
  treeLegend: 'Solid path: what you have by the step you are on. Dotted: still to come. Filled: this step.',
  colSlot: 'slot', colLookFor: 'look for', colAdds: 'adds',
  atLevel: n => `at level ${n}`,
  aimFor: 'Aim for',
  compare: 'Compare',
  howTheseMade: 'How these are made',
  theseNumbersFor: assumes => `These numbers are for ${assumes}.`,
  noPage: 'There is no page at this address.',
  nameNoScript: 'With scripts off, this page can\u2019t show a name. Every name is on the home page.',
  nothingForIt: 'No steps, no sums and no status for it yet.',
  whatWeHave: 'What we do have is how the game words it.',
  notChecked: name => `We have not checked these lines against a build, and nothing here says whether ${name} is worth using.`,
  afterStep: (n, of) => `After step ${n} of ${of}`,
  beforeStep1: 'Before step 1',
  nothing: 'nothing',
  neverRunsOut: 'never runs out',
  onThisPage: 'On this page',
  source: 'Our files, free to reuse, on GitHub',
  step: n => `Step ${n}`,
  homeNoScript: 'Pick a name from the lists below.',
  namesMatch: n => `${n} ${n === 1 ? 'name matches' : 'names match'}.`,
  stepsAre: (ns, label) => `Steps ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]} are ${label}.`,
  // the sum note, sentence by sentence (writing.md 3.8 to 3.10); only the parts a sum really has are said
  noteParts: {
    hit: 'The hit', inc: 'times increases', more: 'times multipliers', resist: 'times what the boss lets through',
    onTop: types => `Add the ${types.join(' and the ')} on top.`, then: 'Then',
    crit: 'times critical hits', hitChance: 'times chance to hit',
    time: use => `divided by the ${use === 'cast' ? 'cast' : 'attack'} time`,
    gap: 'The last figure is the gap between our lines and Path of Building\u2019s own result.',
  },
};

// PLACEHOLDER: the site builder's stand-ins. No file gives these words yet.
const STAND_IN = {
  title: name => `${name}. Why it works`,
  levelHead: n => `Level ${n}`,
  thisStepNew: 'this step: added',
  // on a phone the running total sits at the right of each line, so writing.md 3.7 ("under each") does not fit there
  checkRight: 'Key in one figure at a time. The small number at the right is what your calculator shows.',
  onTheWay: 'On the way',
  oneAttack: 'One attack',
  anAttack: 'an attack',
  newTab: 'opens in a new tab',
  stepWord: 'Step',
  signWord: { '\u00d7': 'times', '+': 'plus', '\u00f7': 'divided by', '\u2212': 'minus' },
  runningTotal: 'running total',
  equals: 'equals',

  noSum: 'The sum behind this step.',
  noWording: 'We do not hold the game\u2019s wording for this one.',
  stepIs: (n, label) => `Step ${n} is ${label}.`,
  pricesFrom: (source, date, league) => `Orb prices: ${source}, ${date}, ${league} league.`,

  theseCount: counts => `These numbers count ${counts}`,
  treeAlt: skill => `Our drawing of the part of the passive tree that ${skill}\u2019s steps take.`,
  takenBy: 'step',
  soFar: (skills, items) => `So far we have worked out ${[skills, items].filter(Boolean).join(' and ')}.`,
  isNotWorked: name => `${name} is not worked out yet.`,
  skillWord: n => (n === 1 ? 'skill' : 'skills'),
  itemWord: n => (n === 1 ? 'unique item' : 'unique items'),
};

module.exports = Object.assign({}, GLOSSARY, WORKING, STAND_IN, { GLOSSARY, WORKING, STAND_IN });
