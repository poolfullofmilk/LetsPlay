---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MazeRace.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/MazeRace.ts"
---

# Maze Race (90 s at most, `run`, levelled)

- One maze for everyone, checked solvable for the runner's size: 21 by 12 cells, every corridor 62 px. Each third is carved afresh, its door and the way out on the row farthest from where that third is entered, so the way is long; 2 forks, one short and narrow, one long and wide.
- The middle third is dark (the owner's rule): only a circle of 150 px round your own runner shows its walls (`sight`), the lights on again once you finish or while you watch. 3 to 5 red orbs roll through it and glow in the dark (`placeOrbs`): each rolls from a dead end of two cells or more along up to three cells of the way and back at about 200 px/s, so there is always a moment to pass, never near where a sent back runner lands.
- 7 to 10 bars sweep straight corridors of the last third, and a maze without room for 7 bars and 3 orbs is built again. An undrawn fence keeps runners from running beneath the maze, above the score pills.
- Touching a wall stuns 0.5 s, with 0.3 s of grace after to step away; a bar or an orb stuns 0.5 s, then sends you back to the last of 3 checkpoints, so each third after the first has something that does. Runners are ghosts to each other.
- The first finish cuts the time left to 20 s at most and says so (`20s Left`); the race ends when everyone present finished, or at 90 s.
- Ranked by finish time, then by progress; the pill shows `2 of 3`, then the time. Finish times feed Speedrunner.
- The place: the labyrinth of the Minotaur on Crete at sundown. The start is a quay by the sea with the sign of the labyrinth and a ball of red thread, the finish the palace gate, where the Minotaur sleeps on straw. The dark third is a hall with a tiled roof (`drawHall`), a layer of its own that opens round your own runner. Sent back, its hole closes where you were and opens where you land (`sightsOf`), and the roof fades at the finish. The checkpoints are tubes of blue light on the ground (`drawThreshold`). Ship, olive tree, jars and palace stand where the start and the way out leave room (`dealt`).
