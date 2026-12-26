---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MineSweep.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/MineSweep.ts"
  - "Tests/Games/MineSweep.ts"
---

# Mine Sweep (75 s, `point`)

- One shared field on a grid of 22 by 11 tiles of 68 px. 14 shapes (`shapes`) of 126 to 230 tiles in a pond: nearly whole, two islands, a ring, a heart, stairs, a bow, three diamonds, a windmill, a snake, a wave, a smile, six beds, a fish and an H, each turned left to right and top to bottom by the seed. No shape comes back within a game.
- 18% of a field's tiles are mines (`mineShare`). Three free 3 by 3 pockets or more, one at least in every part that stands alone, open at Go and reach the view 150 ms ahead; a field is only used when 8 tiles or more can be worked out at once.
- A tile pays 1. One without mines around it opens its neighbours too, 35 ms a step, unpaid. Paid tiles carry the opener's mark.
- A mine costs 3, never below 0, stays in sight and stops your clicks 2.5 s from when you saw it.
- The first by seen time gets a tile: a click that lands later but was seen earlier takes the tile and its point over. A click seen before the end counts up to 150 ms after it.
- A field with no safe tile left makes way for a fresh one of another shape and crop after 1.5 s, about 2 fields with 2 players and up to 7 with 10. With under 6 s left the game ends there.
- The view holds the number of the shape and of the next one and never a mine that has not gone off. Hidden pointers.
- Ranked by points; the most mines stepped on, 2 at least, feeds Big Boots.
- The place (`Toy/Places/MineSweep.ts`, models in `Toy/PolderLand.ts`): a Dutch polder on an April morning. Left a canal with gabled houses, a clinker quay and a white draw bridge that opens for a barge of tulips, cheese carriers trotting along; right a tower mill, washing in the wind, a green house with planted wooden shoes at its door, cows; above and below bands of tulips.
- Three pictures: the land (`mineSweepLand`, once), the raft of boards and soil with lilies, a boat and a heron in the free water (`mineSweepRaft 0` and `1` by turns, the next field's laid ahead under the present one), the field (`mineSweepField`, a 2D canvas put together from kept toys, so a click is answered in the same frame and no worker is asked; it takes the raft in as soon as that is there, one whole picture less a frame). All five crops are asked for at once, or a new field would show the flat painter for a moment.
- Cloud shadows go over land and water but under the raft, so the field keeps its light. Barge, bridge and carriers follow `now` alone.
