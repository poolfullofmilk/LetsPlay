# Release

Only when the owner says publish. The general steps are in `~/.claude/guides/Release.md`; this is LetsPlay's own.

## Two Flows

- `Do publish flow 1`: short, for a quick fix or small change. `Do publish flow 2`: full, every sweep and check (the owner).
- Publish without a number means flow 2 when a game, board or feature is new since the last release, else flow 1. Say which.
- Both run to the end alone: ask everything at once before starting, the owner leaves (the owner).
- What this PC cannot do is made ready and named at the end. The work laptop has no `discord.json`.
- A failed check holds the release, unless the owner said beforehand that something small may go out. Name it.

## Flow 1

1. The checks `CLAUDE.md` names for what changed, once, on the final code.
2. A look at the changed screen or game in a copy or its picture.
3. Every doc, guide line and picture the change makes untrue.
4. The Release.

## Flow 2

Reviewers may split the files, and whoever started them checks what they report. In this order:

1. Pull LetsPlay, LetsShared and LetsRelay. Sync LetsShared when its pin is behind.
2. New or changed games against the owner's rules: one to two minutes, enough rounds, variation, nothing twice in a game. Bots with 2, 6 and 10 players, and every layout, scene or kind seen in a picture.
3. `/ponytail:ponytail-audit ultra` over every file, findings fixed.
4. One set of values from `Theme.ts` and `LetsShared.Look`, rows and columns lined up.
5. Every new or changed place in both looks (`node Tests/guide.mjs --only <id>`, then with `--old`). Screenshots of menus, a board and a few games enlarged four times: no stepped edge, coloured letter or blur.
6. `node Tests/frames.mjs` on a calm PC on mains power, and `node Tests/guide.mjs --time --count 10 --worker`.
7. Fair Play: nothing reaches the host's page, or counts for it, sooner than for a friend.
8. Every doc, guide line and picture, the README and its screenshots.
9. Every check in `CLAUDE.md`, on the final code: both games, `rejoin.mjs` and `handover.mjs` too.
10. The Release.

## The Release

The tree passed its checks, so nothing reruns.

1. `git pull`. Bump `<Version>` to the next patch unless the owner names another, never one already out or lower: installs only take a higher one.
2. Commit, signed (`git log --format=%G?` reads `G`), push, and `gh api repos/poolfullofmilk/LetsPlay/commits/<sha> -q .commit.verification.verified` prints `true`.
3. On the work laptop the signing key comes from `~/.gitconfig-personal`, only under `C:/Users/YusufTuncay/source/repos/poolfullofmilk/`. Its Git asks for a login in a window, so push with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`.
4. Empty `bin` and `obj` in every project, `LetsShared.*` too: a sync keeps old file times, which can leave one unbuilt. Publish from the pushed commit, since What Changed compares it on GitHub: `dotnet publish LetsPlay.Desktop -c Release -o <folder>`.
5. The exe alone in an empty folder, started through `explorer.exe`, opens the setup window. Press nothing on the owner's PC, look, close.
6. `powershell -File ..\LetsShared\Release.ps1 -Exe <exe>` signs the exe with `~/.letsplay/update-signing.pem`, releases it with the signature as the whole body, compares both with GitHub, waits two minutes, deletes the older releases with their tags and every workflow run of another commit, and calls the installed copy. It wants a clean tree, a pushed commit and an exe newer than that commit.
7. The real install test (`Verify.md`) only when updater or install code changed.
8. When the page, a board, a game or the protocol changed (not colours or shadows alone), raise `Apps:LetsPlay:Latest` in LetsRelay's `appsettings.json` and deploy it (its `CLAUDE.md`), after the release.
9. Patch notes on the owner's Discord: one new feature a line in a player's words, then `powershell -File Announce.ps1 -Version <version> -Notes <file>`. Webhook and role id lie in `~/.letsplay/discord.json`. To test, give `-Config` a file with a local stand-in webhook. A release of look or sync alone posts none (the owner).

The exe is not code signed: Azure Artifact Signing refuses individuals in Belgium and SignPath's free plan wants a user base.
