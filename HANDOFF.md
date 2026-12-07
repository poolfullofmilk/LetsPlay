# Handoff To The Gaming PC

Written on the work laptop on 7 December 2026. A session on the gaming PC reads this file whole, with `CLAUDE.md` and every file in `Docs`, does the steps in order, and deletes this file in its last commit so it never stays on `master`.

## Where Things Stand

- `master` holds everything of 7 December 2026: the review fixes, the random layouts, the stun stars, the demo, install and update like LetsClip (`Docs/Release.md`), and after the v1.0.1 release three more things not released yet: uninstall also removes the browser profile, What Changed after an update, and megabytes beside the update's progress bar.
- v1.0.1 is the only release and tag. It was built from commit `522caf0`; its exe carries no commit (the `AddCommit` target came after), so the first What Changed shows on the update after v1.0.2.
- Install, a newer download taking over, the signed self update (1.0.0 test build to v1.0.1) and uninstall were tested by hand on the laptop (`Docs/Verify.md`, Install And Updates). What Changed and the megabytes text were only built, never seen running.
- The laptop has no `../LetsRelay`, so `dotnet run Tests/Party.cs` has not run since the session layer changed.

## 1. Get Ready

1. `git pull` on `master`. Read `CLAUDE.md` and `Docs` whole.
2. Put the update signing key in place: copy `LetsPlay-UpdateSigning.pem` from the owner's iCloud backup (`iCloudDrive\Backup\Random`) to `~/.letsplay/update-signing.pem`. Never commit, upload or print it. Check it is the right key: `openssl pkey -in ~/.letsplay/update-signing.pem -pubout -outform DER | base64 -w0` must print the `SigningKey` constant in `LetsPlay.Desktop/Install/Updater.cs`.
3. LetsClip's backup in the same folder was renamed to `LetsClip-UpdateSigning.pem` the same day; LetsClip itself still reads `~/.letsclip/update-signing.pem` on this PC, nothing to change there.

## 2. The Relay

1. LetsRelay's code is on no GitHub account the laptop could reach (`poolfullofmilk/LetsRelay` did not resolve). Put it in a private repository of the owner's, with his say on the name, so a laptop session can build it too. Check first that no secret sits in the tree (`Turn__KeyId`, `Turn__ApiToken` live on the App Service only).
2. Read how the relay compares `App-Version` with `Apps:LetsPlay:Latest`. LetsPlay now sends three parts (`1.0.1`); the Azure relay accepted that on 7 December 2026, but the compare itself was never read. It must order `1.0` under `1.0.1` under `1.0.2`.
3. Raise `Latest` for LetsPlay to the newest release once it is out, so v1.0 copies read Out Of Date: a v1.0 and a newer copy must not share a party (the hill, the pillars and the messages differ). The owner decides when; changing an App Service setting restarts the relay, which LetsControl shares.

## 3. The Session Tests

Run `dotnet run Tests/Party.cs` against the local relay (`Docs/Verify.md`), 21 checks. Changed since its last run: join failure messages (`RelayClosedException` and `InvalidDataException` now say `This Code Stopped Working, Ask The Host For The Current One`; `Lost` while Joining says `Could Not Connect To The Host, ...`), `FriendLink` retries `OutdatedException` like a lost network, `Party.Say` is public, `CopyCodeAsync`, `EndAfterReloadAsync`, `JoinAsync` clears `CodeBurned` before its first check, and the page is started through `letsPlayStart`. Fix what fails and put the count in `Docs/Verify.md`.

With the local relay up, also try what the review left as uncertain: restart the relay with a higher `Latest` in the middle of a game and see that friends stay in over WebRTC.

## 4. The Copies On This PC

Run `party.mjs` for both games and `rejoin.mjs` (`Docs/Verify.md`). On the laptop Who's Driving's pace dipped under 45 a second on some first runs with four copies on one PC; note what this PC shows. Watch for a late joiner who never connects (one in about fifteen on the laptop, cause unknown): if it shows, read that page's console before anything else.

## 5. Release v1.0.2

By the steps of `Docs/Release.md`, Releasing. It carries the three unreleased changes above. Check by hand, from an installed v1.0.1:

1. Start it: it offers v1.0.2. Update Now shows megabytes and a percent over the bar, then restarts into v1.0.2.
2. v1.0.2's first start shows no What Changed (v1.0.1 stored no commit); its settings now hold `SeenCommit`. The dialog can be seen once by setting `SeenCommit` in `%AppData%\LetsPlay\settings.json` to an older commit of `master` and starting again: `Updated To v1.0.2`, the commit titles between, newest first.
3. Uninstall from Settings, Apps: nothing of LetsPlay stays but `%AppData%\LetsPlay\settings.json`; `%LocalAppData%\LetsPlay` is gone a few seconds after the message.
4. Put the results in `Docs/Verify.md` and `Docs/Release.md`, which still say What Changed was left out.

## 6. Windows' Warning On A Download

The owner looked at Azure Artifact Signing (Trusted Signing's new name) on 7 December 2026 and wants the download to open without SmartScreen's warning. Nothing was created; it costs a monthly fee and needs the owner's identity checked, so every step here is his to approve:

1. In the Azure portal, Artifact Signing Accounts, Create (the Basic plan), in the owner's subscription. Then an identity validation: check first that an individual in Belgium can pass it, the service limited who qualifies.
2. A certificate profile of the Public Trust kind once the identity is approved.
3. Sign the published exe with `signtool` and the Artifact Signing dlib before the update signature is made: the `openssl` signature and GitHub's digest must cover the exe as it ships.
4. Check on a PC that never ran it that a fresh download opens without the warning, then drop the README's `Windows may warn` line and write the signing step into `Docs/Release.md`.

If it does not fit, the other routes are in `Docs/Release.md`, Windows' Warning On A Download.

## 7. Left Open

Listed in `Docs/Release.md`, What 7 December 2026 Taught, Left Open: two friends with the same name during a hiccup, the late joiner above, Maze Race's bottom row under the score pills. Six more mini games were only suggested, none built; the owner has the list.

## 8. Finish

Update `CLAUDE.md` and `Docs` for what changed, delete this file, and commit and release as `Docs/Release.md` says.
