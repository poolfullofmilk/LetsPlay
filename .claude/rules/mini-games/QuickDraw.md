---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/QuickDraw.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/QuickDraw.ts"
  - "Tests/Games/QuickDraw.ts"
---

# Quick Draw (12 rounds, `point`)

- A lamp turns green after a hidden 1.5 to 4.5 s, announced; pointers and clicks are pushed outside it (`walls`), so nobody waits in the middle.
- A click by seen time reacts from the green, up to 1.5 s. A click before the green, or under 100 ms after it (`guessUnder`, quicker than anyone reacts), sits you out for the round (Too Soon).
- In about half the rounds the lamp first plays one or two tricks (`fakesOf`): it lights amber or light blue for 0.4 s with a big dark cross, no rays and no word, 0.7 s after the round starts at the earliest and 0.8 s apart from each other and the green, announced like the green with its own sound. The cross, not the colour, tells it from the green. A click on one is Too Soon.
- The three fastest get 3, 2 and 1, an equal reaction sharing the place (100, 120, 120 and 140 ms score 3, 2, 2 and 0).
- A round ends once everyone present clicked or jumped, never before the green, otherwise 1.5 s after it; reactions then show as cards, fastest first.
- Ranked by the total; the fastest reaction feeds Lightning.
- The place: the main street of a western town at sundown, seen from the front and running away between saloon, sheriff, barber, church, bank and stable to a steam engine at its end. The signal lantern hangs from its arch, dark while waiting; everyone's bottle on the rail bursts as they draw and tips over when they drew too soon. The gate and the rail are two layers in front of the street, so tumbleweeds, doors and smoke pass behind them, and the rail with its bottles has a sharp plane of its own (`drawBench`). The lamp lights the street (`lightUp`), never its own glass (`noteThing`). Without WebGL2 it is still the painted street.
