---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/DrawAndGuess.ts"
  - "Tests/Games/DrawAndGuess.ts"
---

# Draw and Guess (10 rounds at most, `point`)

- Everyone draws twice, three times with 2 players, in an order from the seed: alone with up to 4 players, two side by side with the same word from 5. An artist who is Away or gone is skipped, and a round whose artists all left ends at once.
- Each round has a kind of its own (animals, food, outside, travel, places, things, signs), and its word and the three others come from that kind, and a drawn word never comes again. `Drawings.ts` holds all 63 words with a drawing each, and the outlines and ink Sketch It draws with too.
- An artist has 15 s: a click on their own board puts the chalk down, the next lifts it 80 ms later at least, Clear wipes everything, and the chalk lasts 400 spots of 16 px. Their own page shows the line at the click (`ownStrokes`), the others get it live in chunks of 10 spots (`inkOf`), so a change stays under 200 bytes.
- The others see four words and click one, once, for good. The round ends as everyone present guessed or 150 ms past the 15 s. Right guesses score 3, 2, then 1 each by the time they were seen; an artist who drew something scores one for every right guess, 3 at most.
- The word is in the artists' `secret` alone until the reveal (4 s) shows it with who picked what; before it the view says only who guessed, and `secret` your own guess.
- The bot draws the word's drawing, and guesses 5 to 12 s in by how alike the ink and each word's drawing are (`likeness`), any word at all one time in four.
- Ranked by points; the quickest right guess feeds Crystal Ball. Hidden pointers, and no lucky stars, since an artist has no hand free. The place: a classroom in the afternoon sun with green chalkboards, drawings on the wall, a ticking clock, books with an apple and a globe.
