---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Slalom.ts"
  - "Tests/Games/Slalom.ts"
---

# Slalom (45 s, `run`)

- A ski slope in perspective: gates and trees come toward the line where every runner slides left and right.
- The course comes whole from the seed in the view: 55 gates, from 1 s apart and 220 px wide down to 0.54 s and 100 px, each centre moving 220 px at least and at most 60% of what a runner covers between, rising to 95%. Trees stand 110 px off the line between gates at least, most of them close to it.
- From the 13th on every second gate swings 150 px each way as it comes (`gateAt`), arrows on its cloth, and stands at its own place as it meets the line.
- Simulated players clear about 80%, nearly all of the first third and 60% of the last; 34 wider gates 1 to 1.5 s apart were too easy.
- A gate is judged at its time where the runner saw it, 100 ms at most: a centre within half the gap scores 1, otherwise the streak ends. A tree stuns 700 ms.
- Everything beside the slope (pines, cabins, a chairlift, nets, animals, a crowd at every fifth gate) comes from its index and the gates, the same on every page and never in the way. Only trees on the course are bright, with a padded trunk and an amber ring as wide as what it hits.
- Away runners are never judged. Ranked by gates; the longest streak, 3 at least, feeds Clean Run.
