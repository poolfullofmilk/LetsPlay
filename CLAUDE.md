# LetsPlay

Party games for friends far away. One person hosts and reads out a 9 digit code (`482 913 275`), 2 to 8 friends type it, and everyone plays Cursor Party or Who's Driving with their own mouse while talking on Discord. A WPF window hosts a `BlazorWebView` whose UI is MudBlazor; the games are canvas pages in the same WebView2. The apps prove they hold the same code with J-PAKE through the shared relay LetsRelay (`wss://letsrelay.azurewebsites.net/letsplay`, repository `poolfullofmilk/LetsRelay`), which never learns the code's secret digits; each friend then gets a private link to the host on the relay, and the WebRTC data channels between host and friend carry the game, direct when the network allows, through Cloudflare TURN otherwise. The host's page runs every game and is the only judge; friends' pages draw what the host sends and report their own mouse. No accounts, no install, nothing stored but the name and window.

| Project | Holds |
|---|---|
| `LetsPlay.Data` (`net11.0`) | `Helpers` (`AppInfo` the name, version, folders, relay, test switches and sandbox, `PartyCode` the code made, read aloud and parsed, `IceList` the ICE servers the page may use, `PlayerName` the cleaned name, each with a Debug self test), `ViewModels` (`WindowBounds`, `Party/LobbyView`, `PlayerView`, `GameView`, `IceServer`), `Enums` (`PartyState`, `RoomState`, `NoticeLevel`) |
| `LetsPlay.Services` (`net11.0`) | `Session` (`Party` the whole party for the app and the page's calls back, `Hosting` the host's room loop, `Joining` a friend proving the code, `FriendLink` one friend's private relay link carrying WebRTC signals, `Peer` the relay socket, `SecureChannel` J-PAKE and sealed messages with a Debug self test, `PageScript`), `Storage` (`UserSettings`) |
| `LetsPlay.Desktop` (`net11.0-windows10.0.26100.0`) | `App` (startup, logging, single instance, the WebView2 check, install and uninstall at start), `Install` (`Updater` the update check, the signed download and the swap, moving into the install folder, taking over and uninstall, `WindowsRegistration` the shortcuts and the Apps entry), `MainWindow` (the page host, browser lockdown, Chromium flags, full screen, focus), `Components` (`Layout/MainLayout` the app bar, `Pages/Home` the start screen, lobby and board, `Shared/Lobby/PlayersPanel`, `PartyPanel`), `Theming`, `Interop`, `wwwroot` (`JS/Party.js` links, lobby, pings and seats, `JS/Board.js` the game engine every page runs, `JS/Games` the games, `CSS`) |
| `Tests` | `Party.cs` the session layer against a local relay, `games.mjs` and `Games/*.mjs` the game rules, `party.mjs` and `rejoin.mjs` with `Start-Copies.ps1` the whole app on sandboxed copies, `cdp.mjs` |

## Read The Project Memory

`HANDOFF.md` at the root, while it exists, is the work laptop's list for the gaming PC (7 December 2026): do it first and delete it with the last commit.

Every round starts with this file and every file in `Docs`, whole: `Games.md` (the game contract and every rule of both games), `Security.md`, `Verify.md` and `Release.md` (publish, install, updates, and what was tried and dropped). The shared rules in `C:\Users\yusuf\.claude\CLAUDE.md` bind on top; this file wins where the two differ.

## Every Round

1. `git pull` first once the repository is on GitHub.
2. Build `dotnet build LetsPlay.slnx` with zero errors and warnings; stop sandboxes first, they lock `bin`.
3. Run every check of the shared `CLAUDE.md` on the three projects, plus `node Tests/games.mjs`.
4. A change to the session layer runs `dotnet run Tests/Party.cs` (21 checks); a change to the page, the board or a game runs the copies test with both games (`Docs/Verify.md`, 11 and 10 checks), and a change to `Party.js` also `rejoin.mjs` (11 checks).
5. Update `Docs` and this file for what changed.
6. Release only when the owner says publish, by the steps of `Docs/Release.md`: a signed, Verified commit under the owner's account, the next patch version, the exe signed with the update key, the previous release and every other workflow run deleted.

## Build, Run And Publish

```bash
dotnet build LetsPlay.slnx
dotnet run --project LetsPlay.Desktop
dotnet publish LetsPlay.Desktop -c Release -o <folder>
```

A local relay for offline work, built from the LetsRelay repository beside this one:

```bash
dotnet ../LetsRelay/LetsRelay/bin/Debug/net11.0/LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
```

## Where Data Lives

| What | Where |
|---|---|
| Settings (`UserSettings`: `Name`, `Window`, `Server`, `SeenCommit`) | `%AppData%\LetsPlay\settings.json`, written whole then swapped in; missing or damaged means defaults. `Server` is hidden, for one's own relay |
| The installed exe | `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, wherever the download was first run from (`Docs/Release.md`) |
| The update signing key | `~/.letsplay/update-signing.pem`, outside every repository: never commit, upload or print it |
| WebView2 profile | `%LocalAppData%\LetsPlay\WebView2` |
| Logs | `%LocalAppData%\LetsPlay\Logs`, one file a day; every message a person sees is logged as `Said "..."` |

A Debug build uses `LetsPlay Debug`. `LETSPLAY_ROOT` moves every folder under a sandbox and gives the copy its own single instance signal.

## This Project's Working Agreement

- Friend input never reaches the host PC: no `SendInput`, no keyboard hook, no `WebMessageReceived` handler. The page reaches .NET only through `Party`'s `[JSInvokable]` methods (`Signal`, `Drop`, `Lost`, `Show`), and a friend's messages only ever reach the host's page, where `Board.js` checks them before a game sees them.
- LetsRelay is shared with LetsControl; it mints Cloudflare TURN credentials per link from `Turn__KeyId` and `Turn__ApiToken` on the App Service, set by the owner on 6 December 2026.
- The party's rules: one code for 2 to 8 players; a wrong code burns it and shows a fresh one, friends already in stay; Lock closes the door, Open gives a fresh code; a friend back within 30 s keeps their seat and score (the same name, once their old link is reconnecting or silent for 3 s); 60 s without mouse or key input marks Away (game reports do not count), and a Ready player is never Away when the game starts; a late joiner watches until the next mini game or round, in a seat nobody played in while one is left; Back To Lobby ends a game and keeps every seat; changing the game resets everyone's Ready.
- `Docs/Games.md` binds every game change, and `Board.js` knows nothing about a game beyond its contract.
- Layouts are drawn fresh every game from the seed, the owner's ask of 7 December 2026: the maze (already so), Cursor Tag's pillars, the hill's wander and size. A layout is always checked or built to be fair (solvable, room to pass, catchable) before it is used, and travels in the view so every page draws the same.
- Copies of different versions never share a party: a release that changes the page, the board or a game (v1.1 did) needs every player on it, and each version has its own `Show` signal, so a new download opens beside an old window (they share the WebView2 folder, which works while `BrowserArguments` stays the same), while `Exit` is heard by every version. The relay's `Latest` for LetsPlay is the owner's to raise with a release.
- LetsPlay installs, updates and uninstalls itself like LetsClip, the owner's ask of 7 December 2026 (`Docs/Release.md`): no tray, no start with Windows, updates offered and never forced over a party, every update proved by GitHub's checksum, the owner's signature and its own version.
- Work done on the work laptop goes to `master` only under the owner's `poolfullofmilk` account and signed (`Docs/Release.md`, Releasing, step 3). Laptop sessions test on the laptop's own left screen, `\\.\DISPLAY1`, never the right one.
- One simple animation, consistent, like LetsWatch and LetsClip (the owner's ask of 7 December 2026): nothing pops in. Pages, the board, panels, player rows, app bar buttons and dialogs only fade in, 150 ms eased out (`fade-in`, `--fade`; MudBlazor's dialog zoom went), hovers and presses take 120 ms (`--quick`), and the canvas keeps the same two times (`Theme.js`). A quick load shows no spinner or skeleton (both wait 300 ms), and Windows' reduce animations turns the fades off.
- The party code sits centred in the app bar for the host, in the lobby and in a game, with Copy Code beside it, which says whether it copied (the owner's ask of 7 December 2026); Your Party keeps who can join, New Code and Lock. End Party and Leave Party confirm with a red button, like the buttons that ask, and closing the window during a party asks the same first (v1.0 asked nothing), leaving full screen and the captured mouse so the dialog shows; a second close while it asks ends anyway, so a stuck page never keeps the window. The board's corner pills keep 48 px from the sides (`Theme.edge`), clear of its rounded corners.
- .NET starts a party in the page through `letsPlayStart` (`Page.js`), never `letsPlay.start`: `Party.js` is a module that loads a moment after the page, and a party started in that moment failed unseen until 7 December 2026.
- English only. Release builds read no test switch.

Things that look wrong but are not:

- Local IP addresses are not hidden behind mDNS (`WebRtcHideLocalIpsWithMdns` off): friends on one network connect directly (`Docs/Security.md`).
- The host's game loop is `setInterval`, never `requestAnimationFrame`, and Chromium's background throttling is off: a minimised host keeps the game at 60 ticks a second (measured 63).
- The window focuses the page whenever it is activated: pointer lock is refused to a page without native focus.
- The draw loop skips a frame under 12 ms since the last, so a 240 Hz screen draws about 80 a second; the host still steps games 60 times a second.
- `letsPlay.peek()` is a read-only test hook showing only what that page may see.
- `Tests/packages.lock.json` is the lock file of `Tests/Party.cs`.

## Every Repository Of The Owner's

The owner's rules of 1 December 2026, the same section in every repository's `CLAUDE.md`:

- The README matches the owner's other repositories: the title, at most one picture (a screenshot or the demo, nothing else), then `Features`, `Quick start`, `⚠️ Important` and `Technical details`, a handful of short bullets each with no end punctuation. Every Features bullet starts with a verb (`Keeps`, `Shows`). The last Technical details bullet is the licence, `MIT, see [LICENSE.txt](LICENSE.txt)`. A downloaded exe gets this Important line word for word: `Windows may warn on the first run since the app is not signed: More info, then Run anyway`.
- The repository's description on GitHub is one or two sentences: what the app is, then what it does best.
- One workflow run stays visible in Actions. After every push, cancel the runs it started and delete them (`gh run cancel <id>`, `gh run delete <id>`); a run that makes a release, such as a tag's, finishes first. Then delete every run but the newest: `gh run list -L 100 --json databaseId -q '.[1:][].databaseId' | xargs -rn1 gh run delete`.
