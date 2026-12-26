---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CoinRush.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/CoinRush.ts"
  - "Tests/Games/CoinRush.ts"
---

# Coin Rush (45 s, `run`, levelled)

- Silver coins worth 1 last 12 s, gold ones (10%) worth 3 last 4 s; about 2 a second plus 0.5 per present player over 2, none new past 30 on the board, loose ones counted, each announced on the best of 8 spots away from runners and coins.
- Touching a coin takes it, the nearer winning when two touch it in one tick.
- A magnet (`magnet`) drops at 7 s and every 10 s after, the best of 8 spots far from whoever leads, and waits 6 s. For 3 s every coin within 130 px flies to whoever took it, unless somebody touches that coin. It is worth about 4 coins to a bot; at 200 px and 4 s it was 8 and decided games.
- Bumps; a dash hit knocks a fifth of the victim's coins loose (rounded, 1 to 5, none from an empty purse), announced where the victim stood and lying 12 s as silver for anyone, the victim too.
- Ranked by coins; coins knocked loose feed Pickpocket.
- The place (`Toy/Places/CoinRush.ts`, from above): the treasure chamber of an Egyptian king by the light of eight fire bowls, a painted wall with a sealed door along the top. Only here: a golden coffin ajar with a bandaged hand on its rim that drums while gold lies about, two jackals, a boat for the sun, and a cobra in a jar that ducks when a runner comes near.
- The floor is uneven flagstones with a sun, a beetle, a snake, a boat and an eye painted on them (`paintFloor`), dim and worn. The stone stays dark and cool: a warm brown one hid the brown player, a light one the silver coins. No painted disc as large as a coin: it read as one, or in coral as the red player. Silver coins carry a square, gold ones a star and a glow (`showCoin`).
