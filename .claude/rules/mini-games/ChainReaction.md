---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/ChainReaction.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/ChainReaction.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/OldTown.ts"
  - "Tests/Games/ChainReaction.ts"
---

# Chain Reaction (7 rounds of 8 s at most, `point`)

- 34 paper lanterns plus two a player drift over the night sky at 50 to 120 px/s, turning back at its edges, each placed from its start, its drift and the clock alone (`lanternAt`). They rise from the water for 700 ms, announced, and then the sky is open.
- Everyone has one click a round, by seen time: it lights a firework there, held inside the sky, that opens to 104 px in 350 ms, holds 900 ms and fades 250 ms, catching nothing as it fades. A lantern it touches goes up as another one in the same player's colour, and so on.
- Each lantern pays a point to whoever's chain reached it first, the nearer of two in one 20 ms step. `burn` works a round out from the lanterns and the clicks alone in plain arithmetic, so the view holds only those and every page burns the same fire, yours from your own click on. A click that arrives late burns the round afresh, so lag never costs a lantern.
- A round ends once nothing burns and everyone present has clicked, no lantern is left or the time is up (150 ms past it), then shows every chain as a constellation with its card (`7 Lanterns`), longest first, for 2 s. Away players are never waited for.
- Hidden pointers; yours wears a ring as wide as a firework opens until you click, the lanterns inside it a little larger.
- Ranked by lanterns; the longest chain, 3 at least, feeds Pyromaniac. A lucky star lands in the sky, never on the town or the cards.
- Fireworks bloom in their player's colour with sparks in their shape, shine on the water and leave smoke.
- The place (`Toy/Places/ChainReaction.ts`, models in `Toy/OldTown.ts`): the lantern feast of an old river town in Vietnam on a warm night. The town and its lamps stay dimmer than the flying lanterns, which rise in front of it. The river takes its colours from the town upside down (`mirrorOf`), a burst lights the panes and glitters on the water in its colour (`blazesOf`, `drawShimmer`) and lets the people near it cheer. Without WebGL2 it is still the painted harbour.
