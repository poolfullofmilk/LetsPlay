---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/MemoryLights.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/MemoryLights.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/ElfWood.ts"
  - "Tests/Games/MemoryLights.ts"
---

# Memory Lights (60 s at most, `point`)

- Six pads, each a look's colour and shape with its own tone; a lit pad's shape turns dark, so colour alone never tells pads apart.
- One sequence for everyone, 3 lights the first round and one more each round after, never one pad twice running, each light 600 ms down to 450 and announced.
- Playback lasts 1.5 s a light plus 2 s, every pointer hidden from just before it until the round settles. A wrong pad puts you out at once, not finishing in time puts you out, and a click before playback or off the pads is nothing; finishing early waits for the others. Away players are not put out while Away.
- A round starts only if its lights and a brisk playback (0.5 s a light) fit before 60 s; the game also ends once everyone present is out. The music rests the whole game, so every tone is heard.
- Ranked by rounds completed, then by less time over them; the longest sequence played back feeds Elephant.
- The place (`Toy/Places/MemoryLights.ts`, models in `Toy/ElfWood.ts`): a fairy ring in an old wood at night, the pads six giant toadstools round a black pond with the crescent moon in it, round them elder trees with doors, lit windows, a rope bridge and a root for a staircase.
- The place stays dark so a lit pad is the brightest thing there is: its light multiplies the moss (`color-dodge`), so a brighter ground would swallow the glow.
- A cap's rim is exactly the circle of the rules, its foot stands 95 px below. Six frogs on a log each play while their pad is lit, a beetle with a post bag climbs the stairs, a snail carries a lantern: all beside the ring, never in it.
- The signs on the caps are players' tokens without a face (`drawLook`), so they never stand painted for a moment and are as clear as the bar below. Lucky stars land on five free places on the moss (`luckySpots`), or one lay on a cap.
