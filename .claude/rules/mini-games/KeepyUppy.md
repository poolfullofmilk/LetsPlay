---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/KeepyUppy.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/KeepyUppy.ts"
  - "Tests/Games/KeepyUppy.ts"
---

# Keepy Uppy (60 s, `point`)

- Everyone keeps their own balls up on the whole board. One ball at Go, more at 7, 18, 31 and 45 s, thrown in from a side, the same for everyone. A ring runs down where one comes in, a second before, the new ones with their name and a whistle.
- A beach ball first, then four of seven others (`makes`), shuffled: a heavy ball that hardly rises, a slow balloon, a small tennis ball and a frisbee that fly far aside, a rugby ball that goes where it likes, a moon ball that leaves the sky for a while, and twins that the first kick sends apart as two balls. A new one shows its name as it comes in.
- A falling ball low enough can be kicked, which a ring shows, within 62 to 84 px of its middle. It goes up and away from the side it was hit on. A rising ball cannot be kicked, so clicking on wins nothing. Balls spring off the sides.
- A kick pays as many points as you have balls in the air. A ball that lands is back 2.5 s later.
- Gravity grows from 720 to 1080 px/s² (`quickest`) over the game, times the ball's own weight, set for a ball at each kick.
- A flight is a formula from its last kick (`placeOf`). A kick counts by seen time up to the splash, and the page kicks at your click with the same function (`kicked`).
- Your balls live in `secret`, the view only says how many each has up. Who watches sees the leader's.
- Pointers are hidden. Ranked by points; the most kicks in a row without a drop, 8 at least, feed Juggler.
- The place is one of four pools: a village lido with a slide, a tropical bay with a volcano and surfboards, a duck pond by a church, and a hot spring in the snow with a log cabin.
