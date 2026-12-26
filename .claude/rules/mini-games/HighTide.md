---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/HighTide.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Beach.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Shores.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Obstacles.ts"
  - "Tests/Games/HighTide.ts"
---

# High Tide (70 s, `run`, levelled)

- Dry sand ends at x 380 and the sea rests at 1640, mirrored half of the time. Shells between pay 1, 2 or 3 by thirds. 7% are pearls worth 5 at the edge. Each lies in a ring of light (`lure`), or the cream ones are lost on the sand.
- A load counts on the dry sand. Speed is 560 px/s, less 14 per point carried, 360 at least. Runners bump and dash as usual.
- At the start and after each wave the sand is filled to 14 plus 4 shells a player. Between waves one more shows every `1600 / players` ms beyond x 800.
- 9 beaches (`beaches`), filled by the seed: open flats, boulders, a broken pier, groynes, a wreck, a harbour, sandcastles, dinghies and rock pools. What stands on the sand is run round and breaks the wave: right behind it stays dry.
- 11 waves of 9 kinds (`everyWave`) in a shuffled order, none twice in a game, the first always a plain one at 4.5 s. The pauses shrink from 3.2 to 1.2 s, 10 or 11 waves a game.
- Plain, slanted either way, with a gap, one long tongue, three tongues, double (it runs back once), big and slow, quick (1700 px/s), and from the top or the bottom side. The sea draws back 0.6 to 1.2 s ahead in the shape to come, and over the same time the odd ones are named (`drawSoon`).
- A wave is one entry (`kind`, `at`, `reach`, `spot`), announced 150 ms ahead. `seaAt` and `sideAt` work out its edge on every page and the host.
- Whoever it catches loses the load, is stunned 0.7 s and washed up the beach. Water running out catches nobody.
- The wave is judged where the slowest page shows it, 100 ms at most.
- Ranked by points; the biggest load brought in at once, 3 at least, feeds Beachcomber. A lucky star lands on open sand.
- The place (`Toy/Beach.ts`, a shore for each beach in `Toy/Shores.ts`, what stands on the sand and at sea in `Toy/Obstacles.ts`): a bay at low tide with ribbed sand in one of 5 tones, a shore of beach huts, cliffs, stalls, dunes or a quay, a lighthouse, rock arch, tall ship or island at sea, and gulls.
