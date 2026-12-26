---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GlassBridge.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/GlassBridge.ts"
  - "Tests/Games/GlassBridge.ts"
---

# Glass Bridge (3 rounds of 25 s at most, `run`, levelled)

- 8 steps of glass cross a canyon between two cliffs, each a column of panes 134 px long (2 for two players, 3 up to four, 4 from five), with a steel beam between steps that always holds and rails along both sides. Runners move at 430 px/s and start on the left cliff.
- One pane a step holds, drawn by the seed and never in the view before it is found. A middle on a pane for 80 ms settles it, so a clipped corner is forgiven: the good one lights green and scores a point for whoever was first, a bad one shatters under everyone on it, and its hole stays open.
- A fall takes 1 s: the runner is snapped home at once, frozen and hidden, while the game draws it tumbling into the clouds, then it stands on its own spot on the left cliff.
- Bumps, but a dash shoves 250 px here (`bridgeShove`), onto glass nobody dared to try, and a plain touch nudges about 50 px, so the narrow way stays walkable.
- The first three across score 3, 2 and 1 and walk to their own stone (`holds`). A bridge closes 1 s after the third or once everyone present is across, told in that second (`drawSoon`, whistle); its result shows 1.5 s, then the next comes in step by step under a count of 3.
- Ranked by points, and going first pays as well as waiting (bots of either kind score alike). Away players are never judged or waited for. Guinea Pig: the most falls, 2 at least. A lucky star lies on a pane that holds, never over a hole.
- The place (`Toy/Places/GlassBridge.ts`, models in `Toy/CloudPeaks.ts`): a glass bridge high in the mountains of China at sunrise, seen from above. Two layers with cranes and three drifting clouds between them: the abyss, 670 px deep, and steel, rail and both cliffs, keyed by the rows of glass. The abyss has a camera range of its own, or all that lies more than about 200 px down is cut away. The painted fallback keeps the old canyon at sunset.
- A pane is a still named `plate glass`: any other name makes a thick toy of it, which comes late in play.
