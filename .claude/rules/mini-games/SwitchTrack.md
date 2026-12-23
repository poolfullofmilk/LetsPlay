---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/SwitchTrack.ts"
  - "Tests/Games/SwitchTrack.ts"
---

# Switch Track (2 rounds of 35 s, `point`)

- The same 32 or 33 trains for everyone on their own tracks, 13 on the first table and 19 or 20 on the second. 14 plans (`plans`), every way to split one track over 5 stations with 4 switches, run left to right or right to left, with the stations in a random order. The second table is another plan in another land. The tunnel shows the next train's sign 1.2 s ahead.
- Trains leave every 2.3 s at first and about every 1.2 s at the end, at 264 to 414 px/s, never three alike in a row.
- A train in its own station pays 1, every fifth in a row 2 more. Another station pays nothing and starts the row over. The row goes on from the first table to the second.
- A click within 74 px turns a switch by seen time, on your own page at once. A switch stays put from 44 px before a train reaches it until 130 px after. All trains of a table are in before the next is laid, and a click seen before that is nothing.
- A train's place comes from the clock alone and its way settles at each switch. The last stretch takes 800 ms or more, so a late click is in before a train is judged.
- `secret` holds your own switches; the view holds the table, the trains from 1.35 s before they leave, and the points. Who only watches sees the leader's tracks. Hidden pointers.
- Ranked by points; the longest row, 5 at least, feeds Station Master.
- The place: a model railway on a big table in an attic, in one of 10 lands (`lands`): summer hills, snow, desert, autumn, islands, the moon, a town at night, jungle, candy or blossom, each with its own trees, houses and landmark.
