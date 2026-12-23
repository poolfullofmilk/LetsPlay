---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/LapDash.ts"
  - "Tests/Games/LapDash.ts"
---

# Lap Dash (50 s, `run`, levelled)

- One of five racetracks by lot: a forest circuit, a harbour street race at night, a desert canyon, a snowy mountain pass with hairpins or a candy circuit in the shape of a wrapped sweet, the road 168 px wide and a lap 4400 to 5140 px. Barriers slide a runner along them; steered straight into one it stands until the mouse moves.
- Runners always move along their heading (`steer`), 5 rad/s at most toward the mouse, at 560 px/s. Half a second within 180 px behind someone gives a slipstream of 640 px/s, held 0.9 s. A pad gives 760 px/s for 0.6 s, longer further back, up to 1.7 s from 1600 px behind the leader.
- A box gives one item and is back after 2 s, a turbo likelier the further back you are. Right click uses it: a turbo (860 px/s for 1.1 s), a shield (stops one slick or bubble, 8 s), oil (lands 50 px behind, slippery after 150 ms, for its owner after 1 s, gone after 10 s) or a bubble, never given to the leader: it rolls ahead along the road at 1100 px/s for 1.4 s, as far from its middle as its owner was (`bubbleAt`), and holds the first rival it meets at 380 px/s for 0.9 s, still steering.
- Oil spins a runner 0.8 s at 280 px/s, never to a stop, and neither oil nor a bubble slows anyone again within 1 s. A touch only nudges both sideways, 60 px apart, and nobody is stunned: ramming once won the whole race.
- Progress is the distance along the road's middle, driving back unwinds it and a jump over 200 px adds nothing. The pill shows the place and the laps (`1st · 2.4`), the place alone from 9 players. Away runners make none.
- Ranked by distance (`2.4 Laps`); the most rivals spun by your own oil feed Slick Operator. Over 100 raced by bots each, whoever led after 10 s won 27% with 6 players, 17% with 10 and 68% with 2 (29%, 25% and 64% before the bubble, the 10 over 60 races).
- The place: tarmac with skid marks, kerbs, tyre stacks and a grandstand, each track in its own surroundings.
