---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/ColorCall.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/ColorCall.ts"
  - "Tests/Games/ColorCall.ts"
---

# Color Call (2 rounds of 45 s at most, `run`)

- A grid of four tile kinds told apart by colour and symbol, every 2 by 2 block holding all four, so every kind is at most a diagonal away; a fresh layout every call.
- The first call comes 1 s after Go: the pill names a kind and drains until the drop. The kind is announced (`lead`), and the call and the drop are heard together. From the third call (`trickyFrom`) two in three are tricks, said in words beside the call: `Follow the Picture`, `Follow the Name`, and from the fifth (`notFrom`) `Anything But`, which turns the safe and the falling tiles round. The picture and the name then differ and the name is written in the picture's colour.
- A call gives 3 s, 0.25 s less each call, 0.8 s at least, so a player reacting in 0.45 s still reaches a called tile from anywhere. Then every other tile drops: anyone whose centre is off a called tile is out, judged where they saw it, 150 ms at most; Away players are out at the next drop. Runners are faint to each other: they stand on the symbols everyone has to read.
- Tiles come back 1 s after a drop and the next call 1 s later; a call whose drop would land after 45 s is not made. One player left, or none, ends the round 1 s after that drop.
- Ranked by the call each went out at, everyone still in sharing first, each rival you outlast a point (`inRounds`, `games.md`). Closest Call, over both rounds: the shortest time from reaching a called tile to the drop, under 0.5 s only.
- The place: a disco of lit glass tiles over a dark pit with a mirror ball and dancers round it; tiles not called crack and fall.
