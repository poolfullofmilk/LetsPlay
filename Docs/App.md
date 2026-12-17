# The App Around The Games

The party, the lobby, installing, data and security.

## The Party

- One code for 2 to 10. A wrong code or a join that never finished burns it and shows a fresh one, friends already in staying. Lock keeps the code and tells who tries it `This party is locked so ask the host to open it`; a full party says `This party is full` and keeps the code; New Code gives a fresh one.
- A friend's link that never came up is made once more, after 15 s or as soon as it fails; one lost later restarts ICE. A friend still without a seat 30 s after the last try is let go, so their link frees its place.
- A friend who dropped, crashed or left during a game comes back to their own seat, look, stars, treasures, items and pawn until that game ends, and sits out only the mini game running meanwhile. Within 30 s the seat never empties. It is matched on `InstallId`, never shown and sent to the host and the next host alone. A second player of one name shows as `Tom 2`.
- Home then reads `Rejoin Your Party` with the code filled in, after an app restart too (`Party.RejoinCode`, kept 3 hours, gone once the host ends the party, the code stops working or they leave from the lobby).
- The party outlives its host while two friends or more are in it. Each second the host names the next one (`nameHeir` in `Party.ts`): the friend named before while linked, else the one not Away with the least lag. They hold everyone's `InstallId`, the switched off games, the freed seats, a key for each other player and what `keep` gave last; every other friend holds the next host's seat and their own key alone.
  - The host leaves: the next one hosts at once, and the old host's seat is freed but theirs to come back to.
  - The host's link is gone for 8 s (`handAfter`): the next host opens a relay link with each key and the friends open the other side, `Lost the connection to the host so hold on a moment`. The first pair to meet proves two lost the host, and only then does the next one take over (`TakeOverAsync`), so one friend's bad connection never splits a party. The old links stop without a `bye`, or a host who lost everyone would free the seats instead of following. The host back before that ends it (`Stay`). A host whose friends are all gone for 8 s follows the same way and plays on as a friend.
  - The new host waits 5 s at most for everyone (`resumeAfter`), then the mini game or board turn that ran starts over from the last kept standings. Seats, looks, stars, treasures, items and pawns stay; only what that round had won is gone. Everyone reads `Amy hosts now`, the new host `You host now` with a fresh code in the bar.
  - With one friend the party ends (`The host ended the party`). From the podium on there is no game left to hand over, so the new host starts in the lobby.
- The host's app tells its friends each new code over the sealed link (`TellCodeAsync`), so Rejoin works after New Code and under a new host.
- 60 s without mouse or key marks Away (game reports do not count). A Ready player is never Away when a game starts.
- A late joiner watches until the next mini game or round, in a seat nobody played in while one is left, else a freed one with nothing of the leaver's.
- Back to Lobby ends a game and keeps every seat. Changing the game, its Length or the Board resets everyone's Ready.
- Versions never mix once the page, a board or a game changed: the relay's `Latest` keeps older copies out (Out Of Date), and `protocol`, carried in `hello`, turns another version away with `mismatch` (`Update both copies because the host has another version`).
- Play with a Bot seats one bot: always ready, never Away, through the same checks as a friend, the first to go when a friend needs the last seat. The relay never hears of it.
- `letsPlayTally` in the WebView2 profile counts how often each mini game came up, so the next party offers the least seen.
- .NET starts a party through `letsPlayStart` (`Page.ts`), never `letsPlay.start`: `Party.ts` is a module that loads a moment after the page. `Page.js` loads before `blazor.webview.js`.

## The Lobby And Menus

- The picked game or board fills the window blurred and dark (`.backdrop`), the code big in the middle (a friend reads `Hosted by` and the host's name), the players in a row under it and one panel with the choices and Ready. The countdown takes the line above the code, so nothing moves.
- The host's code has Copy Code, New Code and Lock beside it, and moves to the centre of the app bar once a game begins. Full screen hides the bar.
- Ready stays disabled and says `Need 1 More Player` until the game has enough. The lists show what each choice means on the right of its row, the boards from most to fewest spaces and the one picked as a picture. Play with a Bot, Surprise Rounds and Pick Mini Games sit in the panel's 3 dot menu, and the mini games are a list with small pictures and a search.
- A player is their shape on a disc, yours the button that picks shape, color and hat in three lines of ten. Shapes and colors are unique, taken ones grey out with a line through them; hats are not, and are kept in the settings. Ten players fit a 720p window (`max-height: 800px` shrinks the discs).
- Leaving asks first: `End the Party` for a host with one friend in, `Leave the Party` for a host with more (`Your friends play on and one of them hosts`) and for a friend during a game, Back to Lobby. Closing the window asks the same, leaving full screen and the captured mouse; a second close ends anyway, so a stuck page never keeps the window. An update, a newer install or the uninstall closes without asking (`MainWindow.EndNow`).
- A `transform` on a button's hover also moves a switch's thumb, which then looks switched.
- Panels and rows fade in with the shared `fade-in` (220 ms). `--row-height` (48 px) is LetsPlay's one token.
- Stats (the cup) count finished mini games and parties on this PC by name, bots and practice left out (`countStats`, `Stats.cs`). `Count` answers with who just beat their own earlier best, shown as `New Record by Tom`, never for a first game.
- The Games Guide (the book) shows every game in lineup order with one picture, two facts and a list of short lines, fitting without scrolling from 1536 by 864 up. `games.ts` checks the order and the pictures.
- The app bar holds only what a moment needs (the owner's `Pause and a settings dialog`): the cup, the book and the gear at the start, Pause and the gear in a game. The gear opens Settings: Effects (60%) and Music (30%), and during a game what the bar left out (Copy Picture puts the board on the clipboard, Stats, Games Guide, End Game, leaving and Back to Lobby), each with a line where its name does not say it. Every sound is synthesised, no files.

## Installing And Updating

- An exe someone opened themselves shows the shared setup window: Install with the folder and Add to the Desktop, Open or Uninstall over the same version, Update over an older one. It stays until LetsPlay's window is drawn (`Updater.ShowSetup` right after `Updater.Use`, `EndSetup` at `ContentRendered` and on every way out of a start). Update Now inside the app never shows it (`Updater.LaunchAsync`).
- Updates are offered, never forced: at start only while no party is on, from More at any time, asking first during a party. A new build's first start shows What Changed, then offers any newer release. A new version whose window cannot be built starts the one it replaced again (`Updater.Launch`).
- Each version has its own `Show` signal, so a new download opens beside an old window; every version hears `Exit`. Two versions share the WebView2 folder, which works only while `MainWindow`'s browser arguments stay the same.
- Uninstall asks every copy to exit and refuses (`Close LetsPlay before you uninstall it`) while one runs after 5 s; else it removes the shortcuts, the Apps entry and `%LocalAppData%\LetsPlay` and keeps `settings.json`.

## Where Data Lives

| What | Where |
|---|---|
| Settings | `%AppData%\LetsPlay\settings.json` (`UserSettings`), written to a temp file then moved; missing or damaged means defaults |
| Stats | `%AppData%\LetsPlay\stats.json`, never deleted, a damaged one kept beside |
| The exe | `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, or the folder picked at the first install |
| WebView2 profile | `%LocalAppData%\LetsPlay\WebView2` |
| Logs | `%LocalAppData%\LetsPlay\Logs`: `log-<date>.txt` and the page's `Party\party-<date>.txt`, 30 of each |
| The owner's key | `LetsPlay-Owner.pem` in the owner's `iCloudDrive\Backup\Random`, or `~/.letsplay/owner.pem`; its public half is `ownerKey` in `Party.ts` |
| The update signing key | `~/.letsplay/update-signing.pem`; its public half is `SigningKey` in `App.xaml.cs` |

- A Debug build uses `LetsPlay Debug` folders. `LETSPLAY_ROOT` moves every folder under a sandbox with its own single instance signal. It and `LETSPLAY_DEBUG_PORT`, `LETSPLAY_FORCE_TURN` and `LETSPLAY_QUIET` work in Debug only; a Release build also drops every `WEBVIEW2_` variable, so it is driven by UI Automation and seen by screen capture.
- Every message a person sees is logged as `Said "..."`. The page logs as `LetsPlay.Page` into the party log alone: graphics, seats, routes, ICE trouble, Away, games and results, and once a minute pings and frame rates, every friend's page too (`measured`), so one log shows who lags. When a friend hosts, the host's page sends its whole log, what came before as well, to the owner alone (`follows`, the owner's wish), whose app asks for it as it joins and writes each line as `The Host: ...`; the host's log says so. `PrivateLogger` keeps those lines, the only ones with names, out of Report a Problem.

## Security

It guards against a friend reaching the host's PC through the game, a guessed or overheard code, the relay or the path reading or changing traffic, and a cheating friend.

- `MainWindow` locks the page down: no outside page, download, popup, DevTools (Debug sandboxes excepted), context menu, permission or screen capture.
- `Party`'s `[JSInvokable]` methods are `Signal`, `Drop`, `Lost`, `Show`, `Count`, `Picked` (two game ids, letters only), `HandOver` (a seat in the lobby and 1 to 9 keys of 32 bytes), `Stay`, `Practised` and `Note` (a log line: 600 characters, control characters made spaces, only while a party runs).
- The code is proved with J-PAKE (BouncyCastle, NIST 3072), so the relay never learns the 6 secret digits, and one wrong try burns it. Every relay message is sealed with AES-GCM under keys from the J-PAKE secret (HKDF, `LetsPlay v1`), and each link re-keys with fresh halves every time it pairs. A handover's links start from keys the old host drew at random for each pair and sent over WebRTC (`SecureChannel.FromKey`), so no friend can pose as another or as the host; naming another next host draws them all again. WebRTC runs DTLS, its offers and candidates only inside the sealed link.
- A friend's message is JSON under 64 KiB, a game input under 2000 characters; positions must be finite and are clamped; names lose control and direction marks and end at 16 letters (`PlayerName`).
- The host judges everything (`Docs/Games.md`, Fair Play).
- Only the owner can force a pause or an end, or read the host's log: their app signs `LetsPlay Owner|<nonce>|<seat>|<what>` (ECDSA P-256), checked against a nonce made for that party.
- Updates run only after three proofs: GitHub's digest, the owner's signature, the exe's own version. Everything installs per user without elevation.
- The relay chooses TURN servers, since Cloudflare's credentials need a server with the API token. `IceList.For` keeps only `turn:` and `turns:` URLs on `turn.cloudflare.com`, ports 3478, 5349, 443 or 80, 8 at most. STUN stays the app's own list.
- Known limits: friends see each other's local addresses; a modified copy can aim better and read what a view carries, but not move faster or act for others; without Cloudflare's key on the App Service (`Turn__KeyId`, `Turn__ApiToken`) a friend behind a strict network cannot connect.

## Looks Wrong But Is Not

- `Icon.ico` holds the 15 sizes `LetsShared/CLAUDE.md` lists. Up to 64 px each is drawn for itself from the 256 px one: the top, the line's thickness, the D-pad and both buttons on whole pixels. Windows 11 may still shrink the 32, 40, 48 and 64 px ones to three quarters for the taskbar, as it ignores the window's own icon once a Start menu shortcut exists.
- Local addresses are not hidden (`WebRtcHideLocalIpsWithMdns` off), so friends on one network connect directly.
- The host's loop runs on a worker's timer (`Beat.ts`), never `requestAnimationFrame`, with background throttling off, so a minimised host keeps 60 ticks a second.
- The window focuses the page whenever it is activated, since pointer lock needs native focus. The page asks four times more, 400 ms apart, and logs `Failed To Capture The Mouse`: the first place to look when a mouse leaves the board.
- `letsPlay.peek()` is a read-only test hook showing only what that page may see.
- The games stay TypeScript: WebRTC, the canvas and pointer lock come free in WebView2.
- Traffic goes direct where it can: fairness comes from the host judging each action when that player saw it, not from equal routes.
