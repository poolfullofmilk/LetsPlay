---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GhostMunch.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/GhostMunch.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Spooks.ts"
  - "Tests/Games/GhostMunch.ts"
---

# Ghost Munch (2 mazes of 40 s, `run`, levelled)

- A game takes 2 of 11 plans (garden, park, halls, avenues, round, diamond, hourglass, gates, keep, towers, face) and 2 of 4 looks (green, autumn, frost, blossom), filled in by the seed: 25 by 11 cells of 70 px, the same on both sides, joined and without a dead end. Starts shift half a table round in maze 2; the break takes 4.5 s.
- Runners go 430 px/s, pass through each other and keep the usual dash.
- A dot in every free cell, 1 point within 26 px, the nearer runner first. With a quarter left (`growShare`) a fresh set grows, announced 150 ms ahead.
- 3 ghosts, 4 from 5 players, 5 from 8, and one more in maze 2, never two of a temper, rise from the crypt in the middle one every 0.7 s. Maze 2 lies in the view as `next` while the cards show, so its hedges are laid behind them. They go 280 to 350 px/s over maze 1 and 310 to 390 over maze 2, and pick the next crossing 150 ms ahead.
- Six tempers: the hunter chases the nearest runner, the sly one (top hat) aims 4 cells ahead of them, the giddy one (propeller cap) is 1.2 times as fast and turns at random 65 in 100 times (the others 22), the dozer (nightcap) naps 1.7 s at 1 in 5 crossings, the keeper (helmet) goes for lit lanterns, the fader turns nearly invisible.
- A ghost's touch (38 px) costs 3 points, never below 0, stuns 0.8 s and leaves you safe for 2 s from the touch.
- 4 lanterns in mirrored pairs: one pair lights 5 s into a maze, the other 11 s, each again 14 s after it was taken. The taker glows 6 s.
- Ghosts within 270 px of someone who glows turn blue, flee at 190 px/s from their next crossing and harm nobody. The glowing eat one for 4 points; it rises again 2.2 s later.
- Who glows takes up to 3 points from a rival they touch who does not, and stuns them.
- Ghosts are judged where the slowest page showed them, 100 ms back at most (`mostBehind`).
- Ranked by points; ghosts eaten, 1 at least, feed Ghost Eater. A lucky star lands in a free cell.
- The place: the hedge garden of a haunted manor by moonlight. A shadow walks behind the upper windows, bats leave the clock tower, a skeleton fishes in the pond and another drives the hearse. Hedges three cells thick carry clipped chess pieces. House and hedges are two layers, so maze 2 rebuilds the hedges alone, shown as one picture (`drawJoined`). Ghosts, lanterns and dots are kept toys (`Toy/Spooks.ts`), without WebGL2 the painted ones stay. A scared ghost, a lit lantern, a glow and an eaten dot change over 0.15 to 0.3 s in the drawing only, the rules switch at once.
