---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/LoneWolf.ts"
  - "Tests/Games/LoneWolf.ts"
---

# Lone Wolf (8 rounds, `point`)

- A row of 3 to 7 prize pads by player count, worth 1 up to their count in a fresh order each round, all doubled in round 8.
- Each round is announced; everyone has 5 s for one final click on a pad, by seen time, and the round closes early once everyone present picked.
- Picks stay secret until the reveal: the view says only who picked, and `secret` gives each player their own pad. Hidden pointers.
- A pad picked by one player alone pays them its value; a pad two or more picked pays nobody.
- Ranked by points; the most lone picks, 2 at least, feed Mind Reader.
- The place: a moonlit forest clearing; each stump holds as many coins as its number, a lone pick glows and the wolf howls, a shared one is clawed red.
