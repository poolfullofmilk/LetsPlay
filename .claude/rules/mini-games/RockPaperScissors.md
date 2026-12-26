---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/RockPaperScissors.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/RockPaperScissors.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/PlayYard.ts"
  - "Tests/Games/RockPaperScissors.ts"
---

# Rock Paper Scissors (65 s, `run`, levelled)

- Everyone carries a sign, dealt as evenly as the count allows. Touching a rival yours beats (32 px, a dash's whole path counts, the nearer catcher wins a tie) scores 1.
- The caught one is pushed, stunned 0.6 s, safe 1.5 s under a shield and comes back as the sign that beats the catcher's, so the signs never all become one. A stunned runner catches nobody.
- Equal signs bump and a dash shoves; a shielded rival or one with another sign is passed through. Dash every 2.5 s.
- Fresh signs for everyone every 12 s, 6 s with 2 players (`everyFor`, else two who take turns tie a third of their games), told 1.5 s ahead by `drawSoon` and a draining ring round every sign, with a whistle a second before. The new signs reach the view 150 ms before they show. Nobody is caught in the first 0.5 s after a deal. If everyone present is alike, a deal comes 1.5 s later.
- 12 playgrounds (`yards`) from 12 kinds of solid things: benches, hedges, brick walls, climbing domes, planters, ping pong tables, tyres, paddling pools, roundabouts, sandpits, tubes and toy cubes. The seed picks one, mirrors it (`turn`) and gives it one of 4 floors; the view holds those three numbers and every page works the rest out (`solidsOf`). Starts stay clear of everything (`spotsRound`).
- A new deal counts once the slowest page shows it, 100 ms at most (`mostBehind`).
- Your page rings whoever you can catch in green and whoever can catch you in red; the sign itself is drawn large, so colour never stands alone.
- Away players hold no sign, are never caught and are left out of the deal.
- Ranked by points; the most catches of whoever caught you last, 1 at least, feed Grudge Holder.
- The place (`Toy/Places/RockPaperScissors.ts`): A school playground at noon. The court keeps the size and corner of the old painter and lies flush with its floor (painted court, asphalt, clay, grass). Lines, chalk and what beats what (`guideOf`) are still painted by the game (`paintMarks`) and printed on that floor, weaker and with grain.
- Things of the rules (`Toy/PlayYard.ts`) cover their cell exactly as drawn, their height leans inside of it, so never give them a taller model.
- The caretaker sits in the only gap between the words of the top bar (x 1530), the school's roof under the bar stays free.
