---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TreasureDig.ts"
  - "Tests/Games/TreasureDig.ts"
---

# Treasure Dig (45 s, `run`, levelled)

- A grid of sand tiles hides three treasures at a time, never under a hole, next to each other or under a runner, and never in the view.
- Standing 700 ms on one tile digs it; leaving it, a shove or a stun starts over. Standing on a line always digs something (`digAt`): a dig under way holds until the runner's middle is 10 px past its tile, and over a hole the nearest sand its body touches counts. The tile you dig is outlined on your own page. A treasure scores 1, and another hides at once.
- An empty hole shows the distance to the nearest treasure in tiles (the larger of the two gaps) with a matching warmth tint, updated whenever a treasure moves, and fills back after 12 s, so diggers never run out of sand.
- Bumps; Away players dig nothing. Ranked by treasures; the most tiles dug feeds Prospector.
- The place: a beach of rippled sand with rolling foam and palm shadows; holes are dug with a heap of sand beside them.
