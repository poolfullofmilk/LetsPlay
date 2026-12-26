---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/LightTrails.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/LightTrails.ts"
  - "Tests/Games/LightTrails.ts"
---

# Light Trails (5 rounds of 18 s at most, `run`, levelled)

- A grid of 20 px cells between the top bar and the pills, its edges one deadly rim.
- Your runner always moves at 480 px/s, turning toward your mouse at most 8 rad/s (`steer`): a U turn lands 120 px over, clear of your own trail, and your aim rides 160 px ahead, so the mouse only swings it round. Runners start evenly round the middle, dealt anew each round, facing clockwise, so nobody starts toward a wall or a rival.
- The trail is a 20 px brush stepped every 10 px, a diagonal two cells thick, so no runner tucks into a notch and no speed, dash or late report leaves a gap.
- You are out on entering another's cell marked 100 ms ago or more (`forgiveFor`: two crossing at once both live, and a friend's lag fits inside), your own brushed over 600 ms ago (`ownFor`), coming within 2 px of the rim, or not moving 20 px in 1 s from Go (`stallFor`). Every runner is judged against the grid as the tick found it, then marked. The out leave ghosts; Away players are out at once, silently, and nobody outlasts them.
- From round 2 red barriers stand inside, one of six plans (`barriers`) a round and none twice, deadly like the rim (`gapTo`), at least 100 px clear of the ring everyone starts on.
- A round ends with one player or nobody left, or at 18 s, and whenever runners go out everyone still in gets a point for each. Between rounds the grid clears, the result shows and runners snap home to count 3 2 1 Go together.
- Ranked by points; the longest trail in one round feeds Trailblazer.
- The place (`Toy/Places/LightTrails.ts`, chips and all other parts in `Toy/Circuit.ts`): inside an old games console at night. The runners drive on smoked glass, 90 px under it lies the circuit board like a city, with a slow fan, a mechanic and a ladybird. The deadly rim is a red glass tube whose inner edge lies 6 px inside the grid, as the painted line does. Nothing under the glass ever gets as bright as a trail.
- Trails are walls of light (`Toy/LightWalls.ts`), 40 px wide with their owner's shape along them, the same with and without toys. They follow the way this page drew each runner, 18 px behind it, never the cells: the grid is stepped, so walls traced round it wobbled. The cells that put you out reach 9 to 38 px from that way, 22 on average, and a runner is 16 px round: whoever is out has touched light, and a wall you only brush is forgiven.
- The cells are read only for what the page did not see (a late joiner, a gap over 150 ms) and once more as somebody goes out: their wall ends where the host's cells end. The walls lie on a layer that is laid anew only round each new piece. Without WebGL2 the floor is the neon arena of before.
