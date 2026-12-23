---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BalloonBash.ts"
  - "Tests/Games/BalloonBash.ts"
---

# Balloon Bash (4 rounds of 25 s at most, `run`, levelled)

- Three balloons (22 px) trail 62, 106 and 150 px back along the way their runner came (`Wake.ts`), swaying by the clock. Before anyone moves they hang beside their runner.
- Only a dash pops (its whole path counts, the usual 4 s wait), one balloon a dash, the very one it went through, for 1 point. Your own are safe from you. The popped player is safe 2 s under a shield. Heads bump and a dash shoves. Popping by touch would end a round in 5 to 8 s.
- 18 meadows (`meadows`), each also mirrored, with bales, stacks, hedges, ponds, stone walls, trees and carts to run round. Every game opens on one of 6 plain ones, then meets one of 4 with each extra in any order, said under the round: strong wind pulls the balloons up to 76 px off the way, the last one most (`windOf`), thorns pop a balloon that brushes them, a small ring leaves little room. The view holds the meadow's number and its `turn`.
- From 12 s into a round a bird takes a balloon every 5 s from whoever has most, among equals whoever popped least, warned 1.5 s ahead by a cue, a whistle and a draining ring. It never takes a last balloon, a shield stops it, and neither it nor a thorn scores for anybody.
- The view holds which balloons are left, never where they are: host and pages work that out from the way they saw each runner come.
- Balloons and shields are judged at the moment the slowest page shows, 100 ms at most (`mostBehind`).
- Without a balloon a runner is out of the round, 1 point for everyone left. A round ends when one or nobody is left or at 25 s, when everyone left scores 1 for each rival left with fewer balloons. Everyone is back for the next. Away players are never popped or waited for.
- Ranked by points; the most balloons popped, 1 at least, feed Needle.
- The place: a hot air balloon festival from above by day, in the evening or at dusk, with striped envelopes half inflated at the edges, puffing burners, picnic blankets, bunting and a winding path over mown grass, stubble, poppies or rows of tulips.
