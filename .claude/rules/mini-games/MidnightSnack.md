---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MidnightSnack.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/MidnightSnack.ts"
  - "Tests/Games/MidnightSnack.ts"
---

# Midnight Snack (70 s, `run`, levelled)

- One of 5 kitchens (floor and rug) with 7 or 8 pieces out of 14 kinds of furniture, no kind twice, 124 px apart at least, and a mouse hole for everyone; every hole is safe for everyone within 44 px.
- What can be eaten has a soft warm ring of light on the floor (`lure` in `Scenery.ts`, as wide as its reach) and bobs over it, and nothing else in the kitchen looks like it (the owner): no loose food on furniture or ledges, meals only on plates, a veil (`dull`) over all furniture.
- 5 plus 2 crumbs a player lie about, 1 point each within 29 px, the nearer runner first; an eaten one is replaced 1.3 s later, announced 150 ms ahead. A cheese worth 4 (38 px) comes 5 s after Go and 5 s after each one eaten, rung with `signal`.
- One cat, two from 5 players (`twoFrom`), and one more 37 s in, never two of a temper. They walk between stands with a free way: 135 to 260 px/s over the game, turning 1.5 to 2.7 rad/s.
- Cats keep 110 px apart (`catRoom`): each is laid after the others and takes the first of its ways that meets none (`tryEach`), the one on a loop first, as she cannot choose. Two still cross about once in two games, for 0.4 s.
- Five tempers: Major walks the same loop (25 degrees to either side, 430 px ahead), Mochi naps 2.3 to 3.4 s and sees nothing then, Ginger is 1.5 times as fast with a narrow look (18 degrees, 480 px), Pepper looks both ways where she stops (400 px), Luna turns a full circle before each run (22 degrees, 560 px).
- A cat also sees 58 px all around; furniture blocks it. 150 ms in its sight (`noticeFor`) is caught: 3 points at most (never below 0), back to your own hole, stunned 0.8 s.
- Three of 5 happenings a game, at about 14, 27 and 53 s, named a second before, as is the new cat at 37 s; Lights On and the cat are told, the others only help: Lights On (1.5 s of flicker, then cats see the whole room for 3 s), Plate Down (they run to it and stare), Cookie Jar (6 crumbs and 1 for every two players, never replaced), Lullaby (they sleep 4.5 s), Lights Out (they see 230 px for 7 s).
- The whole walk is made at the start and sent in the view, so every page draws the same cats (a modified client's limit: it could read the route).
- Cats are judged where the slowest page showed them, 100 ms back at most (`mostBehind`).
- Ranked by points; times caught, 2 at least, feed Cat Toy. A lucky star lands on the free floor.
- The place (`Toy/Places/MidnightSnack.ts`, models in `Toy/Kitchen.ts`): a kitchen at night, another one with each of the 5 floors; moonlight through two windows, the fridge ajar, a glowing oven, a sleeping clock, bowls with the cats' names, a pudding that wobbles when a cat runs past. Players wear mouse ears and a tail. Every piece of furniture covers exactly its box of the rules.
