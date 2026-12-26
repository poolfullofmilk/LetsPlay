---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/LoneWolf.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/LoneWolf.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/NorthLand.ts"
  - "Tests/Games/LoneWolf.ts"
---

# Lone Wolf (12 rounds, `point`)

- A row of 3 to 7 prize pads by player count, worth 1 up to their count in a fresh order each round, all doubled in the last.
- Each round is announced; everyone has 5 s for one final click on a pad, by seen time, and the round closes early once everyone present picked.
- Picks stay secret until the reveal: the view says only who picked, and `secret` gives each player their own pad. Hidden pointers.
- A pad picked by one player alone pays them its value; a pad two or more picked pays nobody.
- Ranked by points; the most lone picks, 2 at least, feed Mind Reader.
- Each stump holds as many coins as its number, a lone pick glows and the wolf howls, a shared one is clawed red and the wood shows red eyes.
- The place (`Toy/Places/LoneWolf.ts`, models in `Toy/NorthLand.ts`): a clearing by a still lake in the far north of Canada on a clear cold night. The wolf stands before the full moon, a small float plane lies at the jetty, a moose lifts his head at every reveal. One layer a number of pads holds everything, and `layMirror` (`Toy/Mirror.ts`) turns the picture above the shore over into the lake, all one picture a frame. The stumps' faces are exactly the circles one clicks.
