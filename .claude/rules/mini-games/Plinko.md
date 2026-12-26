---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Plinko.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Plinko.ts"
  - "Tests/Games/Plinko.ts"
---

# Plinko (8 rounds, `point`)

- 5 s to click a spot, changeable by seen time, then all balls drop 300 ms after the lock. Who picked shows at once, where only at the drop (`secret` is your own spot). No pick is no ball and 0 points.
- Nine slots pay 0, 1, 1, 2, 3, 4, 5, 7 and 10, shuffled each round and doubled in round 8.
- 16 kinds of board (`kinds`), none twice in a game, each filled and perhaps mirrored by a round seed in one of 6 colours. Four of the eight calm ones: rows, diamonds, waves, flowers, leaves, domes, funnels and rings. Four of the eight lively ones, from round 3: wheels, sliders, moving prizes, zigzag, bowls, bumpers, channels and pines. Every gap is wider than a ball.
- Wheels turn a quarter in 1.1 s and fling a ball on. Three sliders cross every 7 s. Moving prizes hop one slot on every second, and a ball pays what its slot is worth as it lands.
- Gravity 900 px/s², pegs keep 50% of the speed, rails 35%, big bumpers 72%, sliders 75%, balls 60% off each other. Balls on one spot drop one above the other, the first click lowest. A ball that gets nowhere for 0.6 s is nudged on, one still up after 6.5 s falls past everything.
- The whole fall is worked out once at 120 steps a second (`fallOf`), so every page draws the same one: about 3.5 s a ball, 9 s at most. Dots show your ball's first 1 s without the others.
- A modified client's limit: it could work out the fall before it picks.
- A ball pays as it lands, results stay 2 s. Ranked by points; the most balls in the best slot, 1 at least, feed High Roller.
- The place (`Places/Plinko.ts`, from the front): a penny arcade on an English pier at sunset. The board hangs in a carved red fairground front with chasing bulbs. Only here: a wax fortune teller who lays a card, a coin pusher, an old lady asleep in the change booth. A ferris wheel turns in the left window, the sun sinks in the right one.
- The board is a layer of its own that takes turns (`plinkoBoard 0/1`) and is laid ahead from `view.next`, so a round starts without a build. Wheels, sliders, balls and the numbers stay in the frame.
