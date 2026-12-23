---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/JellyPop.ts"
  - "Tests/Games/JellyPop.ts"
---

# Jelly Pop (66 s, `point`)

- Three shared boxes of 22 s each on a grid of 18 by 9 jellies of 84 px. 12 shapes (`shapes`) of 94 to 162 jellies with blocks of chocolate in the rest, each perhaps mirrored. The first box falls; the other two slide up, right or left, each another way (`ways`). Arrows at the edge show where new jellies come in.
- Five colours a game, each as one of three kinds (`looks`), so 15 kinds and 243 sets. No group is over 6 in a fresh box; a new jelly copies a neighbour 12% of the time.
- A group of 2 or more pays its size squared over 4, rounded down: 1, 2, 4, 6, 9 for 2 to 6. Pointing at a group outlines it with its worth. A lone jelly stops your clicks 0.4 s.
- Every 5 s at most one new jelly is a bomb or a rainbow. A bomb takes the eight around it and pays for all of them, a rainbow belongs to every group it touches and goes with the biggest when clicked itself.
- A click is judged on the box that player still saw (kept 1.4 s, looked up by their lag) and on jellies where they are drawn while sliding.
- A pop shows at once and pays 150 ms after it was seen, to the first by seen time.
- The next box, or a fresh one when no group is left, comes in at once and is worth nothing to anybody.
- The view holds the box as a string, the number of its layout, the kinds and the pops of the last 0.9 s.
- Ranked by points; the biggest group popped, 5 at least, feeds Sweet Tooth.
- The place: a sweet shop's window with jars, lollies, a striped awning and a brass machine that puffs as it refills the box.
