---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Jaywalk.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Jaywalk.ts"
  - "Tests/Games/Jaywalk.ts"
---

# Jaywalk (45 s, `run`)

- The loop wraps far enough off the board that a car's light drives in before it, so nothing pops up at the edge.
- Six lanes of looping cars from the seed (`lanesOf`), lanes driving opposite ways in turn and speeding up a third over the game (`pacedAt`), every car placed from the lanes and the clock alone (`carsAt`). Each crossing scores 1, to the far kerb and back in turn.
- A car knocks the runner back to the kerb they left, stunned 0.6 s, then safe 1 s in all; cars are judged where the runner saw them, 100 ms at most. Runners pass through each other and are faint to each other.
- Away runners are never judged. Ranked by crossings; the most knocks feed Speed Bump.
- The place (`Toy/Places/Jaywalk.ts`): a London shopping street on a rainy evening, the upper pavement warm from its shop windows, the lower one dusk with three gas lamps. The puddles are a thin film over the layer (`drawPuddle`), round with an uneven shore, and a coloured glint only where the light of a shop (`glints`) falls over them: with a waist or a tail, or as smooth ovals with two glints, they looked like fish. The vehicles (`Toy/Traffic.ts`: buses, black cabs, vans, milk floats, by their width) fill exactly their hit boxes: twice `halves` plus three quarters of the height is 72 px.
