# Release

Only when the owner says publish. The tree already passed its checks and tests, so nothing reruns.

1. `git pull`. Bump `<Version>` to the next patch unless the owner names another, never one already out or lower than the latest (installs only take a higher one). The README and `Screenshots` change only where they are now wrong.
2. Commit as one line, signed (`git log --format=%G?` reads `G`), and push. `gh api repos/poolfullofmilk/LetsPlay/commits/<sha> -q .commit.verification.verified` prints `true`. On the work laptop the signing key comes from `~/.gitconfig-personal`, only for `C:/Users/YusufTuncay/source/repos/poolfullofmilk/`. LetsShared is pushed first when its pin moved.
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
