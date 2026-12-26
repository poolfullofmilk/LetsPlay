---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BlendIn.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/BlendIn.ts"
  - "Tests/Games/BlendIn.ts"
---

# Blend In (60 s, `run`, levelled)

- Everyone is a plain grey disc among look-alike bots (12 plus 3 a player, 36 at most), every marker and name hidden; only your own page rings yours.
- The host sends each bot's walk (`crowd`: from, to, when it leaves) 300 ms before it leaves, at 220 px/s, the runners' own pace, so nobody outruns the crowd. 4 of 10 walks go to a star lit at that moment, or only players would run to stars.
- 3 stars are lit, each on a base that comes and goes with it, at a place nobody can know (the owner): of 4 free random spots the one in the part of the square (4 x 3) with the fewest stars so far, 240 px from every runner, another star and the last three, less where it is crowded, 120 px at least. The nearest runner within 34 px takes it, another lights 0.6 s later, announced. Bots take nothing.
- A dash tackles what its path first touches: a rival earns you 2 points and is stunned 1.2 s, shown as themselves 2.5 s and safe from tackles 6 s; a bot costs you 1 point, never below 0, a 1 s stun and 3 s shown as yourself. Each dash is judged once, a rival before a bot; two who tackle each other in one tick both score; bots are judged where the dasher's page drew them.
- Away players take nothing and cannot be tackled. Ranked by points; the most catches feed Sherlock.
- The place (`Toy/Places/BlendIn.ts`): a square in Venice on the last evening of carnival, calm grey rings with five thin puddles laid over the layer each frame (`drawPuddle` in `Toy/Props.ts`, a film of sky with the glints of the lamps, for a puddle modelled in the layer looked like a blue gem), a canal with gondolas on the left, palace arcades and a wall of masks at the top, a cafe with a string trio and a stilt walker on the right. The ground is one layer for every round, the stars' bases are toys on it.
- Every walker wears the same grey three cornered hat and never turns, so nothing tells a player from a bot.
