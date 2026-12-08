# Verify

## The Session Layer

`dotnet run Tests/Party.cs` starts a local LetsRelay (built from `../LetsRelay`), then checks a host and three friends: the room, joins one by one and at once, sealed talk both ways, a wrong code burning the code with friends kept, the relay restarting mid party and every link coming back under new keys, a goodbye, Lock keeping the code and telling a join it is locked, Open with the same code, Full telling a join it is full with the code kept, and New Code. All 21 pass.

## The Games

`node Tests/games.ts` runs every game rule without a screen: 543 checks, 16 shared (runners, report rates and drawing), 121 for Cursor Party and its first six mini games (`Tests/Games/CursorParty.ts`, a whole Long party of 12 of the 22 among them), 284 for the sixteen newer mini games (one file each in `Tests/Games`, 13 to 26 checks), 102 Who's Driving (`Tests/Games/WhosDriving.ts`, with the balance runs: honest teams finish about 87% of routes, with a Saboteur about 50%, and the stored route seconds checked against a fresh search) and 20 for the engine. `node Tests/games.ts <part>` runs the files whose name holds it (`cursor`, `whos`, `engine`, `SumoRing`), the 16 shared with them. `npm run check` types the page and these checks (`Tests/tsconfig.json`, never emitted), and CI also searches every script for `any` and `@ts-` comments, which the compiler allows.

## The Engine

`Tests/Engine.ts` runs the real `Board.ts` and `Party.ts` on a fake clock, canvas and links, with set delays and jitter. `node Tests/games.ts engine bytes` adds the bytes a second to one friend over a whole Cursor Party, `notes` prints the host's log lines. Run on the laptop's code first (4 of 14 passed), then on Part B (7 December 2026, the gaming PC):

- A glided runner's largest step between frames went from 45 px to 15.2 (15 is one even frame at runner speed) with dots 20 to 60 ms late.
- A friend's runner seen by the host and another friend, every move 10 to 20 ms late both ways: steps of 30 px every other frame with reports at 30 a second, 15.6 and 15.8 px at most with stamped reports at 60. At 0 to 25 ms of jitter each way the friend's page catches up 42 px now and then, the limit of the fixed 50 ms glide.
- Frames on a 60, 144, 165, 240 and 360 Hz screen: 60, 144, 165, 120 and 120 a second, each gap the same.
- One 300 ms late dot moved the page clock 26.1 ms, now 0; one 300 ms ping among 20 ms ones pushed lag from 26 to 150, now nothing.
- The host steps 16.7 ms each (was whatever `setInterval` gave), 5 at once after a 300 ms hitch.
- One lava splash per dip at 0, 20, 50 and 80 ms one way; a never connecting link tried once more; a second Amy shows as `Amy 2`; a late joiner's first view holds view and secret (716 bytes); a friend back keeps the seat; another protocol is told `mismatch`; only the host sets the Length, which resets every Ready and reaches every page's game.
- Bytes a second to one friend: 4 players 14.3 KB/s views and 9.7 dots before patches, 3.9 and 8.8 now; 8 players 23.9 and 16.8 before, 6.2 and 14.9 now. A report is about 90 bytes, so a friend sends about 5 KB/s at 60 a second.

## The Whole App On Copies

```powershell
dotnet ../LetsRelay/LetsRelay/bin/Debug/net11.0/LetsRelay.dll --contentRoot . --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay
node Tests/party.mjs <screenshot folder> 3 whosDriving
node Tests/rejoin.mjs <screenshot folder>
```

`Start-Copies.ps1` builds Debug (`-NoBuild` skips it, and since the copies read `wwwroot/JS` from disk, a script change needs a build first) and starts a host and its friends, each in a sandbox under `%Temp%\LetsPlay Tests` with its own name, tiled on the main monitor or the one `-Display` names by its short name (`DISPLAY2`), unfocused, DevTools on ports 9401 and up. A tile never goes below the window's least size (960 by 600 at the monitor's scale); the tiles overlap instead, since a smaller tile grew to the right and down onto the next monitor (four copies at 125% on a 1080p screen reached x 2160 until 7 December 2026). Leave out `-Server` to use the Azure relay; `-ForceTurn` makes every copy relay only, through Cloudflare TURN.

`party.mjs` checks the code, every friend joining at once, each route and ping in the lobby, the game starting on every page, dots at 60 a second, the pace with the host minimised, a friend leaving and the host ending the party. With `whosDriving` it also checks pointer lock, then the captured driver moving the cursor everyone sees (11 checks; since 8 December 2026 an uncaptured mouse steers nothing, so the test captures first, waits until that copy holds the wheel again and steers with pointer events carrying movement), with `cursorParty` a mini game picked and warmed up and every friend showing on the host (10 checks). Both pass on the local relay, Cursor Party also through Azure (6 December 2026: dots 63 a second, 63 with the host minimised, pings 0 to 1 ms on one PC). The pointer lock step brings the driver's window to the front for a moment, since WebView2 refuses pointer lock to a page without native focus. A fourth argument names the route every friend must show: with copies started `-ForceTurn` and `Relayed`, both games pass through Cloudflare (6 December 2026: pings 16 to 20 ms, dots 63 a second, 63 minimised), and the live relay hands each link its own fresh credentials.

Every click of `cdp.mjs` (`clickText`) first moves the mouse onto its button through DevTools input inside the page, never the real mouse: a click from script is no input, and since game reports stopped counting as input, every copy went Away 60 s in and Who's Driving skipped its claims, talk and vote (7 December 2026).

On the gaming PC on 7 December 2026, local relay, right monitor, four copies:

- Before the smoothness work: Who's Driving 11 of 11 (dots 60 a second, 60 with the host minimised, the cursor moved 391 px for everyone).
- Through Cloudflare TURN on the Azure relay (`-ForceTurn`, `Relayed`): Cursor Party 10 of 10 (pings 19 to 20 ms, dots 60, 60 minimised), `rejoin.mjs` 11 of 11, back in 4.1 s. The minute lines read pings 17 ms (14 to 22), 76 frames, 60 ticks (the slowest 58 ms) and 60 dots a second (the longest wait 72 ms). Smoothness by eye is the owner's to judge.
- After it (stamped reports at 60 a second, even frames): Cursor Party 10 of 10, `rejoin.mjs` 11 of 11 (4.4 s), Who's Driving 11 of 11 (dots 61, 61 minimised). The minute line on the 243 Hz monitor reads 120 frames a second, the slowest 12 to 13 ms, where it read 78 with the slowest 19 to 94 ms.
- The relay restarted mid game with `Latest=9.9`: three friends kept 60 dots a second and all four players for 32 s over WebRTC.
- A fifth copy, relay only on the local relay, which hands out no TURN: the host logged `Found The Link To A Joining Friend New After 16s (ICE New, Gathering Complete, Signaling Stable), Trying Once More`, the friend `Found The Link To The Host Made Again, It Was New (...)`, and read Could Not Connect, Check The Internet On Both PCs at 45 s.
- Twenty late joins during a Cursor Party: 18 got in within 0.3 to 1.3 s, all direct, the 20th met the relay's own limit (Too Many Tries after 19 joins in under 2 minutes, by design), and the 9th click never reached the app; 8 quick joins straight after all got in. No WebRTC failure in 26 joins.

`party.mjs` confirms the dialogs a leaving friend and the host meet in a game (Leave Party and End Party each ask first), and the route chip reads Direct or Relayed. A host alone ends at once: on 7 December 2026 four copies played 80 s of Cursor Party on the gaming PC, End Party asked with friends in, then the host hosted alone and ended with no dialog. The same run read the new log lines on host and friend: seats, each route in full (`Direct Over UDP (host To host)`), the page's check (`AMD Radeon RX 9070 XT ... D3D11`, 1440x2560 at 243 Hz, a 16 ms timer every 15.9 ms), a mini game with its places, and the minute line (pings 0 to 5 ms, 77 frames, 62 ticks and 62 dots a second, the slowest 18 to 19 ms). Measured at the very start of a party with four copies joining, the same check read a 16 ms timer every 34.5 to 76.9 ms, so it waits 5 s for a calm page.

`rejoin.mjs` needs the same four copies (a second argument of `1` when they run `-ForceTurn`, so the restarted friend matches): it kills Ben's copy during a mini game, restarts it in its sandbox and rejoins with the code, then checks the seat held meanwhile, the same seat back with no duplicate, the running game shown again, and Cleo joining late, watching, then playing the next mini game (11 checks, all pass through TURN, the rejoin in 3.9 s). It found two bugs, both fixed in `Party.ts`: anyone joining during a game stayed on Joining, since the board was made before the page showed the party; and a friend back before the host noticed the old link drop got a second seat, so seats now match on the install (`InstallId`), never the name.

On 7 December 2026 (v1.1, the Azure relay, four copies on one PC): Cursor Party 10 of 10 (dots 64 a second, 63 minimised), `rejoin.mjs` 11 of 11, Who's Driving 11 of 11 on the last two runs (dots 63, 61 and 63 minimised) after 10 of 11 on four earlier ones. Their one miss was the pace with the host minimised, 36 to 47 a second against the 45 asked, with dots at 37 to 58, while Cursor Party held 63 every time. A profile of the host's page in a Who's Driving game shows it 78 to 89% idle and sending 62 to 65 a second in roles and in the drive, so the dips belong to four copies drawing a first board on one busy PC, not to the game.

With the sixteen mini games (v1.0.3, the gaming PC, the local relay, right monitor, 7 December 2026): Cursor Party 10 of 10, `rejoin.mjs` 11 of 11 and Who's Driving 11 of 11, after a first run that missed only the cursor check (it moved 30 px, 185 px on the next run). The choosing panel's lineup showed both rows of eight, the games played greyed and two unplayed ones offered.

With the twenty-two mini games (v1.0.4, the work laptop, the local relay, the left screen `DISPLAY1`, 8 December 2026): Cursor Party 10 of 10 (dots 58 to 59 a second, 57 minimised), Who's Driving 11 of 11 (dots 60, 60 minimised, the captured driver moved the cursor 178 px for everyone) and `rejoin.mjs` 11 of 11 (back in 5.3 s), run again after the canvas consistency sweep. The scripts read the party code from Your Party in the lobby (`.code-row .tabular`) and from the app bar in a game, where it moved that day. Run again with the review's fixes that afternoon, on battery with the laptop undocked: Cursor Party 10 of 10 (dots 46 a second, 58 minimised), Who's Driving 11 of 11 (dots 59, 60 minimised, 228 px) and `rejoin.mjs` 11 of 11 (back in 11.2 s). On battery Windows throttles the overlapping copies: dots ran 25 to 52 a second from run to run while a profile showed the host's page 91% idle, so a low count there is the PC, not the page. Two scripts became steadier that day. `party.mjs` finds each copy's window once (the search took 10 s on battery), then captures the driver's mouse and moves it within one leg, again in a later leg when another window takes the front (MQTT Explorer and Claude both did, which ended the capture). `rejoin.mjs` presses Ready only once the host's lobby shows both friends linked, as `party.mjs` does: a slow PC drew the lobby late, the Ready came too soon and the game never started.

`rejoin.mjs` started the moment the copies answered found a start race the same day: `Party.ts` is a module and loads a moment after the page, so Host Party clicked in that moment called a `letsPlay.start` that did not exist yet, the failure was only logged, and every friend then read Could Not Connect. The app now starts a party through `letsPlayStart` in `Page.ts`, which waits for the module; two runs with no wait pass 11 of 11. Later that day it failed the same way one step earlier: Blazor showed Host Party while the document was still loading, before `Page.js` had run, and the click found no `letsPlayStart` (the host logged `Failed To Call letsPlayStart, JSException`). `Page.js` now loads before `blazor.webview.js`. One late joiner in about fifteen then failed to connect over WebRTC; a link never up in 15 s is now made once more, and 26 joins on the gaming PC met no such failure.

Closing the window during a party is checked by hand with a posted `WM_CLOSE`: the End The Party dialog shows with its red button, Cancel keeps the window and the party, End Party closes it, and a second close while the dialog shows ends anyway.

Two bot runs play whole games on the copies with real mouse events, one page each: a Cursor Party of six mini games and a Who's Driving round, with no page error in either (7 December 2026).

The even shadows were compared before and after on a page that draws pillars, runners with name tags, an It ring and a panel, at full size and zoomed in, then in the app's lobby, the choosing panel and a mini game on two copies (7 December 2026).

## Playing Against A Bot

`node Tests/bot.mjs` (`-NoBuild`, `-Server` passed to `Start-Copies.ps1`) starts a host and one friend, Amy, a bot: click Host Party in the host's window and the bot joins the code it shows, readies a moment after each lobby, and in a game wanders the board, clicking and dashing now and then, muted. On the work laptop, which has only .NET 10 system wide, .NET 11 lives apart in `%LocalAppData%\dotnet11` and the shell sets `DOTNET_ROOT` and `PATH` to it first (8 December 2026: it joined, readied and played a Cursor Party mini game).

## The Demo

`Demo.webp` at the repository root is the README's one picture: a host and three friends, played by bots on four sandboxed copies, from Host Party, a new look and Ready through six of the twenty-two mini games (two choices, each countdown and the first seconds of play), the podium and the awards, a round of Who's Driving and End Party. The host's page is filmed over the DevTools protocol (`Page.startScreencast`, JPEG 90, every second frame, a 1280 by 771 page at 125% set with `Emulation.setDeviceMetricsOverride`) only while a highlight runs, a few seconds of each phase, and the friends' pages are drawn at 480 by 300 the same way: on the work laptop four full pages and the film stalled the host's page for seconds. The film is then shortened (nothing rests longer than 0.45 s), played 1.5 times faster, sampled at 12 frames a second and written as an animated WebP with Pillow at quality 75 (80 came to 3.5 MB), the last frame held 2.2 s. The bots steer each page along its own curve, rest at the board's edge while a panel shows, click now and then in the pointing games and dash in the running ones; a chooser offered one of the six newest mini games or Cash Out clicks its row, other choices, claims and votes run out on their timers, and every copy is muted, its `AudioContext` a silent stand-in. Every page acts as if its mouse were captured, so the `Click to capture your mouse` notice stays off the board where a person would click once and a friend's leg of Who's Driving steers (an uncaptured mouse steers nothing since 8 December 2026); pointer events still read the aim where the mouse is, since faked movement drifted off the curves. The one aid seen only in the filmed page is a soft white pointer that follows the clicks the board does not draw: the lobby, a choice and End Party. Make it fresh, with nothing else busy on the PC (it drops the film's frames), for a release whose screens changed (last for v1.0.4; the tooling lives in a scratchpad, so it is written again each time).

## Install And Updates

Checked by hand with Release exes on the work laptop on 7 December 2026 (`Docs/Release.md` says how each part works):

- A `LetsPlay_v1.0.0.exe` test build started from a download folder installed itself to `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, wrote the Start menu shortcut (in `01 Apps`, which exists here), the Desktop shortcut and the Apps entry (`DisplayVersion` 1.0, the uninstall line), deleted the download and every older unpacked copy, and checked for updates.
- `LetsPlay_v1.0.1.exe` started while that install ran took over: the old copy exited on the `Exit` signal, the new exe took the name, the old one was deleted and the Apps entry read 1.0.1.
- The Debug self test holds a known signature of the update key and fails on a changed byte, a missing or broken signature and a wrong version.
- After v1.0.1 went up, the 1.0.0 test build put in the install folder offered it at start; Update Now (pressed through UI Automation, a Release build has no DevTools port) downloaded it in 5.9 s, passed the checksum, the signature and the version, swapped the names and started v1.0.1, which deleted the old exe.
- `--uninstall` closed the running copy and removed the install folder, both shortcuts, the Apps entry and the logs, and kept `settings.json`. It left `%LocalAppData%\LetsPlay\WebView2` behind, still held by the browser for a moment after the app; from the release after v1.0.1 the hidden `cmd` removes that folder too, four seconds later.

And on the gaming PC with the owner's own v1.0.1 install, right after v1.0.2 went up the same evening:

- v1.0.1 offered v1.0.2 at start; Update Now (UI Automation again) had v1.0.2 running 6.5 s later. v1.0.1's dialog has the bar alone, so the megabytes and the percent first show on the update after v1.0.2.
- v1.0.2's first start showed no What Changed and stored `SeenCommit` and an `InstallId`. With `SeenCommit` set three commits back, the next start showed `Updated To v1.0.2` with the three titles, newest first.
- `--uninstall` closed the open copy and said `LetsPlay Is Uninstalled`; eight seconds after OK nothing of LetsPlay was left but `settings.json`, the browser profile and the unpacked files included. Windows 11's message box shows no button to UI Automation; a `WM_CLOSE` answers it.
- The release exe, alone in an empty folder, then installed itself with both shortcuts and the Apps entry at 1.0.2, deleted itself and opened, with no What Changed and no offer.

And again with that install, right after v1.0.3 went up on 8 December 2026:

- v1.0.2 offered v1.0.3 at start; Update Now (UI Automation) downloaded it in 4.8 s and had v1.0.3 running 2.5 s later, which deleted v1.0.2 and its unpacked files.
- v1.0.3's first start moved `SeenCommit` to the release commit, the step that shows What Changed, and checked for updates 3.5 s after starting, once that dialog had closed (0.9 s on a start with nothing to show).
- `--uninstall` with no copy open left nothing of LetsPlay but `settings.json`: no install folder, shortcut, Apps entry, logs or browser profile.
- The release exe, alone in an empty folder, then installed itself with both shortcuts and the Apps entry at 1.0.3, deleted itself and opened from the install folder, with no What Changed and no offer.

And on the work laptop's v1.0.3 install, right after v1.0.4 went up on 8 December 2026:

- v1.0.3 offered v1.0.4 1.7 s after starting; Update Now (UI Automation) downloaded it in 14.9 s and had v1.0.4 running 7.6 s later. Its first start deleted v1.0.3's unpacked files, said `Updated to v1.0.4` once and only then, after its first render, deleted the older `LetsPlay_v1.0.3.exe`, then checked for updates and offered nothing.
- `--uninstall` with that copy open closed it, showed its message box (a `WM_CLOSE` answered it) and left nothing of LetsPlay but `settings.json` a few seconds later: no install folder, shortcut, Apps entry, logs or browser profile.
- The release exe, alone in an empty folder, then installed itself with both shortcuts and the Apps entry at 1.0.4, deleted itself and opened from the install folder, with no notice and no offer.
