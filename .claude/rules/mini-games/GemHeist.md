---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GemHeist.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/GemHeist.ts"
  - "Tests/Games/GemHeist.ts"
---

# Gem Heist (45 s, `run`, levelled)

- Every player has a home pad on their start spot, kept clear of the score pills (`lowestPad`). One gem waits in the middle, and from 6 players a second drops there 2 s after Go (`twoFrom`); touching one picks it up, the nearer winning a tie, and its carrier runs 700 px/s instead of 900.
- Carrying it into your own pad scores 1, a rival's pad nothing; a new gem shows 1 s later in the middle, away from the runners and the other gem, announced. Two gems are carried, stolen and brought home each on their own, and nobody holds both: a carrier picks up and steals nothing.
- Bumps; a dash into a carrier who held the gem 0.5 s steals it (a shield shows while they are safe; 1 s got almost every gem home), and a carrier who goes Away or leaves drops it.
- Ranked by points; steals feed Master Thief.
- The place: a sultan's treasury in Istanbul at night, with a burglar's rope through the open dome and a guard asleep over his board game; a spotlight follows each gem, the alarm lamps turn while one is carried and the carrier's own carpet glows. A PC without toys sees a museum with the same pads.
