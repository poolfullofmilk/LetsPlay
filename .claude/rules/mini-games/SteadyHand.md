---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SteadyHand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/SteadyHand.ts"
  - "Tests/Games/SteadyHand.ts"
---

# Steady Hand (45 s, `point`)

- A ring glides a fresh path of arcs (`pathOf`), each checked to keep it in the play area with room for a full 150 px turn after, so it never turns tighter and stays catchable. It speeds up from 260 to 500 px/s and shrinks from radius 62 to 38.
- A pointer inside scores 10 points a second, doubled after 2 s unbroken and tripled after 5 s; leaving or going Away breaks the streak.
- Each pointer is judged against the ring where they saw it, 150 ms at most, and every player gets the full 45 s, the game ending 150 ms late.
- Ranked by the points shown (rounded down); the longest streak, 1 s at least, feeds Surgeon.
- The place (`Toy/Places/SteadyHand.ts`): farmland under a flying saucer, one build laid twice, by moonlight for the board and in daylight for exactly the ring. What moves is drawn in both lights (`inMood` for the night), and the cows stand in the night layer alone: inside the ring they are toys the beam lifts. The hens stand in the day layer alone, which keeps the night layer under 300 ms.
