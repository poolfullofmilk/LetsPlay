---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/WindShot.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/WindShot.ts"
  - "Tests/Games/WindShot.ts"
---

# Wind Shot (10 arrows, `point`)

- One arrow each in 7 s, all at once. It lands at the crosshair plus the wind, 32 px for each 1 of wind, which is one ring of a big or middle sized target.
- The wind is 1 to 7 from either side, shown by a sign, a sock and gusts. The crosshair sways 42 px sideways and 30 px up and down by the clock.
- In rounds 4, 6, 8 and 10 the wind turns once, 2.2 to 3.8 s in, by 3 at least and never in the last 2 s. A sudden turn annoyed the owner's friends, so nothing of it comes unannounced: from the first moment a small board under the sign shows the wind to come with a ring that runs down, a second before a whistle sounds and flags, sock, clouds, grass and gusts swing over (`swungAt`), and the number runs to its new value in 0.5 s (`windAt`), as it does to the next round's wind just before that begins (`signAt`). A shot counts with the number shown at its click.
- 16 targets (`kinds`), none twice in a game, each placed and paced by the seed. Rounds 1 to 3 are calm: a big target, nine shields, apples on straw men, a small one on a hill, two going up and down on a scale. Rounds 4 to 7 move: gliding, lifted, swinging, turning round, a boar behind bushes, two rows of ducks. Rounds 8 to 10 are wild: a wheel of plates, balloons, a hot air balloon flying off, targets popping up behind bales, pumpkins tossed over.
- Rings pay 10 down to 1, or 10, 8, 6, 4 and 2 on a smaller target. Anything else pays the number on it.
- Where everything is comes from one function of the time (`partsAt`), front to back, so a bush or bale in front takes the arrow. What counts is the crosshair, wind and target at the click by seen time (`shotOf`). Your page flies your arrow at your click.
- Shots stay out of the view until everyone present shot or time is up, only who shot shows. Then the arrows stick out with their owner's shape, what was shot in the air bursts, and cards show best first, 3 s. The next round lies in the view as `next` then, so its stand is laid behind the cards.
- Pointers are hidden. Ranked by points; the most tens, 1 at least, feed Robin Hood.
- The place: a tournament meadow below a castle with storks on its tower, striped tents, a royal box, a wooden knight that turns, flags and a flying hat that go with the real wind, and villagers behind a rope.
