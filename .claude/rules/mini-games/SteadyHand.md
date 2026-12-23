---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SteadyHand.ts"
  - "Tests/Games/SteadyHand.ts"
---

# Steady Hand (28 s, `point`)

- A ring glides a fresh path of arcs (`pathOf`), each checked to keep it in the play area with room for a full 150 px turn after, so it never turns tighter and stays catchable. It speeds up from 260 to 500 px/s and shrinks from radius 62 to 38.
- A pointer inside scores 10 points a second, doubled after 2 s unbroken and tripled after 5 s; leaving or going Away breaks the streak.
- Each pointer is judged against the ring where they saw it, 150 ms at most, and every player gets the full 28 s, the game ending 150 ms late.
- Ranked by the points shown (rounded down); the longest streak, 1 s at least, feeds Surgeon.
- The place: farmland at night under a flying saucer; its beam shows the fields in daylight inside exactly the ring.
