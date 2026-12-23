---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SketchIt.ts"
  - "Tests/Games/SketchIt.ts"
---

# Sketch It (8 rounds, `point`)

- One drawing a round, one line each, from six or seven for that round and harder as it goes (a zigzag, then a heart to a castle, then a snail). The three lists in the middle come twice, never with the same drawing twice (`freshOf`). Each is turned up to 15 degrees either way and perhaps mirrored. The view says only which one and how it lies. The first shows 600 ms after Go.
- It shows 2 s on dotted paper and fades in 0.4 s, announced, then everyone has 8 s to redraw it. The first click by seen time puts the pen down, one 400 ms or more later lifts it for good, and the round closes once everyone present is done.
- The host keeps a spot every 16 px while the pen is down, the pen where it was seen (150 ms at most), 400 spots at most; your page draws its own ink at once. `secret` holds only your own pen's times and the view only who is done, so nobody sees a rival's drawing before the reveal. Hidden pointers.
- The percent is the better of two: the plain likeness (how near the ink lies to the drawing and how much of the drawing has ink near it, the worse of both, full within 8 px and nothing past 70 px), and 60% shape with 40% place, where the shape is judged after moving and scaling the ink onto the drawing (0.7 to 1.4 times). So a good drawing a little off its place still pays. Far more ink than the drawing has takes the percent down, to 30% of it at worst, so neither a dot nor a scribble over everything pays.
- The reveal shows every drawing over the faint original for 4.5 s, best first, 50 spots each at most. The percent is the points; Away is not judged.
- Ranked by points; the best single drawing feeds Old Master.
- The place: dark paper taped to an artist's desk under a lamp.
