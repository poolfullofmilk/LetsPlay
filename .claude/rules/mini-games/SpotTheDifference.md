---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SpotTheDifference.ts"
  - "Tests/Games/SpotTheDifference.ts"
---

# Spot the Difference (7 rounds of 14 s at most, `point`)

- Two pictures of 852 by 610 px hang side by side and differ in 4 places in the first two rounds and in 5 after that: something gone, new, another colour, half as big again or turned.
- 20 scenes (harbour, farm, living room, market, camp, reef, moon, snow, birthday party, savanna, castle, street, beach, kitchen, fairground, toy room, spooky garden, desert, stage and sky), each perhaps mirrored. The seed fills one from 22 to 25 places and 146 kinds of thing, 15 things in round 1 up to 21 in round 7. No scene comes back within a game.
- Every difference is 60 px across or more, 150 px from the next and at most 18% hidden. A click counts up to 14 px outside it, in either picture; your pointer shows in both.
- The first by seen time gets 1 point, a click landing later but seen earlier takes it over. Anywhere else in a picture stops your clicks 1 s; outside the pictures is nothing.
- A lamp for every difference hangs between the frames and lights up with its finder's marker.
- A pair reaches the view 150 ms before it shows, the first 600 ms after Go. A round ends 150 ms after the last find or after 14 s and the 150 ms wait, then 1.5 s with the missed ones ringed in amber.
- The view names the things in both pictures, so a changed client could compare them. Hidden pointers.
- Ranked by points; the most found in one round, 2 at least, feeds Nitpicker.
- The place: a gallery wall with gold frames, a bench, rope posts and a guard who dozes off.
