---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CaveFlight.ts"
  - "Tests/Games/CaveFlight.ts"
---

# Cave Flight (3 rounds of 16 s at most, `point`)

- Everyone flies right through the same cave, 380 px/s rising to 636. A left click flaps 80 px up in 0.26 s, the next 100 ms later at least, and every page places each flyer from their last six flaps (`heightAt`).
- The cave comes whole from the seed in the view (`caveOf`): bends, spikes and pillars round a line always left free. Its first 900 px are open, then it narrows from 500 to 300 px and the gap at a pillar from 300 to 148; every round starts harder and has its own rock (slate, earth, ice).
- A flap counts by seen time and a crash is judged 150 ms late; your own page shows your flaps and your crash at once. Flyers pass through each other, and rivals show where they were 220 to 540 ms ago. Hidden pointers.
- Whoever touches rock is out, and each rival still in scores a point for it. Rivals show 220 ms late or more while your own crash shows at once, so crashes closer than that tie the round (`togetherFor`), or the winner would read as the first to crash. Away goes out silently.
- Ranked by rivals outlasted; the most flaps feed Hummingbird.
- The place: layered rock with glowing crystals, a tone of its own each round.
