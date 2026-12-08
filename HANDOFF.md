# Handoff

Written on the work laptop on 8 December 2026, to finish on the gaming PC. **Delete this file once every item below is done**, then merge `temp` into `master` (signed, under `poolfullofmilk`) and delete the `temp` branch.

## Done On This Branch

- `Tests/bot.mjs`: starts a Host window and one bot friend, Amy, with `Start-Copies.ps1 -Friends 1` (its arguments pass through, so `-NoBuild`, `-Server`, `-Display DISPLAY2` work). Click Host Party in the Host window; Amy joins the code it shows, readies 1.5 to 4 s after each lobby, and in a game wanders, clicks and dashes at random, muted. It stops when either window closes. Checked on the laptop: it joined, readied and played a Cursor Party mini game, and joined a second party by itself.
- `CLAUDE.md` (Tests row) and `Docs/Verify.md` (Playing Against A Bot) describe it.
- On the gaming PC: `node Tests/bot.mjs -Display DISPLAY2` (the right, vertical monitor, per `CLAUDE.md`).
- The laptop only: .NET 11 SDK lives apart in `%LocalAppData%\dotnet11`, not on PATH, so the owner's .NET 8 and 10 projects keep their SDKs. Set `DOTNET_ROOT` and put it first on `PATH` in that shell before building LetsPlay there. The gaming PC needs nothing of this.

## To Do: The Review Of 8 December 2026

A full sweep found no security hole (friend input never reaches the host PC, the relay never learns the secret digits, updates are checked by checksum, signature and version). These are what is left, most important first. Items 1 to 6 were confirmed in the code. Items 7 to 10 were found by reading the code and still need a second look before fixing.

### Game Bugs Players Would See (Fix First)

1. **Away at the end is the only Away that counts.** `CursorParty.ts:186-189` ranks a player last only when they are Away at the final tick. In Cursor Tag and Meteor Shower (least It time, fewest hits) an Away player has no position, so a friend whose Wi-Fi drops halfway comes back with 0 hits and wins. The reverse: a leader whose link blips in the last second ranks last, on the doubled last game too. Fix: in `CursorParty.tick` add up each player's Away time during play, and demote those Away for more than about 25% of it. `MeteorShower.ts:161` already tracks `wasAway` for its award.
2. **Cursor Party wipes a returning player's score.** `CursorParty.ts:441-446` `join` replaces a `gone` entry with a fresh one at score 0, ignoring `player.returning`. Who's Driving keeps it (`WhosDriving.ts:1079-1086`). Fix: when returning and known, set `gone: false, watching: true` and keep the score.
3. **Memory Lights can show two identical pads.** `MemoryLights.ts:169` calls `lookOf(pad)`, which reads the pad number as a seat and returns that seat's claimed look (`Players.ts:40`), so a claimed look repeats on another pad. Fix: use `looks[pad]` directly.
4. **A double click knocks you out of Memory Lights.** The sequence never lights one pad twice in a row, so a second click on the pad just pressed is always wrong (`MemoryLights.ts:261`). Fix: ignore a click on the pad just pressed correctly within about 300 ms.

Each needs a check in `Tests/Games` (the file of that game) that fails before the fix, and `Docs/Games.md` updated for 1 and 2.

### Install And Update

5. **A failed takeover can leave a broken installed exe.** `Updater.Install.cs:66-75`: if `File.Copy(running, InstallPath)` fails partway, the rollback `File.Move(aside, InstallPath)` has no `overwrite` and throws on the partial file. `MoveToInstallFolder` (line 42) has the same risk. Fix: copy to `InstallPath + ".new"`, then `File.Move(..., overwrite: true)`, and add `overwrite: true` to the rollback.
6. **Update Now during a party ends it for everyone without asking.** `UpdateDialog.razor.cs:163-164` calls `EndNow`, and the dialog only says updating restarts LetsPlay. Fix: while `Party.State != Off`, ask first like Leave Party does (`AskLeaveAsync`), or say it ends the party.
7. **The rollback is mostly a promise.** `App.xaml.cs:174-186, 213-223`: the fallback to the previous version only catches the `MainWindow` constructor, and `DeleteOtherVersions` deletes the old exe right after `Show()`, before WebView2 and Blazor have loaded. Fix: delete older versions after the first render (for example `MainLayout.OnAfterRenderAsync`), or correct `Docs/Release.md`.

### Messages And Smaller Bugs

8. **"Someone entered a wrong code" can be untrue.** `Hosting.cs:193-206` says it when a joining friend presses Cancel or times out mid proof. Burning the code is right, the words are not: say a join failed and here is a new code.
9. **"Lost the connection to the host" shows while still joining.** `Party.cs:401`; reuse the `Joining` branch of `Lost()` (Could not connect).
10. **The hosting loop can die without a word.** `Party.cs:78` fires `hosting.RunAsync` and forgets it; anything but cancellation, `Outdated` and network errors ends it for good, leaving the host on Getting a code. Fix: a last `catch (Exception)` that logs, shows Offline and retries.
11. **Host Party double click** (`Party.cs:57-77`): `State` stays Off until `letsPlayStart` returns, so a second click starts a second loop holding a relay room. Guard on `_stop is not null`.
12. **Exit reaches one copy, not every version.** The Exit event is `AutoReset` (`App.xaml.cs:198-209`, `AppInfo.cs:96`), so with two copies open uninstall closes one. Correct the doc or signal once per running copy.
13. **Uninstall looks hung**: `Updater.Uninstall.cs:62-79` waits up to 30 s a copy before showing anything.

### Gameplay To Measure (Not Confirmed)

14. **Color Call may rank nobody**: every 2 by 2 block holds all four kinds, so a safe tile is at most 0.31 s away while calls last at least 1.2 s (`ColorCall.ts:84-97`). Add a bot check like Memory Lights has; if nobody goes out, drop the 2 by 2 rule from call 5 on or shorten the calls.
15. **Musical Chairs with 7 or 8 players never finishes** in 45 s, 7 sets of 7 to 10 s (`MusicalChairs.ts:60-71`). With 6 or more, place `present - 2` chairs.

### Simpler Code (Ask The Owner Before Cutting)

16. **Who's Driving leg planning** (`WhosDriving.ts:304-395`, about 90 lines): 10 equal legs of 4.5 s dealt in shuffled laps would do the same.
17. **Who's Driving route timing** (`WhosDriving.ts:206-302`, a grid search with a hand-written heap, run on every page) for 4 fixed boards: hand-write the routes in `WhosDrivingBoards.ts`.
18. **What Changed** (commit stamping in the csproj, `SeenCommit`, `Updater.ChangesAsync`, `ChangesDialog`, about 100 lines and a GitHub call): an Updated To vX notice may be enough.
19. **`SelfHealingBoundary` navigation** (`SelfHealingBoundary.cs:113-128`) is dead: there is one page. Keep `Recover()` and the 10 s gap.
20. **Closing the room when full** (`Party.cs:423-426`, `Hosting.SetFull`, `RoomState.Full`): the page already turns a 9th player away, and this silently changes the code when a full party drops to 7.
21. **Repeated click checks**: six click handlers clamp `lag` again and two have their own `spotOf`, though `Board.ts:852` already passes only checked clicks with a capped lag. `noticeOf` and the round helpers are copied between `LightTrails.ts` and `SumoRing.ts`.

### Docs That Disagree With The Code

- `Docs/Release.md` quotes `The Update Could Not Be Verified And Was Not Installed` and `LetsPlay Is Uninstalled` in Title Case; the code uses sentence case, which the newer rule wants.
- `Docs/Release.md` says cleanup deletes older `LetsPlay_v*.exe`; `DeleteOtherVersions` deletes every one, newer ones too.

## Every Round Still Applies

`CLAUDE.md`, Every Round: build with zero warnings, `npm run check`, `npm test`, `dotnet run Tests/Party.cs` for session changes, the copies test with both games for page, board or game changes, `rejoin.mjs` for `Party.ts`. Raise `protocol` in `Party.ts` if a wire message changes. Release only when the owner says publish.
