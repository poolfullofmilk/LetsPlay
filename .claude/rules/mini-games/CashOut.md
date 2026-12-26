---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CashOut.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/CashOut.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/LaunchLand.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Blaze.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/DuskSky.ts"
---

# Cash Out (10 rounds, `point`)

- A pot grows from 100 about 1.28 times a second (e^0.25). Click to bank it and leave the round; at a hidden moment it crashes and everyone still in gets 0.
- No crash in the first 2 s, then a chance that grows each moment (`crashAfter`), and at the 1000 ceiling at the latest: about a fifth crash under 300 and 4 in 10 under 400. Banking around 500 pays best on average.
- Rounds and crashes are announced, so every page starts together and stops exactly at the crash; a modified client learns a crash 200 ms early, about what the 150 ms grace gives.
- The last to bank before the crash gets +50% on that bank. A round ends early once everyone banked, unless the crash already showed. Banks count by seen time.
- Points only, no money theme. Ranked by the total; the biggest single bank feeds Daredevil.
- The place (`Toy/Places/CashOut.ts`, models in `Toy/LaunchLand.ts`, fire and smoke in `Toy/Blaze.ts`, the sky in `Toy/DuskSky.ts`): a launch site on a tropical coast right after sunset, a tower with marks, a crawler before the open hangar, tanks with frost, and a lagoon that mirrors all of it (`Toy/Mirror.ts`). In front families on the roofs of their cars and a television van with a reporter whose hair stands up.
- The rocket climbs on one axis (`rocketX`) past the marks (`levelOf`), the pot stands on a bulb-lit display, whoever banks hangs by parachute at their amount and the crash blows the rocket apart. Page and painter without WebGL2 take these places from the same constants, so both show the same field.
- Parachutes open in three columns 35 px apart, each in the first one with 60 px of room. Where all three are full the older ones of that column sink until the new one has its room, so no face hides behind another. The display begins right after the third. The rocket's boosters reach 40 px to either side: a wider rocket would cover the first one. The families cheer at the start and once everyone banked, never at a crash.
- A bank card keeps its place from the left for the whole round (`places` of `drawResultCards`), so none moves aside while one reads. Cards and parachutes fade in the last 150 ms before the next round.
- The next rocket comes up out of the pad in the last 0.75 s of a result (`drawRising`), so no round begins with one out of nothing, and the trail follows the old one out of the picture. Players in the air wear no shadow, their toys are asked for ahead (`keepFloating`).
- The near bank is a layer of its own with its own plane of focus, or what lies beside the cars is a blur. Lucky stars land in the free sky or on the lagoon (`luckySpots`).
