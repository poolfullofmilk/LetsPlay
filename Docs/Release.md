# Release

Only when the owner says publish. They name one of two flows:

- `Do publish flow 1`: the short one, for a quick fix or a small change.
- `Do publish flow 2`: the full one, every sweep and every check over the whole solution.

Publish without a number means flow 2 when a game, a board or a feature is new since the last release, else flow 1; say which. Both run to the end alone: ask everything at once before starting, since the owner leaves. What this PC cannot do (the work laptop has no `discord.json`) is made ready and named at the end. A check that fails holds the release; something small may go out only when the owner said so beforehand, and is named.

## Flow 1, Short

1. The checks `CLAUDE.md`'s table names for what changed, once, on the final code.
2. A look at the changed screen or game in a real copy or its picture.
3. Every doc, guide line and picture the change makes untrue.
4. The Release.

## Flow 2, Full

Reviewers may split the files, each with files of their own; the one who started them checks what they report. In this order, since each step can change what the next one looks at:

1. Pull LetsPlay, LetsShared and LetsRelay. Sync LetsShared when its pin is behind.
2. New or changed games, against the owner's rules: one to two minutes, enough rounds, a lot of variation, nothing twice in a game. Bots with 2, 6 and 10 players, and every layout, scene or kind seen in a picture.
3. Needless code: `/ponytail:ponytail-audit ultra` over every file, C#, Razor, CSS, scripts and tests, with its findings fixed.
4. One set of values: sizes, paddings, margins, gaps, radii, line widths, shadows, opacities, fades and colours come from `Theme.ts` and `LetsShared.Look`, things that look alike are alike, rows and columns line up.
5. Smooth: a screenshot of the menus, a board and a few games enlarged four times shows no step on an edge, no coloured letter and no blur (`Docs/Games.md`, Drawing).
6. Fast: `node Tests/frames.mjs` in a real copy on a calm PC on mains power (a battery slows the graphics chip), every game at 60 frames a second at full sharpness, and `node Tests/guide.mjs --time --count 10` for what 10 players cost.
7. Fair: nothing reaches the host's page, or counts for it, sooner than for a friend (`Docs/Games.md`, Fair Play).
8. Every doc, guide line and picture, the README and its screenshots.
9. Every check in `CLAUDE.md`'s table, on the final code: both games, `rejoin.mjs` and `handover.mjs` on real copies too.
10. The Release.

## The Release

The tree passed its checks, so nothing reruns.

1. `git pull`. Bump `<Version>` to the next patch unless the owner names another, never one already out or lower than the latest (installs only take a higher one). The README and `Screenshots` change only where they are now wrong.
2. Commit as one line, signed (`git log --format=%G?` reads `G`), and push. `gh api repos/poolfullofmilk/LetsPlay/commits/<sha> -q .commit.verification.verified` prints `true`. On the work laptop the signing key comes from `~/.gitconfig-personal`, only for `C:/Users/YusufTuncay/source/repos/poolfullofmilk/`. Its Git asks for a login in a window, so push there with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`. LetsShared is pushed first when its pin moved.
3. Empty `bin` and `obj` in every project, `LetsShared.*` too (a sync keeps old file times, which can leave one unbuilt), then publish from the pushed commit, since What Changed compares it on GitHub: `dotnet publish LetsPlay.Desktop -c Release -o <folder>`.
4. Lone exe test: the exe alone in an empty folder, started through `explorer.exe`. It opens the setup window and does nothing until a button is pressed. Press nothing on the owner's PC, look, close. No update makes a Desktop shortcut.
5. Sign in Git Bash and release, the signature the whole body and the exe the only asset. Always `--notes-file`: an empty `--notes ""` from PowerShell shifts the exe into the tag's place.

   ```bash
   openssl dgst -sha256 -sign ~/.letsplay/update-signing.pem LetsPlay_v<version>.exe | base64 -w0 > signature.txt
   gh release create v<version> LetsPlay_v<version>.exe --title "LetsPlay v<version>" --notes-file signature.txt
   ```

6. Verify: `releases/latest` redirects to the new tag (up to 1.5 minutes later), the asset's `digest` is the exe's SHA-256, and `openssl dgst -sha256 -verify <public key> -signature <decoded body> <exe>` passes. The public half is `SigningKey` in `App.xaml.cs`. The real-install test (`Docs/Verify.md`) only when the updater or install code changed.
7. Two minutes later delete the previous release with its tag (`gh release delete <tag> --yes --cleanup-tag`), the local tag, and every workflow run but the release commit's Build run.
8. When the page, a board, a game or the protocol changed, raise `Apps:LetsPlay:Latest` in LetsRelay's `appsettings.json` and deploy it (its `CLAUDE.md`), never before the release, and not for colours or shadows alone.
9. Post the patch notes on the owner's Discord server: one new feature a line in a text file, in a player's words, then `powershell -File Announce.ps1 -Version <version> -Notes <file>`. It tags the LetsPlay role and links to `releases/latest`, since older releases are deleted. The webhook and the role's id live in `~/.letsplay/discord.json` (`webhook`, `role`), never in the repository. To test, give `-Config` a file whose webhook is a local stand-in, never the real channel.

The exe is not code signed: Azure Artifact Signing refuses individuals in Belgium, and SignPath's free plan wants an active user base (both tried 7 December 2026).
