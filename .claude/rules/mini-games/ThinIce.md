---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/ThinIce.ts"
  - "Tests/Games/ThinIce.ts"
---

# Thin Ice (3 rounds of 30 s at most, `run`, levelled)

- A frozen lake of 197 hexagons of ice inside snow banks, runners gliding at 420 px/s who never stop: the mouse only turns them, 5 rad/s at most (`steer`), starting along the bank. The ice holds for 1 s after Go.
- Stepping onto a tile cracks it, and so does every 0.8 s standing on it. It holds 2 cracks up to 4 players, 3 up to 7 and 4 from 8, then opens 0.8 s after the last.
- Right click leaps 200 px every 3 s, neither cracking nor sinking on the way. A leap into a rival shoves them 250 px and stuns them 0.6 s; a plain bump nudges about 50 px.
- Whose centre is over open water for 80 ms is out, judged where the slowest friend saw it, 100 ms at most. Away players are out at once.
- From 18 s the ice thaws from the rim inward, the middle by 28 s. Old holes freeze over between rounds.
- Each rival you outlast scores a point; the most tiles cracked through feed Ice Breaker.
- The place: a frozen lake in a winter wood with lanterns and a cabin, dark water under the broken ice.
