# LetsPlay

Party games for friends far away. One person hosts and reads out a 9 digit code (`482 913 275`), 2 to 8 friends type it, and everyone plays Cursor Party or Who's Driving with their own mouse while talking on Discord. A WPF window hosts a `BlazorWebView` whose UI is MudBlazor; the games are canvas pages in the same WebView2. The apps prove they hold the same code with J-PAKE through the shared relay LetsRelay (`wss://letsrelay.azurewebsites.net/letsplay`, repository `poolfullofmilk/LetsRelay`), which never learns the code's secret digits; each friend then gets a private link to the host on the relay, and the WebRTC data channels between host and friend carry the game, direct when the network allows, through Cloudflare TURN otherwise. The host's page runs every game and is the only judge; friends' pages draw what the host sends and report their own mouse. No accounts, no install, nothing stored but the name and window.

| Project | Holds |
|---|---|
| `LetsPlay.Data` (`net11.0`) | `Helpers` (`AppInfo` the name, version, folders, relay, test switches and sandbox, `PartyCode` the code made, read aloud and parsed, `IceList` the ICE servers the page may use, `PlayerName` the cleaned name, each with a Debug self test), `ViewModels` (`WindowBounds`, `Party/LobbyView`, `PlayerView`, `GameView`, `IceServer`), `Enums` (`PartyState`, `RoomState`, `NoticeLevel`) |
| `LetsPlay.Services` (`net11.0`) | `Session` (`Party` the whole party for the app and the page's calls back, `Hosting` the host's room loop, `Joining` a friend proving the code, `FriendLink` one friend's private relay link carrying WebRTC signals, `Peer` the relay socket, `SecureChannel` J-PAKE and sealed messages with a Debug self test, `PageScript`), `Storage` (`UserSettings`) |
| `LetsPlay.Desktop` (`net11.0-windows10.0.26100.0`) | `App` (startup, logging, single instance, the WebView2 check, install and uninstall at start), `Install` (`Updater` the update check, the signed download and the swap, moving into the install folder, taking over and uninstall, `WindowsRegistration` the shortcuts and the Apps entry), `MainWindow` (the page host, browser lockdown, Chromium flags, full screen, focus), `Components` (`Layout/MainLayout` the app bar, `Pages/Home` the start screen, lobby and board, `Shared/Lobby/PlayersPanel` with the look picker, `PartyPanel`, `Shared/Common/VolumeButton`), `Theming`, `Interop`, `Scripts` the page's TypeScript (`Party.ts` links, lobby, pings and seats, `Board.ts` the game engine every page runs, `Games` the games and `Games/Contract.ts` their contract as types and the click guard, `Page.ts` small page behaviours and the volume, `Sound.ts` every tone and the music loop), `wwwroot` (`CSS`, and `JS` the build's output from `Scripts`) |
| `Tests` | `Party.cs` the session layer against a local relay, `games.ts` and `Games/*.ts` the game rules and `Engine.ts` the real board and party on a fake clock and links (typed by `Tests/tsconfig.json`, run by Node as they are), `party.mjs` and `rejoin.mjs` with `Start-Copies.ps1` the whole app on sandboxed copies, `bot.mjs` a host window to play in against one random bot friend, `cdp.mjs` |

## Read The Project Memory

Every round starts with this file and every file in `Docs`, whole: `Games.md` (the game contract and every rule of both games), `Security.md`, `Verify.md` and `Release.md` (publish, install, updates, and what was tried and dropped). The shared rules in `C:\Users\yusuf\.claude\CLAUDE.md` bind on top; this file wins where the two differ.

## Every Round

1. `git pull` first once the repository is on GitHub.
2. Build `dotnet build LetsPlay.slnx` with zero errors and warnings; stop sandboxes first, they lock `bin`. The build compiles the page's TypeScript too (`npx tsc`, strict), and a type error fails it; `npm ci` once after a clone restores the compiler.
3. Run every check of the shared `CLAUDE.md` on the three projects, plus `npm run check` (the page and the checks typed) and `npm test` (`node Tests/games.ts`).
4. A change to the session layer runs `dotnet run Tests/Party.cs` (21 checks); a change to the page, the board or a game runs the copies test with both games (`Docs/Verify.md`, 11 and 10 checks), and a change to `Party.ts` also `rejoin.mjs` (11 checks).
5. Update `Docs` and this file for what changed.
6. Release only when the owner says publish, by the steps of `Docs/Release.md`: a signed, Verified commit under the owner's account, the next patch version, the exe signed with the update key, the previous release and every other workflow run deleted.

## Build, Run And Publish

```bash
npm ci
dotnet build LetsPlay.slnx
dotnet run --project LetsPlay.Desktop
dotnet publish LetsPlay.Desktop -c Release -o <folder>
```

A local relay for offline work, built from the LetsRelay repository beside this one:

```bash
dotnet ../LetsRelay/LetsRelay/bin/Debug/net11.0/LetsRelay.dll --contentRoot . --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1
```

`--contentRoot .` reads the relay's own `appsettings.json` beside the dll: started from here without it, `Guests` falls back to 1 and only one friend gets in.

On the work laptop .NET 11 lives apart in `%LocalAppData%\dotnet11`, so the owner's .NET 8 and 10 projects keep their SDKs: set `DOTNET_ROOT` to it and put it first on `PATH` in the shell before building.

## Where Data Lives

| What | Where |
|---|---|
| Settings (`UserSettings`: `Name`, `Window`, `Server`, `InstallId`, `EffectsVolume`, `MusicVolume`) | `%AppData%\LetsPlay\settings.json`, written whole then swapped in; missing or damaged means defaults. `Server` is hidden, for one's own relay |
| The installed exe | `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, wherever the download was first run from (`Docs/Release.md`) |
| The update signing key | `~/.letsplay/update-signing.pem`, outside every repository: never commit, upload or print it |
| WebView2 profile | `%LocalAppData%\LetsPlay\WebView2` |
| Logs | `%LocalAppData%\LetsPlay\Logs`, one file a day; every message a person sees is logged as `Said "..."`. The start logs the PC (processor, threads, memory, WebView2), and the page logs as `LetsPlay.Page` (owner's ask of 7 December 2026): the graphics, screen, refresh and a 16 ms timer's pace 5 s into the first party, seats taken and freed, each link's route in full (`Direct Over UDP (host To host)`) and its trouble with its ICE, gathering and signaling states, a link the host makes again once when it never came up in 15 s or failed before it did, Away and Back, games and their rounds or mini games with results, and once a minute each link's route and pings with the board's frames, ticks or dots a second and the slowest of each |

A Debug build uses `LetsPlay Debug`. `LETSPLAY_ROOT` moves every folder under a sandbox and gives the copy its own single instance signal.

## This Project's Working Agreement

- Friend input never reaches the host PC: no `SendInput`, no keyboard hook, no `WebMessageReceived` handler. The page reaches .NET only through `Party`'s `[JSInvokable]` methods (`Signal`, `Drop`, `Lost`, `Show`, and `Note` for a log line, one line of 600 characters at most while a party runs), and a friend's messages only ever reach the host's page, where `Board.ts` checks them before a game sees them.
- LetsRelay is shared with LetsControl; it mints Cloudflare TURN credentials per link from `Turn__KeyId` and `Turn__ApiToken` on the App Service, set by the owner on 6 December 2026.
- The party's rules: one code for 2 to 8 players; a wrong code or a join that never finished burns it and shows a fresh one, friends already in stay; Lock keeps the code and tells a friend who tries it "This party is locked", Open lets them in with the same code, a full party tells a 9th "This party is full" and keeps the code too, and New Code gives a fresh one (the owner's ask of 8 December 2026); a friend back within 30 s keeps their seat and score (the same install, by the `InstallId` each copy makes once in its settings, never shown and never sent past the host; a second player of the same name shows as `Tom 2`); each player claims one of the 8 looks in the lobby, never one someone else holds (taken ones show greyed, the owner's ask of 7 December 2026), and keeps it in every game; 60 s without mouse or key input marks Away (game reports do not count), and a Ready player is never Away when the game starts; a late joiner watches until the next mini game or round, in a seat nobody played in while one is left; Back To Lobby ends a game and keeps every seat; changing the game, or Cursor Party's Length (Short 6 mini games, Long 12), resets everyone's Ready.
- `Docs/Games.md` binds every game change, and `Board.ts` knows nothing about a game beyond its contract.
- Layouts are drawn fresh every game from the seed, the owner's ask of 7 December 2026: the maze (already so), Cursor Tag's pillars, the hill's wander and size. A layout is always checked or built to be fair (solvable, room to pass, catchable) before it is used, and travels in the view so every page draws the same.
- Copies of different versions never share a party: a release that changes the page, the board or a game (v1.1 did) needs every player on it, and each version has its own `Show` signal, so a new download opens beside an old window (they share the WebView2 folder, which works while `BrowserArguments` stays the same), while `Exit` is heard by every version. The relay's `Latest` for LetsPlay is raised to the new version and deployed right after each release, never before (`Docs/Release.md`, step 9). `protocol` in `Party.ts` is raised whenever a wire message changes (4 since the six new mini games and Cash Out's crash lead of 8 December 2026, whose views an older page cannot draw): `hello` carries it with the version, and a host turns another away with `mismatch`, which the friend reads as `The host has another version, update both to the newest`.
- LetsPlay installs, updates and uninstalls itself like LetsClip, the owner's ask of 7 December 2026 (`Docs/Release.md`): no tray, no start with Windows, updates offered and never forced over a party (Update Now during one asks first, since it ends it), every update proved by GitHub's checksum, the owner's signature and its own version. Where LetsClip shows What Changed, LetsPlay shows a short `Updated to v1.0.4` notice once (the owner's go-ahead of 8 December 2026).
- Work done on the work laptop goes to `master` only under the owner's `poolfullofmilk` account and signed (`Docs/Release.md`, Releasing, step 3). Gaming PC sessions test on the right, vertical monitor (`Start-Copies.ps1 -Display DISPLAY2`) while the owner uses the main one, and ask before any step that takes the mouse or the foreground. Laptop sessions test on the laptop's own left screen, `\\.\DISPLAY1`, never the right one.
- One simple animation, consistent, like LetsWatch and LetsClip (the owner's ask of 7 December 2026): nothing pops in. Pages, the board, panels, player rows, app bar buttons and dialogs only fade in, 150 ms eased out (`fade-in`, `--fade`; MudBlazor's dialog zoom went), hovers and presses take 120 ms (`--quick`), and the canvas keeps the same two times (`Theme.ts`). A quick load shows no spinner or skeleton (both wait 300 ms), and Windows' reduce animations turns the fades off.
- Shadows are even on every side, wide and faint, everywhere (the owner's ask of 7 December 2026): two depths only, no offset, slight for chips, pills, runners and tags, panel for panels and dialogs (`Theme.depths`, `AppTheme.SlightShadow` and `PanelShadow`). The canvas draws them as soft rings round the outline, never `shadowBlur`, and every shadow of a layer before what it lifts, so none darkens a runner, ring or star.
- One value for each measure, shared from `LetsPlay.css` and `AppTheme` (the owner's ask of 8 December 2026): one 24 px gutter round the page, under the app bar and between panels (`--page-gutter`), panels and dialogs padded 16 px above and 24 px elsewhere, popovers 16 px all round, gaps of 4, 8 or 16 px only (`Spacing` 1, 2, 4), fields 40 px tall (`--field-height`), list rows 48 px (`--row-height`), and a popover or long tooltip 320 px wide at most (`--popover-width`). Filled buttons are Medium, only the app bar's text buttons Small, and Success, Warning and Error are the board's green, amber and red.
- The host's party code shows in Your Party in the lobby with Copy Code, New Code and Lock beside it, and moves to the centre of the app bar once a game begins (the owner's ask of 8 December 2026); Copy Code says whether it copied. Ready stays disabled and says `Need 1 More Player` until the game has enough players; the game and length lists show what each choice means on the right of its row, so no lines of rules sit under them. Chips in a player row keep a fixed width, so changing state never moves the row. End Party confirms with a red button while a friend is in (a host alone ends at once, the owner's ask of 7 December 2026) and Leave Party during a game, like the buttons that ask, and closing the window during a party asks the same first (v1.0 asked nothing), leaving full screen and the captured mouse so the dialog shows; a second close while it asks ends anyway, so a stuck page never keeps the window. The board's corner pills keep 48 px from the sides (`Theme.edge`), clear of its rounded corners.
- .NET starts a party in the page through `letsPlayStart` (`Page.ts`), never `letsPlay.start`: `Party.ts` is a module that loads a moment after the page, and a party started in that moment failed unseen until 7 December 2026. `Page.js` loads before `blazor.webview.js`: Blazor shows Host Party while the document still loads, and a click then found no `letsPlayStart` (fixed the same day).
- The page's scripts are strict TypeScript in `LetsPlay.Desktop/Scripts`, the owner's ask of 7 December 2026 (JavaScript was too loose, a C# engine too much to rewrite): `wwwroot/JS` is build output and not in git. No `any`, no `@ts-ignore`, no `@ts-nocheck`; data from a friend or a game message is `unknown` until checked; only syntax Node can strip (no enums, no namespaces, `import type` for types, `.ts` in imports), so `node Tests/games.ts` runs the checks and the sources with no build. CI holds the two rules the compiler cannot (no `any`, no `@ts-` comment) with one search. `Scripts/Games/Contract.ts` is the game contract as types, plus `isClick`, the one guard a game reads a click with, and stays in step with `Docs/Games.md`.
- Text is Title Case for names, titles, buttons, labels, chips, tooltips and short status words, and sentence case for anything that reads as a sentence: rules, blurbs, descriptions, hints, notices, helper lines and dialog bodies (the owner's ask of 7 December 2026, `not ALL text needs to be Title Case, most, yes, but not all`). Here this wins over the shared rule of Title Case everywhere; log lines stay Title Case. A small word inside a count stays lowercase on screen: `1 of 8`, `Round 2 of 6` (the owner's ask of 8 December 2026).
- Sound is synthesised in `Sound.ts`, no files. The Volume button sits in the app bar always (the owner's ask of 7 December 2026) with Effects and Music sliders, saved in settings (60% and 30% at first). A mini game plays the quiet music loop from Go to its end, and a game's view says when (`music`).
- English only. Release builds read no test switch.

Things that look wrong but are not:

- Local IP addresses are not hidden behind mDNS (`WebRtcHideLocalIpsWithMdns` off): friends on one network connect directly (`Docs/Security.md`).
- The host's game loop runs on a worker's timer (`Beat.ts`), never `requestAnimationFrame`, and Chromium's background throttling is off: a minimised host keeps the game at 60 ticks a second.
- The window focuses the page whenever it is activated: pointer lock is refused to a page without native focus.
- The draw loop waits the same number of screen refreshes every frame, each refresh up to 165 Hz and every second or third above (120 a second at 240 and 360 Hz); the host still steps games 60 times a second.
- Friends' moves go over the unreliable `dots` channel, stamped with their own time: a lost one is overtaken by the next, an older one is dropped, and a dash goes reliable.
- The host draws friends 50 ms behind, like every page draws everyone else, and its contacts rewind that far too.
- `letsPlay.peek()` is a read-only test hook showing only what that page may see.
- `Tests/packages.lock.json` is the lock file of `Tests/Party.cs`.
- `Updater.Signal` sets `Exit` up to 16 times and takes the last set back: the event is auto reset, so one set wakes one copy, and a set nobody took would close the next copy to start.

## Every Repository Of The Owner's

The owner's rules of 1 December 2026, the same section in every repository's `CLAUDE.md`:

- The README matches the owner's other repositories: the title, at most one picture (a screenshot or the demo, nothing else), then `Features`, `Quick start`, `⚠️ Important` and `Technical details`, a handful of short bullets each with no end punctuation. Every Features bullet starts with a verb (`Keeps`, `Shows`). The last Technical details bullet is the licence, `MIT, see [LICENSE.txt](LICENSE.txt)`. A downloaded exe gets this Important line word for word: `Windows may warn on the first run since the app is not signed: More info, then Run anyway`.
- The repository's description on GitHub is one or two sentences: what the app is, then what it does best.
- One workflow run stays visible in Actions. After every push, cancel the runs it started and delete them (`gh run cancel <id>`, `gh run delete <id>`); a run that makes a release, such as a tag's, finishes first. Then delete every run but the newest: `gh run list -L 100 --json databaseId -q '.[1:][].databaseId' | xargs -rn1 gh run delete`.
