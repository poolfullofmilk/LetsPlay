---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/ThinIce.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/ThinIce.ts"
  - "Tests/Games/ThinIce.ts"
---

# Thin Ice (3 rounds of 30 s at most, `run`, levelled)

- A frozen lake of 197 hexagons of ice inside snow banks, runners gliding at 420 px/s who never stop: the mouse only turns them, 5 rad/s at most (`steer`), starting along the bank. The ice holds for 1 s after Go.
- Stepping onto a tile cracks it, and so does every 0.8 s standing on it. It holds 2 cracks up to 4 players, 3 up to 7 and 4 from 8, then opens 0.8 s after the last.
- Right click leaps 200 px every 3 s, neither cracking nor sinking on the way. A leap into a rival shoves them 250 px and stuns them 0.6 s; a plain bump nudges about 50 px.
- Whose centre is over open water for 80 ms is out, judged where the slowest friend saw it, 100 ms at most. Away players are out at once.
- From 18 s the ice thaws from the rim inward, the middle by 28 s, told a second before (`drawSoon`, whistle). Old holes freeze over between rounds. Every round after the first begins with ponds, one of six plans (`ponds`) and none twice in a game, open from 1.5 s before Go.
- Each rival you outlast scores a point; the most tiles cracked through feed Ice Breaker.
- The place (`Toy/Places/ThinIce.ts`, models in `Toy/LapLand.ts`): a lake in Lapland on the shortest day, blue hour with pink from the north, bent firs all around, lanterns, a log sauna whose two bathers run to a hole in the ice and back every 15 s, a reindeer before a sledge of sacks and firewood (parcels would be Christmas), an angler.
- Every crack darkens its tile, broken ice shows dark water. Bluer or darker ice hides the blue player.
- The deep under the ice is a layer of real water (`drawOpen`, laid ahead in the countdown), cut to the holes (`drawHoles`) with their edges, shards and rings inside the same cut.
