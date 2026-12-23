---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/KingOfTheHill.ts"
---

# King of the Hill (45 s, `run`, levelled)

- A hill wanders the whole board on a fresh path of two waves each way, paced by a third (`wanderOf`, `rush`), so it rushes and lingers, but a runner's 900 px/s always catches it; every page places it from a few numbers in the view. Two hills from 6 players, mirrored, never overlapping.
- It shrinks from radius 180 to 90 and gives 3 points a second, split evenly among the runners inside.
- Bumps; with no steering a shove carries its full 750 px, off any hill. A shove feeds Bulldozer only when it moves a rival out of a hill, once per dash.
- Ranked by the points shown (rounded down), so an equal number is a tie.
- The place: an evening highland meadow with stone walls, sheep and pines; the hill is a terraced mound with a light blue rim exactly where it counts, its flag in the colour of whoever holds it alone.
