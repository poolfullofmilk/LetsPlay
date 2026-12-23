---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CoinRush.ts"
  - "Tests/Games/CoinRush.ts"
---

# Coin Rush (45 s, `run`, levelled)

- Silver coins worth 1 last 12 s, gold ones (10%) worth 3 last 4 s; about 2 a second plus 0.5 per present player over 2, none new past 30 on the board, loose ones counted, each announced on the best of 8 spots away from runners and coins.
- Touching a coin takes it, the nearer winning when two touch it in one tick.
- Bumps; a dash hit knocks a fifth of the victim's coins loose (rounded, 1 to 5, none from an empty purse), announced where the victim stood and lying 12 s as silver for anyone, the victim too.
- Ranked by coins; coins knocked loose feed Pickpocket.
- The place: a sunken vault with torches and chests; silver coins carry a square and gold ones a star and a glow.
