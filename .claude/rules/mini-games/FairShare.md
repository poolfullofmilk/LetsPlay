---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/FairShare.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/FairShare.ts"
  - "Tests/Games/FairShare.ts"
---

# Fair Share (10 rounds, `point`)

- One treat a round lies on the paper, one of four for that round, 32 in all and odder each time: from a pizza, a cherry pie, a watermelon or a fried egg over a pear, a cheese, a banana or a fish to a guitar, a snail, a dinosaur or an octopus (`Treats.ts`, in eight levels). Rounds 3 and 4 share a level, 7 and 8 too, never with the same treat. It is turned any way, perhaps mirrored, and always fits a circle 560 px across. A pin stands in it. The view carries the coming treat (`next`) while the last round shows its result, so every page has the toy before it lies there.
- Two rounds are cut differently: in the fifth the treat has holes that weigh nothing (a bitten doughnut, a pretzel, a teapot, a cake in the shape of an 8), in the ninth it lies there in 2 to 6 pieces that all count (a broken biscuit, a paw, moon and star, a caterpillar). `more` holds those loops: inside the first one a hole, outside a piece. `outlineOf` joins them into one line for the areas, holes run the other way round.
- Every cut runs straight through the pin and the whole treat. One click by seen time cuts towards your pointer, for good; a click within 20 px of the pin points nowhere and cuts nothing. The share is the area of the very outline that is drawn (`shareOf`), the miss how far it lies from half, in tenths of a percent.
- The pin is drawn from the seed until it stands well inside the edge, one side's share swings by 35 to 80 points as the line turns, and 5 degrees off the best way costs a percent or more (`pinOf`). A way that halves it exactly always exists (`halvingOf`).
- A round gives 7 s, announced, the first 600 ms after Go, and closes once everyone present has cut. The three closest get 3, 2 and 1, an equal miss sharing. Away is never waited for, and whoever leaves takes their cut along.
- Your page draws a dashed line through the pin and your pointer, solid in your colour from your click on, and dashed again when the host has not confirmed it 0.6 s later, so you can still click. The view says only who has cut, `secret` your own cut. Hidden pointers. The reveal (3.2 s) draws every cut with its owner's shape at the end, then a knife opens the treat along the best one, both shares on the halves and everyone's miss on the cards.
- Ranked by points; the smallest miss feeds Even Steven.
- The place (`Toy/Places/FairShare.ts`): a village baker's table at five in the morning, seen from above, lit by one lamp and the oven's embers. The paper is the calmest and brightest spot. The treat is a toy of its own there, flat to the viewer so its outline is the rules' to the pixel (`treatToy`). A PC without WebGL2 paints the old table.
