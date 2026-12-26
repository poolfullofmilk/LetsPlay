---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SwitchTrack.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/TrainTable.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Trains.ts"
  - "Tests/Games/SwitchTrack.ts"
---

# Switch Track (3 rounds of 30 s, `point`)

- The same 27 trains (8, 9 and 10) for everyone on their own tracks. The first table has 3 stations and 2 switches, the second 4 and 3, the last 5 and 4: starting with 5 was impossible to follow (the owner). 21 plans (`plans`), every way to split one track over 3, 4 or 5 stations, run left to right or right to left, with the stations in a random order. Every table is in another land. The tunnel shows the next train's sign 1.6 s ahead.
- Trains leave every 3 s at first and every 2.3 s at the end, at 230 to 312 px/s, so two or three run at once, never three alike in a row.
- A train in its own station pays 1, every fifth in a row 2 more. Another station pays nothing and starts the row over. The row goes on from table to table.
- A click within 74 px turns a switch by seen time, on your own page at once. A switch stays put from 44 px before a train reaches it until 130 px after. All trains of a table are in before the next is laid, and a click seen before that is nothing.
- A train's place comes from the clock alone and its way settles at each switch. The last stretch takes 1.1 s or more, so a late click is in before a train is judged.
- `secret` holds your own switches; the view holds the table, the next one in the last 8 s of this one (`next`, laid under it ahead), the trains from 1.75 s before they leave, and the points. Who only watches sees the leader's tracks. Hidden pointers.
- Ranked by points; the longest row, 5 at least, feeds Station Master.
- The place (`Toy/TrainTable.ts`, engines, wagons, signs and switches in `Toy/Trains.ts`): a model railway on a big table in an attic, in one of 10 lands (`lands`): summer hills, snow, desert, autumn, islands, the moon, a town at night, jungle, candy or blossom, each with its own trees, houses and landmark.
