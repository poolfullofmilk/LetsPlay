# LetsPlay, The Games

How a game is built and every rule of Cursor Party and Treasure Trail as they are now. It binds every game change: read it before touching `Scripts/Games`, `Board.ts` or the game tests, and keep `Scripts/Games/Contract.ts`, its contract as types, in step with it. Sizes, colours and tuning values not named here live in the code.

## How A Game Runs

- The host's page runs every game and is the only judge; every other page draws what it is sent and reports its own mouse. `Board.ts` knows nothing of a game beyond its contract.
- The host steps the state 60 times a second on a worker's beat (`Beat.ts`; the page's own timer only where no worker runs), a fixed 1000 / 60 ms a step whatever the page draws. After a hitch it catches up 5 steps at most and drops the rest from its clock (`clockNow`), so games read an even `now`.
- A game module is pure: state in, state out, no DOM, timers, `Date`, `performance` or `Math.random`. Time arrives as `now` (the host's clock in ms) and chance from the seeded `random` it was started with (`Random.ts`), one seed a round for every layout, spawn, crash moment, board and die, so a seed replays a round exactly and `node Tests/games.ts` runs every rule in Node. Game files are ES modules, loaded by the page and by Node as they are.
- Layouts come fresh from the seed every game (the maze, Cursor Tag's pillars, the hill's wander, Steady Hand's path, Slalom's course, Lap Dash's track and item boxes, Jaywalk's lanes, Blend In's crowd and pedestals, Food Fight's tables, Short Fuse's crates, Glass Bridge's panes, Order Up's tickets, Treasure Trail's special spaces and gems), each checked or built fair (solvable, room to pass, catchable) before use, and travel in the view so every page draws the same.
- The host sends each page what changed in its public view since that page's last, as a patch of fields set, dropped and changed inside objects, together with that player's secret, checked every tick, so friends see a change as soon as the host does (20 times a second once added up to 50 ms of lag, the owner's word of 14 December 2026: `I also see a delay`). Ten players cost about 5 KB a second in Cursor Party. A page joining late or coming back gets the whole view as a patch from nothing. Keep what changes every tick small and big things (a maze, a board) unchanged once sent: the party's check holds a mini game's view under 8,000 bytes (Maze Race 9,000, Light Trails 16,000).
- Runner and pointer positions (`dots`) go to every page 60 times a second as whole pixels, each spot with its age. Every page draws the board itself on a 1920 x 1080 canvas scaled to its window; no picture travels, so it is sharp at any size and costs a few kilobytes a second.
- A page draws on the same number of screen refreshes every frame: each refresh up to 360 Hz, every second above, paced by the middle of the last 30 refreshes, so a single hitch never halves the rate. The first frame of a mini game paints its whole scene, which showed as hitches of 100 to 770 ms, so the ready screen draws the coming game once under itself (`rehearse`).
- Your own runner or pointer moves on your screen at once (`Runner.ts`, the code the host checks with); the host corrects it only when it lands more than 20 px from its own.
- Everyone else glides on every page, the host's too. A report carries its frame's time on the host's clock, turned into its arrival by that player's quickest trip of the last 2 s. A page keeps each player's last 8 moves and draws them 50 ms behind its clock on a straight line between the two around that moment, holding the newest when only older ones are left. The fixed 50 ms rides out about 20 ms of jitter each way; past that a frame catches up now and then.
- A page's clock is the host's time from the quickest message of the last 2 s plus half the quickest round trip, so one slow packet moves nothing.

## The Files

- `Scripts/Games/Random.ts`: `seeded(seed)` gives `random`, `between`, `whole`, `pick` and `shuffle`.
- `Players.ts`: the 10 shapes and 10 colours (number 7 violet `#a78bfa`, so light blue only ever means the accent), `looks` (each seat's own pair, kept until it claims others, also Memory Lights' pads), `lookOf` (the look a player claimed, set on every page by `useLooks`, else the seat's own), `placementPoints`, `drawShape`.
- `Icons.ts`: the Material Rounded icons drawn on the canvas (`drawIcon`), their shapes copied out of MudBlazor.
- `Toon.ts`: the cartoon layer every game shares: faces, hats, trails, bursts, what drifts through the air (`drawAir`), the board's shake, reactions, rays and confetti.
- `Scripts/Scene.ts`: the moving garden behind Home and the lobby (`#garden`) and every `canvas[data-look]`, the faces in the lobby.
- `Theme.ts`: board size, every colour, size, depth and time the games use, and the shared drawings (Drawing).
- `Runner.ts`: speeds and sizes, `step` (toward a target, or along a heading when steered), `accept` (the host's check of a report), `sweep`, `touches`, `keepOut` (a pointer pushed out of walls), `bump` (returns who shoved whom).
- `Scenery.ts`: the pieces places are drawn from (trees, houses, lamps, stars, a crowd, flames, smoke), shared by Treasure Trail's boards and the mini games. Trees, rocks, houses and mountains draw their kind, size and colours from their own spot (`luckAt`), so no two match and a still layer repaints the same (the owner's word of 14 December 2026: `Not just all same trees, shape, size and stuff`).
- `Scripts/Sound.ts`: every sound a synthesised tone or a run of two to four, and fifteen quiet loops; a new loop fades the old one out. `Scripts/Songs.ts` writes the loops as notes, all original: chords, a pattern and a bass, and since 14 December 2026 nine with a tune and soft drums (`shanty`, `frost`, `jungle`, `circus`, `race`, `arcade`, `club`, `sneak`, `space`). Each map has its own (`mapSongs`), every bar fills its steps and starts on a note of its chord, and all land within about 2 dB of each other.
- `CursorParty/CursorParty.ts`: the party and `partyOf`, which makes Cursor Party and, with a board, Treasure Trail; `Awards.ts` the awards and `drawAwards`; `Scoreboard.ts` the scoreboard, the votes and the rounds so far; `PartyScenery.ts` the sunny garden the party stands in between mini games, with confetti at the podium and the awards; `TreasureTrail.ts`, `TreasureMap.ts` (the boards and the ways over them), `TreasureTurn.ts` (its rules: goes, items, map events, the ghost), `TreasureDraw.ts` (the board as every page draws it), `TreasureItems.ts` (the items' words and icons), `TreasureScenery.ts` (each map's drawing, evening and weather) and `TreasureDie.ts` (the die); and one file a mini game, in lineup order.
- `Scripts/Bot.ts`: the hand of a seat nobody sits in (The Bot).
- `Tests/games.ts` and `Tests/Games/*.ts`: every rule below. `GuideDialog.razor.cs` and `wwwroot/Guide`: the Games Guide, its pictures drawn by `Tests/guide.mjs`.

## The Contract

`partyOf` makes both games from one party: Cursor Party (`CursorParty.ts`'s default export) and Treasure Trail (`TreasureTrail.ts`, the same party with a board). Each is one `GameModule`:

| Member | What |
|---|---|
| `id`, `title` | `cursorParty`, Cursor Party; `treasureTrail`, Treasure Trail |
| `fewest`, `most` | 2 and 10 players |
| `lengths`, `maps` | What the host picks in the lobby, each a `Choice` (`{ id, title, about }`), the first the default unless `Party.ts` names another (`firstLength`, 10 rounds), `about` shown on the right of its row: 5, 10, 15, 20, 30 or all 48 rounds for both, and Treasure Trail's three boards. `lastsFor` says how long a length takes with the players in the lobby. A game without one leaves it out, and the lobby hides an empty list |
| `start(players, { seed, now, length, map, tally })` | A new state. `tally` is how often each mini game was offered or played on this PC (Cursor Party). `players` is `[{ slot, name, away, bot }]` in slot order, the host slot 0; `away` marks someone Away and not Ready at the start, who watches the first round (a Ready player is never Away then). An unknown `length` or `map` means the first |
| `input(state, slot, message, now)` | A message from that player's page |
| `tick(state, now, positions, lags)` | Steps the game. `positions` is `{ [slot]: { x, y, dashing, from } }` for every `point` or `run` player as the host accepted them, `from` where a runner stood the tick before (never on the wire); a levelled mini game gets them all of one age, each `from` where it was shown the tick before (Fair Play). `lags` is `{ [slot]: ms }`, how far behind the host each player sees |
| `view(state, now)` | What every page may see, JSON only, never a secret (no crash moment). `music` names the loop every page plays (`null` for none): a mini game's `track` while it plays unless its view says `music: false`, and `podium` through the podium and the awards |
| `secret(state, slot, now)` | What only that player may see, or `null`: a mini game's secret while it plays (Lone Wolf's pick) |
| `control(view, secret, slot, now)` | How that page's mouse works now (Control), from the view and secret alone, so every page works it out and the host checks with the same answer |
| `panel(view, secret, slot, now)` | The card over the board on that page, or `null` (Panels) |
| `bot(view, secret, page)` | What a bot does next (The Bot) |
| `draw(context, view, secret, page)` | Paints the board in board pixels, runners excluded. `page.pointer` is where this page's own mouse is, whoever's turn it is (Treasure Trail's explanations). `page.clickedAt` is this page's last left click as the host will judge it, two frames before the page drew it (a page's clock runs a frame ahead and a click counts a frame back), so a pointer game shows your click at once where the host will land it (Tower Stack, Spin Jump) |
| `join(state, player, now)` | A late joiner watches until the next mini game or round, then plays from the lowest score. A seat freed during a game waits for the install that left it (`returning`, matched on `InstallId`, never on the name), which plays on at once with all it had, a go on the board it missed included, or right after the mini game running (`back`), told `Your 11 Stars are safe, you join the next game` meanwhile; a newcomer gets a seat nobody played in while one is left (`Party.ts`), and in a freed seat takes nothing of the leaver's: no results row, choices or Away time toward the awards, and in Treasure Trail no pawn, treasures or go in a turn under way (`forget`) |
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
| `{ kind: "tally", tally }` | How often each mini game was offered or played, which the host's page keeps in its local storage for its next party |
| `{ kind: "note", text }` | A line for the host's log, such as a round or mini game starting and its result; never a secret before every page shows it |

### Control

`control(...)` returns `{ mode, ... }`:

| Mode | The page | Sends |
|---|---|---|
| `none` | The normal pointer, for panels | Only panel messages |
| `point` | Your pointer shows as your shape to everyone; left clicks count | `{ kind: "point", x, y }` 30 times a second while it moves, and `{ kind: "click", x, y }`, judged at the moment that player saw it |
| `run` | Your mouse steers your runner; a left click locks the pointer to the board (`Click to capture your mouse` until then, below any notice the game shows), Escape frees it, right click dashes | `{ kind: "run", x, y, dash }` 30 times a second (2 ms of slack on the 33 ms, or a 60 Hz screen reports 20), `dash` true on the report that starts one |

`control` runs on every page every frame, so it returns what the view already holds. Extra fields: `holds` (round spots that stop a runner the moment it touches one and draw it to the middle, on your own page at once; Musical Chairs' free chairs), `walls` (rectangles and pillars, solid for `run`), `speed` (px/s, the runner's 900 by default), `dash` (`{ factor, cooldown }`: what a right click does here when not the usual double speed every 4 s; a factor of 1 only tells the game), `at` (where a runner starts), `frozen` (no move or dash; a click still captures the mouse, and the aim waits, so the runner stands until the mouse moves), `capture` (a left click in `point` mode locks the mouse to the board too, so it never slips onto another monitor; the party sets it from the ready screen to the end of every mini game, never on the treasure board) and `steer` (`{ turn, heading }`: the runner always moves along its heading, turning toward the pointer at most `turn` rad/s). A pointer never sits inside a wall: your page and the host push it out with `Runner.keepOut`, a click too, before the game sees it.

`Board.ts` passes a game only checked clicks, `{ kind: "click", x, y, lag }` (`Click`): `lag` is the ms that player sees behind the host, half the quickest of their last 8 round trips plus a frame (the frame alone, 16, for the host, whose page clock runs that frame ahead like every friend's), held to 0 to 150 by `setLag`. A game reads a click with `isClick` and takes `lag` as it comes, never capping it again. The board checks every `run` report with `Runner.accept` before `tick` sees it. A tick's `lags` add the 50 ms glide on top of `lag`, since every page sees other runners that far behind, and each game caps its own window, so `lags[slot] - lags[0]` is the lag beyond the host's in full; a click keeps `lag` alone, its target not glided.

### Panels

`panel(...)` returns `null` or a glass card over the board:

- `title`: short Title Case, no end punctuation (`Pick the Next Game`); `text`: one optional line under it (`Sam is Choosing`).
- `columns`: optional table headers (`Result`, `Stars`, `Total`); a table keeps one column of rows whatever the count, each row's `cells` right aligned in columns 220, 100 and 100 px wide and the label fitted into what is left.
- `items`: `[{ id, label, detail, cells, slot, state, message }]`; `slot` shows that player's shape and colour beside the label; `state` is `on`, `off`, `red`, `orange`, `win` or nothing; clicking an item with a `message` sends it to the host.
- `action`: an optional `{ label, message }` button at the bottom right; `endsAt`: the host time it closes, drawn as a countdown.

### A Mini Game

Each mini game in `Scripts/Games/CursorParty` exports one `MiniGame` that only the party calls: `id`, `title`, `rule` (one line, 70 letters at most, no end punctuation), `blurb` (its line in the choosing panel, 34 letters at most), `track` (its loop), `mouse` (`run` or `point`, said on the ready screen), `level` (judged on level ground), `noticeTop`, `start(slots, random, goAt, spots, away)`, `tick`, `click`, `view`, `secret` (handed to its `draw` as `page.secret`), `marks`, `control`, `bot`, `draw`, `scoreOf` (its score pill), `outs` (who is out now, for games that put players out), `done`, `standings`, `resultOf` (what a player did, said whole for the results table) and `award` (`{ title, lines, lowest, entries }` with its two funny lines, or `null`).

### The Bot

`Play with a Bot` in the host's lobby seats one player nobody sits behind: always ready, never Away, and the first to go when a friend needs the last seat. It runs on the host's page alone (`Board.ts` and `Bot.ts`) and goes through the same door as a friend's reports, so it can do nothing a friend could not.

- Every tick the game's `bot(view, page)` says where its mouse goes, whether it clicks once there (at once when no spot is named), dashes or answers a panel. It reads only what a page gets: the view, that seat's secret and the positions.
- `Bot.ts` moves like a hand: a pointer covers 15% of the way left each tick, between 2 and 45 px, and clicks within 8 px, 160 ms apart at least; a runner moves by `Runner.ts` like anyone's.
- `page.luck(key)` answers the same number for the same key, seat and party, so a bot needs no memory of its own: a reaction, an error or a wrong pick is a key of its own round or target. What a player would remember (Pair Up's cards) goes in `page.noticed`. A bot reacts late, aims a little off and errs now and then, good but beatable.
- `Tests/Games/Bots.ts` plays every mini game and a whole Treasure Trail with bots alone; `node Tests/Games/Bots.ts <id> <players> <seeds>` prints what they did, the quickest way to see a tuning change.

### Drawing

- The look is full cartoon, the owner's pick of 16 December 2026 (`Full cartoon`: very bright daylight colours and big bouncy effects everywhere, the menus included, with moving backgrounds), and wins over the calmer rules below where they differ. Scenery is still painted in the muted `terrain` tones, then `drawLayer` grades every still layer up to the same daylight once (`gradeOf`, 1.7 to 2.5 times as bright and 1.45 as rich), and the canvas wears a light CSS filter. Change the light there, never in one game.
- Every player has eyes that blink and look where they go (`drawFace`), crosses while stunned or out, their hat, and their trail behind a moving one. A marker stretches along its way and breathes while it stands. Runners are drawn 1.2 times what they touch (`runnerDrawn`).
- Something small drifts through the air of every mini game (`airs` in `Toon.ts`), a score that goes up hops and bursts on its pill, and big sounds shake the board (`jolts`), never with reduced motion.
- Words of 32 px and up keep a dark edge (`drawText`), since they can stand on bright scenery.
- `Theme.ts` holds one value for each measure and time (font `sizes`, `strokes`, `alphas` applied by `alpha(colour, share)`, `markers`, gaps; fades 150 ms and presses 120 ms eased out, a reveal 1.5 s, a fade out 1 s). Use it for everything, so the same thing looks the same in every game.
- It copies the shared look by hand: the surface `#2a2a2a`, text and lines in white at set shares, the accent `#b1d1fe`, amber `#f5b544`, MudBlazor's red `#f64e62` and green `#0bba83`, Nunito, and `AppTheme`'s Slight and Panel shadows, one soft layer each, drawn as 12 soft rings round the outline, never with `shadowBlur`, every shadow before what it lifts. Change it with `AppTheme`.
- Every mini game and phase draws `drawHud` on top: the title left, the rule in the middle, the time left right (its ring turns amber in the last 10 s), 48 px in from the sides (`edge`) like the score pills, clear of the rounded corners. Nothing up there sits in a box (the owner's pick of 14 December 2026): both rows are text on a dark fade (`drawScrims`), and each score stands on a line in its player's colour, yours full, the others' softer, red once out. A pill, as the docs call one of those scores, shows shape, name and score, a wide score shrinking rather than reach the shape; past 8 players every pill shows shape and score alone (`namedPills`).
- `durationText` writes a time as `0.3s`, `45s`, `1m5.2s`, `1h2m` or `180ms`; `countText` a number and its noun (`1 Hit`, `3 Hits`); `timeText` the countdown clock (`0:42`).
- Every mini game is a place of its own, the owner's wish of 13 December 2026 (`Can't you make all the games look a bit nicer like you did with the new ones? I love it a LOT`), named in its section. The ground where play happens stays calm and dark, the busy things stand at the edges or lie flat and dim underfoot, nothing in the scenery looks like something to play with or wears a player's bright colours, and a drawn piece covers exactly what the rules use.
- A slow PC draws fewer pixels, never fewer frames: when 30% of 120 frames take over 20 ms the board drops to 80, 65 and then 50% of its pixels (`sharpness` in `Board.ts`), and goes back for good when that did not help, as on a 30 Hz screen. The party log's minute line says `At 80% Sharpness`.
- Nothing on a page reads pixels back (`getImageData`): the scenes' brightness is a table by hand (`darker` in `Theme.ts`), since measuring it stalled every game's first frame up to 450 ms, the host's ticks too. A game that paints hundreds of cells keeps them on a layer too (Paint Grab's `view.grid`, `graded` false).
- What drifts through the air is drawn right over the first still layer (`overLayer`), behind everything that plays, so a petal or bubble never hides a target.
- What never moves is painted once to its own canvas at the board's size and drawn back each frame (`drawLayer`), so a rich place costs almost nothing a frame (0.2 to 1.1 ms a game with 10 players, `guide.mjs --time`). Every game paints the whole board itself, under the bars too. The last 8 layers are kept, since all of them would fill the memory over a Marathon.
- One helper for each thing several games show (`drawRound`, `drawCue`, `drawMusicCue`, `drawResultCards`, `drawFinds`, `drawPop`, `drawZone`, `drawShield`, `drawGlow`, `drawProgressRing`, `drawBetweenRounds`), and notices sit below them (`belowRound`, `belowCue`). Result cards narrow past 8 players so 10 fit, and a wide value shrinks rather than lose digits. A fade the view cannot time, a hover or your own pick, starts when the page first draws it (`shownFor`).
- Shape and colour always go together (`lookOf(slot)`), so no player is told apart by colour alone.
- `Board.ts` draws runners and pointers after `draw`, each its shape in its colour with the name under it: everyone else at 80% (without a shadow, which would show through) and your own at full, on top of everyone. While you point in a mini game your rivals' pointers are at 35%, three quarters as big and without name or trail, since six on one ring hid your own (the owner's friends, 16 December 2026); once you are out, or watch, they show as ever. A game changes how one looks through `view.marks = { [slot]: { ghost, it, frozen, stunned, knocked, hidden, out, unnamed } }`, and an Away player fades on top of that mark, so one a game hides stays hidden.
- Being out looks the same in every game (`drawOuts`, the owner's word of 13 December 2026: `way clearer that someone is out`), from a game's `outs` alone: you get `You Are Out` stamped big in the middle for 1.8 s, then a red rim and `You are out, watch the others` until you are back in; everyone else reads `Amy is out` at the top left for 3.5 s; and whoever is out wears a red cross on the board and on a red pill that says Out. Someone Away reads Away instead.
- Gold stars circle anyone `stunned`, `frozen` or `knocked`, and an amber ring bursts round them on every page; your own stun shows them at once and flashes the board's rim red. A moving runner shows a soft chevron toward its heading, and a dashing one leaves three fading copies behind it.

## Fair Play

- Runner: your mouse steers a runner that chases your pointer at 900 px/s on the board, the same for every mouse and DPI. Nobody teleports.
- Dash: right click, double speed for 0.3 s, then 4 s before the next; a thin ring fills round your runner while it recharges. Reports come unevenly, so the host takes one up to 50 ms early (`dashSlack`) and counts the next wait from when it was due: without that a friend clicking as soon as they could lost 2 to 4% of their dashes, throws and bombs.
- Bumps (`Runner.bump`, in every game that bumps): overlapping runners push apart at 700 px/s, a pair at most every 250 ms. A dash that touches a rival shoves it once (3000 px/s, 1200 in Sumo Ring) whatever plain bump came before, stuns it 0.6 s, and recoils the dasher as a bump would, so a rammer never stands where its rival was. A dash's whole path since the last tick counts, so it never passes through a rival; a path over 100 px was a snap and counts only where it ends.
- Go comes by every page's own clock: a page still holding the countdown's view unfreezes at the Go time, so the host and every friend start together whenever the view saying `play` lands.
- Prediction: your page moves your runner at once and reports it up to 60 times a second, evenly whatever the screen, over the unreliable `dots` channel, where a lost report is overtaken by the next; a report with a dash goes on the reliable one. A report carries its frame's time and one older than the last that arrived is dropped. The host replays each, checks speed and walls (`Runner.accept`) and judges; more than 20 px apart, your runner snaps to the host's.
- Speed is a time budget on the runner: the host's clock earns it 1.1 s of travel a second, at most 0.3 s banked, and every px a report moves spends it. No report rate beats the speed (a 1000 Hz flood covers 1.2 s of runner in 1.2 s plus the bank), and an honest 60 Hz stream with jittered arrival is never clipped.
- Lag: the host pings every page each second; a click counts at the moment you saw what you clicked, your lag taken off, and contacts rewind up to 100 ms. Every click carries the host time its page made it at, so one held up by a ping spike or a resent packet still counts from then, 150 ms back at most (`lateOf` in `Board.ts`): before 16 December 2026 only the quickest of the last 8 pings was taken off, and a friend whose ping jumped lost clicks they made in time. The host's own clicks count a frame back and it sees friends 50 ms behind like every page, so its contacts rewind that far too and everyone is level.
- Level ground: Paint Grab, Coin Rush, Gem Heist, King of the Hill, Treasure Dig, Light Trails, Sumo Ring, Maze Race, Lap Dash, Blend In, Thin Ice, Sheepdog, Golden Goal and Glass Bridge (`level`) judge every runner as old as the slowest friend's, their lag beyond the host's, 100 ms at most (`levelMost`). The slowest friend is judged where they stand, everyone quicker where they stood that much earlier, the host the longest; two runners reaching one coin together on their own screens tie, and the nearer takes it. Your own pick ups show that much later, 20 to 50 ms as a rule.
- A game with its own lag rule (Cursor Tag, Meteor Shower, Color Call, Musical Chairs, Statues, Slalom, Jaywalk, Food Fight, Short Fuse) and the pointer games are not levelled. Finish times count when that player saw them (Statues; Maze Race is levelled).
- Tried and dropped: push slack scaled by the time since the last report (it snapped honest runners back under uneven arrival, so the flat slack stays and a modified copy gains a little after a shove); skipping the host's correction while a runner is frozen (the new It would teleport when the freeze ends); an adaptive glide; a 60 px gate against stale reports (it dropped honest ones after a long shove, and snap numbers replaced it); a layout sent once with only moving parts after (view patches cut views by about three quarters for every game); a silent audio stream to keep a minimised host's timers fine (it made the pace worse).

## Cursor Party

2 to 10 players. The host's Length plays 5, 10, 15, 20, 30 or all 48 of the mini games (the owner's pick of 15 December 2026), each row saying about how long with the players in the lobby: 1.05 minutes a game, and 0.24 more a player for Treasure Trail's board (`gameMinutes`, `goMinutes`). Changing it, the game or the board resets everyone's Ready. Each mini game takes a choice, the ready screen, a 4 s countdown, the game and a 6 s results table; the party ends with a 10 s podium and the awards.

- Each mini game plays at most once a party: every choice offers 2 not played yet (the last one alone when all 48 are played), and the lineup under the panel fades the ones played.
- Every game comes up about equally often, over parties too: each time one is offered it counts 1 and each time it is picked 1 more, the host's page keeps the counts (`tally`, `letsPlayTally` in its local storage), and a choice offers the two seen least, ties drawn by the seed, one a runner game and one a pointer game where both are due. Counts start from the least seen, so a new game comes in level with the rest rather than filling every choice.
- Everyone picks the next mini game in turn (the owner's word of 13 December 2026, it once was always the last placed): whoever picked longest ago, the first round in an order the seed draws, a late joiner as soon as they play, Away players skipped until they are back (`pickedAt`). A turn that runs out of time still counts. Everyone sees the two offered with a short line each, only the chooser can click one, and the others read `Sam is Choosing`. 10 s unanswered picks the first; a chooser who leaves or goes Away passes the choice on at once, with 5 s left at least.
- The ready screen (`ready`) shows the name, the rule, how the mouse works (`Your mouse steers your runner, right click dashes`, without the dash where the rule says what a right click does, or `Your mouse is your pointer, left click counts`, without the click where none counts) and `This one counts double` on the last, with a card for every player, `Waiting` until they click the board, then `Ready`. Its panel and cards lie under the slight shadow, never the wide one. The same click captures the mouse (`capture`) in every mini game, until it ends or Escape is pressed, and a refused capture is logged. The countdown starts once everyone playing and not Away clicked, or after 15 s (`readyFor`). Players who joined during the last mini game are seated at the pick and ready with the rest; someone new joining during the ready screen watches that mini game, someone back plays it.
- The countdown (4 s): runners wait frozen on their start spots (free running before Go made friends think it had begun), the last 3 s count 3, 2, 1 with a beep each, then Go on a solid disc (glass let the game under it show through), every beep at the same moment on every page (`at`). Nothing counts before Go. The mini game's own loop then plays to its end.
- Away players sit out the running mini game: their position is ignored (they paint, tag, hold and trigger nothing, add no spawns, and nothing waits for them), and coming back plays again at once. Away time adds up from Go to the end; more than a quarter of it (`awayShare`) places below everyone who played, whatever the number, and wins no award, while a shorter Away costs only the time sat out (counting only Away at the end once placed a leader last for a blip in the last second).
- A winner's moment comes first after every mini game (2.6 s, `winnerFor`): whoever won hops on screen on turning rays, confetti in their colour.
- Then a results table shows 6 s: each place (tied players share one), what they did said whole (`resultOf`: `34 Points`, `12.3s as It`, `57% of the Way`, `Out at Call 7`), the stars won and their total; the last says it counted double.
- Stars: 1 for each player you beat plus 1 (10 down to 1 with 10 players), tied players beating the same players, the last mini game double. Stars are the party's score; a mini game's own points keep the word Points.
- Pause and End Game sit in the app bar for everyone who plays (the owner's ask of 15 December 2026) and need everyone's vote, bots and Away players aside (`votersOf`); the same button takes a vote back, and the votes show on the right of the board. Both happen after the round. End makes the running or chosen mini game the last, counting double, with its board and the podium after it (`settleVotes`). A pause is its own phase (`paused`) that lasts until everyone clicked; the Pause button then only says you are back.
- The owner alone can force either, hosting or not (their ask of 16 December 2026): a right click on Pause pauses after this round, takes that back, or ends a running pause, and one on End Game ends after this round. The host's page checks their signature first (`isOwner` in `Party.ts`, `CLAUDE.md`, Security), and `force` is never read from a friend's input.
- Surprise rounds (the host's switch in the lobby, on at first): about 1 round in 5 has a twist, never the first, the last or two in a row, said on the ready screen and in the countdown. Any game can count double; the plain running games (`twistable`) also get Turbo (1.6 times as fast), Tiny Players (drawn half as big, touching the same), Dash Frenzy (a dash every 0.9 s) and Lights Out (only what is near you shows). Twists draw from their own seeded luck, so a game plays the same with them off.
- Reactions: keys 1 to 6 (by place on the keyboard, so any layout) pop an emote over your marker and your score for 2.4 s on every page, one each 0.6 s.
- The host can switch mini games off (`skip`), 5 at least staying on; a party is then at most as long as what is left. Practice (`only`) is one mini game from the Games Guide against 3 bots, without code, stars doubled or anything counted, and goes home after its results.
- The scoreboard (`Scoreboard.ts`) shows while Tab is held, at any time, or while the mouse is over its button left of the timer, outside a mini game: place, treasures, hearts, items, stars and mini games won. Beside the title the bar reads `Game 12 of 30`, and a cell a round runs along the top edge.
- The podium (10 s): tied players stand level, everyone level with the third named on its block, each with their stars (`11 Stars`). Then the awards one by one (`Awards.ts`): 6 of those earned, 8 in a party of over 8 games and 12 over 16 (`awardsShownFor`), shuffled by the seed with every winner once before anyone twice, the first 1 s in and each 1.2 s after, the phase lasting 4 s plus 1.2 s an award (`awardsFor`). Each row shows its title, the winner, their number and one of its two lines, drawn by the seed when won.
- A mini game's award goes to one player each game, named in its section; Paint Grab gives none.
- The party's own eight, each to one player or nobody: Rollercoaster (best and worst place furthest apart, 2 at least over 3 games or more, `1st to 4th`), Steady (closest, 1 at most over 3 games or more, `Always 2nd` or `2nd Or 3rd`), Comeback (most places climbed from the standings halfway, by the first half's stars, to the end, 2 at least, `5th to 2nd`), Bridesmaid (most second places, 2 at least, `3 Times 2nd`), On a Roll (most wins in a row, 2 at least, `3 Wins Running`), Wooden Spoon (last overall, 3 players at least, `4 Stars`), Photo Finish (the winner, when first and second are 1 star apart, `Won By 1`) and Daydreamer (most time Away in play over the party, 10 s at least, `Away 1m5s`).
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
- **Rounds** show `Round 3 of 8` under the top bar in place of a timer pill (Sketch It and Pipe Rush show both, since each round has its own time), and a round's result or reveal shows 1.5 s. An Away player never holds a round up.

### Target Rush (45 s, `point`)

- Targets pop up and shrink to 35% over 2.6 s, then vanish: big 1 point, medium 2, small 3, a drifting gold one 5; bombs cost 3.
- Three hits in a row double the next; a miss (a click on nothing, on a bomb or where a target already shrank away) breaks the streak and locks clicks 250 ms, so spamming loses.
- About 0.8 spawns a second per present player (10% bombs, 5% gold), announced, each on the best of 16 random spots by distance to every pointer and target, so camping the middle fails, and above the score pills.
- The first click wins a target by seen time: it stays claimable only while a slower player could still have seen it sooner (`openFor`: their extra lag plus 50 ms, 150 ms at most, none when nobody is slower), and the earliest reaction wins. A won target stays known for its life, so a far friend's click on a target someone just won is a lost race, neither hit nor miss.
- Ranked by points. Sharpshooter: the best accuracy over hits and misses, 5 clicks at least, a tie to more clicks.
- The place: a fairground at night; targets are glossy balloons, a deeper blue paying more and gold shining, and bombs are red with a skull and a fuse that burns down with their life.

### Cursor Tag (60 s, `run`)

- One It, two from 6 players. A touch passes It to the nearest runner in reach; an It who leaves or goes Away passes it to the nearest present runner.
- It runs 15% faster, plus 5% for every 10 s the same player stays It (25% at most); a new It is frozen 1 s, and there is no tag back on your tagger for 2 s.
- 4 to 7 solid pillars, 110 px at least from each other and every edge so two runners pass side by side, clear of every start spot.
- Contacts are judged where It saw them, 100 ms at most. Ranked by least time as It, which feeds Slippery.
- The place: a city park at dusk with gravel walks, benches and a duck pond; every pillar is a tree from above whose crown is exactly its circle.

### Maze Race (90 s at most, `run`, levelled)

- One maze for everyone, checked solvable for the runner's size: 21 by 12 cells, every corridor 62 px. Each third is carved afresh, its door and the way out on the row farthest from where that third is entered, so the way is long; 2 forks, one short and narrow, one long and wide.
- The middle third is dark (the owner's pick of 13 December 2026): only a circle of 150 px round your own runner shows its walls (`sight`), the lights on again once you finish or while you watch. 3 to 5 red orbs roll through it and glow in the dark (`placeOrbs`): each rolls from a dead end of two cells or more along up to three cells of the way and back at about 200 px/s, so there is always a moment to pass, never near where a sent back runner lands.
- 7 to 10 bars sweep straight corridors of the last third, and a maze without room for 7 bars and 3 orbs is built again. An undrawn fence keeps runners from running beneath the maze, above the score pills.
- Touching a wall stuns 0.5 s, with 0.3 s of grace after to step away; a bar or an orb stuns 0.5 s, then sends you back to the last of 3 checkpoints, so each third after the first has something that does. Runners are ghosts to each other.
- The first finish cuts the time left to 20 s at most; the race ends when everyone present finished, or at 90 s.
- Ranked by finish time, then by progress; the pill shows `2 of 3`, then the time. Finish times feed Speedrunner.
- The place: an ancient labyrinth of worn flagstones; its deadly walls glow like embers, its orbs are fireballs and a stone gate is the finish.

### King of the Hill (45 s, `run`, levelled)

- A hill wanders the whole board on a fresh path of two waves each way, paced by a third (`wanderOf`, `rush`), so it rushes and lingers, but a runner's 900 px/s always catches it; every page places it from a few numbers in the view. Two hills from 6 players, mirrored, never overlapping.
- It shrinks from radius 180 to 90 and gives 3 points a second, split evenly among the runners inside.
- Bumps; with no steering a shove carries its full 750 px, off any hill. A shove feeds Bulldozer only when it moves a rival out of a hill, once per dash.
- Ranked by the points shown (rounded down), so an equal number is a tie.
- The place: an evening highland meadow with stone walls, sheep and pines; the hill is a terraced mound with a light blue rim exactly where it counts, its flag in the colour of whoever holds it alone.

### Paint Grab (45 s, `run`, levelled)

- Your runner paints the cells it covers in your colour, over others' too; fresh paint stays wet 1.5 s and nobody paints over it then, so flipping one cell back and forth wins nothing.
- Every 10 s a bucket drops far from the leader's paint; the nearest runner touching it takes a 5 x 5 splash (wet cells stay).
- A live share bar on top. Ranked by cells; no award.
- The place: an artist's loft; wet paint stands glossy on a canvas sheet and dries matte, and buckets are pails inside taped squares that splash when grabbed.

### Cash Out (10 rounds, `point`)

- A pot grows from 100 about 1.28 times a second (e^0.25). Click to bank it and leave the round; at a hidden moment it crashes and everyone still in gets 0.
- No crash in the first 2 s, then a chance that grows each moment (`crashAfter`), and at the 1000 ceiling at the latest: about a fifth crash under 300 and 4 in 10 under 400, since the owner found too many below (16 December 2026). Banking around 500 pays best on average.
- Rounds and crashes are announced, so every page starts together and stops exactly at the crash; a modified client learns a crash 200 ms early, about what the 150 ms grace gives.
- The last to bank before the crash gets +50% on that bank. A round ends early once everyone banked, unless the crash already showed. Banks count by seen time.
- Points only, no money theme. Ranked by the total; the biggest single bank feeds Daredevil.
- The place: a rocket climbing past its launch tower's marks; the pot stands on a bulb-lit display, whoever banks hangs by parachute at their amount and the crash blows the rocket apart.

### Meteor Shower (45 s, `run`)

- Each meteor shows its shadow 0.95 s before it lands (1.3 s for the big fifth), 28% shorter by the end; a present runner within its radius plus their own 16 px is hit, stunned 0.8 s, then safe 1.5 s under a shield.
- A star falls every 5.5 to 7.5 s, far from everyone, and waits 5 s. The first to touch it (30 px) holds a shield until it takes one hit, with 0.9 s to get away after.
- The rate ramps from 2.6 to 7 a second over the game with 2 players, each present player over 2 adding a twelfth. 60% aim at a random present runner (`aimShare`), the rest at the best of 6 spots away from falling meteors; each is announced and lands between the top bar and the pills (a wall above the pills, so nobody hides under them), the last 100 ms before the end at least.
- Runners are judged at impact where they saw it, 100 ms at most. Ranked by fewest hits, which feeds Untouchable among players never Away.
- The place: a moonlike plain under a ringed planet; rocks burn down into their red shadow and leave craters that cool for 5 s, kept by each page, so a late joiner misses the older ones.

### Light Trails (3 rounds of 20 s at most, `run`, levelled)

- A grid of 20 px cells between the top bar and the pills, its edges one deadly rim.
- Your runner always moves at 480 px/s, turning toward your mouse at most 8 rad/s (`steer`): a U turn lands 120 px over, clear of your own trail, and your aim rides 160 px ahead, so the mouse only swings it round. Runners start evenly round the middle facing clockwise, so nobody starts toward a wall or a rival.
- The trail is a 20 px brush stepped every 10 px, a diagonal two cells thick, so no runner tucks into a notch and no speed, dash or late report leaves a gap.
- You are out on entering another's cell marked 100 ms ago or more (`forgiveFor`: two crossing at once both live, and a friend's lag fits inside), your own brushed over 600 ms ago (`ownFor`), coming within 2 px of the rim, or not moving 20 px in 1 s from Go (`stallFor`). Every runner is judged against the grid as the tick found it, then marked. The out leave ghosts; Away players are out at once, silently, and nobody outlasts them.
- A round ends with one player or nobody left, or at 20 s, and whenever runners go out everyone still in gets a point for each. Between rounds the grid clears, the result shows and runners snap home to count 3 2 1 Go together.
- Ranked by points; the longest trail in one round feeds Trailblazer.
- The place: a neon arena between two skylines; trails are glowing walls over exactly the cells that put you out, their owner's shape set along them.

### Sumo Ring (3 rounds of 25 s at most, `run`, levelled)

- A ring shrinks from radius 420 to 180 over a round; the starts stand evenly round it.
- Bumps, but a dash shoves at 1200 px/s here (`sumoShove`), carrying 300 px, so the middle holds while the ring is wider and a dash near the edge throws a rival out.
- A centre leaving the ring is out; your own stretch of the edge glows red as you near it. Rounds run as in Light Trails, a point for each rival you outlast; Away players are out at once.
- Ranked by points. Heavyweight: the most rivals out within 1 s of your last touch, a plain bump too.
- The place: a dojo with tatami, swinging lanterns and a kneeling crowd that cheers; a straw rope marks the ring's edge and the clay outside goes dark.

### Musical Chairs (45 s, `run`)

- The music stops after a hidden 3 to 6 s and chairs appear, one for all but a quarter of the players still in, rounded up, one at least (`outOf`). The stop is announced, and the pill reads `Grab a chair`, so a muted player plays the same.
- A chair lands anywhere 200 px from other chairs and 160 px from every runner still in (`chairClear`, 200 tries, then the last), clear of the top pill and the score pills.
- The first to touch a free chair by seen time sits, frozen on it. A free chair holds a runner that touches it (`holds`), so nobody slides over and back, and it stays open only while a slower player could have touched it sooner (`openFor`, 100 ms at most), the earliest touch sitting.
- Once every chair is taken, or 5 s after the stop, the rest are out and run on as ghosts, and 1.5 s later the music starts again. The last one left wins the round and everyone is back while time allows: a set needs 3 s of music and 2 s to sit before 45 s, and a set still open at 45 s is judged then. Away players get no chair.
- Going out scores the rivals already out that round, the winner scores everyone else, and whoever is still in at the end the rivals out so far; ranked by the sum. Quick Sit: the fastest seat, lag taken off.
- The place: a ballroom with a gramophone, its light swaying with the music and dimming at the stop; a chair's cushion turns the colour of whoever sits.

### Color Call (45 s at most, `run`)

- A grid of four tile kinds told apart by colour and symbol, every 2 by 2 block holding all four, so every kind is at most a diagonal away; a fresh layout every call.
- The first call comes 1 s after Go: the pill names a kind and drains until the drop. The kind is announced (`callLead`), and the call and the drop are heard together. From the third call (`trickyFrom`) two in three are tricks, said in words beside the call: `Follow the Picture`, `Follow the Name`, and from the fifth (`notFrom`) `Anything But`, which turns the safe and the falling tiles round. The picture and the name then differ and the name is written in the picture's colour (the owner found `See` and `Says` unclear, 14 December 2026).
- A call gives 3 s, 0.25 s less each call, 0.8 s at least, so a player reacting in 0.45 s still reaches a called tile from anywhere. Then every other tile drops: anyone whose centre is off a called tile is out, judged where they saw it, 150 ms at most; Away players are out at the next drop.
- Tiles come back 1 s after a drop and the next call 1 s later; a call whose drop would land after 45 s is not made. One player left, or none, ends it 1 s after that drop.
- Ranked by the call each went out at, everyone still in sharing first. Closest Call: the shortest time from reaching a called tile to the drop, under 0.5 s only.
- The place: a disco of lit glass tiles over a dark pit with a mirror ball and dancers round it; tiles not called crack and fall.

### Coin Rush (45 s, `run`, levelled)

- Silver coins worth 1 last 12 s, gold ones (10%) worth 3 last 4 s; about 2 a second plus 0.5 per present player over 2, none new past 30 on the board, loose ones counted, each announced on the best of 8 spots away from runners and coins.
- Touching a coin takes it, the nearer winning when two touch it in one tick.
- Bumps; a dash hit knocks a fifth of the victim's coins loose (rounded, 1 to 5, none from an empty purse), announced where the victim stood and lying 12 s as silver for anyone, the victim too.
- Ranked by coins; coins knocked loose feed Pickpocket.
- The place: a sunken vault with torches and chests; silver coins carry a square and gold ones a star and a glow.

### Steady Hand (28 s, `point`)

- A ring glides a fresh path of arcs (`pathOf`), each checked to keep it in the play area with room for a full 150 px turn after, so it never turns tighter and stays catchable. It speeds up from 260 to 500 px/s and shrinks from radius 62 to 38.
- A pointer inside scores 10 points a second, doubled after 2 s unbroken and tripled after 5 s; leaving or going Away breaks the streak.
- Each pointer is judged against the ring where they saw it, 150 ms at most, and every player gets the full 28 s, the game ending 150 ms late.
- Ranked by the points shown (rounded down); the longest streak, 1 s at least, feeds Surgeon.
- The place: farmland at night under a flying saucer; its beam shows the fields in daylight inside exactly the ring.

### Quick Draw (8 rounds, `point`)

- A lamp turns green after a hidden 1.5 to 4.5 s, announced; pointers and clicks are pushed outside it (`walls`), so nobody waits in the middle.
- A click by seen time reacts from the green, up to 1.5 s. A click before the green, or under 100 ms after it (`guessUnder`, quicker than anyone reacts), sits you out for the round (Too Soon).
- The three fastest get 3, 2 and 1, an equal reaction sharing the place (100, 120, 120 and 140 ms score 3, 2, 2 and 0).
- A round ends once everyone present clicked or jumped, never before the green, otherwise 1.5 s after it; reactions then show as cards, fastest first.
- Ranked by the total; the fastest reaction feeds Lightning.
- The place: a western main street at sundown with a signal lantern over it, dark while waiting; everyone's bottle on the rail bursts as they draw and tips over when they drew too soon.

### Memory Lights (60 s at most, `point`)

- Six pads, each a look's colour and shape with its own tone; a lit pad's shape turns dark, so colour alone never tells pads apart.
- One sequence for everyone, 3 lights the first round and one more each round after, never one pad twice running, each light 600 ms down to 450 and announced.
- Playback lasts 1.5 s a light plus 2 s, every pointer hidden from just before it until the round settles. A wrong pad puts you out at once, not finishing in time puts you out, and a click before playback or off the pads is nothing; finishing early waits for the others. Away players are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s; the game also ends once everyone present is out. The music rests the whole game, so every tone is heard.
- Ranked by rounds completed, then by less time over them; the longest sequence played back feeds Elephant.
- The place: a forest clearing at night; the pads are mushrooms round a pond that glow far when lit.

### Odd One Out (8 rounds, `point`)

- Each round a fresh field of 16 to 36 shapes in one colour, all alike but one: another shape in rounds 1 to 3, another shade in 4 to 6, turned in 7 and 8 (never a circle or ring). Every field is checked to differ plainly, turns measured against the shape's own symmetry.
- Each field is announced, the first 600 ms after Go.
- The first three right clicks get 3, 2 and 1 by seen time, each place final 150 ms after it was seen; one find a player a round. A wrong shape locks your clicks 1 s; a click on empty space is nothing.
- A round ends after three finds, once everyone present found it, or after 8 s; a reveal follows. Hidden pointers.
- Ranked by points; the fastest placed find feeds Eagle Eye.
- The place: an aquarium; every shape floats in a bubble exactly as wide as a click reaches, plain inside and as dark as the old surface, so the odd one is as hard to spot as it was.

### Gem Heist (45 s, `run`, levelled)

- Every player has a home pad on their start spot, kept clear of the score pills (`lowestPad`). One gem waits in the middle; touching it picks it up, the nearer winning a tie, and its carrier runs 700 px/s instead of 900.
- Carrying it into your own pad scores 1, a rival's pad nothing; a new gem shows 1 s later in the middle, away from the runners, announced.
- Bumps; a dash into a carrier who held the gem 0.5 s steals it (a shield shows while they are safe; 1 s got almost every gem home), and a carrier who goes Away or leaves drops it.
- Ranked by points; steals feed Master Thief.
- The place: a museum at night; a spotlight follows the gem, the alarm blinks while it is carried and the carrier's own mat glows.

### Treasure Dig (45 s, `run`, levelled)

- A grid of sand tiles hides three treasures at a time, never under a hole, next to each other or under a runner, and never in the view.
- Standing 700 ms on one tile digs it; leaving it, a shove or a stun starts over. Standing on a line always digs something (`digAt`): a dig under way holds until the runner's middle is 10 px past its tile, and over a hole the nearest sand its body touches counts. The tile you dig is outlined on your own page. A treasure scores 1, and another hides at once.
- An empty hole shows the distance to the nearest treasure in tiles (the larger of the two gaps) with a matching warmth tint, updated whenever a treasure moves, and fills back after 12 s, so diggers never run out of sand.
- Bumps; Away players dig nothing. Ranked by treasures; the most tiles dug feeds Prospector.
- The place: a beach of rippled sand with rolling foam and palm shadows; holes are dug with a heap of sand beside them.

### Statues (60 s at most, `run`)

- A race to the right at 260 px/s. The music plays a random 1.5 to 4 s, then stops 1.5 to 3 s, over and over, each change announced; the pill and an orange rim show it too, so muted players play the same.
- Each runner is judged from the stop plus 300 ms of reaction plus their lag beyond the host's (150 ms at most): moving over 12 px from where they stood then, before the restart, sends them back to the start, stunned and held until the music, once per stop.
- A finish counts when that player saw it. Away runners are never judged and never finish. It ends once everyone present finished, or at 60 s.
- Finishers rank by time, the rest by how far they got; the fewest catches among players never Away feed Stone Cold, the furthest run breaking ties.
- The place: a palace garden with lanterns, fountains and marble figures, all turning to cold moonlight while everyone must freeze, with the palace gate as the finish.

### Word Trap (10 rounds, `point`)

- A grey shape with a shape word inside (another shape's name about 75% of rounds) under `Click what you see` or `Click what it says`: rounds 1 to 3 always ask what you see, then a coin flip. Four grey answer pads, shuffled every round, and no colour anywhere, so only reading counts.
- Each field is announced. The first three right answers by seen time get 3, 2 and 1; one answer a round, a wrong pad locking you out of it, and a click off the pads nothing.
- A round ends after three right answers, once everyone present answered, or after 5 s. Hidden pointers.
- Ranked by points; the fastest right answer feeds Quick Wit.
- The place: a quiz show stage; the task stands on a bulb-lit sign, `see` with an eye and `says` with letters, so neither is read past.

### Blind Stop (6 rounds, `point`)

- A ball rolls at one speed to a flag in 2.5 to 4.5 s, its start announced; fog hides the end of the way (from 45 to 55%, 30 to 40% from round 4), and every pointer is hidden, yours too.
- One click a round by seen time, its error that moment minus the true arrival. A click before the ball rolls counts for nothing and keeps your click.
- The three closest, early or late alike, get 3, 2 and 1, an equal error sharing the place (Quick Draw's `pointsOf`).
- A round ends once everyone present clicked, otherwise 2 s after the arrival; the reveal shows each stop with cards (`+120ms`, `-80ms`, No Stop).
- Ranked by the total; the smallest error feeds Clockwork.
- The place: a green on a misty moor at dawn; the fog bank starts exactly where the ball goes out of sight and thins at the reveal.

### Cup Shuffle (8 rounds, `point`)

- 4 cups, then 5 twice, then 6 (fewer was too easy), and the ball shown under one; then a seeded run of swaps, 10 growing to 24 and quickening from 300 to 150 ms each (`way faster`, the owner, 16 December 2026), every cup moving up or down first and across after so none passes through another. From round 2 each swap starts when the one before is 60% done (`overlapShare`), always wholly beside it (`besideSwap`). The view holds only the start, the first cup and the swaps, so every page animates alike.
- One guess a round after the last swap, by seen time; a click before the end or off the cups is nothing. A round ends once everyone present guessed, or 4 s after the shuffle.
- A right guess scores 2, the first right by seen time 1 more. Hidden pointers.
- Ranked by points; the fastest right guess feeds Tracker.
- The place: a tavern table by candle light; the beakers are identical to the last band.

### Tower Stack (40 s at most, `point`)

- Every player stacks in their own lane, its width fixed at the start so a leaver moves no tower. One block at a time slides above each tower, quicker as it grows (`blockAt`, from its spawn, height, width and lane alone).
- A left click anywhere drops it by seen time, 150 ms or more after it spawned; your page holds your block at your click until the view answers. Every pointer is hidden.
- Within 5 px of the block under it is perfect, landing at full width; otherwise the overhang falls, and under 6 px of overlap is a miss, which ends that tower for good (`Fell` over it, its height kept). The game ends once everyone fell, or the last one standing is already tallest. The view keeps a lane's last 16 blocks.
- Ranked by height; the most perfects, 1 at least, feed Architect.
- The place: a building site over a night city; blocks are storeys with lit windows in their player's colour, their drawn edges exact, and a fallen tower goes dark.

### Spin Jump (50 s at most, `point`)

- Players stand on a ring on a tilted stage in a circus tent while bars sweep round like clock hands, faster and faster (`2.2 + 0.05 s` rad/s). Three red bars are jumped and one blue is stayed under. They come 1, 5, 10 and 15 s after Go, the first always red, the blue any of the other three, each at a fresh angle. Every bar is bolted to a turning collar on the post's face. Each is announced and hits nobody while it fades in for 600 ms, and one bar is always 0.4 to 0.65 rad beside another.
- The bars turn back near 6 s, then every 4.5 to 9.5 s, never in the last 4 s: they flash amber for 1.2 s with a sound while arrows on the floor swing round, slow for 0.8 s and speed up the other way for 0.8 s. Each turn is moved until no bar stops within 0.11 rad of a player.
- A left click jumps for 500 ms, by seen time, 120 ms at least after the last landing; your page starts the jump at your click. Every pointer is hidden. A course is drawn again until every spot can live through it with 60 ms to spare at each pass and 40 ms more than the rest between jumps.
- A hit follows what is drawn: a bar hits only a player it touches for the whole moment the two overlap, 40 ms each side at most, so a close call goes to the player (players saw hits that were none when the rule was wider than the picture). The host's own hit is judged within 45 ms of the pass and a friend's only their lag later, and your own page shows yours at once when nothing can change it.
- A hit costs one of 3 lives, then 700 ms safe; at 0 they are out. Away players are never judged.
- A heart comes every 7 to 9 s for 2.2 s over whoever has the fewest lives, never twice running over one player. The top of a jump catches it: a life back, or a clean jump when all 3 are left.
- It ends 1 s after one player or nobody is left, or at 50 s, judging the last passes before it is done. Ranked by lives among those still in, then by when the others went out; the most clean jumps feed Spring Heels.

### Slalom (45 s, `run`)

- A ski slope in perspective: gates and trees come toward the line where every runner slides left and right.
- The course comes whole from the seed in the view: 55 gates, from 1 s apart and 220 px wide down to 0.54 s and 100 px, each centre moving 220 px at least and at most 60% of what a runner covers between, rising to 95%. Trees stand 110 px off the line between gates at least, most of them close to it.
- From the 13th on every second gate swings 150 px each way as it comes (`gateAt`), arrows on its cloth, and stands at its own place as it meets the line.
- The owner found the first course, 34 wider gates 1 to 1.5 s apart, `wayyy too easy` (14 December 2026): simulated players cleared all of it. They now clear about 80%, nearly all of the first third and 60% of the last.
- A gate is judged at its time where the runner saw it, 100 ms at most: a centre within half the gap scores 1, otherwise the streak ends. A tree stuns 700 ms.
- Everything beside the slope (pines, cabins, a chairlift, nets, animals, a crowd at every fifth gate) comes from its index and the gates, the same on every page and never in the way. Only trees on the course are bright, with a padded trunk and an amber ring as wide as what it hits.
- Away runners are never judged. Ranked by gates; the longest streak, 3 at least, feeds Clean Run.

### Lone Wolf (8 rounds, `point`)

- A row of 3 to 7 prize pads by player count, worth 1 up to their count in a fresh order each round, all doubled in round 8.
- Each round is announced; everyone has 5 s for one final click on a pad, by seen time, and the round closes early once everyone present picked.
- Picks stay secret until the reveal: the view says only who picked, and `secret` gives each player their own pad. Hidden pointers.
- A pad picked by one player alone pays them its value; a pad two or more picked pays nobody.
- Ranked by points; the most lone picks, 2 at least, feed Mind Reader.
- The place: a moonlit forest clearing; each stump holds as many coins as its number, a lone pick glows and the wolf howls, a shared one is clawed red.

### Pair Up (60 s, `point`)

- One shared face-down deck, bigger for more players; each face is a player shape, solid or outline, on two cards, in the view only while its card is up.
- A click by seen time turns a free card up for everyone; everyone holds two up at most, and a card someone holds cannot be taken. A pair scores 1, two faces that differ turn back after 900 ms, and a first card left alone after 3 s, so nobody blocks one.
- An Away or gone player's cards turn back at once. A deck cleared with 5 s or more left deals afresh, announced; with less the game ends there.
- Ranked by pairs; the longest run of 2 pairs or more with no miss feeds Card Shark.
- The place: a card table in a cosy room; taken places stay pressed into the cloth.

### Lap Dash (50 s, `run`, levelled)

- One of three racetracks by lot: a forest circuit, a harbour street race at night or a desert canyon, the road 168 px wide and a lap 4400 to 5140 px. Barriers slide a runner along them; steered straight into one it stands until the mouse moves.
- Runners always move along their heading (`steer`), 5 rad/s at most toward the mouse, at 560 px/s. Half a second within 180 px behind someone gives a slipstream of 640 px/s, held 0.9 s. A pad gives 760 px/s for 0.6 s, longer further back, up to 1.7 s from 1600 px behind the leader.
- A box gives one item and is back after 2 s, a turbo likelier the further back you are. Right click uses it: a turbo (860 px/s for 1.1 s), a shield (stops one slick, 8 s) or oil (lands 50 px behind, slippery after 150 ms, for its owner after 1 s, gone after 10 s).
- Oil spins a runner 0.8 s at 280 px/s, never to a stop, and not again within 1 s. A touch only nudges both sideways, 60 px apart, and nobody is stunned: ramming once won the whole race.
- Progress is the distance along the road's middle, driving back unwinds it and a jump over 200 px adds nothing. The pill shows the place and the laps (`1st · 2.4`), the place alone from 9 players. Away runners make none.
- Ranked by distance (`2.4 Laps`); the most rivals spun by your own oil feed Slick Operator. Over 45 raced by bots each, whoever led after 10 s won 20% with 6 players, 27% with 10 and 53% with 2.
- The place: tarmac with skid marks, kerbs, tyre stacks and a grandstand, each track in its own surroundings.

### Blend In (60 s, `run`, levelled)

- Everyone is a plain grey disc among look-alike bots (12 plus 3 a player, 36 at most), every marker and name hidden; only your own page rings yours.
- Each bot walks from the seed and the clock alone (`botAt`) at 220 px/s, the runners' own pace, so nobody outruns the crowd.
- 3 lit stars stand on 8 pedestals; the nearest runner in reach of a lit one takes it, and another lights a second later, announced. Bots take nothing.
- A dash tackles what its path first touches: a rival earns you 2 points and is stunned 1.2 s, shown as themselves 2.5 s and safe from tackles 6 s; a bot costs you 1 point, never below 0, a 1 s stun and 3 s shown as yourself. Each dash is judged once, a rival before a bot; two who tackle each other in one tick both score; bots are judged where the dasher's page drew them.
- Away players take nothing and cannot be tackled. Ranked by points; the most catches feed Sherlock.
- The place: a cobbled town square at evening with stalls and a fountain; every walker wears the same grey hat, so nothing tells a player from a bot.

### Jaywalk (45 s, `run`)

- The loop wraps far enough off the board that a car's light drives in before it, so nothing pops up at the edge.
- Six lanes of looping cars from the seed (`lanesOf`), lanes driving opposite ways in turn and speeding up a third over the game (`pacedAt`), every car placed from the lanes and the clock alone (`carsAt`). Each crossing scores 1, to the far kerb and back in turn.
- A car knocks the runner back to the kerb they left, stunned 0.6 s, then safe 1 s in all; cars are judged where the runner saw them, 100 ms at most. Runners pass through each other.
- Away runners are never judged. Ranked by crossings; the most knocks feed Speed Bump.
- The place: a wet city street at night; cars, vans and buses fill exactly their hit boxes.

### Wall Ball (60 s at most, `point`)

- A polygon with a side for every player (a square for two, the other sides plain walls). Each guards a side with a paddle centred where their pointer meets it, shrinking from 17% of the side each way to 9% between 15 s and 50 s, so long rallies end (`shareAt`, from `goAt`, so every page draws the size the host judges). Every pointer is hidden.
- Balls launch from the middle at a guarded side, 1 s and 10 s after Go, then at 20 s with 4 players or more still in and 30 s with 7 or more, each announced, flying straight at 430 px/s and mirroring off plain walls as legs every page draws alike (`ballAt`).
- A ball bounces the moment it touches (the owner's word of 13 December 2026, it once rested 200 ms): every page works the bounce or the goal out at once from the paddle it sees (`seeBall`, a rival's paddle with half its reach to spare, since it is seen late), and the host judges it where the defender had it, 150 ms at most. A paddle counts as everywhere it swept in the last 100 ms (`sweepFor`), on the host and the page alike, since a fast flick once passed over the ball between two frames and missed. A wrong guess glides onto the host's word. A save speeds it 5% (820 px/s at most) and turns it toward the paddle end it hit, never flatter than 0.26 rad to the side; a goal costs one of 3 lives, and a new ball launches 1 s later toward another side. At 0 the goal is boarded up, as is an Away or gone player's. Balls pass through each other.
- Ends 1 s after one player or nobody is left, or at 60 s. Ranked by lives among those still in, then by when the others went out; the most saves feed Brick Wall.
- The place: an indoor arena with dim stands; each side is a goal with its line in its player's colour and a net behind that bulges where a ball goes in. The ball rolls, throws a shadow and squashes as it bounces, and the paddle gives a little.

### Slide Shot (8 rounds, `point`)

- Everyone aims 4 s at where their puck should stop. At the lock each aim is read where that pointer was, the lag beyond the host's waited for, 150 ms at most, and 300 ms later all pucks launch together.
- A launch is the speed that would stop the puck on its aim alone (`shotOf`); pucks bump keeping 92% of their speed, the rim 60%. The slide steps 120 times a second with plus, minus, times, divide and square roots only (`slide`), so every page slides exactly as the host and only the starts and launches travel.
- The three closest to the target inside the house score 3, 2 and 1, tied pucks sharing the higher (whole pixels, `gainsOf`). Away players shoot nothing and are never waited for.
- Ranked by points; the most bullseyes feed Bullseye.
- The place: a curling hall; pucks are curling stones in their players' colours on a painted house.

### Sketch It (9 rounds, `point`)

- One drawing a round, one line each, from six or seven for that round and harder as it goes (a zigzag, then a heart to a castle, then a snail). Every list but the first comes twice, never with the same drawing twice (`freshOf`). Each is turned up to 15 degrees either way and perhaps mirrored. The view says only which one and how it lies. The first shows 600 ms after Go.
- It shows 2 s on dotted paper and fades in 0.4 s, announced, then everyone has 8 s to redraw it. The first click by seen time puts the pen down, one 400 ms or more later lifts it for good, and the round closes once everyone present is done.
- The host keeps a spot every 16 px while the pen is down, the pen where it was seen (150 ms at most), 400 spots at most; your page draws its own ink at once. `secret` holds only your own pen's times and the view only who is done, so nobody sees a rival's drawing before the reveal. Hidden pointers.
- The percent is the worse of two: how near the ink lies to the drawing, and how much of the drawing has ink near it, full within 8 px and nothing past 70 px. So neither a dot nor a scribble over everything pays.
- The reveal shows every drawing over the faint original for 4.5 s, best first, 50 spots each at most. The percent is the points; Away is not judged.
- Ranked by points; the best single drawing feeds Old Master.
- The place: dark paper taped to an artist's desk under a lamp.

### Cave Flight (3 rounds of 16 s at most, `point`)

- Everyone flies right through the same cave, 380 px/s rising to 636. A left click flaps 80 px up in 0.26 s, the next 100 ms later at least, and every page places each flyer from their last six flaps (`heightAt`).
- The cave comes whole from the seed in the view (`caveOf`): bends, spikes and pillars round a line always left free. Its first 900 px are open, then it narrows from 500 to 300 px and the gap at a pillar from 300 to 148; every round starts harder and has its own rock (slate, earth, ice).
- A flap counts by seen time and a crash is judged 150 ms late; your own page shows your flaps and your crash at once. Flyers pass through each other, and rivals show where they were 220 to 540 ms ago. Hidden pointers.
- Whoever touches rock is out, and each rival still in scores a point for it. Rivals show 220 ms late or more while your own crash shows at once, so crashes closer than that tie the round (`togetherFor`), or the winner would read as the first to crash. Away goes out silently.
- Ranked by rivals outlasted; the most flaps feed Hummingbird.
- The place: layered rock with glowing crystals, a tone of its own each round.

### Thin Ice (3 rounds of 30 s at most, `run`, levelled)

- A frozen lake of 197 hexagons of ice inside snow banks, runners gliding at 420 px/s who never stop: the mouse only turns them, 5 rad/s at most (`steer`), starting along the bank. The ice holds for 1 s after Go.
- Stepping onto a tile cracks it, and so does every 0.8 s standing on it. It holds 2 cracks up to 4 players, 3 up to 7 and 4 from 8, then opens 0.8 s after the last.
- Right click leaps 200 px every 3 s, neither cracking nor sinking on the way. A leap into a rival shoves them 250 px and stuns them 0.6 s; a plain bump nudges about 50 px.
- Whose centre is over open water for 80 ms is out, judged where the slowest friend saw it, 100 ms at most. Away players are out at once.
- From 18 s the ice thaws from the rim inward, the middle by 28 s. Old holes freeze over between rounds.
- Each rival you outlast scores a point; the most tiles cracked through feed Ice Breaker.
- The place: a frozen lake in a winter wood with lanterns and a cabin, dark water under the broken ice.

### Beat Drop (46 to 51 s, `point`)

- Notes roll along one lane into one ring over four beats, at 120 to 130 beats a minute; click as each meets the ring, anywhere on the board. Five pads once stood there, and friends thought only the one above them was theirs.
- The song comes from the seed: a bar of drums, then three parts of eight bars (on the beat, then some off it), about 75 notes, never two within a beat. Its drums, bass and tune go out 300 ms ahead with `at`, and the party's own loop rests.
- Within 75 ms is Perfect for 2 points, within 150 ms Good for 1, doubled from 10 hits in a row. A missed note ends the run, and a click off every note ends it and costs a point, never below 0. Clicks count by seen time and misses are judged 150 ms late; Away neither misses nor scores. Hidden pointers.
- Ranked by points; the longest run, 5 at least, feeds Metronome.
- The place: a concert hall whose speakers and lights pump with the song.

### Pipe Rush (4 rounds, `point`)

- The same twisted board for everyone, announced, the first 600 ms after Go: 5 by 4, 6 by 4, 7 by 5 and 8 by 5 tiles, with 20, 25, 30 and 30 s.
- A board is built round a random way from the source to the drain, so it can always be solved, never starts solved and needs 6, 8, 10 or 12 turns at least and 8 more at most.
- A click by seen time turns a tile a quarter clockwise, on your own board at once. `secret` holds your own tiles; the view holds only the board as it started, the finish times and how many columns each player's water crossed, shown as tanks. Hidden pointers.
- The first three through score 3, 2 and 1. A round ends 150 ms after the third, once everyone is through or when time is up; the water runs 0.9 s before the cards show.
- Ranked by points; the fastest finish feeds Master Plumber.
- The place: the board is bolted to a boiler room's brick wall, the tanks are glass.

### Sheepdog (50 s, `run`, levelled)

- Every runner is a sheepdog at 900 px/s who carries nothing: the sheep move by where it stands. A sheep within 150 px flees straight away, 150 to 430 px/s the nearer the dog, several dogs adding up, eased in. Scared sheep within 130 px of each other close up and run as one herd, 40 px apart, so several go home in one push; a calm one strolls at 30 px/s, round every pen, and hardly ever goes home by itself.
- A sheep that would run into the rail or a shut pen takes the least turn that still gets somewhere, and the paddock's corners are round: held from 8 sides at 32 spots along the rail it was always over 110 px away 1.5 s later.
- A sheep whose middle enters a present player's round pen (88 px) is home for 1 point and stays there. Another trots in 1.2 s later, 8 at once plus half the players, over the rail between two neighbouring pens, each pair in turn, to the best of 12 spots away from all and as far to both, and minds no dog until it is inside.
- From 8 s one black sheep at a time is worth 3: it notices a dog from 200 px and runs up to 520 px/s, the next 4 s after it is home.
- Right click barks every 3 s: every sheep within 270 px bolts straight away at 680 px/s for 0.6 s. An Away player's pen is shut, turns sheep aside, and their dog scares nobody.
- The flock goes out 15 times a second in whole pixels, each sheep from where it was to where it is, about 3 to 4 KB/s, and every page eases it over 40 ms so a late view never jerks it. Every pen stands against the rail, evenly along it in the order of the seats (`railSpot`), which is what makes them fair: spaced by angle, the two end pens, one always the host's, won 26% and 33% of games with 8 players and the others 5 to 8%. Ranked by points; the most sheep home within 2 s of each other, 2 at least, feed Good Dog.
- The place: a farmyard paddock at first light, with a red barn, a tractor, hay bales, milk churns and a duck pond outside the rail, long shadows and mist; a collie runs under every player's shape.

### Fair Share (8 rounds, `point`)

- One treat a round lies on the paper, one of two for that round and odder each time: a pizza with a bite out or a cherry pie, a pear or a heart, a croissant or a fish, a star or a gingerbread man, a boot or a house, a guitar or a snail. The croissant and fish and the boot and house come twice running, the other one the second time. It is turned any way, perhaps mirrored, and always fits a circle 560 px across. A pin stands in it.
- Every cut runs straight through the pin and the whole treat. One click by seen time cuts towards your pointer, for good; a click within 20 px of the pin points nowhere and cuts nothing. The share is the area of the very outline that is drawn (`shareOf`), the miss how far it lies from half, in tenths of a percent.
- The pin is drawn from the seed until it stands well inside the edge, one side's share swings by 35 to 80 points as the line turns, and 5 degrees off the best way costs a percent or more (`pinOf`). A way that halves it exactly always exists (`halvingOf`).
- A round gives 7 s, announced, the first 600 ms after Go, and closes once everyone present has cut. The three closest get 3, 2 and 1, an equal miss sharing. Away is never waited for, and whoever leaves takes their cut along.
- Your page draws a dashed line through the pin and your pointer, solid in your colour from your click on, and dashed again when the host has not confirmed it 0.6 s later, so you can still click. The view says only who has cut, `secret` your own cut. Hidden pointers. The reveal (3.2 s) draws every cut with its owner's shape at the end, then a knife opens the treat along the best one, both shares on the halves and everyone's miss on the cards.
- Ranked by points; the smallest miss feeds Even Steven.
- The place: a baker's floured table seen from above, a lamp over the paper in the middle and an oven glowing down one side.

### Food Fight (45 s, `run`, its own lag rule)

- Runners move at 560 px/s and never dash or bump: right click throws a pie every 0.9 s the way its runner last moved (over its last 5 px, toward the middle before the first step), stunned or not, at 1050 px/s from the runner's edge, 680 px at most. Where it ends against a table is settled at the throw, so a pie in the view is one entry that never changes. Your own page shows dots to where your pie would end, gold past 450 px.
- 6 or 8 tables of 250 by 80 px, either way round, solid for runners and pies, each with its twin across the middle so both halves are alike: 120 px from each other, 90 px from the walls and every start spot. A pie is thin enough (12 px) to skim along the table its thrower leans on.
- Lag: a throw counts from when its thrower clicked, their lag beyond the host's earlier, 100 ms at most. A pie hits the first rival whose middle comes within 34 px, swept between ticks and judged where that rival saw it, their lag beyond the host's ago, 100 ms at most. Your own pie leaves your hand and a pie splashes on you before the host answers.
- A hit is 1 point, 2 once the pie flew 450 px. The victim is stunned 0.7 s and safe under a shield until 2 s after the hit; a pie that meets someone safe splats for nothing.
- A cream cake is served after 6 s and then every 9 s, unless one still stands there, on the best of 8 free spots far from whoever leads. The first to touch it by their own clock carries it over their head, and their next throw is the cake: everyone but its thrower within 130 px of where it lands or hits takes a pie, 1 point each, tables or not.
- Away players neither hit nor get hit. Ranked by points; the most pies taken, 3 at least, feed Pie Magnet.
- The place: a school canteen at lunch, a dim chequered floor under window light, tables laid with trays, and along the kitchen wall the serving counter with steaming pans, a notice board, a vending machine and swing doors. Splats lie in their thrower's colour for 8 s, and a victim wears cream for 2 s.

### Fruit Slice (65 s, `point`)

- 30 waves fly up from below the board and fall back, the same for everyone: 2 or 3 at a time at first and 7 or 8 at the end, a flight taking 2.35 s and then 1.75 s (`flightsOf`). Each has its launch, top and landing from the seed and its place from the clock alone, and the view holds only what is up or leaves within 150 ms.
- A pointer moving 600 px/s or more slices every fruit it passes through, each once, for 1 point, no click needed, and everyone slices their own copy. From the third in one swipe, each within 250 ms of the last, every fruit counts 2.
- From 6 s on about one in six is a bomb: slicing one costs 3 points, never below 0, and blunts your blade for 1 s. Every fruit flies 700 ms at least clear of every bomb. A small golden fruit crosses quickly about every 10 s and pays 5.
- Each pointer is followed from report to report and compared with the fruit where its player saw it, 150 ms at most, both as they moved meanwhile, so a quick swipe never jumps over one. The host gives a fruit 8 px and 100 px/s to spare, so what your page cut counts, and a bomb nothing: there the last two steps together must be quick enough too, since one step alone can measure 25% too fast.
- Your page splits a fruit the moment your blade crosses it and makes it whole again when the host has not confirmed it 0.5 s later. `by` holds a bit for each slot that cut it; a watcher sees it split once anyone did. Hidden pointers, yours the blade.
- Ranked by points; the most fruit in one swipe, 3 at least, feeds One Clean Swipe.
- The place: a bamboo garden at dusk, a red gate standing in the water before the low sun, paper lanterns swaying at the edges.

### Golden Goal (3 halves of 16 s, `run`, levelled)

- Every half draws two fresh teams from everyone present, as even as the count allows (`drawTeams`): with three everyone is alone once, with four everyone plays with everyone. With an odd count the smaller team's own goal shrinks by the ratio of the sizes, and whoever was in the smaller team least is in it next. Blue guards the left goal, Amber the right, a disc in the team's colour under every runner, Amber's edge broken, and that disc (28 px) is what touches the ball.
- Runners move as usual and may step 28 px over the lines, so they always get behind the ball. Rivals bump and a dash shoves a rival at 1400 px/s, teammates pass through each other. Names are off while the ball rolls, since they would hide it.
- The ball (radius 24) loses 63% of its speed a second and a side gives back 80%. A touch kicks it along the line between you, 30% faster than you run and leaning the way you go, a dash shoots at 1750 px/s, and it springs off someone standing still at 30%. All who touch it kick at once, so no team comes first, and a ball squeezed between two or against a line pops out by the nearest free way. The corners are cut off at 45 degrees, so it never sticks.
- The view holds one leg of the ball (from, speed, when) that changes only on a touch, every bounce after it worked out alike on every page (`ballAt`). The host rolls the ball as late as the levelled runners, so a block counts where its player saw it. Your own page kicks at once (`seeBall`), draws the ball as late as the rival beside it, so their kicks show as they touch it, and glides out what is left of a wrong guess.
- A goal, all of the ball over the line, pays everyone in the team 1 and the last of them to touch it 1 more; in the last 5 s of a half goals are golden and count double, on the scoreboard too. A new ball drops on the spot 1.5 s later, announced, and nobody is moved. A half's result shows 1.5 s, then new teams stand on an arc equally far from the ball for 3 2 1 Go.
- Away players are left out of every draw, the first too. Ranked by points. Golden Boot: the most goals scored yourself.
- The place: a village pitch at night under four floodlights, mown stripes and white lines exactly where the ball bounces, nets that bulge at a goal, dugouts, flower beds with flags in the corners, villagers behind a low fence who swing their team's scarves higher after a goal, and houses with lit windows beyond.

### Hoops (45 s, `point`)

- Everyone throws at one hoop from the same list of spots (`spotsOf`, x 240 to 1250, each 160 px at least from the one before). A basket sends you on to the next, and so do three misses, so nobody is stuck at a hard one; the balls left there lie under your feet.
- The ball leaves toward the pointer at 2.4 times its distance a second, 2000 px/s at most, and falls at 1500 px/s². Dots show the first 0.5 s of the arc on your own page and a faint cross where you aimed your last miss from there. One ball at a time: the next is ready 0.2 s after a basket, or once the last has hit the floor or left the board, 0.6 s after the throw at the earliest.
- A throw's whole flight is worked out the moment it leaves, 120 steps a second in sums and a square root alone (`flightOf`), so the view holds only where from, how fast and when, and every page draws the same ball, bounces and basket. It bounces off the ring's two edges and the backboard and never goes up through the net. A basket drops through the ring from above and pays 2 as it does, or 3 from behind the three point line (x under 700).
- In the last 15 s the hoop slides 90 px up and down every 5 s, its height from the clock alone (`ringAt`), and a notice tells whoever plays.
- A click counts at the moment it was seen, up to 40 ms before a ball is ready too, since a page's clock may run that little ahead. Your own ball leaves at your click (`yourThrow`), and the few ms the host's time differs are made up on its way. Throws seen before 45 s count, so the game ends once the last ball is down, up to about 4 s later.
- Every pointer is hidden. Rivals stand faint behind you on a spot you share, each ball with its thrower's shape on it, yours full. Away players throw nothing and nobody waits for them. Ranked by points. Nothing but Net: the most baskets touching neither ring nor board, 2 at least.
- The place: a street court at dusk: a brick wall with a painted ball rising as a sun over hills and a cat on top, a chain link fence, roofs with water towers whose windows light up one by one, a street lamp that flickers on after Go, hopscotch, a 3 and a 2 in chalk on the asphalt, the three point line and the key painted, a radio by the fence, and a net that bulges and swings as a ball drops through.

### Short Fuse (60 s at most, `run`)

- A grid of 11 rows of 82 px cells, 13 columns up to 3 players, 17 up to 6 and 21 from 7. Steel pillars stand where column and row are both odd, wide enough (43 px) that nobody finds a nook no blast reaches. Each of the three halls has its own uneven plan (`planOf`): nearly a third of the pillars are missing, and racks join a few of the others. Crates, drums and sacks fill 62% of the rest from the seed, never a start, two cells each way from it or a corner to hide behind, so a first bomb can always be escaped. Starts lie as far apart as the count allows.
- Runners move at 430 px/s through each other. Right click drops a bomb on the middle of your cell, none where one lies (`dash` with factor 1, a signal only), ready again after 0.7 s with 2 or 3 players, 1.3 s up to 6 and 1.8 s from 7. It goes off 2 s after its dropper dropped it, the lag beyond the host's taken off, 100 ms at most.
- A bomb is solid (30 px): whoever dropped it, or stood within a cell of it then, walks off it once (`on`, 300 ms at least for the lag), and nobody walks through it after.
- A blast reaches 2 cells each way and one more every 10 s, stops before a pillar and breaks the first crate it meets; a bomb it reaches follows 150 ms later. Every page works blasts, chains and opened walls out itself from the crates and bombs in the view (`fieldAt`), so nothing waits for the host. Cells about to burn are never marked.
- Flames burn 0.35 s. A middle in a burning cell costs one of 3 lives, stuns 0.4 s and gives 2 s under a shield, judged where that runner saw it, 100 ms at most; a marker beside `-1 Life` shows whose bomb it was. At 0 a runner is out from the blast's own moment, so one blast gives one place.
- Ends 1 s after one player or nobody is left, or at 60 s, when every fuse left goes cold. Ranked by lives among those still in, then by rivals caught, the others by how long they lasted. Away players are never judged or waited for. Backfire: the most times caught by your own bomb, 1 at least.
- The place: a dockside warehouse at night, its crates stencilled and roped, containers, a forklift and sacks along the walls, and a big door open on moonlit water, where a crate hangs from the hoist and a boat rocks at its rope.

### Chain Reaction (5 rounds of 8 s at most, `point`)

- 34 paper lanterns plus two a player drift over the night sky at 50 to 120 px/s, turning back at its edges, each placed from its start, its drift and the clock alone (`lanternAt`). They rise from the water for 700 ms, announced, and then the sky is open.
- Everyone has one click a round, by seen time: it lights a firework there, held inside the sky, that opens to 104 px in 350 ms, holds 900 ms and fades 250 ms, catching nothing as it fades. A lantern it touches goes up as another one in the same player's colour, and so on.
- Each lantern pays a point to whoever's chain reached it first, the nearer of two in one 20 ms step. `burn` works a round out from the lanterns and the clicks alone in plain arithmetic, so the view holds only those and every page burns the same fire, yours from your own click on. A click that arrives late burns the round afresh, so lag never costs a lantern.
- A round ends once nothing burns and everyone present has clicked, no lantern is left or the time is up (150 ms past it), then shows every chain as a constellation with its card (`7 Lanterns`), longest first, for 2 s. Away players are never waited for.
- Hidden pointers; yours wears a ring as wide as a firework opens until you click, the lanterns inside it a little larger.
- Ranked by lanterns; the longest chain, 3 at least, feeds Pyromaniac.
- The place: a harbour town under the stars, with lamps along its bridge, boats at anchor and a lighthouse turning. Fireworks bloom in their player's colour with sparks in their shape, shine on the water and leave smoke.

### Glass Bridge (3 rounds of 25 s at most, `run`, levelled)

- 8 steps of glass cross a canyon between two cliffs, each a column of panes 134 px long (2 for two players, 3 up to four, 4 from five), with a steel beam between steps that always holds and rails along both sides. Runners move at 430 px/s and start on the left cliff.
- One pane a step holds, drawn by the seed and never in the view before it is found. A middle on a pane for 80 ms settles it, so a clipped corner is forgiven: the good one lights green and scores a point for whoever was first, a bad one shatters under everyone on it, and its hole stays open.
- A fall takes 1 s: the runner is snapped home at once, frozen and hidden, while the game draws it tumbling into the clouds, then it stands on its own spot on the left cliff.
- Bumps, but a dash shoves 250 px here (`bridgeShove`), onto glass nobody dared to try, and a plain touch nudges about 50 px, so the narrow way stays walkable.
- The first three across score 3, 2 and 1 and walk to their own stone (`holds`). A bridge closes 1 s after the third or once everyone present is across; its result shows 1.5 s, then the next comes in step by step under a count of 3.
- Ranked by points, and going first pays as well as waiting (bots of either kind score alike). Away players are never judged or waited for. Guinea Pig: the most falls, 2 at least.
- The place: a canyon above a sea of clouds at sunset, seen from above, clouds drifting and birds gliding under the glass; a tent on the near cliff, a campfire and a lit house on the far one.

### Order Up (45 s, `point`)

- Everyone gets the same run of orders from the seed, 3 fillings at first and one more every second order up to 7, each with a patty and about half of them with the same one twice running. The first shows 600 ms after Go and starts the 45 s, the next always hangs small beside it.
- Eight trays stand along the counter. Click the fillings from the bottom up as your ticket shows, the next one marked and the done ones faded. Each right one scores a point as it lands, the burger you are still on included: everyone stacks the same orders, so paying whole burgers alone would tie most players. A burger without a wrong tray pays a tip on top: 1, then 2, then 3 for every perfect one in a row, coins that hop into a jar by your plate, and a wrong tray starts that over. The last closes the bun and serves it, and the next order is up at once.
- A wrong tray lands nothing and stops your hands for 0.8 s; a click beside the trays is nothing. After every third burger the trays slide to new places over 250 ms, a click meanwhile counting for nothing. Where to comes from the seed and how many you served, so everyone meets the same.
- Clicks count by seen time, up to 150 ms past the end when made before it. `pressed` judges a click alike on the host and on your page, so your burger grows at your click. `secret` holds only your own orders and trays, none while you watch, the view only what lies on each plate. Hidden pointers.
- Everyone else's burger grows on the pass with how many they served; who watches sees the leader's on the big plate.
- Ranked by points; the longest streak without a wrong tray, 10 at least, feeds Employee of the Month.
- The place: a diner on a rainy night, with a neon sign, a smoking grill, stools along the window and your orders hanging from a rail over the steel counter.

### Head Count (4 rounds, `point`)

- A garden with five paths, and ducks, frogs and mice walking along them, some in hats. `Count the Ducks` shows 1.4 s, then 10 to 25 of them cross in 6.5 s, more and quicker each round, and everyone has 6 s to pick a number from 1 to 20. Every animal is asked for once, in an order from the seed, and the last round asks for hats.
- The seed sets each one's kind, hat, path and start, its place comes from the clock alone (`placeOf`), and two on one path are 150 px apart at least while the paths never cross, so nobody is ever hidden. All are off the board when the numbers show.
- An exact count pays 5, one less for each one off. A pick can be changed until the round ends, 1.2 s after everyone present has one or 150 ms past the 6 s, so nobody needs to be quick and lag costs nothing. The view says only who picked, `secret` your own pick, until the reveal (3.5 s) puts every picker under their number.
- Ranked by points; the most exact counts, 2 at least, feed Bean Counter. Hidden pointers. A modified client can count the view's list, the same limit as aiming.

## Treasure Trail

2 to 10 players: Cursor Party's whole party with a board between the mini games and treasures for the win (`partyOf` with `board`).

- Three boards, picked in the lobby under the Length with a picture of the one picked (`wwwroot/Guide/<board>.webp`, drawn by `Tests/guide.mjs`): Pirate Cove (77 spaces, the default), Frost Peak (75) and Lost Temple (69).
- Every board is a net of roads, never one long road: a junction for every 6 spaces at least and 5 plain spaces in a row at most, so most rolls pass a fork or two. A board never changes and every page knows it (`boards`), so only its id travels. Spaces drop about 100 px apart (closer read as too many dots to the owner) along trails between junctions, each with 2 to 4 ways out. The start is the end of a lane of 3 steps onto the net (`lane`), one way only (`exits`), where nobody can be hurt, hunted or hurt others (`isSafe`). Ground a board lists in `fills` is land, and `scraps` is land for looks alone.
- No board mirrors itself (the owner's word, 12 December 2026: `way too symmetric`): flipped or turned round, under half its spaces land on another. Each has its own outline, a dense corner, an open one, and a short cut against a long way round. Pirate Cove is a mainland town with a long beach to a cape, the short way over islets past the ghost's lair. Frost Peak is a ring round a frozen lake with a crossing over the ice, the village in the east. Lost Temple is a swamp on plank ways in the west, the dense ruins in the middle and a loop round a sunken court in the east.
- Each map is drawn the same every time (`TreasureScenery.ts`): its ground, shores, trees and rocks from a fixed seed, and its own `landmarks` (a kraken, a ship in the ice, flamingos, a totem), trees and rocks keeping clear of them (`clearings`). Roads, rails, rivers and buildings for looks fill the loops and run off the map. Only a trail has pale dots under round spaces, so nothing else reads as a way to walk. Moving things are few and slow, and lie under the spaces.
- Special spaces come fresh from the seed (`kindsOf`), each told apart by its picture as well as its colour: a gift for every 8 spaces (a random item), a lucky star for every 12 (3 stars to whoever stops on it) a Roll Again for every 12 (one more whole go, once a turn) and a healing one for every 24 (2 hearts), each 2 steps at least from each other, the start, the lair and the portals (`kindClear`). Fixed on each board: its portal pair, carrying a pawn to the twin, the start and the ghost's lair.
- Gems: two more on the board than players, ten at most (`gemsFor`; one a player left too many empty handed). Each lands on a free plain space 3 steps at least from every pawn and gem (as far as any space is when none is that far), the farthest from the leader's pawn of 6 tries (`dropGem`), and falls down a beam of light with a ring and sparks (`drawGemFall`). None lies on a fork: the pawn waits there for a direction, which read as stopping for the gem.
- After every mini game's results the board shows, and everyone has one go, one player at a time, in the order they placed. Tied players take turns (`lastOrder`): whoever went later on the last board goes first, the first time in an order the seed draws, after a friend went last in 7 of 9 ties by chance on 15 December 2026. A go is a `Go` with its `stage`:
  - `roll`: 10 s (`rollFor`) to click anywhere, or 20 s (`itemRollFor`) with an item to play or buy, else it rolls by itself. The host draws 1 to 6 from the party's seed and one large die tumbles 1.3 s (`tumbleFor`) on open ground (`die`) on every page, lands on its corner with the number on its top face, then glides up beside the words.
  - `shop`: 15 s (`chooseFor`) over 4 items, the same for everyone that round (`shop`), each for its price in stars (`prices`). One a go, usable at once, and a click on the map leaves. Stars are the money and a tie breaker, treasures the win (the owner's word of 15 December 2026).
  - `choose`: 15 s (`chooseFor`) to answer the item just played, a number or a rival; unanswered, the item stays in the bag and the die rolls.
  - `pick`: 15 s (`planFor`) to pick a direction wherever the road splits, the owner's word of 13 December 2026, so a big roll is never wasted. An arrow stands on every way but the one walked in by (`waysFrom`), light blue for whose go it is and white for the rest; a click counts on an arrow or any space of that way up to the next fork, within 46 px (`wayAt`), and the way under that player's pointer is drawn as a lit road running forward with a flag wherever the steps left could end (`endsOf`). With one way only the pawn walks on by itself. Time out picks this fork and every one after by `bestWay`: the most gems on the way, then an end on something good, then the nearest gem, 12 steps ahead at most (`lookAhead`).
  - `walk`: the pawn walks 320 ms a step to the next fork, where `pick` comes again with the steps left, or to its last step (one `Move` a walk). Every gem walked over is taken in passing (`Take`) and the walk goes on, never stopping for one; gifts, stars, Roll Again, healing, traps, mines and portals only count where the last step ends, and a magnet pulls from there. The next player's go begins 1 s after the pawn stands.
- Hearts (the owner's ask of 15 December 2026): everyone has 5 (`heartsMost`), shown over their pill. At 0 a pawn wakes at the start with 5 again and everything it held, nothing more lost (`harm`).
- Items (`TreasureItems.ts` says and draws them, `TreasureTurn.ts` plays them): a gift space holds one, whoever wins a mini game gets one as the board opens, and the shop sells them. Cheap ones come up more often (`chanceOf`). A bag holds 3 at most, never two alike; a full one takes 3 stars from a gift instead. Cards under the top bar show the bag of whose go it is, and a click on one plays it before the roll, one a go. A card that would do nothing is faint and says why (`idleOf`). Five colours say what one is for:
  - Blue, to move: Double and Triple Dice walk the sum of two or three, Lucky Die the number you pick, Speed Boots 3 steps more; Encore gives another go, Balloon flies to 3 steps from the gem farthest away, Swap trades places with a rival.
  - Amber, to gather: Star Trail pays a star a step (never sold, it would pay for itself), Golden Touch counts gems double, Magnet pulls in the nearest gem within 3 steps of the landing, Treasure Map drops a new gem about 3 steps away.
  - Green, to stay safe: Shield blocks the next weapon, thief, trap, mine or ghost; Mirror sends the next weapon back and leaves a thief with nothing; First Aid gives 3 hearts.
  - Red, to hurt: Trap (3 stars) and Mine (2 hearts) lie on your own plain space for the next rival to stop there; Slingshot takes 1 heart within 6 steps, Rocket 2 from anyone, Bomb 2 from everyone within 3 steps, Thunderstorm 1 from every rival.
  - Purple, to rob: Hourglass halves a rival's next roll; Pickpocket takes an item and Star Grab 5 stars (never sold) within 5 steps, Gem Thief a treasure within 4, the dearest at 15 stars.
  - One thrown is a `Blow`: it flies 0.8 s (`flightFor`), shows what it did 0.9 s (`struckFor`), and only then the roll opens.
- Everything explains itself: the mouse over any space, gem, trap, item, pawn, score pill, the ghost or the chip under the title shows what it does, on every page and whoever's go it is (`tipOf`), and the first round says so.
- Nothing on a map punishes, the owner's word of 14 December 2026 (`it should be something encouraging, everywhere`): no space, event or weather takes anything, only the ghost and rivals do. Every third round (`eventEvery`) the map is kind to everyone, shown one round ahead by a banner, a chip under the title and marks on the board: Pirate Cove's Gold Rain has the ship fire gold onto 10 plain spaces, 2 stars to whoever walks over each; Frost Peak's Northern Lights double every roll of that round; Lost Temple's Idol's Gift hands everyone an item, or 3 stars with a full bag.
- Final Rush: in the last 2 rounds a gem counts as 2 treasures and the ghost goes 5 steps (`rushing`), said by a banner.
- The day turns to evening from the first round to the last, lamps and windows coming on past half way, with cloud shadows over the cove, mist and leaves over the temple and snow on the peak.
- Only whose go it is has a pointer on the board (`control`), and everyone sees it. Nobody else's click counts, and one counts by when it was seen, so the host waits 150 ms more for clicks on their way (`pickGrace`).
- Nobody stalls a turn: someone Away, or back but still watching, is rolled for at once and walks by `bestWay` 0.8 s after the number landed (`readFor`), and a leaver's go passes on at once, their pawn staying put and taking nothing.
- Every pawn wears its name under it (`drawNames`, the owner's word of 13 December 2026), yours a light blue `You` with a soft light under the pawn; a crowd on one space names three, you and whose go it is first, then counts the rest, and a name that would cover another goes above or beside. The pointer of whose go it is shows no name.
- A pawn is a token in its player's colours that hops a step at a time, squashing with a puff of dust as it lands. A gem taken flies to its player's pill, whose count goes up as it arrives; small badges on a pill show the items that player holds.
- The bar at the top says whose go it is and what is waited for or just happened, shows the number rolled, and names who comes next with everyone after. The pawn on its go stands on top in a ring, its name and the steps it has left over it (`You, 4 Left`).
- The better placed gets to a gem first; a new gem lands off the path being walked and shows while the board holds fewer than its count, so a fallen treasure taken is not replaced.
- A go takes about 12 s with bots, up to 14 with people: a board is about 26 s with 2 players and 100 s with 10. The owner asked for more time and slower pawns on 15 December 2026.
- The ghost sleeps in its lair until someone holds 2 treasures (`ghostWakes`). From then, after the last pawn, it drifts 3 steps a turn toward the leader (most treasures, then stars, then the nearest), marked until the catch lands. Reaching them takes a treasure, which falls far away for anyone to take; the ghost then goes home and sleeps a turn (`restsUntil`).
- The board rests 2 s after the last thing moved, then the next choice, or the podium.
- Most treasures wins: the standings, the podium and the party awards that read the standings (Comeback, Wooden Spoon, Photo Finish) rank by treasures, then stars. The podium reads `3 Treasures` with `11 Stars` under it, and the pills show treasures outside the mini games and their results.
- A late joiner's pawn goes on the start as they begin to play. A leaver's pawn leaves the board and their count stays; the same install back keeps both, and someone new in the seat starts with neither.
- The view holds the whole board state, nothing in it secret: the board's id, its special spaces, pawns, gems, treasures held, bags, shields, mirrors, hearts, traps, mines, the shop, the gold lying about, the ghost, the event and the turn, about 1 to 4 KB, 11 at most with 10 players.
