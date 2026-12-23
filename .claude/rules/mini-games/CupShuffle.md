---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CupShuffle.ts"
  - "Tests/Games/CupShuffle.ts"
---

# Cup Shuffle (8 rounds, `point`)

- 4 cups, then 5 twice, then 6 (fewer was too easy), and the ball shown under one; then a seeded run of swaps, 10 growing to 24 and quickening from 300 to 150 ms each, every cup moving up or down first and across after so none passes through another. From round 2 each swap starts when the one before is 60% done (`overlapShare`), always wholly beside it (`besideSwap`). The view holds only the start, the first cup and the swaps, so every page animates alike.
- One guess a round after the last swap, by seen time; a click before the end or off the cups is nothing. A round ends once everyone present guessed, or 4 s after the shuffle.
- A right guess scores 2, the first right by seen time 1 more. Hidden pointers.
- Ranked by points; the fastest right guess feeds Tracker.
- The place: a tavern table by candle light; the beakers are identical to the last band.
