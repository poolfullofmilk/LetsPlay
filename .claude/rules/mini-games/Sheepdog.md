---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Sheepdog.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Sheepdog.ts"
  - "Tests/Games/Sheepdog.ts"
---

# Sheepdog (50 s, `run`, levelled)

- Every runner is a sheepdog at 900 px/s who carries nothing: the sheep move by where it stands. The rail holds the dogs too (`walls`: four boxes along its sides and 32 discs that touch it from outside, round its corners). A sheep within 150 px flees straight away, 150 to 430 px/s the nearer the dog, several dogs adding up, eased in. Scared sheep within 130 px of each other close up and run as one herd, 40 px apart, so several go home in one push; a calm one strolls at 30 px/s, round every pen, and hardly ever goes home by itself.
- A sheep that would run into the rail or a shut pen takes the least turn that still gets somewhere, and the paddock's corners are round: held from 8 sides at 32 spots along the rail it was always over 110 px away 1.5 s later.
- A sheep whose middle enters a present player's round pen (88 px) is home for 1 point and stays there. Another trots in 1.2 s later, 8 at once plus half the players, over the rail between two neighbouring pens, each pair in turn and never through barn, shed or pond (`gateBy`), to the best of 12 spots away from all and as far to both, and minds no dog until it is inside.
- From 8 s one black sheep at a time is worth 3: it notices a dog from 200 px and runs up to 520 px/s, the next 4 s after it is home.
- Right click barks every 3 s: every sheep within 270 px bolts straight away at 680 px/s for 0.6 s. An Away player's pen is shut, turns sheep aside, and their dog scares nobody.
- The flock goes out 15 times a second in whole pixels, each sheep from where it was to where it is, about 3 to 4 KB/s, and every page eases it over 40 ms so a late view never jerks it. Every pen stands against the rail, evenly along it (`pensFor`) and dealt by the seed, which is what makes them fair: spaced by angle, the two end pens, one always the host's, won 26% and 33% of games with 8 players and the others 5 to 8%. Ranked by points; the most sheep home within 2 s of each other, 2 at least, feed Good Dog.
- The place: a hill farm in Wales at first light, all of it whole in the four corners: red barn, stone farmhouse with a cock, duck pond, shearing shed with a mountain of wool and a shorn sheep in a pullover. Mist lies at the edges and thins out over the first 34 s. The pens, sheep and collies are kept toys (16 directions, 5 and 3 poses); a collie runs under every player's shape and sits down when it waits. Without WebGL2 it is still the painted farmyard.
