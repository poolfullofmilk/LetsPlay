---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BlindStop.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/BlindStop.ts"
  - "Tests/Games/BlindStop.ts"
---

# Blind Stop (10 rounds, `point`)

- A ball rolls at one speed to a flag in 2.5 to 4.5 s, its start announced; fog hides the end of the way (from 45 to 55%, 30 to 40% from round 4, 20 to 28% from round 8), and every pointer is hidden, yours too.
- One click a round by seen time, its error that moment minus the true arrival. A click before the ball rolls counts for nothing and keeps your click.
- The three closest, early or late alike, get 3, 2 and 1, an equal error sharing the place (Quick Draw's `pointsOf`).
- A round ends once everyone present clicked, otherwise 2 s after the arrival; the reveal shows each stop with cards (`+120ms`, `-80ms`, No Stop).
- Ranked by the total; the smallest error feeds Clockwork.
- The place: a golf links on a Scottish loch at dawn, a Highland cow behind the wall, a piper on a far hill and a caddie asleep on a golf bag. The cotton fog bank starts exactly where the ball goes out of sight and thins at the reveal. Its puffs may stand in the ball's rows only past `fogEdge`, where the veil already hides all, and neither the golfer nor the cow follows the ball into it. Without WebGL2 it is still the painted moor.
