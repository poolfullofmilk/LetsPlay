---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MineSweep.ts"
  - "Tests/Games/MineSweep.ts"
---

# Mine Sweep (75 s, `point`)

- One shared field on a grid of 22 by 11 tiles of 68 px. 14 shapes (`shapes`) of 126 to 230 tiles in a pond: nearly whole, two islands, a ring, a heart, stairs, a bow, three diamonds, a windmill, a snake, a wave, a smile, six beds, a fish and an H, each turned left to right and top to bottom by the seed. No shape comes back within a game.
- 18% of a field's tiles are mines (`mineShare`). Three free 3 by 3 pockets or more, one at least in every part that stands alone, open at Go and reach the view 150 ms ahead; a field is only used when 8 tiles or more can be worked out at once.
- A tile pays 1. One without mines around it opens its neighbours too, 35 ms a step, unpaid. Paid tiles carry the opener's mark.
- A mine costs 3, never below 0, stays in sight and stops your clicks 2.5 s from when you saw it.
- The first by seen time gets a tile: a click that lands later but was seen earlier takes the tile and its point over. A click seen before the end counts up to 150 ms after it.
- A field with no safe tile left makes way for a fresh one of another shape and crop after 1.5 s, about 2 fields with 2 players and up to 7 with 10. With under 6 s left the game ends there.
- The view holds the shape's number and never a mine that has not gone off. Hidden pointers.
- Ranked by points; the most mines stepped on, 2 at least, feeds Big Boots.
- The place: a tulip field in spring with turning windmills, a canal with ducks and a boat, a farm and cows. The field grows grass, wheat, lavender, cabbage or pink tulips, with water lilies around it.
