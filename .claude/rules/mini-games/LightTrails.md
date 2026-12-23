---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/LightTrails.ts"
  - "Tests/Games/LightTrails.ts"
---

# Light Trails (3 rounds of 20 s at most, `run`, levelled)

- A grid of 20 px cells between the top bar and the pills, its edges one deadly rim.
- Your runner always moves at 480 px/s, turning toward your mouse at most 8 rad/s (`steer`): a U turn lands 120 px over, clear of your own trail, and your aim rides 160 px ahead, so the mouse only swings it round. Runners start evenly round the middle facing clockwise, so nobody starts toward a wall or a rival.
- The trail is a 20 px brush stepped every 10 px, a diagonal two cells thick, so no runner tucks into a notch and no speed, dash or late report leaves a gap.
- You are out on entering another's cell marked 100 ms ago or more (`forgiveFor`: two crossing at once both live, and a friend's lag fits inside), your own brushed over 600 ms ago (`ownFor`), coming within 2 px of the rim, or not moving 20 px in 1 s from Go (`stallFor`). Every runner is judged against the grid as the tick found it, then marked. The out leave ghosts; Away players are out at once, silently, and nobody outlasts them.
- A round ends with one player or nobody left, or at 20 s, and whenever runners go out everyone still in gets a point for each. Between rounds the grid clears, the result shows and runners snap home to count 3 2 1 Go together.
- Ranked by points; the longest trail in one round feeds Trailblazer.
- The place: a neon arena between two skylines; trails are glowing walls over exactly the cells that put you out, their owner's shape set along them.
