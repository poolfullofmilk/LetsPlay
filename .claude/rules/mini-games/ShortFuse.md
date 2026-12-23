---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/ShortFuse.ts"
  - "Tests/Games/ShortFuse.ts"
---

# Short Fuse (60 s at most, `run`)

- A grid of 11 rows of 82 px cells, 13 columns up to 3 players, 17 up to 6 and 21 from 7. Steel pillars stand where column and row are both odd, wide enough (43 px) that nobody finds a nook no blast reaches. Each of the three halls has its own uneven plan (`planOf`): nearly a third of the pillars are missing, and racks join a few of the others. Crates, drums and sacks fill 62% of the rest from the seed, never a start, two cells each way from it or a corner to hide behind, so a first bomb can always be escaped. Starts lie as far apart as the count allows.
- Runners move at 430 px/s through each other. Right click drops a bomb on the middle of your cell, none where one lies (`dash` with factor 1, a signal only), ready again after 0.7 s with 2 or 3 players, 1.3 s up to 6 and 1.8 s from 7. It goes off 2 s after its dropper dropped it, the lag beyond the host's taken off, 100 ms at most.
- A bomb is solid (30 px): whoever dropped it, or stood within a cell of it then, walks off it once (`on`, 300 ms at least for the lag), and nobody walks through it after.
- Over a third of the broken crates (35%) leave something to run over: Longer Blast (a cell more each way, 3 at most), Faster Feet (45 px/s more, 3 at most) or a Shield that takes one blast, 1 at most, shown as a ring round its runner.
- A blast reaches 2 cells each way and one more every 10 s, stops before a pillar and breaks the first crate it meets; a bomb it reaches follows 150 ms later. Every page works blasts, chains and opened walls out itself from the crates and bombs in the view (`fieldAt`), so nothing waits for the host. Cells about to burn are never marked.
- Flames burn 0.35 s. A middle in a burning cell costs one of 3 lives, stuns 0.4 s and gives 2 s under a shield, judged where that runner saw it, 100 ms at most; a marker beside `-1 Life` shows whose bomb it was. At 0 a runner is out from the blast's own moment, so one blast gives one place.
- Ends 1 s after one player or nobody is left, or at 60 s, when every fuse left goes cold. Ranked by lives among those still in, then by rivals caught, the others by how long they lasted. Away players are never judged or waited for. Backfire: the most times caught by your own bomb, 1 at least.
- The place: a dockside warehouse at night, its crates stencilled and roped, containers, a forklift and sacks along the walls, and a big door open on moonlit water, where a crate hangs from the hoist and a boat rocks at its rope.
