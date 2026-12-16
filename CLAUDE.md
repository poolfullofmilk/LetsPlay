# LetsPlay

Party games for friends far away. One person hosts and reads out a 9 digit code (`482 913 275`), up to 9 friends type it, and everyone plays Cursor Party or Treasure Trail with their own mouse while talking on Discord. A WPF window hosts a `BlazorWebView` with a MudBlazor UI, and the games are canvas pages in the same WebView2. The apps prove they hold the same code with J-PAKE through LetsRelay (`wss://letsrelay.azurewebsites.net/letsplay`, repository `poolfullofmilk/LetsRelay`, which serves LetsControl too), so the relay never learns the code's secret digits. Each friend then gets a private link to the host on the relay, which hands it Cloudflare TURN credentials, and WebRTC data channels carry the game, direct where the network allows and through TURN otherwise. The host's page runs every game and judges; friends' pages draw what it sends and report their own mouse. No accounts. It installs, updates and uninstalls itself through LetsShared's updater, with no tray and no start with Windows.

| Project | Holds |
|---|---|
| `LetsPlay.Data` (`net11.0`) | `Helpers` (`AppInfo` the name, folders, relay, test switches and sandbox; `PartyCode` the code made, read aloud and parsed; `IceList` the TURN servers the page may use; `PlayerName`; each with a Debug self test), `ViewModels/Party`, `Enums` |
| `LetsPlay.Services` (`net11.0-windows10.0.26100.0`, for the shared `WindowBounds` in the settings) | `Session` (`Party` the whole party and the page's calls back, `Hosting` the host's room loop, `Joining` a friend proving the code, `FriendLink` one friend's private relay link carrying WebRTC signals, `Peer` the relay socket, `SecureChannel` J-PAKE and sealed messages with a Debug self test, `PageScript`), `Storage/UserSettings` |
| `LetsPlay.Desktop` (`net11.0-windows10.0.26100.0`) | `App` (the updater first, uninstall, single instance, the WebView2 check), `MainWindow` (the page host, browser lockdown, Chromium flags, full screen, the close question), `Components` (`Layout/MainLayout` on the shared `AppShell` with the party code centred, the update flow and the leave questions; `Pages/Home` the start screen, lobby and board; `Shared` the lobby panels, the volume and the Games Guide), `Scripts` (the page's TypeScript: `Party.ts` links, lobby, pings and seats, `Board.ts` the game engine, `Beat.ts` the host's worker timer, `Scene.ts` the moving menus, `Bot.ts` the hand of the host's bot, `Page.ts` the start and the volume, `Sound.ts`, `Games`), `wwwroot` (`Guide` the guide's pictures, `JS` the build's output, not in git) |
| `LetsShared.Look`, `LetsShared.Desktop` | Copies of LetsShared's look and desktop shell (app bar, More menu, About, update and What Changed dialogs, the updater and installer), pinned by `LetsShared.pin`, their lock files at the root. Never edited here: change LetsShared, commit there, then `powershell -File ..\LetsShared\Sync.ps1 -App .` |
| `Tests` | `Party.cs` the session layer; `games.ts` with `Games/*.ts` and `Engine.ts` every game rule and the real board on a fake clock (typed by `Tests/tsconfig.json`, run by Node as they are); `Start-Copies.ps1` with `party.mjs`, `rejoin.mjs` and `cdp.mjs` the app on sandboxed copies; `guide.mjs` the guide's and boards' pictures |

`Docs/Games.md` is the game spec the code follows: read it before touching `Scripts/Games`, `Board.ts` or the game tests. `Docs/Verify.md` says how to run each test.

## Build, Run And Publish

```bash
npm ci
dotnet build LetsPlay.slnx
dotnet run --project LetsPlay.Desktop
dotnet publish LetsPlay.Desktop -c Release -o <folder>
```

- The build compiles `Scripts` with strict `tsc` (`npm ci` once after a clone), and a type error fails it. Stop sandboxed copies first, they lock `bin`.
- A local relay for offline work comes from LetsRelay's Debug build beside this repository: in `../LetsRelay/LetsRelay/bin/Debug/net11.0` run `dotnet LetsRelay.dll --urls http://localhost:5181 --Apps:LetsPlay:Latest=0.1`, so it reads its own `appsettings.json` there (`Guests` 9; started elsewhere it falls back to one friend).
- Build and publish on the machine-wide .NET SDK whose version CI pins (11.0.101). A self-contained exe bundles the runtime of the SDK that built it (v1.0.9 shipped runtime 11.0.0 from an older private SDK), so the release SDK, CI's `dotnet-version` and the lock file's `Microsoft.NET.ILLink.Tasks` move together.

### Releasing

Only when the owner says publish. The tree already passed its checks and tests, so nothing reruns.

1. `git pull`. Bump `<Version>` to the next patch unless the owner names another, never a version already out or lower than the latest, since installs only take a higher one. The README changes only where a fact is now wrong, its `Screenshots` only when a screen they show changed (`Docs/Verify.md`).
2. Commit as one line, signed so GitHub shows Verified (`git log --format=%G?` reads `G`), and push; `gh api repos/poolfullofmilk/LetsPlay/commits/<sha> -q .commit.verification.verified` then prints `true`. On the work laptop the `Work Laptop Signing` key comes from `~/.gitconfig-personal` for `C:/Users/YusufTuncay/source/repos/poolfullofmilk/` only, so a clone elsewhere needs `git config --local include.path C:/Users/YusufTuncay/.gitconfig-personal` first (v1.0.1's first push went out unsigned that way).
3. Publish from that pushed commit (What Changed compares it on GitHub) after emptying `bin` and `obj` in every project, the `LetsShared.*` ones too: a sync that kept old file times can leave a shared project unbuilt.
4. Lone exe test: copy the exe alone into an empty folder, start it through `explorer.exe`, look, exit. It opens the setup window and does nothing until a button is pressed: Update over an older install, Open or Uninstall over the same or a newer one. Close it without pressing anything on the owner's PC, unless the update test needs it. No update makes a Desktop shortcut, only a first install that ticked it.
5. Sign in Git Bash and release, the signature the whole body and the exe the only asset:

   ```bash
   openssl dgst -sha256 -sign ~/.letsplay/update-signing.pem LetsPlay_v<version>.exe | base64 -w0 > signature.txt
   gh release create v<version> LetsPlay_v<version>.exe --title "LetsPlay v<version>" --notes-file signature.txt
   ```

   Always `--notes-file`: from PowerShell an empty `--notes ""` is dropped and shifts the exe into the tag's place.
6. Verify, the release's whole check: `releases/latest` redirects to the new tag (it can lag about 1.5 minutes), the asset's `digest` matches the exe's SHA-256, and `openssl dgst -sha256 -verify <public key> -signature <decoded body> <exe>` passes. The real-install update test runs only when the updater or LetsPlay's install code changed (`Docs/Verify.md`).
7. Two minutes later delete the previous release with its tag (`gh release delete <tag> --yes --cleanup-tag`) and the local tag, and every workflow run but the release commit's Build run (the workflow runs on pushes and weekly, never on tags).
8. The relay's `Latest` goes up to the new version right after the release only when the page, the board, a game or the protocol changed, never before, and not for colours or shadows alone (LetsRelay's `CLAUDE.md`). v1.0.20 raised it last, since games changed.

The exe is not code signed. Azure Artifact Signing refuses individuals in Belgium and wants a registered business, and SignPath's free plan wants an active user base (both tried 7 December 2026); try again when either changes. A Microsoft Store listing was not looked into.

## Where Data Lives

| What | Where |
|---|---|
| Settings | `%AppData%\LetsPlay\settings.json` (`UserSettings`: `Name`, `Window`, `RejoinCode` and `RejoinUntil`, `Server` hidden for one's own relay, `SeenCommit` for What Changed, `InstallId` made once, `EffectsVolume` 60%, `MusicVolume` 30%), written to a temp file then moved; missing or damaged means defaults. Uninstall keeps it |
| Stats | `%AppData%\LetsPlay\stats.json` (`Stats`), never deleted, a damaged one kept beside |
| The owner's key | `LetsPlay-Owner.pem` in the owner's `iCloudDrive\Backup\Random`, or a copy in `~/.letsplay/owner.pem`: never commit, upload or print it. Its public half is `ownerKey` in `Party.ts` |
| The installed exe | `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, or the folder picked at the first install, placed and replaced by the shared updater |
| The update signing key | `~/.letsplay/update-signing.pem`, outside every repository: never commit, upload or print it. Without it no release can be signed; its public half is `SigningKey` in `App.xaml.cs` |
| WebView2 profile | `%LocalAppData%\LetsPlay\WebView2` |
| Logs | `%LocalAppData%\LetsPlay\Logs`: the day log `log-<date>.txt` and the page's own `Party\party-<date>.txt`, 30 of each kept |

- A Debug build uses `LetsPlay Debug` folders. `LETSPLAY_ROOT` moves every folder under a sandbox with its own single instance signal; like every test switch (`LETSPLAY_DEBUG_PORT`, `LETSPLAY_FORCE_TURN`, `LETSPLAY_QUIET`, unfocused and muted) it works in Debug builds only.
- Every message a person sees is logged as `Said "..."`, and the start logs the PC (processor, threads, memory, WebView2). The page logs as `LetsPlay.Page` into the party log alone (the graphics and a 16 ms timer's pace 5 s into the first party, seats, each link's route in full and its ICE trouble, Away, games and results, and once a minute each link's pings with the board's frames, ticks or dots a second), and `MoreMenu`'s `PrivateLogger` keeps those lines, the only ones with player names, out of Report a Problem.
- Uninstall (Settings, Apps) asks every copy to exit and refuses with `Close LetsPlay first, then uninstall it` while one still runs after 5 s; otherwise it removes the shortcuts, the Apps entry and `%LocalAppData%\LetsPlay`, says `LetsPlay is uninstalled` and leaves only `settings.json`.

## Rules

- Friend input never reaches the host PC: no `SendInput`, no keyboard hook, no `WebMessageReceived` handler. The page reaches .NET only through `Party`'s `[JSInvokable]` methods (`Signal`, `Drop`, `Lost`, `Show`, and `Note` for a log line: 600 characters on one line, control characters made spaces, only while a party runs), and a friend's messages only reach the host's page, where `Board.ts` checks them before a game sees them.
- The party: one code for 2 to 10 players. A wrong code or a join that never finished burns it and shows a fresh one, friends already in staying. Lock keeps the code and tells a friend who tries it `This party is locked, ask the host to open it`, Open lets them in on the same code, a full party tells an 11th `This party is full` and keeps the code, and New Code gives a fresh one. A friend's link that never came up is made once more, after 15 s or as soon as it fails, and one lost later restarts ICE.
- A friend who dropped, crashed or left during a game comes back to their own seat, look, stars, treasures, items and pawn until that game ends, and only the mini game running meanwhile is sat out (the owner's ask of 14 December 2026, after a friend back within 18 s saw no score and no pawn, sat out the next mini game and got no roll after it). Home then reads `Rejoin Your Party` with the code filled in and Rejoin beside it, after an app restart too (`Party.RejoinCode`, kept 3 hours in the settings, gone once the host ends the party, the code stops working or they leave from the lobby). Within 30 s the seat never empties at all. It is matched on the `InstallId` each copy makes once in its settings, never shown and never sent past the host; a second player of the same name shows as `Tom 2`.
- Each player claims one of 10 shapes and one of 10 colours in the lobby, apart, never one someone else holds (taken ones grey out), and keeps them in every game.
- 60 s without mouse or key input marks Away (game reports do not count), and a Ready player is never Away when a game starts. A late joiner watches until the next mini game or round, in a seat nobody played in while one is left, else a freed one with nothing of the leaver's, since refusing would read Full with a seat empty. Back to Lobby ends a game and keeps every seat. Changing the game, its Length or Treasure Trail's Board resets everyone's Ready.
- Copies of different versions never share a party once the page, the board or a game changed: the relay's `Latest` keeps older copies out (Out Of Date), and `protocol` in `Party.ts` (12) goes up whenever a wire message changes. `hello` carries it, and a host turns another away with `mismatch`, read as `The host has another version, update both to the newest`.
- Each version has its own `Show` signal, so a new download opens beside an old window, while `Exit` is heard by every version. Two versions open at once share the WebView2 folder, which works only while `MainWindow`'s browser arguments stay the same.
- Installing is one window that says it installs an app (the owner's ask of 16 December 2026, since friends ran the exe and asked where the app was), through the shared setup window: an exe someone opened themselves asks Install with the folder and Add to the Desktop, Open or Uninstall over the same version, Update over an older one, and the window stays until LetsPlay's own is drawn (`Updater.ShowSetup` right after `Updater.Use`, `EndSetup` at `ContentRendered` and on every way out of a start). Update Now inside the app never shows it: its own dialog says Starting until the new version runs (`Updater.LaunchAsync`).
- Updates are offered, never forced over a party: at start only while no party is on, from More at any time. Update Now during a party first asks `Update LetsPlay` (`Updating restarts LetsPlay and ends the party`). The first start of a new build shows What Changed, then offers any newer release; when GitHub cannot be read an update says `Updated to v<version>` once instead. A new version whose window cannot be built starts the version it replaced again (`Updater.Launch`) and exits.
- Play with a Bot, the host's switch in the lobby, seats one bot: always ready, never Away, playing every game through the same checks as a friend (`Docs/Games.md`, The Bot), the first to go when a friend needs the last seat, and kept until switched off or the party ends. The relay never hears of it, so the code still lets in 9 friends.
- How often each mini game came up is kept in the WebView2 profile (`letsPlayTally` in local storage), so the next party offers the ones seen least.
- The lobby is the owner's pick of 14 December 2026: since 16 December 2026 over the moving garden (`Scene.ts`) that stands behind Home too, with the code big in the middle (a friend reads `Hosted by` and the host's name), the players in a row under it and one panel with the choices and Ready. The countdown to a start takes the line above the code, so nothing moves. The host's code has Copy Code (which says whether it copied), New Code and Lock beside it, and moves to the centre of the app bar once a game begins. The Game select shows only with more than one game. Ready stays disabled and says `Need 1 More Player` until the game has enough. The game, length and board lists show what each choice means on the right of its row, the board picked as a picture beside them. A player is their own face on a disc, yours the button that changes your shape, color, hat and trail (hats and trails are not unique and are kept in the settings), with name, state, and `You`, `Host`, route and ping in one line; ten fit a 720p window (`max-height: 800px` shrinks the discs).
- Leaving asks first: End Party while a friend is in (`End the Party`, `Every friend goes home`; a host alone ends at once), Leave Party during a game (`Leave the Party`, `You can rejoin and play on with your score`) and Back to Lobby (`The game ends for everyone`). Closing the window during a party asks the same, leaving full screen and the captured mouse so the question shows; a second close while it asks ends anyway, so a stuck page never keeps the window. An update, a newer install or the uninstall closes without asking (`MainWindow.EndNow`).
- The menus are full cartoon like the games (the owner's pick of 16 December 2026): every button stands on a shadow, lifts on hover and squashes on press, and panels pop in (`LetsPlay.css`). This wins over the shared flat look in LetsPlay alone.
- Stats (the cup button left of the guide) count every finished mini game and party on this PC, by name, bots and practice left out: wins, most played, and each game's best score. Every page's own app counts what its board shows (`countStats` in `Party.ts`, `Stats.cs`).
- Host Party, Join and Ready are `Variant.Filled` (the owner's word, 13 December 2026), the header's actions stay `Variant.Text`.
- The look is the shared `LetsShared.Look`. `LetsPlay.css` holds only LetsPlay's own rules and its one token, `--row-height` 48 px, loaded after `Look.css`; `Page.ts` keeps only the volume and the start, after `Look.js`. Nothing pops in: LetsPlay's own panels and rows fade in with the shared `fade-in` (220 ms), and the canvas copies the shared look by hand in `Theme.ts` (`Docs/Games.md`, Drawing), with quicker times of its own (150 ms fades, 120 ms presses), since a target has to be there at once.
- Text is LetsClip's: Title Case with its small joining words lowercase for names, titles, buttons and labels (`King of the Hill`, `Round 2 of 6`), sentence case for rules, blurbs, notices and dialog bodies, and times and durations as `45s`, `1m30s`, `0.3s` or `180ms`, the unit against the number and zero parts left out, with the board's countdown a clock (`0:42`). LetsPlay shows no date. The docs write `45 s` in prose and `45s` where they quote the screen.
- Sound is synthesised in `Sound.ts`, no files, its loops written as notes in `Songs.ts`, all original. The Volume button always sits in the app bar with Effects and Music sliders, saved in the settings. A mini game plays its own quiet loop from Go to its end, and the board and the podium have theirs.
- The Games Guide (the book button left of Volume) is a large dialog that never fills the screen: every game in lineup order with one picture, two facts and two to four short lines, fitting under the picture from a 1536 by 864 screen up. A game change updates its lines in `GuideDialog.razor.cs` and redraws its picture (`node Tests/guide.mjs --only <id>`); `games.ts` checks every game is listed in order with its picture.
- .NET starts a party in the page through `letsPlayStart` (`Page.ts`), never `letsPlay.start`: `Party.ts` is a module that loads a moment after the page, and a party started in that moment failed unseen. `Page.js` loads before `blazor.webview.js`, since Blazor shows Host Party while the document still loads.
- The page's scripts are strict TypeScript. No `any`, no `@ts-ignore`, no `@ts-nocheck` (CI searches for both, which the compiler allows, check names included: `, any row` failed v1.0.18's build); data from a friend or a game message is `unknown` until checked; only syntax Node can strip (no enums or namespaces, `import type` for types, `.ts` in imports), so `node Tests/games.ts` runs the sources without a build.
- English only. A Release build reads no test switch and drops every `WEBVIEW2_` variable, so a real install is driven by UI Automation and seen by screen capture, never over DevTools.

## Security

It guards against a friend, or someone posing as one, reaching the host's PC through the game; a guessed or overheard code; the relay or the path reading or changing traffic; and a friend cheating.

- Nothing a friend sends reaches the host's PC (Rules). `MainWindow` locks the page down: no outside page, download, popup, DevTools (Debug sandboxes excepted), context menu, permission or screen capture.
- The code is proved with J-PAKE (BouncyCastle, NIST 3072), so the relay never learns the 6 secret digits, and one wrong try burns it (`SecureChannel`, `Hosting`). Every relay message is sealed with AES-GCM under keys from the J-PAKE secret (HKDF, `LetsPlay v1`), and each friend's link re-keys with fresh halves from both sides every time it pairs. WebRTC runs DTLS, its offers and candidates only inside the sealed link.
- A friend's message is JSON under 64 KiB and a game input under 2000 characters; positions must be finite and are clamped to the board; names are cleaned (`PlayerName`: no control or direction marks, 16 letters).
- Only the owner can force a pause or an end: their app signs `LetsPlay Owner|<nonce>|<seat>|<what>` with the owner's key (`OwnerKey`, ECDSA P-256), and the host's page checks it against a nonce made for that party, so a friend, the host or an old proof cannot.
- The host judges everything (`Docs/Games.md`, Fair Play): a runner starts where the game says, every move is checked for speed and walls, and a click counts at its arrival minus at most 150 ms of lag.
- Updates run only after the shared updater's three proofs (GitHub's digest, the owner's signature, the exe's own version). Install, shortcuts and the Apps entry are per user, nothing asks for elevation, and uninstall deletes only LetsPlay's own folders.
- The relay chooses TURN servers, since Cloudflare's credentials need a server holding the API token. The app keeps only what fits Cloudflare's TURN (`IceList.For`): `turn:` or `turns:` URLs on `turn.cloudflare.com`, ports 3478, 5349, 443 or 80, 8 URLs at most. STUN stays the app's own list, so a hostile relay could at worst route a link through Cloudflare on its own credentials, which sees only DTLS.
- Known limits: local addresses are shared with friends (mDNS off) so friends on one network connect directly; a modified copy can aim better than its owner, and read what a view must carry for drawing (`Docs/Games.md`), but cannot move faster than the rules or act for anyone else; without the owner's Cloudflare key on the App Service (`Turn__KeyId`, `Turn__ApiToken`) a friend behind a strict network cannot connect.

## Looks Wrong But Is Not

- Local IP addresses are not hidden behind mDNS (`WebRtcHideLocalIpsWithMdns` off): friends on one network connect directly.
- The host's game loop runs on a worker's timer (`Beat.ts`), never `requestAnimationFrame`, with Chromium's background throttling off, so a minimised host keeps 60 ticks a second.
- The window focuses the page whenever it is activated: pointer lock is refused to a page without native focus. The page asks four times more, 400 ms apart, since right after Escape Chromium refuses too, and logs a refusal with whether the page had focus (`Failed To Capture The Mouse`). On 14 December 2026 one friend's mouse left the board until they restarted the app, cause not found: that line in their log is the first place to look.
- `letsPlay.peek()` is a read-only test hook showing only what that page may see.
- `Tests/packages.lock.json` is the lock file of `Tests/Party.cs`.
- The games stay TypeScript in WebView2, never C#: WebRTC, the canvas and pointer lock come free there, and a port would rewrite thousands of lines for nothing a player sees.
- Game traffic goes direct where it can, never all through the relay: a relayed link adds a hop and a server that can fail, and fairness comes from the host judging each action when that player saw it.

## Verify

- `powershell -File ~/.claude/scripts/Check.ps1` from the root, `powershell -File ..\LetsShared\Sync.ps1 -App . -Check` (prints `Shared Copy Matches <pin>`) and `npm run check` (the page and the tests typed).
- Each test runs once a round, on the final code, only where the change reaches (`Docs/Verify.md` says how): `npm test` (1185 checks) for anything under `Scripts` or the game tests; `dotnet run Tests/Party.cs` (21) for the session layer; `party.mjs` on one game for a party, page, board or game change; both games and `rejoin.mjs` only for a relay, link or protocol change; a look over CDP only at the screens touched.
- Then update this file and `Docs` for anything they describe.

## Every Repository Of The Owner's

The owner's rules of 1 December 2026, the same in every repository:

- The README matches his other repositories: the title, two screenshots side by side when the app has a screen, never a video or a demo (the owner's rule of 12 December 2026), then `Features`, `Quick start`, `⚠️ Important` and `Technical details`, a handful of short bullets each with no end punctuation. Every Features bullet starts with a verb. The last Technical details bullet is the licence, `MIT, see [LICENSE.txt](LICENSE.txt)`. A downloaded exe gets this Important line word for word: `Windows may warn on the first run since the app is not signed: More info, then Run anyway`.
- The repository's description on GitHub is one or two sentences: what the app is, then what it does best.
- One workflow run stays visible in Actions: after every push, cancel and delete the runs it started (a run that makes a release finishes first), then delete every run but the newest: `gh run list -L 100 --json databaseId -q '.[1:][].databaseId' | xargs -rn1 gh run delete`.
