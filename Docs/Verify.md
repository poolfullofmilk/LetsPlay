# Verify

## The Session Layer

`dotnet run Tests/Party.cs` starts a local LetsRelay (built from `../LetsRelay`), then checks a host and three friends: the room, joins one by one and at once, sealed talk both ways, a wrong code burning the code with friends kept, the relay restarting mid party and every link coming back under new keys, a goodbye, Lock, Open and Full. All 21 pass.

## The Games

`node Tests/games.mjs` runs every game rule without a screen: 187 checks, 14 shared (runners, report rates and drawing), 86 Cursor Party (`Tests/Games/CursorParty.mjs`) and 87 Who's Driving (`Tests/Games/WhosDriving.mjs`, with the balance runs: honest teams finish about 86% of routes, with a Saboteur about 47%). `node Tests/games.mjs cursor` or `whos` runs one game.

## The Whole App On Copies

```powershell
dotnet ../LetsRelay/LetsRelay/bin/Debug/net11.0/LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
powershell -File Tests/Start-Copies.ps1 -Friends 3 -Server ws://localhost:5181/letsplay
node Tests/party.mjs <screenshot folder> 3 whosDriving
node Tests/rejoin.mjs <screenshot folder>
```

`Start-Copies.ps1` builds Debug and starts a host and its friends, each in a sandbox under `%Temp%\LetsPlay Tests` with its own name, tiled on the main monitor, unfocused, DevTools on ports 9401 and up. Leave out `-Server` to use the Azure relay; `-ForceTurn` makes every copy relay only, through Cloudflare TURN.

`party.mjs` checks the code, every friend joining at once, each route and ping in the lobby, the game starting on every page, dots at 60 a second, the pace with the host minimised, a friend leaving and the host ending the party. With `whosDriving` it also checks the driver moving the cursor everyone sees and pointer lock (11 checks), with `cursorParty` a mini game picked and warmed up and every friend showing on the host (10 checks). Both pass on the local relay, Cursor Party also through Azure (6 December 2026: dots 63 a second, 63 with the host minimised, pings 0 to 1 ms on one PC). The pointer lock step brings the driver's window to the front for a moment, since WebView2 refuses pointer lock to a page without native focus. A fourth argument names the route every friend must show: with copies started `-ForceTurn` and `Relayed`, both games pass through Cloudflare (6 December 2026: pings 16 to 20 ms, dots 63 a second, 63 minimised), and the live relay hands each link its own fresh credentials.

`party.mjs` confirms the dialogs a leaving friend and the host meet in a game (Leave Party and End Party each ask first), and the route chip reads Direct or Relayed.

`rejoin.mjs` needs the same four copies (a second argument of `1` when they run `-ForceTurn`, so the restarted friend matches): it kills Ben's copy during a mini game, restarts it in its sandbox and rejoins with the code, then checks the seat held meanwhile, the same seat back with no duplicate, the running game shown again, and Cleo joining late, watching, then playing the next mini game (11 checks, all pass through TURN, the rejoin in 3.9 s). It found two bugs, both fixed in `Party.js`: anyone joining during a game stayed on Joining, since the board was made before the page showed the party; and a friend back before the host noticed the old link drop got a second seat, so a same-name player silent for 3 s now counts as gone.
