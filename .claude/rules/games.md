---
paths:
  - "LetsPlay.Desktop/Scripts/Board.ts"
  - "LetsPlay.Desktop/Scripts/Beat.ts"
  - "LetsPlay.Desktop/Scripts/Bot.ts"
  - "LetsPlay.Desktop/Scripts/Faces.ts"
  - "LetsPlay.Desktop/Scripts/Sound.ts"
  - "LetsPlay.Desktop/Scripts/Songs.ts"
  - "LetsPlay.Desktop/Scripts/Party.ts"
  - "LetsPlay.Desktop/Scripts/Games/**"
  - "Tests/Games/**"
  - "Tests/games.ts"
  - "Tests/Engine.ts"
---

# The Games

## How A Game Runs

- The host's page runs every game and is the only judge. Every other page draws what it is sent and reports its mouse. `Board.ts` knows nothing of a game beyond its contract.
- The host steps the state 60 times a second on a worker's beat (`Beat.ts`), never `requestAnimationFrame`, so a minimised host keeps time. After a hitch it catches up 5 steps at most and drops the rest from its clock (`clockNow`), so games read an even `now`.
- A game gets time as `now` and chance from the seeded `random` (`Random.ts`), so a seed replays a round and Node runs every rule. Game files are ES modules that the page and Node load as they are.
- Layouts come fresh from the seed every game, are checked or built fair (solvable, room to pass, catchable) and travel in the view.
- Each page gets the changes of its public view as a patch, plus that player's secret, checked every tick. Keep what changes each tick small and big things unchanged once sent: `Tests/games.ts` caps a view's bytes.
- Runner and pointer positions (`dots`) go to every page 60 times a second as whole pixels. Every page draws the 1920 x 1080 board itself at its screen's pixels, and no picture travels.
- Your own runner moves on your screen at once by the code the host checks with (`Runner.ts`), and is corrected only when it lands more than 20 px from the host's.
- A page draws on the same number of screen refreshes every frame, paced by the median of the last 30 refreshes, so one hitch never halves the rate.
- The first frame of a mini game paints its whole scene and hitched for up to 770 ms, so the ready screen draws the coming game once under itself (`rehearse`).
- Everyone else glides on every page, the host's too: drawn a fixed 50 ms behind, between the two reports around that moment. A report's time on the host's clock becomes its arrival by that player's quickest trip of the last 2 s.
- A page's clock is taken from the quickest message of the last 2 s plus half the quickest round trip, so one slow packet moves nothing.
- The host's own page gets views, sounds and dots a trip late and sends reports, clicks and votes a trip late (`delayedBy`). The trip is the median one way trip of the linked, present friends, the lower of two (`levelHost` in `Party.ts`), and nothing with bots alone. So no game treats the host's seat apart.

## The Contract

`Games/Contract.ts` holds the types and is kept in step. `partyOf` makes Cursor Party and, with a board, Treasure Trail from the same party, each one `GameModule`.

- `view` is JSON only and never holds a secret such as a crash moment. `secret` is what only that player may see.
- `start` gets `kept`, what `keep` gave on the old host's PC, unchecked. `away` marks someone Away and not Ready at the start, who watches the first round.
- `keep` returns `undefined` while nothing new is safe to keep (a mini game or a board turn runs) and `null` once nothing is left to hand over.
- `join`: a late joiner watches until the next mini game or round, then plays from the lowest score. A freed seat waits for the install that left it (`InstallId`, never the name), which plays on with all it had. A newcomer in a freed seat takes nothing of the leaver's (`forget`).
- `leave` is for good, after 30 s without coming back. `away` is 60 s without input, or with `lost` a link that went.
- `state.effects` is emptied by `Board.ts` each tick. A `sound` with `at` (a host time ahead) plays then on every page, and one arriving over 250 ms late is dropped. A `note` goes to the host's log and never holds a secret before every page shows it.
- Game snaps are numbered per runner and every `run` report carries the last one applied. A report with another number is dropped, so it never drags the runner back.
- `control` runs on every page every frame, so it returns what the view already holds. Page and host both push a pointer out of walls (`Runner.keepOut`), a click too.
- A game gets only checked clicks (`isClick`) with `lag`, the ms that player sees behind the host, already capped: never cap it again. `tick`'s `lags` add the 50 ms glide.
- A player's own trip is `behindHost(lags, slot, most)` (`Lag.ts`), never worked out from a seat. A click keeps `lag` alone, its target is not glided.
- A mini game's `rules` are two or three lines, 56 letters each and 78 together at most, so they fit the top bar. Its `blurb` is 35 letters at most.

## The Bot

- It runs on the host's page alone and goes through the door a friend's reports take, so it can do nothing a friend could not. It reads the view, its seat's secret and the positions.
- `page.luck(key)` is the same for the same key, seat and party, so a bot needs no memory. What a player would remember goes in `page.noticed`.
- A bot reacts late, aims a little off and errs now and then: good but beatable (the owner).
- Play with a Bot seats one bot: always ready, never Away, the first to go when a friend needs the last seat. The relay never hears of it.

## Look Of The Games

- The games are the cartoon (the owner): bright daylight, bursts, bounces, random surprises, small rewards. Nothing jitters. The menus stay calm (`app.md`).
- Everything is rounded, in maps and games, every corner and line end (the owner): round caps and joins (`softLines`), outlines through `shape` or `traceSoft`, cells joined by `outlinesOf`, shores blurred and cut sharp (`softener`), box corners from `radii`.
- Nobody ever sees a pixel (the owner): no stepped edge, no coloured fringe on a letter, no blur, on any screen.
- Small things are lit like the dice (`domed`), a soft light from the upper left, never a flat fill with an edge (the owner).
- Shadows are soft and even all around, never below only (the owner). Text gets the same, never a dark edge or glow (`drawText`).
- A player is a shape, a colour and a hat, always shape and colour together (`lookOf`). No eyes, no trail (the owner). The ten colours are red, blue, yellow, green, orange, purple, pink, cyan, brown and white.
- A player's name is always in that player's colour, in sentences too (the owner), a fifth lighter so red and blue stay readable (`named`), on a dark plate on bright scenery (`drawPlate`).
- Words are otherwise white or softer white, colour belongs to shapes, lines, backgrounds, timers and points won (the owner).
- Rounds read as a number (`Game 2 of 10`), never a progress bar (the owner). Nothing in the top bar sits in a box (the owner).
- Every mini game is a place of its own (the owner). The play ground stays calm and dark, busy things stand at the edges or dim underfoot, scenery never looks playable or wears player colours, and a drawn piece covers exactly what the rules use.
- Boards are asymmetric and playful, no two alike, and trees, rocks and houses vary (the owner): their size and colours come from their spot (`luckAt`), so a still layer repaints the same.
- While you point in a mini game your rivals' pointers are faint, smaller and unnamed, since six on one ring hid your own (the owner).
- Being out looks the same everywhere (`drawOuts`, from a game's `outs` alone).
- A new mini game takes about one to two minutes, fun ones in more than three rounds, with much variation in layouts, questions, drawings and things (the owner). Mini games are offered with their picture (the owner).
- `Theme.ts` copies `AppTheme`'s colours, font and shadows by hand: change both.
- `Icons.ts` shapes are copied out of MudBlazor's Material Rounded icons.

## Drawing Traps

- `Toon.ts`, `Theme.ts` and `Players.ts` never import `Scenery.ts`, which needs their colours as it loads.
- One pixel drawn per screen pixel, never more: twice as many took 16 ms a frame and friends lagged. The size is the snapped one (`device-pixel-content-box`), or edges blur.
- The canvas is never opaque: `getContext("2d")` without `alpha: false`, or Windows draws letters with coloured edges.
- A slow PC draws fewer pixels, never fewer frames (`sharpness` in `Board.ts`).
- Never `getImageData`: it stalled a first frame up to 450 ms. A scene's brightness is a table by hand, handed to `drawLayer`.
- A game painting hundreds of cells keeps them on a layer.
- What never moves is painted once (`drawLayer`), which grades it to daylight. A brightened layer is painted twice as large and shrunk, or `brightness` makes soft edges steps. The board's shake draws the layer once more unshifted, or its edge shows bare.
- Never one path stroking shapes that overlap: some sizes crash the graphics process.
- Never `closePath` in `Outline.ts`: it walks the whole path again each time.
- Never `shadowBlur` in a frame: it cost milliseconds. It is only for what is kept, a layer or a text's shadow. Theme shadows are soft rings, every shadow before what it lifts. Canvas `blur` only on a layer.
- A cast shadow is a blur on the graphics card: thousands of small ones froze pages 0.7 s (`castsFrom`). Spot the Difference's two pictures of them would freeze a round's start.
- What moves but keeps its shape goes through `drawStill`, which keeps it as a picture. Its key names all that changes the look but size. What grows steps in whole sizes, so pictures are shared.
- Never one path with dozens of round boxes each frame: it took Color Call to 49 frames a second.
- Text widths are not cached before the font is in, or a fallback's width stays.
- Big text shadows are drawn once and kept (`glows`).
- Every sound is synthesised and every loop original (`Songs.ts`), no files and no known tunes.
- Sound notes are booked ahead, so a late timer leaves no gap.

## Fair Play

- A runner chases your pointer at the same speed for every mouse and DPI. Nobody teleports.
- Dash: right click. The host takes one up to 50 ms early (`dashSlack`) and counts the next wait from when it was due, or friends lose 2 to 4% of their dashes.
- Bumps (`Runner.bump`): a dash that touches a rival shoves and stuns once, whatever plain bump came before, and holds the plain bump off or that would replace the shove. The dash's whole path since the last tick counts. A path over 100 px was a snap and counts only where it ends.
- Go comes by every page's own clock: a page still on the countdown unfreezes at the Go time, so all start together.
- Reports go over the unreliable `dots` channel, one with a dash over the reliable one, and one older than the last that arrived is dropped.
- Speed is a time budget on the runner: the host's clock earns 1.1 s of travel a second, 0.3 s banked at most. No report rate beats it, and jittered honest reports are not clipped.
- A click counts when its player saw it: their lag off, from the quickest of recent pings. It carries the page's time, so a ping spike or a resent packet counts from then, 150 ms back at most (`lateOf`). Contacts rewind 100 ms at most.
- A levelled mini game (`level`) judges every runner as old as the slowest player's trip, 100 ms at most (`levelMost`), so two reaching one coin on their own screens tie. A game with its own lag rule and pointer games are not levelled.
- A modified copy can aim better and read what a view carries, but not move faster or act for others.
- Tried and dropped, do not bring back: push slack scaled by time since the last report (snapped honest runners back), skipping the host's correction while frozen (a new It would teleport), an adaptive glide, a 60 px gate against stale reports (dropped honest ones), a layout sent once with only moving parts after (view patches do it), a silent audio stream for a minimised host (worse pace).

## Cursor Party

- The host's Length plays 5 to 50 mini games, each choice saying about how long (`gameMinutes`, `goMinutes`) (the owner).
- A mini game plays at most once a party. Each choice offers the two seen least over all parties (`letsPlayTally` in the host's local storage). A new game comes in level with the least seen.
- Everyone picks in turn: whoever picked longest ago (the owner). Both games show as pictures with a short line, only the chooser can click, and it is clear whose pick it is (the owner).
- The ready screen says every rule and what is special, as one list. A click there also captures the mouse until the mini game ends, never on the treasure board.
- Runners wait frozen through the countdown: running free before Go made friends think it had begun.
- Away time counts from Go to the end. Only more than a quarter of it (`awayShare`) places below everyone and wins no award: counting Away at the end alone once placed a leader last for a blip.
- Stars: 1 for each player you beat plus 1, ties share, the last mini game double. Stars are the party's score, a mini game's own are Points.
- Pause and End Game sit in the app bar for everyone who plays and need everyone's vote, bots and Away aside. Both happen after the round (the owner).
- The owner alone forces either with a right click, hosting or not (the owner). The host checks their signature, and `force` is never read from a friend's input.
- Surprise rounds (`Twists.ts`, a host switch) are never the first, the last, the boss or two in a row. In a Team Battle the winning team stands before the others, each by their own result (the owner).
- Twists, lucky stars and each layout draw from their own seeded luck, so a game plays the same with them off.
- The boss comes by itself halfway and is never offered. Bots leave lucky stars alone.
- Practice (`only`) is one mini game against bots with nothing counted. The host can switch mini games off (`skip`), 5 at least stay on.
- An award goes to one player or nobody, ties broken by the seed, and keeps its winner's name whoever sits in the seat later.
- It is always clear whose turn or pick it is and who left, lost connection, came back or joined. A leaver stays in the scores, greyed and last, with all they had (the owner).
