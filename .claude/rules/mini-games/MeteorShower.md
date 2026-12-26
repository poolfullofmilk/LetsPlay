---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MeteorShower.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/MeteorShower.ts"
  - "Tests/Games/MeteorShower.ts"
---

# Meteor Shower (40 s, `run`)

- Each meteor shows its shadow 0.9 s before it lands (1.24 s for the big fifth), 31% shorter by the end; a present runner within its radius plus their own 16 px is hit, stunned 0.8 s, then safe 1.5 s under a shield.
- A star falls every 5.5 to 7.5 s, far from everyone, and waits 5 s. The first to touch it (30 px) holds a shield until it takes one hit, with 0.9 s to get away after.
- The rate ramps from 3.5 to 9.2 a second over the game with 2 players, each present player over 2 adding a twelfth. 68% aim at a random present runner (`aimShare`), the rest at the best of 6 spots away from falling meteors; each is announced and lands between the top bar and the pills (a wall above the pills, so nobody hides under them), the last 100 ms before the end at least.
- Runners are judged at impact where they saw it, 100 ms at most. Ranked by fewest hits, which feeds Untouchable among players never Away.
- The place (`Toy/Places/MeteorShower.ts`, models in `Toy/MoonHome.ts`): a dark moon under a ringed planet, a station with tunnels and a glass garden at the left, a garage and a crashed rocket somebody lives in at the right. Ground, west and east are three layers, so fresh holes lie on the ground and behind the houses. Without WebGL2 the painted plain shows.
- Rocks burn down into their red shadow and leave craters that cool for 5 s, kept by each page, so a late joiner misses the older ones. Only fresh craters are dark and glow, the old ones are shallow and pale: a fresh one tells where a rock fell.
