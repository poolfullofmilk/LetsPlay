# Publish, Install And Updates

How LetsPlay is published, how it installs, updates and uninstalls itself, and what the release of 7 December 2026 taught. Read before a release or before touching `Install`, `App` or the csproj. Part of `CLAUDE.md`, its rules bind the same way. The install and update code is LetsClip's, brought over on the owner's ask of 7 December 2026 without its tray and its start with Windows.

## Publish

- `dotnet publish LetsPlay.Desktop -c Release -o <folder>` gives one self-contained exe, `LetsPlay_v<version>.exe` (the csproj names it after `<Version>`), which unpacks itself to `%Temp%\.net\<exe name>\<id>` on its first start.
- Versions read like their tags everywhere (`AppInfo.VersionText`): `v1.0.1`, and `v1.1` for a version with no third part. The relay gets the same text without the `v` in `App-Version`; the Azure relay took `1.0.1` on 7 December 2026.
- The next version is the next patch (`1.0.2` after `1.0.1`) unless the owner names another. v1.1 went out by mistake on 7 December 2026 for what should have been v1.0.1 and was withdrawn the same hour, release and tag.

## Releasing

Only when the owner says publish. In order:

1. `git pull`, then every check of Every Round (`CLAUDE.md`) on the commit to ship.
2. Bump `<Version>`, update the README and the demo if the screens changed (`Docs/Verify.md`, The Demo).
3. Commit everything as one short Title Case line, no body, no attribution, under the owner's `poolfullofmilk` account and signed, so GitHub shows Verified (`git log --format=%G?` reads `G`). On the work laptop that means the noreply address and the `Work Laptop Signing` SSH key that `~/.gitconfig-personal` sets for `C:/Users/YusufTuncay/source/repos/poolfullofmilk/`; a clone anywhere else needs `git config --local include.path C:/Users/YusufTuncay/.gitconfig-personal` first. On the gaming PC `~/.gitconfig` signs every commit with `~/.ssh/id_ed25519_signing`, whose public half must be among `gh api user/ssh_signing_keys`. Check both before pushing to `master`.
4. Publish from that commit to a scratch folder and start the exe copied alone into an empty folder: it must install itself and open (Install below). That is the release's lone exe test. On a PC with LetsPlay installed it would take over that install at once, so there update the installed copy first (release, then Update Now, What Changed, uninstall) and make the lone exe start the reinstall.
5. Sign the exe in Git Bash: `openssl dgst -sha256 -sign ~/.letsplay/update-signing.pem LetsPlay_v<version>.exe | base64 -w0 > signature.txt`, then `gh release create v<version> LetsPlay_v<version>.exe --title "LetsPlay v<version>" --notes-file signature.txt`. The release body is that one line and nothing else, the exe the only asset. From PowerShell always `--notes-file`: an empty `--notes ""` is dropped and shifts the exe into the tag's place.
6. Check that `releases/latest` redirects to the new tag, that the asset's `digest` matches the local exe's SHA-256 and that the body verifies: `openssl dgst -sha256 -verify <public key> -signature <decoded body> <exe>`.
7. Two minutes later delete the previous release with its tag (`gh release delete <tag> --yes --cleanup-tag`) and the local tag. Delete every workflow run but the release commit's, whose Build run runs to its end and is the one kept.
8. Never publish a version already out under the same tag, and never one lower than the latest: installs only take a higher version.
9. The relay's `Latest` for LetsPlay is the owner's to raise. Copies of different versions must not share a party once the page, the board or a game changed.

## Install, Update, Uninstall

`LetsPlay.Desktop/Install`: `Updater` (the check, the download and its three proofs, the swap), `Updater.Install` (moving in, taking over, cleaning up), `Updater.Uninstall`, `WindowsRegistration` (shortcuts and the Apps entry). Debug builds, sandboxed copies and an exe renamed to anything but `LetsPlay_v*.exe` or `LetsPlay.exe` never install, register or replace anything (`Updater.CanInstall`, `WindowsRegistration.Registers`).

- **Install.** A download started from anywhere copies itself to `%LocalAppData%\Programs\LetsPlay\LetsPlay.exe`, starts that copy with `--installed-from <download>` and exits (`MoveToInstallFolder`). The installed copy then writes the Start menu shortcut (`Programs\01 Apps` where that folder exists, the owner's machines, else `Programs`), the Desktop shortcut (made by an install from a download, kept current after, never brought back once deleted), and `HKCU\...\Uninstall\LetsPlay` (name, version, publisher, icon, folder, size, no modify or repair, `UninstallString` `"<exe>" --uninstall`), and deletes the download it came from. An unwritable folder leaves it running from where it is.
- **A newer download over a running install** takes over: the installed exe is set aside as `LetsPlay_v<its version>.exe`, the download takes the name, the running copy is asked to exit (the `Exit` signal, heard by every version) and the new one waits for it up to 30 s (`--after-update <pid> <old exe>`). An older or equal download just starts the installed copy.
- **Signals.** `Show` is per version, so a new download opens beside an old window that knows nothing of installs (v1.0 only showed itself again); `Exit` is shared by every version. A copy asked to exit says goodbye to its party without the question closing asks (`MainWindow.EndNow`).
- **Update.** `Updater.CheckAsync` reads the `releases/latest` redirect without following it, no token, at every start and from More, Check For Updates. A newer release is offered in a dialog (`LetsPlay v1.0.2 Is Out`, Update Now), at start only while no party is on; the relay's Out Of Date panel offers the same. Update Now downloads `LetsPlay_<tag>.exe` into the install folder under a name one try owns (`.<guid>.download`), proves it (below), swaps the names and starts it; the old copy ends its party and exits, and the new one deletes it. A new version that cannot build its window hands back to the exe it replaced. The dialog shows megabytes and a percent over its bar while it downloads.
- **What Changed.** The csproj stamps the commit a build came from (`AddCommit`, `AppInfo.Commit`). The first start of a new build reads the commit titles since the one last seen (`UserSettings.SeenCommit`, GitHub's compare API, newest first, 250 at most) and shows them once, `Updated To v1.0.2`, before any offer of a newer release; unreadable, it asks again next start. In master after v1.0.1, never seen running yet; v1.0.1 itself stores no commit.
- **Clean up.** A start as the installed exe deletes older `LetsPlay_v*.exe` beside it, and every other unpacked copy under `%Temp%\.net` (renamed first, so a copy still running refuses as a whole and loses nothing).
- **Uninstall** (`--uninstall`, from Settings, Apps): asks the running copy to exit, removes the shortcuts and the Apps entry, the logs and the browser profile (`%LocalAppData%\LetsPlay`), says `LetsPlay Is Uninstalled`, then a hidden `cmd` removes the install folder, that data folder again and the unpacked files once the exe has gone (v1.0.1 itself leaves the browser profile, still held for a moment). The name in `%AppData%\LetsPlay\settings.json` stays.

## Signed Updates

- An update must pass three proofs before it runs (`Updater.DownloadAsync`): GitHub's SHA-256 of the asset (the release API's `digest`), an ECDSA P-256 signature of the exe in the release body, checked against the public key in `Updater.SigningKey`, and the exe's own version being the one its tag names (signed is not tagged: an older signed exe under a newer tag is refused). Any miss throws `InvalidDataException` and the dialog says `The Update Could Not Be Verified And Was Not Installed`. The cases are in the Debug self test (`SelfTestPasses`).
- The private key is `~/.letsplay/update-signing.pem`, made on the work laptop on 7 December 2026, the owner's word. It is outside every repository: never commit it, never upload it, never print it. The owner keeps a copy as `LetsPlay-UpdateSigning.pem` in his iCloud backup, beside LetsClip's `LetsClip-UpdateSigning.pem`. Without it no release can be signed and installs stop updating themselves; every install from v1.0.1 on refuses an unsigned update.
- v1.0 has no updater: its users download v1.0.1 by hand once, and it installs itself from there.

## Windows' Warning On A Download

The exe is not code signed, so SmartScreen warns on the first run of a download (`More info`, then `Run anyway`, the README's line). An update installed by LetsPlay itself carries no mark of the web, so only the first download warns, and reputation builds by itself as more people run the same exe. The owner asked on 7 December 2026 for a cheap way round it for LetsPlay, LetsClip and LetsControl; both were tried that day and closed:

- **Azure Artifact Signing** (Trusted Signing's new name, about 10 dollars a month, one certificate for every app): individual identity validation is not offered for Belgium (`The country on this billing account is not currently supported for individual identity validation`), and organization validation needs a registered business, which the owner does not have. The account made for the try, `poolfullofmilk-signing` in the `General` resource group, was deleted the same day.
- **SignPath Foundation** (free for open source): asks for an active user base and proof of it, which these apps cannot show yet.

Try again when either changes: Belgium is added for individuals, the owner registers a business, or an app has the users SignPath asks for. A Microsoft Store listing, signed by the Store, was not looked into.

## What 7 December 2026 Taught

A review of the whole app before the owner's first session with friends, then v1.0.1. What was found and fixed is in `Docs/Games.md`, `Docs/Security.md` and `Docs/Verify.md` beside the rule it changed. What was tried and dropped, so nobody tries it again blind:

- **Moving the games to C#** was weighed and dropped: WebRTC, the canvas and pointer lock come free in WebView2, a port rewrites about 6,600 lines for nothing a player sees. `// @ts-check` with JSDoc is the cheap step if types are wanted.
- **Sending everything through the relay** to be fairer or steadier was weighed and dropped: a relayed link adds a hop and a server that can fail. Fairness comes from the host judging each action at the moment that player saw it.
- **Push slack scaled by the time since the last report** (against a flood of reports after a shove) was tried and reverted: with uneven arrival it snapped honest runners back far more often. The flat slack stays; a modified copy can still gain a little after a shove.
- **A silent audio stream to keep a minimised host's timers fine** was tried and made the pace worse; the dips in Who's Driving's pace were four cold copies on one PC (`Docs/Verify.md`).
- **Skipping the host's correction while a runner is frozen** was proposed and refuted: the new It would teleport on every screen when the freeze ended.
- **Refusing a newcomer when only freed seats are left** was proposed; instead the newcomer gets the freed seat and a fresh record, since a full party would otherwise read Full with a seat empty.
- **Left open then, since closed:** two friends with the same name could take each other's seat during a hiccup, fixed by the `InstallId` each copy makes once; one late joiner in about fifteen failed to connect, and a link never up in 15 s is now made once more; `Tests/Party.cs`, which could not run on the work laptop, ran 21 of 21 on the gaming PC. Still open: Maze Race's bottom row runs under the score pills, judged readable.
- **A layout split** (the board's layout sent once, only moving parts after) was planned for smaller views; view patches (only what changed since a page's last view) cover every game with no per game split and cut views by about three quarters.
- **The 60 px stale gate** dropped reports that landed far from the host's runner after a snap, and with it honest reports after a long shove; snap numbers in views and reports replaced it, since a report from before the last snap is known exactly.
- **The join miss:** one click of twenty late joins never reached the app, no log line at all, and 8 quick joins straight after all got in; not seen again, so nothing was changed for it.
- **King of the Hill:** the hill wandered at under 630 px/s with a radius of 240 to 120 and a dash only shoved; the owner found it tame, so on 7 December 2026 a dash stuns for 0.6 s while the shove carries about 750 px, the hill rushes and lingers on a pace wave (0 to 714 px/s over 40 seeds), and it shrinks from 180 to 90.
- **Smoothness, the owner's ask of 7 December 2026:** others moved in 30 steps a second (reports at 30, each held until the next host tick), and a 243 Hz screen drew 12 and 16 ms frames by turns. Reports went to 60 a second over the unreliable channel, each stamped with its own time, so every page draws each player between two of their own moves; frames take the same number of refreshes each time. An adaptive glide was weighed and left out: the fixed 50 ms rides out about 20 ms of jitter each way, and past that a frame catches up now and then.
- **Slips of that release, fixed the same hour:** the first push was under the right account but unsigned, since the clone sat outside the folder `~/.gitconfig-personal` covers (the commit was signed again and replaced); the version was bumped to 1.1 where the next patch was meant; the older Actions runs were left until the owner asked.
