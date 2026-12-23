---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Broadside.ts"
  - "Tests/Games/Broadside.ts"
---

# Broadside (70 s, `run` with `steer`)

- Ships sail at 300 px/s and turn 2.2 rad/s. Ships that touch push apart, without a stun.
- Right click fires 3 balls from each side, every 1.6 s at most. They fly 320 px at 640 px/s and stop at an islet's sand.
- A volley hits a ship once: 1 point and one of its 3 planks. The third hit sinks it for 2 more.
- A sunk ship is back 1.5 s later on the roomiest of 8 open spots, safe for 2 s.
- Crates come from 5 s, every 6 s, 3 at most, announced ahead. They pay 2 to the first to touch by their own clock.
- 5 to 7 islets from the seed, 3 or 4 beside a whirlpool or a long reef, at least 150 px between reefs and from the shore, on one of 4 coasts: palms, a fjord, jungle or desert.
- 2 of 6 perils (`perils`) a game, one from Go and another from 35 s, each told in a few words. A long reef is part of the layout, so it only comes first.
- A whirlpool pulls every ship within 215 px in and round, and the crates float up in its middle. A long reef leaves two or three narrow ways. Fog hides the ships under its three drifting banks from everyone else (`hidden` marks).
- 7 powder barrels: a ball or a ship sets one off, and every ship within 118 px loses a plank, 1 point each to the gunner and 2 more for sinking, never for the gunner's own ship.
- A fort fires at where the nearest ship is heading every 2.3 s, and a kraken raises up to 3 arms every 4.6 s. A red ring shows 1.3 s ahead and costs whoever stays in it a plank, for nobody's points.
- A volley counts from the gunner's click and hits where the target saw it, 100 ms at most each way. Your own volley shows at once.
- Ranked by points; the most ships sunk, 1 at least, feed Sea Dog. A lucky star lands on open water.
- The place: a lagoon seen from above with sandy islets, a stone fort, a hut with a jetty, the shore of its coast all round and gulls. Damaged hulls show holes and smoke.
