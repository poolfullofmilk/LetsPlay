# LetsPlay, The Games

How a game is built and every rule of Cursor Party and Who's Driving. Read before touching anything under `Scripts/Games` or `Tests/games.ts`. Part of `CLAUDE.md`, its rules bind the same way.

## How A Game Runs

- The host's page runs the game; every other page only draws it. The host's page holds the whole state and steps it 60 times a second (`Board.ts`) on a worker's beat (`Beat.ts`, the page's own timer only where no worker runs), a fixed 1000 / 60 ms a step whatever the page is drawing, catching up 5 steps at most after a hitch and dropping the rest of that time from the host's clock (`clockNow`), so games read an even `now`. It sends each page what it may see: only what changed in the public view since that page's last (a patch of fields set, fields dropped and changes inside objects), checked 20 times a second, so keep what changes every tick small and send big things like a replay path only in the phase that needs them; each player's secret view to that player alone; and the positions of runners and pointers (`dots`) 60 times a second.
- Every page draws the board itself from the view it got, on a 1920 x 1080 canvas scaled to its window. No picture of the board ever travels, so it is sharp at any size and costs a few kilobytes a second: over a whole Cursor Party one friend gets 3.9 KB/s of views and effects and 8.8 KB/s of dots with 4 players, 6.2 and 14.9 with 8 (`node Tests/games.ts engine bytes`; whole views cost 14.3 and 23.9 KB/s before patches, 7 December 2026). A page draws on the same number of screen refreshes every frame: each refresh up to 165 Hz, every second or third above it (120 frames a second at 240 and 360 Hz).
- Your own runner, pointer or cursor moves on your own screen at once (`Runner.ts`, the same code the host checks with), and the host corrects it only when it lands more than 20 px from where the host put it. Everyone else's runner and pointer, and the shared cursor when someone else drives, glide on every page, the host's too: each report carries the time its frame was drawn on the host's clock, the host turns it into the time it would have arrived by that player's quickest trip of the last 2 s, and each spot in a dot carries its age. A page keeps each player's last 8 moves by that time and draws them 50 ms behind its clock, on a straight line between the two moves around that moment, holding the newest when only older ones are left, so neither uneven arrival nor the host's ticks show as a jump. The fixed 50 ms rides out about 20 ms of jitter each way; past that a frame catches up now and then. A page's clock is the host's time from the quickest message of the last 2 s plus half the quickest round trip, so one slow packet moves nothing.
- A game module is pure: state in, state out. No DOM, no timers, no `Date`, no `performance`, no `Math.random`: time arrives as `now` (the host's clock in ms) and chance comes from the seeded `random` the module was started with (`Random.ts`), so a seed replays a round exactly and `Tests/games.ts` runs every rule in Node without a browser.
- One seed per round: mazes, spawns, crash moments, legs and boards all come from it.

## The Files

| File | Holds |
|---|---|
| `Scripts/Games/Random.ts` | `seeded(seed)` gives a `random()` like `Math.random`, `between`, `whole`, `pick`, `shuffle` |
| `Scripts/Games/Players.ts` | The 8 colour and shape pairs (slot 7 violet `#a78bfa`, so the light blue only ever means the accent), `lookOf` (the look a player claimed in the lobby, set on every page by `useLooks`, else the slot's own), `placementPoints`, `drawShape` |
| `Scripts/Games/Theme.ts` | Board size and every colour, size, radius, depth and timing the games use, the shared helpers (glass pills and panels, the two shadows, even on every side, drawn as soft rings and never with `shadowBlur`, every shadow of a layer before what it lifts, score chips, the timer ring that drains and turns amber in the last 10 s, name tags), `drawHud` the floating title, rule, timer and score pills every game draws on top, `drawText` |
| `Scripts/Games/Runner.ts` | Runner speeds and sizes, `step` (moves a runner or cursor toward a target), `accept` (the host's check of a reported position), `sweep`, `touches`, `bump` (overlapping runners push apart, a dash shoves hard and stuns; it returns who shoved whom, for any mini game) |
| `Scripts/Sound.ts` | Every sound as a short synthesised tone and the quiet music loop, no sound files, at the volumes of the app bar's Volume button |
| `Scripts/Games/CursorParty/CursorParty.ts` | The party: 16 mini games, 6 or 12 of them a party, choosing, the countdown, placement points, podium and awards |
| `Scripts/Games/CursorParty/TargetRush.ts`, `CursorTag.ts`, `MazeRace.ts`, `KingOfTheHill.ts`, `PaintGrab.ts`, `CashOut.ts`, `MeteorShower.ts`, `CoinRush.ts`, `LightTrails.ts`, `SumoRing.ts`, `MusicalChairs.ts`, `ColorCall.ts`, `SteadyHand.ts`, `QuickDraw.ts`, `MemoryLights.ts`, `OddOneOut.ts` | One mini game each |
| `Scripts/Games/WhosDriving.ts` | Who's Driving whole: roles, legs, the drive, replay, claims, talk, vote, reveal, points |
| `Scripts/Games/WhosDrivingBoards.ts` | The four hand made boards |
| `Tests/games.ts`, `Tests/Games/*.ts` | Every rule below in Node, plus bot matches for Who's Driving's balance |

All game files are ES modules (`export`), loaded by the page as modules and by `node Tests/games.ts` directly.

## A Game Module

`CursorParty.ts` and `WhosDriving.ts` each export one default object; `Board.ts` knows nothing else about them:

| Member | What |
|---|---|
| `id`, `title` | `"cursorParty"`, `"Cursor Party"` |
| `fewest`, `most` | Players allowed, 2 to 8 and 3 to 8 |
| `start(players, { seed, now, long })` | A new state. `players` is `[{ slot, name, away }]` in slot order, the host is slot 0; `away` is true for someone Away and not Ready when the game starts, who watches the first round (a Ready player is never Away at the start, waiting for slower friends benches nobody). `long` is the host's Length in the lobby, true for Long; a game without one ignores it |
| `input(state, slot, message, now)` | A message from that player's page (below); returns the state |
| `tick(state, now, positions, lags)` | Steps the game; `positions` is `{ [slot]: { x, y, dashing } }` for every player whose control is `point` or `run`, as the host accepted them, plus `cursor: { x, y }` while someone drives; `lags` is `{ [slot]: ms }`, what each player sees behind the host; returns the state |
| `view(state, now)` | What every page may see, JSON only, never a secret (no roles, no drivers, no crash moment). `music: true` in it plays the quiet music loop on every page while it holds |
| `secret(state, slot, now)` | What only that player may see, or `null` |
| `control(view, secret, slot, now)` | How that page's mouse works right now (below). Reads only the view and the secret, so every page works it out for itself and the host checks with the same answer |
| `panel(view, secret, slot, now)` | Buttons and text shown over the board on that page, or `null` (below) |
| `draw(context, view, secret, page)` | Paints the board on a 2D context in board pixels (1920 x 1080), runners excluded |
| `join(state, player, now)` | A late joiner: watches until the next mini game or round, then plays starting at the lowest score. A seat freed during a game waits for the install that left it, and `returning` is true when that install comes back to it (matched on its `InstallId`, never on the name); a newcomer gets a seat nobody played in while one is left (`Party.ts`), and in a freed seat takes nothing of the leaver's |
| `leave(state, slot, now)` | Gone for good after 30 s without coming back; their score stays on the board |
| `away(state, slot, away, now)` | 60 s without input marks a player Away: skipped for roles, legs and choosing, still in standings |
| `over(state)` | True once the podium has been shown long enough |

`state.effects` is an array the module pushes to and `Board.ts` empties each tick:

| Effect | Meaning |
|---|---|
| `{ slot, kind: "snap", x, y }` | Put that runner (or, with `cursor: true`, the shared cursor) here, on the host and on their page, and move that player's aim there too; the host's own speed corrections (`correction: true`) leave the aim alone. It goes to that slot's page alone, a cursor snap too, since its slot is who drives. The board numbers every game snap, one count per runner and one for the cursor (`number` on the effect, its own corrections not counted), and sends the last numbers with each page's view; a page sends the last number it applied in every `run` and `drive` report, 0 before any, and the host drops a report carrying another (a dash on it still counts). Reports sent before the page saw the snap dragged the runner back: a second lava splash from 40 ms ping, found 7 December 2026, held off for a day by a 60 px gate the numbers replaced. One splash per dip at 0, 20, 50 and 80 ms one way (`Tests/Engine.ts`) |
| `{ slot, kind: "push", x, y }` | A shove: a velocity in px/s added to their runner, fading out over 0.5 s, so it carries a quarter of the speed in px |
| `{ slot, kind: "stun", until }` | Their runner stops steering until that host time; a shove under way still carries it, on the page and in what the host accepts |
| `{ kind: "sound", name, slot?, at? }` | A short sound: `hit`, `miss`, `tag`, `bank`, `crash`, `splash`, `finish`, `win`, `count`, `go`, `coin`, `boom`, `out`, `seat`, `signal`, `drop`, `tick`, `pad0` to `pad5`. With a `slot` it plays on that player's page alone (your own hit, miss, bank, stun), without one on every page (crash, finish, tag, win). With `at`, a host time pushed ahead, every page plays it at that moment on its own clock (the countdown's beeps, a signal everyone races); one arriving more than 250 ms late is dropped, never played late |
| `{ kind: "note", text }` | A line for the host's log, such as a round or mini game starting and its result. Never a secret before every page shows it: Who's Driving names the saboteurs only at the reveal |

### Control

`control(...)` returns `{ mode, ... }`:

| Mode | The page | Sends |
|---|---|---|
| `none` | The normal pointer, for panels | Only panel messages |
| `point` | Your pointer shows as your shape to everyone; left clicks count | `{ kind: "point", x, y }` 30 times a second while it moves, `{ kind: "click", x, y }`; the host works out what was under it at the moment that player saw it |
| `run` | Your mouse steers your runner; a left click locks the pointer to the board (the board asks for it with `Click to capture your mouse` until then, below any notice the game shows), Escape frees it; right click dashes | `{ kind: "run", x, y, dash }` 30 times a second (2 ms of slack on the 33 ms, or a 60 Hz screen reports 20), `dash` true on the report that starts one |
| `drive` | A left click locks the pointer (asked for the same way), Escape frees it; with `active: true` your mouse steers the shared cursor | `{ kind: "drive", x, y }` 30 times a second, only while active |

`control` runs on every page every frame, so it returns what the view already holds rather than building it again. Extra fields: `walls` (`[{ x, y, width, height }]`, solid for `run` and `drive`), `zones` (`[{ x, y, width, height, factor }]`, speed multiplied inside, Who's Driving's mud), `speed` (px/s, default the runner's 900), `at` (`{ x, y }`, where a runner or the cursor starts), `frozen` (true while it may not move or dash; a click still captures the mouse).

`Board.ts` adds `lag` to every `click` (the ms that player sees behind the host: half the quickest of their last 8 round trips plus a frame, 150 at most, so one slow ping moves nothing; the frame alone for the host, 16, whose page clock runs that frame ahead like every friend's) and checks every `run` and `drive` report with `Runner.accept` before `tick` sees it. The `lags` a `tick` gets add the 50 ms glide, 150 at most, since every page, the host's too, sees other runners that far behind; a click keeps `lag` alone, its target is not glided.

### Panels

`panel(...)` returns `null` or `{ title, text, items, action, endsAt }`, drawn as a glass card over the board:

- `title`: short Title Case, no end punctuation (`Pick The Next Game`).
- `text`: one optional line under it (`Sam Is Choosing`).
- `items`: `[{ id, label, detail, slot, state, message }]`; `slot` shows that player's colour and shape beside the label; `state` is one of `on`, `off`, `red`, `orange`, `win` or nothing; clicking an item with a `message` sends that message to the host.
- `action`: an optional `{ label, message }` filled button at the bottom right.
- `endsAt`: host time the panel closes, drawn as a countdown.

### Drawing

- Use `Theme.ts` and its helpers for every colour, font, size and surface, so the same thing looks the same in every game: the board surface `#2a2a2a`, lines white at 10% and 15%, text white at 85% and 60%, the accent `#b1d1fe`, amber `#f5b544` for warnings, red `#f2645a` for danger, green `#5cc98c` for good, Nunito.
- Every mini game and Who's Driving phase draws `Theme.drawHud(context, { title, rule, endsAt, now, scores })` at the top: the title left, the one line rule in the middle, the time left right, 48 px in from the sides (`edge`) like a full row of score pills, so none touches the board's rounded corners (the owner's ask of 7 December 2026).
- Player colours and shapes come from `Players.ts` (`lookOf(slot)`), always together: no player is ever told apart by colour alone. Each player picks one of the 8 in the lobby, never one someone else has, so the same player looks the same in every game.
- `Board.ts` draws runners and pointers after `draw`, each as its shape in its colour with the name under it; a game changes how one looks through `view.marks = { [slot]: { ghost, it, frozen, stunned, knocked, hidden } }`. Three gold stars circle the head of anyone `stunned`, `frozen` or `knocked`, on a tilted ring so they pass behind the runner on the far side and come forward, larger, on the near side (a turn every 1.2 s, the owner's asks of 7 December 2026), and your own stun shows them at once, before the view says so.
- The host sends each page what changed in its view with its secret in one message, checked 20 times a second and at once when that page's secret changed, so a panel never reads a new secret against an old view. A page that joins late or comes back gets the whole view the same way, a patch from nothing. Dots travel as whole pixels.

## Fair Play

- Runner: your mouse steers a runner that chases your pointer at 900 px/s on the board, the same for every mouse and DPI. Nobody teleports.
- Dash: right click, double speed for 0.3 s, then 4 s before the next; a thin ring fills round your own runner while it recharges.
- Prediction: your page moves your own runner at once and reports it up to 60 times a second, evenly whatever the screen, over the unreliable `dots` channel, where a lost report is overtaken by the next; a report with a dash goes on the reliable one. Each report carries its frame's time, and one older than the last that arrived is dropped. The host replays each report, checks speed and walls (`Runner.accept`), and judges. More than 20 px apart, your runner snaps to the host's.
- Speed is a time budget kept on the runner: the host's clock earns it 1.1 seconds of travel per second, at most 0.3 s is banked, and every px a report moves spends it. No report rate beats the speed (a 1000 Hz flood covers 1.2 s of runner in 1.2 s plus the 0.3 s bank), and an honest 60 Hz stream with jittered arrival is never clipped.
- Lag: the host pings every page each second; a click counts at the moment you saw what you clicked, your lag taken off, and contacts are judged with up to 100 ms of rewind. The host's own clicks count a frame back, and it sees friends 50 ms behind like every page, so its contacts rewind that far too and everyone is level.

## Cursor Party

2 to 8 players. The host's Length in the lobby (the owner's ask of 7 December 2026, when a party ended too soon) plays 6 of the 16 mini games when Short, about 6 minutes, or 12 when Long, about 12; changing it resets everyone's Ready like changing the game. Each mini game takes a choice, a 4 s countdown, the game and a 4 s results panel, and the party ends with a 10 s podium and 10 s of awards. Simulated parties with a pick every 5 s ran 5 to 7 minutes Short and 10.5 to 12.5 Long.

- 16 mini games since 7 December 2026 (six, then ten more at the owner's ask), each played at most once a party: every choice offers 2 not played yet, at random, and the lineup, two rows of 8 cards, fades the ones played. Before each, the last placed player (Away players skipped, ties broken at random) picks one. Everyone sees the two offered games with a short line each, only the chooser can click one, and the others see `Sam Is Choosing`; 10 s unanswered picks the first offered. The first pick goes to a random player. A chooser who leaves or goes Away passes the choice on at once, with at least 5 s left.
- Each mini game opens with a 4 s countdown (`warmUpFor`), the owner's ask of 7 December 2026: during the old warm up (5 s of free running, 3 s for the pointer games) friends moved and thought it had begun. Runners wait on their start spots, frozen (no move, no dash; a click still captures the mouse), the rule shows on top, and the last 3 s count 3, 2, 1 in the middle with a beep each, then Go with a higher one, on a solid disc that fades in once (glass let the game under it show through, `W3it` over Quick Draw's lamp), every beep played at the same moment on every page (`at`). Nothing counts before Go. The quiet music loop plays from Go until the mini game ends. The last game's countdown says This one counts double.
- Away players sit out the running mini game: their position is ignored (they paint, tag, hold and trigger nothing, add no targets, and Cash Out never waits for them). Whoever is still Away when it ends places below everyone who played, whatever their number (an Away runner is never tagged, so 0 s as It used to win Cursor Tag), and wins no award. Coming back takes part again at once.
- After every mini game a results panel shows for 4 s: placements (tied players share one), points gained and totals; the last shows it counted double. Then the next choice, or the podium after the last.
- Placement points after each: 1 for each player you beat, plus 1 (with 8 players 8 down to 1). Ties share: tied players beat the same players. The last mini game counts double.
- End: a podium for 10 s, tied players standing level and everyone level with the third named on its block, then Awards for 10 s, titles only, no points, each to one player with its number, in the order the games were played (a second column past six): Sharpshooter (best Target Rush accuracy over hits and misses, 5 at least; a click that lost the 150 ms race is neither; a tie goes to more clicks), Slippery (least time as It), Bulldozer (most pushes in King of the Hill), Daredevil (biggest single Cash Out bank), Speedrunner (fastest Maze Race finish), and one for each newer game, named in its section. An award nobody earned is left out, a tie is broken at random, and an award keeps its winner's name whoever sits in that seat later.
- A late joiner watches until the next mini game, then starts at the lowest score. A player who leaves during a mini game gets no placement points for it and keeps their score.

### Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% of their size over 2.6 s, then vanish: big ones (radius 84) 1 point, medium (64) 2, small (46) 3, and a gold one (radius 54, 3.6 s, drifting at 120 px/s and bouncing off the edges) 5. Until the owner's ask of 7 December 2026 they were 72, 52 and 34 and shrank to nothing in 2 s, gold 44 at 160 px/s: friends found it too hard.
- Spiky red bombs (radius 50, 2 s) cost 3. Look before you click.
- Three hits in a row double the next hit, then the count starts again; a miss (a click on nothing or on a bomb) breaks the streak and locks your clicks for 250 ms, so spamming loses.
- Each target is announced 150 ms before it shows (`spawnLead`), so every page draws it at the same moment as the host's; without that the host won 58 to 76% of equal races.
- About 0.8 spawns a second per player: about 10% bombs (12% until the same ask) and 5% gold, the rest split between the sizes; each spawn takes the best of 16 random spots by distance to every pointer and target, so camping the middle fails. Targets and bombs stay above the score pills (y at most the board height minus the HUD height minus the radius); Away players add no spawns. Pops carry the player's slot and draw in that player's colour; your own hit and miss sounds play on your page alone.
- The first click wins a target, judged by reaction time: a click counts at its arrival minus that player's lag, a target stays claimable for 150 ms after its first claim, and the earliest reaction among the claims wins it. The 150 ms count from the moment each player saw it, and a won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss. A target that shrank away is a miss.
- Ranked by points. Accuracy (hits over clicks) feeds Sharpshooter.

### Cursor Tag (60 s, `run`)

- One It, two from 6 players. Touching another runner passes It to them (the nearest one in reach, not the lowest slot). Time as It counts against you: ranked by least time as It. An It who leaves or goes Away passes It to the nearest present runner.
- It runs 15% faster, plus 5% more for every 10 s the same player stays It (25% more at most, reset on a tag), but a new It is frozen for 1 s. No tag backs on your tagger for 2 s.
- 4 to 7 round pillars to juke around (radius 48 to 88), solid for everyone and placed fresh every game: 110 px at least between any two and to every edge, so two runners pass side by side, and clear of every start spot. Dash to escape or to lunge. Stars circle a frozen It.
- Contacts judged with It's lag rewound, 100 ms at most. King of the Hill bumps and Paint Grab buckets use the positions as they are.

### Maze Race (90 s at most, `run`)

- One seeded maze for everyone, new every game and checked solvable for the runner's size before it is used: each third is carved afresh, the way in sits on any row but the corners, the doors between thirds and the way out on any row, and 2 to 4 bars sweep. Wide corridors in the first third, narrower in the second, the narrowest in the last third with sweeping bars that cross the corridors.
- Walls and bars are solid. Touching a wall (within 1 px) stuns you in place for 0.5 s, with a 0.3 s grace after it so you can step away. Touching a sweeping bar stuns for 0.5 s and then sends you back to the last of 3 checkpoints reached (the start counts as the first).
- The first finish cuts the time left to 20 s at most; the race still ends when everyone present finished, or after 90 s.
- 2 forks: a short narrow path or a long wide one.
- Other runners show as faded ghosts; runners never collide. Stars circle a stunned runner.
- Ranked by finish time, then by progress along the path for those who did not finish. Finish times feed Speedrunner.

### King Of The Hill (45 s, `run`)

- A glowing hill wanders the whole board, from the top bar to the score pills and edge to edge, on a path drawn fresh every game: two waves each way, a slow wide one and a quick small one (`wanderOf`), so it speeds up, slows down and turns. A third wave paces the path (`rush`): in turns it runs up to half again faster or half slower, so the hill rushes and lingers, from a standstill to 714 px/s over 40 seeds, and a runner's 900 always catches it (under 630 px/s before the owner's ask of 7 December 2026: faster and slower sometimes). It shrinks from radius 180 to 90 and breathes 12% around that (240 to 120 until the same ask: too large). Every page works its place out from the same few numbers in the view. It gives 3 points a second, a share every tick, split evenly among the runners inside it.
- Runners bump each other: overlapping runners push apart at 700 px/s, and a dashing runner shoves at 3000 px/s and stuns the rival for 0.6 s under circling stars: no steering, so the shove carries them its full 750 px, off any hill. Push rivals out to keep the points. A shove counts toward Bulldozer only when it moves a rival out of a hill, and once per dash. History, all the owner's asks of 7 December 2026: a shove of 1800 px/s barely moved anyone, so it went to 3000; a rival steering back still held it to 300 px while stars claimed a stun, so the stun became real.
- Two hills from 6 players, half the board each and mirrored, so they never overlap.
- Ranked by the points shown (rounded down), so an equal number is a tie.

### Paint Grab (45 s, `run`)

- A 48 x 24 grid of 40 px cells, filling the board under the HUD and the share bar. Your runner paints the cells it covers in your colour, over others' too.
- Fresh paint stays wet for 1.5 s and nobody paints over it then, so you win by covering ground, not by flipping one cell back and forth.
- Every 10 s a paint bucket drops, far from the leader's paint. Touch it for a 5 x 5 splash around it (wet cells stay as they are).
- A live share bar on top. Ranked by cells.

### Cash Out (5 rounds, `point`)

- A pot grows faster and faster (100 points at the start, about 1.28 times more each second, e^0.25: waiting is worth the same on average as the crash hazard, so the choice is only about risk). Click to bank it and leave the round. At a hidden moment it crashes, and everyone still in gets 0.
- The first 2 s never crash; after them every moment carries the same chance (a crash in 4 s on average), so no timing trick works.
- The last player to bank before the crash gets +50% on that bank; a round ends early once everyone banked.
- Names pop up with their amount as players bank; the result of a round shows for 2 s. An Away player never holds a round up. A bank counts at its arrival minus that player's lag, and a click from before the round began banks nothing (it used to bank 100); the host waits 150 ms after the crash for banks still on their way.
- Points only, no money theme. Ranked by the total. The biggest single bank feeds Daredevil.

### Meteor Shower (45 s, `run`)

- Meteors fall all game. Each shows a red warning shadow for 1.1 s (radius 90) that fills its circle as it comes down, then lands; about 15% are big, radius 150 with 1.5 s of warning. The rock streaks in from the upper right over the last 0.3 s and the impact flashes amber for 0.4 s, so everyone sees where it hit.
- A present runner within the meteor's radius plus their own 16 px at impact is hit: one hit, stunned 0.8 s under circling stars with a boom on their page alone, then 1.5 s no meteor can hit them, shown as a light blue shield from the hit until it ends.
- The rate ramps from 1.2 to 3.2 a second over the game with 2 players, and each present player over 2 adds a twelfth (half again with 8, 4.8 a second at the end); Away players add none. Simulated dodging runners met 1.4 to 1.7 times the danger with 8 as with 2, where twice the meteors with 8 crowded the board.
- Half aim at a random present runner, the rest at the best of 6 random spots by distance to the meteors still falling. Each is announced 150 ms before its shadow shows (`spawnLead`), the last lands at least 100 ms before the end, and the whole circle stays between the top bar and the score pills; a wall above the pills keeps runners from hiding under them.
- Each runner is judged at impact plus their lag beyond the host's, 100 ms at most, so a far friend is judged where their own screen had them.
- Ranked by fewest hits. Fewest hits feeds Untouchable, only among players never Away during the game.

### Light Trails (3 rounds of 20 s at most, `run`)

- Paint Grab's 40 px cells, 48 x 23 of them between the top bar and the score pills (y 80 to 1000, a ceiling and a floor no runner passes). Every cell your runner's centre sweeps through between two ticks takes your colour and the time, so no speed or dash leaves a gap.
- Entering another player's trail puts you out, unless that cell was marked under 150 ms before: two runners crossing at once both live, the cell keeps its first colour, and a friend's lag stays inside that grace. Entering your own trail is out once you left that cell over 600 ms ago; standing still keeps your own cell fresh.
- Out plays `out` on every page and leaves a ghost that marks and hits nothing. Away players are out at once, silently, and add nothing.
- A round ends when one player or nobody is left, or after 20 s. A point for each cell you marked while in, +20 to the last one standing. The grid clears every round.
- Between rounds the result shows for 1.5 s, then runners snap home, frozen, and count 3 2 1 Go like the party, every beep heard together (`at`).
- Ranked by points. The longest trail in a single round feeds Trailblazer (`84 Cells`).

### Sumo Ring (3 rounds of 25 s at most, `run`)

- A raised ring in the middle of the board shrinks from radius 420 to 180 over a round and grows back as the next count starts. The game sets its own starts, evenly round the ring at 70% of its radius (294 px).
- Runners bump as in King of the Hill (`Runner.bump`): overlapping runners push apart at 700 px/s, and a dash shoves at 1200 px/s here (`sumoShove`, 3000 elsewhere) and stuns 0.6 s under circling stars. A shove carries 300 px, so the middle holds while the ring is wider than that and a dash near the edge throws a rival out; a plain bump moves them about 175 px. At 3000 every landed dash was a knockout from anywhere.
- A runner whose centre leaves the ring is out: `out` on every page and a ghost that touches nothing. Your own stretch of the edge glows red as your runner comes within 160 px of it.
- A round ends when one player or nobody is left, or after 25 s; the result shows for 1.5 s, then the 3 2 1 Go as in Light Trails.
- A point for each rival you outlast in a round. Away players are out at once and nobody outlasts them.
- Ranked by points. Heavyweight goes to the most rivals out within 1 s of your last touch, a plain bump too (`3 Knockouts`).

### Musical Chairs (45 s, `run`)

- The music plays from Go for a hidden 3 to 6 s, then stops and chairs appear (radius 44): one fewer than the players still in, at least one. Every page hears the stop together (the signal sound, `at`), and a pill on top shows dancing bars while the music plays and Grab a chair once it stops, so a player with the music turned down plays the same.
- The stop and its chairs reach the view 150 ms ahead (`stopLead`), so every page shows them at the host's moment; nothing in the view gives the stop away sooner.
- Each chair takes the best of 10 random spots by distance to the runners still in, 200 px from every other chair, clear of the top pill and the score pills.
- The first runner to touch a free chair sits on it: snapped on, frozen there, with a seat sound of their own. Like Target Rush, a touch counts when that player saw it (lag taken off, 150 ms at most), and a chair stays open for 100 ms after its first touch, the earliest touch sitting.
- Once every chair is taken, or 5 s after the stop (plus 150 ms for touches on their way), everyone without a chair is out with an out sound of their own and runs on as a ghost. After 1.5 s the chairs go and the music starts again.
- The last one left wins the round, then everyone is back for another while time remains. A set needs 3 s of music and 2 s to sit before the 45 s are up; with less left the game ends there (42 to 45 s in simulated games), and a set still open at 45 s is judged then.
- Points: going out scores the rivals already out that round, and the winner scores everyone else; whoever is still in when time runs out counts the rivals out so far. Ranked by the points summed over the rounds.
- Away players get no chair and are out at the next stop.
- Quick Sit: the fastest seat after the chairs appeared, lag taken off, lowest wins.

### Color Call (45 s at most, `run`)

- An 8 x 4 grid of 200 px tiles under the call pill, each one of 4 kinds told apart by colour and symbol: a red cross, a green triangle, a blue circle and a yellow square. Every 2 by 2 block holds all four, so every kind is at most one tile's diagonal (283 px, a third of a second) from anywhere on the grid. A fresh layout from the seed every call; runners start on the grid.
- The first call comes 1 s after Go: the pill names a kind with its symbol and drains until the drop. The kind is picked 150 ms ahead (`callLead`), and every page hears the call (signal) and the drop (drop) together (`at`).
- A call gives 3 s, 0.25 s less each call, 1.2 s at least. Then every other tile drops: anyone whose runner's centre is not on a called tile, the void off the grid included, is out with an out sound of their own and runs on as a ghost.
- Each runner is judged at the drop plus their own lag, 150 ms at most, so a far friend who made it on their screen stays in. Away players are out at the next drop.
- The tiles come back 1 s after the drop, the last safe ones fading as the fresh ones fade in, and the next call comes 1 s later: 12 calls fit, the last drop 44.8 s after Go. A call whose drop would land after the end is not made.
- One player left, or none, ends it 1 s after that drop; otherwise it ends at 45 s.
- Ranked by the call each player went out at; everyone still in shares first.
- Closest Call: the shortest time between reaching a called tile (as that player saw it) and the drop, under 1 s only, lowest wins.

### Coin Rush (45 s, `run`)

- Coins appear all game: silver (radius 18) is worth 1 and lasts 12 s, gold (radius 22, about 10%) is worth 3 and lasts 4 s. Both fade in over 150 ms and out over their last second.
- About 2 a second plus 0.5 for each present player over 2 (5 with 8), new ones stop at 30 on the board, loose ones counted; Away players add none. Each takes the best of 8 random spots by distance to every runner and coin, stays between the top bar and the score pills, and is announced 150 ms before it shows (`spawnLead`).
- Touching a coin takes it, with a coin sound on the taker's page and a +1 or +3 rising in their colour; when two runners touch it in the same tick, the nearer takes it. Touches use the positions as the host has them, like Paint Grab's buckets.
- Runners bump as in King of the Hill: overlapping runners push apart at 700 px/s, and a dash shoves at 3000 px/s and stuns 0.6 s under circling stars. A dash hit knocks a fifth of the victim's coins loose, rounded, 1 at least and 5 at most, none from an empty purse: they burst out where the victim stood 150 ms later, announced like new coins, fly 80 to 140 px out over 0.4 s, then lie as silver for 12 s for anyone to take, the victim too. The shover hears a hit on every dash hit, the victim a drop when coins fall.
- Ranked by coins. Coins knocked loose feed Pickpocket.

### Steady Hand (40 s, `point`)

- A light blue ring glides the board on a path drawn fresh every game: a chain of arcs, each 150 to 360 px round and turning 0.6 to 2.4 rad either way, every one checked to stay inside the play area (the ring clear of the top bar, the score pills and 48 px from the sides) with room for a full 150 px turn after it, so it never turns tighter than 150 px and stays catchable (`pathOf`). It starts in the middle above the countdown. Every page works its place out from the path in the view (`ringAt`).
- It speeds up evenly from 220 to 420 px/s and shrinks from radius 70 to 46.
- A pointer inside the ring scores 10 points a second, doubled once it stayed inside 2 s unbroken and tripled after 5 s (1130 at most). Leaving the ring or going Away breaks the streak. A coin sounds for you when your multiplier steps up, and ×2 or ×3 fades in by your pointer in your colour.
- Each pointer is judged against the ring where it was that player's trip beyond the host's ago (`lags[slot] - lags[0]`, the 50 ms glide cancelling out), 150 ms at most; the glide alone put a centred pointer 28 px off at full speed. Every player's own clock is judged from Go to the end in full, so lag never costs time; the game ends 150 ms after its 40 s for the last moments still on their way.
- Ranked by the points shown (rounded down), so an equal number is a tie. The longest unbroken streak, 1 s at least, feeds Surgeon.

### Quick Draw (8 rounds, `point`)

- Each round a lamp under the countdown waits a hidden 1.5 to 4.5 s, then turns green. The host announces the moment 200 ms ahead with the `signal` sound timed for it, so every page turns green and sounds at once; no page learns the moment earlier.
- A click counts at its arrival minus that player's lag, 150 ms at most, and its reaction is that moment minus the green, up to 1.5 s. A click before the green, or under 100 ms after it (`guessUnder`, quicker than anyone reacts, so a guess), sits you out for the round (Too Soon); a click from before the round began counts for nothing.
- The three fastest get 3, 2 and 1 points, and an equal reaction shares the place (100, 120, 120 and 140 ms score 3, 2, 2 and 0).
- A round ends once everyone present clicked or jumped, never before the green, so a round everyone jumped still shows it; otherwise 1.5 s after the green, plus 150 ms for clicks still on their way. Everyone's reaction then shows as a card, fastest first, for 1.5 s. An Away player never holds a round up.
- The lamp tells you Wait, then Click, then your time in ms, Too Soon after a jump, or Too Slow when the round ended without your click.
- Ranked by the total. The fastest single reaction feeds Lightning, lowest wins.

### Memory Lights (60 s at most, `point`)

- Six round pads (radius 100) sit on a ring of radius 300 round the middle of the board, each in the colour and shape of one player look (0 to 5) with its own tone (`pad0` to `pad5`). A lit pad's shape turns dark, so colour alone never tells pads apart.
- Each round lights one sequence, the same for everyone: 3 lights the first round, then the same lights plus one more each round, never one pad twice running. A light shows 600 ms, 25 ms less each round down to 450 (round 7), with 200 ms dark between two and 600 ms before the first.
- Each light and its tone are announced 150 ms ahead (`lead`), so every page lights and sounds it at the same moment; the view never holds a light before then.
- Playback opens as the last light goes out and lasts 1.5 s a light plus 2 s. Every pointer is hidden from 150 ms before it until the round settles, so nobody copies; the game draws your own pointer and brightens the pad under it. A right pad flashes, plays its tone to you alone and fills one of your dots above a timer in the middle of the ring.
- A wrong pad puts you out at once, with the `out` sound to you alone; not finishing in time puts you out after the 150 ms wait for clicks in flight. A click before playback or off the pads counts for nothing, and a click counts at its arrival minus that player's lag, 150 ms at most.
- Finishing early waits for the others. A round settles once everyone still in finished or is out, then rests 1 s. Away players never hold a round up and are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s are up, so a slow table never gets a round it cannot finish. The game ends when no round fits, when everyone present is out (after the rest), or 60 s after Go. Bots pressing a pad every 350 ms reached round 7 (9 lights) and ended at 54.3 s; at 600 ms they reached round 6 and ended at 52.1 s.
- The music rests the whole game (`music: false`), so every tone is heard.
- Ranked by rounds completed, then by less time over them (from playback opening to the last right pad); the score pill shows rounds completed, or Out. The longest sequence played back feeds Elephant (`9 Lights`).

### Odd One Out (8 rounds, `point`)

- Each round shows a fresh field of shapes in one colour (light blue, green, amber or white), all alike but one: 16, 19, 22, 25, 27, 30, 33 and 36 shapes over the 8 rounds, one to a cell of a 9 by 4 grid (192 by 208 px from y 184), nudged up to 28 px inside it, so shapes never overlap and stay clear of the round label, a notice, the sides and the score pills.
- Rounds 1 to 3 the odd one is another shape (of 8), rounds 4 to 6 another shade (70% against 40% or 100%, then 48% or 92%, then 55% or 85%), rounds 7 and 8 turned 30° and then 20° (never a circle or ring, whose turn cannot show). Every field is checked to differ plainly, turns measured against the shape's own symmetry.
- Each field is announced 150 ms before it shows (`lead`), the first 600 ms after Go, so every page draws it at the same moment; it fades in over 150 ms.
- The first three right clicks get 3, 2 and 1 points, judged by seen time: a click counts at its arrival minus that player's lag, 150 ms at most, and each place is final once 150 ms passed since it was seen, when nothing earlier can still arrive. One find a player a round; a right click plays `hit` to you alone and rings the shape green on your page at once.
- A wrong shape locks your clicks for 1 s from when it was seen, with `miss` to you alone; your pointer fades while a ring round it fills back. A click on empty space (more than 64 px from every shape) or before the field shows is nothing.
- A round ends after three finds, once everyone present found it, or after 8 s and the 150 ms wait. A 1.5 s reveal follows (the odd one ringed, the rest faded to 35%, the finders with their points under it), then the next field. Away players never hold a round up.
- Every pointer is hidden the whole game, so nobody follows a rival to the answer; the game draws your own. No timer pill: `Round 3 Of 8` sits under the top bar, notices below it. Bots finished in 23.6 s with 8 players and 56.6 s with 2.
- Ranked by points. The fastest placed find, in ms from the field showing, feeds Eagle Eye (lowest wins).

## Who's Driving

3 to 8 players, up to 3 minutes a round; the game ends once everyone still here has been a Saboteur once (3 to 6 players one round each, 4 rounds from 7, at most 8), or when fewer than 3 players are left. The round count shown takes this round's Saboteurs as served only once the reveal has named them, so someone going Away changes it the same whatever their role. One shared cursor. Control passes in secret between all players. One of them is the Saboteur.

### A Round

1. Roles (5 s): each page shows its own role privately; a click captures the mouse early (control is `drive` but not active, and `none` for a watcher). From 7 players there are 2 Saboteurs, who see each other; the last round draws only as many as have not served, so at 7 players it has one and nobody sabotages twice. The Saboteur's card says `Make the route fail, then lie about your legs`. Away players watch the round; with fewer than 3 players here they stay in it and may vote, so every honest player has 2 suspects, and the Saboteur is drawn from those here.
2. The drive (45 s, `drive`): a click locks the pointer on every page. Your mouse moves the shared cursor only while you hold control; its speed caps at 700 px/s, so a handover mid move wobbles and honest mistakes happen.
   - The drive splits into about 10 legs of 3 to 6 s; each leg goes to one random player, with fair shares of time; everyone gets at least one leg, every driver's first leg comes before anyone's second, and every driver's first is one of 4 s or more (only the Saboteurs' were, so a shorter first leg proved its driver honest in most rounds). Away players get none, and a player who leaves or goes Away mid drive hands their current and later legs to present players. A route done early drops the legs never driven.
   - Everyone sees the leg number and a timeline of legs. Only the current driver sees a private `You drive leg N` glow; a Saboteur also sees a soft reminder of the role through the round, and their page draws the cursor from their own mouse with no lag. Calling it out in Discord is part of the game, true or not.
   - The team's goal: touch 4 landmarks in order. Mud halves the speed. Lava sends the cursor back to the last landmark touched (the start before the first).
   - The Saboteur wants the route to fail without getting caught.
3. Replay (a quarter of the drive plus 1 s, 10 s at most): the path plays again at 4x or faster, coloured by leg.
4. Claims (30 s): each player marks the legs they drove (rows show the leg's span, `12 To 16 s`), pre filled with the truth and editable, under `Mark The Legs You Drove`, or `Hide Your Legs, Untick Or Claim Others` for a Saboteur; Lock In ends it early once everyone locked in. All claims show at once: a leg claimed twice turns red, an unclaimed leg orange.
5. Talk (60 s, in Discord): the panel lists only legs claimed twice or by nobody (or `Every leg claimed once`) so the map stays visible; everyone pressing Ready To Vote ends it early.
6. Vote (20 s, ends early once every member voted): in private, one name each, never your own. Claims, talk and vote wait for every member who has not left, Away or not, and every `N Of M` count (locked in, ready, voted) counts them: Away only means no mouse for 60 s, and a table talking in Discord went Away together, so claims, talk and vote ended at once with no votes and handed the Saboteur +5, or one active player's Ready and vote ended both for everyone (found 7 December 2026). Each phase has its time limit, so someone truly gone costs that at most.
7. Reveal (10 s): the replay recolours by the real drivers and the Saboteur unmasks; each row says why (`Failed +3, Hid +2, 12`: route, hiding or voting right, then the total). Final Standings show places, ties share one (1st, 1st, 3rd) and every winner is marked.

### Points

- Route done: each honest player +2. Route failed: each Saboteur +3.
- If the most votes land on one player (a tie does not count) and that player is a Saboteur, that Saboteur is caught and each player who voted for a Saboteur gets +1. Each Saboteur not caught gets +2.

Why it works: honest claims never clash. A Saboteur has to lie about legs, and each lie either clashes with an honest claim or leaves a bad leg unclaimed. Nothing proves it, so the talk decides.

### Setup

- A shuffle bag gives everyone the Saboteur role once before anyone gets it again; a player who leaves and comes back from the same PC (`returning`) keeps their place in it and their score, while anyone else in that seat, a namesake too, starts fresh at the lowest score and watches the round. Rounds run until everyone still here has served once.
- 4 hand made boards (Park, Harbour, Volcano, City), each with 6 or more landmarks, mud and lava; each round takes a board and a random route of 4 landmarks from the seed, chosen by estimated path time (a coarse grid shortest path around lava, mud counting double, worked out once per board): 11 to 20 s in total, no hop under 1.5 s. Watchers see a small `Watching` panel during the drive and replay.
- Balance targets, tuned with bots in `Tests/Games/WhosDriving.ts`: honest teams finish about 85% of routes with no sabotage and about 45% with a Saboteur.
