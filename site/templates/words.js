/*
  words.js: every fixed word the site itself says, in one place.

  Three groups, so the writer can see at a glance what is settled:
    1. GLOSSARY: taken letter for letter from glossary.md.
    2. WRITING: the writer's fixed lines, from writing.md, and labels that began as
       working labels in screens.md and now stand in glossary.md.
    3. STAND_IN: words that began as the site builder's stand-ins. The writer has since given
       every one of them a row in writing.md or glossary.md; none is waiting for one.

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
  // browsing by tag on the home page (writing.md 1.16 to 1.19)
  tagHintSkills: 'Press the tags you like. Press more than one to narrow it down.',
  tagHintItems: 'Press where it goes, or what its lines mention. Press more than one to narrow it down.',
  tagClear: 'Clear tags',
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
  listNoteOverTime: 'Damage is what one enemy takes each second while it lasts, against a boss. Each number counts the steps above it as done. Mana lasts: how long you can go on casting it again each time it runs out, with no flask and no other skill.',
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
  workedLine: 'Each has steps and sums. They add up on paper, except where a row says otherwise.',
  damageOrder: ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'],
  damageHead: t => `${t} skills`,
  itemsHead: 'Unique items',
  mostNot: (n, total) => `Most names are not worked out yet: ${n} of ${total}. Each still opens to the game\u2019s own words for it.`,
  clearSearch: 'Clear the search',
  findOnHome: 'Find a skill or an item on the home page',
  colNumber: '#', colStep: 'step', colStatus: 'status', colKindCosts: 'kind and costs',
  allSteps: n => `All ${n} steps`,
  ifAfford: 'If you can afford it',
  thisStepWas: 'this step: was',
  wasBefore: n => `was ${n} before this step`,
  checkUnder: 'Key in one figure at a time. The small number under each is what your calculator shows.',
  changedByStep: 'Changed by this step',
  better: 'now better',
  worse: 'now worse',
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
  // Polish, after the first read (writing.md 1.11 to 1.14, 2.21, 3.28 to 3.30)
  soFarOf: (n, total) => `So far we have worked out ${n} of ${total} names. The rest show only the game\u2019s own words.`,
  whatStatusMeans: 'What each status means',
  startAtFirst: 'Start at the first step you have not done. The numbers are not your character\u2019s.',
  betweenTwo: 'Between two? Pick the highest level you have reached.',
  classStart: c => `${c} start`,
  kindSupport: 'Support gem',
  kindPassive: 'Passive',
  stepOnPage: 'Step {n} on {page}\u2019s page',
  usedOnePre: '{name} is ',
  usedOneLink: 'step {n} on {page}\u2019s page',
  usedManyPre: '{name} is a step on {n} pages: ',
  usedEach: '{page} (step {n})',
  usedAnd: ' and ',
  // an item page (glossary rows "What it says, and what that means", "Keep or sell", the three sections; writing.md 3.12)
  itemSaid: 'What it says, and what that means',
  keepOrSell: 'Keep or sell',
  itemWith: 'Skills to use it with',
  itemWaste: 'Skills that waste it',
  itemAround: 'What to build around it',
  notCounted: 'Path of Building does not count this line, so there is no number for it.',
  homeNoScript: 'Pick a name from the lists below.',
  namesMatch: n => `${n} ${n === 1 ? 'name matches' : 'names match'}.`,
  stepsAre: (ns, label) => `Steps ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]} are ${label}.`,
  // the sum note, sentence by sentence (writing.md 3.8 to 3.10); only the parts a sum really has are said
  noteParts: {
    hit: 'The hit', dot: 'What it takes each second', inc: 'times increases', more: 'times multipliers', resist: 'times what the boss lets through',
    onTop: types => `Add the ${types.join(' and the ')} on top.`, then: 'Then',
    crit: 'times critical hits', hitChance: 'times chance to hit',
    time: use => `divided by the ${use === 'cast' ? 'cast' : 'attack'} time`,
    gap: 'The last figure is the gap between our lines and Path of Building\u2019s own result.',
  },
};

// This group began as the site builder's stand-ins. The writer has since settled all of them
// (writing.md 1.15, 2.22, 3.14 to 3.27 and 8.5 to 8.7, and the glossary).
const STAND_IN = {
  // the browser tab's titles (writing.md 3.20)
  title: name => `${name}: Why it works`,
  titleHow: 'How we work it out. Why it works',
  titleNotFound: 'Page not found. Why it works',
  titleNoName: 'Not worked out yet. Why it works',
  levelHead: n => `Level ${n}`,
  // a name that is not a step but is worn on a worked page (writing.md 2.22)
  usedWearPre: '{name} is in ',
  usedWearLink: 'what you wear on {page}\u2019s page',
  // the heading over search results on the home page that are steps on worked pages (writing.md 1.15)
  alsoHead: 'Steps on worked-out pages',
  thisStepNew: 'this step: new',
  // "I played this" on an item page (writing.md 3.26; its title, 3.27, is put together in app.js)
  playedItemLine: (item, version) => `${item}, game version ${version}.`,
  // an item's sum (writing.md 3.21 to 3.25)
  itemSums: n => (n > 1 ? 'The sums behind what it adds' : 'The sum behind what it adds'),
  itemChanged: 'Changed by this item',
  itemWas: 'this item: was',
  itemNew: 'this item: new',
  itemBefore: n => `was ${n} without this item`,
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

  noSum: 'This step has no sum. It changes none of the numbers on this page.',
  noWording: 'The data we use holds no lines for it.',
  stepIs: (n, label) => `Step ${n} is ${label}.`,
  pricesFrom: (source, date, league) => `Orb prices: ${source}\u2019s figures from ${date}, for the ${league} league.`,

  theseCount: counts => `These numbers count ${counts}`,
  treeAlt: skill => `Our drawing of the part of the passive tree that ${skill}\u2019s steps take.`,
  takenBy: 'step',
  soFar: (skills, items) => `So far we have worked out ${[skills, items].filter(Boolean).join(' and ')}.`,
  isNotWorked: name => `${name} is not worked out yet.`,
  skillWord: n => (n === 1 ? 'skill' : 'skills'),
  itemWord: n => (n === 1 ? 'unique item' : 'unique items'),
};

// "How we work it out": writing.md section 4, copied line for line. **...** marks the words set in weight 600.
// [n], [date] and [league] are slots the page maker fills from the data.
const HOW = {
  title: "How we work it out",
  opening: "Every number on this site is a sum you can redo. This page says where the sums come from, what they assume and what they leave out.",
  who: "The team that makes these pages uses AI, and the site\u2019s owner directs it. That is who \u201cwe\u201d means on this site.",
  sureHead: 'How sure we are',
  labels: [
    ["Theory", "It follows from the game\u2019s own wording. There is no sum behind it yet, or the calculator cannot count it."],
    ["Adds up on paper", "The sum is on the page and lands within 1 in 100 of Path of Building\u2019s own figure. Nobody has played it yet."],
    ["Seen working in game", "A player did this in the game and told us, and a person read the report."],
  ],
  moves: "**What moves a status.** Theory becomes Adds up on paper when the calculator can count the step and our sum of it lands within 1 in 100 of the calculator\u2019s own figure. Adds up on paper becomes Seen working in game only through play: someone does the step in the game and tells us with \u201cI played this\u201d. No sum can earn it. A page carries the status of its sums. A step that is less sure is named beside it: \u201cAdds up on paper. Step 1 is Theory.\u201d",
  light: "**Lightly reviewed.** One page was gone over step by step. On a page marked \u201cLightly reviewed\u201d the calculator ranked what helps the skill most, we picked the steps from its ranking and read them through once. Its sums pass the same check as any other page\u2019s. What is less sure is the choice of steps and their order: treat it as a first answer.",
  dated: "**Every status has a date.** A number is worked out for one game version on one day, and the page says which. When the game changes, the sums have to be done again.",
  fromHead: 'Where the numbers come from',
  from: [
    "**The names and the game\u2019s words come from Path of Building\u2019s open data.** Path of Building is the free calculator these sums are done with. Its data is open under the MIT licence. Every skill you can pick as a gem and every unique item in it can be searched here: [n] names. Each one\u2019s wording is shown as the game writes it, never reworded. We used Path of Building as it stood on [date].",
    "**The calculator ranks, then we write the steps.** For each skill, Path of Building ranks what helps it most: support gems first, then passives for each point they cost, then unique items. We read that ranking and write the steps from it, in the order to take them.",
    "**Every number is shown as its sum.** Path of Building works the number out. We rebuild it from its parts: the hit, your increases, your multipliers, what the boss lets through, any other damage on top, critical hits, your chance to hit, and how long one cast or attack takes. A sum goes on a page only if those parts land within 1 in 100 of the calculator\u2019s own figure. Where something is left over, it is shown as a line of its own, \u201cNot explained\u201d, and never hidden.",
    "**Orb prices are poe.ninja\u2019s figures, with their date.** One job on GitHub reads poe.ninja\u2019s economy lists hourly and publishes a price file. Our pages take orb prices from that file when they are made: today\u2019s are from [date], for the [league] league. Your device never asks poe.ninja for anything. A price is always \u201cabout\u201d, because it moves. We price orbs only. What an item costs changes by the day, so the trade search shows it and we do not.",
    "**Trade links are followed only when you press them.** A trade link opens the official trade site in a new tab, with the search filled in. This site never visits the trade site itself. Nothing leaves a page until you press a link that leaves it.",
  ],
  restsHead: 'What every sum rests on',
  rests: [
    ["The boss", "Path of Building\u2019s stand-in boss, at your character\u2019s level, with 50% Fire, Cold and Lightning Resistance. It is not a boss we measured in the game."],
    ["Your level", "One of three levels on each skill page. The skill gem\u2019s level follows it."],
    ["Your weapon", "A stand-in you could find at that level, not a perfect one: the newest plain base, with each line we ask for one tier below the highest that level can roll, at that tier\u2019s lowest roll. It is the least the page\u2019s trade search asks for."],
    ["The rest of your gear", "A stand-in: a flat amount of Life and Mana and some Mana Regeneration, and nothing else."],
    ["Resistances", "None from gear. So the Resistances worked out for you are the campaign\u2019s penalty with nothing to answer it."],
    ["Accuracy", "None from gear. On an attack page, fewer attacks land in the sums than will for you once your gear has some."],
    ["Critical hits, chance to hit, cast and attack time", "Path of Building\u2019s own figures."],
    ["Rounding", "The calculator rounds as it goes, so your own sum can land a few points off."],
  ],
  leftOutHead: 'What the numbers leave out',
  leftOut: [
    "**Most of staying alive.** Each skill page gives two targets, one for Resistances and one for Life, each with its sum. Armour, Evasion and Energy Shield are not worked out yet.",
    "**Whatever a page says it leaves out.** Under its steps each page says what its numbers count. Damage is for one enemy, a boss, with the skill used over and over. A second effect that only happens some of the time is named there and not counted.",
    "**Lines the calculator cannot count.** Where Path of Building does not count a line, we say so beside it and give no number for it.",
    "**The price of items.** Orbs are priced. Weapons, gear and unique items are not: the trade search shows what they cost today.",
    "**Play.** A sum is not a test. Until a step\u2019s status is Seen working in game, nobody has told us it holds up in a fight.",
  ],
  tellHead: 'Tell us whether a step worked',
  tell: "Open a step on a skill page, or go to the foot of an item page, and press \u201cI played this\u201d. Say whether it worked, then send the report on GitHub, which needs a free account, or copy it. A person reads each report before a status changes.",
  freeHead: 'Free and open',
  free: "Why it works is free. It takes no money and carries no adverts, and uses none of the game\u2019s art or logos. The game\u2019s names and wording belong to Grinding Gear Games.",
  open: "There is no sign-in. Our own files are open under the MIT licence, for anyone to reuse.",
};

// "I played this": writing.md section 5.
const PLAYED = {
  open: "I played this",
  head: "Your report",
  wrongLevel: "Wrong level? Change the level tab at the top of the page.",
  legend: "How it went in the game",
  worked: "It worked",
  didnt: "It didn\u2019t work",
  onGitHub: "Report on GitHub (free account)",
  opened: "Opened",
  copy: "Copy this report",
  copied: "Copied",
  person: "A person reads each report before a status changes. Nothing is sent from this page.",
  account: "GitHub needs a free account. Your report is public there, under your account\u2019s name.",
  noAccount: "No account? Copy the report and post it where you like. Only GitHub is sure to reach us.",
  refused: "Your browser would not copy it. Select the text below and copy it yourself.",
  line: (skill, n, step, level, version) => `${skill}, step ${n}, ${step}, at level ${level}, game version ${version}.`,
  // the report itself (writing.md 5.1): plain characters only, so that it survives an address and a paste
  report: { head: 'Why it works: I played this', played: 'Played', step: 'Step', level: 'Level', version: 'Game version', result: 'Result', page: 'Page', note: 'Note', notSaid: 'not said', worked: 'It worked', didnt: "It didn't work" },
};

// The request on the page of a name that is not worked out (writing.md 2.11 to 2.15), and "Page not found" (section 6).
const ASK = {
  button: "Ask for this one on GitHub (free account)",
  line: "Opens GitHub in a new tab, with the request filled in. It needs a free account and is public under your account\u2019s name. We count these when we choose what to work out next, and can\u2019t say when.",
  opened: "Opened",
  title: name => `Asked for: ${name}`,
};
const NOT_FOUND = {
  line: "There is no page at this address.",
  next: "Search for a skill or an item above, or pick one below.",
};
// The list of builds and the page of each build (writing.md 12).
const BUILDS = {
  title: 'Builds',
  link: 'Builds people play',
  lead: 'The parts each build needs, for builds people are playing now. Most played first in each list.',
  source: (date, n) => `Shares count ${n} trade characters on ${date}. They show what people play. They don't prove a build is good.`,
  share: (pct, asc) => `${pct}% play ${asc}`,
  keptHead: 'Played before 1.0 too',
  keptLine: 'We found guides for these from earlier versions, and people still play them.',
  nowHead: 'Popular now',
  nowLine: 'Some use classes that came with 1.0, so they have no past to check. The rest we haven’t traced back yet.',
  jewelsHead: 'Jewels that skip the path',
  jewels: 'Some jewels let you take passives without connecting them to your tree: {w:From Nothing} and {w:Controlled Metamorphosis}. For most skills we worked out, From Nothing pays only once your tree has a jewel socket.',
  jewelsLink: 'See which skills gain from them',
  status: 'The parts are counted from what people play. Only the skills with steps below have sums of ours.',
  cls: 'Class',
  weapon: 'Weapon',
  factsHead: 'What you need',
  skillsHead: 'The skills',
  shareNote: plural => `share of ${plural} using it`,
  toSteps: name => `See the steps for ${name}`,
  early: date => `* Counted on ${date}, earlier than the rest.`,
  stepsHead: 'Worked out so far',
  fromTo: (a, b, level) => `From ${a} to ${b} damage a second at level ${level}, with this skill alone.`,
  supports: 'Support gems',
  passives: 'Passives',
  nodesHead: asc => `From the ${asc} tree`,
  itemsHead: 'Unique item, if you find it',
  olderHead: 'Did it work before 1.0?',
  played: (pct, n, plural, date) => `${n} characters were ${plural} on ${date}, ${pct}% of those counted. The skills above are the ones we picked out, with the share using each, so few will match this list exactly.`,
  missing: 'Not worked out yet:',
};

// The page of jewels that free passives from their paths (writing.md 13).
const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
const JEWELS = {
  title: 'Jewels that skip the path',
  lead: 'Some jewels let you take passives without connecting them to your tree. Here is when that beats spending the points the usual way.',
  shortHead: 'The short answer',
  short: (won, all) => `Already have a jewel socket on your tree? {w:From Nothing} beat ordinary passives for ${won} of the ${all} skills we worked out.`,
  fresh: (won, lo, hi) => `Don’t have one? Leave it. Walking to the nearest socket just for this jewel costs ${lo} to ${hi} points, and that lost to ordinary passives on ${won.length ? 'every skill but ' + list(won) : 'every skill'}.`,
  few: (won, all) => `It is best for a few points. With 8 to spend in place of 4, it beat ordinary passives on only ${won} of the ${all}.`,
  other: 'Another jewel could sit in that socket instead. We haven’t compared those.',
  status: level => `Adds up on paper. Level ${level}, damage only, on top of each skill’s own steps.`,
  rowsHead: 'With a socket already on your tree',
  rowsNote: 'damage, against ordinary passives',
  points: n => `Both sides may spend up to ${n} points. Where two sockets are equally near, this is the one where the jewel does worse.`,
  version: k => `The ${k} version`,
  takes: (names, small) => [names.join(', '), small ? `${small} small passive${small === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and '),
  against: (a, b) => `${a} a second, against ${b}`,
  same: 'about even',
  costs: 'Some of these passives also cost you something, such as Life. Read each one before you take it.',
  opensHead: 'What each version opens',
  opensLine: 'Each From Nothing names one keystone. These are the notable passives around it. You don’t need the keystone itself.',
  opensAll: n => `All ${n} versions`,
  getHead: 'Finding one',
  get: 'The search shows every version, so check the keystone in its text before you buy. We don’t know which are common.',
  metaHead: 'Controlled Metamorphosis',
  meta: (won, all, best, walked) => `{w:Controlled Metamorphosis} opens a ring around its own socket, so what it reaches depends on where that socket is. It beat ordinary passives for only ${won} of the ${all} skills, by ${best}% at most. Once the walk to a socket is counted, ${walked.length ? 'it wins only for ' + list(walked) : 'it never wins'}.`,
  metaCost: 'It also takes 5% to 20% off your Fire, Cold and Lightning Resistances. If you sit at the usual 75% limit with nothing spare, losing 5% means those hits land a fifth harder. Losing 20% means they land four fifths harder.',
  metaAll: n => `All ${n} skills, with a socket already on your tree`,
  ring: size => `${size} ring`,
  sure: ['Every number here is a sum, not a test. Nobody has played it for us yet.', 'Path of Building picked the best passives one at a time, for damage alone. A tree that has already taken the good ones nearby gains less.', 'Only the nearest sockets were tried for each skill, and only our own short trees of 14 to 27 points. A full endgame tree may come out differently.'],
};

module.exports = Object.assign({}, GLOSSARY, WORKING, STAND_IN, { BUILDS, JEWELS, GLOSSARY, WORKING, STAND_IN, HOW, PLAYED, ASK, NOT_FOUND });
