---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Statues.ts"
  - "Tests/Games/Statues.ts"
---

# Statues (60 s at most, `run`)

- A race to the right at 260 px/s. The music plays a random 1.5 to 4 s, then stops 1.5 to 3 s, over and over, each change announced; the pill and an orange rim show it too, so muted players play the same.
- Each runner is judged from the stop plus 300 ms of reaction plus their lag beyond the host's (150 ms at most): moving over 12 px from where they stood then, before the restart, sends them back to the start, stunned and held until the music, once per stop.
- A finish counts when that player saw it. Away runners are never judged and never finish. It ends once everyone present finished, or at 60 s.
- Finishers rank by time, the rest by how far they got; the fewest catches among players never Away feed Stone Cold, the furthest run breaking ties.
- The place: a palace garden with lanterns, fountains and marble figures, all turning to cold moonlight while everyone must freeze, with the palace gate as the finish.
