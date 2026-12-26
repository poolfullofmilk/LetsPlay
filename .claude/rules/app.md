---
paths:
  - "LetsPlay.Data/**"
  - "LetsPlay.Services/**"
  - "LetsPlay.Desktop/**/*.cs"
  - "LetsPlay.Desktop/**/*.razor"
  - "LetsPlay.Desktop/**/*.xaml"
  - "LetsPlay.Desktop/**/*.csproj"
  - "LetsPlay.Desktop/wwwroot/CSS/**"
  - "LetsPlay.Desktop/wwwroot/index.html"
  - "LetsPlay.Desktop/Scripts/Party.ts"
  - "LetsPlay.Desktop/Scripts/Page.ts"
  - "Tests/Party.cs"
---

# The App Around The Games

## Menus

- Menus are calm, modern and flat like `LetsShared.Look`: nothing moves behind them, no button lifts or squashes, few things at once, no random icon pairs. Playful menus were tried and undone (`wayyy too playful`) (the owner).
- Outside the Settings popup only Ready is `Variant.Filled`, every other button `Variant.Text`. Shared dialogs keep their one filled answer (the owner).
- The Settings popup is built like LetsClip's Settings (the owner): one panel of settings, in a game a second one of what one does there, and the way out alone at the end in red.
- The words on its buttons stay as short as `Open`, `Enter`, `Copy`, `Vote` and `Go`: MudBlazor's least width then makes them all alike.
- Both volumes share one row, since in two rows the slider of one would open over the icon of the other.
- The app bar holds only what a moment needs, Pause and a settings dialog in a game (the owner).
- Ten players fit a 720p window. The Games Guide fits without scrolling from 1536 by 864 up.
- A `transform` on a button's hover also moves a switch's thumb, which then looks switched.
- The app's icon has LetsClip's style like every app's (the owner), here a gamepad: `~/.claude/guides/New-Project.md`, An App's Icon.

## The Party

- One code for 2 to 10. A wrong code or an unfinished join burns it (leaving halfway too, or guesses were free), friends in stay. Lock and a full party keep it.
- A friend's link that never came up is made once more, one lost later restarts ICE. Only the host offers, so offers never cross.
- A message is given a moment before the link is let go, or it is lost. Disposing with a read pending resets the connection, so wait for the relay to close.
- A relay that refuses this version mid party is only a lost network: the game runs on over WebRTC.
- The Try Now wake source is taken before the `try`, so a press meanwhile still wakes the wait.
- A friend who proved the code just as the party ended or changed hosts is disposed, or nothing ever stops that link.
- A friend who dropped returns to their own seat and all they had until that game ends, matched on `InstallId`, which is never shown and reaches the host and next host alone.
- Rejoin Your Party keeps the code 3 hours, over an app restart too. The host sends friends each new code over the sealed link.
- The party outlives its host while two friends or more are in it. The host names the next one each second (`nameHeir`), who holds the `InstallId`s and `keep`'s last answer.
- When the host's link is gone, the next host takes over only once two friends prove they lost the host, so one bad connection never splits a party. A host whose friends are all gone follows the same way.
- The old links stop without `bye`, or a host who lost everyone would free their seats instead of following.
- Under a new host the running mini game or board turn starts over from the last kept standings.
- A layout that starts with a party on means the page reloaded and every link is lost, so it ends the party.
- Game reports do not count as input for Away. A Ready player is never Away as a game starts.
- Changing the game, its Length or the Board resets everyone's Ready.
- Versions never mix: LetsRelay's `Latest` keeps older copies out, `protocol` in `hello` turns another version away.
- .NET starts a party through `letsPlayStart` (`Page.ts`): `Party.ts` is a module that loads after the page. `Page.ts` is a plain script Blazor calls before any module, so it has no `import`.

## Window And Install

- Closing during a party asks first, after leaving full screen and the captured mouse, and only once the close is cancelled: a closing window cannot show itself. A second close ends anyway, so a stuck page never keeps the window.
- Every version hears `Exit`, so a newer install reaches whichever runs. `Show` is each version's own, so a new download opens beside an old window.
- Both versions share the WebView2 folder, which works only while `MainWindow`'s browser arguments stay the same.
- The window focuses the page on every activation, since pointer lock is refused without native focus. `Failed To Capture The Mouse` in the log is the first place to look when a mouse leaves the board.
- The plain WebView2 control, since the default composition one copies every frame.
- `WebRtcHideLocalIpsWithMdns` is off and background throttling too, so friends on one network connect directly and a minimised host keeps its ticks.
- `Scripts.targets` of the shared look compiles the scripts during the build and adds `wwwroot/JS` to the content itself.
- Updates are offered, never forced: at start only with no party, from More at any time. An update never makes a Desktop shortcut.
- `Updater.ShowSetup` comes right after `Updater.Use`, `EndSetup` at `ContentRendered` and on every way out of a start.
- Uninstall closes an open copy, refuses while one still runs and keeps all of `%AppData%\LetsPlay`.

## Data And Logs

- `%AppData%\LetsPlay` holds `settings.json` and `stats.json`. `stats.json` is never deleted, a damaged file is kept beside (`JsonFile`).
- `Graphics` in `settings.json` is null until somebody picks a quality by hand, and then a number, because one unknown word there sets the whole file aside.
- Muted is kept beside the volume, so a click brings the former volume back. A volume of 0 is an old file's way of saying muted.
- `likes.json` beside them holds this PC's own votes and everybody else's totals (`Likes`), kept apart so a vote counts here at once and never twice.
- The whole list of own votes goes to LetsRelay's `/letsplay/likes` with every vote, as the app starts, as a party starts and at each game's countdown, so a lost vote arrives with the next call. A PC that never voted only asks for the totals.
- Nothing waits for that call or shows that it failed. One runs at a time and the last one always carries the newest votes.
- LetsRelay knows a voter by the SHA-256 of `LetsPlay Likes|<InstallId>`, never by the id or a name. The first vote keeps it beside the votes, so lost settings with a new id never count a person twice.
- The exe is installed in `%LocalAppData%\Programs\LetsPlay` or the picked folder, the WebView2 profile and `Logs` lie in `%LocalAppData%\LetsPlay`.
- A Debug build uses `LetsPlay Debug` folders. `LETSPLAY_ROOT` (sandbox with its own instance signal), `LETSPLAY_DEBUG_PORT`, `LETSPLAY_FORCE_TURN` and `LETSPLAY_QUIET` work in Debug only, and Release drops every `WEBVIEW2_` variable.
- The page logs as `LetsPlay.Page` into the party log alone: its lines name players, so they never reach the day log or Report a Problem (`PrivateLogger`).
- When a friend hosts, the owner alone gets the host page's whole log, written as `The Host: ...` (`follows`, the owner's wish). The host's log says so.
- Stats count finished games on this PC by name, bots and practice left out.

## Security

It guards against a friend reaching the host's PC, a guessed or overheard code, the relay or path reading or changing traffic, and a cheating friend.

- `PageWebView` and `MainWindow` lock the page: no outside page, download, popup, DevTools (Debug sandboxes excepted), context menu, screen capture or permission but autoplay.
- J-PAKE: the relay never learns the 6 secret digits. Never skip round 3, only there does a wrong code show.
- Each relay message is sealed with AES-GCM and each link re-keys every time it pairs. Nonces count up, so a message is sealed inside the send lock.
- Handover links start from keys the old host drew for each pair (`SecureChannel.FromKey`), so no friend poses as another or as the host.
- A friend's message is capped in size, positions are finite and clamped, a name loses control and format characters (direction marks would turn the text around it) and ends at 16 letters (`PlayerName`).
- Only the owner forces a pause or end or reads the host's log: `OwnerKey` signs `LetsPlay Owner|<nonce>|<seat>|<what>`, checked against `ownerKey` in `Party.ts`.
- Updates run only after GitHub's digest, the owner's signature and the exe's version agree. Installs are per user, without elevation.
- The relay picks TURN servers, so `IceList.For` keeps only `turn.cloudflare.com` URLs, never widened. STUN stays the app's own list.
- Known limits: friends see each other's local addresses, and without `Turn__KeyId` and `Turn__ApiToken` on the App Service a friend behind a strict network cannot connect.
- `letsPlay.peek()` is a read-only test hook showing only what that page may see.
