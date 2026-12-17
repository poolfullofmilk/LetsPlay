# Verify

How to run each LetsPlay test and what a pass looks like. Which tests a change needs is in `CLAUDE.md`, Build And Check.

## Screens

A window a test opens goes on the screen the owner is not using. On the gaming PC that is the right, vertical monitor (`-Display Right`), and any step that takes the mouse or the foreground is asked first; on the work laptop only its own left, small screen (`-Display Left`), never the big right one, and behind every other window, so the owner keeps the focus. Windows renumbers screens when a dock changes, so the scripts name them by side, and a window opened any other way, the installed app's too, is moved there first. Ten copies run on the gaming PC only.

## The Session Layer

`dotnet run Tests/Party.cs` starts a local relay from `../LetsRelay/LetsRelay/bin/Debug/net11.0` (build LetsRelay from an up to date `master` first; nothing else may hold port 5181) and checks a host and three friends: the room, joins one by one and at once, sealed talk both ways, a wrong code burning the code with friends kept, the relay restarting mid party and every link coming back under new keys, two friends linked by a handover's key alone, a goodbye, Lock, Open, Full and New Code. A pass is 33 of 33.

## The Games

`npm test` (`node Tests/games.ts`) runs every game rule and the engine without a screen, every game with 10 players too. A pass is 1924 of 1924. `node Tests/games.ts <part>` runs only the files whose name holds it (`cursor`, `treasure`, `engine`, `SumoRing`) with the shared checks, and prints only what fails.

`Tests/Engine.ts` runs the real `Board.ts` and `Party.ts` on a fake clock, canvas and links with set delays and jitter: even glides and frames at every refresh rate, a page clock and lag that one slow packet cannot move, the host's fixed step and catch up, one snap a trip, a pointer judged on a wall's edge, seating, a link tried once more, `Amy 2`, looks claimed apart, the Length, a late joiner, a friend back, another version told so, the host seeing and answering no sooner than a friend, and the party handed on: one friend alone offline, the host leaving, coming back as a friend, the next host dropping dead. `node Tests/games.ts engine bytes` adds the bytes a second to one friend over 8 minutes of each game (with 10 players about 18 KB/s of dots and 1.5 KB/s of views and effects), and `notes` prints the host's log lines.

## The Whole App On Copies

Start the local relay in `../LetsRelay/LetsRelay/bin/Debug/net11.0`, then the copies from this repository:

```powershell
dotnet LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay -Display Right
node Tests/party.mjs <screenshot folder> 3 cursorParty
node Tests/rejoin.mjs <screenshot folder>
node Tests/handover.mjs <screenshot folder>
node Tests/frames.mjs
```

- `Start-Copies.ps1` builds Debug (`-NoBuild` skips it; the copies read `wwwroot/JS` from disk, so a script change needs a build) and starts a host and its friends (Sam, Amy, Ben, Cleo...), each in a sandbox under `%Temp%\LetsPlay Tests`, unfocused and muted, DevTools on ports 9401 and up. They tile the screen `-Display` names: the outermost on a side (`Left`, `Right`), a short name such as `DISPLAY2`, or else the primary, overlapping rather than shrinking below the window's least size. Without `-Server` they use the Azure relay; `-ForceTurn` makes every copy relay only, through Cloudflare TURN, which a local relay does not hand out.
- `party.mjs <folder> <friends> <game> [route]` checks the code, every friend joining at once, each route and ping in the lobby, the game starting on every page, dots at 60 a second, the pace with the host minimised, a mini game picked, readied and counted in with every friend showing on the host, a friend leaving after Leave Party's question, the others too, and the host ending with one friend left after End Party's. A pass is 10 of 10 for `cursorParty` or `treasureTrail`. The route a friend must show is `Direct|Relayed` unless given; give `Relayed` for copies started `-ForceTurn`.
- `rejoin.mjs <folder> [1 for -ForceTurn copies]` needs the same four copies: it kills Ben's during a mini game, restarts it and rejoins with the code, then checks the seat held meanwhile, the same seat back with no duplicate, the game shown again, and Cleo joining late, watching, then playing the next mini game. Amy then leaves and comes back with Rejoin alone. A pass is 12 of 12, back within 30 s (about 4 to 6 s on a calm PC).
- `handover.mjs <folder>` needs the same four copies: Sam hosts and leaves during a mini game, a friend hosts on with every seat kept, Sam joins with the new code in seat 0, the new host's app is killed and the other three play on (about 20 s), and one leaves and comes back with Rejoin alone. A pass is 6 of 6.
- `frames.mjs [titles] [width] [height] [seconds]` needs one copy (`Start-Copies.ps1 -Friends 0`) and a calm PC: it practises every mini game, or those named with commas, at 1920 x 1080 and wants 57 frames a second at full sharpness from each, and no kept picture cut off at its border. The graphics time a frame tells more than the frames on a fast PC: on the work laptop about 5 to 12 ms is normal, and a game above 15 drops frames there.
- `cdp.mjs`'s clicks first move the mouse onto their button through DevTools input: a click from script is no input and game reports do not count, so every copy would go Away at 60 s.
- On battery Windows throttles overlapping copies (dots 25 to 52 a second while the host's page idles), so a low count there is the PC, not the page. On the work laptop four copies run at 45 to 55 a second even plugged in.
- Ten copies: start the relay with `--Limits:PerAddress=40` too, since every copy comes from one address and the relay allows 20, then `-Friends 9` and `party.mjs <folder> 9 <game>`. Leave a minute between runs: the relay takes 10 joins a minute from one address, and a run straight after another hears `Wait a minute before you try again`. Once, a linked friend was never seated and heard `Could not connect` after 40 s; it has not come back.
- Closing the window during a party is checked with a posted `WM_CLOSE`: `End the Party` with `Every friend goes home`, No keeps the window and the party, Yes closes it, and a second close while it asks ends anyway.

## The Bots

Alone in a party, turn on Play with a Bot in the host's lobby. `node Tests/Games/Bots.ts <id> <players> <seeds>` plays a mini game, or a whole `cursorParty` or `treasureTrail` (a length after the seeds), with the app's own bots in every seat and prints each one's result: the quickest look at what a tuning change does.

## The Guide's Pictures

`node Tests/guide.mjs` builds the scripts and serves `wwwroot`, `LetsShared.Look`'s `wwwroot` under `/_content/LetsShared.Look` and `Tests/guide.html` to headless Edge, which draws each game on the real board on a fake clock with the app's own bots in all six seats (the host Sam and five friends) at the moment its `shots` entry sets: the phase, the ms into play and a seed. It writes `wwwroot/Guide/<id>.webp` at 1280 by 720 and each board alone as `<board>.webp` for the lobby: 84 pictures, about 8 MB. Cursor Party comes last, since its choosing screen shows two of the others from `wwwroot/Guide`: with `--out`, draw it again once they are copied there.

- `guide.html` links `Look.css` for Nunito; without it the text falls back to Segoe UI with no error.
- Each game is drawn on a fresh page with its own fake clock, so its moment is the same alone or in a full run.
- A shot waits for a real frame every 250 ms of play: all in one task, Edge's GPU queue fills and Treasure Trail came out black about every second time.
- It closes its Edge when done and takes ports from 9500, clear of the copies': a leftover Edge once took a copy's port.
- `--only` picks games, `--out` another folder, `--wait` and `--seed` another moment or layout. `--time` instead plays 10 s of each game and prints what a frame and a host beat cost against a frame's 16.7 ms, with the six bots or `--count 10`; frames draw in about 0.2 to 1.1 ms on the gaming PC and 1 to 3.5 ms on the work laptop, a beat in under 0.6 ms.
- The lines must fit under each picture from a 1536 by 864 screen up: open the Games Guide in a copy, set that size over DevTools (`Emulation.setDeviceMetricsOverride`) and check that no game's lines run past the dialog.

## The Screenshots

The README shows two screenshots side by side, `Screenshots/Lobby.png` (four players) and `Screenshots/Board.png` (a Treasure Trail turn). Retake one when the screen it shows changed. They come from the four copies above, Sam hosting Amy, Ben and Cleo: the host's page at 1600 x 900 and scale 1.6, so 2560 px wide (`Emulation.setDeviceMetricsOverride`, which lasts as long as its DevTools connection), each page's mouse moved over DevTools, and a picture taken about once a second to pick from.

## A Real Install Update

Only when the shared updater or LetsPlay's install code changed; otherwise the release's signature check is enough. It uses Release exes on a PC with the previous version installed. A Release build has no DevTools, so it is driven with UI Automation (InvokePattern by button name; a dialog's close buttons are all named Close) and seen through `PrintWindow` flag 2.

- The previous version is a test build: `dotnet publish LetsPlay.Desktop -c Release -p:Version=<previous> -p:SourceRevisionId=<the owner's SeenCommit>` into a folder of its own. Started through `explorer.exe` it installs over the owner's copy. To place its window on the test screen change only the settings' `Window` block, and put it back after.
- The installed copy offers the new release at start, once GitHub shows it (about 1.5 minutes after the release). Update Now downloads it in whole megabytes, says `Starting…`, passes the three proofs, swaps the names and starts the new version, which deletes the old exe once its page rendered. The log reads `Checked For Updates`, `Downloaded An Update`, `Started An Update` and `Deleted An Older Version`.
- The new version's first start shows What Changed with the commit titles since the last one shown, then checks for updates.
- `--uninstall` closes an open copy and leaves nothing of LetsPlay but `settings.json`; a copy still running after 5 s makes it refuse. Windows 11's message box shows no button to UI Automation, so a `WM_CLOSE` answers it.
