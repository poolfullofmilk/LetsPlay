---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GoneFishing.ts"
  - "Tests/Games/GoneFishing.ts"
---

# Gone Fishing (65 s, `point`)

- A click drops your hook straight down at your pointer, 750 px/s down and up. It takes the first catch it meets, one at a time; the next drop waits until the line is up.
- One of 6 waters a game (`waters`), each with its own six catches, look and trick: a mountain lake; a reef whose coral stops hooks and hides fish; a river where all swim one way and faster; a frozen lake with 7 holes, the nearest one takes your line; a harbour with 3 boats to fish around; a deep sea where hooks and your own lamp light up the fish.
- The depths and worths are the same everywhere: 1 (y 384 to 452), 2 (506 to 606), 3 (660 to 772), golden 6 (856 to 892), a shoe 0 and reeled in at 260 px/s, a stinger 0 and holds the line 1.5 s. Shares about 35, 30, 19, 8, 5 and 2%.
- 1.1 plus 0.3 fish a second per player, the water stocked during the countdown, and two shoals of the 2s or 3s (8 plus 0.7 a player) at about 20 and 43 s. A fish reaches the view 150 ms before it swims in; its place follows from seed and clock alone.
- `haulsOf` works every drop out afresh by seen time: the earliest meeting takes the fish, a tie goes to the nearer hook. A catch pays once it is up, never before a click 150 ms late could still change it.
- A click up to 40 ms before the line is up counts. Drops before the end still count, so the game ends once the last line is up (up to about 7 s later).
- Away players' hauls score nothing; a leaver's fish swims on.
- The deep sea's darkness is only drawn: a modified client's limit.
- Ranked by points; the most boots, 2 at least, feed Boot Collector.
- The place: a jetty on barrels, piles or stone, or an ice floe, over clear water with light shafts, weeds and something sunken, before peaks at sunrise, palm islands, a wooded bank, snowy pines, a harbour town with a lighthouse, or the open sea at night.
