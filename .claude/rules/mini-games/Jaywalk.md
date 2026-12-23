---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Jaywalk.ts"
  - "Tests/Games/Jaywalk.ts"
---

# Jaywalk (45 s, `run`)

- The loop wraps far enough off the board that a car's light drives in before it, so nothing pops up at the edge.
- Six lanes of looping cars from the seed (`lanesOf`), lanes driving opposite ways in turn and speeding up a third over the game (`pacedAt`), every car placed from the lanes and the clock alone (`carsAt`). Each crossing scores 1, to the far kerb and back in turn.
- A car knocks the runner back to the kerb they left, stunned 0.6 s, then safe 1 s in all; cars are judged where the runner saw them, 100 ms at most. Runners pass through each other.
- Away runners are never judged. Ranked by crossings; the most knocks feed Speed Bump.
- The place: a wet city street at night; cars, vans and buses fill exactly their hit boxes.
