---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Timber.ts"
  - "Tests/Games/Timber.ts"
---

# Timber (4 trees, `point`)

- 15 s a tree and 3 s between them: the old one falls, the next lands and is named. Everyone chops their own copy of the same 200-piece tree. Points and the row of clean chops carry over.
- Four of 16 kinds a game (`woods`), none twice, the next always in another of 5 places. Each has its own bark, branches and pattern: bare pieces between branches, how many follow on one side, how often the side turns.
- A click left or right of the middle moves you there and chops, at most every 80 ms. The first 3 pieces are bare, and a left and a right branch never follow each other, so there is always a way through.
- A piece is 1 point, a golden one 3: 1 in 14, up to 1 in 6 on an apple tree or a palm. A third of the frozen fir is iced: two chops, 2 points.
- Stepping into the lowest branch chops nothing. A branch coming down on your side takes the piece without a point. Both leave you dizzy for 1 s.
- `pressed` is shared by host and page: your chop shows at your click and counts by its seen time.
- The whole tree is in the view from its start: a modified client's limit.
- Someone watching sees the leader's tree.
- Ranked by points; the longest row of chops without a bonk, 40 at least, feeds Tree Surgeon.
- The place: a lumber camp with log piles, a sawmill with a turning wheel and smoke and logs drifting down the river, in an autumn valley, in snow, in summer, by the sea or at night.
