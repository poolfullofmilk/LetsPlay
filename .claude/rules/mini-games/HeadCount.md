---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/HeadCount.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/HeadCount.ts"
  - "Tests/Games/HeadCount.ts"
---

# Head Count (5 rounds, `point`)

- Five clay paths, and ducks, frogs, mice and rabbits crossing both ways, some in hats, swaying from the third round on. The question shows 1.8 s, then 15 to 30 of them cross in 6.5 s, more and quicker each round but the last, and everyone has 6 s to pick a number from 1 to 20.
- The questions get trickier, all from the seed: one animal, then hats (any, none or one kind), an animal with or without a hat, everyone but one animal, two animals, or only those going left or right. The last says `Remember Everyone` and asks only once they are gone.
- The seed sets each one's kind, hat, path, way and start, each path its own pace, and its place comes from the clock alone (`placeOf`). Two on one path are 150 px apart at least while the paths never cross, so nobody is ever hidden. All are off the board when the numbers show.
- Your own pointer is hidden until the numbers show, so nobody counts along with it (the owner's rule), and no lucky star comes.
- An exact count pays 5, one less for each one off. A pick can be changed until the round ends, 1.2 s after everyone present has one or 150 ms past the 6 s, so nobody needs to be quick and lag costs nothing. The view says only who picked, `secret` your own pick, until the reveal (3.5 s) puts every picker under their number.
- Ranked by points; the most exact counts, 2 at least, feed Bean Counter. Hidden pointers. A modified client can count the view's list, the same limit as aiming.
- The place: rice terraces on Bali at first light, seen from the front, one path on each step exactly on `lanes`, its flooded field behind it. Everything tall stands behind the top path, the buffalo, the lotus pond and the tipping bamboo below the last one, so nothing covers an animal. Animals and hats are kept toys (2 poses, both ways), in the question too. Without WebGL2 it is still the painted garden.
