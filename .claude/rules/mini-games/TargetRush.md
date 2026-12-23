---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/TargetRush.ts"
---

# Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% over 2.6 s, then vanish: big 1 point, medium 2, small 3, a drifting gold one 5; bombs cost 3.
- Three hits in a row double the next; a miss (a click on nothing, on a bomb or where a target already shrank away) breaks the streak and locks clicks 250 ms, so spamming loses.
- About 0.8 spawns a second per present player (10% bombs, 5% gold), announced, each on the best of 16 random spots by distance to every pointer and target, so camping the middle fails, and above the score pills.
- The first click wins a target by seen time: it stays claimable only while a slower player could still have seen it sooner (`openFor`: their extra lag plus 50 ms, 150 ms at most, none when nobody is slower), and the earliest reaction wins. A won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss.
- Ranked by points. Sharpshooter: the best accuracy over hits and misses, 5 clicks at least, a tie to more clicks.
- The place: a fairground at night; targets are glossy balloons, a deeper blue paying more and gold shining, and bombs are red with a skull and a fuse that burns down with their life.
