---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/PairUp.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/PairUp.ts"
  - "Tests/Games/PairUp.ts"
---

# Pair Up (60 s, `point`)

- One shared face-down deck, bigger for more players; each face is one of the 144 pictures of `Pictures.ts`, on two cards. The view holds which pictures the deck has (`faces`, so that a page builds them ahead), and where one lies only while its card is up.
- A click by seen time turns a free card up for everyone; everyone holds two up at most, and a card someone holds cannot be taken. Two clicks on one card go to the first to arrive. A pair scores 1, two faces that differ turn back after 900 ms, and a first card left alone after 3 s, so nobody blocks one. With one pair left a bot leaves the second card to whoever holds the first, else they block each other to the end.
- An Away or gone player's cards turn back at once. A deck cleared with 5 s or more left deals afresh, announced; with less the game ends there.
- Ranked by pairs; the longest run of 2 pairs or more with no miss feeds Card Shark.
- The place (`Toy/Places/PairUp.ts`, models in `Toy/Saloon.ts`): the card table of a night express in winter, as wide as the deck needs (`tableOf`, the painted one too), firs, poles and a lit station run past the window. Back and fronts are kept toys built on one sheet, the pictures lie on them puffed (`puffedToy`); taken places stay pressed into the cloth.
