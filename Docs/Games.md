# LetsPlay, The Games

How a game is built and every rule of Cursor Party and Treasure Trail as they are now. It binds every game change: read it before touching `Scripts/Games`, `Board.ts` or the game tests, and keep `Scripts/Games/Contract.ts`, its contract as types, in step with it. Sizes, colours and tuning values not named here live in the code.

## How A Game Runs

- The host's page runs every game and is the only judge; every other page draws what it is sent and reports its own mouse. `Board.ts` knows nothing of a game beyond its contract.
- The host steps the state 60 times a second on a worker's beat (`Beat.ts`; the page's own timer only where no worker runs), a fixed 1000 / 60 ms a step whatever the page draws. After a hitch it catches up 5 steps at most and drops the rest from its clock (`clockNow`), so games read an even `now`.
- A game module is pure: state in, state out, no DOM, timers, `Date`, `performance` or `Math.random`. Time arrives as `now` (the host's clock in ms) and chance from the seeded `random` it was started with (`Random.ts`), one seed a round for every layout, spawn, crash moment, board and die, so a seed replays a round exactly and `node Tests/games.ts` runs every rule in Node. Game files are ES modules, loaded by the page and by Node as they are.
- Layouts come fresh from the seed every game (the maze, Cursor Tag's pillars, the hill's wander, Steady Hand's path, Slalom's course, Lap Dash's posts and pads, Jaywalk's lanes, Blend In's crowd and pedestals, Treasure Trail's special spaces and gems), each checked or built fair (solvable, room to pass, catchable) before use, and travel in the view so every page draws the same.
- The host sends each page what changed in its public view since that page's last, as a patch of fields set, dropped and changed inside objects, together with that player's secret, checked 20 times a second and at once when the secret changed, so a panel never reads a new secret against an old view. A page joining late or coming back gets the whole view as a patch from nothing. Keep what changes every tick small and big things (a maze, a board) unchanged once sent: the party's check holds a mini game's view under 8,000 bytes (Maze Race 9,000, Light Trails 16,000).
- Runner and pointer positions (`dots`) go to every page 60 times a second as whole pixels, each spot with its age. Every page draws the board itself on a 1920 x 1080 canvas scaled to its window; no picture travels, so it is sharp at any size and costs a few kilobytes a second.
- A page draws on the same number of screen refreshes every frame: each refresh up to 165 Hz, every second or third above (120 frames a second at 240 and 360 Hz).
- Your own runner or pointer moves on your screen at once (`Runner.ts`, the code the host checks with); the host corrects it only when it lands more than 20 px from its own.
- Everyone else glides on every page, the host's too. A report carries its frame's time on the host's clock, turned into its arrival by that player's quickest trip of the last 2 s. A page keeps each player's last 8 moves and draws them 50 ms behind its clock on a straight line between the two around that moment, holding the newest when only older ones are left. The fixed 50 ms rides out about 20 ms of jitter each way; past that a frame catches up now and then.
- A page's clock is the host's time from the quickest message of the last 2 s plus half the quickest round trip, so one slow packet moves nothing.

## The Files

- `Scripts/Games/Random.ts`: `seeded(seed)` gives `random`, `between`, `whole`, `pick` and `shuffle`.
- `Players.ts`: the 10 shapes and 10 colours (number 7 violet `#a78bfa`, so light blue only ever means the accent), `looks` (each seat's own pair, kept until it claims others, also Memory Lights' pads), `lookOf` (the look a player claimed, set on every page by `useLooks`, else the seat's own), `placementPoints`, `drawShape`.
- `Theme.ts`: board size, every colour, size, depth and time the games use, and the shared drawings (Drawing).
- `Runner.ts`: speeds and sizes, `step` (toward a target, or along a heading when steered), `accept` (the host's check of a report), `sweep`, `touches`, `keepOut` (a pointer pushed out of walls), `bump` (returns who shoved whom).
- `Scripts/Sound.ts`: every sound a synthesised tone or a run of two to four, and seven quiet loops from one table (`tracks`: `party`, `chase`, `tense`, `think`, `dance`, `podium`, `board`); a new loop fades the old one out.
- `CursorParty/CursorParty.ts`: the party and `partyOf`, which makes Cursor Party and, with a board, Treasure Trail; `Awards.ts` the awards and `drawAwards`; `TreasureTrail.ts`, `TreasureMap.ts` (the boards and their rules), `TreasureScenery.ts` (each map's drawing) and `TreasureDie.ts` (the die); and one file a mini game, in lineup order.
- `Tests/games.ts` and `Tests/Games/*.ts`: every rule below. `GuideDialog.razor.cs` and `wwwroot/Guide`: the Games Guide, its pictures drawn by `Tests/guide.mjs`.

## The Contract

`partyOf` makes both games from one party: Cursor Party (`CursorParty.ts`'s default export) and Treasure Trail (`TreasureTrail.ts`, the same party with a board). Each is one `GameModule`:

| Member | What |
|---|---|
| `id`, `title` | `cursorParty`, Cursor Party; `treasureTrail`, Treasure Trail |
| `fewest`, `most` | 2 and 10 players |
| `lengths`, `maps` | What the host picks in the lobby, each a `Choice` (`{ id, title, about }`), the first the default, `about` shown on the right of its row: Short, Long and Marathon for both, and Treasure Trail's three boards. A game without one leaves it out, and the lobby hides an empty list |
| `start(players, { seed, now, length, map })` | A new state. `players` is `[{ slot, name, away }]` in slot order, the host slot 0; `away` marks someone Away and not Ready at the start, who watches the first round (a Ready player is never Away then). An unknown `length` or `map` means the first |
| `input(state, slot, message, now)` | A message from that player's page |
| `tick(state, now, positions, lags)` | Steps the game. `positions` is `{ [slot]: { x, y, dashing, from } }` for every `point` or `run` player as the host accepted them, `from` where a runner stood the tick before (never on the wire); a levelled mini game gets them all of one age, each `from` where it was shown the tick before (Fair Play). `lags` is `{ [slot]: ms }`, how far behind the host each player sees |
| `view(state, now)` | What every page may see, JSON only, never a secret (no crash moment). `music` names the loop every page plays (`null` for none): a mini game's `track` while it plays unless its view says `music: false`, and `podium` through the podium and the awards |
| `secret(state, slot, now)` | What only that player may see, or `null`: a mini game's secret while it plays (Lone Wolf's pick) |
| `control(view, secret, slot, now)` | How that page's mouse works now (Control), from the view and secret alone, so every page works it out and the host checks with the same answer |
| `panel(view, secret, slot, now)` | The card over the board on that page, or `null` (Panels) |
| `draw(context, view, secret, page)` | Paints the board in board pixels, runners excluded. `page.clickedAt` is this page's last left click as the host will judge it, two frames before the page drew it (a page's clock runs a frame ahead and a click counts a frame back), so a pointer game shows your click at once where the host will land it (Tower Stack, Spin Jump) |
| `join(state, player, now)` | A late joiner watches until the next mini game or round, then plays from the lowest score. A seat freed during a game waits for the install that left it (`returning`, matched on `InstallId`, never on the name); a newcomer gets a seat nobody played in while one is left (`Party.ts`), and in a freed seat takes nothing of the leaver's: no results row, choices or Away time toward the awards, and in Treasure Trail no pawn, treasures, snare or go in a turn under way (`forget`) |
| `leave(state, slot, now)` | Gone for good after 30 s without coming back; their score stays on the board |
| `away(state, slot, away, now)` | 60 s without input: skipped for choosing, rolled for at once on the board, still in the standings |
| `over(state)` | True once the podium has been shown long enough |

`state.effects` is an array the module pushes to and `Board.ts` empties each tick:

| Effect | Meaning |
|---|---|
| `{ slot, kind: "snap", x, y }` | Put that runner here, on the host and on that player's page alone, and move their aim there too; the host's own speed corrections (`correction: true`) leave the aim alone. The board numbers every game snap per runner (`number`, corrections not counted) and sends the last with each page's view; a page sends the last it applied in every `run` report (0 before any), and the host drops a report carrying another (a dash on it still counts), so a report sent before the page saw the snap never drags the runner back |
| `{ slot, kind: "push", x, y }` | A shove: a velocity in px/s added to the runner, fading out over 0.5 s, so it carries a quarter of the speed in px |
| `{ slot, kind: "stun", until }` | The runner stops steering until that host time; a shove under way still carries it, on the page and in what the host accepts |
| `{ kind: "sound", name, slot?, at? }` | A sound `Sound.ts` names. With `slot` it plays on that player's page alone, without on every page. With `at`, a host time ahead, every page plays it at that moment on its own clock, and one arriving more than 250 ms late is dropped, never played late |
| `{ kind: "note", text }` | A line for the host's log, such as a round or mini game starting and its result; never a secret before every page shows it |

### Control

`control(...)` returns `{ mode, ... }`:

| Mode | The page | Sends |
|---|---|---|
| `none` | The normal pointer, for panels | Only panel messages |
| `point` | Your pointer shows as your shape to everyone; left clicks count | `{ kind: "point", x, y }` 30 times a second while it moves, and `{ kind: "click", x, y }`, judged at the moment that player saw it |
| `run` | Your mouse steers your runner; a left click locks the pointer to the board (`Click to capture your mouse` until then, below any notice the game shows), Escape frees it, right click dashes | `{ kind: "run", x, y, dash }` 30 times a second (2 ms of slack on the 33 ms, or a 60 Hz screen reports 20), `dash` true on the report that starts one |

`control` runs on every page every frame, so it returns what the view already holds. Extra fields: `walls` (rectangles and pillars, solid for `run`), `speed` (px/s, the runner's 900 by default), `at` (where a runner starts), `frozen` (no move or dash; a click still captures the mouse, and the aim waits, so the runner stands until the mouse moves), `capture` (a left click in `point` mode captures the mouse too; the ready screen sets it before a runner game) and `steer` (`{ turn, heading }`: the runner always moves along its heading, turning toward the pointer at most `turn` rad/s). A pointer never sits inside a wall: your page and the host push it out with `Runner.keepOut`, a click too, before the game sees it.

`Board.ts` passes a game only checked clicks, `{ kind: "click", x, y, lag }` (`Click`): `lag` is the ms that player sees behind the host, half the quickest of their last 8 round trips plus a frame (the frame alone, 16, for the host, whose page clock runs that frame ahead like every friend's), held to 0 to 150 by `setLag`. A game reads a click with `isClick` and takes `lag` as it comes, never capping it again. The board checks every `run` report with `Runner.accept` before `tick` sees it. A tick's `lags` add the 50 ms glide on top of `lag`, since every page sees other runners that far behind, and each game caps its own window, so `lags[slot] - lags[0]` is the lag beyond the host's in full; a click keeps `lag` alone, its target not glided.

### Panels

`panel(...)` returns `null` or a glass card over the board:

- `title`: short Title Case, no end punctuation (`Pick the Next Game`); `text`: one optional line under it (`Sam is Choosing`).
- `columns`: optional table headers (`Result`, `Stars`, `Total`); a table keeps one column of rows whatever the count, each row's `cells` right aligned in columns 220, 100 and 100 px wide and the label fitted into what is left.
- `items`: `[{ id, label, detail, cells, slot, state, message }]`; `slot` shows that player's shape and colour beside the label; `state` is `on`, `off`, `red`, `orange`, `win` or nothing; clicking an item with a `message` sends it to the host.
- `action`: an optional `{ label, message }` button at the bottom right; `endsAt`: the host time it closes, drawn as a countdown.

### A Mini Game

Each mini game in `Scripts/Games/CursorParty` exports one `MiniGame` that only the party calls: `id`, `title`, `rule` (one line, 70 letters at most, no end punctuation), `blurb` (its line in the choosing panel, 34 letters at most), `track` (its loop), `mouse` (`run` or `point`, said on the ready screen), `level` (judged on level ground), `noticeTop`, `start(slots, random, goAt, spots)`, `tick`, `click`, `view`, `secret` (handed to its `draw` as `page.secret`), `marks`, `control`, `draw`, `scoreOf` (its score pill), `done`, `standings`, `resultOf` (what a player did, said whole for the results table) and `award` (`{ title, lines, lowest, entries }` with its two funny lines, or `null`).

### Drawing

- `Theme.ts` holds one value for each measure and time (font `sizes`, `strokes`, `alphas` applied by `alpha(colour, share)`, `markers`, gaps; fades 150 ms and presses 120 ms eased out, a reveal 1.5 s, a fade out 1 s). Use it for everything, so the same thing looks the same in every game.
- It copies the shared look by hand: the surface `#2a2a2a`, text and lines in white at set shares, the accent `#b1d1fe`, amber `#f5b544`, MudBlazor's red `#f64e62` and green `#0bba83`, Nunito, and `AppTheme`'s two shadows, each a contact shadow under a wide one, drawn as 12 soft rings a layer round the outline, never with `shadowBlur`, every shadow of a layer before what it lifts. Change it with `AppTheme`.
- Every mini game and phase draws `drawHud` on top: the title left, the rule in the middle, the time left right (its ring turns amber in the last 10 s), 48 px in from the sides (`edge`) like the score pills, clear of the rounded corners. A pill shows shape, name and score, a wide score shrinking rather than reach the shape; past 8 players every pill shows shape and score alone (`namedPills`).
- `durationText` writes a time as `0.3s`, `45s`, `1m5.2s`, `1h2m` or `180ms`; `countText` a number and its noun (`1 Hit`, `3 Hits`); `timeText` the countdown clock (`0:42`).
- What never moves is painted once to its own canvas at the board's size and drawn back each frame (`drawLayer`): Treasure Trail's ground and its spaces, so a richer map costs nothing a frame (0.45 ms with 10 players, 0.56 ms before, `guide.mjs --time`).
- One helper for each thing several games show (`drawRound`, `drawCue`, `drawMusicCue`, `drawResultCards`, `drawFinds`, `drawPop`, `drawZone`, `drawShield`, `drawGlow`, `drawProgressRing`, `drawFinish`, `drawBetweenRounds`), and notices sit below them (`belowRound`, `belowCue`). Result cards narrow past 8 players so 10 fit, and a wide value shrinks rather than lose digits. A fade the view cannot time, a hover or your own pick, starts when the page first draws it (`shownFor`).
- Shape and colour always go together (`lookOf(slot)`), so no player is told apart by colour alone.
- `Board.ts` draws runners and pointers after `draw`, each its shape in its colour with the name under it: everyone else at 80% (without a shadow, which would show through) and your own at full. A game changes how one looks through `view.marks = { [slot]: { ghost, it, frozen, stunned, knocked, hidden } }`, and an Away player fades on top of that mark, so one a game hides stays hidden.
- Gold stars circle anyone `stunned`, `frozen` or `knocked`, and an amber ring bursts round them on every page; your own stun shows them at once and flashes the board's rim red. A moving runner shows a soft chevron toward its heading, and a dashing one leaves three fading copies behind it.

## Fair Play

- Runner: your mouse steers a runner that chases your pointer at 900 px/s on the board, the same for every mouse and DPI. Nobody teleports.
- Dash: right click, double speed for 0.3 s, then 4 s before the next; a thin ring fills round your runner while it recharges.
- Bumps (`Runner.bump`, in every game that bumps): overlapping runners push apart at 700 px/s, a pair at most every 250 ms. A dash that touches a rival shoves it once (3000 px/s, 1200 in Sumo Ring) whatever plain bump came before, stuns it 0.6 s, and recoils the dasher as a bump would, so a rammer never stands where its rival was. A dash's whole path since the last tick counts, so it never passes through a rival; a path over 100 px was a snap and counts only where it ends.
- Go comes by every page's own clock: a page still holding the countdown's view unfreezes at the Go time, so the host and every friend start together whenever the view saying `play` lands.
- Prediction: your page moves your runner at once and reports it up to 60 times a second, evenly whatever the screen, over the unreliable `dots` channel, where a lost report is overtaken by the next; a report with a dash goes on the reliable one. A report carries its frame's time and one older than the last that arrived is dropped. The host replays each, checks speed and walls (`Runner.accept`) and judges; more than 20 px apart, your runner snaps to the host's.
- Speed is a time budget on the runner: the host's clock earns it 1.1 s of travel a second, at most 0.3 s banked, and every px a report moves spends it. No report rate beats the speed (a 1000 Hz flood covers 1.2 s of runner in 1.2 s plus the bank), and an honest 60 Hz stream with jittered arrival is never clipped.
- Lag: the host pings every page each second; a click counts at the moment you saw what you clicked, your lag taken off, and contacts rewind up to 100 ms. The host's own clicks count a frame back and it sees friends 50 ms behind like every page, so its contacts rewind that far too and everyone is level.
- Level ground: Paint Grab, Coin Rush, Gem Heist, King of the Hill, Treasure Dig, Light Trails, Sumo Ring, Maze Race, Lap Dash and Blend In (`level`) judge every runner as old as the slowest friend's, their lag beyond the host's, 100 ms at most (`levelMost`). The slowest friend is judged where they stand, everyone quicker where they stood that much earlier, the host the longest; two runners reaching one coin together on their own screens tie, and the nearer takes it. Your own pick ups show that much later, 20 to 50 ms as a rule.
- A game with its own lag rule (Cursor Tag, Meteor Shower, Color Call, Musical Chairs, Statues, Slalom, Jaywalk) and the pointer games are not levelled. Finish times count when that player saw them (Statues; Maze Race is levelled).
- Tried and dropped: push slack scaled by the time since the last report (it snapped honest runners back under uneven arrival, so the flat slack stays and a modified copy gains a little after a shove); skipping the host's correction while a runner is frozen (the new It would teleport when the freeze ends); an adaptive glide; a 60 px gate against stale reports (it dropped honest ones after a long shove, and snap numbers replaced it); a layout sent once with only moving parts after (view patches cut views by about three quarters for every game); a silent audio stream to keep a minimised host's timers fine (it made the pace worse).

## Cursor Party

2 to 10 players. The host's Length plays 8 of the 32 mini games when Short, about 8 minutes, 16 when Long, about 16, or all 32 once when Marathon, about 33; the lobby says `8 Games, About 8m` (Treasure Trail's board adds about 5 s a player each time, so its own read `8 Games, 10 to 16m`, `21 to 33m` and `42 to 65m`, from 2 players to 10). Changing it, the game or the board resets everyone's Ready. Each mini game takes a choice, the ready screen, a 4 s countdown, the game and a 6 s results table; the party ends with a 10 s podium and the awards.

- Each mini game plays at most once a party: every choice offers 2 not played yet at random (the last one alone at the end of a Marathon), and the lineup under the panel fades the ones played.
- The last placed player (Away players skipped, ties broken at random) picks the next mini game; the first pick goes to a random player. Everyone sees the two offered with a short line each, only the chooser can click one, and the others read `Sam is Choosing`. 10 s unanswered picks the first; a chooser who leaves or goes Away passes the choice on at once, with 5 s left at least.
- The ready screen (`ready`) shows the name, the rule, how the mouse works (`Your mouse steers your runner, right click dashes` or `Your mouse is your pointer, left click counts`) and `This one counts double` on the last, with a card for every player, `Waiting` until they click the board, then `Ready`. Its panel and cards lie under the slight shadow, never the wide one. Before a runner game the same click captures the mouse (`capture`). The countdown starts once everyone playing and not Away clicked, or after 15 s (`readyFor`). Players who joined during the last mini game are seated at the pick and ready with the rest; someone joining during the ready screen watches that mini game.
- The countdown (4 s): runners wait frozen on their start spots (free running before Go made friends think it had begun), the last 3 s count 3, 2, 1 with a beep each, then Go on a solid disc (glass let the game under it show through), every beep at the same moment on every page (`at`). Nothing counts before Go. The mini game's own loop then plays to its end.
- Away players sit out the running mini game: their position is ignored (they paint, tag, hold and trigger nothing, add no spawns, and nothing waits for them), and coming back plays again at once. Away time adds up from Go to the end; more than a quarter of it (`awayShare`) places below everyone who played, whatever the number, and wins no award, while a shorter Away costs only the time sat out (counting only Away at the end once placed a leader last for a blip in the last second).
- After every mini game a results table shows 6 s: each place (tied players share one), what they did said whole (`resultOf`: `34 Points`, `12.3s as It`, `57% of the Way`, `Out at Call 7`), the stars won and their total; the last says it counted double.
- Stars: 1 for each player you beat plus 1 (10 down to 1 with 10 players), tied players beating the same players, the last mini game double. Stars are the party's score; a mini game's own points keep the word Points.
- The podium (10 s): tied players stand level, everyone level with the third named on its block, each with their stars (`11 Stars`). Then the awards one by one (`Awards.ts`): 6 of those earned, 8 in a Long party and 12 in a Marathon (`awardsShownFor`), shuffled by the seed with every winner once before anyone twice, the first 1 s in and each 1.2 s after, the phase lasting 4 s plus 1.2 s an award (`awardsFor`). Each row shows its title, the winner, their number and one of its two lines, drawn by the seed when won.
- A mini game's award goes to one player each game, named in its section; Paint Grab gives none.
- The party's own nine, each to one player or nobody: Rollercoaster (best and worst place furthest apart, 2 at least over 3 games or more, `1st to 4th`), Steady (closest, 1 at most over 3 games or more, `Always 2nd` or `2nd Or 3rd`), Comeback (most places climbed from the standings halfway, by the first half's stars, to the end, 2 at least, `5th to 2nd`), Bridesmaid (most second places, 2 at least, `3 Times 2nd`), On a Roll (most wins in a row, 2 at least, `3 Wins Running`), Wooden Spoon (last overall, 3 players at least, `4 Stars`), Photo Finish (the winner, when first and second are 1 star apart, `Won By 1`), Picky (most choices clicked, 2 at least, `Chose 3 Games`) and Daydreamer (most time Away in play over the party, 10 s at least, `Away 1m5s`).
- An award nobody earned is left out, a tie is broken by the seed (a larger sample first where it has one), and an award keeps its winner's name whoever sits in that seat later.
- A late joiner watches until the next mini game, then starts at the lowest score. A player who leaves during a mini game gets no placement points for it and keeps their score.

## The Mini Games

A new mini game is like no other: King of the Hill and Steady Hand both hold a zone, and no third may. Words used below:

- **Announced**: it reaches the view 150 ms before it shows (`lead`, `spawnLead`; 200 ms for Cash Out's rounds and crash, Quick Draw's green and Blind Stop's start), its sound timed with `at`, so every page shows and hears it at the host's moment, the host wins no race by seeing it first, and nothing in the view gives it away sooner.
- **By seen time**: a click counts at its arrival minus that player's lag, 150 ms at most. A click from before its round or field began counts for nothing, and the host waits 150 ms past each deadline for clicks still on their way.
- **Where they saw it**: judged that player's lag beyond the host's ago (`lags[slot] - lags[0]`), capped as each game says.
- **Bumps**: Fair Play's rule.
- **Hidden pointers**: every pointer is hidden, yours drawn by the game alone, so nobody follows a rival.
- **A modified client's limit**: what a view or the dots must carry for drawing (others' pointers, Cup Shuffle's final cup, Blend In's players) a modified client can read, the same limit as aiming.
- **Rounds** show `Round 3 of 8` under the top bar in place of a timer pill, and a round's result or reveal shows 1.5 s. An Away player never holds a round up.

### Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% over 2.6 s, then vanish: big 1 point, medium 2, small 3, a drifting gold one 5; bombs cost 3.
- Three hits in a row double the next; a miss (a click on nothing, on a bomb or where a target already shrank away) breaks the streak and locks clicks 250 ms, so spamming loses.
- About 0.8 spawns a second per present player (10% bombs, 5% gold), announced, each on the best of 16 random spots by distance to every pointer and target, so camping the middle fails, and above the score pills.
- The first click wins a target by seen time: it stays claimable 150 ms after its first claim, counted from when each player saw it, and the earliest reaction wins. A won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss.
- Ranked by points. Sharpshooter: the best accuracy over hits and misses, 5 clicks at least, a tie to more clicks.

### Cursor Tag (60 s, `run`)

- One It, two from 6 players. A touch passes It to the nearest runner in reach; an It who leaves or goes Away passes it to the nearest present runner.
- It runs 15% faster, plus 5% for every 10 s the same player stays It (25% at most); a new It is frozen 1 s, and there is no tag back on your tagger for 2 s.
- 4 to 7 solid pillars, 110 px at least from each other and every edge so two runners pass side by side, clear of every start spot.
- Contacts are judged where It saw them, 100 ms at most. Ranked by least time as It, which feeds Slippery.

### Maze Race (90 s at most, `run`, levelled)

- One maze for everyone, checked solvable for the runner's size: 21 by 12 cells, every corridor 62 px. Each third is carved afresh, its door and the way out on the row farthest from where that third is entered, so the way is long; 2 forks, one short and narrow, one long and wide.
- 4 to 6 bars sweep straight corridors of the last third, and a maze without room for 4 is built again. An undrawn fence keeps runners from running beneath the maze, above the score pills.
- Touching a wall stuns 0.5 s, with 0.3 s of grace after to step away; a bar stuns 0.5 s, then sends you back to the last of 3 checkpoints. Runners are ghosts to each other.
- The first finish cuts the time left to 20 s at most; the race ends when everyone present finished, or at 90 s.
- Ranked by finish time, then by progress; the pill shows `2 of 3`, then the time. Finish times feed Speedrunner.

### King of the Hill (45 s, `run`, levelled)

- A hill wanders the whole board on a fresh path of two waves each way, paced by a third (`wanderOf`, `rush`), so it rushes and lingers, but a runner's 900 px/s always catches it; every page places it from a few numbers in the view. Two hills from 6 players, mirrored, never overlapping.
- It shrinks from radius 180 to 90 and gives 3 points a second, split evenly among the runners inside.
- Bumps; with no steering a shove carries its full 750 px, off any hill. A shove feeds Bulldozer only when it moves a rival out of a hill, once per dash.
- Ranked by the points shown (rounded down), so an equal number is a tie.

### Paint Grab (45 s, `run`, levelled)

- Your runner paints the cells it covers in your colour, over others' too; fresh paint stays wet 1.5 s and nobody paints over it then, so flipping one cell back and forth wins nothing.
- Every 10 s a bucket drops far from the leader's paint; the nearest runner touching it takes a 5 x 5 splash (wet cells stay).
- A live share bar on top. Ranked by cells; no award.

### Cash Out (8 rounds, `point`)

- A pot grows from 100 about 1.28 times a second (e^0.25, so waiting pays the crash hazard on average and the choice is only about risk). Click to bank it and leave the round; at a hidden moment it crashes and everyone still in gets 0.
- No crash in the first 2 s, then the same chance every moment (a crash in 4 s on average), and at the 1000 ceiling at the latest.
- Rounds and crashes are announced, so every page starts together and stops exactly at the crash; a modified client learns a crash 200 ms early, about what the 150 ms grace gives.
- The last to bank before the crash gets +50% on that bank. A round ends early once everyone banked, unless the crash already showed. Banks count by seen time.
- Points only, no money theme. Ranked by the total; the biggest single bank feeds Daredevil.

### Meteor Shower (45 s, `run`)

- Each meteor shows its shadow 0.95 s before it lands (1.3 s for the big fifth); a present runner within its radius plus their own 16 px is hit, stunned 0.8 s, then safe 1.5 s under a shield.
- The rate ramps from 1.5 to 3.8 a second over the game with 2 players, each present player over 2 adding a twelfth. 60% aim at a random present runner (`aimShare`), the rest at the best of 6 spots away from falling meteors; each is announced and lands between the top bar and the pills (a wall above the pills, so nobody hides under them), the last 100 ms before the end at least.
- Runners are judged at impact where they saw it, 100 ms at most. Ranked by fewest hits, which feeds Untouchable among players never Away.

### Light Trails (3 rounds of 20 s at most, `run`, levelled)

- A grid of 20 px cells between the top bar and the pills, its edges one deadly rim.
- Your runner always moves at 480 px/s, turning toward your mouse at most 8 rad/s (`steer`): a U turn lands 120 px over, clear of your own trail, and your aim rides 160 px ahead, so the mouse only swings it round. Runners start evenly round the middle facing clockwise, so nobody starts toward a wall or a rival.
- The trail is a 20 px brush stepped every 10 px, a diagonal two cells thick, so no runner tucks into a notch and no speed, dash or late report leaves a gap.
- You are out on entering another's cell marked 100 ms ago or more (`forgiveFor`: two crossing at once both live, and a friend's lag fits inside), your own brushed over 600 ms ago (`ownFor`), coming within 2 px of the rim, or not moving 20 px in 1 s from Go (`stallFor`). Every runner is judged against the grid as the tick found it, then marked. The out leave ghosts; Away players are out at once, silently, and nobody outlasts them.
- A round ends with one player or nobody left, or at 20 s, and whenever runners go out everyone still in gets a point for each. Between rounds the grid clears, the result shows and runners snap home to count 3 2 1 Go together.
- Ranked by points; the longest trail in one round feeds Trailblazer.

### Sumo Ring (3 rounds of 25 s at most, `run`, levelled)

- A ring shrinks from radius 420 to 180 over a round; the starts stand evenly round it.
- Bumps, but a dash shoves at 1200 px/s here (`sumoShove`), carrying 300 px, so the middle holds while the ring is wider and a dash near the edge throws a rival out.
- A centre leaving the ring is out; your own stretch of the edge glows red as you near it. Rounds run as in Light Trails, a point for each rival you outlast; Away players are out at once.
- Ranked by points. Heavyweight: the most rivals out within 1 s of your last touch, a plain bump too.

### Musical Chairs (45 s, `run`)

- The music stops after a hidden 3 to 6 s and chairs appear, one for all but a quarter of the players still in, rounded up, one at least (`outOf`). The stop is announced, and the pill reads `Grab a chair`, so a muted player plays the same.
- A chair lands anywhere 200 px from other chairs and 160 px from every runner still in (`chairClear`, 200 tries, then the last), clear of the top pill and the score pills.
- The first to touch a free chair by seen time sits, frozen on it; a chair stays open 100 ms after its first touch, the earliest touch sitting.
- Once every chair is taken, or 5 s after the stop, the rest are out and run on as ghosts, and 1.5 s later the music starts again. The last one left wins the round and everyone is back while time allows: a set needs 3 s of music and 2 s to sit before 45 s, and a set still open at 45 s is judged then. Away players get no chair.
- Going out scores the rivals already out that round, the winner scores everyone else, and whoever is still in at the end the rivals out so far; ranked by the sum. Quick Sit: the fastest seat, lag taken off.

### Color Call (45 s at most, `run`)

- A grid of four tile kinds told apart by colour and symbol, every 2 by 2 block holding all four, so every kind is at most a diagonal away; a fresh layout every call.
- The first call comes 1 s after Go: the pill names a kind and drains until the drop. The kind is announced (`callLead`), and the call and the drop are heard together. From the third call (`mixedFrom`) half are mixed: `See` means the picture and `Says` the word, the other naming another kind; the called kind stays the one answer.
- A call gives 3 s, 0.25 s less each call, 0.8 s at least, so a player reacting in 0.45 s still reaches a called tile from anywhere. Then every other tile drops: anyone whose centre is off a called tile is out, judged where they saw it, 150 ms at most; Away players are out at the next drop.
- Tiles come back 1 s after a drop and the next call 1 s later; a call whose drop would land after 45 s is not made. One player left, or none, ends it 1 s after that drop.
- Ranked by the call each went out at, everyone still in sharing first. Closest Call: the shortest time from reaching a called tile to the drop, under 0.5 s only.

### Coin Rush (45 s, `run`, levelled)

- Silver coins worth 1 last 12 s, gold ones (10%) worth 3 last 4 s; about 2 a second plus 0.5 per present player over 2, none new past 30 on the board, loose ones counted, each announced on the best of 8 spots away from runners and coins.
- Touching a coin takes it, the nearer winning when two touch it in one tick.
- Bumps; a dash hit knocks a fifth of the victim's coins loose (rounded, 1 to 5, none from an empty purse), announced where the victim stood and lying 12 s as silver for anyone, the victim too.
- Ranked by coins; coins knocked loose feed Pickpocket.

### Steady Hand (40 s, `point`)

- A ring glides a fresh path of arcs (`pathOf`), each checked to keep it in the play area with room for a full 150 px turn after, so it never turns tighter and stays catchable. It speeds up from 260 to 500 px/s and shrinks from radius 62 to 38.
- A pointer inside scores 10 points a second, doubled after 2 s unbroken and tripled after 5 s; leaving or going Away breaks the streak.
- Each pointer is judged against the ring where they saw it, 150 ms at most, and every player gets the full 40 s, the game ending 150 ms late.
- Ranked by the points shown (rounded down); the longest streak, 1 s at least, feeds Surgeon.

### Quick Draw (8 rounds, `point`)

- A lamp turns green after a hidden 1.5 to 4.5 s, announced; pointers and clicks are pushed outside it (`walls`), so nobody waits in the middle.
- A click by seen time reacts from the green, up to 1.5 s. A click before the green, or under 100 ms after it (`guessUnder`, quicker than anyone reacts), sits you out for the round (Too Soon).
- The three fastest get 3, 2 and 1, an equal reaction sharing the place (100, 120, 120 and 140 ms score 3, 2, 2 and 0).
- A round ends once everyone present clicked or jumped, never before the green, otherwise 1.5 s after it; reactions then show as cards, fastest first.
- Ranked by the total; the fastest reaction feeds Lightning.

### Memory Lights (60 s at most, `point`)

- Six pads, each a look's colour and shape with its own tone; a lit pad's shape turns dark, so colour alone never tells pads apart.
- One sequence for everyone, 3 lights the first round and one more each round after, never one pad twice running, each light 600 ms down to 450 and announced.
- Playback lasts 1.5 s a light plus 2 s, every pointer hidden from just before it until the round settles. A wrong pad puts you out at once, not finishing in time puts you out, and a click before playback or off the pads is nothing; finishing early waits for the others. Away players are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s; the game also ends once everyone present is out. The music rests the whole game, so every tone is heard.
- Ranked by rounds completed, then by less time over them; the longest sequence played back feeds Elephant.

### Odd One Out (8 rounds, `point`)

- Each round a fresh field of 16 to 36 shapes in one colour, all alike but one: another shape in rounds 1 to 3, another shade in 4 to 6, turned in 7 and 8 (never a circle or ring). Every field is checked to differ plainly, turns measured against the shape's own symmetry.
- Each field is announced, the first 600 ms after Go.
- The first three right clicks get 3, 2 and 1 by seen time, each place final 150 ms after it was seen; one find a player a round. A wrong shape locks your clicks 1 s; a click on empty space is nothing.
- A round ends after three finds, once everyone present found it, or after 8 s; a reveal follows. Hidden pointers.
- Ranked by points; the fastest placed find feeds Eagle Eye.

### Gem Heist (45 s, `run`, levelled)

- Every player has a home pad on their start spot, kept clear of the score pills (`lowestPad`). One gem waits in the middle; touching it picks it up, the nearer winning a tie, and its carrier runs 700 px/s instead of 900.
- Carrying it into your own pad scores 1, a rival's pad nothing; a new gem shows 1 s later in the middle, away from the runners, announced.
- Bumps; a dash into a carrier who held the gem 0.5 s steals it (a shield shows while they are safe; 1 s got almost every gem home), and a carrier who goes Away or leaves drops it.
- Ranked by points; steals feed Master Thief.

### Treasure Dig (45 s, `run`, levelled)

- A grid of sand tiles hides three treasures at a time, never under a hole, next to each other or under a runner, and never in the view.
- Standing 700 ms on one tile digs it; leaving it, a shove or a stun starts over. A treasure scores 1, and another hides at once.
- An empty hole shows the distance to the nearest treasure in tiles (the larger of the two gaps) with a matching warmth tint, updated whenever a treasure moves, and fills back after 12 s, so diggers never run out of sand.
- Bumps; Away players dig nothing. Ranked by treasures; the most tiles dug feeds Prospector.

### Statues (60 s at most, `run`)

- A race to the right at 260 px/s. The music plays a random 1.5 to 4 s, then stops 1.5 to 3 s, over and over, each change announced; the pill and an orange rim show it too, so muted players play the same.
- Each runner is judged from the stop plus 300 ms of reaction plus their lag beyond the host's (150 ms at most): moving over 12 px from where they stood then, before the restart, sends them back to the start, stunned and held until the music, once per stop.
- A finish counts when that player saw it. Away runners are never judged and never finish. It ends once everyone present finished, or at 60 s.
- Finishers rank by time, the rest by how far they got; the fewest catches among players never Away feed Stone Cold, the furthest run breaking ties.

### Word Trap (10 rounds, `point`)

- A grey shape with a shape word inside (another shape's name about 75% of rounds) under `Click what you see` or `Click what it says`: rounds 1 to 3 always ask what you see, then a coin flip. Four grey answer pads, shuffled every round, and no colour anywhere, so only reading counts.
- Each field is announced. The first three right answers by seen time get 3, 2 and 1; one answer a round, a wrong pad locking you out of it, and a click off the pads nothing.
- A round ends after three right answers, once everyone present answered, or after 5 s. Hidden pointers.
- Ranked by points; the fastest right answer feeds Quick Wit.

### Blind Stop (6 rounds, `point`)

- A ball rolls at one speed to a flag in 2.5 to 4.5 s, its start announced; fog hides the end of the way (from 45 to 55%, 30 to 40% from round 4), and every pointer is hidden, yours too.
- One click a round by seen time, its error that moment minus the true arrival. A click before the ball rolls counts for nothing and keeps your click.
- The three closest, early or late alike, get 3, 2 and 1, an equal error sharing the place (Quick Draw's `pointsOf`).
- A round ends once everyone present clicked, otherwise 2 s after the arrival; the reveal shows each stop with cards (`+120ms`, `-80ms`, No Stop).
- Ranked by the total; the smallest error feeds Clockwork.

### Cup Shuffle (6 rounds, `point`)

- 4, 5 or 6 cups, two rounds each (fewer was too easy), and the ball shown under one; then a seeded run of swaps, 6 growing to 14 and quickening from 440 to 230 ms each, every cup moving up or down first and across after so none passes through another. In rounds 5 and 6 each swap starts when the one before is 60% done (`overlapShare`), always wholly beside it (`besideSwap`). The view holds only the start, the first cup and the swaps, so every page animates alike.
- One guess a round after the last swap, by seen time; a click before the end or off the cups is nothing. A round ends once everyone present guessed, or 4 s after the shuffle.
- A right guess scores 2, the first right by seen time 1 more. Hidden pointers.
- Ranked by points; the fastest right guess feeds Tracker.

### Tower Stack (40 s, `point`)

- Every player stacks in their own lane, its width fixed at the start so a leaver moves no tower. One block at a time slides above each tower, quicker as it grows (`blockAt`, from its spawn, height, width and lane alone).
- A left click anywhere drops it by seen time, 150 ms or more after it spawned; your page holds your block at your click until the view answers. Every pointer is hidden.
- Within 5 px of the block under it is perfect, landing at full width; otherwise the overhang falls, and under 6 px of overlap is a miss, the same block coming again. The view keeps a lane's last 16 blocks.
- Ranked by height; the most perfects, 1 at least, feed Architect.

### Spin Jump (50 s at most, `point`)

- Players stand on a ring on a tilted stage while bars sweep round like clock hands, faster and faster (`1.6 s + 0.035 s²` rad after Go). A low bar comes 1 s after Go, never closer than 0.6 rad before its next player when it shows; a high one at 12 s, opposite it; another high one at 26 s, a quarter turn ahead of the low one, so one jump a lap always fits. Each is announced and hits nobody while it fades in.
- A left click jumps for 500 ms, by seen time, 120 ms at least after the last landing; your page starts the jump at your click. Every pointer is hidden.
- A pass is judged 60 + 150 ms after a bar crosses a player: a low bar hits unless they were in the air for 60 ms each side, a high bar if they were in the air at any moment of it.
- A hit costs one of 3 lives, then 700 ms safe; at 0 they are out. Away players are never judged. It ends 1 s after one player or nobody is left, or at 50 s, judging the last passes before it is done.
- Ranked by lives among those still in, then by when the others went out; the most clean low passes feed Spring Heels.

### Slalom (45 s, `run`)

- A slope in perspective: gates and trees come toward the line where every runner slides left and right.
- The course comes whole from the seed in the view: 34 gates, closer in time and narrower toward the end, each centre moving 120 px at least and 55% at most of what a runner covers between, trees kept 150 px off the line between gates.
- A gate is judged at its time where the runner saw it, 100 ms at most: a centre within half the gap scores 1, otherwise the streak ends. A tree stuns 700 ms.
- Away runners are never judged. Ranked by gates; the longest streak, 3 at least, feeds Clean Run.

### Lone Wolf (8 rounds, `point`)

- A row of 3 to 7 prize pads by player count, worth 1 up to their count in a fresh order each round, all doubled in round 8.
- Each round is announced; everyone has 5 s for one final click on a pad, by seen time, and the round closes early once everyone present picked.
- Picks stay secret until the reveal: the view says only who picked, and `secret` gives each player their own pad. Hidden pointers.
- A pad picked by one player alone pays them its value; a pad two or more picked pays nobody.
- Ranked by points; the most lone picks, 2 at least, feed Mind Reader.

### Pair Up (60 s, `point`)

- One shared face-down deck, bigger for more players; each face is a player shape, solid or outline, on two cards, in the view only while its card is up.
- A click by seen time turns a free card up for everyone; everyone holds two up at most, and a card someone holds cannot be taken. A pair scores 1, two faces that differ turn back after 900 ms, and a first card left alone after 3 s, so nobody blocks one.
- An Away or gone player's cards turn back at once. A deck cleared with 5 s or more left deals afresh, announced; with less the game ends there.
- Ranked by pairs; the longest run of 2 pairs or more with no miss feeds Card Shark.

### Lap Dash (45 s, `run`, levelled)

- Laps clockwise round an island. Runners always move along their heading, turning 5 rad/s at most toward the mouse (`steer`), at 560 px/s or 760 boosted; walls only stop them.
- 4 posts and 3 boost pads come from the seed, each post leaving 80 px free beside it.
- Progress is each tick's turn round the island's centre, backwards taking away, a jump over 200 px adding nothing. A boost lasts 1.5 s plus the runner's lag beyond the host's, 100 ms at most (`boostLagMost`), so it lasts 1.5 s on their own page, and a pad rests 3 s after.
- Bumps; Away runners make no progress and take no pad. Ranked by progress (`2.4 Laps`); the most shoves feed Road Hog.

### Blend In (60 s, `run`, levelled)

- Everyone is a plain grey disc among look-alike bots (12 plus 3 a player, 36 at most), every marker and name hidden; only your own page rings yours.
- Each bot walks from the seed and the clock alone (`botAt`) at 220 px/s, the runners' own pace, so nobody outruns the crowd.
- 3 lit stars stand on 8 pedestals; the nearest runner in reach of a lit one takes it, and another lights a second later, announced. Bots take nothing.
- A dash tackles what its path first touches: a rival earns you 2 points and is stunned 1.2 s, shown as themselves 2.5 s and safe from tackles 6 s; a bot costs you 1 point, never below 0, a 1 s stun and 3 s shown as yourself. Each dash is judged once, a rival before a bot; two who tackle each other in one tick both score; bots are judged where the dasher's page drew them.
- Away players take nothing and cannot be tackled. Ranked by points; the most catches feed Sherlock.

### Jaywalk (45 s, `run`)

- Six lanes of looping cars from the seed (`lanesOf`), lanes driving opposite ways in turn and speeding up a third over the game (`pacedAt`), every car placed from the lanes and the clock alone (`carsAt`). Each crossing scores 1, to the far kerb and back in turn.
- A car knocks the runner back to the kerb they left, stunned 0.6 s, then safe 1 s in all; cars are judged where the runner saw them, 100 ms at most. Runners pass through each other.
- Away runners are never judged. Ranked by crossings; the most knocks feed Speed Bump.

### Wall Ball (60 s at most, `point`)

- A polygon with a side for every player (a square for two, the other sides plain walls). Each guards a side with a paddle centred where their pointer meets it, shrinking from 17% of the side each way to 9% between 15 s and 50 s, so long rallies end (`shareAt`, from `goAt`, so every page draws the size the host judges). Every pointer is hidden.
- Balls launch from the middle at a guarded side, 1 s and 10 s after Go, then at 20 s with 4 players or more still in and 30 s with 7 or more, each announced, flying straight at 430 px/s and mirroring off plain walls as legs every page draws alike (`ballAt`).
- A ball at a guarded side rests 200 ms and is judged against the paddle where the defender had it, 150 ms at most. A save speeds it 5% (820 px/s at most) and turns it toward the paddle end it hit, never flatter than 0.26 rad to the side; a goal costs one of 3 lives, and a new ball launches 1 s later toward another side. At 0 the side becomes a wall, as does an Away or gone player's.
- Ends 1 s after one player or nobody is left, or at 60 s. Ranked by lives among those still in, then by when the others went out; the most saves feed Brick Wall.

### Slide Shot (4 rounds, `point`)

- Everyone aims 5 s at where their puck should stop. At the lock each aim is read where that pointer was, the lag beyond the host's waited for, 150 ms at most, and 300 ms later all pucks launch together.
- A launch is the speed that would stop the puck on its aim alone (`shotOf`); pucks bump keeping 92% of their speed, the rim 60%. The slide steps 120 times a second with plus, minus, times, divide and square roots only (`slide`), so every page slides exactly as the host and only the starts and launches travel.
- The three closest to the target inside the house score 3, 2 and 1, tied pucks sharing the higher (whole pixels, `gainsOf`). Away players shoot nothing and are never waited for.
- Ranked by points; the most bullseyes feed Bullseye.

## Treasure Trail

2 to 10 players: Cursor Party's whole party with a board between the mini games and treasures for the win (`partyOf` with `board`).

- Three boards, picked in the lobby under the Length with a picture of the one picked (`wwwroot/Guide/<board>.webp`, drawn by `Tests/guide.mjs`): Pirate Cove (74 spaces, the default), Frost Peak (72) and Lost Temple (66).
- Every board is a net of roads, never one long road: a junction for every 6 spaces at least and 5 plain spaces in a row at most, so most rolls offer 4 or 5 ends. A board never changes and every page knows it (`boards`), so only its id travels. Spaces drop about 100 px apart (closer read as too many dots to the owner) along trails between junctions, each with 2 to 4 ways out; ground a board lists in `fills` is land, and `scraps` is land for looks alone.
- No board mirrors itself (the owner's word, 12 December 2026: `way too symmetric`): flipped or turned round, under half its spaces land on another. Each has its own outline, a dense corner, an open one, and a short cut against a long way round. Pirate Cove is a mainland town with a long beach to a cape, the short way over islets past the ghost's lair. Frost Peak is a ring round a frozen lake with a crossing over the ice, the village in the east. Lost Temple is a swamp on plank ways in the west, the dense ruins in the middle and a loop round a sunken court in the east.
- Each map is drawn the same every time (`TreasureScenery.ts`): its ground, shores, trees and rocks from a fixed seed, and its own `landmarks`, trees and rocks keeping clear of them (`clearings`). Roads, rails, rivers and buildings for looks fill the loops and run off the map. Only a trail has pale dots under round spaces, so nothing else reads as a way to walk. Moving things are few and slow, and lie under the spaces.
- Special spaces come fresh from the seed (`kindsOf`): a lucky space for every 9 spaces (3 stars to whoever lands on it) and a snare for every 10 (whoever lands sits out the next turn), each 2 steps at least from each other, the start, the lair and the portals (`kindClear`). Fixed on each board: its portal pair, carrying a pawn to the twin, the start and the ghost's lair.
- Gems: two more on the board than players, ten at most (`gemsFor`; one a player left too many empty handed). Each lands on a free plain space 3 steps at least from every pawn and gem (as far as any space is when none is that far), the farthest from the leader's pawn of 6 tries (`dropGem`).
- After every mini game's results the board shows, and everyone not snared has one go, one player at a time, in the order they placed (ties in an order the seed draws). A go is a `Go` with its `stage`:
  - `roll`: 4 s (`rollFor`) to click anywhere, else it rolls by itself. The host draws 1 to 6 from the party's seed and one large die tumbles 0.9 s (`tumbleFor`) on open ground (`die`) on every page, then glides up beside the words.
  - `pick`: 6 s (`planFor`) to click where the pawn goes. Every page rings every space exactly the roll away along any way without turning back, or a gem met sooner (`reach`), light blue for whose go it is and white for the rest, and shows the path to the end under that player's pointer, the nearest within 46 px, the same rule a click picks by (`endAt`). Time out picks by `autoPick`: a gem in reach, else the end nearest a gem, never a snare while another way is open.
  - `walk`: the pawn walks 180 ms a step, what it lands on happens, and the next player's go begins 0.5 s after it stands.
- Only whose go it is has a pointer on the board (`control`), and everyone sees it. Nobody else's click counts, and one counts by when it was seen, so the host waits 150 ms more for clicks on their way (`pickGrace`).
- Nobody stalls a turn: someone Away, or back but still watching, is rolled for at once and walks by `autoPick` 0.5 s after the number landed (`readFor`), and a leaver's go passes on at once, their pawn staying put and taking nothing.
- The bar at the top says whose go it is and what is waited for or just happened, shows the number rolled, and names who comes next with everyone after. The pawn on its go stands on top in a ring with the steps it has left.
- A gem on the way stops the pawn, so the better placed gets there first; a new gem shows while the board holds fewer than its count, so a fallen treasure taken is not replaced. Steps left over are lost.
- A go takes about 5 s with people clicking, 12 s when nobody does: a board is about 14 s with 2 players, 35 s with 6 and 58 s with 10.
- The ghost sleeps in its lair until someone holds 2 treasures (`ghostWakes`). From then, after the last pawn, it drifts 3 steps a turn toward the leader (most treasures, then stars, then the nearest), marked until the catch lands. Reaching them takes a treasure, which falls far away for anyone to take; the ghost then goes home and sleeps a turn (`restsUntil`).
- The board rests 1.5 s after the last thing moved, then the next choice, or the podium.
- Most treasures wins: the standings, the chooser, the podium and the party awards that read the standings (Comeback, Wooden Spoon, Photo Finish) rank by treasures, then stars, so the last placed by both picks the next mini game. The podium reads `3 Treasures` with `11 Stars` under it, and the pills show treasures outside the mini games and their results.
- A late joiner's pawn goes on the start as they begin to play. A leaver's pawn leaves the board and their count stays; the same install back keeps both, and someone new in the seat starts with neither.
- The view holds the whole board state, nothing in it secret: the board's id, its special spaces, pawns, gems, treasures held, the snared, the ghost and the turn, about 1 to 3 KB.
