---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CaveFlight.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/CaveFlight.ts"
  - "Tests/Games/CaveFlight.ts"
---

# Cave Flight (4 rounds of 16 s at most, `point`)

- Everyone flies right through the same cave, 380 px/s rising to 636. A left click flaps 80 px up in 0.26 s, the next 100 ms later at least, and every page places each flyer from their last six flaps (`heightAt`).
- The cave comes whole from the seed in the view (`caveOf`): bends, spikes and pillars round a line always left free. Its first 900 px are open, then it narrows from 500 to 300 px and the gap at a pillar from 300 to 148; every round starts harder and has its own rock (slate, earth, ice, basalt).
- A flap counts by seen time and a crash is judged 150 ms late; your own page shows your flaps and your crash at once. Flyers pass through each other, rivals are faint until you are out and show where they were 220 to 540 ms ago. Hidden pointers.
- Whoever touches rock is out, and each rival still in scores a point for it. Rivals show 220 ms late or more while your own crash shows at once, so crashes closer than that tie the round (`togetherFor`), or the winner would read as the first to crash. Away goes out silently.
- Ranked by rivals outlasted; the most flaps feed Hummingbird.
- The place (`Toy/Places/CaveFlight.ts`, rock, crystals and finds in `Toy/CaveLand.ts`), one a round: an amethyst mine with a lantern cart, the earth under a meadow with a badger's parlour, an ice cave with a frozen knight, basalt with veins and pools of lava, nothing standing in the gap that is not rock. What lies in the rock comes in small scenes (`scenes`), eight a cave: the lower side starts four further on, so no scene stands twice on one screen. Nothing hangs in the air you fly through that could be taken for a rock or a coin. Rock, middle ground and far wall slide by as kept pieces, cut to their box and `lowered`, or they meet in a seam. The pale line runs exactly on `edgesAt`.
- The view carries the `next` cave too, so its pieces are laid ahead while the round before is still flown. The countdown draws one puff of dust off the board, because the first puff takes 35 ms to make and stopped the page at the first crash. Without WebGL2 it is the layered rock of before.
