---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/DrawAndGuess.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/DrawAndGuess.ts"
  - "Tests/Games/DrawAndGuess.ts"
---

# Draw and Guess (10 rounds at most, `point`)

- Everyone draws twice, three times with 2 players, in an order from the seed: alone with up to 4 players, two side by side with the same word from 5. An artist who is Away or gone is skipped, and a round whose artists all left ends at once.
- Each round has a kind of its own (ten: animals, food, outside, travel, places, things, signs, home, body, fun), and its word and the three others come from that kind, and a drawn word never comes again. `Drawings.ts` holds 63 words with a drawing each, and the outlines and ink Sketch It draws with too, and `pictured` adds 64 of `Pictures.ts`, whose lines need half the chalk at most and 13.5 s of a bot.
- An artist has 15 s: a click on their own board puts the chalk down, the next lifts it 80 ms later at least, Clear wipes everything, and the chalk lasts 400 spots of 16 px. Their own page keeps its own line from the click on (`ownStrokes`), the others get it live in chunks of 10 spots (`inkOf`), so a change stays under 200 bytes, and see it grow evenly (`growing`). The lift keeps its exact spot (`finish`), so a ring can close.
- `drawChalk` in `Drawings.ts` draws the chalk of this game and of Sketch It: a curve through the middles between softened spots, a finished ring closed, two sheets of grain a colour that lie still on the board, matte. The curve near its end holds still as spots are added. `curveOf` with a second number rounds the sharp knots of a ready drawing.
- The others see four words and click one, once, for good. The round ends as everyone present guessed or 150 ms past the 15 s. Right guesses score 3, 2, then 1 each by the time they were seen; an artist who drew something scores one for every right guess, 3 at most.
- The word is in the artists' `secret` alone until the reveal (4 s) shows it with who picked what; before it the view says only who guessed, and `secret` your own guess.
- The bot draws the word's drawing, and guesses 5 to 12 s in by how alike the ink and each word's drawing are (`likeness`), any word at all one time in four.
- Ranked by points; the quickest right guess feeds Crystal Ball. Hidden pointers, and no lucky stars, since an artist has no hand free.
- The place (`Toy/Places/DrawAndGuess.ts`, models in `Toy/ClassRoom.ts`): a classroom in the low sun of a September afternoon, a layer for one board and one for two. A skeleton with cap and scarf points at the board (small on the desk beside two boards), the hamster runs while somebody draws and sits up for the reveal, the volcano of paste smokes, and a paper plane sails over the board after each round. The slates with the words are kept toys on the same boxes. Without WebGL2 the painted classroom stays.
