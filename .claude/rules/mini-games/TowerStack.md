---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TowerStack.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/TowerStack.ts"
  - "Tests/Games/TowerStack.ts"
---

# Tower Stack (3 rounds of 35 s at most, `point`)

- Every player stacks in their own lane, its width fixed at the start so a leaver moves no tower. One block at a time moves above each tower, quicker as it grows (`blockAt`, from its slide, lane and the round's `site` alone).
- A round draws its `site`, the same for everybody: one of five widths the towers start with (`shares`), and a crane that glides or swings. A swing hangs from a trolley over the middle and takes 1.4 times as long, as it is quickest right over the tower.
- A left click anywhere drops it by seen time, 150 ms or more after it spawned; your page holds your block at your click until the view answers. Every pointer is hidden.
- Within 5 px of the block under it is perfect, landing at full width; otherwise the overhang falls, and under 6 px of overlap is a miss, which ends that tower for good (`Fell` over it, its height kept). A round ends once everyone fell, or the last one standing is already tallest. The view keeps a lane's last 16 blocks.
- Ranked by the height of all three towers together (`inRounds`, `games.md`); the most perfects, 1 at least, feed Architect.
- The place (`Toy/Places/TowerStack.ts`): the top deck of a skyscraper being built, New York in the thirties, blue hour. One layer a number of players, its landmarks stand in the gaps between the towers (`openAt`). A storey is one wide kept wall a colour drawn in two halves and a slice of one strip of windows, so its edges are exact at any width; a fallen tower goes dark.
