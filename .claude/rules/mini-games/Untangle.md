---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Untangle.ts"
  - "Tests/Games/Untangle.ts"
---

# Untangle (5 rounds, `point`)

- The same net for everyone, sized by 6 to 10 buttons over 17, 20, 22, 24 and 26 s. Built without crossings from the seed, then shuffled onto its start until at least 4 to 8 cross and no single move undoes it.
- Five of 10 weaves a game (`weaves`): a loose net, one with three buttons sewn fast, two nets in one, one long loop, a wheel, a ladder, a net without loops, a small hoop to stay inside, a bridge and a clover. Five of 10 starts (ring, star, grid, two rows, cross, arch, wave, spiral, triangle, heart) and five of 7 cloths, none twice.
- A click within 42 px lifts a button, the next puts it down, at least 76 px from any other and kept on the mat.
- Threads cross when they meet or one runs within 32 px of a button it is not sewn to. Those show in `colours.danger`, a second net's in pink.
- 4, 3 and 2 for the first three, 1 for anyone else who gets done. A round ends 5 s after the third, once everyone present is done, or at the time, each limit with 150 ms grace.
- Clicks count by seen time. `pressed` is shared by host and page, so a button lifts and drops at your click.
- Your own net is in `secret`; the view holds finish times and crossings left, and one solution once the round is over, into which unfinished nets slide.
- Ranked by points, a tie by the fewest crossings left over all rounds; the fastest net feeds Unraveller.
- The place: a sewing table by a window, a basket of wool with needles, scissors, spools, a pin cushion, a steaming cup of tea and a sleeping cat whose tail moves.
