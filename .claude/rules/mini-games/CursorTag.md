---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/CursorTag.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/CursorTag.ts"
---

# Cursor Tag (60 s, `run`)

- One It, two from 6 players. A touch passes It to the nearest runner in reach; an It who leaves or goes Away passes it to the nearest present runner.
- It runs 15% faster, plus 5% for every 10 s the same player stays It (25% at most); a new It is frozen 1 s, and there is no tag back on your tagger for 2 s.
- 4 to 7 solid pillars, 110 px at least from each other and every edge so two runners pass side by side, clear of every start spot.
- Contacts are judged where It saw them, 100 ms at most. Ranked by least time as It, which feeds Slippery.
- The place: a city park in Paris on an October afternoon, seen from above. Every pillar is an autumn tree whose crown (`roundCrown`) is exactly its circle, with its own fallen leaves round it. The lawn holds only flat things: gravel walks and a compass of stone. Carousel, fence, benches, puppet theatre, chestnut seller and basin with toy boats stand in the outer 100 px, and the pigeons fly up from a runner. The layer's key is the pillars, so it is built once a game. Without WebGL2 it is still the painted park at dusk.
