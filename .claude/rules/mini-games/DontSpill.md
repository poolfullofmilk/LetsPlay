---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/DontSpill.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/DontSpill.ts"
  - "Tests/Games/DontSpill.ts"
---

# Don't Spill (70 s, `run`, levelled)

- Touching the bar on the left gives a tray with 5 full glasses, or fills yours up. Carriers run 620 px/s; without a tray you run and dash as usual.
- 9 tables laid by the seed around one of 5 middles (nothing, fountain, pond, flower bed, hedge), all solid, on one of 4 terraces (sunset, night, day, dusk).
- Half as many tables lit as there are players and one more, 2 to 5. A tray within 86 px of a lit table, the nearer first, scores 1 a full glass; that table goes dark and another lights 400 ms later.
- Spilling (`sloshOn`, `tiltOf`): a runner's velocity is smoothed twice over 60 ms and compared with its own 150 ms average. More than 210 px/s apart (`sloshLimit`) tips a glass, the next 350 ms later at the soonest. An instant start at full speed costs 1 glass, a full turn back 1 or 2, a start over 0.6 s or a wide bend none.
- Three of 6 happenings a game, from about 10, 29 and 48 s, told a second before (Toast and Double Table only help): Dancers (3 couples waltz across for 10 s), Loose Dog (520 px/s after its ball for 9 s), Rain (slippery floor for 9 s), Gust (trays 1.8 times as touchy for 6 s), Toast (all 9 tables lit), Double Table (one lit table pays 2 a glass for 12 s, then another).
- A couple or the dog shoves whoever it touches, once in 0.9 s, judged where the slowest page showed it, 100 ms back at most (`mostBehind`). Their way is made at the start and keeps clear of everything solid.
- Your own page works out your tilt and the ring with the same function at once; the host's word counts for the glasses. Reports up to 30 ms late spill nothing on a steady run.
- Runners bump, so a shove or a dash spills a tray. An empty tray serves nobody.
- Away players and leavers lose their tray and score nothing.
- Ranked by points; trays brought with all 5 glasses, 1 at least, feed Steady Hands.
- The place (`Toy/Places/DontSpill.ts`, models in `Toy/Cyclades.ts` and `Toy/Taverna.ts`): the terrace of a small hotel on a Greek island at noon, sunset, dusk or night. One layer keyed by light and middle; tables, guests, trays, glasses, puddles, dancers, dog, band and keepers are toys on it, so a new plan of tables builds nothing. The floor stays sand grey and even, so glasses, puddles and lit tables show. A puddle has the colour of the glass that fell, and past 24 the oldest dry up in 1.2 s, never at once.
