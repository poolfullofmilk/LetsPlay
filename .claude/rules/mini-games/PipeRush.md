---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/PipeRush.ts"
  - "Tests/Games/PipeRush.ts"
---

# Pipe Rush (4 rounds, `point`)

- The same twisted board for everyone, announced, the first 600 ms after Go: 5 by 4, 6 by 4, 7 by 5 and 8 by 5 tiles, with 20, 25, 30 and 30 s.
- A board is built round a random way from the source to the drain, so it can always be solved, never starts solved and needs 6, 8, 10 or 12 turns at least and 8 more at most.
- A click by seen time turns a tile a quarter clockwise, on your own board at once. `secret` holds your own tiles; the view holds only the board as it started, the finish times and how many columns each player's water crossed, shown as tanks. Hidden pointers.
- The first three through score 3, 2 and 1. A round ends 150 ms after the third, once everyone is through or when time is up; the water runs 0.9 s before the cards show.
- Ranked by points; the fastest finish feeds Master Plumber.
- The place: the board is bolted to a boiler room's brick wall, the tanks are glass.
