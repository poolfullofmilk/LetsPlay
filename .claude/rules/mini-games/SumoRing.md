---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SumoRing.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/SumoRing.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Sumo.ts"
  - "Tests/Games/SumoRing.ts"
---

# Sumo Ring (3 rounds of 25 s at most, 5 with 2 or 3 players, `run`, levelled)

- A ring shrinks from radius 420 to 180 over a round and closes in on another spot each time (`pull`, 96 to 192 px off the middle at the end, always inside where it began, `rimAt`); a dashed chalk circle shows from the countdown on where it ends (`drawChalk`); the starts stand evenly round it, dealt anew each round.
- Bumps, but a dash shoves at 1020 px/s here (`sumoShove`), carrying 255 px, so the middle holds while the ring is wider and a dash near the edge throws a rival out.
- A centre leaving the ring is out; your own stretch of the edge glows red as you near it. Rounds run as in Light Trails, a point for each rival you outlast; Away players are out at once. The lucky star lands beside the middle (`luckySpots`), where the countdown between the rounds stands.
- A bot goes round a rival who holds the middle and dashes him (`isHeld`): two that both ran for the middle stood on each other for up to 12 s.
- Ranked by points. Heavyweight: the most rivals out within 1 s of your last touch, a plain bump too.
- The place (`Toy/Places/SumoRing.ts`, models in `Toy/Sumo.ts`): a sumo hall on a winter evening, seen from above: a clay mound between decks of tatami, a great drum that rolls between the rounds, guests who jump up when someone falls. The ring is 44 straw bales pressed to the radius (`drawBales`), so the straw stands exactly on the edge that counts, and the clay outside goes dark. Without WebGL2 it is still the painted dojo.
