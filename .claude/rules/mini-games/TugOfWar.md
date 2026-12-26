---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TugOfWar.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/TugOfWar.ts"
  - "Tests/Games/TugOfWar.ts"
---

# Tug of War (5 rounds of 14 s at most, `point`)

- Two sides pull one rope over a mud pit, Blue and Amber drawn fresh each round as Golden Goal draws its teams (`Teams.ts`). Everyone clicks on the beat, anywhere: a ring closes on the drum in the middle and the drum sounds at that same moment on every page, 22 beats from about 0.7 s apart down to 0.44 s.
- Within 75 ms of the beat is Perfect and pulls 2, within 150 ms Good and pulls 1, anything else, a second click on one beat too, slips and costs 0.5. So clicking all the time loses.
- A side pulls with the average of its present players, so one holds two, and someone Away or gone neither helps nor hurts. Each beat moves the knot by the difference 300 ms after it (`settleAfter`), since a click counts by seen time, up to 150 ms late. Your own page shows your verdict at the click. A rival's heave starts when your page hears of it (`met`), or it would begin at its peak.
- The knot over a side's flag, 4 from the middle, ends the round; after the last beat whoever is ahead wins it, and level is a draw. The winning side scores 3 each and the best puller of each side 1 more, then the losers sit in the mud for 3.2 s before 3, 2, 1, Go.
- The bot clicks up to 140 to 250 ms off the beat, a hand of its own each round, mostly far less, and skips 1 beat in 16.
- Ranked by points; the most Perfects, 8 at least, feed Anchor. Hidden pointers, no music but the drum. A lucky star lands only beside the drum or on the grass.
- The place: midsummer by a northern lake in the evening, with a maypole, red cottages, a feast at a long table and a crowd behind the fence that jumps on the beat. Without WebGL2 it is still the painted village fair.
