---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TreasureDig.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/TreasureDig.ts"
  - "Tests/Games/TreasureDig.ts"
---

# Treasure Dig (45 s, `run`, levelled)

- A grid of sand tiles hides three treasures at a time, never under a hole, next to each other or under a runner, and never in the view.
- Standing 700 ms on one tile digs it; leaving it, a shove or a stun starts over. Standing on a line always digs something (`digAt`): a dig under way holds until the runner's middle is 10 px past its tile, and over a hole the nearest sand its body touches counts. The tile you dig is outlined on your own page. A treasure scores 1, and another hides at once.
- An empty hole shows the distance to the nearest treasure in tiles (the larger of the two gaps) with a matching warmth tint, which cross-fades whenever a treasure moves (`clueOf`), and fills back after 12 s, so diggers never run out of sand.
- Bumps; Away players dig nothing. Ranked by treasures; the most tiles dug feeds Prospector. A lucky star lies on sand nobody has dug, never on a number.
- The place: a dig in the Gobi from above, the tiles divided by string and pegs. One giant is dug out along the edge, its tail down the left side and its skull in the top right corner, and a second one still lies under the tiles as a faint print in the sand, never stronger, so it is not taken for a clue; the tools of the dig stand in the strip on the right. Holes have a wall of layered sand and a heap on the front rim; a bone or a shell on a heap is chance by tile and never lies at a treasure.
