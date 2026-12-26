---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/HotPotato.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/HotPotato.ts"
  - "Tests/Games/HotPotato.ts"
---

# Hot Potato (90 s, `point`)

- Everyone sits in a ring. The first thing is lit 600 ms after Go, for whoever has held least. One is in play for every two players still in, 4 at most, a new set's a second apart.
- The things are the 144 pictures of `Pictures.ts`, the potato first and none twice in a game (about 12 with 2 players, 27 with 10). Every other one is one of 40 with a twist, said on a sign for 2.4 s: a clock shows its time, a frog hops on by itself after 1.8 s, a crown pays double, a jellyfish cannot be thrown for 1.2 s, a bowling ball flies 1 s, a bomb lives 2.5 to 5 s, a bone may go straight back, a cactus pays nothing. Five things share each twist (`twisted`).
- Holding pays 1 every 0.5 s, worked out on each page from the view's times. A click within 100 px of a rival's seat throws, 450 ms in the air, never straight back to the thrower unless two are left.
- A thing lives 3 to 10 s by chance, shorter in bigger parties so 3 sets fit, and a set only starts when it can finish within the 90 s. It glows and beats faster with age; the view holds no burst time before it is announced, 150 ms ahead, but the clock's.
- A throw by seen time before the burst counts although it arrives after; the burst is settled 150 ms later. Whoever holds it, or is about to catch it, is out and keeps half of what they held for in this set, rounded down; two that burst in one hand cost one player. Everyone else still in gets 2, the last one left 3 more, then a new set starts with everyone.
- The next thing comes 1.5 s after a burst. One held by an Away or gone player jumps on and lives 1.5 s at least after it lands. Alone, nothing pays.
- Hidden pointers. Ranked by points; the longest hold of 2 s or more that ended in a throw feeds Cool Hands.
- The place: a barbecue at a farm in the Australian outback, late in the afternoon, seen from the front (`outback`). The ring sits on one oval lawn (`lawnAt`), kept even and green under every seat, round a smoking grill made of an oil drum whose coals are where a new thing appears; red land, fence, red rock, wind pump, homestead, clothes line and pick up stand outside of it. The dog follows the thing and jumps at a burst, the kangaroo turns its head after it, the joey ducks, the koala opens an eye. All of the place is one layer built once a game. Without WebGL2 it is still the painted garden party.
- The view names the next four things (`next`), so every page has their toys before they come (`layAhead`).
- The hot thing is a drawing (`drawPicture`) made a thick toy, its edges in a deeper tone of their own colour (`isToy`): with ink edges it was a sticker.
