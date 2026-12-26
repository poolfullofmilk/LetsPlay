# LetsPlay

| Lobby | Board |
|---|---|
| ![Lobby](Screenshots/Lobby.png) | ![Board](Screenshots/Board.png) |

## Features
- Hosts a party of 2 to 10 with one 9 digit code, nothing to sign up for
- Plays Cursor Party, 76 quick mini games for everyone's mouse
- Plays Treasure Trail, the same mini games on six boards with gems, items, duels and a ghost
- Picks the board that suits the number of players
- Shows every game and board as a little 3D toy world with real light, water and weather
- Surprises you with twist rounds, a boss to beat together and a crown to steal
- Dresses every player in their own shape, color and hat with a face that blinks and cheers
- Shows every game in a guide and lets you practice every mini game against bots
- Keeps everyone's wins and records
- Keeps everyone's likes and dislikes online without a name so good mini games come up more often
- Lets a friend who left or dropped rejoin with everything they had
- Plays on with a friend as the new host when the host leaves or crashes
- Connects straight between the PCs, through a relay only when a network needs it
- Picks the graphics quality for your PC: Low, Medium or Maximum
- Installs from one small window and updates itself

## Quick start
1. Everyone downloads the exe from the [latest release](https://github.com/poolfullofmilk/LetsPlay/releases/latest) and runs it to install LetsPlay
2. The host clicks Host Party and reads out the code
3. Friends type it under Join a Party and everyone clicks Ready

## ⚠️ Important
- Made for Windows 11
- Friends can never control your PC through a game
- The first run can take up to a minute before its window shows, since it unpacks itself first
- Windows may warn on the first run since the app is not signed: More info, then Run anyway

## Technical details
- .NET 11, WPF, Blazor and MudBlazor in one self-contained exe, with WebRTC inside WebView2
- The games are strict TypeScript with their own WebGL2 renderer for the 3D look, no engine and no library
- The party log, with names and frame rates, goes to the maker of LetsPlay when they play along
- Updates are checked against GitHub's checksum and the author's signature before they run
- MIT, see [LICENSE.txt](LICENSE.txt) and [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)
