---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/WordTrap.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/WordTrap.ts"
  - "Tests/Games/WordTrap.ts"
---

# Word Trap (14 rounds, `point`)

- A grey shape with a shape word inside (another shape's name about 75% of rounds) under `Click what you See` or `Click what it Says`: rounds 1 to 3 always ask what you see, then a coin flip. Four grey answer pads, four of the eight shapes (`shapes`) with the shape and the word always among them, shuffled every round, and no colour anywhere, so only reading counts.
- Each field is announced. The first three right answers by seen time get 3, 2 and 1; one answer a round, a wrong pad locking you out of it, and a click off the pads nothing.
- A round ends after three right answers, once everyone present answered, or after 5 s. Hidden pointers.
- Ranked by points; the fastest right answer feeds Quick Wit.
- The place (`Toy/Places/WordTrap.ts`): a television studio of the sixties in the Saturday evening quiz, two cameras with their men, a microphone on a long arm, the main prize under its cloth. Host, lady and sixteen viewers cheer for 1.7 s after a round with points, each viewer a toy of its own that gets up a little after its neighbour (`viewer`). `cheeredAt` keeps them going when the reveal is over sooner. The task stands on a bulb-lit sign, `See` with an eye and `Says` with a speech bubble in one pill, icon, word and sentence on one middle line, so neither is read past.
- With toys the sign, the screen and the desk with its four recesses stand on the layer at the numbers of `sign`, `screen` and `padBoxes`: move one and move both.
