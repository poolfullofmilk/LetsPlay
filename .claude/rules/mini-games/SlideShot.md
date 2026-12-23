---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SlideShot.ts"
  - "Tests/Games/SlideShot.ts"
---

# Slide Shot (8 rounds, `point`)

- Everyone aims 4 s at where their puck should stop. At the lock each aim is read where that pointer was, the lag beyond the host's waited for, 150 ms at most, and 300 ms later all pucks launch together.
- A launch is the speed that would stop the puck on its aim alone (`shotOf`); pucks bump keeping 92% of their speed, the rim 60%. The slide steps 120 times a second with plus, minus, times, divide and square roots only (`slide`), so every page slides exactly as the host and only the starts and launches travel.
- The three closest to the target inside the house score 3, 2 and 1, tied pucks sharing the higher (whole pixels, `gainsOf`). Away players shoot nothing and are never waited for.
- Ranked by points; the most bullseyes feed Bullseye.
- The place: a curling hall; pucks are curling stones in their players' colours on a painted house.
