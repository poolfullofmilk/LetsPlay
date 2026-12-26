---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/OddOneOut.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/OddOneOut.ts"
  - "Tests/Games/OddOneOut.ts"
---

# Odd One Out (11 rounds, `point`)

- Each round a fresh field of 16 to 36 shapes in one colour, all alike but one: another shape in rounds 1 to 3, then by turns another shade, another size or turned (never a circle or ring), less each time. Every field is checked to differ plainly, turns measured against the shape's own symmetry.
- Each field is announced, the first 600 ms after Go.
- The first three right clicks get 3, 2 and 1 by seen time, each place final 150 ms after it was seen; one find a player a round. A wrong shape locks your clicks 1 s; a click on empty space is nothing.
- A round ends after three finds, once everyone present found it, or after 8 s; a reveal follows. Hidden pointers.
- Ranked by points; the fastest placed find feeds Eagle Eye. A lucky star lands above or beside the field, never on a shape.
- The place (`Toy/Places/OddOneOut.ts`): a fish tank in a living room in the evening, seen through its front pane; every shape floats in a bubble exactly as wide as a click reaches, plain inside and as dark as the old surface, so the odd one is as hard to spot as it was.
- The room and the cat are kept toys blurred once onto a plain layer; the cat's pupils, lids and breath are drawn over it and it blinks 2.7 s after a field shows.
