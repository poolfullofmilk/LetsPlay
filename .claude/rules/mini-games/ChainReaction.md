---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/ChainReaction.ts"
  - "Tests/Games/ChainReaction.ts"
---

# Chain Reaction (5 rounds of 8 s at most, `point`)

- 34 paper lanterns plus two a player drift over the night sky at 50 to 120 px/s, turning back at its edges, each placed from its start, its drift and the clock alone (`lanternAt`). They rise from the water for 700 ms, announced, and then the sky is open.
- Everyone has one click a round, by seen time: it lights a firework there, held inside the sky, that opens to 104 px in 350 ms, holds 900 ms and fades 250 ms, catching nothing as it fades. A lantern it touches goes up as another one in the same player's colour, and so on.
- Each lantern pays a point to whoever's chain reached it first, the nearer of two in one 20 ms step. `burn` works a round out from the lanterns and the clicks alone in plain arithmetic, so the view holds only those and every page burns the same fire, yours from your own click on. A click that arrives late burns the round afresh, so lag never costs a lantern.
- A round ends once nothing burns and everyone present has clicked, no lantern is left or the time is up (150 ms past it), then shows every chain as a constellation with its card (`7 Lanterns`), longest first, for 2 s. Away players are never waited for.
- Hidden pointers; yours wears a ring as wide as a firework opens until you click, the lanterns inside it a little larger.
- Ranked by lanterns; the longest chain, 3 at least, feeds Pyromaniac.
- The place: a harbour town under the stars, with lamps along its bridge, boats at anchor and a lighthouse turning. Fireworks bloom in their player's colour with sparks in their shape, shine on the water and leave smoke.
