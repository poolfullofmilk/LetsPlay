---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GlassBridge.ts"
  - "Tests/Games/GlassBridge.ts"
---

# Glass Bridge (3 rounds of 25 s at most, `run`, levelled)

- 8 steps of glass cross a canyon between two cliffs, each a column of panes 134 px long (2 for two players, 3 up to four, 4 from five), with a steel beam between steps that always holds and rails along both sides. Runners move at 430 px/s and start on the left cliff.
- One pane a step holds, drawn by the seed and never in the view before it is found. A middle on a pane for 80 ms settles it, so a clipped corner is forgiven: the good one lights green and scores a point for whoever was first, a bad one shatters under everyone on it, and its hole stays open.
- A fall takes 1 s: the runner is snapped home at once, frozen and hidden, while the game draws it tumbling into the clouds, then it stands on its own spot on the left cliff.
- Bumps, but a dash shoves 250 px here (`bridgeShove`), onto glass nobody dared to try, and a plain touch nudges about 50 px, so the narrow way stays walkable.
- The first three across score 3, 2 and 1 and walk to their own stone (`holds`). A bridge closes 1 s after the third or once everyone present is across; its result shows 1.5 s, then the next comes in step by step under a count of 3.
- Ranked by points, and going first pays as well as waiting (bots of either kind score alike). Away players are never judged or waited for. Guinea Pig: the most falls, 2 at least.
- The place: a canyon above a sea of clouds at sunset, seen from above, clouds drifting and birds gliding under the glass; a tent on the near cliff, a campfire and a lit house on the far one.
