---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/FruitSlice.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/FruitSlice.ts"
  - "Tests/Games/FruitSlice.ts"
---

# Fruit Slice (80 s, `point`)

- 37 waves fly up from below the board and fall back, the same for everyone: 2 or 3 at a time at first and 7 or 8 at the end, a flight taking 2.35 s and then 1.75 s (`flightsOf`). Each has its launch, top and landing from the seed and its place from the clock alone, and the view holds only what is up or leaves within 150 ms.
- A pointer moving 600 px/s or more slices every fruit it passes through, each once, for 1 point, no click needed, and everyone slices their own copy. From the third in one swipe, each within 250 ms of the last, every fruit counts 2.
- From 6 s on about one in six is a bomb: slicing one costs 3 points, never below 0, and blunts your blade for 1 s. Every fruit flies 700 ms at least clear of every bomb. A small golden fruit crosses quickly about every 10 s and pays 5.
- Each pointer is followed from report to report and compared with the fruit where its player saw it, 150 ms at most, both as they moved meanwhile, so a quick swipe never jumps over one. The host gives a fruit 8 px and 100 px/s to spare, so what your page cut counts, and a bomb nothing: there the last two steps together must be quick enough too, since one step alone can measure 25% too fast.
- Your page splits a fruit the moment your blade crosses it and makes it whole again when the host has not confirmed it 0.5 s later. `by` holds a bit for each slot that cut it; a watcher sees it split once anyone did. Hidden pointers, yours the blade.
- Every fruit, the golden one too, catches the light once: a glint of 0.5 s while it stands at the top of its flight (`glintOf`). Nothing else on a fruit twinkles (the owner), only a bomb's fuse and glow flicker.
- Ranked by points; the most fruit in one swipe, 3 at least, feeds One Clean Swipe.
- The place (`Toy/Places/FruitSlice.ts`): a bay at dusk between two bamboo banks, a red gate standing in the water before the low sun, a stone fox, a crane that looks after the fruit, paper lanterns swaying at the edges. Every fruit, half and bomb is a toy of `Toy/Fruit.ts` in twelve turns, exactly as large as the circle that is hit. A cut bomb goes off with `blowUp` (`Toy/Blaze.ts`) and shards of its own shell; without WebGL2 as a `fireball` (`Scenery.ts`) with dust. The tones of the water and the sunset are chosen by `focus.weather`.
