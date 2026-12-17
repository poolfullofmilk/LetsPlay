# The Mini Games

What each one does, as built. Shared words (view, level, panels, Fair Play, The Bot) are explained in `Games.md`; read there A Mini Game and Drawing, then only the section you touch.

A new mini game is like no other: King of the Hill and Steady Hand both hold a zone, and no third may. Words used below:

- **Announced**: it reaches the view 150 ms before it shows (`lead`; 200 ms for Cash Out's rounds and crash, Quick Draw's green and tricks, and Blind Stop's start), its sound timed with `at`, so every page shows and hears it at the host's moment, the host wins no race by seeing it first, and nothing in the view gives it away sooner.
- **By seen time**: a click counts at its arrival minus that player's lag, 150 ms at most. A click from before its round or field began counts for nothing, and the host waits 150 ms past each deadline for clicks still on their way.
- **Where they saw it**: judged that player's trip ago (`behindHost`), called their lag beyond the host's below, capped as each game says. The host's own page has a trip too.
- **Bumps**: Fair Play's rule.
- **Hidden pointers**: every pointer is hidden, yours drawn by the game alone, so nobody follows a rival.
- **A modified client's limit**: what a view or the dots must carry for drawing (others' pointers, Cup Shuffle's final cup, Blend In's players) a modified client can read, the same limit as aiming.
- **Rounds** show `Round 3 of 8` under the top bar in place of a timer pill (Sketch It and Pipe Rush show both, since each round has its own time), and a round's result or reveal shows 1.5 s. An Away player never holds a round up.

## Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% over 2.6 s, then vanish: big 1 point, medium 2, small 3, a drifting gold one 5; bombs cost 3.
- Three hits in a row double the next; a miss (a click on nothing, on a bomb or where a target already shrank away) breaks the streak and locks clicks 250 ms, so spamming loses.
- About 0.8 spawns a second per present player (10% bombs, 5% gold), announced, each on the best of 16 random spots by distance to every pointer and target, so camping the middle fails, and above the score pills.
- The first click wins a target by seen time: it stays claimable only while a slower player could still have seen it sooner (`openFor`: their extra lag plus 50 ms, 150 ms at most, none when nobody is slower), and the earliest reaction wins. A won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss.
- Ranked by points. Sharpshooter: the best accuracy over hits and misses, 5 clicks at least, a tie to more clicks.
- The place: a fairground at night; targets are glossy balloons, a deeper blue paying more and gold shining, and bombs are red with a skull and a fuse that burns down with their life.

## Cursor Tag (60 s, `run`)

- One It, two from 6 players. A touch passes It to the nearest runner in reach; an It who leaves or goes Away passes it to the nearest present runner.
- It runs 15% faster, plus 5% for every 10 s the same player stays It (25% at most); a new It is frozen 1 s, and there is no tag back on your tagger for 2 s.
- 4 to 7 solid pillars, 110 px at least from each other and every edge so two runners pass side by side, clear of every start spot.
- Contacts are judged where It saw them, 100 ms at most. Ranked by least time as It, which feeds Slippery.
- The place: a city park at dusk with gravel walks, benches and a duck pond; every pillar is a tree from above whose crown is exactly its circle.

## Maze Race (90 s at most, `run`, levelled)

- One maze for everyone, checked solvable for the runner's size: 21 by 12 cells, every corridor 62 px. Each third is carved afresh, its door and the way out on the row farthest from where that third is entered, so the way is long; 2 forks, one short and narrow, one long and wide.
- The middle third is dark (the owner's rule): only a circle of 150 px round your own runner shows its walls (`sight`), the lights on again once you finish or while you watch. 3 to 5 red orbs roll through it and glow in the dark (`placeOrbs`): each rolls from a dead end of two cells or more along up to three cells of the way and back at about 200 px/s, so there is always a moment to pass, never near where a sent back runner lands.
- 7 to 10 bars sweep straight corridors of the last third, and a maze without room for 7 bars and 3 orbs is built again. An undrawn fence keeps runners from running beneath the maze, above the score pills.
- Touching a wall stuns 0.5 s, with 0.3 s of grace after to step away; a bar or an orb stuns 0.5 s, then sends you back to the last of 3 checkpoints, so each third after the first has something that does. Runners are ghosts to each other.
- The first finish cuts the time left to 20 s at most; the race ends when everyone present finished, or at 90 s.
- Ranked by finish time, then by progress; the pill shows `2 of 3`, then the time. Finish times feed Speedrunner.
- The place: an ancient labyrinth of worn flagstones; its deadly walls glow like embers, its orbs are fireballs and a stone gate is the finish.

## King of the Hill (45 s, `run`, levelled)

- A hill wanders the whole board on a fresh path of two waves each way, paced by a third (`wanderOf`, `rush`), so it rushes and lingers, but a runner's 900 px/s always catches it; every page places it from a few numbers in the view. Two hills from 6 players, mirrored, never overlapping.
- It shrinks from radius 180 to 90 and gives 3 points a second, split evenly among the runners inside.
- Bumps; with no steering a shove carries its full 750 px, off any hill. A shove feeds Bulldozer only when it moves a rival out of a hill, once per dash.
- Ranked by the points shown (rounded down), so an equal number is a tie.
- The place: an evening highland meadow with stone walls, sheep and pines; the hill is a terraced mound with a light blue rim exactly where it counts, its flag in the colour of whoever holds it alone.

## Paint Grab (45 s, `run`, levelled)

- Your runner paints the cells it covers in your colour, over others' too; fresh paint stays wet 1.5 s and nobody paints over it then, so flipping one cell back and forth wins nothing.
- Every 10 s a bucket drops far from the leader's paint; the nearest runner touching it takes a 5 x 5 splash (wet cells stay).
- A live share bar on top. Ranked by cells; no award.
- The place: an artist's loft; wet paint stands glossy on a canvas sheet and dries matte, and buckets are pails inside taped squares that splash when grabbed.

## Cash Out (10 rounds, `point`)

- A pot grows from 100 about 1.28 times a second (e^0.25). Click to bank it and leave the round; at a hidden moment it crashes and everyone still in gets 0.
- No crash in the first 2 s, then a chance that grows each moment (`crashAfter`), and at the 1000 ceiling at the latest: about a fifth crash under 300 and 4 in 10 under 400. Banking around 500 pays best on average.
- Rounds and crashes are announced, so every page starts together and stops exactly at the crash; a modified client learns a crash 200 ms early, about what the 150 ms grace gives.
- The last to bank before the crash gets +50% on that bank. A round ends early once everyone banked, unless the crash already showed. Banks count by seen time.
- Points only, no money theme. Ranked by the total; the biggest single bank feeds Daredevil.
- The place: a rocket climbing past its launch tower's marks; the pot stands on a bulb-lit display, whoever banks hangs by parachute at their amount and the crash blows the rocket apart.

## Meteor Shower (45 s, `run`)

- Each meteor shows its shadow 0.95 s before it lands (1.3 s for the big fifth), 28% shorter by the end; a present runner within its radius plus their own 16 px is hit, stunned 0.8 s, then safe 1.5 s under a shield.
- A star falls every 5.5 to 7.5 s, far from everyone, and waits 5 s. The first to touch it (30 px) holds a shield until it takes one hit, with 0.9 s to get away after.
- The rate ramps from 2.6 to 7 a second over the game with 2 players, each present player over 2 adding a twelfth. 60% aim at a random present runner (`aimShare`), the rest at the best of 6 spots away from falling meteors; each is announced and lands between the top bar and the pills (a wall above the pills, so nobody hides under them), the last 100 ms before the end at least.
- Runners are judged at impact where they saw it, 100 ms at most. Ranked by fewest hits, which feeds Untouchable among players never Away.
- The place: a moonlike plain under a ringed planet; rocks burn down into their red shadow and leave craters that cool for 5 s, kept by each page, so a late joiner misses the older ones.

## Light Trails (3 rounds of 20 s at most, `run`, levelled)

- A grid of 20 px cells between the top bar and the pills, its edges one deadly rim.
- Your runner always moves at 480 px/s, turning toward your mouse at most 8 rad/s (`steer`): a U turn lands 120 px over, clear of your own trail, and your aim rides 160 px ahead, so the mouse only swings it round. Runners start evenly round the middle facing clockwise, so nobody starts toward a wall or a rival.
- The trail is a 20 px brush stepped every 10 px, a diagonal two cells thick, so no runner tucks into a notch and no speed, dash or late report leaves a gap.
- You are out on entering another's cell marked 100 ms ago or more (`forgiveFor`: two crossing at once both live, and a friend's lag fits inside), your own brushed over 600 ms ago (`ownFor`), coming within 2 px of the rim, or not moving 20 px in 1 s from Go (`stallFor`). Every runner is judged against the grid as the tick found it, then marked. The out leave ghosts; Away players are out at once, silently, and nobody outlasts them.
- A round ends with one player or nobody left, or at 20 s, and whenever runners go out everyone still in gets a point for each. Between rounds the grid clears, the result shows and runners snap home to count 3 2 1 Go together.
- Ranked by points; the longest trail in one round feeds Trailblazer.
- The place: a neon arena between two skylines; trails are glowing walls over exactly the cells that put you out, their owner's shape set along them.

## Sumo Ring (3 rounds of 25 s at most, `run`, levelled)

- A ring shrinks from radius 420 to 180 over a round; the starts stand evenly round it.
- Bumps, but a dash shoves at 1200 px/s here (`sumoShove`), carrying 300 px, so the middle holds while the ring is wider and a dash near the edge throws a rival out.
- A centre leaving the ring is out; your own stretch of the edge glows red as you near it. Rounds run as in Light Trails, a point for each rival you outlast; Away players are out at once.
- Ranked by points. Heavyweight: the most rivals out within 1 s of your last touch, a plain bump too.
- The place: a dojo with tatami, swinging lanterns and a kneeling crowd that cheers; a straw rope marks the ring's edge and the clay outside goes dark.

## Musical Chairs (45 s, `run`)

- The music stops after a hidden 3 to 6 s and chairs appear, one for all but a quarter of the players still in, rounded up, one at least (`outOf`). The stop is announced, and the pill reads `Grab a chair`, so a muted player plays the same.
- A chair lands anywhere 200 px from other chairs and 160 px from every runner still in (`chairClear`, 200 tries, then the last), clear of the top pill and the score pills.
- The first to touch a free chair by seen time sits, frozen on it. A free chair holds a runner that touches it (`holds`), so nobody slides over and back, and it stays open only while a slower player could have touched it sooner (`openFor`, 100 ms at most), the earliest touch sitting.
- Once every chair is taken, or 5 s after the stop, the rest are out and run on as ghosts, and 1.5 s later the music starts again. The last one left wins the round and everyone is back while time allows: a set needs 3 s of music and 2 s to sit before 45 s, and a set still open at 45 s is judged then. Away players get no chair.
- Going out scores the rivals already out that round, the winner scores everyone else, and whoever is still in at the end the rivals out so far; ranked by the sum. Quick Sit: the fastest seat, lag taken off.
- The place: a ballroom with a gramophone, its light swaying with the music and dimming at the stop; a chair's cushion turns the colour of whoever sits.

## Color Call (45 s at most, `run`)

- A grid of four tile kinds told apart by colour and symbol, every 2 by 2 block holding all four, so every kind is at most a diagonal away; a fresh layout every call.
- The first call comes 1 s after Go: the pill names a kind and drains until the drop. The kind is announced (`lead`), and the call and the drop are heard together. From the third call (`trickyFrom`) two in three are tricks, said in words beside the call: `Follow the Picture`, `Follow the Name`, and from the fifth (`notFrom`) `Anything But`, which turns the safe and the falling tiles round. The picture and the name then differ and the name is written in the picture's colour.
- A call gives 3 s, 0.25 s less each call, 0.8 s at least, so a player reacting in 0.45 s still reaches a called tile from anywhere. Then every other tile drops: anyone whose centre is off a called tile is out, judged where they saw it, 150 ms at most; Away players are out at the next drop.
- Tiles come back 1 s after a drop and the next call 1 s later; a call whose drop would land after 45 s is not made. One player left, or none, ends it 1 s after that drop.
- Ranked by the call each went out at, everyone still in sharing first. Closest Call: the shortest time from reaching a called tile to the drop, under 0.5 s only.
- The place: a disco of lit glass tiles over a dark pit with a mirror ball and dancers round it; tiles not called crack and fall.

## Coin Rush (45 s, `run`, levelled)

- Silver coins worth 1 last 12 s, gold ones (10%) worth 3 last 4 s; about 2 a second plus 0.5 per present player over 2, none new past 30 on the board, loose ones counted, each announced on the best of 8 spots away from runners and coins.
- Touching a coin takes it, the nearer winning when two touch it in one tick.
- Bumps; a dash hit knocks a fifth of the victim's coins loose (rounded, 1 to 5, none from an empty purse), announced where the victim stood and lying 12 s as silver for anyone, the victim too.
- Ranked by coins; coins knocked loose feed Pickpocket.
- The place: a sunken vault with torches and chests; silver coins carry a square and gold ones a star and a glow.

## Steady Hand (28 s, `point`)

- A ring glides a fresh path of arcs (`pathOf`), each checked to keep it in the play area with room for a full 150 px turn after, so it never turns tighter and stays catchable. It speeds up from 260 to 500 px/s and shrinks from radius 62 to 38.
- A pointer inside scores 10 points a second, doubled after 2 s unbroken and tripled after 5 s; leaving or going Away breaks the streak.
- Each pointer is judged against the ring where they saw it, 150 ms at most, and every player gets the full 28 s, the game ending 150 ms late.
- Ranked by the points shown (rounded down); the longest streak, 1 s at least, feeds Surgeon.
- The place: farmland at night under a flying saucer; its beam shows the fields in daylight inside exactly the ring.

## Quick Draw (7 rounds, `point`)

- A lamp turns green after a hidden 1.5 to 4.5 s, announced; pointers and clicks are pushed outside it (`walls`), so nobody waits in the middle.
- A click by seen time reacts from the green, up to 1.5 s. A click before the green, or under 100 ms after it (`guessUnder`, quicker than anyone reacts), sits you out for the round (Too Soon).
- In about half the rounds the lamp first plays one or two tricks (`fakesOf`): it lights amber or light blue for 0.4 s with a big dark cross, no rays and no word, 0.7 s after the round starts at the earliest and 0.8 s apart from each other and the green, announced like the green with its own sound. The cross, not the colour, tells it from the green. A click on one is Too Soon.
- The three fastest get 3, 2 and 1, an equal reaction sharing the place (100, 120, 120 and 140 ms score 3, 2, 2 and 0).
- A round ends once everyone present clicked or jumped, never before the green, otherwise 1.5 s after it; reactions then show as cards, fastest first.
- Ranked by the total; the fastest reaction feeds Lightning.
- The place: a western main street at sundown with a signal lantern over it, dark while waiting; everyone's bottle on the rail bursts as they draw and tips over when they drew too soon.

## Memory Lights (60 s at most, `point`)

- Six pads, each a look's colour and shape with its own tone; a lit pad's shape turns dark, so colour alone never tells pads apart.
- One sequence for everyone, 3 lights the first round and one more each round after, never one pad twice running, each light 600 ms down to 450 and announced.
- Playback lasts 1.5 s a light plus 2 s, every pointer hidden from just before it until the round settles. A wrong pad puts you out at once, not finishing in time puts you out, and a click before playback or off the pads is nothing; finishing early waits for the others. Away players are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s; the game also ends once everyone present is out. The music rests the whole game, so every tone is heard.
- Ranked by rounds completed, then by less time over them; the longest sequence played back feeds Elephant.
- The place: a forest clearing at night; the pads are mushrooms round a pond that glow far when lit.

## Odd One Out (8 rounds, `point`)

- Each round a fresh field of 16 to 36 shapes in one colour, all alike but one: another shape in rounds 1 to 3, another shade in 4 to 6, turned in 7 and 8 (never a circle or ring). Every field is checked to differ plainly, turns measured against the shape's own symmetry.
- Each field is announced, the first 600 ms after Go.
- The first three right clicks get 3, 2 and 1 by seen time, each place final 150 ms after it was seen; one find a player a round. A wrong shape locks your clicks 1 s; a click on empty space is nothing.
- A round ends after three finds, once everyone present found it, or after 8 s; a reveal follows. Hidden pointers.
- Ranked by points; the fastest placed find feeds Eagle Eye.
- The place: an aquarium; every shape floats in a bubble exactly as wide as a click reaches, plain inside and as dark as the old surface, so the odd one is as hard to spot as it was.

## Gem Heist (45 s, `run`, levelled)

- Every player has a home pad on their start spot, kept clear of the score pills (`lowestPad`). One gem waits in the middle, and from 6 players a second drops there 2 s after Go (`twoFrom`); touching one picks it up, the nearer winning a tie, and its carrier runs 700 px/s instead of 900.
- Carrying it into your own pad scores 1, a rival's pad nothing; a new gem shows 1 s later in the middle, away from the runners and the other gem, announced. Two gems are carried, stolen and brought home each on their own, and nobody holds both: a carrier picks up and steals nothing.
- Bumps; a dash into a carrier who held the gem 0.5 s steals it (a shield shows while they are safe; 1 s got almost every gem home), and a carrier who goes Away or leaves drops it.
- Ranked by points; steals feed Master Thief.
- The place: a museum at night; a spotlight follows each gem, the alarm blinks while one is carried and the carrier's own mat glows.

## Treasure Dig (45 s, `run`, levelled)

- A grid of sand tiles hides three treasures at a time, never under a hole, next to each other or under a runner, and never in the view.
- Standing 700 ms on one tile digs it; leaving it, a shove or a stun starts over. Standing on a line always digs something (`digAt`): a dig under way holds until the runner's middle is 10 px past its tile, and over a hole the nearest sand its body touches counts. The tile you dig is outlined on your own page. A treasure scores 1, and another hides at once.
- An empty hole shows the distance to the nearest treasure in tiles (the larger of the two gaps) with a matching warmth tint, updated whenever a treasure moves, and fills back after 12 s, so diggers never run out of sand.
- Bumps; Away players dig nothing. Ranked by treasures; the most tiles dug feeds Prospector.
- The place: a beach of rippled sand with rolling foam and palm shadows; holes are dug with a heap of sand beside them.

## Statues (60 s at most, `run`)

- A race to the right at 260 px/s. The music plays a random 1.5 to 4 s, then stops 1.5 to 3 s, over and over, each change announced; the pill and an orange rim show it too, so muted players play the same.
- Each runner is judged from the stop plus 300 ms of reaction plus their lag beyond the host's (150 ms at most): moving over 12 px from where they stood then, before the restart, sends them back to the start, stunned and held until the music, once per stop.
- A finish counts when that player saw it. Away runners are never judged and never finish. It ends once everyone present finished, or at 60 s.
- Finishers rank by time, the rest by how far they got; the fewest catches among players never Away feed Stone Cold, the furthest run breaking ties.
- The place: a palace garden with lanterns, fountains and marble figures, all turning to cold moonlight while everyone must freeze, with the palace gate as the finish.

## Word Trap (10 rounds, `point`)

- A grey shape with a shape word inside (another shape's name about 75% of rounds) under `Click what you see` or `Click what it says`: rounds 1 to 3 always ask what you see, then a coin flip. Four grey answer pads, shuffled every round, and no colour anywhere, so only reading counts.
- Each field is announced. The first three right answers by seen time get 3, 2 and 1; one answer a round, a wrong pad locking you out of it, and a click off the pads nothing.
- A round ends after three right answers, once everyone present answered, or after 5 s. Hidden pointers.
- Ranked by points; the fastest right answer feeds Quick Wit.
- The place: a quiz show stage; the task stands on a bulb-lit sign, `see` with an eye and `says` with letters, so neither is read past.

## Blind Stop (6 rounds, `point`)

- A ball rolls at one speed to a flag in 2.5 to 4.5 s, its start announced; fog hides the end of the way (from 45 to 55%, 30 to 40% from round 4), and every pointer is hidden, yours too.
- One click a round by seen time, its error that moment minus the true arrival. A click before the ball rolls counts for nothing and keeps your click.
- The three closest, early or late alike, get 3, 2 and 1, an equal error sharing the place (Quick Draw's `pointsOf`).
- A round ends once everyone present clicked, otherwise 2 s after the arrival; the reveal shows each stop with cards (`+120ms`, `-80ms`, No Stop).
- Ranked by the total; the smallest error feeds Clockwork.
- The place: a green on a misty moor at dawn; the fog bank starts exactly where the ball goes out of sight and thins at the reveal.

## Cup Shuffle (8 rounds, `point`)

- 4 cups, then 5 twice, then 6 (fewer was too easy), and the ball shown under one; then a seeded run of swaps, 10 growing to 24 and quickening from 300 to 150 ms each, every cup moving up or down first and across after so none passes through another. From round 2 each swap starts when the one before is 60% done (`overlapShare`), always wholly beside it (`besideSwap`). The view holds only the start, the first cup and the swaps, so every page animates alike.
- One guess a round after the last swap, by seen time; a click before the end or off the cups is nothing. A round ends once everyone present guessed, or 4 s after the shuffle.
- A right guess scores 2, the first right by seen time 1 more. Hidden pointers.
- Ranked by points; the fastest right guess feeds Tracker.
- The place: a tavern table by candle light; the beakers are identical to the last band.

## Tower Stack (40 s at most, `point`)

- Every player stacks in their own lane, its width fixed at the start so a leaver moves no tower. One block at a time slides above each tower, quicker as it grows (`blockAt`, from its spawn, height, width and lane alone).
- A left click anywhere drops it by seen time, 150 ms or more after it spawned; your page holds your block at your click until the view answers. Every pointer is hidden.
- Within 5 px of the block under it is perfect, landing at full width; otherwise the overhang falls, and under 6 px of overlap is a miss, which ends that tower for good (`Fell` over it, its height kept). The game ends once everyone fell, or the last one standing is already tallest. The view keeps a lane's last 16 blocks.
- Ranked by height; the most perfects, 1 at least, feed Architect.
- The place: a building site over a night city; blocks are storeys with lit windows in their player's colour, their drawn edges exact, and a fallen tower goes dark.

## Spin Jump (50 s at most, `point`)

- Players stand on a ring on a tilted stage in a circus tent while bars sweep round like clock hands, faster and faster (`2.2 + 0.05 s` rad/s). Three red bars are jumped and one blue is stayed under. They come 1, 5, 10 and 15 s after Go, the first always red, the blue any of the other three, each at a fresh angle. Every bar is bolted to a turning collar on the post's face. Each is announced and hits nobody while it fades in for 600 ms, and one bar is always 0.4 to 0.65 rad beside another.
- The bars turn back near 6 s, then every 4.5 to 9.5 s, never in the last 4 s: they flash amber for 1.2 s with a sound while arrows on the floor swing round, slow for 0.8 s and speed up the other way for 0.8 s. Each turn is moved until no bar stops within 0.11 rad of a player.
- A left click jumps for 500 ms, by seen time, 120 ms at least after the last landing; your page starts the jump at your click. Every pointer is hidden. A course is drawn again until every spot can live through it with 60 ms to spare at each pass and 40 ms more than the rest between jumps.
- A hit follows what is drawn: a bar hits only a player it touches for the whole moment the two overlap, 40 ms each side at most, so a close call goes to the player (players saw hits that were none when the rule was wider than the picture). The host's own hit is judged within 45 ms of the pass and a friend's only their lag later, and your own page shows yours at once when nothing can change it.
- A hit costs one of 3 lives, then 700 ms safe; at 0 they are out. Away players are never judged.
- A heart comes every 7 to 9 s for 2.2 s over whoever has the fewest lives, never twice running over one player. The top of a jump catches it: a life back, or a clean jump when all 3 are left.
- It ends 1 s after one player or nobody is left, or at 50 s, judging the last passes before it is done. Ranked by lives among those still in, then by when the others went out; the most clean jumps feed Spring Heels.

## Slalom (45 s, `run`)

- A ski slope in perspective: gates and trees come toward the line where every runner slides left and right.
- The course comes whole from the seed in the view: 55 gates, from 1 s apart and 220 px wide down to 0.54 s and 100 px, each centre moving 220 px at least and at most 60% of what a runner covers between, rising to 95%. Trees stand 110 px off the line between gates at least, most of them close to it.
- From the 13th on every second gate swings 150 px each way as it comes (`gateAt`), arrows on its cloth, and stands at its own place as it meets the line.
- Simulated players clear about 80%, nearly all of the first third and 60% of the last; 34 wider gates 1 to 1.5 s apart were too easy.
- A gate is judged at its time where the runner saw it, 100 ms at most: a centre within half the gap scores 1, otherwise the streak ends. A tree stuns 700 ms.
- Everything beside the slope (pines, cabins, a chairlift, nets, animals, a crowd at every fifth gate) comes from its index and the gates, the same on every page and never in the way. Only trees on the course are bright, with a padded trunk and an amber ring as wide as what it hits.
- Away runners are never judged. Ranked by gates; the longest streak, 3 at least, feeds Clean Run.

## Lone Wolf (8 rounds, `point`)

- A row of 3 to 7 prize pads by player count, worth 1 up to their count in a fresh order each round, all doubled in round 8.
- Each round is announced; everyone has 5 s for one final click on a pad, by seen time, and the round closes early once everyone present picked.
- Picks stay secret until the reveal: the view says only who picked, and `secret` gives each player their own pad. Hidden pointers.
- A pad picked by one player alone pays them its value; a pad two or more picked pays nobody.
- Ranked by points; the most lone picks, 2 at least, feed Mind Reader.
- The place: a moonlit forest clearing; each stump holds as many coins as its number, a lone pick glows and the wolf howls, a shared one is clawed red.

## Pair Up (60 s, `point`)

- One shared face-down deck, bigger for more players; each face is a player shape, solid or outline, on two cards, in the view only while its card is up.
- A click by seen time turns a free card up for everyone; everyone holds two up at most, and a card someone holds cannot be taken. Two clicks on one card go to the first to arrive. A pair scores 1, two faces that differ turn back after 900 ms, and a first card left alone after 3 s, so nobody blocks one.
- An Away or gone player's cards turn back at once. A deck cleared with 5 s or more left deals afresh, announced; with less the game ends there.
- Ranked by pairs; the longest run of 2 pairs or more with no miss feeds Card Shark.
- The place: a card table in a cosy room; taken places stay pressed into the cloth.

## Lap Dash (50 s, `run`, levelled)

- One of five racetracks by lot: a forest circuit, a harbour street race at night, a desert canyon, a snowy mountain pass with hairpins or a candy circuit in the shape of a wrapped sweet, the road 168 px wide and a lap 4400 to 5140 px. Barriers slide a runner along them; steered straight into one it stands until the mouse moves.
- Runners always move along their heading (`steer`), 5 rad/s at most toward the mouse, at 560 px/s. Half a second within 180 px behind someone gives a slipstream of 640 px/s, held 0.9 s. A pad gives 760 px/s for 0.6 s, longer further back, up to 1.7 s from 1600 px behind the leader.
- A box gives one item and is back after 2 s, a turbo likelier the further back you are. Right click uses it: a turbo (860 px/s for 1.1 s), a shield (stops one slick or bubble, 8 s), oil (lands 50 px behind, slippery after 150 ms, for its owner after 1 s, gone after 10 s) or a bubble, never given to the leader: it rolls ahead along the road at 1100 px/s for 1.4 s, as far from its middle as its owner was (`bubbleAt`), and holds the first rival it meets at 380 px/s for 0.9 s, still steering.
- Oil spins a runner 0.8 s at 280 px/s, never to a stop, and neither oil nor a bubble slows anyone again within 1 s. A touch only nudges both sideways, 60 px apart, and nobody is stunned: ramming once won the whole race.
- Progress is the distance along the road's middle, driving back unwinds it and a jump over 200 px adds nothing. The pill shows the place and the laps (`1st · 2.4`), the place alone from 9 players. Away runners make none.
- Ranked by distance (`2.4 Laps`); the most rivals spun by your own oil feed Slick Operator. Over 100 raced by bots each, whoever led after 10 s won 27% with 6 players, 17% with 10 and 68% with 2 (29%, 25% and 64% before the bubble, the 10 over 60 races).
- The place: tarmac with skid marks, kerbs, tyre stacks and a grandstand, each track in its own surroundings.

## Blend In (60 s, `run`, levelled)

- Everyone is a plain grey disc among look-alike bots (12 plus 3 a player, 36 at most), every marker and name hidden; only your own page rings yours.
- Each bot walks from the seed and the clock alone (`botAt`) at 220 px/s, the runners' own pace, so nobody outruns the crowd.
- 3 lit stars stand on 8 pedestals; the nearest runner in reach of a lit one takes it, and another lights a second later, announced. Bots take nothing.
- A dash tackles what its path first touches: a rival earns you 2 points and is stunned 1.2 s, shown as themselves 2.5 s and safe from tackles 6 s; a bot costs you 1 point, never below 0, a 1 s stun and 3 s shown as yourself. Each dash is judged once, a rival before a bot; two who tackle each other in one tick both score; bots are judged where the dasher's page drew them.
- Away players take nothing and cannot be tackled. Ranked by points; the most catches feed Sherlock.
- The place: a cobbled town square at evening with stalls and a fountain; every walker wears the same grey hat, so nothing tells a player from a bot.

## Jaywalk (45 s, `run`)

- The loop wraps far enough off the board that a car's light drives in before it, so nothing pops up at the edge.
- Six lanes of looping cars from the seed (`lanesOf`), lanes driving opposite ways in turn and speeding up a third over the game (`pacedAt`), every car placed from the lanes and the clock alone (`carsAt`). Each crossing scores 1, to the far kerb and back in turn.
- A car knocks the runner back to the kerb they left, stunned 0.6 s, then safe 1 s in all; cars are judged where the runner saw them, 100 ms at most. Runners pass through each other.
- Away runners are never judged. Ranked by crossings; the most knocks feed Speed Bump.
- The place: a wet city street at night; cars, vans and buses fill exactly their hit boxes.

## Wall Ball (60 s at most, `point`)

- A polygon with a side for every player (a square for two, the other sides plain walls). Each guards a side with a paddle centred where their pointer meets it, shrinking from 17% of the side each way to 9% between 15 s and 50 s, so long rallies end (`shareAt`, from `goAt`, so every page draws the size the host judges). Every pointer is hidden.
- Balls launch from the middle at a guarded side, 1 s and 10 s after Go, then at 20 s with 4 players or more still in and 30 s with 7 or more, each announced, flying straight at 430 px/s and mirroring off plain walls as legs every page draws alike (`ballAt`).
- A ball bounces the moment it touches (the owner's rule): every page works the bounce or the goal out at once from the paddle it sees (`seeBall`, a rival's paddle with half its reach to spare, since it is seen late), and the host judges it where the defender had it, 150 ms at most. A paddle counts as everywhere it swept in the last 100 ms (`sweepFor`), on the host and the page alike, since a fast flick once passed over the ball between two frames and missed. A wrong guess glides onto the host's word. A save speeds it 5% (820 px/s at most) and turns it toward the paddle end it hit, never flatter than 0.26 rad to the side; a goal costs one of 3 lives, and a new ball launches 1 s later toward another side. At 0 the goal is boarded up, as is an Away or gone player's. Balls pass through each other.
- Ends 1 s after one player or nobody is left, or at 60 s. Ranked by lives among those still in, then by when the others went out; the most saves feed Brick Wall.
- The place: an indoor arena with dim stands; each side is a goal with its line in its player's colour and a net behind that bulges where a ball goes in. The ball rolls, throws a shadow and squashes as it bounces, and the paddle gives a little.

## Slide Shot (8 rounds, `point`)

- Everyone aims 4 s at where their puck should stop. At the lock each aim is read where that pointer was, the lag beyond the host's waited for, 150 ms at most, and 300 ms later all pucks launch together.
- A launch is the speed that would stop the puck on its aim alone (`shotOf`); pucks bump keeping 92% of their speed, the rim 60%. The slide steps 120 times a second with plus, minus, times, divide and square roots only (`slide`), so every page slides exactly as the host and only the starts and launches travel.
- The three closest to the target inside the house score 3, 2 and 1, tied pucks sharing the higher (whole pixels, `gainsOf`). Away players shoot nothing and are never waited for.
- Ranked by points; the most bullseyes feed Bullseye.
- The place: a curling hall; pucks are curling stones in their players' colours on a painted house.

## Sketch It (8 rounds, `point`)

- One drawing a round, one line each, from six or seven for that round and harder as it goes (a zigzag, then a heart to a castle, then a snail). The three lists in the middle come twice, never with the same drawing twice (`freshOf`). Each is turned up to 15 degrees either way and perhaps mirrored. The view says only which one and how it lies. The first shows 600 ms after Go.
- It shows 2 s on dotted paper and fades in 0.4 s, announced, then everyone has 8 s to redraw it. The first click by seen time puts the pen down, one 400 ms or more later lifts it for good, and the round closes once everyone present is done.
- The host keeps a spot every 16 px while the pen is down, the pen where it was seen (150 ms at most), 400 spots at most; your page draws its own ink at once. `secret` holds only your own pen's times and the view only who is done, so nobody sees a rival's drawing before the reveal. Hidden pointers.
- The percent is the better of two: the plain likeness (how near the ink lies to the drawing and how much of the drawing has ink near it, the worse of both, full within 8 px and nothing past 70 px), and 60% shape with 40% place, where the shape is judged after moving and scaling the ink onto the drawing (0.7 to 1.4 times). So a good drawing a little off its place still pays. Far more ink than the drawing has takes the percent down, to 30% of it at worst, so neither a dot nor a scribble over everything pays.
- The reveal shows every drawing over the faint original for 4.5 s, best first, 50 spots each at most. The percent is the points; Away is not judged.
- Ranked by points; the best single drawing feeds Old Master.
- The place: dark paper taped to an artist's desk under a lamp.

## Cave Flight (3 rounds of 16 s at most, `point`)

- Everyone flies right through the same cave, 380 px/s rising to 636. A left click flaps 80 px up in 0.26 s, the next 100 ms later at least, and every page places each flyer from their last six flaps (`heightAt`).
- The cave comes whole from the seed in the view (`caveOf`): bends, spikes and pillars round a line always left free. Its first 900 px are open, then it narrows from 500 to 300 px and the gap at a pillar from 300 to 148; every round starts harder and has its own rock (slate, earth, ice).
- A flap counts by seen time and a crash is judged 150 ms late; your own page shows your flaps and your crash at once. Flyers pass through each other, and rivals show where they were 220 to 540 ms ago. Hidden pointers.
- Whoever touches rock is out, and each rival still in scores a point for it. Rivals show 220 ms late or more while your own crash shows at once, so crashes closer than that tie the round (`togetherFor`), or the winner would read as the first to crash. Away goes out silently.
- Ranked by rivals outlasted; the most flaps feed Hummingbird.
- The place: layered rock with glowing crystals, a tone of its own each round.

## Thin Ice (3 rounds of 30 s at most, `run`, levelled)

- A frozen lake of 197 hexagons of ice inside snow banks, runners gliding at 420 px/s who never stop: the mouse only turns them, 5 rad/s at most (`steer`), starting along the bank. The ice holds for 1 s after Go.
- Stepping onto a tile cracks it, and so does every 0.8 s standing on it. It holds 2 cracks up to 4 players, 3 up to 7 and 4 from 8, then opens 0.8 s after the last.
- Right click leaps 200 px every 3 s, neither cracking nor sinking on the way. A leap into a rival shoves them 250 px and stuns them 0.6 s; a plain bump nudges about 50 px.
- Whose centre is over open water for 80 ms is out, judged where the slowest friend saw it, 100 ms at most. Away players are out at once.
- From 18 s the ice thaws from the rim inward, the middle by 28 s. Old holes freeze over between rounds.
- Each rival you outlast scores a point; the most tiles cracked through feed Ice Breaker.
- The place: a frozen lake in a winter wood with lanterns and a cabin, dark water under the broken ice.

## Beat Drop (46 to 51 s, `point`)

- Notes roll along one lane into one ring over four beats, at 120 to 130 beats a minute; click as each meets the ring, anywhere on the board. Five pads once stood there, and friends thought only the one above them was theirs.
- The song comes from the seed: a bar of drums, then three parts of eight bars (on the beat, then some off it), about 75 notes, never two within a beat. Its drums, bass and tune go out 300 ms ahead with `at`, and the party's own loop rests.
- Within 75 ms is Perfect for 2 points, within 150 ms Good for 1, doubled from 10 hits in a row. A missed note ends the run, and a click off every note ends it and costs a point, never below 0. Clicks count by seen time and misses are judged 150 ms late; Away neither misses nor scores. Hidden pointers.
- Ranked by points; the longest run, 5 at least, feeds Metronome.
- The place: a concert hall whose speakers and lights pump with the song.

## Pipe Rush (4 rounds, `point`)

- The same twisted board for everyone, announced, the first 600 ms after Go: 5 by 4, 6 by 4, 7 by 5 and 8 by 5 tiles, with 20, 25, 30 and 30 s.
- A board is built round a random way from the source to the drain, so it can always be solved, never starts solved and needs 6, 8, 10 or 12 turns at least and 8 more at most.
- A click by seen time turns a tile a quarter clockwise, on your own board at once. `secret` holds your own tiles; the view holds only the board as it started, the finish times and how many columns each player's water crossed, shown as tanks. Hidden pointers.
- The first three through score 3, 2 and 1. A round ends 150 ms after the third, once everyone is through or when time is up; the water runs 0.9 s before the cards show.
- Ranked by points; the fastest finish feeds Master Plumber.
- The place: the board is bolted to a boiler room's brick wall, the tanks are glass.

## Sheepdog (50 s, `run`, levelled)

- Every runner is a sheepdog at 900 px/s who carries nothing: the sheep move by where it stands. A sheep within 150 px flees straight away, 150 to 430 px/s the nearer the dog, several dogs adding up, eased in. Scared sheep within 130 px of each other close up and run as one herd, 40 px apart, so several go home in one push; a calm one strolls at 30 px/s, round every pen, and hardly ever goes home by itself.
- A sheep that would run into the rail or a shut pen takes the least turn that still gets somewhere, and the paddock's corners are round: held from 8 sides at 32 spots along the rail it was always over 110 px away 1.5 s later.
- A sheep whose middle enters a present player's round pen (88 px) is home for 1 point and stays there. Another trots in 1.2 s later, 8 at once plus half the players, over the rail between two neighbouring pens, each pair in turn, to the best of 12 spots away from all and as far to both, and minds no dog until it is inside.
- From 8 s one black sheep at a time is worth 3: it notices a dog from 200 px and runs up to 520 px/s, the next 4 s after it is home.
- Right click barks every 3 s: every sheep within 270 px bolts straight away at 680 px/s for 0.6 s. An Away player's pen is shut, turns sheep aside, and their dog scares nobody.
- The flock goes out 15 times a second in whole pixels, each sheep from where it was to where it is, about 3 to 4 KB/s, and every page eases it over 40 ms so a late view never jerks it. Every pen stands against the rail, evenly along it in the order of the seats (`railSpot`), which is what makes them fair: spaced by angle, the two end pens, one always the host's, won 26% and 33% of games with 8 players and the others 5 to 8%. Ranked by points; the most sheep home within 2 s of each other, 2 at least, feed Good Dog.
- The place: a farmyard paddock at first light, with a red barn, a tractor, hay bales, milk churns and a duck pond outside the rail, long shadows and mist; a collie runs under every player's shape.

## Fair Share (8 rounds, `point`)

- One treat a round lies on the paper, one of four for that round, 24 in all and odder each time: from a pizza, a cherry pie, a watermelon or a fried egg over a pear, a cheese, a banana or a fish to a guitar, a snail, a dinosaur or an octopus (`Treats.ts`, in six levels). The third and the fifth level come twice running, never with the same treat. It is turned any way, perhaps mirrored, and always fits a circle 560 px across. A pin stands in it.
- Every cut runs straight through the pin and the whole treat. One click by seen time cuts towards your pointer, for good; a click within 20 px of the pin points nowhere and cuts nothing. The share is the area of the very outline that is drawn (`shareOf`), the miss how far it lies from half, in tenths of a percent.
- The pin is drawn from the seed until it stands well inside the edge, one side's share swings by 35 to 80 points as the line turns, and 5 degrees off the best way costs a percent or more (`pinOf`). A way that halves it exactly always exists (`halvingOf`).
- A round gives 7 s, announced, the first 600 ms after Go, and closes once everyone present has cut. The three closest get 3, 2 and 1, an equal miss sharing. Away is never waited for, and whoever leaves takes their cut along.
- Your page draws a dashed line through the pin and your pointer, solid in your colour from your click on, and dashed again when the host has not confirmed it 0.6 s later, so you can still click. The view says only who has cut, `secret` your own cut. Hidden pointers. The reveal (3.2 s) draws every cut with its owner's shape at the end, then a knife opens the treat along the best one, both shares on the halves and everyone's miss on the cards.
- Ranked by points; the smallest miss feeds Even Steven.
- The place: a baker's floured table seen from above, a lamp over the paper in the middle and an oven glowing down one side.

## Food Fight (45 s, `run`, its own lag rule)

- Runners move at 560 px/s and never dash or bump: right click throws a pie every 0.9 s the way its runner last moved (over its last 5 px, toward the middle before the first step), stunned or not, at 1050 px/s from the runner's edge, 680 px at most. Where it ends against a table is settled at the throw, so a pie in the view is one entry that never changes. Your own page shows dots to where your pie would end, gold past 450 px.
- 6 or 8 tables of 250 by 80 px, either way round, solid for runners and pies, each with its twin across the middle so both halves are alike: 120 px from each other, 90 px from the walls and every start spot. A pie is thin enough (12 px) to skim along the table its thrower leans on.
- Lag: a throw counts from when its thrower clicked, their lag beyond the host's earlier, 100 ms at most. A pie hits the first rival whose middle comes within 34 px, swept between ticks and judged where that rival saw it, their lag beyond the host's ago, 100 ms at most. Your own pie leaves your hand and a pie splashes on you before the host answers.
- A hit is 1 point, 2 once the pie flew 450 px. The victim is stunned 0.7 s and safe under a shield until 2 s after the hit; a pie that meets someone safe splats for nothing.
- A cream cake is served after 6 s and then every 9 s, unless one still stands there, on the best of 8 free spots far from whoever leads. The first to touch it by their own clock carries it over their head, and their next throw is the cake: everyone but its thrower within 130 px of where it lands or hits takes a pie, 1 point each, tables or not.
- Away players neither hit nor get hit. Ranked by points; the most pies taken, 3 at least, feed Pie Magnet.
- The place: a school canteen at lunch, a dim chequered floor under window light, tables laid with trays, and along the kitchen wall the serving counter with steaming pans, a notice board, a vending machine and swing doors. Splats lie in their thrower's colour for 8 s, and a victim wears cream for 2 s.

## Fruit Slice (65 s, `point`)

- 30 waves fly up from below the board and fall back, the same for everyone: 2 or 3 at a time at first and 7 or 8 at the end, a flight taking 2.35 s and then 1.75 s (`flightsOf`). Each has its launch, top and landing from the seed and its place from the clock alone, and the view holds only what is up or leaves within 150 ms.
- A pointer moving 600 px/s or more slices every fruit it passes through, each once, for 1 point, no click needed, and everyone slices their own copy. From the third in one swipe, each within 250 ms of the last, every fruit counts 2.
- From 6 s on about one in six is a bomb: slicing one costs 3 points, never below 0, and blunts your blade for 1 s. Every fruit flies 700 ms at least clear of every bomb. A small golden fruit crosses quickly about every 10 s and pays 5.
- Each pointer is followed from report to report and compared with the fruit where its player saw it, 150 ms at most, both as they moved meanwhile, so a quick swipe never jumps over one. The host gives a fruit 8 px and 100 px/s to spare, so what your page cut counts, and a bomb nothing: there the last two steps together must be quick enough too, since one step alone can measure 25% too fast.
- Your page splits a fruit the moment your blade crosses it and makes it whole again when the host has not confirmed it 0.5 s later. `by` holds a bit for each slot that cut it; a watcher sees it split once anyone did. Hidden pointers, yours the blade.
- Ranked by points; the most fruit in one swipe, 3 at least, feeds One Clean Swipe.
- The place: a bamboo garden at dusk, a red gate standing in the water before the low sun, paper lanterns swaying at the edges.

## Golden Goal (3 halves of 16 s, `run`, levelled)

- Every half draws two fresh teams from everyone present, as even as the count allows (`drawTeams`): with three everyone is alone once, with four everyone plays with everyone. With an odd count the smaller team's own goal shrinks by the ratio of the sizes, and whoever was in the smaller team least is in it next. Blue guards the left goal, Amber the right, a disc in the team's colour under every runner, Amber's edge broken, and that disc (28 px) is what touches the ball.
- Runners move as usual and may step 28 px over the lines, so they always get behind the ball. Rivals bump and a dash shoves a rival at 1400 px/s, teammates pass through each other. Names are off while the ball rolls, since they would hide it.
- The ball (radius 24) loses 63% of its speed a second and a side gives back 80%. A touch kicks it along the line between you, 30% faster than you run and leaning the way you go, a dash shoots at 1750 px/s, and it springs off someone standing still at 30%. All who touch it kick at once, so no team comes first, and a ball squeezed between two or against a line pops out by the nearest free way. The corners are cut off at 45 degrees, so it never sticks.
- The view holds one leg of each ball (from, speed, when) that changes only on a touch, every bounce after it worked out alike on every page (`ballAt`). The host rolls the ball as late as the levelled runners, so a block counts where its player saw it. A kick takes your speed over the last 40 ms (`paceWindow`), so a quick start counts in full. Your own page kicks at once (`seeBall`), draws the ball as late as the rival beside it and catches up at double speed once you are the nearest (`catchesUp`), so their kicks show as they touch it, and glides out what is left of a wrong guess.
- From 8 players a second ball drops on the spot 3 s into every half (`twoFrom`, `secondAfter`). Each ball has its own leg, last touch, goal and new ball under the same rules, and the two roll past each other.
- A goal, all of the ball over the line, pays everyone in the team 1 and the last of them to touch it 1 more; in the last 5 s of a half goals are golden and count double, on the scoreboard too. A new ball drops on the spot 1.5 s later, announced, and nobody is moved. A half's result shows 1.5 s, then new teams stand on an arc equally far from the ball for 3 2 1 Go.
- Away players are left out of every draw, the first too. Ranked by points. Golden Boot: the most goals scored yourself.
- The place: a village pitch at night under four floodlights, mown stripes and white lines exactly where the ball bounces, nets that bulge at a goal, dugouts, flower beds with flags in the corners, villagers behind a low fence who swing their team's scarves higher after a goal, and houses with lit windows beyond.

## Hoops (45 s, `point`)

- Everyone throws at one hoop from the same list of spots (`spotsOf`, x 240 to 1250, each 160 px at least from the one before). A basket sends you on to the next, and so do three misses, so nobody is stuck at a hard one; the balls left there lie under your feet.
- The ball leaves toward the pointer at 2.4 times its distance a second, 2000 px/s at most, and falls at 1500 px/s². Dots show the first 0.5 s of the arc on your own page and a faint cross where you aimed your last miss from there. One ball at a time: the next is ready 0.2 s after a basket, or once the last has hit the floor or left the board, 0.6 s after the throw at the earliest.
- A throw's whole flight is worked out the moment it leaves, 120 steps a second in sums and a square root alone (`flightOf`), so the view holds only where from, how fast and when, and every page draws the same ball, bounces and basket. It bounces off the ring's two edges and the backboard and never goes up through the net. A basket drops through the ring from above and pays 2 as it does, or 3 from behind the three point line (x under 700).
- About one spot in five is a money spot (`goldsOf`), from the seed and the same for everyone, never two in a row and only where a basket pays 2: the ball is golden with a 3 on it, the ring under your feet golden too, and a basket pays 3.
- In the last 15 s the hoop slides 90 px up and down every 5 s, its height from the clock alone (`ringAt`), and a notice tells whoever plays.
- A click counts at the moment it was seen, up to 40 ms before a ball is ready too, since a page's clock may run that little ahead. Your own ball leaves at your click (`yourThrow`), and the few ms the host's time differs are made up on its way. Throws seen before 45 s count, so the game ends once the last ball is down, up to about 4 s later.
- Every pointer is hidden. Rivals stand faint behind you on a spot you share, each ball with its thrower's shape on it, yours full. Away players throw nothing and nobody waits for them. Ranked by points. Nothing but Net: the most baskets touching neither ring nor board, 2 at least.
- The place: a street court at dusk: a brick wall with a painted ball rising as a sun over hills and a cat on top, a chain link fence, roofs with water towers whose windows light up one by one, a street lamp that flickers on after Go, hopscotch, a 3 and a 2 in chalk on the asphalt, the three point line and the key painted, a radio by the fence, and a net that bulges and swings as a ball drops through.

## Short Fuse (60 s at most, `run`)

- A grid of 11 rows of 82 px cells, 13 columns up to 3 players, 17 up to 6 and 21 from 7. Steel pillars stand where column and row are both odd, wide enough (43 px) that nobody finds a nook no blast reaches. Each of the three halls has its own uneven plan (`planOf`): nearly a third of the pillars are missing, and racks join a few of the others. Crates, drums and sacks fill 62% of the rest from the seed, never a start, two cells each way from it or a corner to hide behind, so a first bomb can always be escaped. Starts lie as far apart as the count allows.
- Runners move at 430 px/s through each other. Right click drops a bomb on the middle of your cell, none where one lies (`dash` with factor 1, a signal only), ready again after 0.7 s with 2 or 3 players, 1.3 s up to 6 and 1.8 s from 7. It goes off 2 s after its dropper dropped it, the lag beyond the host's taken off, 100 ms at most.
- A bomb is solid (30 px): whoever dropped it, or stood within a cell of it then, walks off it once (`on`, 300 ms at least for the lag), and nobody walks through it after.
- Over a third of the broken crates (35%) leave something to run over: Longer Blast (a cell more each way, 3 at most), Faster Feet (45 px/s more, 3 at most) or a Shield that takes one blast, 1 at most, shown as a ring round its runner.
- A blast reaches 2 cells each way and one more every 10 s, stops before a pillar and breaks the first crate it meets; a bomb it reaches follows 150 ms later. Every page works blasts, chains and opened walls out itself from the crates and bombs in the view (`fieldAt`), so nothing waits for the host. Cells about to burn are never marked.
- Flames burn 0.35 s. A middle in a burning cell costs one of 3 lives, stuns 0.4 s and gives 2 s under a shield, judged where that runner saw it, 100 ms at most; a marker beside `-1 Life` shows whose bomb it was. At 0 a runner is out from the blast's own moment, so one blast gives one place.
- Ends 1 s after one player or nobody is left, or at 60 s, when every fuse left goes cold. Ranked by lives among those still in, then by rivals caught, the others by how long they lasted. Away players are never judged or waited for. Backfire: the most times caught by your own bomb, 1 at least.
- The place: a dockside warehouse at night, its crates stencilled and roped, containers, a forklift and sacks along the walls, and a big door open on moonlit water, where a crate hangs from the hoist and a boat rocks at its rope.

## Chain Reaction (5 rounds of 8 s at most, `point`)

- 34 paper lanterns plus two a player drift over the night sky at 50 to 120 px/s, turning back at its edges, each placed from its start, its drift and the clock alone (`lanternAt`). They rise from the water for 700 ms, announced, and then the sky is open.
- Everyone has one click a round, by seen time: it lights a firework there, held inside the sky, that opens to 104 px in 350 ms, holds 900 ms and fades 250 ms, catching nothing as it fades. A lantern it touches goes up as another one in the same player's colour, and so on.
- Each lantern pays a point to whoever's chain reached it first, the nearer of two in one 20 ms step. `burn` works a round out from the lanterns and the clicks alone in plain arithmetic, so the view holds only those and every page burns the same fire, yours from your own click on. A click that arrives late burns the round afresh, so lag never costs a lantern.
- A round ends once nothing burns and everyone present has clicked, no lantern is left or the time is up (150 ms past it), then shows every chain as a constellation with its card (`7 Lanterns`), longest first, for 2 s. Away players are never waited for.
- Hidden pointers; yours wears a ring as wide as a firework opens until you click, the lanterns inside it a little larger.
- Ranked by lanterns; the longest chain, 3 at least, feeds Pyromaniac.
- The place: a harbour town under the stars, with lamps along its bridge, boats at anchor and a lighthouse turning. Fireworks bloom in their player's colour with sparks in their shape, shine on the water and leave smoke.

## Glass Bridge (3 rounds of 25 s at most, `run`, levelled)

- 8 steps of glass cross a canyon between two cliffs, each a column of panes 134 px long (2 for two players, 3 up to four, 4 from five), with a steel beam between steps that always holds and rails along both sides. Runners move at 430 px/s and start on the left cliff.
- One pane a step holds, drawn by the seed and never in the view before it is found. A middle on a pane for 80 ms settles it, so a clipped corner is forgiven: the good one lights green and scores a point for whoever was first, a bad one shatters under everyone on it, and its hole stays open.
- A fall takes 1 s: the runner is snapped home at once, frozen and hidden, while the game draws it tumbling into the clouds, then it stands on its own spot on the left cliff.
- Bumps, but a dash shoves 250 px here (`bridgeShove`), onto glass nobody dared to try, and a plain touch nudges about 50 px, so the narrow way stays walkable.
- The first three across score 3, 2 and 1 and walk to their own stone (`holds`). A bridge closes 1 s after the third or once everyone present is across; its result shows 1.5 s, then the next comes in step by step under a count of 3.
- Ranked by points, and going first pays as well as waiting (bots of either kind score alike). Away players are never judged or waited for. Guinea Pig: the most falls, 2 at least.
- The place: a canyon above a sea of clouds at sunset, seen from above, clouds drifting and birds gliding under the glass; a tent on the near cliff, a campfire and a lit house on the far one.

## Order Up (45 s, `point`)

- Everyone gets the same run of orders from the seed, 3 fillings at first and one more every second order up to 7, each with a patty and about half of them with the same one twice running. The first shows 600 ms after Go and starts the 45 s, the next always hangs small beside it.
- Eight trays stand along the counter. Click the fillings from the bottom up as your ticket shows, the next one marked and the done ones faded. Each right one scores a point as it lands, the burger you are still on included: everyone stacks the same orders, so paying whole burgers alone would tie most players. A burger without a wrong tray pays a tip on top: 1, then 2, then 3 for every perfect one in a row, coins that hop into a jar by your plate, and a wrong tray starts that over. The last closes the bun and serves it, and the next order is up at once.
- A wrong tray lands nothing and stops your hands for 0.8 s; a click beside the trays is nothing. After every third burger the trays slide to new places over 250 ms, a click meanwhile counting for nothing. Where to comes from the seed and how many you served, so everyone meets the same.
- Clicks count by seen time, up to 150 ms past the end when made before it. `pressed` judges a click alike on the host and on your page, so your burger grows at your click. `secret` holds only your own orders and trays, none while you watch, the view only what lies on each plate. Hidden pointers.
- Everyone else's burger grows on the pass with how many they served; who watches sees the leader's on the big plate.
- Ranked by points; the longest streak without a wrong tray, 10 at least, feeds Employee of the Month.
- The place: a diner on a rainy night, with a neon sign, a smoking grill, stools along the window and your orders hanging from a rail over the steel counter.

## Head Count (5 rounds, `point`)

- A garden with five paths, and ducks, frogs, mice and rabbits crossing both ways, some in hats, swaying from the third round on. The question shows 1.8 s, then 15 to 30 of them cross in 6.5 s, more and quicker each round but the last, and everyone has 6 s to pick a number from 1 to 20.
- The questions get trickier, all from the seed: one animal, then hats (any, none or one kind), an animal with or without a hat, everyone but one animal, two animals, or only those going left or right. The last says `Remember Everyone` and asks only once they are gone.
- The seed sets each one's kind, hat, path, way and start, each path its own pace, and its place comes from the clock alone (`placeOf`). Two on one path are 150 px apart at least while the paths never cross, so nobody is ever hidden. All are off the board when the numbers show.
- Your own pointer is hidden until the numbers show, so nobody counts along with it (the owner's rule), and no lucky star comes.
- An exact count pays 5, one less for each one off. A pick can be changed until the round ends, 1.2 s after everyone present has one or 150 ms past the 6 s, so nobody needs to be quick and lag costs nothing. The view says only who picked, `secret` your own pick, until the reveal (3.5 s) puts every picker under their number.
- Ranked by points; the most exact counts, 2 at least, feed Bean Counter. Hidden pointers. A modified client can count the view's list, the same limit as aiming.

## Draw and Guess (10 rounds at most, `point`)

- Everyone draws twice, three times with 2 players, in an order from the seed: alone with up to 4 players, two side by side with the same word from 5. An artist who is Away or gone is skipped, and a round whose artists all left ends at once.
- Each round has a kind of its own (animals, food, outside, travel, places, things, signs), and its word and the three others come from that kind, and a drawn word never comes again. `Drawings.ts` holds all 63 words with a drawing each, and the outlines and ink Sketch It draws with too.
- An artist has 15 s: a click on their own board puts the chalk down, the next lifts it 80 ms later at least, Clear wipes everything, and the chalk lasts 400 spots of 16 px. Their own page shows the line at the click (`ownStrokes`), the others get it live in chunks of 10 spots (`inkOf`), so a change stays under 200 bytes.
- The others see four words and click one, once, for good. The round ends as everyone present guessed or 150 ms past the 15 s. Right guesses score 3, 2, then 1 each by the time they were seen; an artist who drew something scores one for every right guess, 3 at most.
- The word is in the artists' `secret` alone until the reveal (4 s) shows it with who picked what; before it the view says only who guessed, and `secret` your own guess.
- The bot draws the word's drawing, and guesses 5 to 12 s in by how alike the ink and each word's drawing are (`likeness`), any word at all one time in four.
- Ranked by points; the quickest right guess feeds Crystal Ball. Hidden pointers, and no lucky stars, since an artist has no hand free. The place: a classroom in the afternoon sun with green chalkboards, drawings on the wall, a ticking clock, books with an apple and a globe.

## Tug of War (3 rounds of 14 s at most, `point`)

- Two sides pull one rope over a mud pit, Blue and Amber drawn fresh each round as Golden Goal draws its teams (`Teams.ts`). Everyone clicks on the beat, anywhere: a ring closes on the drum in the middle and the drum sounds at that same moment on every page, 22 beats from about 0.7 s apart down to 0.44 s.
- Within 75 ms of the beat is Perfect and pulls 2, within 150 ms Good and pulls 1, anything else, a second click on one beat too, slips and costs 0.5. So clicking all the time loses.
- A side pulls with the average of its present players, so one holds two, and someone Away or gone neither helps nor hurts. Each beat moves the knot by the difference 300 ms after it (`settleAfter`), since a click counts by seen time, up to 150 ms late. Your own page shows your verdict at the click.
- The knot over a side's flag, 4 from the middle, ends the round; after the last beat whoever is ahead wins it, and level is a draw. The winning side scores 3 each and the best puller of each side 1 more, then the losers sit in the mud for 3.2 s before 3, 2, 1, Go.
- The bot clicks up to 140 to 250 ms off the beat, a hand of its own each round, mostly far less, and skips 1 beat in 16.
- Ranked by points; the most Perfects, 8 at least, feed Anchor. Hidden pointers, no music but the drum. A lucky star lands only beside the drum or on the grass.
- The place: a village fair in spring with a striped tent for each side, bunting, hay bales and a crowd behind the fence that bounces on the beat.

## Rock Paper Scissors (65 s, `run`, levelled)

- Everyone carries a sign, dealt as evenly as the count allows. Touching a rival yours beats (32 px, a dash's whole path counts, the nearer catcher wins a tie) scores 1.
- The caught one is pushed, stunned 0.6 s, safe 1.5 s under a shield and comes back as the sign that beats the catcher's, so the signs never all become one. A stunned runner catches nobody.
- Equal signs bump and a dash shoves; a shielded rival or one with another sign is passed through. Dash every 2.5 s.
- Fresh signs for everyone every 12 s, 6 s with 2 players (`everyFor`, else two who take turns tie a third of their games), warned 1.5 s ahead by a cue and a draining ring round every sign. The new signs reach the view 150 ms before they show. Nobody is caught in the first 0.5 s after a deal. If everyone present is alike, a deal comes 1.5 s later.
- 12 playgrounds (`yards`) from 12 kinds of solid things: benches, hedges, brick walls, climbing domes, planters, ping pong tables, tyres, paddling pools, roundabouts, sandpits, tubes and toy cubes. The seed picks one, mirrors it (`turn`) and gives it one of 4 floors; the view holds those three numbers and every page works the rest out (`solidsOf`). Starts stay clear of everything (`spotsRound`).
- A new deal counts once the slowest page shows it, 100 ms at most (`mostBehind`).
- Your page rings whoever you can catch in green and whoever can catch you in red; the sign itself is drawn large, so colour never stands alone.
- Away players hold no sign, are never caught and are left out of the deal.
- Ranked by points; the most catches of whoever caught you last, 1 at least, feed Grudge Holder.
- The place: a school playground at noon, with the school front, bikes, swaying swings, a slide, a sandbox and chalk drawings. What beats what is painted wherever the playground leaves room (`guideOf`).

## Mini Golf (6 holes, `point`)

- 6 holes of at most 18 s each, cards 2.5 s. Everyone plays at once and balls pass through each other. 24 layouts (`layouts`), four in each of six steps of difficulty, each perhaps mirrored either way. The first shows in the countdown.
- The six places all come by once a game, in any order, so a layout stands in another place each time.
- A click putts toward the pointer at 2.5 px/s for each px of distance, at most 1600, slowing 380 px/s². Sand slows 3.5 times as quick, ice 0.36 times. Boards and bumpers keep 88%. A click within 24 px of the ball does nothing. The next putt waits until the ball lies still.
- The ball drops within 28 px of the cup under 560 px/s. Dots show the first 0.4 s of the way, the ring round the ball its power.
- Bars slide by the clock every 3.6 s. A windmill's four arms make a quarter turn in 1.1 s. Both stand on a low ridge no ball can rest on.
- A slope pulls 320 px/s² along its arrows. A pipe takes a ball within 26 px and throws it out 0.45 s later at 480 to 820 px/s; some holes are greens joined by pipes only. Water puts the ball back where it was putted after 0.7 s, and the putt counts.
- A roll is worked out once at 120 steps a second (`rollOf`), so the view holds only where from, speed, time and putts. A putt counts by what its player saw, and the page rolls your ball at your click.
- A hole closes 150 ms after everyone present is in, else after 18 s once all balls lie still.
- The fewest putts pay 6, then 5, 4, 3, 2 and 1 for the rest, the first in 1 more, a ball not in 0. Ranked by points; the most holes in one putt, 1 at least, feed Hole in One.
- Pointers are hidden, rivals' balls half clear.
- The places: a windmill garden, a castle court with a moat, a lagoon with a whale, a snowy village, a desert with red buttes and a candy land with a gingerbread house.

## Duck Line (70 s, `run`, levelled)

- Touching a duckling (32 px) puts it at the end of your line, which follows the way you came: the first 54 px back, then 34 px apart. Your own nest (70 px) takes the whole line: 1 each, double from a line of 5.
- Swimming through a rival's line frees the one touched and all behind it where they were. Anyone may take them after 150 ms, their old mother after 1 s. Heads bump and a dash shoves.
- Opens with 6 loose ducklings plus one a player. A new one comes every 2 s divided by the present players while fewer are loose, 26 at most with lines counted, announced, on the best of 8 spots away from runners, nests, ducklings and everything solid, near each nest in turn. Loose ones paddle a figure of eight every page works out (`paddledAt`).
- 12 ponds (`ponds`) from islands, rocks, reed beds, logs, swimming rafts, jetties and moored boats: one big island, a narrow middle, a ring of stones, two jetties across. The seed picks one, mirrors it (`turn`) and gives it one of 4 waters (`tone`); the view holds those three numbers.
- Nests lie round the pond where it leaves room (`nestsOf`) and are dealt to the seats by the seed, since some pay a little less than others.
- The view holds only how long each line is. Host and pages keep the way each runner came (`Wake.ts`) and put the ducklings on it; a page that just came back sees a line bunched until its mother moves.
- Touches and cuts are judged at the moment the slowest page shows, 100 ms at most (`mostBehind`).
- The line of someone Away or gone comes loose.
- Ranked by points; the longest line brought home, 3 at least, feeds Mother Goose.
- The place: a village pond in morning light, with a mill and its turning wheel, an arched bridge, reeds, lily pads, a rowing boat and dragonflies. Every player is a mother duck under their shape.

## Hot Potato (90 s, `point`)

- Everyone sits in a ring. The first thing is lit 600 ms after Go, for whoever has held least. One is in play for every two players still in, 4 at most, a new set's a second apart.
- The things are the 144 pictures of `Pictures.ts`, the potato first and none twice in a game (about 12 with 2 players, 27 with 10). Every other one is one of 40 with a twist, said on a sign for 2.4 s: a clock shows its time, a frog hops on by itself after 1.8 s, a crown pays double, a jellyfish cannot be thrown for 1.2 s, a bowling ball flies 1 s, a bomb lives 2.5 to 5 s, a bone may go straight back, a cactus pays nothing. Five things share each twist (`twisted`).
- Holding pays 1 every 0.5 s, worked out on each page from the view's times. A click within 100 px of a rival's seat throws, 450 ms in the air, never straight back to the thrower unless two are left.
- A thing lives 3 to 10 s by chance, shorter in bigger parties so 3 sets fit, and a set only starts when it can finish within the 90 s. It glows and beats faster with age; the view holds no burst time before it is announced, 150 ms ahead, but the clock's.
- A throw by seen time before the burst counts although it arrives after; the burst is settled 150 ms later. Whoever holds it, or is about to catch it, is out and keeps half of what they held for in this set, rounded down; two that burst in one hand cost one player. Everyone else still in gets 2, the last one left 3 more, then a new set starts with everyone.
- The next thing comes 1.5 s after a burst. One held by an Away or gone player jumps on and lives 1.5 s at least after it lands. Alone, nothing pays.
- Hidden pointers. Ranked by points; the longest hold of 2 s or more that ended in a throw feeds Cool Hands.
- The place: a garden party round a smoking barbecue, with an apple tree full of lampions, a picnic table and a dog that follows the thing and jumps at a burst.

## Big Fish (70 s, `run`, levelled)

- Everyone starts at 10 kg and never drops below it. Speed falls from 900 px/s at 10 kg to 500 at 70 kg. Body radius is `12 + 5.7 * sqrt(kg)`, and rocks keep a fish as far off as its body is wide.
- 7 waters (`waters`), each also mirrored: a coral reef, a wreck, a canyon, sunken ruins, under the ice, hot vents and below a pier. Each lays up to 4 rocks, masts, columns or piles from the seed, at least 112 px apart so the heaviest fish fits between, and one hiding place.
- Only a fish of 20 kg or less swims into the hiding place. In there no bigger fish, shark, jellyfish or puffer fish gets it. Whoever grows in there can still leave.
- Fry come in shoals of 8 worth 1 kg each, at most 9 new shoals at a time, and swim round the rocks. They are placed from the seed and the clock, so only the eaten ones are sent.
- Bream weigh 13 to 34 kg, are worth 3 and cross at 220 px/s. Only a heavier fish can eat one.
- Food counts in full up to 15 kg, then `(15 / weight) ** 1.4` of it, so the light catch up.
- A fish 1.3 times as heavy bites a fifth (at least 1 kg). The victim is pushed away, stunned 0.6 s and safe 3 s, 4 with 3 or 4 players and 6 with 2. The biter chews 2.5 s before its next bite. A fish at 10 kg is too small to bite. No bumps.
- The shark comes at 6 s, then every 9 s outside a happening. Its red lane shows 1.2 s ahead, aimed at where the heaviest fish was. It swims 760 px/s and takes a third, never from a 10 kg or safe fish.
- 3 of 6 happenings (`happenings`) a game, at 11, 30 and 49 s, each told in a few words: a pack of three sharks after the three heaviest, a whale that drags along whoever swims beside it and leaves fry behind, 11 jellyfish that sting a tenth off, golden shoals worth 3 a fry, 30 sinking crumbs, and a puffer fish that takes a fifth within 300 px when it bursts 2.6 s later.
- Everything moving is judged at the moment the slowest page shows, 100 ms at most.
- Ranked by weight; the most bites, 1 at least, feed Food Chain. A lucky star lands in open water.
- The place: sunlit water with light shafts over a painted sea floor, a passing turtle, ray or penguin, and swaying kelp at the reef and the pier.

## Timber (4 trees, `point`)

- 15 s a tree and 3 s between them: the old one falls, the next lands and is named. Everyone chops their own copy of the same 200-piece tree. Points and the row of clean chops carry over.
- Four of 16 kinds a game (`woods`), none twice, the next always in another of 5 places. Each has its own bark, branches and pattern: bare pieces between branches, how many follow on one side, how often the side turns.
- A click left or right of the middle moves you there and chops, at most every 80 ms. The first 3 pieces are bare, and a left and a right branch never follow each other, so there is always a way through.
- A piece is 1 point, a golden one 3: 1 in 14, up to 1 in 6 on an apple tree or a palm. A third of the frozen fir is iced: two chops, 2 points.
- Stepping into the lowest branch chops nothing. A branch coming down on your side takes the piece without a point. Both leave you dizzy for 1 s.
- `pressed` is shared by host and page: your chop shows at your click and counts by its seen time.
- The whole tree is in the view from its start: a modified client's limit.
- Someone watching sees the leader's tree.
- Ranked by points; the longest row of chops without a bonk, 40 at least, feeds Tree Surgeon.
- The place: a lumber camp with log piles, a sawmill with a turning wheel and smoke and logs drifting down the river, in an autumn valley, in snow, in summer, by the sea or at night.

## Ghost Munch (2 mazes of 40 s, `run`, levelled)

- A game takes 2 of 11 plans (garden, park, halls, avenues, round, diamond, hourglass, gates, keep, towers, face) and 2 of 4 looks (green, autumn, frost, blossom), filled in by the seed: 25 by 11 cells of 70 px, the same on both sides, joined and without a dead end. Starts shift half a table round in maze 2; the break takes 4.5 s.
- Runners go 430 px/s, pass through each other and keep the usual dash.
- A dot in every free cell, 1 point within 26 px, the nearer runner first. With a quarter left (`growShare`) a fresh set grows, announced 150 ms ahead.
- 3 ghosts, 4 from 5 players, 5 from 8, and one more in maze 2, never two of a temper, rise from the crypt in the middle one every 0.7 s. They go 280 to 350 px/s over maze 1 and 310 to 390 over maze 2, and pick the next crossing 150 ms ahead.
- Six tempers: the hunter chases the nearest runner, the sly one (top hat) aims 4 cells ahead of them, the giddy one (propeller cap) is 1.2 times as fast and turns at random 65 in 100 times (the others 22), the dozer (nightcap) naps 1.7 s at 1 in 5 crossings, the keeper (helmet) goes for lit lanterns, the fader turns nearly invisible.
- A ghost's touch (38 px) costs 3 points, never below 0, stuns 0.8 s and leaves you safe for 2 s from the touch.
- 4 lanterns in mirrored pairs: one pair lights 5 s into a maze, the other 11 s, each again 14 s after it was taken. The taker glows 6 s.
- Ghosts within 270 px of someone who glows turn blue, flee at 190 px/s from their next crossing and harm nobody. The glowing eat one for 4 points; it rises again 2.2 s later.
- Who glows takes up to 3 points from a rival they touch who does not, and stuns them.
- Ghosts are judged where the slowest page showed them, 100 ms back at most (`mostBehind`).
- Ranked by points; ghosts eaten, 1 at least, feed Ghost Eater. A lucky star lands in a free cell.
- The place: the hedge garden of a haunted manor at night; lit windows, moon, bats, drifting fog, lamp posts, statues, pumpkins.

## Mine Sweep (75 s, `point`)

- One shared field on a grid of 22 by 11 tiles of 68 px. 14 shapes (`shapes`) of 126 to 230 tiles in a pond: nearly whole, two islands, a ring, a heart, stairs, a bow, three diamonds, a windmill, a snake, a wave, a smile, six beds, a fish and an H, each turned left to right and top to bottom by the seed. No shape comes back within a game.
- 18% of a field's tiles are mines (`mineShare`). Three free 3 by 3 pockets or more, one at least in every part that stands alone, open at Go and reach the view 150 ms ahead; a field is only used when 8 tiles or more can be worked out at once.
- A tile pays 1. One without mines around it opens its neighbours too, 35 ms a step, unpaid. Paid tiles carry the opener's mark.
- A mine costs 3, never below 0, stays in sight and stops your clicks 2.5 s from when you saw it.
- The first by seen time gets a tile: a click that lands later but was seen earlier takes the tile and its point over. A click seen before the end counts up to 150 ms after it.
- A field with no safe tile left makes way for a fresh one of another shape and crop after 1.5 s, about 2 fields with 2 players and up to 7 with 10. With under 6 s left the game ends there.
- The view holds the shape's number and never a mine that has not gone off. Hidden pointers.
- Ranked by points; the most mines stepped on, 2 at least, feeds Big Boots.
- The place: a tulip field in spring with turning windmills, a canal with ducks and a boat, a farm and cows. The field grows grass, wheat, lavender, cabbage or pink tulips, with water lilies around it.

## Broadside (70 s, `run` with `steer`)

- Ships sail at 300 px/s and turn 2.2 rad/s. Ships that touch push apart, without a stun.
- Right click fires 3 balls from each side, every 1.6 s at most. They fly 320 px at 640 px/s and stop at an islet's sand.
- A volley hits a ship once: 1 point and one of its 3 planks. The third hit sinks it for 2 more.
- A sunk ship is back 1.5 s later on the roomiest of 8 open spots, safe for 2 s.
- Crates come from 5 s, every 6 s, 3 at most, announced ahead. They pay 2 to the first to touch by their own clock.
- 5 to 7 islets from the seed, 3 or 4 beside a whirlpool or a long reef, at least 150 px between reefs and from the shore, on one of 4 coasts: palms, a fjord, jungle or desert.
- 2 of 6 perils (`perils`) a game, one from Go and another from 35 s, each told in a few words. A long reef is part of the layout, so it only comes first.
- A whirlpool pulls every ship within 215 px in and round, and the crates float up in its middle. A long reef leaves two or three narrow ways. Fog hides the ships under its three drifting banks from everyone else (`hidden` marks).
- 7 powder barrels: a ball or a ship sets one off, and every ship within 118 px loses a plank, 1 point each to the gunner and 2 more for sinking, never for the gunner's own ship.
- A fort fires at where the nearest ship is heading every 2.3 s, and a kraken raises up to 3 arms every 4.6 s. A red ring shows 1.3 s ahead and costs whoever stays in it a plank, for nobody's points.
- A volley counts from the gunner's click and hits where the target saw it, 100 ms at most each way. Your own volley shows at once.
- Ranked by points; the most ships sunk, 1 at least, feed Sea Dog. A lucky star lands on open water.
- The place: a lagoon seen from above with sandy islets, a stone fort, a hut with a jetty, the shore of its coast all round and gulls. Damaged hulls show holes and smoke.

## Great Minds (10 rounds, `point`)

- 160 questions in 10 groups of one flavor (love, crime, fear, contests, jobs, clothes, food, travel, magic, home), one of each group a game in a fresh order. 144 pictures (`Pictures.ts`: Draw and Guess's 63 and 81 more), 42 of them a game, none twice.
- 3 cards in rounds 1 and 2, 4 up to round 6, then 5, announced, the first 600 ms after Go. The cards hang in an own order for each player, so "always the left one" matches nobody.
- One final pick within 7 s, by seen time. The round closes once everyone present picked or 150 ms after time, and the reveal takes 2.8 s.
- A pick pays 1 for every other player on the same picture, 2 with two players. The first of each matched group by seen time gets 1 more, or two players would always tie. Round 10 is doubled.
- The view says only who picked, `secret` your own pick; who was first is in the view at the reveal only. Hidden pointers.
- Ranked by points; the most rounds in the biggest group, 3 at least, feed Hive Mind. A lucky star lands beside the cards.
- The place: a tree house club room with the cards pinned on a cork board on paper of another color each round, fairy lights, a rope ladder, comics, a telescope and an owl in the porthole, where evening falls at round 5 and night at round 8.

## High Tide (70 s, `run`, levelled)

- Dry sand ends at x 380 and the sea rests at 1640, mirrored half of the time. Shells between pay 1, 2 or 3 by thirds. 7% are pearls worth 5 at the edge.
- A load counts on the dry sand. Speed is 560 px/s, less 14 per point carried, 360 at least. Runners bump and dash as usual.
- At the start and after each wave the sand is filled to 14 plus 4 shells a player. Between waves one more shows every `1600 / players` ms beyond x 800.
- 9 beaches (`beaches`), filled by the seed: open flats, boulders, a broken pier, groynes, a wreck, a harbour, sandcastles, dinghies and rock pools. What stands on the sand is run round and breaks the wave: right behind it stays dry.
- 11 waves of 9 kinds (`everyWave`) in a shuffled order, none twice in a game, the first always a plain one at 4.5 s. The pauses shrink from 3.2 to 1.2 s, 10 or 11 waves a game.
- Plain, slanted either way, with a gap, one long tongue, three tongues, double (it runs back once), big and slow, quick (1700 px/s), and from the top or the bottom side. The odd ones are told in two or three words. The sea draws back 0.6 to 1.2 s ahead in the shape to come.
- A wave is one entry (`kind`, `at`, `reach`, `spot`), announced 150 ms ahead. `seaAt` and `sideAt` work out its edge on every page and the host.
- Whoever it catches loses the load, is stunned 0.7 s and washed up the beach. Water running out catches nobody.
- The wave is judged where the slowest page shows it, 100 ms at most.
- Ranked by points; the biggest load brought in at once, 3 at least, feeds Beachcomber. A lucky star lands on open sand.
- The place: a bay at low tide with ribbed sand in one of 5 tones, a shore of beach huts, cliffs, stalls, dunes or a quay, a lighthouse, rock arch, tall ship or island at sea, and gulls.

## Gone Fishing (65 s, `point`)

- A click drops your hook straight down at your pointer, 750 px/s down and up. It takes the first catch it meets, one at a time; the next drop waits until the line is up.
- One of 6 waters a game (`waters`), each with its own six catches, look and trick: a mountain lake; a reef whose coral stops hooks and hides fish; a river where all swim one way and faster; a frozen lake with 7 holes, the nearest one takes your line; a harbour with 3 boats to fish around; a deep sea where hooks and your own lamp light up the fish.
- The depths and worths are the same everywhere: 1 (y 384 to 452), 2 (506 to 606), 3 (660 to 772), golden 6 (856 to 892), a shoe 0 and reeled in at 260 px/s, a stinger 0 and holds the line 1.5 s. Shares about 35, 30, 19, 8, 5 and 2%.
- 1.1 plus 0.3 fish a second per player, the water stocked during the countdown, and two shoals of the 2s or 3s (8 plus 0.7 a player) at about 20 and 43 s. A fish reaches the view 150 ms before it swims in; its place follows from seed and clock alone.
- `haulsOf` works every drop out afresh by seen time: the earliest meeting takes the fish, a tie goes to the nearer hook. A catch pays once it is up, never before a click 150 ms late could still change it.
- A click up to 40 ms before the line is up counts. Drops before the end still count, so the game ends once the last line is up (up to about 7 s later).
- Away players' hauls score nothing; a leaver's fish swims on.
- The deep sea's darkness is only drawn: a modified client's limit.
- Ranked by points; the most boots, 2 at least, feed Boot Collector.
- The place: a jetty on barrels, piles or stone, or an ice floe, over clear water with light shafts, weeds and something sunken, before peaks at sunrise, palm islands, a wooded bank, snowy pines, a harbour town with a lighthouse, or the open sea at night.

## Midnight Snack (70 s, `run`, levelled)

- One of 5 kitchens (floor and rug) with 7 or 8 pieces out of 14 kinds of furniture, no kind twice, 124 px apart at least, and a mouse hole for everyone; every hole is safe for everyone within 44 px.
- 5 plus 2 crumbs a player lie about, 1 point each within 29 px, the nearer runner first; an eaten one is replaced 1.3 s later, announced 150 ms ahead. A cheese worth 4 (38 px) comes 5 s after Go and 5 s after each one eaten, rung with `signal`.
- One cat, two from 5 players (`twoFrom`), and one more 37 s in, never two of a temper. They walk between stands with a free way: 135 to 260 px/s over the game, turning 1.5 to 2.7 rad/s.
- Five tempers: Major walks the same loop (25 degrees to either side, 430 px ahead), Mochi naps 2.3 to 3.4 s and sees nothing then, Ginger is 1.5 times as fast with a narrow look (18 degrees, 480 px), Pepper looks both ways where she stops (400 px), Luna turns a full circle before each run (22 degrees, 560 px).
- A cat also sees 58 px all around; furniture blocks it. 150 ms in its sight (`noticeFor`) is caught: 3 points at most (never below 0), back to your own hole, stunned 0.8 s.
- Three of 5 happenings a game, at about 14, 27 and 53 s, named in a notice: Lights On (1.5 s of flicker, then cats see the whole room for 3 s), Plate Down (they run to it and stare), Cookie Jar (6 crumbs and 1 for every two players, never replaced), Lullaby (they sleep 4.5 s), Lights Out (they see 230 px for 7 s).
- The whole walk is made at the start and sent in the view, so every page draws the same cats (a modified client's limit: it could read the route).
- Cats are judged where the slowest page showed them, 100 ms back at most (`mostBehind`).
- Ranked by points; times caught, 2 at least, feed Cat Toy. A lucky star lands on the free floor.
- The place: a kitchen at night; moonlight through two windows, the fridge ajar, a glowing oven, a sleeping clock, bowls with the cats' names. Players wear mouse ears and a tail.

## Jelly Pop (66 s, `point`)

- Three shared boxes of 22 s each on a grid of 18 by 9 jellies of 84 px. 12 shapes (`shapes`) of 94 to 162 jellies with blocks of chocolate in the rest, each perhaps mirrored. The first box falls; the other two slide up, right or left, each another way (`ways`). Arrows at the edge show where new jellies come in.
- Five colours a game, each as one of three kinds (`looks`), so 15 kinds and 243 sets. No group is over 6 in a fresh box; a new jelly copies a neighbour 12% of the time.
- A group of 2 or more pays its size squared over 4, rounded down: 1, 2, 4, 6, 9 for 2 to 6. Pointing at a group outlines it with its worth. A lone jelly stops your clicks 0.4 s.
- Every 5 s at most one new jelly is a bomb or a rainbow. A bomb takes the eight around it and pays for all of them, a rainbow belongs to every group it touches and goes with the biggest when clicked itself.
- A click is judged on the box that player still saw (kept 1.4 s, looked up by their lag) and on jellies where they are drawn while sliding.
- A pop shows at once and pays 150 ms after it was seen, to the first by seen time.
- The next box, or a fresh one when no group is left, comes in at once and is worth nothing to anybody.
- The view holds the box as a string, the number of its layout, the kinds and the pops of the last 0.9 s.
- Ranked by points; the biggest group popped, 5 at least, feeds Sweet Tooth.
- The place: a sweet shop's window with jars, lollies, a striped awning and a brass machine that puffs as it refills the box.

## Balloon Bash (4 rounds of 25 s at most, `run`, levelled)

- Three balloons (22 px) trail 62, 106 and 150 px back along the way their runner came (`Wake.ts`), swaying by the clock. Before anyone moves they hang beside their runner.
- Only a dash pops (its whole path counts, the usual 4 s wait), one balloon a dash, the very one it went through, for 1 point. Your own are safe from you. The popped player is safe 2 s under a shield. Heads bump and a dash shoves. Popping by touch would end a round in 5 to 8 s.
- 18 meadows (`meadows`), each also mirrored, with bales, stacks, hedges, ponds, stone walls, trees and carts to run round. Every game opens on one of 6 plain ones, then meets one of 4 with each extra in any order, said under the round: strong wind pulls the balloons up to 76 px off the way, the last one most (`windOf`), thorns pop a balloon that brushes them, a small ring leaves little room. The view holds the meadow's number and its `turn`.
- From 12 s into a round a bird takes a balloon every 5 s from whoever has most, among equals whoever popped least, warned 1.5 s ahead by a cue, a whistle and a draining ring. It never takes a last balloon, a shield stops it, and neither it nor a thorn scores for anybody.
- The view holds which balloons are left, never where they are: host and pages work that out from the way they saw each runner come.
- Balloons and shields are judged at the moment the slowest page shows, 100 ms at most (`mostBehind`).
- Without a balloon a runner is out of the round, 1 point for everyone left. A round ends when one or nobody is left or at 25 s, when everyone left scores 1 for each rival left with fewer balloons. Everyone is back for the next. Away players are never popped or waited for.
- Ranked by points; the most balloons popped, 1 at least, feed Needle.
- The place: a hot air balloon festival from above by day, in the evening or at dusk, with striped envelopes half inflated at the edges, puffing burners, picnic blankets, bunting and a winding path over mown grass, stubble, poppies or rows of tulips.

## Plinko (8 rounds, `point`)

- 5 s to click a spot, changeable by seen time, then all balls drop 300 ms after the lock. Who picked shows at once, where only at the drop (`secret` is your own spot). No pick is no ball and 0 points.
- Nine slots pay 0, 1, 1, 2, 3, 4, 5, 7 and 10, shuffled each round and doubled in round 8.
- 16 kinds of board (`kinds`), none twice in a game, each filled and perhaps mirrored by a round seed in one of 6 colours. Four of the eight calm ones: rows, diamonds, waves, flowers, leaves, domes, funnels and rings. Four of the eight lively ones, from round 3: wheels, sliders, moving prizes, zigzag, bowls, bumpers, channels and pines. Every gap is wider than a ball.
- Wheels turn a quarter in 1.1 s and fling a ball on. Three sliders cross every 7 s. Moving prizes hop one slot on every second, and a ball pays what its slot is worth as it lands.
- Gravity 900 px/s², pegs keep 50% of the speed, rails 35%, big bumpers 72%, sliders 75%, balls 60% off each other. Balls on one spot drop one above the other, the first click lowest. A ball that gets nowhere for 0.6 s is nudged on, one still up after 6.5 s falls past everything.
- The whole fall is worked out once at 120 steps a second (`fallOf`), so every page draws the same one: about 3.5 s a ball, 9 s at most. Dots show your ball's first 1 s without the others.
- A modified client's limit: it could work out the fall before it picks.
- A ball pays as it lands, results stay 2 s. Ranked by points; the most balls in the best slot, 1 at least, feed High Roller.
- The place: a penny arcade on a pier at sunset, with chasing bulbs, a claw machine, two arcade machines playing by themselves and a ferris wheel in the window.

## Don't Spill (70 s, `run`, levelled)

- Touching the bar on the left gives a tray with 5 full glasses, or fills yours up. Carriers run 620 px/s; without a tray you run and dash as usual.
- 9 tables laid by the seed around one of 5 middles (nothing, fountain, pond, flower bed, hedge), all solid, on one of 4 terraces (sunset, night, day, dusk).
- Half as many tables lit as there are players and one more, 2 to 5. A tray within 86 px of a lit table, the nearer first, scores 1 a full glass; that table goes dark and another lights 400 ms later.
- Spilling (`sloshOn`, `tiltOf`): a runner's velocity is smoothed twice over 60 ms and compared with its own 150 ms average. More than 210 px/s apart (`sloshLimit`) tips a glass, the next 350 ms later at the soonest. An instant start at full speed costs 1 glass, a full turn back 1 or 2, a start over 0.6 s or a wide bend none.
- Three of 6 happenings a game, from about 10, 29 and 48 s, named in a notice: Dancers (3 couples waltz across for 10 s), Loose Dog (520 px/s after its ball for 9 s), Rain (slippery floor for 9 s), Gust (trays 1.8 times as touchy for 6 s), Toast (all 9 tables lit), Double Table (one lit table pays 2 a glass for 12 s, then another).
- A couple or the dog shoves whoever it touches, once in 0.9 s, judged where the slowest page showed it, 100 ms back at most (`mostBehind`). Their way is made at the start and keeps clear of everything solid.
- Your own page works out your tilt and the ring with the same function at once; the host's word counts for the glasses. Reports up to 30 ms late spill nothing on a steady run.
- Runners bump, so a shove or a dash spills a tray. An empty tray serves nobody.
- Away players and leavers lose their tray and score nothing.
- Ranked by points; trays brought with all 5 glasses, 1 at least, feed Steady Hands.
- The place: a hotel terrace by the sea; string lights, a lighthouse, sailing boats, a bar with bottles, potted palms, a band on a round stage in the corner.

## Switch Track (2 rounds of 35 s, `point`)

- The same 32 or 33 trains for everyone on their own tracks, 13 on the first table and 19 or 20 on the second. 14 plans (`plans`), every way to split one track over 5 stations with 4 switches, run left to right or right to left, with the stations in a random order. The second table is another plan in another land. The tunnel shows the next train's sign 1.2 s ahead.
- Trains leave every 2.3 s at first and about every 1.2 s at the end, at 264 to 414 px/s, never three alike in a row.
- A train in its own station pays 1, every fifth in a row 2 more. Another station pays nothing and starts the row over. The row goes on from the first table to the second.
- A click within 74 px turns a switch by seen time, on your own page at once. A switch stays put from 44 px before a train reaches it until 130 px after. All trains of a table are in before the next is laid, and a click seen before that is nothing.
- A train's place comes from the clock alone and its way settles at each switch. The last stretch takes 800 ms or more, so a late click is in before a train is judged.
- `secret` holds your own switches; the view holds the table, the trains from 1.35 s before they leave, and the points. Who only watches sees the leader's tracks. Hidden pointers.
- Ranked by points; the longest row, 5 at least, feeds Station Master.
- The place: a model railway on a big table in an attic, in one of 10 lands (`lands`): summer hills, snow, desert, autumn, islands, the moon, a town at night, jungle, candy or blossom, each with its own trees, houses and landmark.

## Spot the Difference (7 rounds of 14 s at most, `point`)

- Two pictures of 852 by 610 px hang side by side and differ in 4 places in the first two rounds and in 5 after that: something gone, new, another colour, half as big again or turned.
- 20 scenes (harbour, farm, living room, market, camp, reef, moon, snow, birthday party, savanna, castle, street, beach, kitchen, fairground, toy room, spooky garden, desert, stage and sky), each perhaps mirrored. The seed fills one from 22 to 25 places and 146 kinds of thing, 15 things in round 1 up to 21 in round 7. No scene comes back within a game.
- Every difference is 60 px across or more, 150 px from the next and at most 18% hidden. A click counts up to 14 px outside it, in either picture; your pointer shows in both.
- The first by seen time gets 1 point, a click landing later but seen earlier takes it over. Anywhere else in a picture stops your clicks 1 s; outside the pictures is nothing.
- A lamp for every difference hangs between the frames and lights up with its finder's marker.
- A pair reaches the view 150 ms before it shows, the first 600 ms after Go. A round ends 150 ms after the last find or after 14 s and the 150 ms wait, then 1.5 s with the missed ones ringed in amber.
- The view names the things in both pictures, so a changed client could compare them. Hidden pointers.
- Ranked by points; the most found in one round, 2 at least, feeds Nitpicker.
- The place: a gallery wall with gold frames, a bench, rope posts and a guard who dozes off.

## Number Rush (6 rounds, `point`)

- The same sky for everyone. Six of 24 kinds a game (`kinds`), two from each of three steps, never two alike: counting up or down, the alphabet, steps, stars by size; then letters backwards, months, words, Roman numbers, dice, clocks, even or odd only, spelling; then skies that turn, sway, tumble or twinkle, sums, and numbers with gaps.
- The stars of a round lie on one of 44 figures (7 to 16 stars, mirrored by the seed, none twice in a game). Once a round is over the lines glide into it for 0.9 s and it is named.
- The order shows for 1.2 s before each round, the sky itself reaches the view 150 ms ahead. The next star is never named. A sky turns 0.085 rad/s at most.
- A right star is 1 point and draws a line in your colour. A wrong one stops your clicks for 0.6 s; empty sky and stars you have are nothing.
- 1.15, 1.35 or 1.45 s a star by step, and 1.5 s. The first three to finish get 5, 3 and 1 more. A round ends 2.5 s after the third, once everyone present is done, or at the time, each limit with 150 ms grace.
- Clicks count by seen time, a moving star where its player saw it. `pressed` is shared by host and page, so a star lights at your click.
- The view holds how far each player is; every pointer is hidden.
- Ranked by points; the fastest finished round by seconds a star feeds Stargazer.
- The place: an observatory on a hill with an owl on its dome, a telescope on a tripod, the valley's lights, a dim milky way and a shooting star now and then. The night goes from dusk to dawn over the six rounds.

## Wind Shot (10 arrows, `point`)

- One arrow each in 7 s, all at once. It lands at the crosshair plus the wind, 32 px for each 1 of wind, which is one ring of a big or middle sized target.
- The wind is 1 to 7 from either side, shown by a sign, a sock and gusts. The crosshair sways 42 px sideways and 30 px up and down by the clock.
- In rounds 4, 6, 8 and 10 the wind turns once, 2.2 to 3.8 s in, by 3 at least. A plate counts down to it, the new wind is in the view 150 ms ahead.
- 16 targets (`kinds`), none twice in a game, each placed and paced by the seed. Rounds 1 to 3 are calm: a big target, nine shields, apples on straw men, a small one on a hill, two going up and down on a scale. Rounds 4 to 7 move: gliding, lifted, swinging, turning round, a boar behind bushes, two rows of ducks. Rounds 8 to 10 are wild: a wheel of plates, balloons, a hot air balloon flying off, targets popping up behind bales, pumpkins tossed over.
- Rings pay 10 down to 1, or 10, 8, 6, 4 and 2 on a smaller target. Anything else pays the number on it.
- Where everything is comes from one function of the time (`partsAt`), front to back, so a bush or bale in front takes the arrow. What counts is the crosshair, wind and target at the click by seen time (`shotOf`). Your page flies your arrow at your click.
- Shots stay out of the view until everyone present shot or time is up, only who shot shows. Then the arrows stick out with their owner's shape, what was shot in the air bursts, and cards show best first, 3 s.
- Pointers are hidden. Ranked by points; the most tens, 1 at least, feed Robin Hood.
- The place: a castle tournament meadow with striped tents, pennants that lean with the wind, a hedge and villagers behind a rope.

## Keepy Uppy (60 s, `point`)

- Everyone keeps their own balls up on the whole board. One ball at Go, more at 7, 18, 31 and 45 s, thrown in from a side, the same for everyone.
- A beach ball first, then four of seven others (`makes`), shuffled: a heavy ball that hardly rises, a slow balloon, a small tennis ball and a frisbee that fly far aside, a rugby ball that goes where it likes, a moon ball that leaves the sky for a while, and twins that the first kick sends apart as two balls. A new one shows its name as it comes in.
- A falling ball low enough can be kicked, which a ring shows, within 62 to 84 px of its middle. It goes up and away from the side it was hit on. A rising ball cannot be kicked, so clicking on wins nothing. Balls spring off the sides.
- A kick pays as many points as you have balls in the air. A ball that lands is back 2.5 s later.
- Gravity grows from 720 to 1080 px/s² (`quickest`) over the game, times the ball's own weight, set for a ball at each kick.
- A flight is a formula from its last kick (`placeOf`). A kick counts by seen time up to the splash, and the page kicks at your click with the same function (`kicked`).
- Your balls live in `secret`, the view only says how many each has up. Who watches sees the leader's.
- Pointers are hidden. Ranked by points; the most kicks in a row without a drop, 8 at least, feed Juggler.
- The place is one of four pools: a village lido with a slide, a tropical bay with a volcano and surfboards, a duck pond by a church, and a hot spring in the snow with a log cabin.

## Untangle (5 rounds, `point`)

- The same net for everyone, sized by 6 to 10 buttons over 17, 20, 22, 24 and 26 s. Built without crossings from the seed, then shuffled onto its start until at least 4 to 8 cross and no single move undoes it.
- Five of 10 weaves a game (`weaves`): a loose net, one with three buttons sewn fast, two nets in one, one long loop, a wheel, a ladder, a net without loops, a small hoop to stay inside, a bridge and a clover. Five of 10 starts (ring, star, grid, two rows, cross, arch, wave, spiral, triangle, heart) and five of 7 cloths, none twice.
- A click within 42 px lifts a button, the next puts it down, at least 76 px from any other and kept on the mat.
- Threads cross when they meet or one runs within 32 px of a button it is not sewn to. Those show in `colours.danger`, a second net's in pink.
- 4, 3 and 2 for the first three, 1 for anyone else who gets done. A round ends 5 s after the third, once everyone present is done, or at the time, each limit with 150 ms grace.
- Clicks count by seen time. `pressed` is shared by host and page, so a button lifts and drops at your click.
- Your own net is in `secret`; the view holds finish times and crossings left, and one solution once the round is over, into which unfinished nets slide.
- Ranked by points, a tie by the fewest crossings left over all rounds; the fastest net feeds Unraveller.
- The place: a sewing table by a window, a basket of wool with needles, scissors, spools, a pin cushion, a steaming cup of tea and a sleeping cat whose tail moves.

## Safe Cracker (6 safes, `point`)

- Everyone cracks their own copy of the same safe, announced, the first 600 ms after Go: 2, 2, 3, 3, 3 and 4 bolts with 14, 14, 18, 18, 18 and 22 s. A safe's numbers lie 15 or more apart.
- The pointer's angle round the dial turns it, 0 to 99. Within 18 of the next number the needle swings, wider and quicker the nearer, never saying which side, and the dial's ticks sound fuller.
- The first safe is plain, the other five are each another of 10 kinds with their own door and a sign: a slow needle (600 ms behind), a dial that turns 3 a second with its numbers, numbers that creep 1.8 a second, a needle that points the way, a thermometer over the whole dial, two lies that swing half as far, a needle that swings only while you turn, three rings of which one is right, any order, lights out.
- A click by seen time within 2 of the number slides that bolt back; one further off jams the dial 0.8 s. The 40 px in the middle of the dial takes no click.
- Each bolt pays 1 at once, the first three to open the safe 3, 2 and 1 more. It closes 150 ms after the third, once everyone present is done or 150 ms after time; the result shows 2.6 s.
- The view holds the numbers so every page moves its own needle at once: a modified client's limit, like Cup Shuffle's. `secret` holds your own bolts and jam, the view how many bolts each has, shown on their deposit box. Hidden pointers.
- Ranked by points; the fastest safe feeds Light Fingers. A lucky star lands on the walls or the floor beside the door.
- The place: a bank's strong room by torch light, with another of 144 pictures on the gold behind every door, deposit boxes, a lantern, a mouse and a sack with a hole.

## Blind Auction (8 lots, `point`)

- 50 things with their own picture, 8 a game. The same eight worths every game, 2, 4, 5, 6, 7, 8, 10 and 12 points, in a fresh order.
- Four of lots 2 to 7 are special, each another of 7 kinds, said on a sign: the mystery box (its worth reaches the view only once it is sold), the lowest bid wins, the winner pays the next lower bid, everyone pays, two for one (double the points), a chest of 60 coins instead of points, half price.
- One of each lot up to 5 players, two up to 8, three from 9, each to another bidder.
- 8 s to bid on a rail from 0 to the coins you have left, 100 at most, in steps of 5. A click by seen time sets the bid, a second click on it locks it, one elsewhere opens it again; your own page shows it at once. Once everyone present has bid it closes within 3 s, at once when all locked in, else 150 ms after time.
- Equal bids cancel out, the best one left wins. A pass or an Away or gone player's bid buys nothing. Everyone gets 10 coins with every lot after the first, so nobody is ever out of it.
- The view says who bid and who locked, `secret` your own bid; everyone's coins are shown. Hidden pointers.
- The reveal (3.4 s) raises the paddles from the lowest bid up, crosses the canceled ones at 1.15 s and drops the gavel at 1.5 s; scores and coins wait for the gavel.
- After the last lot every 20 coins left pay 1. Ranked by points; the most points for each coin in one buy feed Bargain Hunter. A lucky star lands on the paintings, the clock or beside the carpet.
- The place: an old auction room in one of four colors by seed, with the lot on velvet under a lamp, a walrus with a gavel, paintings, a grandfather clock and chairs seen from behind.

## Boss Battle (120 s at most, `run`, levelled)

- A golem fills the middle of the arena, a solid pillar of 150 px, with 10 health and 30 more for each present player. One of four comes by the seed (Grumpy, Molten, Frozen, Sandy), each with its own colours and arena light. Glowing crystals (2, 3 from 6 players and 4 from 9) ride slowly around its rim: touching one (34 px) is 1 hit, reaching it in a dash 3, and either throws the runner back about 375 px, so nobody camps. A hit crystal grows back 0.65 s later at the best of 8 spots away from the others and everyone present. The last hit pays 3 more.
- Four stages (Awake, Angry, Wild, Furious) of a quarter of its health each, and no hit takes it past the end of a stage. Between two stages it roars for 1.8 s, which clears every attack and throws everyone near it back.
- A fight knows 5 of the 6 attacks, picked by the seed, 2 in the first stage and one more in each after it, so no two fights are alike. The first comes 3 s in, all are announced, and each known one comes once before any comes again:
  - Stomp: three green lanes (0.32 rad to each side) light up for 1.1 s, then a ring runs out at 560 px/s and catches everyone outside them, one ring per power 0.95 s apart, each with lanes of its own.
  - Beam: power and one arms glow with arrows the way they will turn, then burn and turn 3.2 s at 0.8 rad/s.
  - Slices: every other of 8 slices bursts, then the others, power and two beats 0.95 s apart.
  - Slam: everything within 400 px of its middle.
  - Rocks: power and two volleys 0.55 s apart, one near each present runner and one anywhere, onto their shadow (84 px).
  - Hunter: a boulder (48 px) rolls after the nearest runner for 5.2 s at 380 px/s, two from 6 players.
- Each stage rests shorter (1.5, 1.2, 0.9, 0.6 s), warns shorter and moves quicker (up to 1.24 times), with power 1, 2, 2 and 3. From the third on rocks or a hunter run alongside another attack, never two that cover the ground at once.
- Being hit stuns 0.8 s, costs 1 point, never below 0, then shields for 1.5 s. Crystals and attacks are judged at the moment the slowest page shows, 100 ms at most. It ends 2.6 s after the golem falls or at 120 s; bots of 2 to 10 beat it in 56 to 82 s. Hard, but mostly won (the owner's rule).
- Ranked by points, so whoever hit most wins most, and beating it gives everyone who played a star more (`bonus`). The most smashes, 2 at least, feed Giant Slayer.
- The place: a ring of old flagstones with worn signs in a clearing at dusk, between pines, torches, a broken gate and a stone head. The golem watches you, winces at every hit, cracks open as its health goes and ends with its eyes spinning; its bar under the top bar shows its name, its stage and where each stage ends.
