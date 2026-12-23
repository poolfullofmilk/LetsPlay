---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/NumberRush.ts"
  - "Tests/Games/NumberRush.ts"
---

# Number Rush (6 rounds, `point`)

- The same sky for everyone. Six of 24 kinds a game (`kinds`), two from each of three steps, never two alike: counting up or down, the alphabet, steps, stars by size; then letters backwards, months, words, Roman numbers, dice, clocks, even or odd only, spelling; then skies that turn, sway, tumble or twinkle, sums, and numbers with gaps.
- The stars of a round lie on one of 44 figures (7 to 16 stars, mirrored by the seed, none twice in a game). Once a round is over the lines glide into it for 0.9 s and it is named.
- The order shows for 1.2 s before each round, the sky itself reaches the view 150 ms ahead. The next star is never named. A sky turns 0.085 rad/s at most.
- A right star is 1 point and draws a line in your colour. A wrong one stops your clicks for 0.6 s; empty sky and stars you have are nothing.
- 1.15, 1.35 or 1.45 s a star by step, and 1.5 s. The first three to finish get 5, 3 and 1 more. A round ends 2.5 s after the third, once everyone present is done, or at the time, each limit with 150 ms grace.
- Clicks count by seen time, a moving star where its player saw it. `pressed` is shared by host and page, so a star lights at your click.
- The view holds how far each player is; every pointer is hidden.
- Ranked by points; the fastest finished round by seconds a star feeds Stargazer.
- The place: an observatory on a hill with an owl on its dome, a telescope on a tripod, the valley's lights, a dim milky way and a shooting star now and then. The night goes from dusk to dawn over the six rounds.
