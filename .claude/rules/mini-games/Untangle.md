---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Untangle.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Untangle.ts"
  - "Tests/Games/Untangle.ts"
---

# Untangle (8 rounds, `point`)

- The same net for everyone, sized by 5, 6, 6, 7, 7, 8, 8 and 9 buttons over 10, 12, 14, 15, 17, 18, 19 and 20 s, so a game nobody solves still ends within two and a half minutes. Built without crossings from the seed, then shuffled onto its start until at least 3 to 7 cross and no single move undoes it.
- Eight of 14 weaves a game (`weaves`): a loose net, one with three buttons sewn fast, two nets in one, one long loop, a wheel, a ladder, a net without loops, a small hoop to stay inside, a bridge, a clover, a net around a pincushion, a sun (a loop with rays), a pyramid and a web of two rings. Eight of 10 starts (ring, star, grid, two rows, cross, arch, wave, spiral, triangle, heart) and eight of 9 cloths, none twice. Some weaves have a button more or less than the round says.
- Around the pincushion (`cushion`) a thread within `cushionReach` of the middle is a crossing of its own, and `onMat` pushes every button out of it.
- A click within 42 px lifts a button, the next puts it down, at least 76 px from any other and kept on the mat.
- Threads cross when they meet or one runs within 32 px of a button it is not sewn to. Those show in `colours.danger`, a second net's in pink.
- 4, 3 and 2 for the first three, 1 for anyone else who gets done. A round ends 5 s after the third (a whistle, and `Ends in 5s` counts down in place of the weave's name), once everyone present is done, or at the time, each limit with 150 ms grace.
- Clicks count by seen time. `pressed` is shared by host and page, so a button lifts and drops at your click.
- Your own net is in `secret`; the view holds finish times and crossings left, and once the round is over the next cloth (`next`, laid under this one ahead) and one solution, into which unfinished nets slide.
- Ranked by points, a tie by the fewest crossings left over all rounds; the fastest net feeds Unraveler.
- The place (`Toy/Places/Untangle.ts`, models in `Toy/Sewing.ts`): a sewing table in a cottage on a rainy afternoon. The hand wheel of the old machine turns once for every net that is done, rain runs over the panes of light, a cat sleeps on the quilt and moves its tail. The surroundings are one layer a party, the mat a second one by cloth, hoop and pincushion, shown as one picture (`drawJoined`). Cords (`drawCord`, a colour each for both nets and their crossings) and buttons are kept toys, without WebGL2 the painted table stays.
