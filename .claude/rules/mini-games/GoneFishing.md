---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GoneFishing.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/GoneFishing.ts"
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
- The water's name stands below the countdown's disc, which covers y 428 to 652, and is gone 300 ms after Go, because it lies on the 3s.
- The deep sea's darkness is only drawn: a modified client's limit.
- Only for the eye: a catch turns onto the hook within 180 ms and hops to its angler within 300 ms, and a rival glides to the new drop from where this page last showed them (`casts`), because their click arrives late. The hook itself is always where the rules have it.
- Ranked by points; the most boots, 2 at least, feed Boot Collector. A lucky star lies in open water, never on a coral.
- The place (`Toy/Places/GoneFishing.ts`, land and things in `Toy/LakeLand.ts`, fish, shoes and stingers in `Toy/LakeFolk.ts`): a cut through the water, each made of three fronts of their own (`above`, `below`, `deck`) that meet at the surface, row 300. A drowned village whose church tower carries a heron, a reef with a sunken outrigger, a cypress swamp with a paddle wheel, a night express over the ice and a lost engine under it, a harbour whose octopus plays the piano for each golden catch, and the open sea over a whale's bones. The painter stays for a machine without the stage and shows the same rows: jetty 236, surface 300, floor 944, coral, holes and boats from `grounds.spots`.
