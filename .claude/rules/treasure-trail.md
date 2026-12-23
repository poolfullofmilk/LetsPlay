---
paths:
  - "LetsPlay.Desktop/Scripts/Games/TreasureTrail/**"
  - "Tests/Games/TreasureTrail.ts"
---

# Treasure Trail

The party around it: `games.md`, Cursor Party. Spaces, items, events and tricks are data in the code.

## Boards

- Each board is one file in `Boards`. It comes or goes with that file, its line in `Map.ts` and its Guide picture.
- A board never changes and every page holds it (`boards`), so only its id travels.
- Every board is a net of roads, never one long road: a junction for every 6 spaces at least, 5 plain spaces in a row at most, spaces about 100 px apart (closer read as too many dots to the owner).
- No board mirrors itself (the owner): flipped or turned round, under half its spaces land on another. Each has its own outline, a dense corner, an open one and a short cut against a long way round.
- Only a trail has pale dots under round spaces, so nothing else reads as a way to walk. Moving things are few, slow and under the spaces.
- A board's drawing comes from a fixed seed, its special spaces from the party's seed, near the spots it likes (`homes`), so it makes sense and still differs.
- A space is told apart by its picture as well as its colour.
- The land is drawn wider all round than the board, or the blur fades it out at the edge.

## Turns

- After every mini game each player has one go, in the order they placed. Tied players take turns (`lastOrder`).
- Shops open only on shop spaces (the owner), as a pawn walks onto or over one with room in the bag and stars for something.
- Stars are money and tie breaker, treasures win (the owner). Stars are scarce (the owner): a mini game pays a third of Cursor Party's (`trailShare`).
- The road asks for a direction at every split, so a big roll is never wasted (the owner). Time out walks by `bestWay`.
- Gems are taken in passing and the walk goes on. Gifts, stars, Roll Again, healing, traps, mines and portals count only where the last step ends.
- Two more gems than players, ten at most (`gemsFor`), since one a player left too many empty handed. A gem never lies on a fork: the pawn waiting there for a direction read as stopping for it.
- A new gem lands off the path being walked, far from the leader, and only while the board holds fewer than its count.
- Hearts: everyone has 5. At 0 a pawn wakes at the start with 5 again, its items and stars, but a treasure falls where it stood (the owner).
- Thunderstorm hits every rival for 2, so two hits knock most players out (the owner).
- Star Trail is never sold, it would pay for itself. Nor is Star Grab.
- Nothing on a map punishes (the owner): no space, event or weather takes anything, only the ghost and rivals do. Events are kind to everyone and shown a round ahead.
- The start lane is one way and safe: nobody there is hurt, hunted or hurts others (`isSafe`).

## Clicks And Stalls

- Only whose go it is has a pointer and nobody else's click counts. A click counts by when it was seen, so the host waits for ones on their way (`pickGrace`).
- Nobody stalls: someone Away or watching is rolled for at once and walks by `bestWay`, a leaver's go passes on.
- A leaver's pawn stays, faded, neither hurt nor robbed, count kept. The same install back keeps both, a newcomer in the seat neither.

## Shown

- Everything explains itself on hover, on every page and whoever's go it is (`tipOf`), and the first round says so.
- Every pawn wears its name under it (the owner), yours `You`.
- The view holds the whole board state, nothing secret. Of a turn's moves only the current go's and the recent ones travel (`shownOf`), since a list is sent whole when it grows.
- Standings, podium and the awards that read them rank by treasures, then stars.
