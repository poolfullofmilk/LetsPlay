---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BeatDrop.ts"
  - "Tests/Games/BeatDrop.ts"
---

# Beat Drop (46 to 51 s, `point`)

- Notes roll along one lane into one ring over four beats, at 120 to 130 beats a minute; click as each meets the ring, anywhere on the board. Five pads once stood there, and friends thought only the one above them was theirs.
- The song comes from the seed: a bar of drums, then three parts of eight bars (on the beat, then some off it), about 75 notes, never two within a beat. Its drums, bass and tune go out 300 ms ahead with `at`, and the party's own loop rests.
- Within 75 ms is Perfect for 2 points, within 150 ms Good for 1, doubled from 10 hits in a row. A missed note ends the run, and a click off every note ends it and costs a point, never below 0. Clicks count by seen time and misses are judged 150 ms late; Away neither misses nor scores. Hidden pointers.
- Ranked by points; the longest run, 5 at least, feeds Metronome.
- The place: a concert hall whose speakers and lights pump with the song.
