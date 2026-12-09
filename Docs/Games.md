# LetsPlay, The Games

How a game is built and every rule of Cursor Party and Treasure Trail as they are now. Read before touching anything under `Scripts/Games` or `Tests/games.ts`. Part of `CLAUDE.md`, its rules bind the same way; why and when each rule came is in `Docs/History.md`.

## How A Game Runs

- The host's page runs the game; every other page only draws it.
- The host's page holds the whole state and steps it 60 times a second (`Board.ts`) on a worker's beat (`Beat.ts`; the page's own timer only where no worker runs). Each step is a fixed 1000 / 60 ms, whatever the page draws.
- After a hitch the host catches up 5 steps at most and drops the rest of that time from its clock (`clockNow`), so games read an even `now`.
- The host sends each page what it may see, checked 20 times a second: only what changed in the public view since that page's last, a patch of fields set, fields dropped and changes inside objects. So keep what changes every tick small, and big things, like a maze or a board, unchanged once sent.
- Each player's secret view goes to that player alone, and the positions of runners and pointers (`dots`) go to every page 60 times a second.
- Every page draws the board itself from the view it got, on a 1920 x 1080 canvas scaled to its window. No picture of the board ever travels, so it is sharp at any size and costs a few kilobytes a second (`Docs/Verify.md`).
- A page draws on the same number of screen refreshes every frame: each refresh up to 165 Hz, every second or third above it (120 frames a second at 240 and 360 Hz).
- Your own runner or pointer moves on your own screen at once (`Runner.ts`, the same code the host checks with). The host corrects it only when it lands more than 20 px from where the host put it.
- Everyone else's runner and pointer glide on every page, the host's too. Each report carries the time its frame was drawn on the host's clock; the host turns it into the time it would have arrived by that player's quickest trip of the last 2 s, and each spot in a dot carries its age.
- A page keeps each player's last 8 moves by that time and draws them 50 ms behind its clock, on a straight line between the two moves around that moment, holding the newest when only older ones are left. So neither uneven arrival nor the host's ticks show as a jump.
- The fixed 50 ms rides out about 20 ms of jitter each way; past that a frame catches up now and then.
- A page's clock is the host's time from the quickest message of the last 2 s plus half the quickest round trip, so one slow packet moves nothing.
- A game module is pure: state in, state out. No DOM, no timers, no `Date`, no `performance`, no `Math.random`: time arrives as `now` (the host's clock in ms) and chance comes from the seeded `random` the module was started with (`Random.ts`), so a seed replays a round exactly and `Tests/games.ts` runs every rule in Node without a browser.
- One seed per round: mazes, spawns, crash moments, boards and dice all come from it.

## The Files

| File | Holds |
|---|---|
| `Scripts/Games/Random.ts` | `seeded(seed)` gives a `random()` like `Math.random`, `between`, `whole`, `pick`, `shuffle` |
| `Scripts/Games/Players.ts` | The 10 shapes (`playerShapes`) and the 10 colours (`playerColours`, number 7 violet `#a78bfa`, so the light blue only ever means the accent), `looks` (each seat's own pair, the shape and colour of its number, which a seat keeps until it claims others and Memory Lights' pads use), `lookOf` (the shape and colour a player claimed in the lobby, set on every page by `useLooks`, else the seat's own), `placementPoints`, `drawShape` |
| `Scripts/Games/Theme.ts` | Board size and every colour, size, radius, depth and timing the games use, the shared helpers (glass pills and panels, the two shadows, even on every side, wide and faint (slight 32 px at 10%, panel 72 px at 14%), drawn as 12 soft rings and never with `shadowBlur`, every shadow of a layer before what it lifts, score chips, the timer ring that drains and turns amber in the last 10 s, name tags, and one drawing for each thing several games show, listed under Drawing), `drawHud` the floating title, rule, timer and score pills every game draws on top, `drawText` |
| `Scripts/Games/Runner.ts` | Runner speeds and sizes, `step` (moves a runner toward a target, or along its heading when steered), `accept` (the host's check of a reported position), `sweep`, `touches`, `keepOut` (a pointer pushed out of walls), `bump` (overlapping runners push apart, a dash shoves each rival once and stuns; it returns who shoved whom, for any mini game) |
| `Scripts/Sound.ts` | Every sound as a short synthesised tone or a run of two to four, and seven quiet music loops from one table (`tracks`: `party`, `chase`, `tense`, `think`, `dance`, `podium`, `board`, each a step length, a wave, four chords, an 8 step pattern and its bass steps, `trackNames` the list), no sound files, at the volumes of the app bar's Volume button; a new loop's name fades the old one out first |
| `Scripts/Games/CursorParty/CursorParty.ts` | The party, and `partyOf`, which makes Cursor Party and, with a board, Treasure Trail: 22 mini games, 6 or 12 of them a party, choosing, the ready screen, the countdown, stars, the results table and the podium |
| `Scripts/Games/CursorParty/Awards.ts` | The awards: the mini game awards won and the party's own nine, which show and when, `winnerOf`, `drawAwards` |
| `Scripts/Games/CursorParty/TreasureTrail.ts`, `TreasureMap.ts` | Treasure Trail: the party with a board (`partyOf`), and the board itself, pure like every game file: `mapOf` (24 spaces from the seed), `stepsFrom`, `walk` (to the nearest gem), `dropGem`, `drawTrail` |
| `Scripts/Games/CursorParty/TargetRush.ts`, `CursorTag.ts`, `MazeRace.ts`, `KingOfTheHill.ts`, `PaintGrab.ts`, `CashOut.ts`, `MeteorShower.ts`, `LightTrails.ts`, `SumoRing.ts`, `MusicalChairs.ts`, `ColorCall.ts`, `CoinRush.ts`, `SteadyHand.ts`, `QuickDraw.ts`, `MemoryLights.ts`, `OddOneOut.ts`, `GemHeist.ts`, `TreasureDig.ts`, `Statues.ts`, `WordTrap.ts`, `BlindStop.ts`, `CupShuffle.ts` | One mini game each, in the order of the lineup |
| `Tests/games.ts`, `Tests/Games/*.ts` | Every rule below in Node |
| `Components/Shared/Dialogs/GuideDialog.razor.cs`, `wwwroot/Guide` | The Games Guide: each game's facts, two to four short lines and its picture, drawn by `Tests/guide.mjs` |

All game files are ES modules (`export`), loaded by the page as modules and by `node Tests/games.ts` directly.

## A Game Module

`CursorParty.ts` exports `partyOf`, which makes both games from one party: Cursor Party (its default export) and Treasure Trail (`TreasureTrail.ts`, the same party with a board between the mini games). Each is one object; `Board.ts` knows nothing else about them:

| Member | What |
|---|---|
| `id`, `title` | `"cursorParty"`, `"Cursor Party"`; `"treasureTrail"`, `"Treasure Trail"` |
| `fewest`, `most` | Players allowed, 2 to 10 |
| `start(players, { seed, now, long })` | A new state. `players` is `[{ slot, name, away }]` in slot order, the host is slot 0; `away` is true for someone Away and not Ready when the game starts, who watches the first round (a Ready player is never Away at the start, waiting for slower friends benches nobody). `long` is the host's Length in the lobby, true for Long; a game without one ignores it |
| `input(state, slot, message, now)` | A message from that player's page (below); returns the state |
| `tick(state, now, positions, lags)` | Steps the game; `positions` is `{ [slot]: { x, y, dashing, from } }` for every player whose control is `point` or `run`, as the host accepted them, `from` where a runner stood the tick before (never on the wire); a levelled mini game gets them all of one age, each `from` where it was shown the tick before (Fair Play); `lags` is `{ [slot]: ms }`, what each player sees behind the host; returns the state |
| `view(state, now)` | What every page may see, JSON only, never a secret (no crash moment). `music` in it names the loop every page plays while it holds (`null` for none): a mini game's own `track` while it plays, unless its view says `music: false`, and `podium` through the podium and the awards |
| `secret(state, slot, now)` | What only that player may see, or `null` |
| `control(view, secret, slot, now)` | How that page's mouse works right now (below). Reads only the view and the secret, so every page works it out for itself and the host checks with the same answer |
| `panel(view, secret, slot, now)` | Buttons and text shown over the board on that page, or `null` (below) |
| `draw(context, view, secret, page)` | Paints the board on a 2D context in board pixels (1920 x 1080), runners excluded |
| `join(state, player, now)` | A late joiner: watches until the next mini game or round, then plays starting at the lowest score. A seat freed during a game waits for the install that left it, and `returning` is true when that install comes back to it (matched on its `InstallId`, never on the name); a newcomer gets a seat nobody played in while one is left (`Party.ts`), and in a freed seat takes nothing of the leaver's |
| `leave(state, slot, now)` | Gone for good after 30 s without coming back; their score stays on the board |
| `away(state, slot, away, now)` | 60 s without input marks a player Away: skipped for choosing, rolling at once on the board, still in standings |
| `over(state)` | True once the podium has been shown long enough |

`state.effects` is an array the module pushes to and `Board.ts` empties each tick:

| Effect | Meaning |
|---|---|
| `{ slot, kind: "snap", x, y }` | Put that runner here, on the host and on their page, and move that player's aim there too; the host's own speed corrections (`correction: true`) leave the aim alone. It goes to that slot's page alone. The board numbers every game snap, one count per runner (`number` on the effect, its own corrections not counted), and sends the last number with each page's view; a page sends the last number it applied in every `run` report, 0 before any, and the host drops a report carrying another (a dash on it still counts), so a report sent before that page saw the snap never drags the runner back |
| `{ slot, kind: "push", x, y }` | A shove: a velocity in px/s added to their runner, fading out over 0.5 s, so it carries a quarter of the speed in px |
| `{ slot, kind: "stun", until }` | Their runner stops steering until that host time; a shove under way still carries it, on the page and in what the host accepts |
| `{ kind: "sound", name, slot?, at? }` | A short sound: `hit`, `miss`, `tag`, `bank`, `crash`, `splash`, `finish`, `win`, `count`, `go`, `coin`, `boom`, `out`, `seat`, `signal`, `drop`, `tick`, `dash`, `bump`, `ready`, `award`, `roll`, `gem`, `pad0` to `pad5` (`finish`, `win`, `award`, `roll` and `gem` are runs of two to four notes). With a `slot` it plays on that player's page alone (your own hit, miss, bank, stun), without one on every page (crash, finish, tag, win). With `at`, a host time pushed ahead, every page plays it at that moment on its own clock (the countdown's beeps, a signal everyone races); one arriving more than 250 ms late is dropped, never played late |
| `{ kind: "note", text }` | A line for the host's log, such as a round or mini game starting and its result. Never a secret before every page shows it |

### Control

`control(...)` returns `{ mode, ... }`:

| Mode | The page | Sends |
|---|---|---|
| `none` | The normal pointer, for panels | Only panel messages |
| `point` | Your pointer shows as your shape to everyone; left clicks count | `{ kind: "point", x, y }` 30 times a second while it moves, `{ kind: "click", x, y }`; the host works out what was under it at the moment that player saw it |
| `run` | Your mouse steers your runner; a left click locks the pointer to the board (the board asks for it with `Click to capture your mouse` until then, below any notice the game shows), Escape frees it; right click dashes | `{ kind: "run", x, y, dash }` 30 times a second (2 ms of slack on the 33 ms, or a 60 Hz screen reports 20), `dash` true on the report that starts one |

`control` runs on every page every frame, so it returns what the view already holds rather than building it again. Extra fields: `walls` (`[{ x, y, width, height }]`, solid for `run`), `speed` (px/s, default the runner's 900), `at` (`{ x, y }`, where a runner starts), `frozen` (true while it may not move or dash; a click still captures the mouse, and the runner's aim waits on it, so when it may move again it stands until the mouse moves), `capture` (a left click in `point` mode also captures the mouse, as in `run`; the ready screen sets it before a runner game). A pointer never sits inside a wall: your page and the host push it out with `Runner.keepOut`, a click too, before the game sees it (Quick Draw's lamp).

`Board.ts` passes a game only checked clicks, `{ kind: "click", x, y, lag }` (`Click` in `Contract.ts`): `x` and `y` on the board, and `lag` the ms that player sees behind the host (half the quickest of their last 8 round trips plus a frame, so one slow ping moves nothing; the frame alone for the host, 16, whose page clock runs that frame ahead like every friend's), held to 0 to 150 by `setLag` whoever sets it. A game reads a click with `isClick` and takes `lag` as it comes, never checking it again. The board also checks every `run` report with `Runner.accept` before `tick` sees it. The `lags` a `tick` gets add the 50 ms glide, 150 at most, since every page, the host's too, sees other runners that far behind; a click keeps `lag` alone, its target is not glided.

### Panels

`panel(...)` returns `null` or `{ title, text, items, action, endsAt }`, drawn as a glass card over the board:

- `title`: short Title Case, no end punctuation (`Pick The Next Game`).
- `text`: one optional line under it (`Sam Is Choosing`).
- `columns`: optional table headers (`Result`, `Stars`, `Total`); a table keeps one column of rows whatever the count, its headers above them, each row's `cells` right aligned in columns 220, 100 and 100 px wide from the row's right padding and the label fitted into what is left (ten rows come to about 890 px).
- `items`: `[{ id, label, detail, cells, slot, state, message }]`; `slot` shows that player's colour and shape beside the label; `state` is one of `on`, `off`, `red`, `orange`, `win` or nothing; clicking an item with a `message` sends that message to the host.
- `action`: an optional `{ label, message }` filled button at the bottom right.
- `endsAt`: host time the panel closes, drawn as a countdown.

### A Mini Game

Each mini game in `Scripts/Games/CursorParty` exports one default object that only Cursor Party calls (`MiniGame` in `Contract.ts`): `id`, `title`, `rule` (one line, 70 letters at most, no end punctuation), `blurb` (its line in the choosing panel), `track` (its music loop), `mouse` (`run` or `point`, said on the ready screen), `level` (judged on level ground, Fair Play), `noticeTop`, `start(slots, random, goAt, spots)`, `tick`, `click`, `view`, `marks`, `control`, `draw`, `scoreOf` (its score pill), `done`, `standings`, `resultOf` (what a player did, said whole for the results table) and `award` (`{ title, lines, lowest, entries }` with its two funny lines, or `null`).

### Drawing

- Use `Theme.ts` and its helpers for every colour, font, size and surface, so the same thing looks the same in every game: the board surface `#2a2a2a`, lines white at 10% and 15%, text white at 85% and 60%, the accent `#b1d1fe`, amber `#f5b544` for warnings, red `#f2645a` for danger, green `#5cc98c` for good, Nunito.
- Every mini game and every Cursor Party phase draws `Theme.drawHud(context, { title, rule, endsAt, now, scores })` at the top: the title left, the one line rule in the middle, the time left right, 48 px in from the sides (`edge`) like a full row of score pills, so none touches the board's rounded corners.
- Each score pill shows the player's shape, name and score, a score too wide shrinking rather than reach the shape. Past 8 players a name would keep about 3 letters, so every pill then shows shape and score alone (`namedPills`).
- One value for each measure, all in `Theme.ts`: font `sizes` from 24 to 112 px, line widths `strokes` (2, 3, 5 and 6 px), `alphas` (a tint 20%, faded 35%, soft 60%, others 80%, applied to any colour by `alpha(colour, share)`), `markers` (10 px in tags and pills, 14 on cards), `pointerSize` 12, `ringGap` 12 from what a ring marks, `tileGap` 8 and `padding` 20.
- The times, from the same file: fades 150 ms (`fadeFor`) and hovers and presses 120 ms (`pressFor`), both eased out, a reveal or round result 1.5 s (`revealFor`) and a fade out 1 s (`fadeOutFor`).
- A time taken reads as LetsClip writes it (`durationText`): `0.3s`, `45s`, `1m5.2s`, `1h2m`, `180ms`, zero parts left out, the unit against the number. `countText` writes a number and its noun (`1 Hit`, `3 Hits`), and `timeText` a clock that counts down (`0:42`).
- The same thing is drawn by the same helper in every game: `drawRound` (`Round 3 of 8` under the top bar, notices from `belowRound`), `drawCue` and `drawMusicCue` (the pill on top of Color Call, Musical Chairs and Statues, notices from `belowCue`), `drawResultCards` (a round's cards at `cardsTop`, fading in, narrower past 8 so 10 fit between the edges, a value too wide shrinking rather than losing digits), `drawFinds` (a tag of who found it under the thing found), `drawPop` (`+1` rising 40 px as it fades over 600 ms), `drawZone` (a tint inside a bold ring: the hill, the steady ring, home pads), `drawShield`, `drawGlow`, `drawProgressRing` (dash, lock and dig), `drawFinish` (the chequered band of Maze Race and Statues) and `drawBetweenRounds` (the result and 3 2 1 Go of Light Trails and Sumo Ring). A fade the view cannot time, a hover or your own pick, starts when the page first draws it (`shownFor`).
- Player colours and shapes come from `Players.ts` (`lookOf(slot)`), always together: no player is ever told apart by colour alone. Each player picks one of the 10 shapes and one of the 10 colours in the lobby, apart, never one someone else has, so the same player looks the same in every game. The picker shows the shapes in your colour and the colours in your shape, five a line, a taken one greyed with who has it.
- `Board.ts` draws runners and pointers after `draw`, each as its shape in its colour with the name under it. Everyone else's shows at 80% (`alphas.others`, then without a shadow, which would show through) and your own at full, so yours stands out. A game changes how one looks through `view.marks = { [slot]: { ghost, it, frozen, stunned, knocked, hidden } }`.
- Three gold stars circle the head of anyone `stunned`, `frozen` or `knocked`, a turn every 1.2 s on a tilted ring: they pass behind the runner on the far side and come forward, larger, on the near side. Your own stun shows them at once, before the view says so.
- A runner moving faster than 45 px/s shows a soft chevron in its colour pointing where it heads, from its last 100 ms as drawn, fading in up to full at 300 px/s, on every page. Pointers and still runners show none.
- The host sends each page what changed in its view with its secret in one message, checked 20 times a second and at once when that page's secret changed, so a panel never reads a new secret against an old view. A page that joins late or comes back gets the whole view the same way, a patch from nothing. Dots travel as whole pixels.

## Fair Play

- Runner: your mouse steers a runner that chases your pointer at 900 px/s on the board, the same for every mouse and DPI. Nobody teleports.
- Dash: right click, double speed for 0.3 s, then 4 s before the next; a thin ring fills round your own runner while it recharges, and your page plays `dash`.
- One bump rule in every game that bumps (`Runner.bump`): overlapping runners push apart at 700 px/s, a pair at most every 250 ms.
- A dash that touches a rival shoves it once (3000 px/s, 1200 in Sumo Ring), whatever plain bump came before. It stuns the rival 0.6 s, recoils the dasher as a bump would, and plays `hit` to the dasher and `bump` to the rival.
- A dash's whole path since the last tick counts, so it never passes through a rival; a path over 100 px was a snap and counts only where it ends.
- A dashing runner shows three fading copies of its shape behind it along its heading on every page.
- Go comes by every page's own clock: a page still holding the countdown's view unfreezes at the Go time, so the host and every friend start together, whenever the view saying `play` lands.
- Every hit looks the same: whoever turns stunned, frozen or knocked gets an amber ring bursting 40 px out round them over 300 ms (`hitFor`) on every page, under the stars, and your own hit also flashes the board's rim red.
- Prediction: your page moves your own runner at once and reports it up to 60 times a second, evenly whatever the screen, over the unreliable `dots` channel, where a lost report is overtaken by the next. A report with a dash goes on the reliable one.
- Each report carries its frame's time, and one older than the last that arrived is dropped. The host replays each report, checks speed and walls (`Runner.accept`), and judges. More than 20 px apart, your runner snaps to the host's.
- Speed is a time budget kept on the runner: the host's clock earns it 1.1 seconds of travel per second, at most 0.3 s is banked, and every px a report moves spends it. No report rate beats the speed (a 1000 Hz flood covers 1.2 s of runner in 1.2 s plus the 0.3 s bank), and an honest 60 Hz stream with jittered arrival is never clipped.
- Lag: the host pings every page each second; a click counts at the moment you saw what you clicked, your lag taken off, and contacts are judged with up to 100 ms of rewind. The host's own clicks count a frame back, and it sees friends 50 ms behind like every page, so its contacts rewind that far too and everyone is level.
- Level ground: Paint Grab, Coin Rush, Gem Heist, King Of The Hill, Treasure Dig, Light Trails, Sumo Ring and Maze Race (`level` in the contract) judge every runner as old as the slowest friend's, its lag beyond the host's, 100 ms at most (`levelMost`).
- On level ground the slowest friend is judged where they stand, everyone quicker where they stood that much earlier, the host the longest. Two runners reaching one coin together on their own screens tie, and the nearer takes it. Your own pick ups show that much later, 20 to 50 ms as a rule.
- A game with its own lag rule (Cursor Tag, Meteor Shower, Color Call, Musical Chairs, Statues) and the pointer games are not levelled.
- Finish times count when that player saw them, their lag taken off (Statues; Maze Race is levelled).

## Cursor Party

2 to 10 players. The host's Length in the lobby plays 6 of the 22 mini games when Short, about 7 minutes, or 12 when Long, about 13 (the lobby says `6 Games, About 7m` and `12 Games, About 13m`). Changing it resets everyone's Ready, like changing the game. Each mini game takes a choice, the ready screen, a 4 s countdown, the game and a 6 s results table. The party ends with a 10 s podium and the awards, 4 s plus 1.2 s an award.

- Each of the 22 mini games is played at most once a party: every choice offers 2 not played yet, at random, and the lineup, three rows of 8 cards under the panel, fades the ones played.
- Before each mini game the last placed player (Away players skipped, ties broken at random) picks one; the first pick goes to a random player. Everyone sees the two offered games with a short line each, only the chooser can click one, and the others see `Sam Is Choosing`. 10 s unanswered picks the first offered, and a chooser who leaves or goes Away passes the choice on at once, with at least 5 s left.
- After each pick comes the ready screen (`ready`): the mini game's name and rule in the middle, how the mouse works in it (`mouse`: `Your mouse steers your runner, right click dashes` or `Your mouse is your pointer, left click counts`), `This one counts double` on the last, and a card for every player, `Waiting` until they click the board, then `Ready` in green with the `ready` sound to them alone. Every pointer shows as its shape there, and before a runner game the same click captures the mouse (`capture`). The countdown starts once everyone playing and not Away clicked, or after 15 s (`readyFor`). Players joined during the last mini game are seated at the pick and ready with the rest; someone joining during the ready screen watches that mini game.
- Each mini game opens with a 4 s countdown (`warmUpFor`). Runners wait on their start spots, frozen (no move, no dash; a click still captures the mouse), and the rule shows on top. The last 3 s count 3, 2, 1 in the middle with a beep each, then Go with a higher one, on a solid disc that fades in once, every beep played at the same moment on every page (`at`). Nothing counts before Go, and the last game's countdown says This one counts double.
- A mini game's own loop plays from Go until it ends (`track`): `party` for Target Rush, Maze Race, King Of The Hill, Paint Grab and Coin Rush; `chase` for Cursor Tag, Meteor Shower, Light Trails, Sumo Ring and Gem Heist; `tense` for Cash Out, Steady Hand, Quick Draw, Blind Stop and Cup Shuffle; `think` for Color Call, Odd One Out, Treasure Dig, Word Trap and Memory Lights; `dance` for Musical Chairs and Statues. `podium` plays through the podium and the awards.
- Away players sit out the running mini game: their position is ignored (they paint, tag, hold and trigger nothing, add no targets, and Cash Out never waits for them). Coming back takes part again at once.
- Each player's Away time adds up from Go to the end. Whoever was Away for more than a quarter of it (`awayShare`) places below everyone who played, whatever their number, and wins no award; a shorter Away costs only the time sat out.
- After every mini game a results table shows for 6 s (`resultsFor`): each player's place (tied players share one), what they did in that mini game said whole (`resultOf`: `34 Points`, `12.3s As It`, `57% Of The Way`, `Out At Call 7`), the stars won and their total; the last says it counted double. Then the next choice, or the podium after the last.
- Stars after each: 1 for each player you beat, plus 1 (with 10 players 10 down to 1). Ties share: tied players beat the same players. The last mini game counts double. Stars are the party's own score; a mini game's own points keep the word Points.
- End: a podium for 10 s, tied players standing level and everyone level with the third named on its block, each with their stars (`11 Stars`), the `podium` loop playing through it and the awards. Then the awards one by one (`Awards.ts`): 6 of all those earned, 8 in a Long party, shuffled by the seed with every winner once before anyone twice, the first 1 s in and each 1.2 s after the last with the `award` sound on every page; the phase lasts 4 s plus 1.2 s an award (`awardsFor`), and past six a second column. Each row shows its title, the winner's shape and name and its number on top, and under them one of its two lines, drawn by the seed when it was won.
- A mini game's award goes to one player each game: Sharpshooter (best Target Rush accuracy over hits and misses, 5 at least; a click that lost the 150 ms race is neither; a tie goes to more clicks), Slippery (least time as It), Bulldozer (most pushes in King of the Hill), Daredevil (biggest single Cash Out bank), Speedrunner (fastest Maze Race finish), and one for each newer game, named in its section; Paint Grab gives none.
- The party's own nine, each to one player or nobody: Rollercoaster (best and worst place furthest apart, 2 at least over 3 games or more, `1st To 4th`), Steady (best and worst place closest, 1 at most over 3 games or more, `Always 2nd` or `2nd Or 3rd`), Comeback (most places climbed from the standings halfway, by the stars of the first half, to the end, 2 at least, `5th To 2nd`), Bridesmaid (most second places, 2 at least, `3 Times 2nd`), On A Roll (most wins in a row, 2 at least, `3 Wins Running`), Wooden Spoon (last overall, 3 players at least, `4 Stars`), Photo Finish (the winner, when first and second are 1 star apart, `Won By 1`), Picky (the most choices clicked, 2 at least, `Chose 3 Games`) and Daydreamer (the most time Away in play over the party, 10 s at least, `Away 1m5s`).
- An award nobody earned is left out, a tie is broken by the seed (a larger sample first where it has one), and an award keeps its winner's name whoever sits in that seat later.
- A late joiner watches until the next mini game, then starts at the lowest score. A player who leaves during a mini game gets no placement points for it and keeps their score.

### Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% of their size over 2.6 s, then vanish: big ones (radius 84) 1 point, medium (64) 2, small (46) 3, and a gold one (radius 54, 3.6 s, drifting at 120 px/s and bouncing off the edges) 5.
- Spiky red bombs (radius 50, 2 s) cost 3. Look before you click.
- Three hits in a row double the next hit, then the count starts again; a miss (a click on nothing or on a bomb) breaks the streak and locks your clicks for 250 ms, so spamming loses.
- Each target is announced 150 ms before it shows (`spawnLead`), so every page draws it at the same moment as the host's and the host wins no race by seeing it first.
- About 0.8 spawns a second per player: about 10% bombs and 5% gold, the rest split between the sizes; each spawn takes the best of 16 random spots by distance to every pointer and target, so camping the middle fails. Targets and bombs stay above the score pills (y at most the board height minus the HUD height minus the radius); Away players add no spawns. Pops carry the player's slot and draw in that player's colour; your own hit and miss sounds play on your page alone.
- The first click wins a target, judged by reaction time: a click counts at its arrival minus that player's lag, a target stays claimable for 150 ms after its first claim, and the earliest reaction among the claims wins it. The 150 ms count from the moment each player saw it, and a won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss. A target that shrank away is a miss.
- Ranked by points. Accuracy (hits over clicks) feeds Sharpshooter.

### Cursor Tag (60 s, `run`)

- One It, two from 6 players. Touching another runner passes It to them (the nearest one in reach, not the lowest slot). Time as It counts against you: ranked by least time as It. An It who leaves or goes Away passes It to the nearest present runner.
- It runs 15% faster, plus 5% more for every 10 s the same player stays It (25% more at most, reset on a tag), but a new It is frozen for 1 s. No tag backs on your tagger for 2 s.
- 4 to 7 round pillars to juke around (radius 48 to 88), solid for everyone and placed fresh every game: 110 px at least between any two and to every edge, so two runners pass side by side, and clear of every start spot. Dash to escape or to lunge. Stars circle a frozen It.
- Contacts judged with It's lag rewound, 100 ms at most; the contact games are levelled instead (Fair Play).

### Maze Race (90 s at most, `run`)

- One seeded maze for everyone, new every game and checked solvable for the runner's size before it is used: 21 by 12 cells of 78 px from the top bar to just above the score pills (y 72 to 1008), one 16 px wall everywhere, so every corridor is 62 px wide.
- Each third is carved afresh. The way in sits on any row but the corners; each door between thirds, and the way out, sits on the row farthest in cells from where that third is entered, so the way is long.
- 4 to 6 bars sweep across straight corridors of the last third; a maze with fewer than 4 straight cells on its way there is built again.
- A fence like the top bar's, never drawn, keeps runners from running beneath the maze, above the score pills.
- The start spots stand 40 px apart in one column left of the maze, moved whole to stay between the top bar and the score pills.
- Walls and bars are solid. Touching a wall (within 1 px) stuns you in place for 0.5 s, with a 0.3 s grace after it so you can step away. Touching a sweeping bar stuns for 0.5 s and then sends you back to the last of 3 checkpoints reached (the start counts as the first).
- The first finish cuts the time left to 20 s at most; the race still ends when everyone present finished, or after 90 s.
- 2 forks: a short narrow path or a long wide one.
- Other runners show as faded ghosts; runners never collide. Stars circle a stunned runner.
- Ranked by finish time, then by progress along the path for those who did not finish. Finish times feed Speedrunner. The score pill shows the checkpoint reached, `2 of 3`, then the finish time.

### King Of The Hill (45 s, `run`)

- A light blue hill wanders the whole board, from the top bar to the score pills and edge to edge, on a path drawn fresh every game: two waves each way, a slow wide one and a quick small one (`wanderOf`), so it speeds up, slows down and turns.
- A third wave paces the path (`rush`): in turns it runs up to half again faster or half slower, so the hill rushes and lingers, and a runner's 900 px/s always catches it.
- It shrinks from radius 180 to 90 and breathes 12% around that. Every page works its place out from the same few numbers in the view.
- It gives 3 points a second, a share every tick, split evenly among the runners inside it.
- Runners bump each other: overlapping runners push apart at 700 px/s, and a dashing runner shoves at 3000 px/s and stuns the rival for 0.6 s under circling stars. No steering, so the shove carries them its full 750 px, off any hill. Push rivals out to keep the points.
- A shove counts toward Bulldozer only when it moves a rival out of a hill, and once per dash.
- Two hills from 6 players, half the board each and mirrored, so they never overlap.
- Ranked by the points shown (rounded down), so an equal number is a tie.

### Paint Grab (45 s, `run`)

- A 48 x 24 grid of 40 px cells, filling the board under the HUD and the share bar. Your runner paints the cells it covers in your colour, over others' too.
- Fresh paint stays wet for 1.5 s and nobody paints over it then, so you win by covering ground, not by flipping one cell back and forth.
- Every 10 s a paint bucket drops, far from the leader's paint. The nearest runner touching it takes it, a 5 x 5 splash around it (wet cells stay as they are).
- A live share bar on top. Ranked by cells.

### Cash Out (8 rounds, `point`)

- A pot grows faster and faster (100 points at the start, about 1.28 times more each second, e^0.25: waiting is worth the same on average as the crash hazard, so the choice is only about risk). Click to bank it and leave the round. At a hidden moment it crashes, and everyone still in gets 0.
- A gauge beside the number shows the floor, 100, at the bottom and the ceiling, 1000, at the top, and rises at a steady pace between them (9.2 s), with each bank marked on it in the banker's shape. The first 2 s never crash; after them every moment carries the same chance (a crash in 4 s on average), so no timing trick works, and the pot crashes at the ceiling at the latest (about 1 round in 6).
- Every round and every crash reaches the pages 200 ms before it happens (`lead`), with the crash sound timed for it, so every page starts at 100 together and stops exactly at the crash. A modified client learns a crash 200 ms early, about what the 150 ms grace already gives.
- The last player to bank before the crash gets +50% on that bank; a round ends early once everyone banked, unless the crash already showed, then it plays out. Your own bank turns the note to `Banked 412` on your page.
- Names fade in as cards with their amount under the gauge as players bank; the result of a round shows for 1.5 s. An Away player never holds a round up. A bank counts at its arrival minus that player's lag, and a click from before the round began banks nothing; the host waits 150 ms after the crash for banks still on their way.
- Points only, no money theme. Ranked by the total. The biggest single bank feeds Daredevil.

### Meteor Shower (45 s, `run`)

- Meteors fall all game. Each shows a red warning shadow for 0.95 s (radius 90) that fills its circle as it comes down, then lands; about 20% are big, radius 150 with 1.3 s of warning. The rock streaks in from the upper right over the last 0.3 s and the impact flashes amber for 0.4 s, so everyone sees where it hit.
- A present runner within the meteor's radius plus their own 16 px at impact is hit: one hit, stunned 0.8 s under circling stars, with a boom on their page alone.
- A hit shows the hit ring on every page, and on the runner's own page the red rim and a red `Hit` rising above them.
- For 1.5 s after a hit no meteor can hit them, shown as a light blue shield until it ends.
- The rate ramps from 1.5 to 3.8 a second over the game with 2 players, and each present player over 2 adds a twelfth (half again with 8, 5.7 a second at the end); Away players add none.
- 60% aim at a random present runner (`aimShare`), the rest at the best of 6 random spots by distance to the meteors still falling. Each is announced 150 ms before its shadow shows (`spawnLead`), the last lands at least 100 ms before the end, and the whole circle stays between the top bar and the score pills; a wall above the pills keeps runners from hiding under them.
- Each runner is judged at impact plus their lag beyond the host's, 100 ms at most, so a far friend is judged where their own screen had them.
- Ranked by fewest hits. Fewest hits feeds Untouchable, only among players never Away during the game.

### Light Trails (3 rounds of 20 s at most, `run`)

- Its own grid of 20 px cells, 96 x 46 between the top bar and the score pills (y 80 to 1000). The four edges are one deadly rim, drawn in red like the maze's walls.
- Your runner always moves, at 480 px/s along its heading, and turns toward your mouse at most 8 rad/s (`steer` in the control).
- Its tightest turn is 60 px round: a U turn lands 120 px over, clear of your own trail, and a full circle takes 0.79 s. Your aim rides 160 px ahead of it, so the mouse only swings it round.
- Runners start evenly on an ellipse 640 by 300 round the middle, each facing clockwise along it, so nobody starts toward a wall or a rival.
- The trail is a brush 20 px wide: every 10 px along the centre's sweep each cell within 10 px takes your colour if free, and your own cells still fresh stay fresh. A diagonal is two cells thick everywhere, so no runner tucks into a notch, and no speed, dash or late report leaves a gap.
- You are out when your centre enters another's cell marked 100 ms ago or more (`forgiveFor`: two crossing at once both live, a friend's lag stays inside it), or your own cell last brushed over 600 ms ago (`ownFor`).
- You are out when you come within 2 px of touching the rim, or have not moved 20 px in 1 s counted from the round's Go (`stallFor`).
- Every runner is judged against the grid as the tick found it, then marked, so two who cross in one tick are judged alike.
- Out plays `out` on every page and leaves a ghost that marks and hits nothing. Away players are out at once, silently, and nobody outlasts them.
- A round ends when one player or nobody is left, or after 20 s. Whenever runners go out, everyone still in gets a point for each, as in Sumo Ring. The grid clears every round.
- Between rounds the result shows for 1.5 s, then runners snap home facing their way again, frozen, and count 3 2 1 Go like the party, every beep heard together (`at`).
- Ranked by points (`5 Outlasted`). The longest trail in a single round feeds Trailblazer (`84 Cells`).

### Sumo Ring (3 rounds of 25 s at most, `run`)

- A raised ring in the middle of the board shrinks from radius 420 to 180 over a round and grows back as the next count starts. The game sets its own starts, evenly round the ring at 70% of its radius (294 px).
- Runners bump as in King of the Hill (`Runner.bump`): overlapping runners push apart at 700 px/s, and a dash shoves at 1200 px/s here (`sumoShove`, 3000 elsewhere) and stuns 0.6 s under circling stars. A shove carries 300 px, so the middle holds while the ring is wider than that and a dash near the edge throws a rival out; a plain bump moves them about 175 px.
- A runner whose centre leaves the ring is out: `out` on every page and a ghost that touches nothing. Your own stretch of the edge glows red as your runner comes within 160 px of it.
- A round ends when one player or nobody is left, or after 25 s; the result shows for 1.5 s, then the 3 2 1 Go as in Light Trails.
- A point for each rival you outlast in a round. Away players are out at once and nobody outlasts them.
- Ranked by points. Heavyweight goes to the most rivals out within 1 s of your last touch, a plain bump too (`3 Knockouts`).

### Musical Chairs (45 s, `run`)

- The music plays from Go for a hidden 3 to 6 s, then stops and chairs appear (radius 44).
- There is a chair for all but a quarter of the players still in, the quarter rounded up, and one chair at least (`outOf`): one goes out a set from 2 to 4 players still in, two from 5 to 8 and three from 9.
- Every page hears the stop together (the signal sound, `at`). A pill on top shows dancing bars while the music plays and Grab a chair once it stops, so a player with the music turned down plays the same.
- The stop and its chairs reach the view 150 ms ahead (`stopLead`), so every page shows them at the host's moment; nothing in the view gives the stop away sooner.
- Each chair lands on a random spot anywhere, near or far: a spot is kept unless it is within 200 px of another chair or 160 px of a runner still in (`chairClear`), 200 tries, then the last tried, always clear of the top pill and the score pills.
- The first runner to touch a free chair sits on it: snapped on, frozen there, with a seat sound of their own. Like Target Rush, a touch counts when that player saw it (lag taken off, 150 ms at most), and a chair stays open for 100 ms after its first touch, the earliest touch sitting.
- Once every chair is taken, or 5 s after the stop (plus 150 ms for touches on their way), everyone without a chair is out with an out sound of their own and runs on as a ghost. After 1.5 s the chairs go and the music starts again.
- The last one left wins the round, then everyone is back for another while time remains. A set needs 3 s of music and 2 s to sit before the 45 s are up; with less left the game ends there, and a set still open at 45 s is judged then.
- Points: going out scores the rivals already out that round, and the winner scores everyone else; whoever is still in when time runs out counts the rivals out so far. Ranked by the points summed over the rounds.
- Away players get no chair and are out at the next stop.
- Quick Sit: the fastest seat after the chairs appeared, lag taken off, lowest wins.

### Color Call (45 s at most, `run`)

- An 8 x 4 grid of 200 px tiles under the call pill, each one of 4 kinds told apart by colour and symbol: a red cross, a green triangle, a blue circle and a yellow square. Every 2 by 2 block holds all four, so every kind is at most one tile's diagonal (283 px, a third of a second) from anywhere on the grid. A fresh layout from the seed every call; runners start on the grid.
- The first call comes 1 s after Go: the pill names a kind with its symbol and drains until the drop. The kind is picked 150 ms ahead (`callLead`), and every page hears the call (signal) and the drop (drop) together (`at`).
- From the third call (`mixedFrom`) half the calls are mixed, like Word Trap: the pill turns plain white, the task word `See` or `Says` in light blue, then a kind's picture and a kind's name. `See` means the picture: it shows the called kind, the name another kind's. `Says` means the words: the name is the called kind's, the picture another kind's. The task and that other kind are picked with the kind, 150 ms ahead, and the called kind stays the one answer.
- A call gives 3 s, 0.25 s less each call, 0.8 s at least, so a player reacting in 0.45 s still reaches a called tile from anywhere on the grid. Then every other tile drops: anyone whose runner's centre is not on a called tile, the void off the grid included, is out with an out sound of their own and runs on as a ghost.
- Each runner is judged at the drop plus their own lag, 150 ms at most, so a far friend who made it on their screen stays in. Away players are out at the next drop.
- The tiles come back 1 s after the drop, the last safe ones fading as the fresh ones fade in, and the next call comes 1 s later: 12 calls fit, the last drop 43.4 s after Go. A call whose drop would land after the end is not made.
- One player left, or none, ends it 1 s after that drop; otherwise it ends at 45 s.
- Ranked by the call each player went out at; everyone still in shares first.
- Closest Call: the shortest time between reaching a called tile (as that player saw it) and the drop, under 0.5 s only, so standing on it from the call never counts, lowest wins.

### Coin Rush (45 s, `run`)

- Coins appear all game: silver (radius 18) is worth 1 and lasts 12 s, gold (radius 22, about 10%) is worth 3 and lasts 4 s. Both fade in over 150 ms and out over their last second.
- About 2 a second plus 0.5 for each present player over 2 (5 with 8, 6 with 10), new ones stop at 30 on the board, loose ones counted; Away players add none. Each takes the best of 8 random spots by distance to every runner and coin, stays between the top bar and the score pills, and is announced 150 ms before it shows (`spawnLead`).
- Touching a coin takes it, with a coin sound on the taker's page and a +1 or +3 rising in their colour; when two runners touch it in the same tick, the nearer takes it. Touches are levelled (Fair Play).
- Runners bump as in King of the Hill: overlapping runners push apart at 700 px/s, and a dash shoves at 3000 px/s and stuns 0.6 s under circling stars.
- A dash hit knocks a fifth of the victim's coins loose, rounded, 1 at least and 5 at most, none from an empty purse.
- Loose coins burst out where the victim stood 150 ms later, announced like new coins, and fly 80 to 140 px out over 0.4 s. They lie as silver for 12 s for anyone to take, the victim too.
- Every shove plays `hit` to the shover and `bump` to the victim, and the victim hears a drop when coins fall.
- Ranked by coins. Coins knocked loose feed Pickpocket.

### Steady Hand (40 s, `point`)

- A light blue ring glides the board on a path drawn fresh every game (`pathOf`): a chain of arcs, each 150 to 360 px round and turning 0.6 to 2.4 rad either way.
- Every arc is checked to stay inside the play area (the ring clear of the top bar, the score pills and 48 px from the sides), with room for a full 150 px turn after it, so the ring never turns tighter than 150 px and stays catchable.
- It starts in the middle above the countdown. Every page works its place out from the path in the view (`ringAt`).
- It speeds up evenly from 260 to 500 px/s and shrinks from radius 62 to 38.
- A pointer inside the ring scores 10 points a second, doubled once it stayed inside 2 s unbroken and tripled after 5 s (1130 at most). Leaving the ring or going Away breaks the streak. A coin sounds for you when your multiplier steps up, and ×2 or ×3 fades in by your pointer in your colour.
- Each pointer is judged against the ring where it was that player's trip beyond the host's ago (`lags[slot] - lags[0]`, the 50 ms glide cancelling out), 150 ms at most. Every player's own clock is judged from Go to the end in full, so lag never costs time; the game ends 150 ms after its 40 s for the last moments still on their way.
- Ranked by the points shown (rounded down), so an equal number is a tie. The longest unbroken streak, 1 s at least, feeds Surgeon.

### Quick Draw (8 rounds, `point`)

- Each round a lamp under the countdown waits a hidden 1.5 to 4.5 s, then turns green. The host announces the moment 200 ms ahead with the `signal` sound timed for it, so every page turns green and sounds at once; no page learns the moment earlier.
- Pointers stay out of the lamp: your page and the host push a pointer, and a click, to just outside its ring (`walls` in its control), so nobody waits in the middle circle.
- A click counts at its arrival minus that player's lag, 150 ms at most, and its reaction is that moment minus the green, up to 1.5 s. A click before the green, or under 100 ms after it (`guessUnder`, quicker than anyone reacts, so a guess), sits you out for the round (Too Soon); a click from before the round began counts for nothing.
- The three fastest get 3, 2 and 1 points, and an equal reaction shares the place (100, 120, 120 and 140 ms score 3, 2, 2 and 0).
- A round ends once everyone present clicked or jumped, never before the green, so a round everyone jumped still shows it; otherwise 1.5 s after the green, plus 150 ms for clicks still on their way. Everyone's reaction then shows as a card, fastest first, for 1.5 s. An Away player never holds a round up.
- The lamp tells you Wait, then Click, then your time in ms, Too Soon after a jump, or Too Slow when the round ended without your click.
- Ranked by the total. The fastest single reaction feeds Lightning, lowest wins.

### Memory Lights (60 s at most, `point`)

- Six round pads (radius 100) sit on a ring of radius 300 centred midway between the notices and the score pills (y 600), each in the colour and shape of one player look (0 to 5) with its own tone (`pad0` to `pad5`). A lit pad's shape turns dark, so colour alone never tells pads apart.
- Each round lights one sequence, the same for everyone: 3 lights the first round, then the same lights plus one more each round, never one pad twice running. A light shows 600 ms, 25 ms less each round down to 450 (round 7), with 200 ms dark between two and 600 ms before the first.
- Each light and its tone are announced 150 ms ahead (`lead`), so every page lights and sounds it at the same moment; the view never holds a light before then.
- Playback opens as the last light goes out and lasts 1.5 s a light plus 2 s. Every pointer is hidden from 150 ms before it until the round settles, so nobody copies; the game draws your own pointer and brightens the pad under it. A right pad flashes, plays its tone to you alone and fills one of your dots above a timer in the middle of the ring.
- A wrong pad puts you out at once, with the `out` sound to you alone; not finishing in time puts you out after the 150 ms wait for clicks in flight. A click before playback or off the pads counts for nothing, and a click counts at its arrival minus that player's lag, 150 ms at most.
- Finishing early waits for the others. A round settles once everyone still in finished or is out, then rests 1 s. Away players never hold a round up and are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s are up, so a slow table never gets a round it cannot finish. The game ends when no round fits, when everyone present is out (after the rest), or 60 s after Go.
- The music rests the whole game (`music: false`), so every tone is heard.
- Ranked by rounds completed, then by less time over them (from playback opening to the last right pad); the score pill shows rounds completed, or Out. The longest sequence played back feeds Elephant (`9 Lights`).

### Odd One Out (8 rounds, `point`)

- Each round shows a fresh field of shapes in one colour (light blue, green, amber or white), all alike but one: 16, 19, 22, 25, 27, 30, 33 and 36 shapes over the 8 rounds.
- Each shape sits in a cell of a 9 by 4 grid (192 by 208 px from y 184), nudged up to 28 px inside it, so shapes never overlap and stay clear of the round label, a notice, the sides and the score pills.
- Rounds 1 to 3 the odd one is another shape (of 8), rounds 4 to 6 another shade (70% against 40% or 100%, then 48% or 92%, then 55% or 85%), rounds 7 and 8 turned 30° and then 20° (never a circle or ring, whose turn cannot show). Every field is checked to differ plainly, turns measured against the shape's own symmetry.
- Each field is announced 150 ms before it shows (`lead`), the first 600 ms after Go, so every page draws it at the same moment; it fades in over 150 ms.
- The first three right clicks get 3, 2 and 1 points, judged by seen time: a click counts at its arrival minus that player's lag, 150 ms at most, and each place is final once 150 ms passed since it was seen, when nothing earlier can still arrive. One find a player a round; a right click plays `hit` to you alone and rings the shape green on your page at once.
- A wrong shape locks your clicks for 1 s from when it was seen, with `miss` to you alone; your pointer fades while a ring round it fills back. A click on empty space (more than 64 px from every shape) or before the field shows is nothing.
- A round ends after three finds, once everyone present found it, or after 8 s and the 150 ms wait. A 1.5 s reveal follows (the odd one ringed, the rest faded to 35%, the finders with their points under it), then the next field. Away players never hold a round up.
- Every pointer is hidden the whole game, so nobody follows a rival to the answer; the game draws your own. No timer pill: `Round 3 of 8` sits under the top bar, notices below it.
- Ranked by points. The fastest placed find, in ms from the field showing, feeds Eagle Eye (lowest wins).

### Gem Heist (45 s, `run`)

- Every player has a home pad (radius 70) on their start spot, raised where needed to keep a gap clear of the score pills (`lowestPad`), a ring in their colour round a faint tint of it with their marker faint inside; runners start on their pads.
- One gem (radius 22, gold, faceted) waits loose in the middle from Go. Touching it picks it up, with a coin sound on the taker's page; when two runners touch it in the same tick, the nearer takes it. The gem rides above its carrier, who runs at 700 px/s instead of 900 (`speed` in `control`, carrier only).
- Carrying it home, the carrier's centre inside their own pad, scores 1, with a bank sound on every page and a +1 rising in their colour; a rival's pad scores nothing. A new gem shows 1 s later at the best of 6 random spots in the middle ellipse (420 by 240 round the centre) by distance to the runners, announced 150 ms before it shows (`spawnLead`). None shows after the end.
- Runners bump as in King of the Hill: overlapping runners push apart at 700 px/s, and a dash shoves at 3000 px/s and stuns 0.6 s under circling stars. A dash into the carrier steals the gem, the shove's `hit` and `bump`, then `coin` for the thief and `drop` for the victim, once the carrier has held it 0.5 s (a thin light blue shield shows while they are safe). Plain bumps only push.
- A carrier who goes Away or leaves drops the gem loose where they last were.
- Ranked by points. Steals feed Master Thief (`3 Steals`).

### Treasure Dig (45 s, `run`)

- A 16 by 8 grid of sand tiles (114 px, 48 px in from the sides) fills the play area between the top bar and the score pills. Three treasures hide at a time, never under a hole, never next to each other (8 neighbours) and never under a runner when they hide; treasures are never in the view.
- A runner whose centre stays on one tile for 700 ms digs it, and a thin ring fills round them on every page. Leaving the tile, being shoved or being stunned starts it over.
- A tile with treasure scores 1: `coin` for the finder, `bank` on every page, a gem in their colour pops from the hole with `+1`, and another treasure hides at once.
- An empty hole shows the distance to the nearest treasure in tiles (the larger of the column and row gaps), with a warmth tint: 1 hot amber, 2 soft amber, 3 accent, further faint, number and tint together. Numbers update whenever a treasure moves, and the digger hears `tick`. Holes fill back in after 12 s, so 8 diggers never run out of sand.
- Runners bump as in King of the Hill, and a dash shoves and stuns under stars, which spoils the victim's dig. Away players dig nothing.
- Ranked by treasures. The most tiles dug feeds Prospector (`14 Tiles`).

### Statues (60 s at most, `run`)

- Musical statues as a race. Runners line up on a start line at the left, spread from the top bar down to the score pills, and run at 260 px/s (dash allowed) for the chequered finish band at the right.
- The music plays for a random 1.5 to 4 s, then stops for a random 1.5 to 3 s, over and over. Each change is decided ahead and reaches the view 150 ms early, with `signal` at the stop and `go` at the restart, both timed with `at`. The pill dances its bars with Keep running and goes still with Freeze, and the board's rim glows orange while stopped, so muted players play the same.
- Each runner is judged from the stop plus 300 ms of reaction plus their lag beyond the host's (150 ms at most). Where they stand then is their anchor, and moving more than 12 px from it before the music restarts gets them caught: snapped to their start spot, `out` to them alone, stunned 600 ms and held there until the music. Catches count once per stop.
- Crossing the line keeps the finish time as that player saw it, their lag taken off, plays `finish` for everyone and freezes the runner. Away runners are never judged and never finish. The game ends once everyone present finished, or at 60 s.
- Finishers rank by time, the rest by how far they got; the score pill shows Done or the share of the course run. The fewest catches among players never Away feed Stone Cold (`0 Catches`), the furthest run breaking ties.

### Word Trap (10 rounds, `point`)

- Each round shows one big grey shape (circle, square, triangle or star) with a shape word inside it. About 75% of rounds the word names another shape, otherwise the same one.
- The task sits big above it: `Click what you see` (the shape) or `Click what it says` (the word), its last word in light blue. Rounds 1 to 3 always ask what you see; from round 4 it is a coin flip each round.
- Four answer pads in a row below, each a grey shape icon with its name, shuffled every round. No colour anywhere, so only reading counts.
- Each field is announced 150 ms before it shows (`lead`), the first 600 ms after Go, so every page draws it at the same moment; it fades in over 150 ms.
- The first three right answers get 3, 2 and 1 points, judged by seen time: a click counts at its arrival minus that player's lag, 150 ms at most, and each place is final once 150 ms passed since it was seen. One answer a player a round; a right pad plays `hit` to you alone and rings the pad green on your page. A wrong pad locks you out of the round with `miss` to you alone. A click off the pads or before the field shows is nothing.
- A round ends after three right answers, once everyone present answered, or after 5 s, each plus the 150 ms wait. A 1.5 s reveal follows (the right pad ringed green, the finders with their points under it). Away players never hold a round up.
- Every pointer is hidden the whole game; the game draws your own. No timer pill: `Round 3 of 10` sits under the top bar, notices below it. The 5 s limit caps a game at about 67 s.
- Ranked by points. The fastest right answer, in ms from the field showing, feeds Quick Wit (lowest wins).

### Blind Stop (6 rounds, `point`)

- Each round a ball rests 1.2 s on the start line, then rolls at one speed to a flag at a random spot on the right, taking 2.5 to 4.5 s. Fog covers the track from 45 to 55% of the way (30 to 40% from round 4) up to the flag and past it, so you finish the timing blind. The host announces the start 200 ms ahead with the `signal` sound timed for it, so every ball starts at once. Every pointer is hidden the whole game, yours too, so no hand follows the ball.
- One click a round. It counts at its arrival minus that player's lag, 150 ms at most, and its error is that moment minus the true arrival: late is positive, early negative. A click before the ball rolls counts for nothing and keeps your click; your own click ticks for you alone.
- The three closest get 3, 2 and 1 points, early and late alike, and an equal error shares the place (Quick Draw's `pointsOf`). No click scores 0.
- A round ends once everyone present clicked; otherwise 2 s after the arrival, plus 150 ms for clicks still on their way. The reveal shows the ball at the flag and each stop where the ball was at that moment, with cards closest first (`+120 ms`, `-80 ms`, No Stop), for 1.5 s. An Away player never holds a round up.
- Ranked by the total. The smallest single error feeds Clockwork, lowest wins.

### Cup Shuffle (6 rounds, `point`)

- Each round sets a row of identical cups in the middle of the board (3 in rounds 1 and 2, 4 in rounds 3 and 4, 5 in rounds 5 and 6, 300 px apart) and shows the ball, a light blue circle, under one of them: that cup stays lifted for 1.2 s, then lowers over 300 ms.
- A seeded run of swaps follows: two cups trade places, one rising over and one dropping under, each moving up or down first and across after, so no cup ever passes through another. Swaps grow from 4 to 11 over the rounds and quicken from 520 ms to 260 ms each. The view holds only the start time, the ball's first cup and the swap list, so every page animates the same. Each round is announced 150 ms before it shows, and `signal` plays as the shuffle ends.
- After the last swap each player gets one guess a round: a click on a cup counts at its arrival minus that player's lag, 150 ms at most. A click before the shuffle ended, or off the cups, is nothing. Your guess rings that cup on your page at once and plays `tick` to you alone.
- A round ends once everyone present guessed, or 4 s after the shuffle ended plus 150 ms. Away players never hold a round up. A 1.5 s reveal follows: every cup lifts, the ball shows, and a tag under each cup lists the shapes of who picked it; `coin` or `miss` plays to each guesser.
- A right guess scores 2, and the first right guess by seen time 1 more. A modified client could work out the final cup from the view, the same limit as aiming; the animation needs it.
- Every pointer is hidden the whole game; the game draws your own. `Round 2 of 6` sits under the top bar.
- Ranked by points. The fastest right guess, in ms from the shuffle ending, feeds Tracker (lowest wins).

## Treasure Trail

2 to 10 players: the same party as Cursor Party, its Length, choosing, ready screen, countdown, mini games, results table, podium and awards, with a board between the mini games and treasures for the win (`partyOf` with `board`).

- A board of 24 round spaces joined by paths, drawn fresh from the seed (`mapOf`): a ring of 20 on an 8 by 4 lattice (x 240 to 1680, y 260 to 800, each space nudged up to 20 px).
- 2 bridges of 2 spaces each cross the ring, on inner columns not next to each other, so every space has 2 or 3 ways out.
- Everyone's pawn, their shape in their colour, starts on one space the seed picks.
- One gem lies on the board, two from 6 players. Each lands on a free space 3 steps at least from every pawn, as far as any space is when none is that far, the farthest from the leader's pawn of 6 tries (`dropGem`).
- After every mini game's results the board shows (`board`, its own `board` loop playing). Players roll in the order they placed, tied players in an order the seed draws: the roller clicks, or 2 s pass (`rollFor`), or at once for someone Away, gone or watching. Every pointer shows, so the roller's click arrives; a click from anyone else does nothing. The die tumbles 0.5 s (`tumbleFor`) over the roller's pawn and shows 1 to 6 from the party's seed, `roll` heard by everyone.
- The pawn walks that many spaces along the shortest way to the nearest gem, 180 ms a step (`stepFor`): each step to the neighbour nearest a gem, the lower number on a tie (`walk`). It stops on a gem, which is theirs, with `gem` heard by everyone as it lands and `+1` rising in their colour; a new gem shows as the pawn lands, and their count on the pills rises then too. Steps left over are lost.
- The next roller may click from the moment the die before lands, so a board with 10 players takes about 10 s with quick clicks and 28 s at most. It rests 1.5 s after the last pawn stops (`boardRest`), then the next choice comes, or the podium.
- Most treasures wins: standings, the chooser and the podium rank by treasures, then stars, so the last placed by both still picks the next mini game. The podium reads `3 Treasures` with `11 Stars` under it, and the pills show treasures outside the mini games and their results.
- A late joiner's pawn goes on the start space as they begin to play. A leaver's pawn leaves the board and their count stays; the same install back keeps both, someone new in the seat starts with neither.
- The view holds the board whole but for its start space; the map never changes, so a patch carries it once.
