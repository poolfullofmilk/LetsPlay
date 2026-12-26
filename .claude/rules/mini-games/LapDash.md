---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/LapDash.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/LapDash.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/LapDashWilds.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/RaceTrack.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/RaceLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/RaceSights.ts"
  - "Tests/Games/LapDash.ts"
---

# Lap Dash (50 s, `run`, levelled)

- One of five racetracks by lot: a forest circuit, a harbour street race at night, a desert canyon, a snowy mountain pass with hairpins or a candy circuit in the shape of a wrapped sweet, the road 168 px wide and a lap 4400 to 5140 px. Barriers slide a runner along them; steered straight into one it stands until the mouse moves.
- Runners always move along their heading (`steer`), 5 rad/s at most toward the mouse, at 560 px/s. Half a second within 180 px behind someone gives a slipstream of 640 px/s, held 0.9 s. A pad gives 760 px/s for 0.6 s, longer further back, up to 1.7 s from 1600 px behind the leader.
- A box gives one item and is back after 2 s: oil, a shield or seldom a turbo for the leader, anything for the others, turbo, magnet and storm likelier the further back (`rollItem`). Right click uses it: a turbo (860 px/s for 1.1 s), a shield (stops one slick, bubble, rocket or lightning, 8 s), oil (lands 50 px behind, slippery after 150 ms, for its owner after 1 s, gone after 10 s) or a bubble: it rolls ahead along the road at 1100 px/s for 1.4 s, as far from its middle as its owner was (`bubbleAt`), and holds the first rival it meets at 380 px/s for 0.9 s, still steering.
- A magnet pulls you at 820 px/s to the next one ahead, 0.8 to 2.2 s, and hurts nobody. A rocket rolls along the road at 1100 px/s after the next one ahead and spins them, not before 0.9 s after its start, so it is seen coming. A storm hangs a cloud over everyone ahead that strikes after 1 s: 400 px/s for 2 s, unless a shield is up at that moment, and a turbo or a magnet ends it. With nobody ahead all three stay in the hand.
- Oil spins a runner 0.8 s at 280 px/s, never to a stop, and neither oil, a rocket nor a bubble slows anyone again within 1 s. A touch only nudges both sideways, 60 px apart, and nobody is stunned: ramming once won the whole race.
- Progress is the distance along the road's middle, driving back unwinds it and a jump over 200 px adds nothing. The pill shows the place and the laps (`1st · 2.4`), the place alone from 9 players. Away runners make none.
- Ranked by distance (`2.4 Laps`); the most rivals spun by your own oil feed Slick Operator. A lucky star lies on the road away from boxes and boosters. Raced by bots, whoever led after 10 s won 20% with 6 players (40 races) and 47% with 2 (64 races), 29% and 64% before magnet, rocket and storm; 10 players were not measured since. No item takes the last lead more often than the shield (28%) and the oil (25%), the storm never did.
- The places, seen from above, each with its own stand of little people, pits and barriers: the forest is the Ardennes in October (mill, brook, castle ruin in fog), the harbour Monaco at night (yachts at their piers, casino, tunnel), the canyon Utah at noon (buttes, gorge, a petrol station with a giant boot, vultures), the pass runs on stone arches past a frozen fall and a monastery, the sweet track has a chocolate lake with a paddle steamer. `Toy/RaceTrack.ts` lays road, kerbs and land of any `Lane` and prints `paintTarmac` on it, so road, kerbs, pads and grid are the painter's own to the pixel; `Places/LapDash.ts` and `LapDashWilds.ts` hold one `Look` a track. Land rises only from 16 px beside the road, and a tree whose crown would cover it is left out (`isFree`). What moves beside a track (`life`) goes through `inWeather`; boxes, slicks and runners are drawn over it by daylight. Without WebGL2 each track is still painted.
