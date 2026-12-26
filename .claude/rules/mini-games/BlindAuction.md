---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/BlindAuction.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/BlindAuction.ts"
  - "Tests/Games/BlindAuction.ts"
---

# Blind Auction (8 lots, `point`)

- 50 things with their own picture, 8 a game. The same eight worths every game, 2, 4, 5, 6, 7, 8, 10 and 12 points, in a fresh order.
- Four of lots 2 to 7 are special, each another of 7 kinds, said on a sign: the mystery box (its worth reaches the view only once it is sold), the lowest bid wins, the winner pays the next lower bid, everyone pays, two for one (double the points), a chest of 60 coins instead of points, half price.
- One of each lot up to 5 players, two up to 8, three from 9, each to another bidder.
- 8 s to bid on a rail from 0 to the coins you have left, 100 at most, in steps of 5. A click by seen time sets the bid, a second click on it locks it, one elsewhere opens it again; your own page shows it at once. Once everyone present has bid it closes within 3 s, at once when all locked in, else 150 ms after time.
- Equal bids cancel out, the best one left wins. A pass or an Away or gone player's bid buys nothing. Everyone gets 10 coins with every lot after the first, so nobody is ever out of it.
- The view says who bid and who locked, `secret` your own bid; everyone's coins are shown. Hidden pointers.
- The reveal (3.4 s) raises the paddles from the lowest bid up, crosses the canceled ones at 1.15 s and drops the gavel at 1.5 s; scores and coins wait for the gavel.
- After the last lot every 20 coins left pay 1. Ranked by points; the most points for each coin in one buy feed Bargain Hunter. A lucky star lands on the paintings, the clock or beside the carpet.
- The place: an old London auction house on a foggy evening in one of four colors by seed, seen from the last row: a walrus with a gavel, the lot on velvet under a lamp, a stuffed ostrich with a price tag, the gear of a one man band, paintings, a grandfather clock and red chairs with hats and coats.
- Board, table and clock stand on the layer at the numbers of `boardAt`, `stand` and `clockAt`, a lot is `puffedToy` of its picture.
