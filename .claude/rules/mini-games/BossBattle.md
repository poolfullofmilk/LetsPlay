---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BossBattle.ts"
  - "Tests/Games/BossBattle.ts"
---

# Boss Battle (120 s at most, `run`, levelled)

- A golem fills the middle of the arena, a solid pillar of 150 px, with 10 health and 30 more for each present player. One of four comes by the seed (Grumpy, Molten, Frozen, Sandy), each with its own colours and arena light. Glowing crystals (2, 3 from 6 players and 4 from 9) ride slowly around its rim: touching one (34 px) is 1 hit, reaching it in a dash 3, and either throws the runner back about 375 px, so nobody camps. A hit crystal grows back 0.65 s later at the best of 8 spots away from the others and everyone present. The last hit pays 3 more.
- Four stages (Awake, Angry, Wild, Furious) of a quarter of its health each, and no hit takes it past the end of a stage. Between two stages it roars for 1.8 s, which clears every attack and throws everyone near it back.
- A fight knows 5 of the 6 attacks, picked by the seed, 2 in the first stage and one more in each after it, so no two fights are alike. The first comes 3 s in, all are announced, and each known one comes once before any comes again:
  - Stomp: three green lanes (0.32 rad to each side) light up for 1.1 s, then a ring runs out at 560 px/s and catches everyone outside them, one ring per power 0.95 s apart, each with lanes of its own.
  - Beam: power and one arms glow with arrows the way they will turn, then burn and turn 3.2 s at 0.8 rad/s.
  - Slices: every other of 8 slices bursts, then the others, power and two beats 0.95 s apart.
  - Slam: everything within 400 px of its middle.
  - Rocks: power and two volleys 0.55 s apart, one near each present runner and one anywhere, onto their shadow (84 px).
  - Hunter: a boulder (48 px) rolls after the nearest runner for 5.2 s at 380 px/s, two from 6 players.
- Each stage rests shorter (1.5, 1.2, 0.9, 0.6 s), warns shorter and moves quicker (up to 1.24 times), with power 1, 2, 2 and 3. From the third on rocks or a hunter run alongside another attack, never two that cover the ground at once.
- Being hit stuns 0.8 s, costs 1 point, never below 0, then shields for 1.5 s. Crystals and attacks are judged at the moment the slowest page shows, 100 ms at most. It ends 2.6 s after the golem falls or at 120 s; bots of 2 to 10 beat it in 56 to 82 s. Hard, but mostly won (the owner's rule).
- Ranked by points, so whoever hit most wins most, and beating it gives everyone who played a star more (`bonus`). The most smashes, 2 at least, feed Giant Slayer.
- The place: a ring of old flagstones with worn signs in a clearing at dusk, between pines, torches, a broken gate and a stone head. The golem watches you, winces at every hit, cracks open as its health goes and ends with its eyes spinning; its bar under the top bar shows its name, its stage and where each stage ends.
