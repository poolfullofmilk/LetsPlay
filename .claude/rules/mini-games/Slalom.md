---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Slalom.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Slalom.ts"
  - "Tests/Games/Slalom.ts"
---

# Slalom (45 s, `run`)

- A ski slope in perspective: gates and trees come toward the line where every runner slides left and right.
- The course comes whole from the seed in the view: 55 gates, from 1 s apart and 220 px wide down to 0.54 s and 100 px, each centre moving 220 px at least and at most 60% of what a runner covers between, rising to 95%. Trees stand 110 px off the line between gates at least, most of them close to it.
- From the 13th on every second gate swings 150 px each way as it comes (`gateAt`), arrows on its cloth, and stands at its own place as it meets the line.
- Simulated players clear about 80%, nearly all of the first third and 60% of the last; 34 wider gates 1 to 1.5 s apart were too easy.
- A gate is judged at its time where the runner saw it, 100 ms at most: a centre within half the gap scores 1, otherwise the streak ends. A tree stuns 700 ms.
- Rivals are near invisible, their skis, tracks and snow too (`ghostly`), and yours lie on top: ten in full hid the gates (the owner).
- Everything beside the slope (pines, cabins, a chairlift, nets, animals, a crowd at every fifth gate) comes from its index and the gates, the same on every page and never in the way. The index is negative during the countdown: `fraction` spreads it, `% 1` puts groves on the piste. Only trees on the course are bright, with a padded trunk and an amber ring as wide as what it hits.
- Away runners are never judged. Ranked by gates; the longest streak, 3 at least, feeds Clean Run.
- The place (`Toy/Places/Slalom.ts`, models in `Toy/SkiLand.ts`): a piste in the Dolomites on a clear morning, seen from the front. One still layer looks the same along the whole way (`landAt`, `spotAt`), all that comes by stands on it as kept toys, one picture a kind (`steady`). Without WebGL2 the painted slope stays.
- The snow itself comes at the speed of the trees (the owner saw a still slope between moving sides): `drawGround` lays rollers, bumps and clods from the horizon to the lower edge, in both looks, and `cast` the long tree shadows, the far ones in one path, the near ones in four of growing width for a soft edge. Large and uneven on purpose: at 20 to 31 px a frame fine even ripples would strobe. Only the mountains, the village and the row of trees at the far end stand still.
