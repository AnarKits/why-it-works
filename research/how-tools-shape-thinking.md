# Shape the tool, shape the player

> **Read with this in mind.** We are in development. Wherever this report suggests testing with players, that belongs after development and is not a step of ours (see `team.md`). The rules it proposes are proposals: the owner has not signed them off. Written 30 December 2026.

## The answer

A tool shapes thinking by making some actions easy to see and try, by holding facts the person would otherwise have to remember, and by teaching a picture of how things work through what it shows. Build it around the player's goal: show what they can do, what a choice will change before they make it, and what did change afterwards. Then watch new players use it, because neither its owner nor an AI can see it with a newcomer's eyes.

**About the word.** "Meta-development" appears not to be an established term, though we made only one dedicated search. The closest is [meta-design](https://l3d.colorado.edu/wp-content/uploads/2011/09/EUD-meta-design-online.pdf): building a tool so its users can keep shaping it. Here, meta-development means building a tool with its effect on thinking in mind.

Labels: **[Study]**, **[Theory]**, **[Opinion]**, **[Ours]** (our inference). Every "On RespeKit" line is our inference.

## The ideas

### Affordances: what this person can do with this thing

**Says:** An affordance is a possible action. It is a [relation between a person and a thing](https://web.eecs.umich.edu/~stellayu/teach/2023action/papers/1979gibsonAffordance.pdf), so a knee-high step differs for a child and an adult [Theory].

**Often got wrong:** Your summary called it a physical property of the tool. It depends on the person too, and exists even if unnoticed.

**Best evidence:** On a tablet charting app, all 16 people found some visibly marked features, but only [6 of 16 found zoom](https://arxiv.org/pdf/1806.06084), which had no cue [Study]. **Limit:** a small test by the app's own makers, and one marked feature was still missed by everyone.

**On RespeKit:** A small node is easy with a mouse and hard with a thumb. Check every action on both.

### Signifiers: the cue that says so

**Says:** A signifier is [any cue you can perceive](https://jnd.org/signifiers-not-affordances/) that tells you what can be done, and where [Theory].

**Often got wrong:** The door plate and handle mostly signify where to push or pull.

**Best evidence:** With weak cues, 71 people took [22% longer to find where to click](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/) [Study by a consultancy]. **Limit:** it timed finding a target, and whole tasks would often slow less.

**On RespeKit:** Taken, reachable, out-of-reach and suggested nodes should each look different in more than colour. Decoration should never glow like a node.

### Mental and conceptual models: the picture in the head

**Says:** A conceptual model is the explanation a designer or teacher makes on purpose. A mental model is [what the person really believes](https://www.perlego.com/book/1553915/mental-models-pdf), usually incomplete and shifting. The [product itself](https://jnd.org/design-as-communication/) has to carry one to the other [Theory].

**Often got wrong:** The two get treated as one. A wrong picture can also last for years, because it [mostly works](https://gwern.net/doc/science/physics/1986-kempton.pdf).

**Best evidence:** People taught how a control panel worked learned its steps faster and [worked out new ones more easily](https://doi.org/10.1207/s15516709cog0803_3). What helped was knowing which control connects to what; general principles did not [Study]. **Limit:** a 1980s device, and we read only the abstract.

**On RespeKit:** Show the exact link: this node changes this number, for this skill. "Increased" and "more" sound alike, but [one adds and the other multiplies](https://pathofexile.gamepedia.com/Increase) (first-game wiki, search extract only), so draw the difference.

### The two gulfs: "how do I?" and "did it work?"

**Says:** The gulf of execution runs from a person's goal to the system. The gulf of evaluation runs [from the system back to the goal](https://cs.pomona.edu/classes/cs181dt/assets/readings/dm-interfaces.pdf) [Theory].

**Often got wrong:** Your summary placed the gulfs between two models. They lie between a person's goals and the system; a good model is one way across.

**Best evidence:** The original paper is an argument with no experiment. **Limit:** it helps you ask good questions and cannot prove a design works.

**On RespeKit:** Players think "I keep dying" while nodes say "12% increased". Let them start from the goal, then show whether each choice served it.

### Cognitive ergonomics: fitting the mind's limits

**Says:** Fit the tool to what people can notice, hold in mind and reach.

**Often got wrong:** "Hick's law says show fewer options." A review argues the law [rarely applies to interfaces](https://hal.science/hal-02867301v1/document) [Opinion, from a review]. Show less to ease searching and deciding.

**Best evidence:** With a brief blank between two pictures, people took [about 11 seconds](https://www2.psych.ubc.ca/~rensink/publications/download/PsychSci97-RR.pdf) on average to spot a change in a minor area. Without the blank, spotting a change took about one second [Study]. **Limit:** these were pictures in a lab.

**On RespeKit:** A press on the tree can change a total elsewhere. Mark the change where it happened, and leave a trace for anyone who looked away.

### Distributed cognition: thinking with the page

**Says:** Thinking is spread across people, objects and time. Pilots set markers on the speed dial in a quiet moment, then later [just look for the gap](https://courses.ischool.berkeley.edu/i290-3/s05/papers/How_a_cockpit_remembers_its_speeds.pdf) [Observation].

**Often got wrong:** The tool does not strengthen memory. It swaps remembering for looking.

**Best evidence:** A puzzle got easier as more of its rules were built into the objects, and [nobody broke a built-in rule](https://pages.ucsd.edu/~scoulson/203/zhang.pdf) [Study]. **Limit:** 18 people, and few could state those rules afterwards.

**On RespeKit:** Let the player set a target once, such as Fire Resistance, and mark it on the gauge. If they should learn a rule, say it once as well.

### HCI and interaction design: watch, fix, repeat

**Says:** Study people doing real tasks, change the design, and test again.

**Often got wrong:** "Five users find 85% of problems." That was an average: groups of five found [between 55% and 99%](https://link.springer.com/content/pdf/10.3758/BF03195514.pdf) in one test [Study].

**Best evidence:** Across 87 studies of involving users, [52 were positive, 12 negative and 23 unclear](https://opus.lib.uts.edu.au/bitstream/10453/32295/1/Accepted%20IST%20manuscript.pdf) [Study]. **Limit:** the link is not simple, and we read only the abstract.

**On RespeKit:** Run several small rounds, with fixes between them.

## What pushes back

| Easy lesson | What complicates it | What we would do [Ours] |
|---|---|---|
| Light up every available move | In a scheduling task, 43 people shown every legal slot [planned less and wasted more moves](https://dspace.library.uu.nl/bitstream/handle/1874/10639/Nimwegen_05_Performance-in-a-planning-task.pdf?sequence=2). All still finished, in similar time. | Highlight what serves the player's goal |
| Show all the parts and people will understand | People [overrate how well they understand](https://pmc.ncbi.nlm.nih.gov/articles/PMC3062901/) how things work, more so when parts are visible. (A correlation.) | Show cause and effect; test predictions |
| Put it on hover | Only [42% of 59 people](https://inria.hal.science/hal-01188973/document) ever hovered over a chart. A pulse and a hand icon did not help; a short demonstration did, in early results. | Demonstrate once; never rely on hover |
| Make undo free | When moves or undo cost effort, people [planned more](https://scilit.com/publications/9bfeb83201882d76875c84536bbc916a) (search summary only). | Keep undo free, with the goal in view |
| Guide everyone | Across 60 teaching experiments, strong help aided beginners and [held back the knowledgeable](https://d-nb.info/1398457086/34). | Make help easy to dismiss |
| Keep to "7 plus or minus 2" items | Folklore for menus. Its author called the sevens a [coincidence](https://psychclassics.yorku.ca/Miller/); about [four chunks](https://memory.psych.missouri.edu/assets/doc/articles/2001/cowan-bbs-2001.pdf) is a better figure for memory. | Never ask players to remember a number between screens |
| Give a reason and people will judge for themselves | People [still over-trusted](https://arxiv.org/pdf/2102.09692) suggestions that came with explanations. | Point at something they can check |

The pattern: let the tool add up, compare and reveal, and take care when it starts choosing. In a review of 18 experiments, harm when automation failed was most likely [once it moved from informing to choosing](https://api.crossref.org/works/10.1177/0018720813501549) [Study, abstract only]. A beginner may still want one suggested step, so make it checkable and keep the alternatives visible [Ours].

## What this does to the six rules

| Rule | Change [Ours] |
|---|---|
| 1. Start from this game | **Stronger.** Start from the player's goal, and keep the tree laid out as in the game. |
| 2. One thing first | **Changed.** The strongest signal must mean "useful for your goal". "Available" is too weak. |
| 3. Show it, then name it | **Sharper.** Show the workings as well as the parts. Diagrams help [only those who can read them](https://mechanism.ucsd.edu/bill/teaching/F12/cs200/Readings/larkin.whyadiagramissometimesworth.1987.pdf). |
| 4. Every choice answers back | **Strongest gain.** Answer before the press too, with a preview. |
| 5. Help, then step back | **Stronger, with a limit.** Beginners need more support, which can be visual. We found no proven way to detect expertise automatically. |
| 6. Familiar to use | **Stronger, with a warning.** Players also bring wrong pictures from other games and everyday English. |

## How to develop a tool this way

This is our combination of published practices, untested as a whole.

1. **Choose the player and five to seven tasks.** Use their words: "I keep dying. What do I change?" The owner decides whose problem wins.
2. **Write the story before the screen.** What do they want, see and do, and how do they know it worked?
3. **Compare two lists.** One holds everything the page can do. The other, made from a screenshot alone, holds everything that looks pressable. Fix whatever appears on only one.
4. **Build rough versions that behave differently.** The AI recommends one. The owner judges by doing the task.
5. **Have a separate AI session walk through it.** Ask at each step, "What might a first-timer misread?" Record the answers as guesses, and stop after a round or two.
6. **Watch two or three players, fix, and repeat with new people.** Our stopping rule: new players finish unaided in two rounds running.
7. **After release, look for uses nobody planned.** Support the good ones.

### What the AI may not judge

- **Whether a newcomer will understand.** In one study, ten people exposed 10 possible failure points in two phone apps; [all the AI runs together exposed 3](https://arxiv.org/abs/2512.03568) [Study].
- **Where people will press.** AI clicks differed significantly from real ones in [53% of tasks](https://arxiv.org/abs/2605.18302) [Study; the authors work for a company that sells user testing].
- **Which version players will like,** or when the design is finished.

It is still useful as an extra inspector. People plus an AI found [84% of known faults, against 57% for people alone](https://arxiv.org/abs/2510.17056) [Study, small]. This narrows our earlier "fresh reader" check: a separate AI can catch faults, but only players can pass a design.

### One cheap test: predict, press, teach back

About 15 minutes each, with people who have not seen the site. Give no help.

1. **Predict:** "Before you press that, what will happen to your character?"
2. **Press:** "What changed?" Note wrong guesses, long pauses and presses on things that do nothing.
3. **Teach back:** "Explain this to a friend who starts tomorrow." Then set a new problem: "You keep dying to fire. What do you change?"

A wrong prediction is the finding. Save "why?" until the end, because asking people to explain [can change how they act](https://doi.org/10.1037/a0021663). Have two observers take notes separately: four evaluators watching the same sessions [all agreed on only 20% of problems](https://researchprofiles.ku.dk/en/publications/the-evaluator-effect-in-usability-studies-problem-detection-and-s/) [Study, abstract only].

## What is uncertain

- **We found no study of a build planner.** The evidence comes from thermostats, puzzles, charts, cockpits and phone apps.
- **The test is reasoned from related research.** We found no figure for how reliable predicting or teaching back is as a measure.
- **Not read:** Gibson's 1977 paper, Norman's *The Design of Everyday Things* (only its preface and quotations), and several other founding books. Several studies were seen only as abstracts.
- **Refused:** the ACM library, several university archives and some game guide sites blocked automated reading. Reddit was not searched.
- **The AI studies trail the technology.** Most tested older models on a few apps, many are not yet peer reviewed, and they disagree on whether AI beats human reviewers.
