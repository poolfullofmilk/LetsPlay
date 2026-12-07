# Verify

## The Session Layer

`dotnet run Tests/Party.cs` starts a local LetsRelay (built from `../LetsRelay`), then checks a host and three friends: the room, joins one by one and at once, sealed talk both ways, a wrong code burning the code with friends kept, the relay restarting mid party and every link coming back under new keys, a goodbye, Lock, Open and Full. All 21 pass.

## The Games

`node Tests/games.mjs` runs every game rule without a screen: 209 checks, 15 shared (runners, report rates and drawing), 95 Cursor Party (`Tests/Games/CursorParty.mjs`) and 99 Who's Driving (`Tests/Games/WhosDriving.mjs`, with the balance runs: honest teams finish about 87% of routes, with a Saboteur about 50%). `node Tests/games.mjs cursor` or `whos` runs one game.

## The Whole App On Copies

```powershell
dotnet ../LetsRelay/LetsRelay/bin/Debug/net11.0/LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay
node Tests/party.mjs <screenshot folder> 3 whosDriving
node Tests/rejoin.mjs <screenshot folder>
```

`Start-Copies.ps1` builds Debug and starts a host and its friends, each in a sandbox under `%Temp%\LetsPlay Tests` with its own name, tiled on the main monitor, unfocused, DevTools on ports 9401 and up. A tile never goes below the window's least size (960 by 600 at the monitor's scale); the tiles overlap instead, since a smaller tile grew to the right and down onto the next monitor (four copies at 125% on a 1080p screen reached x 2160 until 7 December 2026). Leave out `-Server` to use the Azure relay; `-ForceTurn` makes every copy relay only, through Cloudflare TURN.

`party.mjs` checks the code, every friend joining at once, each route and ping in the lobby, the game starting on every page, dots at 60 a second, the pace with the host minimised, a friend leaving and the host ending the party. With `whosDriving` it also checks the driver moving the cursor everyone sees and pointer lock (11 checks), with `cursorParty` a mini game picked and warmed up and every friend showing on the host (10 checks). Both pass on the local relay, Cursor Party also through Azure (6 December 2026: dots 63 a second, 63 with the host minimised, pings 0 to 1 ms on one PC). The pointer lock step brings the driver's window to the front for a moment, since WebView2 refuses pointer lock to a page without native focus. A fourth argument names the route every friend must show: with copies started `-ForceTurn` and `Relayed`, both games pass through Cloudflare (6 December 2026: pings 16 to 20 ms, dots 63 a second, 63 minimised), and the live relay hands each link its own fresh credentials.

Every click of `cdp.mjs` (`clickText`) first moves the real mouse onto its button: a click from script is no input, and since game reports stopped counting as input, every copy went Away 60 s in and Who's Driving skipped its claims, talk and vote (7 December 2026).

`party.mjs` confirms the dialogs a leaving friend and the host meet in a game (Leave Party and End Party each ask first), and the route chip reads Direct or Relayed.

`rejoin.mjs` needs the same four copies (a second argument of `1` when they run `-ForceTurn`, so the restarted friend matches): it kills Ben's copy during a mini game, restarts it in its sandbox and rejoins with the code, then checks the seat held meanwhile, the same seat back with no duplicate, the running game shown again, and Cleo joining late, watching, then playing the next mini game (11 checks, all pass through TURN, the rejoin in 3.9 s). It found two bugs, both fixed in `Party.js`: anyone joining during a game stayed on Joining, since the board was made before the page showed the party; and a friend back before the host noticed the old link drop got a second seat, so a same-name player silent for 3 s now counts as gone.

On 7 December 2026 (v1.1, the Azure relay, four copies on one PC): Cursor Party 10 of 10 (dots 64 a second, 63 minimised), `rejoin.mjs` 11 of 11, Who's Driving 11 of 11 on the last two runs (dots 63, 61 and 63 minimised) after 10 of 11 on four earlier ones. Their one miss was the pace with the host minimised, 36 to 47 a second against the 45 asked, with dots at 37 to 58, while Cursor Party held 63 every time. A profile of the host's page in a Who's Driving game shows it 78 to 89% idle and sending 62 to 65 a second in roles and in the drive, so the dips belong to four copies drawing a first board on one busy PC, not to the game.

`rejoin.mjs` started the moment the copies answered found a start race the same day: `Party.js` is a module and loads a moment after the page, so Host Party clicked in that moment called a `letsPlay.start` that did not exist yet, the failure was only logged, and every friend then read Could Not Connect. The app now starts a party through `letsPlayStart` in `Page.js`, which waits for the module; two runs with no wait pass 11 of 11. One late joiner in about fifteen still failed to connect over WebRTC for no reason found here (the relay let them in, the page never linked); a second try got in.

Closing the window during a party is checked by hand with a posted `WM_CLOSE`: the End The Party dialog shows with its red button, Cancel keeps the window and the party, End Party closes it, and a second close while the dialog shows ends anyway.

Two bot runs play whole games on the copies with real mouse events, one page each: a Cursor Party of six mini games and a Who's Driving round, with no page error in either (7 December 2026).

## The Demo

`Demo.webp` at the repository root is the README's one picture: a host and three friends, played by bots on four sandboxed copies, from Host Party through all six mini games, a round of Who's Driving and End Party. The host's page is filmed over the DevTools protocol (`Page.startScreencast`, JPEG 90, 1280 wide) only while a highlight runs, a few seconds of each phase; the film is then shortened (nothing rests longer than 0.45 s), played 1.5 times faster, sampled at 12 frames a second and written as an animated WebP with Pillow, the last frame held 2.2 s. Two aids exist only in the filmed page: a soft white pointer that follows the lobby clicks, and the Click To Capture Your Mouse notice kept off the board, since bots steer with plain mouse moves where a person clicks once. Make it fresh for a release whose screens changed.

## Install And Updates

Checked by hand with Release exes on the work laptop on 7 December 2026 (`Docs/Release.md` says how each part works):

- A `LetsPlay_v1.0.0.exe` test build started from a download folder installed itself to `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, wrote the Start menu shortcut (in `01 Apps`, which exists here), the Desktop shortcut and the Apps entry (`DisplayVersion` 1.0, the uninstall line), deleted the download and every older unpacked copy, and checked for updates.
- `LetsPlay_v1.0.1.exe` started while that install ran took over: the old copy exited on the `Exit` signal, the new exe took the name, the old one was deleted and the Apps entry read 1.0.1.
- The Debug self test holds a known signature of the update key and fails on a changed byte, a missing or broken signature and a wrong version.
- After v1.0.1 went up, the 1.0.0 test build put in the install folder offered it at start; Update Now (pressed through UI Automation, a Release build has no DevTools port) downloaded it in 5.9 s, passed the checksum, the signature and the version, swapped the names and started v1.0.1, which deleted the old exe.
- `--uninstall` closed the running copy and removed the install folder, both shortcuts, the Apps entry and the logs, and kept `settings.json`. It left `%LocalAppData%\LetsPlay\WebView2` behind, still held by the browser for a moment after the app; from the release after v1.0.1 the hidden `cmd` removes that folder too, four seconds later.
