# LetsPlay

Party games for 2 to 10 friends on Discord, each with their own mouse. One hosts and reads out a 9 digit code, the rest type it, and everyone plays Cursor Party (76 mini games) or Treasure Trail (the same with a board between them). WPF window, `BlazorWebView`, MudBlazor menus, canvas games in TypeScript. The host's page runs and judges every game; friends' pages draw what it sends and report their mouse. J-PAKE over LetsRelay proves the code, then WebRTC carries the game. No accounts.

## Read First, By Task

| Touching | Read |
|---|---|
| A game, `Board.ts`, drawing, the party between games | `Docs/Games.md` |
| One mini game | `Docs/Games.md`, A Mini Game and Drawing, then its own section in `Docs/MiniGames.md` |
| The board game | `Docs/TreasureTrail.md` |
| Lobby, code, rejoin, updates, install, stats, data, logs, security | `Docs/App.md` |
| Running any test, pictures, screenshots | `Docs/Verify.md` |
| Publishing (`do publish flow 1` short, `do publish flow 2` full), patch notes | `Docs/Release.md`, only when the owner says publish |
| The menus' look, dialogs, updater, installer | `../LetsShared/CLAUDE.md` |

## Map

| Where | What |
|---|---|
| `LetsPlay.Data` | `Helpers` (`AppInfo`, `PartyCode`, `IceList`, `PlayerName`), `ViewModels/Party`, `Enums` |
| `LetsPlay.Services` | `Session` (`Party` the whole party and the page's calls back, `Hosting`, `Joining`, `FriendLink`, `Peer`, `SecureChannel`, `PageScript`), `Storage` (`UserSettings`, `Stats`) |
| `LetsPlay.Desktop` | `App`, `MainWindow`, `Components` (`Layout/MainLayout`, `Pages/Home`, `Shared`), `wwwroot` (`Guide` pictures; `JS` is build output) |
| `LetsPlay.Desktop/Scripts` | `Party.ts` links, lobby, seats; `Board.ts` the engine; `Beat.ts`, `Bot.ts`, `Faces.ts`, `Page.ts`, `Sound.ts`, `Songs.ts`; `Games` with `CursorParty`, `MiniGames`, `TreasureTrail` |
| `LetsShared.*` | Copies pinned by `LetsShared.pin`, never edited here: change `../LetsShared`, commit there, then `powershell -File ..\LetsShared\Sync.ps1 -App .` |
| `Tests` | `Party.cs` the session; `games.ts`, `Games/*.ts`, `Engine.ts` the games; `party.mjs`, `rejoin.mjs`, `handover.mjs`, `frames.mjs` the app on copies; `guide.mjs` the pictures; `Shared.ts` and `cdp.mjs` what several of them use |

## The Owner's Rules

They hold everywhere, menus and every game. A change to one place is checked and applied in all the others.

### Look

- Menus are calm, modern and flat like `LetsShared.Look`: nothing moves behind them, no button lifts or squashes, few things at once, no random icon pairs. Playful menus were tried and undone (`wayyy too playful`).
- The games are the cartoon: bright daylight, bursts, bounces, random surprises, small rewards. Nothing jitters.
- Everything is rounded and smooth, every corner and line end, in maps, games and menus. Nobody ever sees a pixel: no jagged or stepped edge, no coloured fringe on a letter, no blur, on any screen. Small things carry the dice's soft round light.
- Shadows are soft and even all around, never below only. Text gets the same soft shadow, never a dark edge or glow.
- Words are white or softer white. Colour belongs to shapes, lines, backgrounds, timers and points won.
- A player's name is always in that player's colour, in sentences too, on a dark plate where the scenery is bright. The ten colours are red, blue, yellow, green, orange, purple, pink, cyan, brown and white.
- A player is a shape, a colour and a hat. No eyes, no trail.
- Only Ready is `Variant.Filled`; every other button is `Variant.Text`. Shared dialogs keep their one filled answer.
- Rounds read as a number (`Game 2 of 10`), never a progress bar.
- Boards are asymmetric and playful, no two alike; trees, rocks and houses vary.
- Mini games are offered with their picture.
- A new mini game takes about one to two minutes, whichever makes sense, the fun ones in rounds with more than three of them, and has a lot of variation: its layouts, questions, drawings or things never feel the same.
- The app's icon is LetsWatch's line style in the dark colours: a gamepad outlined in `#F2F2F2` and filled `#7A7A7A` on the `#444444` tile. Each small size is drawn for itself, sharp, never shrunk from a large one.

### Text

- English. Title Case with small joining words lowercase for names, titles, buttons and labels; sentence case for rules, notices and bodies. No sentence ends with a dot.
- Never an explanation packed into commas: a list, or one short proper sentence. It has to fit where it is shown, never cut off.
- Times are `45s`, `1m30s`, `0.3s`, `180ms`; the countdown is `0:42`. No dates.
- It is always clear whose turn or pick it is, and who left, lost connection or came back. A leaver stays in the scores, greyed, with all they had.

### Play

- The host has no advantage of any kind, in time, sight or score: they play through the delay of a typical friend.
- Every game runs at 60 frames a second, and a friend's frames never wait for the host. Only what truly needs the one who judges depends on the host's PC.

### Code

- Short, readable, reused: one helper for what several places do, nothing built for later, the simplest thing that works.
- No comments, except one line where code would look wrong without it.
- Strict TypeScript: no `any`, `@ts-ignore` or `@ts-nocheck` (CI greps, text such as `, any row` fails too); friend and game data is `unknown` until checked; only syntax Node can strip, `.ts` in imports, `import type`.
- Use the values in `Theme.ts` and `LetsShared.Look`, never a new size, padding, margin, radius, shadow, colour or time: things that look alike are exactly alike. `LetsPlay.css` holds only what is LetsPlay's own.
- CSharpier formats C# and Razor.

### Working With The Owner

- Test windows open on the screen the owner is not using, behind everything, muted and without taking focus: the right, vertical one on the gaming PC, the left, small one on the work laptop (`Docs/Verify.md`, Screens).
- A change of look is shown first as before and after pictures. New feature ideas are listed for the owner to choose from. Questions come early, not at the end.
- Docs are read by AI only: facts and rules, no history, no repeats. A new rule of the owner's goes in here the same day; what a change makes untrue is updated with it.
- Commit, push and publish only when asked. A publish follows one of the two flows in `Docs/Release.md`.

## Hard Limits

- Friend input never reaches the host's PC: no `SendInput`, keyboard hook or `WebMessageReceived`. The page reaches .NET only through `Party`'s `[JSInvokable]` methods, and `Board.ts` checks every friend's message before a game sees it.
- A game module is pure: no DOM, timers, `Date` or `Math.random`.
- `protocol` in `Party.ts` (15) goes up with every changed wire message since the last release; the relay's `Latest` goes up after a release that changed the page, a board, a game or the protocol.
- Never commit, upload or print `~/.letsplay/update-signing.pem` or the owner's key (`LetsPlay-Owner.pem`, `~/.letsplay/owner.pem`), nor the Discord webhook in `~/.letsplay/discord.json`.

## Build And Check

```bash
npm ci
dotnet build LetsPlay.slnx
dotnet run --project LetsPlay.Desktop
```

- The build runs strict `tsc`. Stop sandboxed copies first, they lock `bin`. SDK 11.0.101, the version CI pins; it moves together with CI's `dotnet-version` and the lock file's `Microsoft.NET.ILLink.Tasks`.
- Each check runs once, on the final code, only where the change reaches:

| Changed | Run |
|---|---|
| `Scripts`, game tests | `npm run check`, `npm test` (1923 of 1923; `node Tests/games.ts <part>` for one file) |
| The session | `dotnet run Tests/Party.cs` (33 of 33) |
| The party, page, board or a game | `party.mjs` on one game; both games, `rejoin.mjs` and `handover.mjs` for a link, relay or protocol change |
| A game's look or rules | Its Games Guide lines (`GuideDialog.razor.cs`) and picture (`node Tests/guide.mjs --only <id>`) |
| C# or Razor | `dotnet csharpier check .`, `dotnet format analyzers` and `style` with `--verify-no-changes --severity info`, `dotnet build -c Release -warnaserror` |
| Anything shared | `powershell -File ..\LetsShared\Sync.ps1 -App . -Check` |

## Every Repository Of The Owner's

- README: the title, two screenshots side by side, never a video, then `Features` (each starts with a verb), `Quick start`, `⚠️ Important`, `Technical details`, short bullets without end punctuation, the last one the licence (`MIT, see [LICENSE.txt](LICENSE.txt)`). A downloaded exe gets this line word for word: `Windows may warn on the first run since the app is not signed: More info, then Run anyway`.
- The GitHub description is one or two sentences: what it is, then what it does best.
- One workflow run stays in Actions: after every push delete all but the newest: `gh run list -L 100 --json databaseId -q '.[1:][].databaseId' | xargs -rn1 gh run delete`. A run that makes a release finishes first.
