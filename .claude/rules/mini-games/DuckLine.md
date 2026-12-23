---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/DuckLine.ts"
  - "Tests/Games/DuckLine.ts"
---

# Duck Line (70 s, `run`, levelled)

- Touching a duckling (32 px) puts it at the end of your line, which follows the way you came: the first 54 px back, then 34 px apart. Your own nest (70 px) takes the whole line: 1 each, double from a line of 5.
- Swimming through a rival's line frees the one touched and all behind it where they were. Anyone may take them after 150 ms, their old mother after 1 s. Heads bump and a dash shoves.
- Opens with 6 loose ducklings plus one a player. A new one comes every 2 s divided by the present players while fewer are loose, 26 at most with lines counted, announced, on the best of 8 spots away from runners, nests, ducklings and everything solid, near each nest in turn. Loose ones paddle a figure of eight every page works out (`paddledAt`).
- 12 ponds (`ponds`) from islands, rocks, reed beds, logs, swimming rafts, jetties and moored boats: one big island, a narrow middle, a ring of stones, two jetties across. The seed picks one, mirrors it (`turn`) and gives it one of 4 waters (`tone`); the view holds those three numbers.
- Nests lie round the pond where it leaves room (`nestsOf`) and are dealt to the seats by the seed, since some pay a little less than others.
- The view holds only how long each line is. Host and pages keep the way each runner came (`Wake.ts`) and put the ducklings on it; a page that just came back sees a line bunched until its mother moves.
- Touches and cuts are judged at the moment the slowest page shows, 100 ms at most (`mostBehind`).
- The line of someone Away or gone comes loose.
- Ranked by points; the longest line brought home, 3 at least, feeds Mother Goose.
- The place: a village pond in morning light, with a mill and its turning wheel, an arched bridge, reeds, lily pads, a rowing boat and dragonflies. Every player is a mother duck under their shape.
