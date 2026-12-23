---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/FoodFight.ts"
  - "Tests/Games/FoodFight.ts"
---

# Food Fight (45 s, `run`, its own lag rule)

- Runners move at 560 px/s and never dash or bump: right click throws a pie every 0.9 s the way its runner last moved (over its last 5 px, toward the middle before the first step), stunned or not, at 1050 px/s from the runner's edge, 680 px at most. Where it ends against a table is settled at the throw, so a pie in the view is one entry that never changes. Your own page shows dots to where your pie would end, gold past 450 px.
- 6 or 8 tables of 250 by 80 px, either way round, solid for runners and pies, each with its twin across the middle so both halves are alike: 120 px from each other, 90 px from the walls and every start spot. A pie is thin enough (12 px) to skim along the table its thrower leans on.
- Lag: a throw counts from when its thrower clicked, their lag beyond the host's earlier, 100 ms at most. A pie hits the first rival whose middle comes within 34 px, swept between ticks and judged where that rival saw it, their lag beyond the host's ago, 100 ms at most. Your own pie leaves your hand and a pie splashes on you before the host answers.
- A hit is 1 point, 2 once the pie flew 450 px. The victim is stunned 0.7 s and safe under a shield until 2 s after the hit; a pie that meets someone safe splats for nothing.
- A cream cake is served after 6 s and then every 9 s, unless one still stands there, on the best of 8 free spots far from whoever leads. The first to touch it by their own clock carries it over their head, and their next throw is the cake: everyone but its thrower within 130 px of where it lands or hits takes a pie, 1 point each, tables or not.
- Away players neither hit nor get hit. Ranked by points; the most pies taken, 3 at least, feed Pie Magnet.
- The place: a school canteen at lunch, a dim chequered floor under window light, tables laid with trays, and along the kitchen wall the serving counter with steaming pans, a notice board, a vending machine and swing doors. Splats lie in their thrower's colour for 8 s, and a victim wears cream for 2 s.
