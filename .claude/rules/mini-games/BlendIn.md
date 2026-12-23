---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BlendIn.ts"
  - "Tests/Games/BlendIn.ts"
---

# Blend In (60 s, `run`, levelled)

- Everyone is a plain grey disc among look-alike bots (12 plus 3 a player, 36 at most), every marker and name hidden; only your own page rings yours.
- Each bot walks from the seed and the clock alone (`botAt`) at 220 px/s, the runners' own pace, so nobody outruns the crowd.
- 3 lit stars stand on 8 pedestals; the nearest runner in reach of a lit one takes it, and another lights a second later, announced. Bots take nothing.
- A dash tackles what its path first touches: a rival earns you 2 points and is stunned 1.2 s, shown as themselves 2.5 s and safe from tackles 6 s; a bot costs you 1 point, never below 0, a 1 s stun and 3 s shown as yourself. Each dash is judged once, a rival before a bot; two who tackle each other in one tick both score; bots are judged where the dasher's page drew them.
- Away players take nothing and cannot be tackled. Ranked by points; the most catches feed Sherlock.
- The place: a cobbled town square at evening with stalls and a fountain; every walker wears the same grey hat, so nothing tells a player from a bot.
