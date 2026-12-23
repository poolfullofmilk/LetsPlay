---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SumoRing.ts"
  - "Tests/Games/SumoRing.ts"
---

# Sumo Ring (3 rounds of 25 s at most, `run`, levelled)

- A ring shrinks from radius 420 to 180 over a round; the starts stand evenly round it.
- Bumps, but a dash shoves at 1200 px/s here (`sumoShove`), carrying 300 px, so the middle holds while the ring is wider and a dash near the edge throws a rival out.
- A centre leaving the ring is out; your own stretch of the edge glows red as you near it. Rounds run as in Light Trails, a point for each rival you outlast; Away players are out at once.
- Ranked by points. Heavyweight: the most rivals out within 1 s of your last touch, a plain bump too.
- The place: a dojo with tatami, swinging lanterns and a kneeling crowd that cheers; a straw rope marks the ring's edge and the clay outside goes dark.
