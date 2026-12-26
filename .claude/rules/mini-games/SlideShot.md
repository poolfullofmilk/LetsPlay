---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SlideShot.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/SlideShot.ts"
  - "Tests/Games/SlideShot.ts"
---

# Slide Shot (8 rounds, `point`)

- Everyone aims 4 s at where their puck should stop. At the lock each aim is read where that pointer was, the lag beyond the host's waited for, 150 ms at most, and 300 ms later all pucks launch together.
- Each round the house lies anywhere whole on the ice, its middle 230 px from the rink's at most, and every puck starts anywhere on the ice outside of it, 90 px from another at least (the owner: random, not a ring). The farthest start goes to whoever had the shortest ways so far (`ways`), so over a game all get the same mix.
- A launch is the speed that would stop the puck on its aim alone (`shotOf`); pucks bump keeping 92% of their speed, the rim 60%. The slide steps 120 times a second with plus, minus, times, divide and square roots only (`slide`), so every page slides exactly as the host and only the starts and launches travel.
- The three closest to the target inside the house score 3, 2 and 1, tied pucks sharing the higher (whole pixels, `gainsOf`). Away players shoot nothing and are never waited for.
- Ranked by points; the most bullseyes feed Bullseye.
- The place (`Toy/Places/SlideShot.ts`, models in `Toy/ToyBench.ts`): a snow globe on a toy maker's bench by lamp light. The ice is the rink to the pixel, a village no higher than a thumb stands on the snow around it, never over the ice. Pucks are curling stones in their players' colours, the house lies painted in the ice (`drawRings`). The key winds down and the pins of the music box turn every frame, flakes whirl on with every round. All else is one layer, without WebGL2 the painted curling hall stays.
- Every part of a drawn puck turns round its middle: a part off the middle fits no turned picture, and the puck flashes flat after each shot.
