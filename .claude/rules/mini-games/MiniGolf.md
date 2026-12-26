---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MiniGolf.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/GolfCourse.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/ClockLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/GardenLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/CourtLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/LagoonLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/WinterLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/DesertLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/CandyLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/TableLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/DinoLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/MoonLand.ts"
  - "Tests/Games/MiniGolf.ts"
---

# Mini Golf (10 holes, `point`)

- 10 holes, 22 s at most for the first and 1 s more for each after it (`holeFor`), cards 2.5 s, about 3.5 minutes. Everyone plays at once and balls pass through each other. 50 layouts (`layouts`), five in each of ten steps of difficulty, the fifth of each playing quite unlike the others, each perhaps mirrored either way. The first shows in the countdown.
- The next hole is picked as the cards of the last come up, told as `next` in the view and laid behind them (`layAhead`) under `miniGolf 0` and `miniGolf 1` by turns. Laid when it begins, it stood on the old land for up to 0.6 s.
- The ten places all come by once a game, the clock always last, the others in any order, so a layout stands in another place each time.
- A click putts toward the pointer at 2.5 px/s for each px of distance, at most 1600, slowing 380 px/s². Sand slows 3.5 times as quick, ice 0.36 times. Boards and bumpers keep 88%. A click within 24 px of the ball does nothing. The next putt waits until the ball lies still.
- The ball drops within 28 px of the cup under 560 px/s. Dots show the first 0.4 s of the way, the ring round the ball its power.
- Bars slide by the clock every 3.6 s. A windmill's four arms make a quarter turn in 1.1 s. Both stand on a low ridge no ball can rest on.
- A kicker is a bumper that adds 340 px/s to what comes back, never over 1600, for the first 6 kicks of a roll. It must reach into a wall or leave room for a ball beside it.
- A ramp slows by 620 px/s² on its way up and throws the ball 190 to 430 px on by its speed at the lip, over water and walls, in 0.42 s (`flies`, `flySteps`): too slow and it rolls back. Its back and sides are walls. Everywhere it can throw a ball must be a green, 18 px from a wall, or water. Its middle stands in `way`, the leg after it starts 300 px behind the lip (`leapOf`).
- A funnel pulls to its middle, 280 px/s² at the edge and 680 there, with a little swirl, so nothing rests in it; a cup, a pipe's mouth or a round pond lies in its middle. The picture sinks by `highAt`, and balls, flag and dots with it.
- A wheel turns by the clock and drags the ball along; one that lies still on it goes round with it (`carried`, `restOf`), and so does a cup on it. Only the last hole has wheels. They need 36 px beside them like a windmill. `carried` turns by a formula without sine, so every page gets the same.
- A fan pushes 620 px/s² along its marked strip for 2 s, then rests 2 s by the clock of its hole (`blows`), `late` shifts it. It stands 60 px behind the strip on ground of its own, and `groundOf` keeps every land clear of it, `spotsOf` every thing 124 px away.
- A slope pulls 320 px/s² along its arrows. A pipe takes a ball within 26 px and throws it out 0.45 s later at 480 to 820 px/s; some holes are greens joined by pipes only. Water puts the ball back where it was putted after 0.7 s, and the putt counts.
- A roll is worked out once at 120 steps a second (`rollOf`), 12 s at most, so the view holds only where from, speed, time and putts. A putt counts by what its player saw, and the page rolls your ball at your click.
- A hole closes 150 ms after everyone present is in, else once its time is up and all balls lie still.
- The fewest putts pay 6, then 5, 4, 3, 2 and 1 for the rest, the first in 1 more, a ball not in 0. Ranked by points; the most holes in one putt, 1 at least, feed Hole in One.
- Pointers are hidden, rivals' balls faint until yours is in. Nothing that flies or rolls by covers a green or the round sign: `clearAt` fades it, `dinoLife` its flyer.
- The places (`Toy/GolfCourse.ts` lays the course, one `Toy/<Name>Land.ts` each): a windmill garden, a castle court with a moat, a lagoon with a whale, a snowy village, a desert with red buttes, a candy land with a gingerbread house, a breakfast table, a dinosaur valley, the moon and the inside of a great clock at midnight, whose gears (`trainOf`) mesh and keep every thing clear of them.
- `berth` of a `Land` is the room its big things keep, 84 px, the table 124 and the moon 108, or a teapot stands in the pancakes. Flat things on the table are laid with `lie`, or a fold of the cloth cuts through them. The second of two ponds is turned round, or both hold the same picture.
