---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Timber.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Timber.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/TimberTrees.ts"
  - "Tests/Games/Timber.ts"
---

# Timber (4 trees, `point`)

- 15 s a tree and 3 s between them: the old one falls, the next lands and is named. Everyone chops their own copy of the same 200-piece tree. Points and the row of clean chops carry over.
- Four of 16 kinds a game (`woods`), none twice, the next always in another of 5 places. Each has its own bark, branches and pattern: bare pieces between branches, how many follow on one side, how often the side turns.
- A click left or right of the middle moves you there and chops, at most every 80 ms. The first 3 pieces are bare, and a left and a right branch never follow each other, so there is always a way through.
- A piece is 1 point, a golden one 3: 1 in 14, up to 1 in 6 on an apple tree or a palm. A third of the frozen fir is iced: two chops, 2 points.
- Stepping into the lowest branch chops nothing. A branch coming down on your side takes the piece without a point. Both leave you dizzy for 1 s.
- `pressed` is shared by host and page: your chop shows at your click and counts by its seen time.
- The whole tree is in the view from its start: a modified client's limit. The next tree's kind is in it too, because its place is laid ahead (`drawAhead`, two roles by turns) under the present one.
- Someone watching sees the leader's tree.
- Ranked by points; the longest row of chops without a bonk, 40 at least, feeds Tree Surgeon.
- The place (`Toy/Places/Timber.ts`, trees in `TimberTrees.ts`, models in `Toy/WoodLand.ts`): a river with drifting logs in a Canadian autumn, a Norwegian winter, a Black Forest summer, by a tropical sea or in a redwood camp at night. Each bark has 4 shapes by the piece's place, and pieces are drawn from the bottom up so each covers the cut below it. The mill wheel (cut at its waterline by `inWater`) and the reeds of the near bank are drawn after the logs, or a log floats over them.
