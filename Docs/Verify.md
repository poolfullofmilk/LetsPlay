# Verify

Which tests a change needs is in `CLAUDE.md`, Build And Check.

## Screens

- A test window opens on the screen the owner is not using, behind everything (the owner). Of several copies only the host's shows, in the middle of that screen, the friends' are minimised (the owner). Gaming PC: the right, vertical monitor (`-Display Right`), and any step taking mouse or foreground is asked first. Work laptop: its own left, small screen (`-Display Left`), never the big one.
- Windows renumbers screens when a dock changes, so scripts name them by side. A window opened any other way, the installed app's too, is moved there first.
- Ten copies run on the gaming PC only.

## Session And Games

- `dotnet run Tests/Party.cs` starts a local relay from `../LetsRelay/LetsRelay/bin/Debug/net11.0`: build LetsRelay from an up to date `master` first, and nothing else may hold port 5181.
- `npm test` runs every game rule and the engine without a screen. `node Tests/games.ts <part>` runs the files whose name holds it and prints only failures.
- `node Tests/games.ts engine bytes` adds the bytes a second to a friend, `notes` the host's log lines.
- `node Tests/Games/Bots.ts <id> <players> <seeds>` plays a mini game, or a whole `cursorParty` or `treasureTrail` (a length after the seeds), with bots: the quickest look at a tuning change.

## The Whole App On Copies

Relay first, in its `bin/Debug/net11.0`, then the copies from this repository:

```powershell
dotnet LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1 "--Data=$env:TEMP\LetsRelay"
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay -Display Right
node Tests/party.mjs <screenshot folder> 3 cursorParty
node Tests/rejoin.mjs <screenshot folder>
node Tests/handover.mjs <screenshot folder>
node Tests/frames.mjs
```

- `Start-Copies.ps1` builds Debug (`-NoBuild` skips it). Copies read `wwwroot/JS` from disk, so a script change needs a build.
- Each copy is sandboxed under `%Temp%\LetsPlay Tests`, muted, DevTools on 9401 and up. Without `-Server` they use the Azure relay and keep their likes to themselves, or tests would vote for good (`Likes.Ask`). `-ForceTurn` is relay only through Cloudflare TURN, which a local relay does not hand out.
- `party.mjs <folder> <friends> <game> [route]` wants route `Direct|Relayed` unless given: give `Relayed` for `-ForceTurn` copies.
- `rejoin.mjs <folder> [1 for -ForceTurn]` and `handover.mjs <folder>` need the same four copies.
- `frames.mjs [titles] [width] [height] [seconds] [quality]` (Maximum unless given) needs one copy (`-Friends 0`) and a calm PC, and wants 57 frames a second at full sharpness. Graphics time a frame says more than frames on a fast PC: on the work laptop 5 to 12 ms is normal, over 15 drops frames.
- `cdp.mjs` moves the real DevTools mouse before clicks: a click from script and game reports are no input, so copies would go Away at 60 s.
- A low dot rate on battery or with four copies on the work laptop is Windows throttling the PC, not the page.
- Ten copies: relay with `--Limits:PerAddress=40` (one address, limit 20), `-Friends 9`. Leave a minute between runs: the relay takes 10 joins a minute from one address.
- Closing the window during a party is checked with a posted `WM_CLOSE`.

## The Guide's Pictures

- `node Tests/guide.mjs` draws each game, then each map, in headless Edge on a fake clock with bots, at the moment its `shots` entry sets, into `wwwroot/Guide`.
- Cursor Party is drawn last, its screen shows two other pictures: with `--out`, draw it again once they are copied into `wwwroot/Guide`.
- `--only` picks games and maps, `--out` a folder, `--wait`, `--seed`, `--count`, `--map` and `--weather night` another moment, layout, party, board or weather, `--quality Low` another quality (else Medium), `--full` a PNG as large as the board.
- `--old` draws the painting a PC without WebGL2 shows, as `<id>-old.webp`: with the same `--out` it lies beside the picture with toys. A place or a rule is looked at in both.
- `--worker` (games only) lets a worker send the toys as in the app and prints what play asked it for, by the second: all that is not laid ahead on purpose stands there painted at first. `--wait 60000` plays a whole game.
- `--time` prints what a frame and a host beat cost in script, with `--worker` as in the app, without it the toys are built within the frames.
- `guide.html` links `Look.css` for Nunito, or text silently falls back to Segoe UI.
- A shot waits for a real frame every 250 ms of play, or Edge's GPU queue fills and Treasure Trail comes out black.
- `node Tests/bench.mjs <script> <folder>` runs a script beside the modules of `Games/Toy` in headless Edge and saves the `pictures` it returns: the quickest look at one model.
- `bench.mjs` uses ports from 9500 on, clear of the copies', `guide.mjs` any free one.
- Check that no guide lines run past the dialog in a copy at 1536 by 864 (`Emulation.setDeviceMetricsOverride`).

## The Screenshots

`Screenshots/Lobby.png` (four players) and `Screenshots/Board.png` (a Treasure Trail turn), retaken only when their screen changed. From four copies: the host's page at 1600 x 900 and scale 1.6 (the override lasts as long as its DevTools connection), each page's mouse moved over DevTools, a picture about every second to pick from.

## A Real Install Update

Only when the shared updater or install code changed. It uses Release exes on a PC with the previous version installed.

- A Release build has no DevTools: drive it with UI Automation (InvokePattern by button name, every dialog close button is named Close) and see it through `PrintWindow` flag 2.
- Build the previous version with `dotnet publish LetsPlay.Desktop -c Release -p:Version=<previous> -p:SourceRevisionId=<the owner's SeenCommit>` into its own folder. Started through `explorer.exe` it installs over the owner's copy.
- To place its window change only the settings' `Window` block, and put it back.
- The copy offers the release at start about 1.5 minutes after it is out. The log reads `Checked For Updates`, `Downloaded An Update`, `Started An Update`, `Deleted An Older Version`.
- `--uninstall` closes an open copy and leaves only `%AppData%\LetsPlay`. Windows 11's message box shows no button to UI Automation, so a `WM_CLOSE` answers it.
