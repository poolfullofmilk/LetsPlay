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
| `Scripts/Games/Players.ts` | The 8 colour and shape pairs (slot 7 violet `#a78bfa`, so the light blue only ever means the accent), `placementPoints`, `drawShape` |
| `Scripts/Games/Theme.ts` | Board size and every colour, size, radius, depth and timing the games use, the shared helpers (glass pills and panels, the two shadows, even on every side, drawn as soft rings and never with `shadowBlur`, every shadow of a layer before what it lifts, score chips, the timer ring that drains and turns amber in the last 10 s, name tags), `drawHud` the floating title, rule, timer and score pills every game draws on top, `drawText` |
| `Scripts/Games/Runner.ts` | Runner speeds and sizes, `step` (moves a runner or cursor toward a target), `accept` (the host's check of a reported position), `sweep`, `touches` |
| `Scripts/Games/CursorParty/CursorParty.ts` | The party: six mini games, choosing, warm ups, placement points, podium and awards |
| `Scripts/Games/CursorParty/TargetRush.ts`, `CursorTag.ts`, `MazeRace.ts`, `KingOfTheHill.ts`, `PaintGrab.ts`, `CashOut.ts` | One mini game each |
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
| `start(players, { seed, now })` | A new state. `players` is `[{ slot, name, away }]` in slot order, the host is slot 0; `away` is true for someone Away and not Ready when the game starts, who watches the first round (a Ready player is never Away at the start, waiting for slower friends benches nobody) |
| `input(state, slot, message, now)` | A message from that player's page (below); returns the state |
| `tick(state, now, positions, lags)` | Steps the game; `positions` is `{ [slot]: { x, y, dashing } }` for every player whose control is `point` or `run`, as the host accepted them, plus `cursor: { x, y }` while someone drives; `lags` is `{ [slot]: ms }`, what each player sees behind the host; returns the state |
| `view(state, now)` | What every page may see, JSON only, never a secret (no roles, no drivers, no crash moment) |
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
| `{ kind: "sound", name, slot? }` | A short sound: `hit`, `miss`, `tag`, `bank`, `crash`, `splash`, `finish`, `win`. With a `slot` it plays on that player's page alone (your own hit, miss, bank, stun), without one on every page (crash, finish, tag, win) |
| `{ kind: "note", text }` | A line for the host's log, such as a round or mini game starting and its result. Never a secret before every page shows it: Who's Driving names the saboteurs only at the reveal |

### Control

`control(...)` returns `{ mode, ... }`:

| Mode | The page | Sends |
|---|---|---|
| `none` | The normal pointer, for panels | Only panel messages |
| `point` | Your pointer shows as your shape to everyone; left clicks count | `{ kind: "point", x, y }` 30 times a second while it moves, `{ kind: "click", x, y }`; the host works out what was under it at the moment that player saw it |
| `run` | Your mouse steers your runner; a left click locks the pointer to the board (the board asks for it with Click To Capture Your Mouse until then, below any notice the game shows), Escape frees it; right click dashes | `{ kind: "run", x, y, dash }` 30 times a second (2 ms of slack on the 33 ms, or a 60 Hz screen reports 20), `dash` true on the report that starts one |
| `drive` | A left click locks the pointer (asked for the same way), Escape frees it; with `active: true` your mouse steers the shared cursor | `{ kind: "drive", x, y }` 30 times a second, only while active |

`control` runs on every page every frame, so it returns what the view already holds rather than building it again. Extra fields: `walls` (`[{ x, y, width, height }]`, solid for `run` and `drive`), `zones` (`[{ x, y, width, height, factor }]`, speed multiplied inside, Who's Driving's mud), `speed` (px/s, default the runner's 900), `at` (`{ x, y }`, where a runner or the cursor starts), `frozen` (true while it may not move).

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
- Player colours and shapes come from `Players.ts` by slot, always together: no player is ever told apart by colour alone.
- `Board.ts` draws runners and pointers after `draw`, each as its shape in its colour with the name under it; a game changes how one looks through `view.marks = { [slot]: { ghost, it, frozen, stunned, knocked, hidden } }`. Three gold stars circle the head of anyone `stunned`, `frozen` or `knocked`, on a tilted ring so they pass behind the runner on the far side and come forward, larger, on the near side (a turn every 1.2 s, the owner's asks of 7 December 2026), and your own stun shows them at once, before the view says so.
- The host sends each page what changed in its view with its secret in one message, checked 20 times a second and at once when that page's secret changed, so a panel never reads a new secret against an old view. A page that joins late or comes back gets the whole view the same way, a patch from nothing. Dots travel as whole pixels.

## Fair Play

- Runner: your mouse steers a runner that chases your pointer at 900 px/s on the board, the same for every mouse and DPI. Nobody teleports.
- Dash: right click, double speed for 0.3 s, then 4 s before the next; a thin ring fills round your own runner while it recharges.
- Prediction: your page moves your own runner at once and reports it up to 60 times a second, evenly whatever the screen, over the unreliable `dots` channel, where a lost report is overtaken by the next; a report with a dash goes on the reliable one. Each report carries its frame's time, and one older than the last that arrived is dropped. The host replays each report, checks speed and walls (`Runner.accept`), and judges. More than 20 px apart, your runner snaps to the host's.
- Speed is a time budget kept on the runner: the host's clock earns it 1.1 seconds of travel per second, at most 0.3 s is banked, and every px a report moves spends it. No report rate beats the speed (a 1000 Hz flood covers 1.2 s of runner in 1.2 s plus the 0.3 s bank), and an honest 60 Hz stream with jittered arrival is never clipped.
- Lag: the host pings every page each second; a click counts at the moment you saw what you clicked, your lag taken off, and contacts are judged with up to 100 ms of rewind. The host's own clicks count a frame back, and it sees friends 50 ms behind like every page, so its contacts rewind that far too and everyone is level.

## Cursor Party

2 to 8 players, about 7 minutes: 5 choices, 6 warm ups, the six games, a 4 s results panel after each, a 10 s podium and 10 s of awards. The longest party runs about 7.5 minutes, a typical one 6.

- Six mini games, each played once. Before each, the last placed player (Away players skipped, ties broken at random) picks the next from 2 offered. Everyone sees the two offered games with a short line each, only the chooser can click one, and the others see `Sam Is Choosing`; 10 s unanswered picks the first offered. The first pick goes to a random player; the sixth game has no choice. A chooser who leaves or goes Away passes the choice on at once, with at least 5 s left.
- Each mini game opens with a warm up (5 s for the run games, 3 s for Target Rush and Cash Out, which have nothing to move): runners and pointers move freely, the rule shows on top, nothing counts. The sixth game's warm up says it counts double.
- Away players sit out the running mini game: their position is ignored (they paint, tag, hold and trigger nothing, add no targets, and Cash Out never waits for them). Whoever is still Away when it ends places below everyone who played, whatever their number (an Away runner is never tagged, so 0 s as It used to win Cursor Tag), and wins no award. Coming back takes part again at once.
- After every mini game a results panel shows for 4 s: placements (tied players share one), points gained and totals; the sixth shows it counted double. Then the next choice, or the podium after the sixth.
- Placement points after each: 1 for each player you beat, plus 1 (with 8 players 8 down to 1). Ties share: tied players beat the same players. The sixth mini game counts double.
- End: a podium for 10 s, tied players standing level and everyone level with the third named on its block, then Awards for 10 s, titles only, no points, each to one player with its number: Sharpshooter (best Target Rush accuracy over hits and misses, 5 at least; a click that lost the 150 ms race is neither; a tie goes to more clicks), Slippery (least time as It), Bulldozer (most pushes in King of the Hill), Daredevil (biggest single Cash Out bank), Speedrunner (fastest Maze Race finish). An award nobody earned is left out, a tie is broken at random, and an award keeps its winner's name whoever sits in that seat later.
- A late joiner watches until the next mini game, then starts at the lowest score. A player who leaves during a mini game gets no placement points for it and keeps their score.

### Target Rush (45 s, `point`)

- Targets pop up and shrink to nothing over 2 s: big ones (radius 72) 1 point, medium (52) 2, small (34) 3, and a gold one (radius 44, 3 s, drifting at 160 px/s and bouncing off the edges) 5.
- Spiky red bombs (radius 50, 2 s) cost 3. Look before you click.
- Three hits in a row double the next hit, then the count starts again; a miss (a click on nothing or on a bomb) breaks the streak and locks your clicks for 250 ms, so spamming loses.
- Each target is announced 150 ms before it shows (`spawnLead`), so every page draws it at the same moment as the host's; without that the host won 58 to 76% of equal races.
- About 0.8 spawns a second per player: about 12% bombs and 5% gold, the rest split between the sizes; each spawn takes the best of 12 random spots by distance to every pointer and target, so camping the middle fails. Targets and bombs stay above the score pills (y at most the board height minus the HUD height minus the radius); Away players add no spawns. Pops carry the player's slot and draw in that player's colour; your own hit and miss sounds play on your page alone.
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

## Who's Driving

3 to 8 players, up to 3 minutes a round; the game ends once everyone still here has been a Saboteur once (3 to 6 players one round each, 4 rounds from 7, at most 8), or when fewer than 3 players are left. The round count shown takes this round's Saboteurs as served only once the reveal has named them, so someone going Away changes it the same whatever their role. One shared cursor. Control passes in secret between all players. One of them is the Saboteur.

### A Round

1. Roles (5 s): each page shows its own role privately; a click captures the mouse early (control is `drive` but not active, and `none` for a watcher). From 7 players there are 2 Saboteurs, who see each other; the last round draws only as many as have not served, so at 7 players it has one and nobody sabotages twice. The Saboteur's card says `Make The Route Fail, Then Lie About Your Legs`. Away players watch the round; with fewer than 3 players here they stay in it and may vote, so every honest player has 2 suspects, and the Saboteur is drawn from those here.
2. The drive (45 s, `drive`): a click locks the pointer on every page. Your mouse moves the shared cursor only while you hold control; its speed caps at 700 px/s, so a handover mid move wobbles and honest mistakes happen.
   - The drive splits into about 10 legs of 3 to 6 s; each leg goes to one random player, with fair shares of time; everyone gets at least one leg, every driver's first leg comes before anyone's second, and every driver's first is one of 4 s or more (only the Saboteurs' were, so a shorter first leg proved its driver honest in most rounds). Away players get none, and a player who leaves or goes Away mid drive hands their current and later legs to present players. A route done early drops the legs never driven.
   - Everyone sees the leg number and a timeline of legs. Only the current driver sees a private `You Drive Leg N` glow; a Saboteur also sees a soft reminder of the role through the round, and their page draws the cursor from their own mouse with no lag. Calling it out in Discord is part of the game, true or not.
   - The team's goal: touch 4 landmarks in order. Mud halves the speed. Lava sends the cursor back to the last landmark touched (the start before the first).
   - The Saboteur wants the route to fail without getting caught.
3. Replay (a quarter of the drive plus 1 s, 10 s at most): the path plays again at 4x or faster, coloured by leg.
4. Claims (30 s): each player marks the legs they drove (rows show the leg's span, `12 To 16 s`), pre filled with the truth and editable, under `Mark The Legs You Drove`, or `Hide Your Legs, Untick Or Claim Others` for a Saboteur; Lock In ends it early once everyone locked in. All claims show at once: a leg claimed twice turns red, an unclaimed leg orange.
5. Talk (60 s, in Discord): the panel lists only legs claimed twice or by nobody (or `Every Leg Claimed Once`) so the map stays visible; everyone pressing Ready To Vote ends it early.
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
