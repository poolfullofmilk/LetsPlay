---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TargetRush.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/TargetRush.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Funfair.ts"
---

# Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% over 2.6 s, then vanish: big 1 point, medium 2, small 3, a drifting gold one 5; bombs cost 3.
- Three hits in a row double the next; a miss (a click on nothing, on a bomb or where a target already shrank away) breaks the streak and locks clicks 250 ms, so spamming loses.
- About 0.8 spawns a second per present player (10% bombs, 5% gold), announced, each on the best of 16 random spots by distance to every pointer and target, so camping the middle fails, and above the score pills.
- The first click wins a target by seen time: it stays claimable only while a slower player could still have seen it sooner (`openFor`: their extra lag plus 50 ms, 150 ms at most, none when nobody is slower), and the earliest reaction wins. A won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss.
- Ranked by points. Sharpshooter: the best accuracy over hits and misses, 5 clicks at least, a tie to more clicks.
- Targets are glossy balloons, a deeper blue paying more and gold shining, and bombs are red with a skull and a fuse that burns down with their life. A hit one tears into shreds of its own rubber while its string falls, a bomb goes up in a flash and smoke (`popToy`), and the middle stays open for the points.
- A target grows in and shrinks away over 0.15 s in the drawing only, the rules know its full size. The burst comes with the first claim, the points once the judge is sure.
- The place (`Toy/Places/TargetRush.ts`, models in `Toy/Funfair.ts`): a funfair at night round wet cobbles, with a ghost train in a goblin's mouth, a big wheel, a coaster before the low moon and a duck stall. No balloon, blue ball or red ball stands in it. Without WebGL2 it is still the painted fair.
