# Playtest checklist

Written by the reviewer for the owner, 27 December 2026. Its figures were checked at 21:12 UTC on commit `789f722`. The build saved for release is the next one, commit `410ccd5`: it differs only by a tab icon and by the base shown beside the three Grand Spectrums, and every sum was run again on it at 21:22 UTC with the same results. If a figure below differs on your screen, note both and carry on.

- **How long.** About 25 minutes: 15 on the PC, 10 on the phone.
- **Have ready.** Your Windows PC with a browser and the Calculator app, your phone, and your GitHub sign-in. For step 8 and step 11, someone who has not seen the site (or do them yourself and say so).
- **Getting it running on the PC.** Follow `release-guide.md`, "Setup and run", steps 1 to 4. Skip its step 5: it is step 2 and 3 here.
- **Getting it on the phone.** Part B needs the site on your phone. Either the producer gives you a preview in the Claude app, or you do Part B straight after switching the site on (`release-guide.md`, "Publish steps"), before you give anyone the address.
- **Nothing here can harm your PC, your game or your accounts.** One caution, at step 9: a report sent on GitHub is public under your account's name.

## Part A. On the PC

| Step | Do this | You should see | If not |
| --- | --- | --- | --- |
| 1 | Open the folder `docs` and double-click `skills.html` | The skills page: dark, a search box at the top right, a list of skills with weapon tags. The calculator (`index.html`) does not run from a folder and says so: test it in the private preview | Stop here. Note which browser, and send a screenshot. If it is black text on white, see `release-guide.md`, Likely errors, 1 |
| 2 | Press **Comet** in "Worked out", then press row **7, Elemental Force** | The row opens. Under "How 1,355 is made" there is a row of boxes ending "= 1,355", and below it "Adds up on paper. Worked out on 27 December 2026 for game version 1.0.1." | Note what the row shows in place of it. Carry on |
| 3 | Open Windows Calculator in **Standard** mode. Key in `560 × 1.68 × 2.57 × 0.8 + 299 × 1.13 ÷ 1.86 =` | A number between 1,341 and 1,369 (about 1,357) | Note the number. If it is near 2,116 the calculator is in Scientific mode: switch to Standard and key it again |
| 4 | Still on Comet: press row **2, Get a staff made for it**, then **Find a staff like this on the trade site** | A new tab: the official trade site, league "Conquerors of Wraeclast", a search for staves with three lines filled in (levels of Cold Spell Skills 2, Spell Damage 58, Cast Speed 29), and results or "no results" | Copy the exact words the trade site shows, and a screenshot. Also note the exact words of the three lines if they are there: we could not read the trade site's list. Carry on |
| 5 | Back on the Comet tab: at "Your level" press **41** | The same twelve steps. Row 7 now shows 735 | Note what row 7 shows. Carry on |
| 6 | Press **65**, scroll to "Staying alive", press **A boss's hit at 75% Resistance takes** | It opens to "212 × 1.36 × 0.25 = 72" | Note what opens. Carry on |
| 7 | In the search at the top type `arcane parry` and press Enter | A page headed "Arcane Parry" that says "Arcane Parry is not worked out yet." and a card with the game's own words for it | Note which page opened and what it says. Carry on |
| 8 | Ask someone who has not seen the site: "You found Doedre's Tenure. Keep or sell, and for which skill?" Give them the skills page and one minute | They say "keep it if you cast a slow spell" (or "sell" for an attack) and name Comet, inside a minute | Note how long it took and where they got lost |
| 9 | On Comet, row 7: press **I played this**, choose **It worked**, press **Report on GitHub (free account)** | GitHub's "I played this" form in a new tab with Comet, "7, Elemental Force", 65 and 1.0.1 filled in. Do **not** press GitHub's green button unless you want a real, public report. If you do send one as a test, check it carries the label `played`, then close it | Note which boxes were empty, or what GitHub showed. Carry on |
| 9b | On Comet, scroll to "Every point placed" and press **Get this tree as a file for the game**. Put the file in Documents, My Games, Path of Exile 2, BuildPlanner, then open the Build Planner in the game | A build named "Comet: full tree", with 88 passives marked on the Sorceress tree and Comet with its supports | Note what the game says. Nobody has opened one of these files in the game yet |

## Part B. On the phone

| Step | Do this | You should see | If not |
| --- | --- | --- | --- |
| 10 | Open the Comet page. Tap row 7, then tap the underlined name **Raw Power** | The row opens with its sum, one line under another. A card comes up from the bottom with "Raw Power" and a **Close**. Nothing can be dragged sideways | Screenshot what is cut off or runs off the side, and name the phone |
| 11 | Ask someone who has not seen the site: "You play Lightning Arrow and it feels weak. What do you do next, and what does it add?" Give them the phone and three minutes, no help | They name a step from the Lightning Arrow page and its "adds" figure inside three minutes | Note how long it took, and what they pressed first |
| 12 | Only once the site is switched on: open `https://anarkits.github.io/why-it-works/nothing-here` | "There is no page at this address." with the search and the worked names under it, in the site's dark look | Copy what the page says. If it is GitHub's own plain "404", wait two minutes and try again |

## What to send back

- Yes or no for each step.
- For each no: what appeared instead (the exact words, or a screenshot).
- For step 4: the trade site's own words for the three lines.
- For steps 8 and 11: the time taken, and whether it was you or someone new.
- The name of your browser and your phone.
