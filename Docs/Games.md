# LetsPlay, The Games

How a game is built and every rule of Cursor Party and Who's Driving. Read before touching anything under `wwwroot/JS/Games` or `Tests/games.mjs`. Part of `CLAUDE.md`, its rules bind the same way.

## How A Game Runs

- The host's page runs the game; every other page only draws it. The host's page holds the whole state, steps it 60 times a second (`Board.js`), and sends each page what it may see: the public view to everyone whenever it changed (20 times a second at most, so keep what changes every tick small and send big things like a replay path only in the phase that needs them), each player's secret view to that player alone, and the positions of runners and pointers (`dots`) 60 times a second.
- Every page draws the board itself from the view it got, on a 1920 x 1080 canvas scaled to its window. No picture of the board ever travels, so it is sharp at any size and costs a few kilobytes a second.
- Your own runner, pointer or cursor moves on your own screen at once (`Runner.js`, the same code the host checks with), and the host corrects it only when it lands more than 20 px from where the host put it.
- A game module is pure: state in, state out. No DOM, no timers, no `Date`, no `performance`, no `Math.random`: time arrives as `now` (the host's clock in ms) and chance comes from the seeded `random` the module was started with (`Random.js`), so a seed replays a round exactly and `Tests/games.mjs` runs every rule in Node without a browser.
- One seed per round: mazes, spawns, crash moments, legs and boards all come from it.

## The Files

| File | Holds |
|---|---|
| `JS/Games/Random.js` | `seeded(seed)` gives a `random()` like `Math.random`, `between`, `whole`, `pick`, `shuffle` |
| `JS/Games/Players.js` | The 8 colour and shape pairs (slot 7 violet `#a78bfa`, so the light blue only ever means the accent), `placementPoints`, `drawShape` |
| `JS/Games/Theme.js` | Board size and every colour, size, radius, depth and timing the games use, the shared helpers (glass pills and panels, the two shadows drawn without `shadowBlur`, score chips, the timer ring that drains and turns amber in the last 10 s, name tags), `drawHud` the floating title, rule, timer and score pills every game draws on top, `drawText` |
| `JS/Games/Runner.js` | Runner speeds and sizes, `step` (moves a runner or cursor toward a target), `accept` (the host's check of a reported position), `sweep`, `touches` |
| `JS/Games/CursorParty/CursorParty.js` | The party: six mini games, choosing, warm ups, placement points, podium and awards |
| `JS/Games/CursorParty/TargetRush.js`, `CursorTag.js`, `MazeRace.js`, `KingOfTheHill.js`, `PaintGrab.js`, `CashOut.js` | One mini game each |
| `JS/Games/WhosDriving.js` | Who's Driving whole: roles, legs, the drive, replay, claims, talk, vote, reveal, points |
| `JS/Games/WhosDrivingBoards.js` | The four hand made boards |
| `Tests/games.mjs` | Every rule below in Node, plus bot matches for Who's Driving's balance |

All game files are ES modules (`export`), loaded by the page as modules and by `node Tests/games.mjs` directly.

## A Game Module

`CursorParty.js` and `WhosDriving.js` each export one default object; `Board.js` knows nothing else about them:

| Member | What |
|---|---|
| `id`, `title` | `"cursorParty"`, `"Cursor Party"` |
| `fewest`, `most` | Players allowed, 2 to 8 and 3 to 8 |
| `start(players, { seed, now })` | A new state. `players` is `[{ slot, name }]` in slot order, the host is slot 0 |
| `input(state, slot, message, now)` | A message from that player's page (below); returns the state |
| `tick(state, now, positions, lags)` | Steps the game; `positions` is `{ [slot]: { x, y, dashing } }` for every player whose control is `point` or `run`, as the host accepted them, plus `cursor: { x, y }` while someone drives; `lags` is `{ [slot]: ms }`, what each player sees behind the host; returns the state |
| `view(state, now)` | What every page may see, JSON only, never a secret (no roles, no drivers, no crash moment) |
| `secret(state, slot, now)` | What only that player may see, or `null` |
| `control(view, secret, slot, now)` | How that page's mouse works right now (below). Reads only the view and the secret, so every page works it out for itself and the host checks with the same answer |
| `panel(view, secret, slot, now)` | Buttons and text shown over the board on that page, or `null` (below) |
| `draw(context, view, secret, page)` | Paints the board on a 2D context in board pixels (1920 x 1080), runners excluded |
| `join(state, player, now)` | A late joiner: watches until the next mini game or round, then plays starting at the lowest score |
| `leave(state, slot, now)` | Gone for good after 30 s without coming back; their score stays on the board |
| `away(state, slot, away, now)` | 60 s without input marks a player Away: skipped for roles, legs and choosing, still in standings |
| `over(state)` | True once the podium has been shown long enough |

`state.effects` is an array the module pushes to and `Board.js` empties each tick:

| Effect | Meaning |
|---|---|
| `{ slot, kind: "snap", x, y }` | Put that runner (or, with `cursor: true`, the shared cursor) here, on the host and on their page |
| `{ slot, kind: "push", x, y }` | A shove: a velocity in px/s added to their runner, fading out over 0.3 s |
| `{ slot, kind: "stun", until }` | Their runner stops until that host time |
| `{ kind: "sound", name }` | A short sound on every page: `hit`, `miss`, `tag`, `bank`, `crash`, `splash`, `finish`, `win` |

### Control

`control(...)` returns `{ mode, ... }`:

| Mode | The page | Sends |
|---|---|---|
| `none` | The normal pointer, for panels | Only panel messages |
| `point` | Your pointer shows as your shape to everyone; left clicks count | `{ kind: "point", x, y }` 30 times a second while it moves, `{ kind: "click", x, y }`; the host works out what was under it at the moment that player saw it |
| `run` | Your mouse steers your runner; a left click locks the pointer to the board, Escape frees it; right click dashes | `{ kind: "run", x, y, dash }` 30 times a second, `dash` true on the report that starts one |
| `drive` | A left click locks the pointer, Escape frees it; with `active: true` your mouse steers the shared cursor | `{ kind: "drive", x, y }` 30 times a second, only while active |

`control` runs on every page every frame, so it returns what the view already holds rather than building it again. Extra fields: `walls` (`[{ x, y, width, height }]`, solid for `run` and `drive`), `zones` (`[{ x, y, width, height, factor }]`, speed multiplied inside, Who's Driving's mud), `speed` (px/s, default the runner's 900), `at` (`{ x, y }`, where a runner or the cursor starts), `frozen` (true while it may not move).

`Board.js` adds `lag` to every `click` (the ms that player sees behind the host, half their round trip plus a frame, 150 at most, 0 for the host) and checks every `run` and `drive` report with `Runner.accept` before `tick` sees it.

### Panels

`panel(...)` returns `null` or `{ title, text, items, action, endsAt }`, drawn as a glass card over the board:

- `title`: short Title Case, no end punctuation (`Pick The Next Game`).
- `text`: one optional line under it (`Sam Is Choosing`).
- `items`: `[{ id, label, detail, slot, state, message }]`; `slot` shows that player's colour and shape beside the label; `state` is one of `on`, `off`, `red`, `orange`, `win` or nothing; clicking an item with a `message` sends that message to the host.
- `action`: an optional `{ label, message }` filled button at the bottom right.
- `endsAt`: host time the panel closes, drawn as a countdown.

### Drawing

- Use `Theme.js` and its helpers for every colour, font, size and surface, so the same thing looks the same in every game: the board surface `#2a2a2a`, lines white at 10% and 15%, text white at 85% and 60%, the accent `#b1d1fe`, amber `#f5b544` for warnings, red `#f2645a` for danger, green `#5cc98c` for good, Nunito.
- Every mini game and Who's Driving phase draws `Theme.drawHud(context, { title, rule, endsAt, now, scores })` at the top: the title left, the one line rule in the middle, the time left right.
- Player colours and shapes come from `Players.js` by slot, always together: no player is ever told apart by colour alone.
- `Board.js` draws runners and pointers after `draw`, each as its shape in its colour with the name under it; a game changes how one looks through `view.marks = { [slot]: { ghost, it, frozen, stunned, hidden } }`.

## Fair Play

- Runner: your mouse steers a runner that chases your pointer at 900 px/s on the board, the same for every mouse and DPI. Nobody teleports.
- Dash: right click, double speed for 0.3 s, then 4 s before the next.
- Prediction: your page moves your own runner at once and reports it 30 times a second on the reliable channel. The host replays each report, checks speed and walls (`Runner.accept`), and judges. More than 20 px apart, your runner snaps to the host's.
- Lag: the host pings every page each second; a click counts at the moment you saw what you clicked, your lag taken off, and contacts are judged with up to 100 ms of rewind. The host sees the board with no lag, so this puts friends level with the host.

## Cursor Party

2 to 8 players, about 15 minutes.

- Six mini games, each played once. Before each, the last placed player (Away players skipped, ties broken at random) picks the next from 2 offered, privately on their page, while the others see `Sam Is Choosing`; 10 s unanswered picks the first offered. The first pick goes to a random player.
- Each mini game opens with a 5 s warm up: runners and pointers move freely, the rule shows on top, nothing counts.
- Placement points after each: 1 for each player you beat, plus 1 (with 8 players 8 down to 1). Ties share: tied players beat the same players. The sixth mini game counts double.
- End: a podium for 10 s, then Awards for 10 s, titles only, no points, each to one player with its number: Sharpshooter (best Target Rush accuracy, 5 clicks at least), Slippery (least time as It), Bulldozer (most pushes in King of the Hill), Daredevil (biggest single Cash Out bank), Speedrunner (fastest Maze Race finish). An award nobody earned is left out, a tie is broken at random.
- A late joiner watches until the next mini game, then starts at the lowest score. A player who leaves during a mini game gets no placement points for it and keeps their score.

### Target Rush (45 s, `point`)

- Targets pop up and shrink to nothing over 2 s: big ones (radius 72) 1 point, medium (52) 2, small (34) 3, and a gold one (radius 44, 3 s, drifting at 160 px/s and bouncing off the edges) 5.
- Spiky red bombs (radius 50, 2 s) cost 3. Look before you click.
- Three hits in a row double the next hit, then the count starts again; a miss (a click on nothing or on a bomb) breaks the streak and locks your clicks for 250 ms, so spamming loses.
- About 0.8 spawns a second per player: about 12% bombs and 5% gold, the rest split between the sizes; each spawn takes the best of 12 random spots by distance to every pointer and target, so camping the middle fails.
- The first click wins a target, judged by reaction time: a click counts at its arrival minus that player's lag, a target stays claimable for 150 ms after its first claim, and the earliest reaction among the claims wins it. A target that shrank away is a miss.
- Ranked by points. Accuracy (hits over clicks) feeds Sharpshooter.

### Cursor Tag (60 s, `run`)

- One It, two from 6 players. Touching another runner passes It to them. Time as It counts against you: ranked by least time as It.
- It runs 15% faster, but a new It is frozen for 1 s. No tag backs on your tagger for 2 s.
- 5 round pillars to juke around, solid for everyone. Dash to escape or to lunge.
- Contacts judged with It's lag rewound, 100 ms at most. King of the Hill bumps and Paint Grab buckets use the positions as they are.

### Maze Race (90 s at most, `run`)

- One seeded maze for everyone, checked solvable for the runner's size before it is used. Wide corridors in the first third, narrower in the second, the narrowest in the last third with sweeping bars that cross the corridors.
- Walls and bars are solid; touching one (within 1 px) stuns for 0.5 s, then sends you back to the last of 3 checkpoints reached (the start counts as the first).
- 2 forks: a short narrow path or a long wide one.
- Other runners show as faded ghosts; runners never collide.
- Ranked by finish time, then by progress along the path for those who did not finish. Finish times feed Speedrunner.

### King Of The Hill (45 s, `run`)

- A glowing hill drifts along a loop and shrinks from radius 240 to 120. It gives 3 points a second, a share every tick, split evenly among the runners inside it.
- Runners bump each other: overlapping runners push apart, and a dashing runner shoves hard. Push rivals out to keep the points. Each shove you land counts toward Bulldozer.
- Two hills from 6 players.
- Ranked by points.

### Paint Grab (45 s, `run`)

- A 48 x 24 grid of 40 px cells, filling the board under the HUD and the share bar. Your runner paints the cells it covers in your colour, over others' too.
- Fresh paint stays wet for 1.5 s and nobody paints over it then, so you win by covering ground, not by flipping one cell back and forth.
- Every 10 s a paint bucket drops, far from the leader's paint. Touch it for a 5 x 5 splash around it (wet cells stay as they are).
- A live share bar on top. Ranked by cells.

### Cash Out (5 rounds, `point`)

- A pot grows faster and faster (100 points at the start, 1.35 times more each second). Click to bank it and leave the round. At a hidden moment it crashes, and everyone still in gets 0.
- The first 2 s never crash; after them every moment carries the same chance (a crash in 4 s on average), so no timing trick works.
- The last player to bank before the crash gets +50% on that bank; a round ends early once everyone banked.
- Names pop up with their amount as players bank. A bank counts at its arrival minus that player's lag; the host waits 150 ms after the crash for banks still on their way.
- Points only, no money theme. Ranked by the total. The biggest single bank feeds Daredevil.

## Who's Driving

3 to 8 players, about 3 minutes a round. One shared cursor. Control passes in secret between all players. One of them is the Saboteur.

### A Round

1. Roles (5 s): each page shows its own role privately. From 6 players there are 2 Saboteurs, who see each other.
2. The drive (45 s, `drive`): a click locks the pointer on every page. Your mouse moves the shared cursor only while you hold control; its speed caps at 700 px/s, so a handover mid move wobbles and honest mistakes happen.
   - The drive splits into about 10 legs of 3 to 6 s; each leg goes to one random player, with fair shares of time; everyone gets at least one leg, and each Saboteur at least one of 4 s or more. Away players get none.
   - Everyone sees the leg number and a timeline of legs. Only the current driver sees a private `You Drive` glow, and their page draws the cursor from their own mouse with no lag. Calling it out in Discord is part of the game, true or not.
   - The team's goal: touch 4 landmarks in order. Mud halves the speed. Lava sends the cursor back to the last landmark touched (the start before the first).
   - The Saboteur wants the route to fail without getting caught.
3. Replay (10 s): the path plays again, coloured by leg.
4. Claims (30 s): each player marks the legs they drove, pre filled with the truth and editable; Lock In ends it early once everyone locked in. All claims show at once: a leg claimed twice turns red, an unclaimed leg orange.
5. Talk (60 s, in Discord): the claims stay on screen; everyone pressing Ready To Vote ends it early.
6. Vote (20 s): in private, one name each, never your own.
7. Reveal (10 s): the replay recolours by the real drivers and the Saboteur unmasks; then the points.

### Points

- Route done: each honest player +2. Route failed: each Saboteur +3.
- If the most votes land on one player (a tie does not count) and that player is a Saboteur, that Saboteur is caught and each player who voted for a Saboteur gets +1. Each Saboteur not caught gets +2.

Why it works: honest claims never clash. A Saboteur has to lie about legs, and each lie either clashes with an honest claim or leaves a bad leg unclaimed. Nothing proves it, so the talk decides.

### Setup

- A shuffle bag gives everyone the Saboteur role once before anyone gets it again. Default rounds: one per player.
- 4 hand made boards (Park, Harbour, Volcano, City), each with 6 or more landmarks, mud and lava; each round takes a board and a random route of 4 landmarks from the seed.
- Balance targets, tuned with bots in `Tests/games.mjs`: honest teams finish about 85% of routes with no sabotage and about 45% with a Saboteur.
