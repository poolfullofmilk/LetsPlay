---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/JellyPop.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/JellyPop.ts"
  - "Tests/Games/JellyPop.ts"
---

# Jelly Pop (66 s, `point`)

- A swap game: click a jelly, then its neighbor, or drag it there (`drag` in its `control`). A click on the picked one keeps it, or a drag that follows a click would let it go. A row of three or more of a kind pops, those behind slide up, new ones come in, and what then stands in a row pops as the next step of the chain.
- Everybody plays an own box and all get the same: three boxes of 22 s each, the next told 3 s ahead, on a grid of 18 by 9 jellies of 84 px, 12 shapes (`shapes`) of 94 to 128 jellies with blocks of chocolate in the rest, each perhaps mirrored. The first box stands there; the others slide in up, right or left, each another way (`ways`). Arrows at the edge show where new jellies come in.
- Pays (`payOf`): three 1, four 3, five or more 6, each further step of a chain one more for each row. A swap without a row goes back and stops your clicks for 1 s (`stuckFor`). Spamming brings a twentieth of looking for the longest row, the first move seen half of it at the same pace.
- Four leave a bomb in their kind (`kind + kinds`), five the rainbow (`rainbow`), where the swap ended or in the middle of the row. A bomb in a row takes the eight around it and pays nothing for them, a rainbow stands for any kind, for one on either side at once.
- Six kinds a game, each as one of three looks (`looks`), so 18 jellies and 729 sets.
- `turnsOf(plan, place, swaps)` is the whole game: a pure function of layout, seed and one's swaps that returns every turn (swap, back, pop, fresh box) with its times and the box after it, remembered by key. The host judges with it, the page draws with it and shows its own swap before the host answers (`runOn`), the bots look with it. A new swap never changes an earlier turn: it starts when the last one is over.
- Whoever does nothing for 5 s (`hintAfter`) sees two jellies lean towards each other, a move for the shortest row there is.
- `settle` picks the newcomers from the seed and the number that came so far, then changes them until the box has 7 to 10 moves, two of four and one of five (`priceOf`). Without it a box has 18 to 41 moves and any click pops.
- The view holds layouts, seed, looks, points and what each earned last (`hits`), the swaps are a secret of whoever made them. Whoever watches gets those of the leader, who only changes with the next box or when gone.
- A lucky star lies on the chocolate alone (`luckySpots`), on a block that both the box of now and the one coming while it lies there have.
- A box without a move left falls out and a fresh one comes in, the next box too, both worth nothing. What would pop after the 22 s pays nothing.
- Ranked by points; the longest chain, two steps at least, feeds Sweet Tooth.
- The place (`Toy/Places/JellyPop.ts`): a sweet shop's window with jars, lollies, a sugar swan, marzipan pigs, a striped awning and a brass machine that puffs as it refills the box. Glass pipe and balls share one list of points (`pipe`). The box and its chocolate are drawn by the game, the jellies and their drops are kept toys (`Toy/Jellies.ts`), and without WebGL2 the painted ones stay.
