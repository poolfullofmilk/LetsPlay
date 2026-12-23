---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MemoryLights.ts"
  - "Tests/Games/MemoryLights.ts"
---

# Memory Lights (60 s at most, `point`)

- Six pads, each a look's colour and shape with its own tone; a lit pad's shape turns dark, so colour alone never tells pads apart.
- One sequence for everyone, 3 lights the first round and one more each round after, never one pad twice running, each light 600 ms down to 450 and announced.
- Playback lasts 1.5 s a light plus 2 s, every pointer hidden from just before it until the round settles. A wrong pad puts you out at once, not finishing in time puts you out, and a click before playback or off the pads is nothing; finishing early waits for the others. Away players are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s; the game also ends once everyone present is out. The music rests the whole game, so every tone is heard.
- Ranked by rounds completed, then by less time over them; the longest sequence played back feeds Elephant.
- The place: a forest clearing at night; the pads are mushrooms round a pond that glow far when lit.
