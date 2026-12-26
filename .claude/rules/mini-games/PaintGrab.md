---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/PaintGrab.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Places/PaintGrab.ts"
---

# Paint Grab (45 s, `run`, levelled)

- Your runner paints the cells it covers in your colour, over others' too; fresh paint stays wet 1.5 s and nobody paints over it then, so flipping one cell back and forth wins nothing. The outermost column on each side lies beside the backdrop and takes no paint (`isCloth`).
- Every 10 s a bucket drops far from the leader's paint, in a ring of light (`lure`); the nearest runner touching it takes a 5 x 5 splash (wet cells stay).
- 5 s after each bucket a roller (`roller`) drops the same way. Whoever takes it paints everything within 40 px in place of their own 16 px for 3 s, worth about 35 cells to a bot.
- A live share bar on top. Ranked by cells; no award.
- The place: the paint loft of an old opera house. A blue backdrop with a sketched castle and moon lies nailed to the floor, props and the scene painters stand along the wall, a dog left its paws in paint. Paint is matte like dry poster paint (the owner disliked it glossy): flat, one grain of linen over all of it, the cloth shows through, and a wet cell is only brighter, because it is safe. Buckets are pails inside taped squares that splash when grabbed. The paint is `Toy/WetPaint.ts`: one kept tile a grid corner, laid anew only round changed cells (`mend` of `drawLayer`). Without WebGL2 it is the painted loft of before.
