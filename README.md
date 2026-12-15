# LetsPlay

| Lobby | Board |
|---|---|
| ![Lobby](Screenshots/Lobby.png) | ![Board](Screenshots/Board.png) |

## Features
- Hosts a party of 2 to 10 with one 9 digit code, nothing to sign up for
- Plays Cursor Party, 47 quick mini games for everyone's mouse, 8, 16 or all of them a party
- Plays Treasure Trail, the same mini games with a board between them: three maps to pick from, gems to race for, ten items to play, portals, gold rain and a ghost
- Adds a bot to play against when nobody else is around
- Shows every game in a guide, a picture and a few lines each
- Connects straight between the PCs, through a relay only when a network needs it
- Lets a friend who left or dropped rejoin with their score, items and place on the board
- Installs itself on the first run, keeps itself up to date and shows what changed

## Quick start
1. Everyone downloads the exe from the [latest release](https://github.com/poolfullofmilk/LetsPlay/releases/latest) and runs it once, LetsPlay is in the Start menu after
2. The host clicks Host Party and reads out the code
3. Friends type it under Join a Party, everyone clicks Ready

## ⚠️ Important
- Made for Windows 11, friends can never control your PC through a game
- Windows may warn on the first run since the app is not signed: More info, then Run anyway

## Technical details
- .NET 11, WPF, Blazor and MudBlazor in one self-contained exe, with WebRTC inside WebView2
- Updates are checked against GitHub's checksum and the author's signature before they run
- MIT, see [LICENSE.txt](LICENSE.txt) and [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)
