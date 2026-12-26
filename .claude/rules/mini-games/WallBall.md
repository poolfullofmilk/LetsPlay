---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/WallBall.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/WallBall.ts"
  - "Tests/Games/WallBall.ts"
---

# Wall Ball (60 s at most, `point`)

- A polygon with a side for every player (a square for two, the other sides plain walls). Each guards a side with a paddle centred where their pointer meets it, shrinking from 17% of the side each way to 9% between 15 s and 50 s, so long rallies end (`shareAt`, from `goAt`, so every page draws the size the host judges). Every pointer is hidden.
- Balls launch from the middle at a guarded side, 1 s and 10 s after Go, then at 20 s with 4 players or more still in and 30 s with 7 or more. Each lies there for a second first, pulled back against its way inside a ring that runs down (`toldAhead`), the extra ones with a whistle. They fly straight at 430 px/s and mirroring off plain walls as legs every page draws alike (`ballAt`).
- A ball bounces the moment it touches (the owner's rule): every page works the bounce or the goal out at once from the paddle it sees (`seeBall`, a rival's paddle with half its reach to spare, since it is seen late), and the host judges it where the defender had it, 150 ms at most. A paddle counts as everywhere it swept in the last 100 ms (`sweepFor`), on the host and the page alike, since a fast flick once passed over the ball between two frames and missed. A wrong guess glides onto the host's word. A save speeds it 5% (820 px/s at most) and turns it toward the paddle end it hit, never flatter than 0.26 rad to the side; a goal costs one of 3 lives, and a new ball launches 1 s later toward another side. At 0 the goal is boarded up, as is an Away or gone player's. Balls pass through each other.
- Ends 1 s after one player or nobody is left, or at 60 s. Ranked by lives among those still in, then by when the others went out; the most saves feed Brick Wall.
- The place: the Colosseum at noon seen from above. The field is a floor of blue mosaic stones with four faint dolphins (three at 3 sides) printed into the stones (`toys.print`), its shape and lines the same with 3 to 10 sides, and the sand between it and the round stands takes what fits (a chariot, gladiators, jars, a spina). The crowd waves cloths round the ring after a goal. Without WebGL2 it is still the painted hall with camera flashes. Each side is a goal with its line in its player's colour and a net behind that bulges where a ball goes in. The ball rolls, throws a shadow and squashes as it bounces, and the paddle gives a little.
