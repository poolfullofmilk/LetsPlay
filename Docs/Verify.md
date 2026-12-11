# Verify

How to check each part of LetsPlay today and what a pass looks like. Part of `CLAUDE.md`, its rules bind the same way. Every dated run and its numbers are in `Docs/History.md`.

## The Session Layer

`dotnet run Tests/Party.cs` starts a local LetsRelay (built from `../LetsRelay`), then checks a host and three friends: the room, joins one by one and at once, sealed talk both ways, a wrong code burning the code with friends kept, the relay restarting mid party and every link coming back under new keys, a goodbye, Lock keeping the code and telling a join it is locked, Open with the same code, Full telling a join it is full with the code kept, and New Code. A pass is 21 of 21.

## The Games

`node Tests/games.ts` runs every game rule without a screen. A pass is 704 of 704:

| File | Checks | What |
|---|---|---|
| `Tests/games.ts` | 21 | Shared: the seeded random, times and counts as text, looks and their claims, placement points, runners (speed, stun, steering, dash, walls and pillars) and the host's check of reports |
| `Tests/Games/CursorParty.ts` | 156 | The party and its first six mini games: choosing, the ready screen, Go by the clock, the dash, level ground, the results table, stars, awards, music, whole Short and Long parties and a Marathon of all 32, every mini game drawn in every phase with its view under 8,000 bytes (Light Trails 16,000), and the Games Guide listing every game with its picture |
| `Tests/Games/*.ts`, one a mini game | 474 | The twenty six newer mini games, 13 to 28 checks each |
| `Tests/Games/TreasureTrail.ts` | 33 | The three road maps, their special spaces over 200 seeds, walks, rolls, gems, secret picks, the order, lucky spaces, snares, portals, the ghost, leavers and newcomers in their seats, late clicks, the awards by treasures, whole games with 2 and 10 players and each board's picture |
| `Tests/Engine.ts` | 20 | The real board and party, below |

Every game and the engine also run with 10 players. `node Tests/games.ts <part>` runs the files whose name holds it (`cursor`, `treasure`, `engine`, `SumoRing`) with the 21 shared, and prints only what fails. `npm run check` types the page and these checks (`Tests/tsconfig.json`, never emitted), and CI also searches every script for `any` and `@ts-` comments, which the compiler allows.

## The Engine

`Tests/Engine.ts` runs the real `Board.ts` and `Party.ts` on a fake clock, canvas and links, with set delays and jitter. Its 20 checks: other runners glide with no step between frames over 30 px at 0 to 40 ms of jitter, and a friend's runner moves evenly on the host and another friend; every screen draws evenly (60, 144, 165, 120 and 120 frames a second on 60, 144, 165, 240 and 360 Hz screens); one slow packet moves neither the page clock nor the lag; the host steps a fixed 1000 / 60 ms and catches up 5 steps at most; one snap a trip at 0, 20, 50 and 80 ms one way; a pointer inside a wall is drawn and judged on its edge; a friend is seated, a link that never connects is tried once more, a second Amy shows as `Amy 2`, a shape and a colour are claimed apart, only the host sets the Length, the game starts on every page and every page plays the Long party, a late joiner gets view and secret in one message, a friend back keeps the seat, another version is told so, and nothing throws.

`node Tests/games.ts engine bytes` adds the bytes a second to one friend over 8 minutes of each game with bots, and `notes` prints the host's log lines. It depends on the mini games the seed draws; on 9 December 2026:

| Game | Players | Views and effects | Dots |
|---|---|---|---|
| Cursor Party | 4 | 0.2 KB/s | 8.2 KB/s |
| Cursor Party | 8 | 1.0 KB/s | 15.1 KB/s |
| Cursor Party | 10 | 1.4 KB/s | 18.0 KB/s |
| Treasure Trail | 4 | 1.3 KB/s | 8.4 KB/s |
| Treasure Trail | 8 | 3.5 KB/s | 14.6 KB/s |
| Treasure Trail | 10 | 1.6 KB/s | 17.1 KB/s |

A report is about 90 bytes, so a friend sends about 5 KB/s at 60 a second, and a host with nine friends sends about 1.4 Mbit/s.

## The Whole App On Copies

```powershell
dotnet ../LetsRelay/LetsRelay/bin/Debug/net11.0/LetsRelay.dll --contentRoot . --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay -Display Left
node Tests/party.mjs <screenshot folder> 3 cursorParty
node Tests/party.mjs <screenshot folder> 3 treasureTrail
node Tests/rejoin.mjs <screenshot folder>
```

Run the relay from `../LetsRelay/LetsRelay`, so it reads its own `appsettings.json` (`Guests` 9). `Start-Copies.ps1` builds Debug (`-NoBuild` skips it, and since the copies read `wwwroot/JS` from disk, a script change needs a build first) and starts a host and its friends, each in a sandbox under `%Temp%\LetsPlay Tests` with its own name, unfocused, DevTools on ports 9401 and up. They tile the main monitor, the one `-Display` names by its short name (`DISPLAY2`), or the outermost one on a side (`Left`, `Right`), the safe name, since Windows renumbers monitors when a dock changes. A tile never goes below the window's least size (960 by 600 at the monitor's scale); tiles overlap instead. Leave out `-Server` to use the Azure relay; `-ForceTurn` makes every copy relay only, through Cloudflare TURN. On the work laptop set `DOTNET_ROOT` and `PATH` to .NET 11 first (`CLAUDE.md`).

`party.mjs` checks the code, every friend joining at once, each route and ping in the lobby, the game starting on every page, dots at 60 a second, the pace with the host minimised, a mini game picked, readied and counted in with every friend showing on the host, a friend leaving after the Leave Party question and the host ending the party after End Party's: a pass is 10 of 10 for either game. A fourth argument names the route every friend must show (`Relayed` with copies started `-ForceTurn`).

`rejoin.mjs` needs the same four copies (a second argument of `1` when they run `-ForceTurn`, so the restarted friend matches): it kills Ben's copy during a mini game, restarts it in its sandbox and rejoins with the code, then checks the seat held meanwhile, the same seat back with no duplicate, the running game shown again, and Cleo joining late, watching, then playing the next mini game. A pass is 11 of 11, back within 30 s, about 4 to 6 s on a calm PC.

Every click of `cdp.mjs` (`clickText`) first moves the mouse onto its button through DevTools input inside the page, never the real mouse: a click from script is no input, and game reports do not count as input, so every copy would go Away 60 s in.

On battery Windows throttles overlapping copies: dots can run 25 to 52 a second from run to run while the host's page is idle, so a low count there is the PC, not the page.

Ten copies run on the gaming PC only (the work laptop is too light for ten WebView2 copies): start the local relay with `--Limits:PerAddress=40` as well, since every copy comes from one address and the relay allows 20 connections an address, then `Start-Copies.ps1 -Friends 9 -Server ws://localhost:5181/letsplay -Display Right`, `party.mjs <folder> 9 cursorParty` and `party.mjs <folder> 9 treasureTrail`. Leave a minute between runs: the relay takes 10 joins a minute from one address, and a run straight after another hears `Too many tries, wait a minute and try again`. A pass is 10 of 10 for either game, dots at 60 a second and 61 minimised, as on 10 December 2026; `party.mjs` moves the friends' mice until all nine show on the host, 10 s at most, since ten overlapping copies report a little later.

Closing the window during a party is checked by hand with a posted `WM_CLOSE`: `End the Party` shows with `Every friend goes home` and its red Yes, No keeps the window and the party, Yes closes it, and a second close while the dialog shows ends anyway.

## Playing Against A Bot

`node Tests/bot.mjs` (`-NoBuild`, `-Server` passed to `Start-Copies.ps1`) starts a host and one friend, Amy, a bot: click Host Party in the host's window and the bot joins the code it shows, readies a moment after each lobby, and in a game wanders the board, clicking and dashing now and then, muted.

## The Guide's Pictures

`node Tests/guide.mjs` builds the page's scripts, serves `wwwroot` and `Tests/guide.html` to headless Edge and draws each game with the real board on a fake clock, six bots on it (the host Sam and five friends), at the moment its `shots` entry sets (the phase, the ms into play, a seed, and bots that react to a signal). It writes `wwwroot/Guide/<id>.webp` at 1280 by 720, and each board alone as `<board>.webp` for the lobby: 37 pictures, about 1.1 MB. Each `shots` entry may also give the bots a `circuit` of spots to run in turn, so Lap Dash's racers lap the island and Jaywalk's walkers cross. It closes its Edge when done, on a port clear of the copies' 9401 and up: a leftover one there took a copy's port on 9 December 2026. `--only` picks games, `--out` another folder, `--wait` and `--seed` try another moment or layout.

`--time` instead plays 10 s of each game, each frame paced on a real one, and prints what a frame and a host beat cost against the 16.7 ms of a frame; it plays with the six bots unless `--count 10` asks for the whole party. On the work laptop (Iris Xe) with 10 players on 9 December 2026 a frame drew in 0.41 to 1.51 ms on average (Paint Grab the most; Maze Race 0.99, Light Trails 0.89, the board 0.63) and 5.5 at most, but for the choosing panel's first frame at 20.6, and a host beat took 0.07 to 0.22 ms on average and 2.3 at most.

The guide's lines must fit under each picture from a 1536 by 864 screen up: open the Games Guide in a copy, set the page to that size over DevTools (`Emulation.setDeviceMetricsOverride`) and check that no game's lines run past the dialog.

## The Demo

`Demo.webp` at the repository root is the README's one picture: Sam hosting three friends, all played by bots on four sandboxed copies: Host Party, the friends joining, a new look, Treasure Trail picked with its board's picture, and Ready; then a Short party of eight mini games with the board between them, the first mini game from its choice and ready screen through its countdown, first seconds and results, the first seconds of each of the others, two whole board turns and the moves of turns 4 and 7; the podium, the awards and End Party. Make it again only for a release whose screens changed; the one there now is v1.0.7's, 536 frames, 51 s and 4.0 MB. The tooling lives in a scratchpad, so it is written again each time:

- The host's page is filmed over the DevTools protocol (`Page.startScreencast`, JPEG 90, every frame, a 1280 by 771 page at 125% set with `Emulation.setDeviceMetricsOverride` and the frames scaled back to 1280 by 771) only while a highlight runs, the clips cut by phase from `letsPlay.peek()`; the friends' pages are drawn at 480 by 300, since four full pages and the film stall the host's page for seconds.
- The film is shortened (a run of frames in which no pixel moved past 24 of 255 since it began rests 0.45 s at most), played 1.5 times faster, sampled at 12 frames a second with repeats merged into longer frames, ends on its very last shot, and is written as an animated WebP with Pillow at quality 75 (70 saves only 0.2 MB), the last frame held 2.2 s.
- The bots steer each page along its own curve, rest at an edge while a panel shows, click once on the ready screen a moment apart, click now and then in the pointing games and dash in the running ones; a friend who chooses clicks one of the two rows, Sam's own choices and every board pick run out on their timers, and every copy is muted (`letsPlayVolume(0, 0)`).
- Every page acts as if its mouse were captured: `pointerLockElement` reads the board except inside a pointer event, so the `Click to capture your mouse` notice stays off and the aim is read where the mouse is. The one aid seen only in the filmed page is a soft white pointer that glides to the clicks the board does not draw: Host Party, the look, the Game select, Ready and End Party.
- Make it with nothing else busy on the PC, which drops the film's frames, and after the copies test, since each build of the copies is what it films.

## Install And Updates

Checked by hand with Release exes right after each release (`Docs/Release.md` says how each part works), on a PC with the previous version installed:

- The installed version offers the new one at start. Update Now, pressed through UI Automation since a Release build has no DevTools port, downloads it, passes the checksum, the signature and the version, swaps the names and starts the new version, which deletes the old exe and its unpacked files once its page has rendered.
- The new version's first start shows What Changed with the commit titles since the last one shown, and checks for updates once it closes.
- `--uninstall`, with a copy open and without, leaves nothing of LetsPlay but `settings.json`: no install folder, shortcut, Apps entry, logs or browser profile. Windows 11's message box shows no button to UI Automation; a `WM_CLOSE` answers it.
- The release exe alone in an empty folder installs itself with both shortcuts and the Apps entry at the new version, deletes itself and opens from the install folder, with no What Changed and no offer.
- The release itself: `releases/latest` points to it, GitHub's digest matches the exe, the signature verifies with the key in `Updater`, the exe bundles all 37 guide pictures and the release commit is stamped in it.

Last run for v1.0.7 on the gaming PC on 10 December 2026, on its main screen with the owner's go-ahead since the right one was off, the owner's logs and window kept aside and put back after. With no right screen, `Start-Copies.ps1 -Display Right` tiles the only one.
