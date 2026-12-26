---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BigFish.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/BigFish.ts"
  - "Tests/Games/BigFish.ts"
---

# Big Fish (70 s, `run`, levelled)

- Everyone starts at 10 kg and never drops below it. Speed falls from 900 px/s at 10 kg to 500 at 70 kg. Body radius is `12 + 5.7 * sqrt(kg)`, and rocks keep a fish as far off as its body is wide.
- 7 waters (`waters`), each also mirrored: a coral reef, a wreck, a canyon, sunken ruins, under the ice, hot vents and below a pier. Each lays up to 4 rocks, masts, columns or piles from the seed, at least 112 px apart so the heaviest fish fits between, and one hiding place.
- Only a fish of 20 kg or less swims into the hiding place. In there no bigger fish, shark, jellyfish or puffer fish gets it. Whoever grows in there can still leave.
- Fry come in shoals of 8 worth 1 kg each, at most 9 new shoals at a time, and swim round the rocks. They are placed from the seed and the clock, so only the eaten ones are sent.
- Bream weigh 13 to 34 kg, are worth 3 and cross at 220 px/s. Only a heavier fish can eat one.
- Food counts in full up to 15 kg, then `(15 / weight) ** 1.4` of it, so the light catch up.
- A fish 1.3 times as heavy bites a fifth (at least 1 kg). The victim is pushed away, stunned 0.6 s and safe 3 s, 4 with 3 or 4 players and 6 with 2. The biter chews 2.5 s before its next bite. A fish at 10 kg is too small to bite. No bumps.
- The shark comes at 6 s, then every 9 s outside a happening. Its red lane shows 1.2 s ahead, aimed at where the heaviest fish was. It swims 760 px/s and takes a third, never from a 10 kg or safe fish.
- 3 of 6 happenings (`happenings`) a game, at 11, 30 and 49 s, each told as it begins, a second before it can bite: a pack of three sharks after the three heaviest, a whale that drags along whoever swims beside it and leaves fry behind, 11 jellyfish that sting a tenth off, golden shoals worth 3 a fry, 30 sinking crumbs, and a puffer fish that takes a fifth within 300 px when it bursts 2.6 s later.
- Everything moving is judged at the moment the slowest page shows, 100 ms at most.
- Ranked by weight; the most bites, 1 at least, feed Food Chain. A lucky star lands in open water.
- The place (`Toy/Places/BigFish.ts`, corals, rocks and swimmers in `Toy/SeaLand.ts`, fish in `Toy/SeaFolk.ts`, finds in `Toy/SeaFinds.ts`): each water a front of its own, its land mirrored as a whole with the rocks. The rocks and the hiding place are built from the rectangles of the rules, and all that swims is a kept toy. A guest of its own passes far behind each water: turtle, manta, sea cow, small whale, penguins, submarine, sunfish.
