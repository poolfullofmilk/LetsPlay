---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GreatMinds.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/GreatMinds.ts"
  - "Tests/Games/GreatMinds.ts"
---

# Great Minds (10 rounds, `point`)

- 160 questions in 10 groups of one flavor (love, crime, fear, contests, jobs, clothes, food, travel, magic, home), one of each group a game in a fresh order. 144 pictures (`Pictures.ts`: Draw and Guess's 63 and 81 more), 42 of them a game, none twice.
- 3 cards in rounds 1 and 2, 4 up to round 6, then 5, announced, the first 600 ms after Go. The cards hang in an own order for each player, so "always the left one" matches nobody.
- One final pick within 7 s, by seen time. The round closes once everyone present picked or 150 ms after time, and the reveal takes 2.8 s.
- A pick pays 1 for every other player on the same picture, 2 with two players. The first of each matched group by seen time gets 1 more, or two players would always tie. Round 10 is doubled.
- The view says only who picked, `secret` your own pick; who was first is in the view at the reveal only. Hidden pointers.
- Ranked by points; the most rounds in the biggest group, 3 at least, feed Hive Mind. A lucky star lands beside the cards.
- The place (`Toy/Places/GreatMinds.ts`): a tree house club room seen from the front with a framed cork board, the cards pinned on paper of another color each round. Three layers with the same things, afternoon, evening from round 5 and night from round 8. A telephone of two tins, a pirate flag from a pillow case, and an owl in the porthole that turns to the first picker's card and winks. Kept toys: Owl, lantern, leaves, the sheets and the pins, the next round's asked for a round ahead (`readySheet`).
