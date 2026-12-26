---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Statues.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/Statues.ts"
  - "Tests/Games/Statues.ts"
---

# Statues (3 rounds of 35 s at most, `run`)

- A race to the right at 260 px/s. The music plays a random 1.5 to 4 s, then stops 1.5 to 3 s, over and over, each change announced; the pill and an orange rim show it too, so muted players play the same.
- Each runner is judged from the stop plus 300 ms of reaction plus their lag beyond the host's (150 ms at most): moving over 12 px from where they stood then, before the restart, sends them back to the start, stunned and held until the music, once per stop.
- A finish counts when that player saw it. Away runners are never judged and never finish. A race ends once everyone present finished, or at 35 s.
- Finishers of a race rank by time, the rest by how far they got; each rival you beat scores a point (`inRounds`, `games.md`). The fewest catches of all races among players never Away feed Stone Cold, the furthest run breaking ties.
- The place: the park of a palace on a summer evening. While the music plays the marble figures sway, the musicians bow and the fountains run in warm lantern light, at the stop all stand still as marble in cold moonlight. The finish lies before the palace gate, where the king waits.
