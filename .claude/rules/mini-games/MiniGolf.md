---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MiniGolf.ts"
  - "Tests/Games/MiniGolf.ts"
---

# Mini Golf (6 holes, `point`)

- 6 holes of at most 18 s each, cards 2.5 s. Everyone plays at once and balls pass through each other. 24 layouts (`layouts`), four in each of six steps of difficulty, each perhaps mirrored either way. The first shows in the countdown.
- The six places all come by once a game, in any order, so a layout stands in another place each time.
- A click putts toward the pointer at 2.5 px/s for each px of distance, at most 1600, slowing 380 px/s². Sand slows 3.5 times as quick, ice 0.36 times. Boards and bumpers keep 88%. A click within 24 px of the ball does nothing. The next putt waits until the ball lies still.
- The ball drops within 28 px of the cup under 560 px/s. Dots show the first 0.4 s of the way, the ring round the ball its power.
- Bars slide by the clock every 3.6 s. A windmill's four arms make a quarter turn in 1.1 s. Both stand on a low ridge no ball can rest on.
- A slope pulls 320 px/s² along its arrows. A pipe takes a ball within 26 px and throws it out 0.45 s later at 480 to 820 px/s; some holes are greens joined by pipes only. Water puts the ball back where it was putted after 0.7 s, and the putt counts.
- A roll is worked out once at 120 steps a second (`rollOf`), so the view holds only where from, speed, time and putts. A putt counts by what its player saw, and the page rolls your ball at your click.
- A hole closes 150 ms after everyone present is in, else after 18 s once all balls lie still.
- The fewest putts pay 6, then 5, 4, 3, 2 and 1 for the rest, the first in 1 more, a ball not in 0. Ranked by points; the most holes in one putt, 1 at least, feed Hole in One.
- Pointers are hidden, rivals' balls half clear.
- The places: a windmill garden, a castle court with a moat, a lagoon with a whale, a snowy village, a desert with red buttes and a candy land with a gingerbread house.
