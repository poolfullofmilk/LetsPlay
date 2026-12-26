---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/**"
  - "Tests/Games/**"
---

# The Mini Games

What each one does, as built, one file a game in `mini-games/`. `games.md` holds for all of them: the contract, Fair Play, the bot and how games are drawn, `toy.md` for the place of each.

A new mini game is like no other: King of the Hill and Steady Hand both hold a zone, and no third may. Words used below:

- **Announced**: it reaches the view 150 ms before it shows (`lead`; 200 ms for Cash Out's rounds and crash, Quick Draw's green and tricks, and Blind Stop's start), its sound timed with `at`, so every page shows and hears it at the host's moment, the host wins no race by seeing it first, and nothing in the view gives it away sooner.
- **Told**: whatever changes suddenly and costs somebody something is told a second before it does (`toldAhead`), everywhere in one manner: a `whistle`, the amber pill with a ring that runs down (`drawSoon`, or the ring alone round a thing with a place), and the thing itself begins to move (`shiverOf`). What only helps wears the same pill in `colours.tonal`, without the whistle.
- **By seen time**: a click counts at its arrival minus that player's lag, 150 ms at most. A click from before its round or field began counts for nothing, and the host waits 150 ms past each deadline for clicks still on their way.
- **Where they saw it**: judged that player's trip ago (`behindHost`), called their lag beyond the host's below, capped as each game says. The host's own page has a trip too.
- **Bumps**: Fair Play's rule.
- **Hidden pointers**: every pointer is hidden, yours drawn by the game alone, so nobody follows a rival.
- **A modified client's limit**: what a view or the dots must carry for drawing (others' pointers, Cup Shuffle's final cup, Blend In's players) a modified client can read, the same limit as aiming.
- **Rounds** show `Round 3 of 8` under the top bar in place of a timer pill (Sketch It and Pipe Rush show both, since each round has its own time), and a round's result or reveal shows 1.5 s. An Away player never holds a round up.
