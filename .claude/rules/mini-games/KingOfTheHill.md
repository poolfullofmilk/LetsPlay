---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/KingOfTheHill.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/KingOfTheHill.ts"
---

# King of the Hill (45 s, `run`, levelled)

- A hill wanders the whole meadow on a fresh path of two waves each way, paced by a third (`wanderOf`, `rush`), so it rushes and lingers, but a runner's 900 px/s always catches it; every page places it from a few numbers in the view. Two hills from 6 players, mirrored, never overlapping.
- It shrinks from radius 180 to 90 and gives 3 points a second, split evenly among the runners inside.
- Bumps; with no steering a shove carries its full 640 px, off any hill. A shove feeds Bulldozer only when it moves a rival out of a hill, once per dash.
- Ranked by the points shown (rounded down), so an equal number is a tie.
- The place: a Swiss mountain pasture on a bright summer day, seen from above. Hills and runners keep to `meadow`, so nobody stands on a roof, a wall, a cow or in the brook, which all lie round it, and the meadow holds only flat trails. The hill is one kept toy of radius 180 (`knollToy`, two shapes) drawn at the size that counts: grass terraces, a worn spiral path, a light blue rim exactly where it counts, its flag in the colour of whoever holds it alone. The shadow of a cable car crosses every 26 s, never in rain or fog. Without WebGL2 it is still the painted highland meadow at evening.
