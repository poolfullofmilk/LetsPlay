---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CashOut.ts"
---

# Cash Out (10 rounds, `point`)

- A pot grows from 100 about 1.28 times a second (e^0.25). Click to bank it and leave the round; at a hidden moment it crashes and everyone still in gets 0.
- No crash in the first 2 s, then a chance that grows each moment (`crashAfter`), and at the 1000 ceiling at the latest: about a fifth crash under 300 and 4 in 10 under 400. Banking around 500 pays best on average.
- Rounds and crashes are announced, so every page starts together and stops exactly at the crash; a modified client learns a crash 200 ms early, about what the 150 ms grace gives.
- The last to bank before the crash gets +50% on that bank. A round ends early once everyone banked, unless the crash already showed. Banks count by seen time.
- Points only, no money theme. Ranked by the total; the biggest single bank feeds Daredevil.
- The place: a rocket climbing past its launch tower's marks; the pot stands on a bulb-lit display, whoever banks hangs by parachute at their amount and the crash blows the rocket apart.
