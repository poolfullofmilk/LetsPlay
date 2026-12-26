# LetsPlay

Party games for 2 to 10 friends, each with their own mouse: WPF, `BlazorWebView`, MudBlazor menus, canvas games in TypeScript. One hosts and reads out a code, everyone plays Cursor Party (mini games) or Treasure Trail (with a board between them). The host's page runs and judges every game. J-PAKE over LetsRelay proves the code, then WebRTC carries the game. No accounts.

## Never

- Friend input never reaches the host's PC: no `SendInput`, keyboard hook or `WebMessageReceived`, only `Party`'s `[JSInvokable]` methods, and `Board.ts` checks every friend's message.
- A game module is pure: no DOM, timers, `Date`, `performance` or `Math.random`.
- Never commit, upload or print `~/.letsplay/update-signing.pem`, the owner's key (`LetsPlay-Owner.pem`, `~/.letsplay/owner.pem`) or the Discord webhook in `~/.letsplay/discord.json`.
- **No comments, in any file** (the owner).

## Layout

| Where | Holds |
|---|---|
| `LetsPlay.Data` | Helpers, view models, enums |
| `LetsPlay.Services` | `Session` (the party, links, codes, likes, the page's calls back), `Storage` |
| `LetsPlay.Desktop` | The window, the menus, `Scripts` (the games), `wwwroot` (`JS` is build output) |
| `LetsShared.*` | Copies pinned by `LetsShared.pin`, never edited here: change `../LetsShared`, commit there, then `powershell -File ..\LetsShared\Sync.ps1 -App .` |
| `Tests` | The session, the games, the whole app on copies, the Guide pictures |

## Where The Rules Are

Each file in `.claude/rules/` loads with its area. Read it whole before you change the area (`cat` it when it did not load) and correct it in the same change.

| File | Area |
|---|---|
| `games.md` | How a game runs, the contract, drawing, fair play, the bot, Cursor Party |
| `toy.md` | How every place looks: the toy renderer, building a place, kept toys, light, water, weather, faces, maps, quality, cost |
| `mini-games.md`, `mini-games/<Game>.md` | Shared words, then one file a mini game |
| `treasure-trail.md` | The board game |
| `app.md` | The party, host handover, lobby, menus, installing, data, security |
| `Docs/Verify.md` | Running any test, pictures, screenshots. Loads by hand |
| `Docs/Release.md` | Publishing (`do publish flow 1` or `flow 2`) and patch notes, only when the owner says publish. Loads by hand |

The menus' shared look, dialogs, updater and installer: `../LetsShared/CLAUDE.md`. The long guide of before and the comments that gave reasons are at `git show e537e72:CLAUDE.md` and `:<file>`.

## Every Change

- Values come from `Theme.ts` and `LetsShared.Look`, never a new size, padding, margin, radius, shadow, colour or time: things that look alike are exactly alike. `LetsPlay.css` holds only what is LetsPlay's own.
- Strict TypeScript (the owner): no `any`, `@ts-ignore` or `@ts-nocheck` (CI greps, so text such as `, any row` fails too), friend and game data is `unknown` until checked, only syntax Node can strip, `.ts` in imports, `import type`.
- `protocol` in `Party.ts` goes up with every changed wire message since the last release.
- A change of look is shown first as before and after pictures, new ideas as a list to choose from (the owner).
- Test windows open on the screen the owner is not using: `Docs/Verify.md`, Screens.

## Play And Texts

- The host has no advantage of any kind in time, sight or score: they play through the delay of a typical friend (the owner).
- Every game runs at 60 frames a second and a friend's frames never wait for the host. Only what truly needs the judge depends on the host's PC (the owner).
- English. No sentence ends with a dot. Never an explanation packed into commas: a list, or one short proper sentence, never cut off where it is shown (the owner).
- Times are `45s`, `1m30s`, `0.3s`, `180ms`, a countdown `0:42`. No dates (the owner).

## Build And Check

- `npm ci`, `dotnet build LetsPlay.slnx`, `dotnet run --project LetsPlay.Desktop`. The build runs strict `tsc` into `wwwroot/JS`. Stop sandboxed copies first, they lock `bin`.
- The SDK moves with CI's `dotnet-version` and the lock file's `Microsoft.NET.ILLink.Tasks`.
- `Check.ps1` clean, then each check once, on the final code, only where the change reaches:

| Changed | Run |
|---|---|
| `Scripts`, game tests | `npm run check`, `npm test` (`node Tests/games.ts <part>` for one file) |
| The session | `dotnet run Tests/Party.cs` |
| The party, page, board or a game | `party.mjs` on one game; both games, `rejoin.mjs` and `handover.mjs` for a link, relay or protocol change |
| A game's look or rules | Its Games Guide lines (`GuideDialog.razor.cs`), its picture (`node Tests/guide.mjs --only <id>`), its painting (`--old`) and what comes late (`--worker`) |
| Anything shared | `powershell -File ..\LetsShared\Sync.ps1 -App . -Check` |
