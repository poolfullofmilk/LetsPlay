---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TowerStack.ts"
  - "Tests/Games/TowerStack.ts"
---

# Tower Stack (40 s at most, `point`)

- Every player stacks in their own lane, its width fixed at the start so a leaver moves no tower. One block at a time slides above each tower, quicker as it grows (`blockAt`, from its spawn, height, width and lane alone).
- A left click anywhere drops it by seen time, 150 ms or more after it spawned; your page holds your block at your click until the view answers. Every pointer is hidden.
- Within 5 px of the block under it is perfect, landing at full width; otherwise the overhang falls, and under 6 px of overlap is a miss, which ends that tower for good (`Fell` over it, its height kept). The game ends once everyone fell, or the last one standing is already tallest. The view keeps a lane's last 16 blocks.
- Ranked by height; the most perfects, 1 at least, feed Architect.
- The place: a building site over a night city; blocks are storeys with lit windows in their player's colour, their drawn edges exact, and a fallen tower goes dark.
