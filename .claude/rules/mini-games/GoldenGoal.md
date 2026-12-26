---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/GoldenGoal.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/GoldenGoal.ts"
  - "Tests/Games/GoldenGoal.ts"
---

# Golden Goal (6 rounds of 14 s, `run`, levelled)

- Every round draws two fresh teams from everyone present, as even as the count allows (`drawTeams`): with three everyone is alone twice, with four everyone plays with everyone. With an odd count the smaller team's own goal shrinks by the ratio of the sizes, and whoever was in the smaller team least is in it next. Blue guards the left goal, Amber the right, a disc in the team's colour under every runner, Amber's edge broken, and that disc (28 px) is what touches the ball.
- Runners move as usual and may step 28 px over the lines, so they always get behind the ball. Rivals bump and a dash shoves a rival at 1400 px/s, teammates pass through each other. Names are off while the ball rolls, since they would hide it.
- The ball (radius 24) loses 63% of its speed a second and a side gives back 80%. A touch kicks it along the line between you, 30% faster than you run and leaning the way you go, a dash shoots at 1750 px/s, and it springs off someone standing still at 30%. All who touch it kick at once, so no team comes first, and a ball squeezed between two or against a line pops out by the nearest free way. The corners are cut off at 45 degrees, so it never sticks.
- The view holds one leg of each ball (from, speed, when) that changes only on a touch, every bounce after it worked out alike on every page (`ballAt`). The host rolls the ball as late as the levelled runners, so a block counts where its player saw it. A kick takes your speed over the last 40 ms (`paceWindow`), so a quick start counts in full. Your own page kicks at once (`seeBall`), draws the ball as late as the rival beside it and catches up at double speed once you are the nearest (`catchesUp`), so their kicks show as they touch it, and glides out what is left of a wrong guess.
- From 8 players a second ball drops on the spot 3 s into every round (`twoFrom`, `secondAfter`). Each ball has its own leg, last touch, goal and new ball under the same rules, and the two roll past each other.
- A goal, all of the ball over the line, pays everyone in the team 1 and the last of them to touch it 1 more; in the last 5 s of a round goals are golden and count double, told and on the scoreboard too. A new ball drops on the spot 1.5 s later inside a ring that runs down, and nobody is moved. A round's result shows 1.5 s, then new teams stand on an arc equally far from the ball for 3 2 1 Go.
- Away players are left out of every draw, the first too. Ranked by points. Golden Boot: the most goals scored yourself. A lucky star lies on the pitch below or beside the big words.
- The place: a pitch on a raft in the harbour of a fishing village on stilts at night, under four floodlights, mown stripes and white lines exactly where the ball bounces, nets that bulge at a goal. Long-tail boats and bamboo rafts are the stands, whose people swing their team's scarves higher after a goal, and a boy in a tub nets lost balls. What shimmers on the water (the moon, the lanterns) is drawn every frame (`drawShimmer`) and only under a light that is there. Without WebGL2 it is still the painted village pitch.
