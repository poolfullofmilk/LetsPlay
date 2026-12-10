# LetsPlay, History

Every dated round, newest first: the owner's asks and picks, what replaced what, what was measured, and what was tried and dropped. The other files in `Docs` hold the rules and the checks as they are now; this one keeps the reasons and numbers behind them, so search it for a name or a number rather than reading it whole. A new round adds its own day at the top.

## 10 December 2026

The round ran from the evening of 9 December 2026 into the 10th, on the gaming PC, its tests on the right, vertical screen.

### The Owner's Asks And Picks

- Ten new mini games, some bigger with a 3D feel like Pummel Party's and some plain 2D, none like another game; King Of The Hill and Steady Hand both hold a zone, tolerated, never a third. Tower Stack, Spin Jump, Slalom, Lone Wolf, Pair Up, Lap Dash, Blend In, Jaywalk, Wall Ball and Slide Shot came, 32 in all.
- More boards to pick before the start with a clean picture of each, and the board itself "very boring": a true map, way bigger, trap and award spaces like Pummel Party's but original, fun and challenging. Three maps came, Pirate Cove, Frost Peak and Lost Temple, with lucky spaces, snares, portals, gems dropped away from the leader and a ghost hunting them.
- A mode of mini games alone, which Cursor Party already is, and a length of every mini game; the owner's pick was 8, 16 and 32 games (the work had 6, 12 and 32 until then).
- The maps "can look a bit better", "a bit bigger", "more detail too, unique ones": brighter ground, every map its own landmarks, some moving.
- Cup Shuffle "a bit too easy": a cup more each round, longer and quicker shuffles, two swaps at once in the last two rounds.
- "A bit of shadow or background" for the ready screen's explanation and its Ready cards: a glass panel under the panel shadow, then "too wide now, just a slight shadow": both under the slight one.
- The maps again: "a bit more roads, not 1 long road with 10 steps and nowhere to go", then "a tiny bit less dots and they're perfect".
- Publish as v1.0.7, the demo remade "properly", and the relay's `Latest` raised and deployed. The lighter parts ran on Opus 5.5 at max effort after the planning, the owner's word.

### What Changed

- The contract: `StartOptions` carries the `length` and `map` the host picked, a module lists its `lengths` and `maps` as `Choice`s, a mini game may hand each player a `secret`, and `DrawPage.clickedAt` tells a game when your page last clicked. The lobby's Length is an id and the Board came, so `protocol` went to 7.
- The lobby: Length lists Short, Long and Marathon with what each means, and Treasure Trail adds a Board select with the board's picture under it.
- Treasure Trail rewritten: everyone rolls at once and picks a secret end in 7 s, pawns move in placement order, lucky spaces pay 3 stars, snares cost a move, portals carry a pawn, the ghost wakes at 2 treasures; `TreasureMap.ts` holds the rules and boards, `TreasureScenery.ts` the drawing.
- The ten mini games, their awards (Architect, Spring Heels, Clean Run, Mind Reader, Card Shark, Road Hog, Sherlock, Speed Bump, Brick Wall, Bullseye), guide lines and pictures.
- Awards shown: 6, 8 in a Long party of 16 and 12 in a Marathon.
- The demo remade, "properly" in the owner's word: Treasure Trail on Pirate Cove with its board between the mini games, the lobby's new look and board picture, the podium and the awards, 536 frames over 51 s in 4.0 MB (v1.0.4's showed Who's Driving in 3.0 MB). A first cut ran 71 s in 6.9 MB, so most mini games show only their first seconds and every other board turn only its moves.

### Settled In The Work

- Party lengths, 3 seeds each of 2 to 10 players: Cursor Party ran 6.8 to 10.3 minutes Short (median 7.5), 14.7 to 17.6 Long (15.9) and 32.2 to 33.8 as a Marathon (33.2); Treasure Trail 8.4 to 10.8 (9.8), 17.6 to 21.4 (19.3) and 36.1 to 41.3 (39.0). The lobby says about 8, 16 and 33 minutes, and 10, 19 and 39.
- The first three maps were rings with a few bridges: 57 to 59 spaces, 6 to 9 junctions, up to 11 plain spaces in a row and 2.9 to 3.8 ends a roll on average. The road nets that replaced them have 85, 81 and 74 spaces, 15 to 20 junctions, 3 to 5 plain spaces in a row and 4.3 to 5.3 ends a roll. At 92 px apart they had 99, 88 and 90 spaces, too many dots to the owner; 100 px gives the counts above, the gaps 83 to 116 px.
- Bot games on the road nets, 40 seeds each: a Short game took 4.9 to 5.9 gems with 2 players (the winner 2.5 to 2.9) and 24 to 27 with 10 (the winner 4.1 to 4.3), a Long one 11 to 12 (5.2 to 5.8) and 58 to 63 (8.3 to 8.7). First place was tied in 23 to 57% of games, so stars break most ties. A board turn took 5.6 s with 2 players and 13.3 with 10.
- Gems and the ghost were tuned from bot games on the first maps: two more gems than players, ten at most (one a player left too many players empty handed), and the ghost wakes at 2 treasures.
- Spin Jump's third bar was low at first, and a low, a high and a low bar close together could not be passed: it is high now, so one jump a lap always fits.
- Wall Ball's paddles shrink between 15 s and 50 s from 17% of a side to 9%, so long rallies end; the end check's bots aim with the shrunk paddle.
- Blurbs over 34 letters fail a check: Pair Up, Spin Jump and Blend In were shortened.

### Found On The Way, Fixed

- A headless Edge that `guide.mjs` left running, 164 processes by the end, held DevTools port 9409, so the ten copy test's ninth copy answered as Edge's sync page. `guide.mjs` now closes its Edge (`Browser.close`) and takes ports from 9500.
- The guide's host bot started a runner game at the middle of the board, the host being sent no view; it now starts at its runner's spot, read from a friend's view, and a `circuit` lets the bots lap Lap Dash and cross Jaywalk.
- Jaywalk's wheels peeked out under the cars and read as clutter: gone. Lap Dash's outer kerb was rounded against square walls: square now. Wall Ball's player tags sat on the arena's edge: 30 px out now.
- Ten copies, run for the first time: the gaming PC's LetsRelay checkout still had an old hand edit (`Guests` 7, `Latest` 1.0.3), so 7 friends got in; it was discarded and pulled, as `Docs/Release.md` says. Then the relay's cap of 20 connections an address let only 2 in, every copy coming from one address, so LetsRelay got a `Limits:PerAddress` setting, 20 unless set, and the local relay runs with 40. A run straight after another hears `Too many tries`, the relay taking 10 joins a minute from one address. With 9 friends `party.mjs` read the host's dots 0.5 s after the first moves and saw 6 of 9; it now moves until all show.
- A review by eight agents, four reading the change by area and four trying to refute each finding, confirmed 18 of 23 findings, 15 issues once the ones two reviewers found are counted once. Treasure Trail: a leaver's pawn still walked and took gems; someone new in a freed seat inherited the leaver's die, snare, results row and award stats (also in Cursor Party); every ghost catch added a gem for good, 16 on a 10 player board by a Marathon's end; a friend's pick made in the last moments was lost at the deadline; the ghost showed asleep and lost its red ring for the whole catch turn; the end highlighted and the end picked could differ; the party awards ranked by stars while the podium ranked by treasures. Elsewhere: an Away player's fade replaced a game's hidden mark, showing Blend In's player and Lone Wolf's pointer; Tower Stack's held block and Spin Jump's drawn jump sat 32 ms off the host's judging (`clickedAt` now records the moment the host judges, two frames back); Spin Jump's passes in the last 0.2 s were never judged; Lap Dash's boost lasted a friend's lag less on their page, and its island kept showing a leader who had left; and the tick's glide cap held every friend to 84 ms beyond the host where the rules say 100. All fixed, each with a check. Refuted as written rules: Wall Ball ending on a brief Away, Slalom's streak across Away gates, Pair Up's first arrival for a contested card, Spin Jump's Away player kept in; the dots still carrying hidden pointers is now written down as Cup Shuffle's limit.
- Open: in one ten copy run Hana's link came up (`Linked The Host Direct Over UDP`) but the host's page never seated her, logged nothing, and after 40 s she heard `Could not connect`; the other eight were seated within 1.5 s. The two later full runs seated all nine. `Party.ts`'s seating did not change this round.
### Checked

- The build with no warning, `npm run check` clean and `npm test` 704 of 704: 21 shared, 156 for Cursor Party, 474 for the twenty six newer mini games and 33 for Treasure Trail, with the engine's 20 (493 before). No `any` and no `@ts-` comment. `dotnet format` analyzers and style on the three projects and CSharpier change nothing, and every comment added this round is ten words at most (237 shortened by three agents, checked line by line to have changed no code).
- `dotnet run Tests/Party.cs` 21 of 21 against the pulled relay, once no other relay held port 5181.
- The copies on the right screen with the local relay, four copies: `party.mjs` 10 of 10 with Cursor Party and with Treasure Trail, `rejoin.mjs` 11 of 11, before and after the review's fixes. Ten copies: 10 of 10 with Cursor Party and with Treasure Trail, dots at 60 a second and 61 minimised, every friend linked direct at 0 to 5 ms.
- The lobby and the Games Guide in a copy at 1536 by 864: the Length list reads `8 Games, About 10m`, the Board list `85 Spaces` and the like with the board's picture under it, and all 34 games' lines fit their dialog.
- A 38 moment soak of the ten new games on the real board at 2 to 10 players in headless Edge threw nothing, and every new screen was looked at.

## 9 December 2026

### The Owner's Asks And Picks

- The owner played v1.0.5 with friends and came back with 22 asks: clearer scores, a ready click before each mini game, fairer and steadier play (the host too), shape and colour picked apart, changes to nine mini games, more music, softer shadows, Who's Driving removed, cleaner docs, LetsClip's way of writing times and a board game with a treasure. A plan with a list to choose from was written on the work laptop first, nothing built.
- Every pick took its first option: Treasure Trail as a second game, a mini game's places giving only the order of the rolls; Light Trails remade; Stars for the party's score; Go by every page's clock with the contact games levelled; the new awards; a click anywhere on the board to be ready; one tight maze grid; wider, fainter shadows; the look picker in two groups of five; `180ms`; these docs in LetsClip's layout; See and Says in Color Call; Who's Driving's parts of the engine removed, secrets kept. Labels keep every word capitalised (`King Of The Hill`).
- Maze Race's doors, the owner's pick during the work (`Farthest of all rows`): the plan put each door on the farthest of 3 random rows, which left a tenth of the ways under 4,422 px over 200 seeds. On the farthest of all rows a tenth run under 5,244 px, the median 6,480, from 4,068 to 9,786 px, a maze built in 3.1 ms.
- Shadows: a sheet of options A, B and C on the board, the results panel and the lobby went to the owner. A screenshot's panel looked almost blended with the background to the owner (`The end result MudPaper could use a bit more shadow`), so a strip of the app's panels followed: the old `0 0 40px` at 40%, D `0 0 48px` at 34% and A `0 0 72px` at 26%. The owner's `Go with the A design` set A on the canvas and in the app; D is one line in `AppTheme.PanelShadow` if the panels want more.

### What The Plan Measured First

- Light Trails' cells never had a hole: 200,000 random sweeps were all joined edge to edge. What read as gaps were a runner crossing another's trail within 150 ms of its mark and living (135 px behind every runner, 270 px behind a dasher, kept for lag), and a one cell staircase whose notches a 32 px runner tucked into.
- The old maze: ways of 2,488 to 6,736 px, median 4,488, with 60 to 79 walls, 3.0 to 3.9 KB in the view. A stand-in of 21 by 12 cells of 78 px with each door on the farthest of 3 random rows gave a median way 45% longer (7,332 against 5,040 px) and a tenth under 5,538 against 3,584.
- A dash could do nothing: `Runner.bump` skipped a pair for 250 ms after any plain bump (`bumpPause`), so a dash into someone you were already rubbing against was swallowed, all the time on a crowded hill.
- A board of 24 spaces gave 7 to 18 gems a Short game and 15 to 36 a Long one, the winner holding 2 to 4 and 5 to 7, first place tied in 30 to 54% of games, so stars break a tie.

### What Changed

- Who's Driving went, at the owner's ask: the game, its 4 boards and their route seconds, its 102 checks, its picture and guide entry, the `drive` control, the shared cursor, mud zones and `whosDriving` in the copies tests. Secrets stay for a later game. Its rules as they were are below. `protocol` went to 6.
- Shape and colour are claimed apart, 10 of each (`look` carries `shape` and `colour`), the picker in two groups of five inside 320 px.
- Times read as LetsClip writes them everywhere (`45s`, `1m30s`, `0.3s`, `180ms`); a count keeps its small word (`1 of 8`).
- One board for every game: a dash shoves each rival once, its whole path counting, with a streak behind it, `hit` and `bump`; every hit bursts an amber ring, and your own flashes the rim red; Go by every page's own clock; eight contact games judged on level ground, 100 ms at most; finish times with lag taken off; a paint bucket to the nearest runner; pointers kept out of walls (`keepOut`, Quick Draw's lamp).
- Seven music loops from one table where there was one, and sounds of two to four notes, new ones for dash, bump, ready, award, roll and gem.
- The party: a ready screen before every mini game, a results table saying what each player did, Stars for the party's score, and nine party awards shown one by one beside the mini games' own, each with two funny lines.
- The mini games: Maze Race tight and long with 4 to 6 bars; Meteor Shower a fifth busier, more aimed, its hits clearer; Light Trails remade (always moving at 480 px/s, turns of 8 rad/s, 20 px cells and a 20 px brush, the wall puts you out, a point for each rival outlasted); Musical Chairs' chairs anywhere; Color Call's See and Says; Steady Hand quicker and smaller (260 to 500 px/s, radius 62 to 38, where it was 220 to 420 and 70 to 46); Quick Draw's lamp clear of pointers; Blind Stop's pointers all hidden.
- Shadows wider and fainter: on the canvas slight 32 px at 10% and panel 72 px at 14% in 12 rings (24 px at 18% and 40 px at 22% in 6 rings before), in the app `0 0 24px` at 18% and `0 0 72px` at 26% (`0 0 16px` at 30% and `0 0 40px` at 40% before).
- Treasure Trail joined Cursor Party in the lobby: the same party with a board, a die and gems between the mini games.
- The docs split: rules in `Docs/Games.md`, how to check in `Docs/Verify.md`, every dated aside, run and measurement here.

### Found On The Way, Fixed

- Dashes that did nothing, above.
- The host started first: a page unfroze when the view saying `play` arrived, the host's at once and a friend's up to 50 ms plus their lag later.
- Finish times carried lag: Maze Race and Statues stamped a finish when the host heard of it.
- A paint bucket two runners touched in one tick went to the lower seat, the host first.
- Maze Race's bottom row ran under the score pills, left open on 7 December 2026 as readable; the maze now ends at y 1008.
- Without Who's Driving the Game select would list one game; it shows only with more than one, so with Treasure Trail it stays.
- CI took the newest .NET 11 SDK, which moved to 11.0.1 the day v1.0.6 went out, and its locked restore failed on `Microsoft.NET.ILLink.Tasks` 11.0.1 against the lock file's 11.0.0. The workflow now uses 11.0.100, the SDK the releases are built with; raise both together.

### Settled In The Work

- Party lengths with the ready screen: parties of 2 to 10 players, 12 seeds each, a pick 5 s into each choice and every ready click 2 to 4 s in, ran 5.7 to 8.2 minutes Short (median 6.6) and 11.4 to 13.8 Long (median 13.4). The lobby says `6 Games, About 7m` and `12 Games, About 13m`, where the plan guessed 8 and 15.
- Runners could run beneath the new maze, above the score pills: a fence like the top bar's, never drawn, keeps them out (`floor`).
- Light Trails' view outgrows the 8,000 bytes the party's check allows a mini game, its 4,416 cells changing all round: 11.4 KB at most in the party's check, which allows it 16,000, and patches send only the cells that changed. Maze Race's view fits in 7.2 KB.
- Musical Chairs' check that chairs land near and far starts its runners huddled, since a ring of start spots leaves no near spot clear.
- A dash still recoils the dasher as a bump would, so a rammer never stands where its rival was.
- Treasure Trail's score pills show treasures, but in a mini game and on its results, where stars are what changed.
- The engine's snap check snaps a runner back to x 900 rather than the plan's x 200, so each 1.5 s trip crosses the line again in a moment.
- Whole Treasure Trail games with bots: a Short one with 2 players took 5 gems (the winner 3) and with 10 took 31 (the winner 5); a Long one 8 (5) and 66 (9).
- Light Trails' guide picture is the end of a round, since the guide's bots run straight and rest, and so go out within a second or two.

### Checked

- The build with no warning, `npm run check` clean and `npm test` 493 of 493: 21 shared, 144 for Cursor Party, 293 for the sixteen newer mini games and 15 for Treasure Trail, with the engine's 20 (544 before, less Who's Driving's 102). No `any` and no `@ts-` comment under `Scripts` and `Tests`. `dotnet format` analyzers and style on the three projects and CSharpier change nothing.
- Bytes a second to one friend over 8 minutes with bots, views and effects then dots: Cursor Party with 4 players 0.2 and 8.2 KB/s (3.9 and 8.8 before), 8 players 1.0 and 15.1 (6.2 and 14.9), 10 players 1.4 and 18.0 (1.3 and 18); Treasure Trail 1.3 and 8.4, 3.5 and 14.6, 1.6 and 17.1. Views follow the mini games a seed draws: the 4 player Cursor Party drew six light ones (Coin Rush, Blind Stop, Color Call, Musical Chairs, Steady Hand, Cup Shuffle), the 8 player Treasure Trail drew Paint Grab, whose grid weighs most, and the board adds little. The largest views in the party's check: Light Trails 11,366 bytes, Maze Race 7,185, Coin Rush 3,989.
- `guide.mjs --time --count 10`, the PC quiet: a frame 0.41 to 1.51 ms on average (Paint Grab the most, Maze Race 0.99, Light Trails 0.89, the board 0.63) and 5.5 at most, but for the choosing panel's first frame at 20.6; a beat 0.07 to 0.22 ms on average and 2.3 at most. With the six bots and other checks running beside it: 0.47 to 1.43 ms a frame, 0.06 to 0.35 a beat, single frames up to 47 ms.
- The guide's 24 pictures redrawn, 540 KB; Light Trails' at seed 5, 2 s in, the end of a round. The Games Guide in a copy: all 24 pictures load, and at 1522 by 779 Cursor Party's lines ran 11 px past the dialog, so its runner line became one; then every game fits there and at 1920 by 1080.
- The copies on the left screen with the local relay: `party.mjs` 10 of 10 with Cursor Party and 10 of 10 with Treasure Trail, `rejoin.mjs` 11 of 11, and the look picker over DevTools 7 of 7 (a friend sees only the host's shape and colour greyed, takes a shape then a colour alone, and the host then sees both greyed).
- Not checked: playing against the bot by hand (the ready click, a dash into the bot, a meteor hit, a Light Trails round, Color Call's mixed calls, the results table, the awards, a whole Short Treasure Trail, each loop heard), ten copies, and the install tests of v1.0.5 and v1.0.6 (the lone exe, the update from an installed copy, `--uninstall`). The demo still shows v1.0.4, Who's Driving with it.
- Released as v1.0.6 the same day on the owner's word, the relay's `Latest` raised to 1.0.6 right after.

### Who's Driving, As It Was On 8 December 2026

3 to 10 players, up to 3 minutes a round; the game ends once everyone still here has been a Saboteur once (3 to 6 players one round each, 4 rounds with 7 or 8, 5 with 9 or 10, at most 8), or when fewer than 3 players are left. The round count shown takes this round's Saboteurs as served only once the reveal has named them, so someone going Away changes it the same whatever their role. One shared cursor. Control passes in secret between all players. One of them is the Saboteur.

#### A Round

1. Roles (5 s): each page shows its own role privately; a click captures the mouse early (control is `drive` but not active, and `none` for a watcher). From 7 players there are 2 Saboteurs, who see each other; the last round draws only as many as have not served, so at 7 players it has one and nobody sabotages twice. The Saboteur's card says `Make the route fail, then lie about your legs`. Away players watch the round; with fewer than 3 players here they stay in it and may vote, so every honest player has 2 suspects, and the Saboteur is drawn from those here.
2. The drive (45 s, `drive`): a click locks the pointer on every page. Your mouse moves the shared cursor only while you hold control; its speed caps at 700 px/s, so a handover mid move wobbles and honest mistakes happen.
   - The drive splits into about 10 legs of 3 to 6 s; each leg goes to one random player, with fair shares of time; everyone gets at least one leg, every driver's first leg comes before anyone's second, and every driver's first is one of 4 s or more (only the Saboteurs' were, so a shorter first leg proved its driver honest in most rounds). With 10 drivers that is one leg each, 4.5 s. Away players get none, and a player who leaves or goes Away mid drive hands their current and later legs to present players. A route done early drops the legs never driven.
   - Everyone sees the leg number and a timeline of legs. Only the current driver sees a private `You drive leg N` glow; a Saboteur also sees a soft reminder of the role through the round, and their page draws the cursor from their own mouse with no lag. Calling it out in Discord is part of the game, true or not.
   - The team's goal: touch 4 landmarks in order. Mud halves the speed. Lava sends the cursor back to the last landmark touched (the start before the first).
   - The Saboteur wants the route to fail without getting caught.
3. Replay (a quarter of the drive plus 1 s, 10 s at most): the path plays again at 4x or faster, coloured by leg.
4. Claims (30 s): each player marks the legs they drove (rows show the leg's span, `12 To 16 s`), pre filled with the truth and editable, under `Mark The Legs You Drove`, or `Hide Your Legs, Untick Or Claim Others` for a Saboteur; Lock In ends it early once everyone locked in. All claims show at once: a leg claimed twice turns red, an unclaimed leg orange.
5. Talk (60 s, in Discord): the panel lists only legs claimed twice or by nobody (or `Every leg claimed once`) so the map stays visible; everyone pressing Ready To Vote ends it early.
6. Vote (20 s, ends early once every member voted): in private, one name each, never your own. Claims, talk and vote wait for every member who has not left, Away or not, and every `N Of M` count (locked in, ready, voted) counts them: Away only means no mouse for 60 s, and a table talking in Discord went Away together, so claims, talk and vote ended at once with no votes and handed the Saboteur +5, or one active player's Ready and vote ended both for everyone (found 7 December 2026). Each phase has its time limit, so someone truly gone costs that at most.
7. Reveal (10 s): the replay recolours by the real drivers and the Saboteur unmasks; each row says why (`Failed +3, Hid +2, 12`: route, hiding or voting right, then the total). Final Standings show places, ties share one (1st, 1st, 3rd) and every winner is marked.

#### Points

- Route done: each honest player +2. Route failed: each Saboteur +3.
- If the most votes land on one player (a tie does not count) and that player is a Saboteur, that Saboteur is caught and each player who voted for a Saboteur gets +1. Each Saboteur not caught gets +2.

Why it works: honest claims never clash. A Saboteur has to lie about legs, and each lie either clashes with an honest claim or leaves a bad leg unclaimed. Nothing proves it, so the talk decides.

#### Setup

- A shuffle bag gives everyone the Saboteur role once before anyone gets it again; a player who leaves and comes back from the same PC (`returning`) keeps their place in it and their score, while anyone else in that seat, a namesake too, starts fresh at the lowest score and watches the round. Rounds run until everyone still here has served once.
- 4 hand made boards (Park, Harbour, Volcano, City), each with 6 or more landmarks, mud and lava; each round takes a board and a random route of 4 landmarks from the seed, chosen by estimated path time: 11 to 20 s in total, no hop under 1.5 s. The seconds between landmarks are stored with the boards (`hopSeconds`), made by a coarse grid shortest path around lava, mud counting double, that runs only in `Tests/Games/WhosDriving.ts`, whose check fails until the table is made again after a board changes (every page ran that search at load until 8 December 2026; a seed picks the same route either way). Watchers see a small `Watching` panel during the drive and replay.
- Balance targets, tuned with bots in `Tests/Games/WhosDriving.ts`: honest teams finish about 85% of routes with no sabotage and about 45% with a Saboteur (400 bot drives of 3 to 10 players on 8 December 2026: 89% and 50%, at 10 players 84% and 56%). Ten equal legs of 4.5 s dealt in laps, tried on 8 December 2026 as a simpler plan, pushed 4 and 7 players off these (a sabotaged route finished 19 to 28% there, or 60 to 66% with the laps rounded the other way), so the legs keep their 3 to 6 s.

## 8 December 2026

### The Games

- Ten players, the owner's ask, and two new looks, a green heart and a blue moon; past 8 players each score pill shows shape and score alone (`namedPills`), the owner's go-ahead.
- Six more mini games made the 22: Gem Heist, Treasure Dig, Statues, Word Trap, Blind Stop and Cup Shuffle.
- One value for each measure on the board, the owner's ask: font sizes, strokes, alphas, markers, gaps and times all from `Theme.ts`.
- Everyone else drawn at 80% and you at full, and a soft chevron ahead of a moving runner, both the owner's asks.
- Eight games capped a click's lag a second time; `isClick` reads a click and `lag` is taken as it comes.
- Snap numbers replaced the 60 px gate: reports sent before a page saw a snap dragged the runner back, a second snap from 40 ms ping found on 7 December 2026 and held off for a day by the gate.
- Away began to count by share: until then only Away at the end counted, so a leader whose link blipped in the last second placed last, and a friend gone half of Meteor Shower came back to win with 0 hits.
- Maze Race's pill read `Checkpoint 2`, too long for 10 pills; it reads `2 of 3`.
- Cash Out's gauge, the owner's ask. The crash came over the wire after it happened, so the number ran on past it and fell back (800, then a crash at 750); now every round and crash is announced 200 ms ahead. A round's result showed 2 s, now 1.5.
- Musical Chairs for 10 players, the owner's go-ahead: two out a set from 5 players and three from 9, where it was one, and two from 6 earlier that day. Bots of 8 to 10 won their first round in 32 to 39 s. With one out a set 8 bots never finished one (7 sets of 7 to 10 s) and 7 finished 18 of 20, in 37 to 45 s; two from 6 would have left 10 needing 6 sets. Simulated games end 42 to 45 s in.
- Color Call's calls went down to 0.8 s: at 1.2 s bots reacting in up to 0.9 s never went out and the game ranked nobody. Over 40 seeds bots running for the nearest called tile 0.45 and 0.6 s after each call never went out, one at 0.75 s went out in every game (at call 10.2 on average), one at 0.9 s in 39 (call 9.3) and one never moving in every game (call 1.6). Closest Call counted under 1 s, now under 0.5 s.
- Gem Heist: with 8 and 10 players the lowest pads sat under the score pills until `lowestPad` raised them. A carrier safe for 1 s got almost every gem home (bots stole 0.2 times a game), so it is 0.5 s: bots delivered 17 to 22 gems a game and stole 4 to 12.
- Bots in the six new games: Treasure Dig found about 8.5 treasures a game with 2 players, 11 with 4 and 13 with 8; Statues finished in a median 15 s with 2 players and 30 s with 8; Word Trap in 30 s with 2 and 32 s with 8; Blind Stop in about 37 s; Cup Shuffle in 41 s with 2 and 46 s with 8.
- `Updated to v1.0.4` replaced What Changed on a misread go-ahead in v1.0.4; the owner asked for What Changed back, and the notice shows only when GitHub cannot be read.

### Checked

- The engine with 10 players: a whole game draws in every phase and ends, and a friend gets about 1.3 KB/s of views and effects and 18 KB/s of dots, so the host sends about 1.4 Mbit/s to nine friends.
- The guide's pictures: 24, 560 KB. `--time` on the work laptop (Iris Xe): a frame drew in 0.41 to 1.40 ms on average and 4.2 at most (Memory Lights), a host beat took 0.08 to 0.18 ms on average and 1.3 at most.
- `bot.mjs` joined, readied and played a Cursor Party mini game on the work laptop, its .NET 11 in `%LocalAppData%\dotnet11`.
- The 22 mini games (v1.0.4, work laptop, local relay, the left screen `DISPLAY1`): Cursor Party 10 of 10 (dots 58 to 59 a second, 57 minimised), Who's Driving 11 of 11 (dots 60, 60 minimised, the cursor moved 178 px) and `rejoin.mjs` 11 of 11 (back in 5.3 s), after the canvas consistency sweep. The scripts read the party code from Your Party in the lobby (`.code-row .tabular`) and from the app bar in a game, where it moved that day.
- Again with the review's fixes that afternoon, on battery and undocked: Cursor Party 10 of 10 (dots 46 a second, 58 minimised), Who's Driving 11 of 11 (59, 60 minimised, 228 px) and `rejoin.mjs` 11 of 11 (11.2 s). On battery Windows throttles the overlapping copies: dots ran 25 to 52 a second from run to run while the host's page was 91% idle.
- Two scripts became steadier that day: `party.mjs` finds each copy's window once (the search took 10 s on battery) and captures and moves within one leg, again in a later one when another window takes the front (MQTT Explorer and Claude both did); `rejoin.mjs` presses Ready only once the host's lobby shows both friends linked, since a slow PC drew the lobby late and the game never started.
- Ten players and the Games Guide (v1.0.5, work laptop, local relay): Cursor Party 10 of 10 (dots 60, 61 minimised) and Who's Driving 11 of 11 (60, 60, 186 px), both on the owner's big right screen by mistake: `DISPLAY1`, the left screen that morning, had become the right one with the dock, so `Start-Copies.ps1` takes `-Display Left` and `Right` since. `rejoin.mjs` on the left screen: 11 of 11, back in 5.3 s, after a first run whose restarted copy never started, node running without `DOTNET_ROOT`.
- One copy opened the Games Guide in its 1522 by 779 window: all 24 pictures load at 1280 by 720, Escape closes it, and every game's lines fit under its picture with 240 px kept for them (Cursor Party ran 27 px over with 200); at 1920 by 1080, set in the page, every game fits too. The lobby showed the ten looks in two rows of five.
- Updates on the gaming PC's own install: v1.0.2 offered v1.0.3 at start, Update Now (UI Automation) downloaded it in 4.8 s and had v1.0.3 running 2.5 s later, which deleted v1.0.2 and its unpacked files; its first start moved `SeenCommit` to the release commit and checked for updates 3.5 s after starting, once What Changed had closed (0.9 s with nothing to show); `--uninstall` with no copy open left nothing but `settings.json`; the lone release exe installed itself at 1.0.3 with both shortcuts and the Apps entry, deleted itself and opened with no What Changed and no offer.
- On the work laptop's v1.0.3 install after v1.0.4 went up: offered 1.7 s after starting, downloaded in 14.9 s, running 7.6 s later; its first start deleted v1.0.3's unpacked files, said `Updated to v1.0.4` once and only after its first render deleted `LetsPlay_v1.0.3.exe`, then offered nothing. `--uninstall` with that copy open closed it, showed its message box (a `WM_CLOSE` answered it) and left nothing but `settings.json`; the lone exe installed itself at 1.0.4.
- v1.0.5 went out while the owner had to leave: `releases/latest` points to it, GitHub's digest matches the exe, the signature verifies with the key in `Updater`, the exe bundles all 24 guide pictures and the release commit is stamped in it. Its update from v1.0.4, `--uninstall` and the lone exe were not run.

## 7 December 2026

### The Games

- Target Rush made easier, the owner's ask after friends found it too hard: targets were 72, 52 and 34 px, shrank to nothing in 2 s, gold 44 px at 160 px/s, bombs 12%. Now 84, 64 and 46 px shrinking to 35% over 2.6 s, gold 54 px at 120 px/s, bombs 10%.
- Each target is announced 150 ms ahead (`spawnLead`): without it the host won 58 to 76% of equal races.
- The Length, the owner's ask when a party ended too soon.
- The countdown replaced the warm up, the owner's ask: in 5 s of free running (3 s for the pointer games) friends moved and thought it had begun. Go sits on a solid disc, since glass let the game under it show through (`W3it` over Quick Draw's lamp).
- Stars circle a stunned runner on a tilted ring, a turn every 1.2 s, and the score pills keep 48 px from the sides, clear of the rounded corners, the owner's asks.
- An Away runner is never tagged, so 0 s as It won Cursor Tag; an Away player began to place below everyone who played.
- King Of The Hill, the owner's asks: the hill wandered under 630 px/s with a radius of 240 to 120, and a dash only shoved. A shove of 1800 px/s barely moved anyone, so it went to 3000; a rival steering back still held it to 300 px while stars claimed a stun, so the stun became real, 0.6 s with the shove carrying about 750 px. The hill rushes and lingers on a pace wave, from a standstill to 714 px/s over 40 seeds, and shrinks from 180 to 90.
- Ten more mini games made sixteen (v1.0.3): Meteor Shower, Light Trails, Sumo Ring, Musical Chairs, Color Call, Coin Rush, Steady Hand, Quick Draw, Memory Lights and Odd One Out. Sumo Ring's dash at 3000 px/s was a knockout from anywhere, so it shoves at 1200. Steady Hand judges each pointer against the ring that player's trip ago, since the glide alone put a centred pointer 28 px off at full speed. Bots pressing a Memory Lights pad every 350 ms reached round 7 (9 lights) and ended at 54.3 s, every 600 ms round 6 at 52.1 s; bots finished Odd One Out in 23.6 s with 8 players and 56.6 s with 2.
- Smoothness, the owner's ask: others moved in 30 steps a second (reports at 30, each held until the next host tick), and a 243 Hz screen drew 12 and 16 ms frames by turns. Reports went to 60 a second over the unreliable channel, each stamped with its own time, so every page draws each player between two of their own moves, and frames take the same number of refreshes each time.
- Pages in TypeScript, the owner's ask: JavaScript was too loose, a C# engine too much to rewrite.

### Checked

- The engine on the laptop's code first (4 of 14 passed), then on the gaming PC's work: a glided runner's largest step between frames went from 45 px to 15.2 (15 is one even frame at runner speed) with dots 20 to 60 ms late. A friend's runner seen by the host and another friend, every move 10 to 20 ms late both ways: steps of 30 px every other frame with reports at 30 a second, 15.6 and 15.8 px at most with stamped reports at 60; at 0 to 25 ms of jitter each way the page catches up 42 px now and then, the limit of the fixed 50 ms glide. Frames on 60, 144, 165, 240 and 360 Hz screens: 60, 144, 165, 120 and 120 a second, each gap the same. One 300 ms late dot moved the page clock 26.1 ms, now 0; one 300 ms ping among 20 ms ones pushed lag from 26 to 150, now nothing. The host steps 16.7 ms each (it was whatever `setInterval` gave), 5 at once after a 300 ms hitch. A late joiner's first view held view and secret in 716 bytes.
- Bytes a second to one friend: 4 players 14.3 KB/s of views and 9.7 of dots before patches, 3.9 and 8.8 after; 8 players 23.9 and 16.8 before, 6.2 and 14.9 after. A report is about 90 bytes, so a friend sends about 5 KB/s at 60 a second.
- Copies on the gaming PC, local relay, right monitor, four copies. Before the smoothness work: Who's Driving 11 of 11 (dots 60 a second, 60 with the host minimised, the cursor moved 391 px). Through Cloudflare TURN on the Azure relay (`-ForceTurn`, `Relayed`): Cursor Party 10 of 10 (pings 19 to 20 ms, dots 60, 60 minimised), `rejoin.mjs` 11 of 11, back in 4.1 s; the minute lines read pings 17 ms (14 to 22), 76 frames, 60 ticks (the slowest 58 ms) and 60 dots a second (the longest wait 72 ms).
- After it: Cursor Party 10 of 10, `rejoin.mjs` 11 of 11 (4.4 s), Who's Driving 11 of 11 (dots 61, 61 minimised). The minute line on the 243 Hz monitor read 120 frames a second, the slowest 12 to 13 ms, where it read 78 with the slowest 19 to 94 ms.
- The relay restarted mid game with `Latest=9.9`: three friends kept 60 dots a second and all four players for 32 s over WebRTC.
- A fifth copy, relay only on the local relay, which hands out no TURN: the host logged `Found The Link To A Joining Friend New After 16s (ICE New, Gathering Complete, Signaling Stable), Trying Once More`, the friend `Found The Link To The Host Made Again, It Was New (...)`, and read Could Not Connect, Check The Internet On Both PCs at 45 s.
- Twenty late joins during a Cursor Party: 18 got in within 0.3 to 1.3 s, all direct; the 20th met the relay's own limit (Too Many Tries after 19 joins in under 2 minutes, by design), and the 9th click never reached the app, no log line at all; 8 quick joins straight after all got in. No WebRTC failure in 26 joins.
- A host alone ends at once: four copies played 80 s of Cursor Party, End Party asked with friends in, then the host hosted alone and ended with no dialog. The same run read the new log lines on host and friend: seats, each route in full (`Direct Over UDP (host To host)`), the page's check (`AMD Radeon RX 9070 XT ... D3D11`, 1440x2560 at 243 Hz, a 16 ms timer every 15.9 ms), a mini game with its places, and the minute line (pings 0 to 5 ms, 77 frames, 62 ticks and 62 dots a second, the slowest 18 to 19 ms). At the very start of a party with four copies joining the check read a 16 ms timer every 34.5 to 76.9 ms, so it waits 5 s for a calm page.
- v1.1 on the Azure relay, four copies on one PC: Cursor Party 10 of 10 (dots 64 a second, 63 minimised), `rejoin.mjs` 11 of 11, Who's Driving 11 of 11 on the last two runs (dots 63, 61 and 63 minimised) after 10 of 11 on four earlier ones. Their one miss was the pace with the host minimised, 36 to 47 a second against the 45 asked, with dots at 37 to 58, while Cursor Party held 63 every time. A profile of the host's page in a Who's Driving game showed it 78 to 89% idle and sending 62 to 65 a second, so the dips belonged to four copies drawing a first board on one busy PC.
- The sixteen mini games (v1.0.3, gaming PC, local relay, right monitor): Cursor Party 10 of 10, `rejoin.mjs` 11 of 11 and Who's Driving 11 of 11, after a first run that missed only the cursor check (it moved 30 px, 185 px on the next run). The lineup showed both rows of eight, the games played greyed.
- Since game reports stopped counting as input, every copy went Away 60 s in and Who's Driving skipped its claims, talk and vote, until every click of `cdp.mjs` first moved the mouse onto its button through DevTools input.
- Copies tiled smaller than the window's least size grew right and down onto the next monitor (four copies at 125% on a 1080p screen reached x 2160), so tiles overlap instead.
- The start race: `Party.ts` loads a moment after the page, so Host Party clicked in that moment called a `letsPlay.start` that did not exist yet, only logged, and every friend read Could Not Connect; parties start through `letsPlayStart` in `Page.ts`, which waits for the module. That evening it failed one step earlier: Blazor showed Host Party while the document still loaded, the click found no `letsPlayStart` (`Failed To Call letsPlayStart, JSException`), so `Page.js` loads before `blazor.webview.js`. One late joiner in about fifteen then failed to connect over WebRTC; a link never up in 15 s is made once more.
- Two bot runs played whole games on the copies with real mouse events, one page each: a Cursor Party of six mini games and a Who's Driving round, no page error in either.
- The even shadows were compared before and after on a page that draws pillars, runners with name tags, an It ring and a panel, at full size and zoomed in, then in the app's lobby, the choosing panel and a mini game on two copies.
- Install and updates by hand with Release exes on the work laptop: a `LetsPlay_v1.0.0.exe` test build from a download folder installed itself to `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, wrote the Start menu shortcut (in `01 Apps`), the Desktop shortcut and the Apps entry (`DisplayVersion` 1.0), deleted the download and every older unpacked copy, and checked for updates. `LetsPlay_v1.0.1.exe` started while it ran took over: the old copy exited on `Exit`, the new exe took the name, the old one was deleted and the Apps entry read 1.0.1. After v1.0.1 went up, the 1.0.0 build offered it; Update Now (UI Automation, a Release build has no DevTools port) downloaded it in 5.9 s, passed the checksum, the signature and the version, swapped the names and started v1.0.1, which deleted the old exe. `--uninstall` closed the running copy and removed the install folder, both shortcuts, the Apps entry and the logs, kept `settings.json`, and left `%LocalAppData%\LetsPlay\WebView2`, still held by the browser for a moment; from the release after v1.0.1 a hidden `cmd` removes it four seconds later.
- That evening on the gaming PC's own v1.0.1 install, after v1.0.2 went up: v1.0.1 offered it at start, Update Now had v1.0.2 running 6.5 s later (v1.0.1's dialog has the bar alone). v1.0.2's first start showed no What Changed and stored `SeenCommit` and an `InstallId`; with `SeenCommit` three commits back the next start showed `Updated To v1.0.2` with the three titles. `--uninstall` closed the open copy and said `LetsPlay Is Uninstalled`, and eight seconds after OK nothing was left but `settings.json`; Windows 11's message box shows no button to UI Automation, a `WM_CLOSE` answers it. The lone release exe installed itself at 1.0.2, deleted itself and opened with no What Changed and no offer.

### What The Release Taught

A review of the whole app before the owner's first session with friends, then v1.0.1. What was tried and dropped, so nobody tries it again blind:

- **Moving the games to C#** was weighed and dropped: WebRTC, the canvas and pointer lock come free in WebView2, and a port rewrites about 6,600 lines for nothing a player sees. `// @ts-check` with JSDoc was the cheap step then; the pages moved to strict TypeScript instead.
- **Sending everything through the relay** to be fairer or steadier was weighed and dropped: a relayed link adds a hop and a server that can fail. Fairness comes from the host judging each action at the moment that player saw it.
- **Push slack scaled by the time since the last report** (against a flood of reports after a shove) was tried and reverted: with uneven arrival it snapped honest runners back far more often. The flat slack stays; a modified copy can still gain a little after a shove.
- **A silent audio stream to keep a minimised host's timers fine** was tried and made the pace worse; the dips in Who's Driving's pace were four cold copies on one PC.
- **Skipping the host's correction while a runner is frozen** was proposed and refuted: the new It would teleport on every screen when the freeze ended.
- **Refusing a newcomer when only freed seats are left** was proposed; instead the newcomer gets the freed seat and a fresh record, since a full party would otherwise read Full with a seat empty.
- **Left open then, since closed:** two friends with the same name could take each other's seat during a hiccup, fixed by the `InstallId` each copy makes once; one late joiner in about fifteen failed to connect, and a link never up in 15 s is now made once more; `Tests/Party.cs`, which could not run on the work laptop, ran 21 of 21 on the gaming PC. Maze Race's bottom row ran under the score pills, judged readable, and was fixed on 9 December 2026.
- **A layout split** (the board's layout sent once, only moving parts after) was planned for smaller views; view patches (only what changed since a page's last view) cover every game with no split of its own and cut views by about three quarters.
- **The 60 px stale gate** dropped reports that landed far from the host's runner after a snap, and with it honest reports after a long shove; snap numbers in views and reports replaced it, since a report from before the last snap is known exactly.
- **The join miss:** one click of twenty late joins never reached the app, and 8 quick joins straight after all got in; not seen again, so nothing was changed for it.
- **An adaptive glide** was weighed and left out: the fixed 50 ms rides out about 20 ms of jitter each way, and past that a frame catches up now and then.
- **Slips of that release, fixed the same hour:** the first push was under the right account but unsigned, since the clone sat outside the folder `~/.gitconfig-personal` covers (the commit was signed again and replaced); the version was bumped to 1.1 where the next patch was meant; the older Actions runs were left until the owner asked.

## 6 December 2026

- `party.mjs` passed on the local relay, Cursor Party also through Azure (dots 63 a second, 63 with the host minimised, pings 0 to 1 ms on one PC). With copies started `-ForceTurn` and the route `Relayed`, both games passed through Cloudflare (pings 16 to 20 ms, dots 63, 63 minimised), the live relay handing each link its own fresh credentials.
- `rejoin.mjs` found two bugs, both fixed in `Party.ts`: anyone joining during a game stayed on Joining, since the board was made before the page showed the party; and a friend back before the host noticed the old link drop got a second seat, so a seat waits for the one who left it (matched on the install, `InstallId`, since 7 December 2026).
