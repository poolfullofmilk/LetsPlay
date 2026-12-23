---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/PairUp.ts"
  - "Tests/Games/PairUp.ts"
---

# Pair Up (60 s, `point`)

- One shared face-down deck, bigger for more players; each face is a player shape, solid or outline, on two cards, in the view only while its card is up.
- A click by seen time turns a free card up for everyone; everyone holds two up at most, and a card someone holds cannot be taken. Two clicks on one card go to the first to arrive. A pair scores 1, two faces that differ turn back after 900 ms, and a first card left alone after 3 s, so nobody blocks one.
- An Away or gone player's cards turn back at once. A deck cleared with 5 s or more left deals afresh, announced; with less the game ends there.
- Ranked by pairs; the longest run of 2 pairs or more with no miss feeds Card Shark.
- The place: a card table in a cosy room; taken places stay pressed into the cloth.
