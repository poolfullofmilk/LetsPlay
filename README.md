# LetsPlay

| Lobby | Board |
|---|---|
| ![Lobby](Screenshots/Lobby.png) | ![Board](Screenshots/Board.png) |

## Features
- Hosts a party of 2 to 10 with one 9 digit code, nothing to sign up for
- Plays Cursor Party, 48 quick mini games for everyone's mouse, 5 to all of them a party
- Plays Treasure Trail, the same mini games with a board between them: three maps to pick from, gems to race for, a shop with 24 items to move, guard, hurt and steal, portals, gold rain and a ghost
- Surprises you now and then with a twist: double stars, turbo, tiny players, dash frenzy or lights out
- Dresses every player in their own shape, color, hat and trail, with reactions on keys 1 to 6
- Keeps everyone's wins, best scores and favorite games
- Lets you practice any mini game alone against bots
- Adds a bot to play against when nobody else is around
- Shows every game in a guide, a picture and a few lines each
- Connects straight between the PCs, through a relay only when a network needs it
- Lets a friend who left or dropped rejoin with their score, items and place on the board
- Installs from one small window, updates itself from inside the app and shows what changed

## Quick start
1. Everyone downloads the exe from the [latest release](https://github.com/poolfullofmilk/LetsPlay/releases/latest) and runs it, a window then installs LetsPlay and opens it, and it is in Start from then on
2. The host clicks Host Party and reads out the code
3. Friends type it under Join a Party, everyone clicks Ready

## ⚠️ Important
- Made for Windows 11, friends can never control your PC through a game
- The first run can take up to a minute before its window shows, since it unpacks itself first
- Windows may warn on the first run since the app is not signed: More info, then Run anyway

## Technical details
- .NET 11, WPF, Blazor and MudBlazor in one self-contained exe, with WebRTC inside WebView2
- Updates are checked against GitHub's checksum and the author's signature before they run
- MIT, see [LICENSE.txt](LICENSE.txt) and [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)
