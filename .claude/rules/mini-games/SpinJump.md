---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SpinJump.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/SpinJump.ts"
  - "Tests/Games/SpinJump.ts"
---

# Spin Jump (2 rounds of 50 s at most, `point`)

- The place: the big top of a travelling circus at the evening show, seen from a seat high up through a tilted camera of its own (`balcony`), whose plane z 0 is the stage, so every pixel of the ring is the painted one. The stage is a sunburst in two slates, on which all ten colours and both kinds of bars stand out, and the light falls off outside it (`evening.pool`), so the crowd stays dim. The front row beside the curtain ducks and the ringmaster lifts his arms when the bars turn back, and the bars are rods in 12 turns with a lamp from the upper left. Without WebGL2 it is still the painted hall.
- Players stand on a ring on a tilted stage while bars sweep round like clock hands, faster and faster (`2.2 + 0.05 s` rad/s). Three red bars are jumped and one blue is stayed under. They come 1, 5, 10 and 15 s after Go, the first always red, the blue any of the other three, each at a fresh angle. Every bar is bolted to a turning collar on the post's face. Each is announced and hits nobody while it fades in for 600 ms, and one bar is always 0.4 to 0.65 rad beside another.
- The bars turn back near 6 s, then every 4.5 to 9.5 s, never in the last 4 s: they flash amber for 1.2 s with a whistle while arrows on the floor swing round, slow for 0.8 s and speed up the other way for 0.8 s. Each turn is moved until no bar stops within 0.11 rad of a player.
- A left click jumps for 500 ms, by seen time, 120 ms at least after the last landing; your page starts the jump at your click. Every pointer is hidden. A course is drawn again until every spot can live through it with 60 ms to spare at each pass and 40 ms more than the rest between jumps.
- A hit follows what is drawn: a bar hits only a player it touches for the whole moment the two overlap, 40 ms each side at most, so a close call goes to the player (players saw hits that were none when the rule was wider than the picture). The host's own hit is judged within 45 ms of the pass and a friend's only their lag later, and your own page shows yours at once when nothing can change it.
- A hit costs one of 3 lives, then 700 ms safe; at 0 they are out. Away players are never judged.
- A heart comes every 7 to 9 s for 2.2 s over whoever has the fewest lives, never twice running over one player. The top of a jump catches it: a life back, or a clean jump when all 3 are left.
- A round ends 1 s after one player or nobody is left (the last one is hit no more, or `You Are Out` stood over their win), or at 50 s, judging the last passes before it is done. Ranked by lives among those still in, then by when the others went out, each rival you outlast a point (`inRounds`, `games.md`); the most clean jumps of both rounds feed Spring Heels.
