---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SafeCracker.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/SafeCracker.ts"
  - "Tests/Games/SafeCracker.ts"
---

# Safe Cracker (6 safes, `point`)

- Everyone cracks their own copy of the same safe, announced, the first 600 ms after Go: 2, 2, 3, 3, 3 and 4 bolts with 14, 14, 18, 18, 18 and 22 s. A safe's numbers lie 15 or more apart.
- The pointer's angle round the dial turns it, 0 to 99. Within 18 of the next number the needle swings, wider and quicker the nearer, never saying which side, and the dial's ticks sound fuller.
- The first safe is plain, the other five are each another of 10 kinds with their own door and a sign: a slow needle (600 ms behind), a dial that turns 3 a second with its numbers, numbers that creep 1.8 a second, a needle that points the way, a thermometer over the whole dial, two lies that swing half as far, a needle that swings only while you turn, three rings of which one is right, any order, lights out.
- A click by seen time within 2 of the number slides that bolt back; one further off jams the dial 0.8 s. The 40 px in the middle of the dial takes no click.
- Each bolt pays 1 at once, the first three to open the safe 3, 2 and 1 more. It closes 150 ms after the third, once everyone present is done or 150 ms after time; the result shows 2.6 s.
- The view holds the numbers so every page moves its own needle at once: a modified client's limit, like Cup Shuffle's. `secret` holds your own bolts and jam, the view how many bolts each has, shown on their deposit box, and between two safes the next door (`next`, drawn under this one ahead). Hidden pointers.
- Ranked by points; the fastest safe feeds Light Fingers. A lucky star hangs on the walls beside the door: on the floor it would lie under the result cards.
- The place: a bank's strong room at three in the morning, lit only by the burglars' two lanterns and a helmet lamp, which go out with the dial's light. The door is a front of its own for each of the 11 kinds and swings open on a round room full of gold with another of 144 pictures, a `puffedToy`. The marks, numbers, bolts and plates stand where the painted ones do. Without WebGL2 it is still the painted strong room.
