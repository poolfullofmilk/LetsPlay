# Verify

How to run each LetsPlay test and what a pass looks like. Which tests a change needs is in `CLAUDE.md`, Verify: each runs once a round, on the final code, only where the change reaches.

## Screens

A window a test opens goes on the screen the owner is not using. On the gaming PC that is the right, vertical monitor (`-Display Right`), and any step that takes the mouse or the foreground is asked first; on the work laptop only its own left, small screen (`-Display Left`), never the big right one. Windows renumbers screens when a dock changes, so the scripts name them by side, and a window opened any other way, the installed app's too, is moved there first. Ten copies run on the gaming PC only.

## The Session Layer

`dotnet run Tests/Party.cs` starts a local relay from `../LetsRelay/LetsRelay/bin/Debug/net11.0` (build LetsRelay from an up to date `master` first; nothing else may hold port 5181) and checks a host and three friends: the room, joins one by one and at once, sealed talk both ways, a wrong code burning the code with friends kept, the relay restarting mid party and every link coming back under new keys, a goodbye, Lock, Open, Full and New Code. A pass is 21 of 21.

## The Games

`npm test` (`node Tests/games.ts`) runs every game rule and the engine without a screen, every game with 10 players too. A pass is 704 of 704. `node Tests/games.ts <part>` runs only the files whose name holds it (`cursor`, `treasure`, `engine`, `SumoRing`) with the shared checks, and prints only what fails.

`Tests/Engine.ts` runs the real `Board.ts` and `Party.ts` on a fake clock, canvas and links with set delays and jitter: even glides and frames at every refresh rate, a page clock and lag that one slow packet cannot move, the host's fixed step and catch up, one snap a trip, a pointer judged on a wall's edge, seating, a link tried once more, `Amy 2`, looks claimed apart, the Length, a late joiner, a friend back and another version told so. `node Tests/games.ts engine bytes` adds the bytes a second to one friend over 8 minutes of each game (with 10 players about 18 KB/s of dots and 1.5 KB/s of views and effects), and `notes` prints the host's log lines.

## The Whole App On Copies

Start the local relay in `../LetsRelay/LetsRelay/bin/Debug/net11.0`, then the copies from this repository:

```powershell
dotnet LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay -Display Right
node Tests/party.mjs <screenshot folder> 3 cursorParty
node Tests/rejoin.mjs <screenshot folder>
```

- `Start-Copies.ps1` builds Debug (`-NoBuild` skips it; the copies read `wwwroot/JS` from disk, so a script change needs a build) and starts a host and its friends (Host, Amy, Ben, Cleo...), each in a sandbox under `%Temp%\LetsPlay Tests`, unfocused, DevTools on ports 9401 and up. They tile the screen `-Display` names: the outermost on a side (`Left`, `Right`), a short name such as `DISPLAY2`, or else the primary, overlapping rather than shrinking below the window's least size. Without `-Server` they use the Azure relay; `-ForceTurn` makes every copy relay only, through Cloudflare TURN, which a local relay does not hand out.
- `party.mjs <folder> <friends> <game> [route]` checks the code, every friend joining at once, each route and ping in the lobby, the game starting on every page, dots at 60 a second, the pace with the host minimised, a mini game picked, readied and counted in with every friend showing on the host, a friend leaving after Leave Party's question and the host ending after End Party's. A pass is 10 of 10 for `cursorParty` or `treasureTrail`. The route a friend must show is `Direct|Relayed` unless given; give `Relayed` for copies started `-ForceTurn`.
- `rejoin.mjs <folder> [1 for -ForceTurn copies]` needs the same four copies: it kills Ben's during a mini game, restarts it and rejoins with the code, then checks the seat held meanwhile, the same seat back with no duplicate, the game shown again, and Cleo joining late, watching, then playing the next mini game. A pass is 11 of 11, back within 30 s (about 4 to 6 s on a calm PC).
- `cdp.mjs`'s clicks first move the mouse onto their button through DevTools input: a click from script is no input and game reports do not count, so every copy would go Away at 60 s.
- On battery Windows throttles overlapping copies (dots 25 to 52 a second while the host's page idles), so a low count there is the PC, not the page.
- Ten copies: start the relay with `--Limits:PerAddress=40` too, since every copy comes from one address and the relay allows 20, then `-Friends 9` and `party.mjs <folder> 9 <game>`. Leave a minute between runs: the relay takes 10 joins a minute from one address, and a run straight after another hears `Too many tries, wait a minute and try again`. Once, a linked friend was never seated and heard `Could not connect` after 40 s; it has not come back.
- Closing the window during a party is checked with a posted `WM_CLOSE`: `End the Party` with `Every friend goes home`, No keeps the window and the party, Yes closes it, and a second close while it asks ends anyway.

## Playing Against A Bot

`node Tests/bot.mjs` (`-NoBuild` and `-Server` pass on to `Start-Copies.ps1`) starts a host and a muted bot friend, Amy: click Host Party and the bot joins the code it shows, readies after each lobby, and in a game wanders, clicks and dashes now and then.

## The Guide's Pictures

`node Tests/guide.mjs` builds the scripts and serves `wwwroot`, `LetsShared.Look`'s `wwwroot` under `/_content/LetsShared.Look` and `Tests/guide.html` to headless Edge, which draws each game on the real board on a fake clock with six bots (the host Sam and five friends) at the moment its `shots` entry sets: the phase, the ms into play, a seed, bots that react to a signal, and a `circuit` of spots to run. It writes `wwwroot/Guide/<id>.webp` at 1280 by 720 and each board alone as `<board>.webp` for the lobby: 37 pictures, about 1 MB.

- `guide.html` links `Look.css` for Nunito; without it the text falls back to Segoe UI with no error.
- One fake clock runs across the shots, so a picture's moment depends on the games drawn before it. The committed set draws Jaywalk, Lap Dash and Treasure Trail each alone (`--only <id>`) and the rest in one full run.
- It closes its Edge when done and takes ports from 9500, clear of the copies': a leftover Edge once took a copy's port.
- `--only` picks games, `--out` another folder, `--wait` and `--seed` another moment or layout. `--time` instead plays 10 s of each game and prints what a frame and a host beat cost against a frame's 16.7 ms, with the six bots or `--count 10`; frames draw in about 0.4 to 1.5 ms on average.
- The lines must fit under each picture from a 1536 by 864 screen up: open the Games Guide in a copy, set that size over DevTools (`Emulation.setDeviceMetricsOverride`) and check that no game's lines run past the dialog.

## The Demo

`Demo.webp`, the README's one picture, is made again only when a screen it shows changed; v1.0.8's is there now (539 frames, 51 s, 4.2 MB). Sam hosts three friends, all bots on four sandboxed copies: Host Party, the friends joining, a new look, Treasure Trail with its board's picture, Ready; a Short party with the board between the mini games (the first mini game from its choice through its results, the first seconds of the others, two whole board turns and the moves of turns 4 and 7); the podium, the awards and End Party. The tooling lives in a scratchpad and is written again each time:

- The host's page is filmed over DevTools (`Page.startScreencast`, JPEG 90, every frame, a 1280 by 771 page at 125% set with `Emulation.setDeviceMetricsOverride` and scaled back) only while a highlight runs, the clips cut by phase from `letsPlay.peek()`; the friends' pages draw at 480 by 300, since four full pages and the film stall the host's.
- A run of frames in which no pixel moved past 24 of 255 rests 0.45 s at most, the film plays 1.5 times faster, sampled at 12 frames a second with repeats merged, and ends on its last shot held 2.2 s, written as an animated WebP with Pillow at quality 75.
- The bots steer each page along its own curve, rest at an edge while a panel shows, click once on the ready screen a moment apart, click now and then in the pointing games and dash in the running ones; a choosing friend clicks one of the two rows, Sam's choices and every board pick run out on their timers, and every copy is muted (`letsPlayVolume(0, 0)`).
- Every page acts as if its mouse were captured (`pointerLockElement` reads the board except inside a pointer event), so the capture notice stays off. A soft white pointer, in the filmed page only, glides to the clicks the board does not draw: Host Party, the look, the Game select, Ready and End Party.
- Film with nothing else busy on the PC, which drops frames, and after the copies test, since that build is what it films.

## A Real Install Update

Only when the shared updater or LetsPlay's install code changed; otherwise the release's signature check is enough. It uses Release exes on a PC with the previous version installed. A Release build has no DevTools, so it is driven with UI Automation (InvokePattern by button name; a dialog's close buttons are all named Close) and seen through `PrintWindow` flag 2.

- The previous version is a test build: `dotnet publish LetsPlay.Desktop -c Release -p:Version=<previous> -p:SourceRevisionId=<the owner's SeenCommit>` into a folder of its own. Started through `explorer.exe` it installs over the owner's copy and writes the Desktop shortcut, which goes again after. To place its window on the test screen change only the settings' `Window` block, and put it back after.
- The installed copy offers the new release at start, once GitHub shows it (about 1.5 minutes after the release). Update Now downloads it in whole megabytes, says `Starting…`, passes the three proofs, swaps the names and starts the new version, which deletes the old exe once its page rendered. The log reads `Checked For Updates`, `Downloaded An Update`, `Started An Update` and `Deleted An Older Version`.
- The new version's first start shows What Changed with the commit titles since the last one shown, then checks for updates.
- `--uninstall` closes an open copy and leaves nothing of LetsPlay but `settings.json`; a copy still running after 5 s makes it refuse. Windows 11's message box shows no button to UI Automation, so a `WM_CLOSE` answers it.
