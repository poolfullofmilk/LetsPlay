# Security

What LetsPlay protects, how, and where the code enforces it.

## Threats

- A friend, or someone pretending to be one, trying to reach the host's PC through the game.
- Someone guessing or overhearing a code.
- The relay, or anyone on the path, reading or changing what the apps send.
- A friend cheating in a game.

## Defences

| Defence | Where |
|---|---|
| Nothing a friend sends reaches the host's PC: no `SendInput`, no keyboard hook, no `WebMessageReceived` handler; the page calls .NET only through `Party`'s five `[JSInvokable]` methods, which carry signals, lobby text and log lines (`Note` keeps 600 characters on one line, so a page can never forge a second log line) | `MainWindow`, `Party` |
| The page is locked down: no outside page, download, popup, DevTools (Debug sandboxes excepted), context menu, permission or screen capture | `MainWindow.SetUpBrowser` |
| The code is proved with J-PAKE (BouncyCastle, NIST 3072), so the relay never learns the 6 secret digits; one wrong try burns the code and the host gets a fresh one, friends already in stay | `SecureChannel`, `Hosting` |
| Every message on the relay is sealed with AES-GCM under keys from the J-PAKE secret (HKDF, `LetsPlay v1`); each friend's link re-keys with fresh halves from both sides every time it pairs | `SecureChannel`, `Peer`, `FriendLink` |
| WebRTC runs DTLS; its offers and candidates travel only inside the sealed link | `Party.ts` |
| A friend's message is parsed only as JSON under 64 KiB, an input under 2000 characters; positions must be finite numbers and are clamped to the board; names are cleaned (no control or direction marks, 16 letters) | `Party.ts`, `Board.ts`, `PlayerName` |
| The host judges everything: a runner starts where the game says, every reported move is checked for speed and walls (`Runner.accept`), clicks count at arrival minus at most 150 ms of lag | `Board.ts`, `Runner.ts` |
| Who's Driving puts no role or driver on the wire: a cursor snap reaches the driver's page alone (every page got it with the driver's slot until 7 December 2026), the round count takes a round's Saboteurs as served only at the reveal, every driver's first leg has the same 4 s least, and a page's secret travels in the same message as its view | `Board.ts`, `WhosDriving.ts` |
| An update runs only after three proofs: GitHub's SHA-256 of the asset, the owner's ECDSA P-256 signature of the exe in the release body, and the exe's own version being its tag's; the private key is on no server and in no repository | `Install/Updater` |
| Install, shortcuts and the Apps entry are per user (`%LocalAppData%\Programs`, `HKCU`), nothing asks for elevation; uninstall deletes only LetsPlay's own folders, named in full | `Install/Updater`, `WindowsRegistration` |
| Release builds read no test switch (`LETSPLAY_ROOT`, `LETSPLAY_DEBUG_PORT`, `LETSPLAY_FORCE_TURN`, `LETSPLAY_QUIET`) and drop every `WEBVIEW2_` variable | `AppInfo.TestSwitch`, `App` |

## The Relay Now Chooses TURN Servers

LetsControl's rule was that the relay chooses no servers: its apps used only their own fixed STUN list. LetsPlay changes that on purpose, the owner's plan of 5 December 2026: friends behind strict networks need TURN, and Cloudflare's TURN needs short lived credentials only a server holding the API token can mint. So on every link pairing LetsRelay sends `ice`, a list of TURN servers with credentials. Because the relay is not trusted with the game, the app accepts only what fits Cloudflare's TURN (`IceList.For`): `turn:` or `turns:` URLs on `turn.cloudflare.com`, ports 3478, 5349, 443 or 80, 8 URLs at most; anything else is dropped. STUN stays the app's own fixed list. A hostile relay could at worst point a link at Cloudflare's TURN with its own credentials, which sees only DTLS-encrypted traffic.

## Known Limits

- Local IP addresses are shared with friends (mDNS hiding is off) so friends on one network connect directly; friends already know each other.
- A modified copy of LetsPlay on a friend's PC can still aim better than its owner could; it cannot move faster than the rules or act for anyone else.
- TURN needs the owner's Cloudflare key on the App Service; without it a friend behind a strict network cannot connect.
