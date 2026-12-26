---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MusicalChairs.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/MusicalChairs.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Ballroom.ts"
  - "Tests/Games/MusicalChairs.ts"
---

# Musical Chairs (45 s, `run`)

- The music stops after a hidden 3 to 6 s and chairs appear, one for all but a quarter of the players still in, rounded up, one at least (`outOf`). The stop is announced, and the pill reads `Grab a chair`, so a muted player plays the same.
- A chair lands anywhere 200 px from other chairs and 160 px from every runner still in (`chairClear`, 200 tries, then the last), clear of the top pill and the score pills.
- The first to touch a free chair by seen time sits, frozen on it. A free chair holds a runner that touches it (`holds`), so nobody slides over and back, and it stays open only while a slower player could have touched it sooner (`openFor`, 100 ms at most), the earliest touch sitting.
- Once every chair is taken, or 5 s after the stop, the rest are out and run on as ghosts, and 1.5 s later the music starts again. The last one left wins the round and everyone is back while time allows: a set needs 3 s of music and 2 s to sit before 45 s, and a set still open at 45 s is judged then. Away players get no chair.
- Going out scores the rivals already out that round, the winner scores everyone else, and whoever is still in at the end the rivals out so far; ranked by the sum. Quick Sit: the fastest seat, lag taken off.
- The place: a ballroom with a gramophone, its light swaying with the music and dimming at the stop. The chairs pop up, and the ring round a taken one turns the colour of whoever sits, its cushion a deep tone of it, or the sitter melted into the cushion. Whoever goes out leaves a puff of dust where they stood (`gone`), as their pointer leaps away in the same picture.
