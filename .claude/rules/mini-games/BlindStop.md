---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BlindStop.ts"
  - "Tests/Games/BlindStop.ts"
---

# Blind Stop (6 rounds, `point`)

- A ball rolls at one speed to a flag in 2.5 to 4.5 s, its start announced; fog hides the end of the way (from 45 to 55%, 30 to 40% from round 4), and every pointer is hidden, yours too.
- One click a round by seen time, its error that moment minus the true arrival. A click before the ball rolls counts for nothing and keeps your click.
- The three closest, early or late alike, get 3, 2 and 1, an equal error sharing the place (Quick Draw's `pointsOf`).
- A round ends once everyone present clicked, otherwise 2 s after the arrival; the reveal shows each stop with cards (`+120ms`, `-80ms`, No Stop).
- Ranked by the total; the smallest error feeds Clockwork.
- The place: a green on a misty moor at dawn; the fog bank starts exactly where the ball goes out of sight and thins at the reveal.
