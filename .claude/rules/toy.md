---
paths:
  - "LetsPlay.Desktop/Scripts/Games/Toy/**"
  - "LetsPlay.Desktop/Scripts/Games/Quality.ts"
  - "LetsPlay.Desktop/Scripts/Games/Theme.ts"
  - "LetsPlay.Desktop/Scripts/Games/Scenery.ts"
---

# The Toy Look

Every place is a little model on a table (the owner picked Toy Box), lit once in 3D by an own WebGL2 renderer without a package and kept as a picture. A frame only lays pictures. Without WebGL2, in software drawing, on a card too slow and until its toys are there, everybody sees the painting: the same field, often another place around it.

## How It Works

- `Stage.ts` draws, `Diorama.ts` holds what stands in a scene, `Front.ts` is the view from the front, `Toys.ts` asks, keeps and lays, `Workshop.ts` is the worker, `Record.ts` makes toys of a painting, `Movers.ts` of what a game paints straight into a frame.
- The worker runs the same `draw` on a stub, notes every layer and toy it meets (`isFinding()` is true only there), builds them and sends the pictures. So a draw, a painter and a build read nothing but `view`, `secret`, `page`, their own arguments, `focus` and the quality.
- A fault inside the worker is only a warning in its console, and the place stays painted.
- A gradient made outside a still or a layer needs `noteStops`, or the recorder does not know its colours.
- `drawToyLayer(context, role, key, build, mood, camera)` keeps one picture a role. `true` means paint nothing, even while the picture still comes, `false` means paint.
- A new key shows the old picture for a second at most (`staleFor`), then the painting. A new size or quality shows the old one until the new one is there.
- A new place holds the last picture half a second at most (`holdFor`), then the painting, and changes over to its toys once.
- What the worker was asked for and did not deliver stays painted (`hopeless`). A place that fell back to its painting tries its toys three more times (`triesMost`), and has all three again once it stood for a second.
- A card is unfit after three pictures in a row that would take over 1.5 s (`hopeless`), three lost contexts or a shader that does not link, and only until the app closes (`letsPlaySlowCard` in the session's storage): kept for good, one busy moment took the toys from a strong card forever.
- Ten rounds a picture, each with camera and lamps moved a little. Where the rest would take over 250 ms the picture after five shows first.
- Without a worker (`guide.mjs`, `bench.mjs`) the page builds at once: what comes late in the app shows only with `--worker`.

## Graphics Quality

- One row each for `Low`, `Medium` and `Maximum` in `Quality.ts`. Page, painted look and worker read it with `quality()`, each ask carries its name, and the name is in every layer's mark, so a change in the middle of a game lays the scenes again while the old ones stay in view.
- Low: 0.8 of the screen's pixels, scenes laid 1600 px wide at most and stretched, no moving light, nothing that moves mirrors, no falling drops and no wisps (the wet ground and the fog stay).
- Medium: all of the screen's pixels, scenes 2560 px wide at most, the moving light without its shadows, moving toys mirror, no waves.
- Maximum: scenes as wide as the canvas, the moving light with shadows, waves.
- On a canvas wider than `widest` the painted look is drawn at its own size, not twice as fine. So is a painting that only fills in until the toys are there (`isStopgap`): twice as fine the party's garden took 1.4 GB on the card at every first start.
- Nothing chosen and nothing set (a test, the worker before its first ask) is Medium.
- A new upgrade is a new column, asked for as `quality().<column>`. A toy that looks different at the same size needs `qualityName()` in its key, a layer does not.
- `watchPace` feels only what gets cheaper with fewer pixels.
- A new canvas width or quality shows what is at hand until the worker sent the new size: `keepToys` and `hasLayer` say yes to it, `stillOf` gives it with its own `dense` (cut from its sheet with that, never with the scale asked for), and `drawLayer` paints once more when what a layer `lacked` is here.

## A New Place

- It stands in `Places/<Game>.ts` and hangs in the game with `if (drawToyLayer(...)) return;` before the painter. A model a second game could use goes into the kit. Look into the kit before you mould anything, it holds about a thousand (`grep -n "): Mould =>"`): `Models.ts` trees, houses, rocks, `Outdoors.ts`, `Indoors.ts`, `Folk.ts` people, `Beasts.ts`, `ToyShelf.ts` and `ToyChest.ts` toys, `Fruit.ts`, `Clay.ts` for a figure of your own, and the `*Land.ts` landscapes.
- `skin`, `lit`, `every`, `luck` and `whole` come from `Props.ts`, `of`, `ringOf` and `softly` from `Outdoors.ts`: never written again in a place.
- No two games get the same place. No season (nothing of Christmas, Easter or Halloween) outside Frost Peak and Mini Golf's snow.
- What stands upright on the screen (a sky, a stage, a room, a street, a cut through the sea) is seen from the front. Where up on the screen means farther away on the ground (a field, a track, a maze, a table) it is seen from above. A wall that fills the picture with everything mounted on it lies flat on the table, unless a floor with things on it runs up to it.
- The play ground is one calm tone and reads as well as the painted one. Nothing tall stands in front of what one plays with, and nothing new on the field.
- Ground and surroundings are one layer, what changes with the round or the field another, or every round builds the whole place again.
- A kind that stands more than twice has three shapes at least, different in size, tint, lean and side, never two equal ones side by side, never a row at equal distances. All of it follows from a fixed seed or its place.
- One place in two lights is one build with another mood.
- Colours a tone deeper than you want them: the light adds a quarter. No near white, no pure black. A strong orange or red turns salmon in full light, `#cf5b0a` shows as glowing orange. Grass at night mixed towards blue reads as water, towards `#3f7f90` it stays grass.
- `clay` for large walls and boards. `painted` shows streaks of glare when it is turned to the lamp, and a thin rim of `enamel` sparkles in dots.
- No painted shadows and highlights on toys: they look like stains.
- Words stay flat and white, over the toys.
- Two holes of one `slab` that overlap close again.
- A bang is `fireball` (`Scenery.ts`) and smoke (`Smoke.ts`), never a flat disc.
- `drawPicture` alone is flat with ink lines, inside `drawStill` it becomes a toy.
- A puddle needs a rim, a mirror of what stands beside it and a lighter side towards the lamp (`drawPuddle`), or it reads as a fish lying there. On a dark street the kit's water makes blue blobs.
- A model with a front is mirrored, never turned by half.
- Aim at 150 ms a layer, 300 at most, up to 3000 pieces a place and 300 to 3000 corners a model.

## From Above

- x right, y down in board px, z up. The ground is exact to the pixel. A height of 1 shows 0.75 further up (`rise`), so a thing hides what lies above it on the screen: tall ones above and beside the field, only low ones below it.
- Ground first and past every edge: `toys.loose.box(skin, 960, 540, -12, 2220, 1380, 12, 2)`, on it `toys.mound`, `toys.swell`, `toys.lane`, and `ribbon` (`Props.ts`) for a path or stream along a line. `toys.blades = 9` makes grass stand, a smaller number makes it denser and dearer.
- The field is a `slab` in its own shape, 6 to 14 higher or lower than what is around it: that step and its shadow are the depth.
- What covers a cell of the rules covers it with its height: `sunk(outline, high)` for a slab, `onCell(half, high)` for a box (`Props.ts`), `clippedHedge` along any outline (`ParkLand.ts`). Draw the walls of the rules over the picture once to see that what stops a player stands where it seems to.
- `toys.top` bounds the shadows, 320 at most. `put` raises it, what stands tall in `toys.loose` has to.
- `toys.lowest = seaLevel` in a land with beaches, or `put` stands things at 0.
- `toys.print(low, high)` is a canvas in board px on all of `toys.loose` between two heights that looks up. What is `put` stays clean.
- `toys.openPrint()` is that canvas lying flat and unlit under the toys of its layer. On a ground of the kind `shadow` they throw their shadows on it.
- Things that vanish or turn up one by one are `toys.pieces.push({ mark, spot, high, build })`. A layer of pieces alone (nothing in `toys.loose`, no `put`) lights only the torn spots again, five at most and not from the front.
- A field of many equal tiles is one kept toy a kind on a plain layer (`keepField` and `showField` in `Places/MineSweep.ts`), cells of a colour that grow together are `keepPaint` and `layPaint` (`WetPaint.ts`): a click shows in the same frame, no worker is asked.
- `mood.pool` darkens the rim, `mood.window` with `panes` lets the light fall in through a window, `toys.light([x, y, z], reach, colour, power)` is a still lamp, 24 a layer.

## From The Front

- `new Front({ foot, horizon, sky, sun, deep, tall, seed, mood })`: everything is given in board px, however far away. `foot` is the row where the upright plane of the rules meets the ground, `horizon` lies 200 to 360 above it.
- `air.sky(context, role, now)`, then `air.layer(context, role, key, lay, part, isSkied)`. `part` keeps only that rectangle for the price of its pixels, `isSkied` lays the sky into the layer, then `air.clouds` drift before the land and `air.sky` goes.
- The sky ends 12 px under the horizon, the land has to hide that.
- `place.put(model, px, row, { size, z })`: `row` is where its foot shows, `size` is as you see it, near or far. A far one takes less: divided by `place.at(px, row).grown` it has its true share. `strew` does that by itself and never sets two equal ones side by side.
- From back to front: `range`, `hill`, `ground`, `water` under its `edge`, then `tiles`, `fence`, `strung`. `strip` along the picture needs a width of 100 to 300, depth is seen short.
- `place.flat(shape, away)` is the upright plane: x right, y down, z towards you.
- Four depths make it: far land, a middle, the plane, one or two near things in the lower corners.
- A part that changes lies on a second layer with the same `ground` options and `{ kind: "shadow", colour: "#ffffff" }`, which shows only the shadows on it.
- A toy covers the whole layer it is drawn on: what stands before it goes on a later layer.
- What moves and stands on its feet is built with `standing`, what is drawn flat to you with `flatToy`, both are laid by `showToy`. `flagToy` is a flag in the wind.

## A Kept Toy And Its Key

- `drawToy(context, key, x, y, [wide, tall, up, aside], build, options)`. What reaches out of the box is cut, its shadow too. Empty room in it weighs nothing (`cutOut`).
- Key and model name hold everything the build reads. Two builds under one name look different from PC to PC, because whoever builds first decides: `const kind = variant % 4` in the build means `kind` in the name too.
- No running number, time, price or size in a key: each one is a new picture. 12 to 24 steps of a turn, six pictures for something that opens.
- The key needs neither the size on the screen nor the mood of `inMood` and `inWeather`: the mark gets them by itself.
- A key with `flame 2` or `fire 2` in it burns: it gives a moving light by itself. Name it otherwise where that light is not wanted.
- `floats: true` leaves out the shadow on the ground, `steady: true` keeps one picture however it is scaled, otherwise it is built anew in steps of 1.41.
- `drawStill` makes a toy of the painting it gets, but for keys that begin with shadow, slab, word, halo, plate, banner, track, card, splash, arrow or sweep, for less than 2400 px² and for what holds glows alone. A thin see-through film needs `splash `, or it becomes a thick toy.
- What a game paints straight into a frame (`disc`, `ring`, `shape`, `block`, `line`, plain filled paths) becomes a toy after it was seen three times. Words, aims, timers, lone lines, outlines, what shows through and what is under 5 px stay flat, and what changes its form all the time does.
- A face a game shades by hand is drawn with `fillRect` in a transform of its own, or it comes up as a raised tile after some frames.
- Many small lights are one path (`dots` in `Scenery.ts`). What blinks changes its size, so all keep one colour.
- A `WeakMap` that gets something new every frame stops the page for 20 to 55 ms.

## Ask Ahead

- A toy is ordered when it is first asked for and stands there painted until it comes. So ask for all a round may show in every frame from the first on: `keepToys(context, all, finer, steady)` with the `finer` and `steady` it is drawn with (`showToy` is steady), or `others` at `drawToy` and `showToy`.
- `stillOf` orders nothing and marks a picture as missing for good when the worker's own draw does not ask for it: look up only what is on screen and what `keepToys` asks for in the same draw.
- `layAhead(place, draw)` runs the draw of the next round and shows nothing of it. Call it in every frame: that keeps what it laid from being thrown away before the round begins. It needs the next round in the view and a role that takes turns, since a role keeps one picture. A place opens as soon as its own pieces are here: what was only laid ahead is made after them and nothing waits for it.
- The ready screen lays the coming game ahead and the results the coming board (`rehearse` in `CursorParty.ts`): what a game asks for only later in play is not among it.
- `node Tests/guide.mjs --only <id> --worker` names what is asked for the first time in play.

## A Painting As Toys

- Every opaque fill or stroke becomes a rounded slab. Its material comes from its `terrain` name (`dressed` in `Record.ts`), its place and its size, `domed` makes a dome, what shows through is a print, a soft round glow a lamp.
- Snow names are snow only on snowy ground, blocks in a stone name are plaster in a view from the side and on moving things, a long box in a sand name is a plank.
- A shape stands on what it covers, and what it covers is cut or dropped, a tree or a house too.
- Boxes or diamonds of one colour in several strengths are a floor and laid even.
- `colours.warning` in a box is a lit window at night and in a view from the side.
- A new material is a number in `kinds` (`Mould.ts`), a branch in `solidFragment` (`Shaders.ts`) and the `terrain` names that wear it.

## Moving Light

- `lightUp(context, [x, y, z], reach, colour, power, [turn, half])` (`Light.ts`) is said in every frame it burns: 1 to 4 for a torch or a lamp, 3 to 6 for a bang on a map, up to 10 for a short one inside a game. 16 bleached a whole map. The kit's fires, bangs, jets, lightning and headlights say it themselves. A painted still never does.
- 32 lights a frame, the strongest first, and two within 12 px count once. Without toys and in Low there is none. A frame without a light costs nothing.
- A negative z hangs on what stands behind it, seen from the front.
- Over snow or white sand it takes a tenth of the power it takes on grass.
- It lies over the finished frame by `color-dodge`, so textures keep their colour and what hides in the dark stays hidden, and it fades out under the top bar and the scores.
- Every toy layer brings a picture of its surface a quarter as wide (`relief` in `Stage.ts`): direction, height and how bright a place already is, or snow and sand burn out.
- What stands over the ground keeps its own look, or the ground's pattern showed on a ball of fire: toys, movers, puffs, players and the signs of `drawBoxes` note themselves. A game says `noteThing` only for something large it paints by hand: `dome` above 0 is a dome, -1 an oval, -9 a rectangle that stays unlit.
- `noteDark` when a game darkens the whole board: three shares for an evening, one number for a veil that passes.
- `withLight(null, draw)` draws small flying pieces unsaid, or each has a dark ring.
- Fire flickers through `flicker` alone. A bang rises in under 0.1 s and dies softly. Bangs that follow each other (bombs in a chain, the bolts of a storm) keep their light until the last one dies.
- Nothing flashes more than three times a second over a quarter of the screen (WCAG 2.3.1), counted at ten players.

## Water And Ice

- The kind of the skin alone says it: `water`, `sea`, `ice` (`Mould.ts`). What stands there mirrors as the picture is built, in every quality and at no cost a frame, so no mirror by hand beside it.
- Lamps and neon mirror three times as strong as they are: stand them at or in the water instead of painting their streaks (`posts` in `NeonHarborIsle.ts`). `place.water` takes only the roads of light from sun, moon and lamps (`mirror`).
- Toys drawn over a layer with water mirror by themselves, one frame late (`Water.ts`): what stands turns over at its foot, what lies flat shows a little lower. Trees of `toys.grow` do not.
- `mirrors: false` at `drawToy` where a mirror could be counted or taken for a toy (Head Count), `toys.loose.isWet = false` at the end of a build where nothing may mirror (Spot the Difference).
- Waves lie as the difference to the still water over it, so it stays sharp. From above they are fine on a pond and wide on open water (`openAt`). Waves of two directions lay a quilt over the sea, so `ripples` bends seven. White glints looked like snow.

## Weather And Time Of Day

- One table by id (`Weather.ts`) says what a place may have beside today's look, which comes half of the time. The party draws it from the round's seed (`weatherOf`), a map keeps one for the whole game.
- `focusOn(id, weather)` says it for the frame, `without("rain")` at the start of a draw takes one away from a single land.
- A place gets a weather only when the players' colours, the figures, the targets and the hazards keep nine tenths of today's least distance to the ground behind them (OKLab times 100), or at least 8. A black and white toy, an unlit lamp, chips, drops and bubbles measure low without being hard to see: look at those by eye.
- The oil slick of Lap Dash is a hazard on a road that darkens: its film carries it, not the oil. Evening light and rain bring the brown heart and the orange star close to sand, dark taxis vanish on a wet road.
- The kit turns the mood of a layer by itself (`weathered`). A mood that is already a night keeps it.
- What one plays with stays as bright as by day: drawn outside of `inMood` and `inWeather`, or with `inMood(mood, draw, true)` where its light belongs to it.
- Life around the field goes into `inWeather(mood, draw)` and takes a part of the weather (`movingShare`, `aboveShares`), with `true` as the third argument all of it: a mill, a boat, a bridge, or it stands bright in the night.
- From the front what moves far away goes through `front.hazed(context, row, draw)`, or it stands sharp and bright in the fog. A head or a wheel takes the row of the body it turns on.
- What a place paints into its own sky asks `isNight()` or `isGrey()`.
- A night from above needs `lanterns`, or it reads as a dim meadow. `windowed`, `house`, `lampPost`, `streetLamp`, `gasLamp`, `torch`, `hookLamp` and `stoneLantern` shine at night by themselves (`litBy`, one lamp a model).
- Rain and wisps lie right after the first layer that is no sky, never over what one plays with, and nothing flies through the rain (`drawAir`). `grounds` says where drops leave rings in a place whose middle is air.

## Soft Edges

- `Focus.ts` holds the box a game is played in, seen from above: sharp inside, softer towards the rim. All one hits, aims at or reads lies inside, words built into the scene too. A new place from above wants its box.
- A game that is not in the table is sharp from above, and from the front soft by distance from the plane of the rules. `null` is sharp everywhere (Spot the Difference).
- `inFog` gives a box in the fog to a place that is sharp everywhere by day.
- Stars, sun and moon are of the kind `sky`, or the lens makes snow of them.
- A kept toy is always sharp: one that drifts in the far land gets `finer: 0.3`.

## Faces

- `Alive.ts` holds the face as a toy of its own, one a mood and size (the ring has its own, with the eyes apart), laid on the seat of the shape (`seats`). A new shape needs its seat, low enough that every hat leaves it free.
- All faces come with the first batch (`everyFace`), so a mood never asks for anything in play.
- When they show and what they may tell: `games.md`, Look Of The Games.

## Maps

- A map is two files hung on its spec: `toy: { land, life, lamps, berths, space, step, mood }`. `land(toys, board)` is what stands, `life(context, now, stir)` what moves. Example: `PirateIsle.ts` and `CoveLife.ts`.
- The ground comes from `layIsle` (`Isle.ts`) out of the trails of the board: `rivers` cut streams and bays, `rise`, `wears`, `coat`, `water` and `isPaved` change it by place.
- A tree that may sway is `toys.grow`, never `toys.put`: the board leans it in the wind and after every step and bang. One picture serves every tree with the same model, `tint` and `other`, 60 a map.
- `grow` finds by itself what stands in front of a tree when that was `put`, not when it was built with `toys.loose`: `put` a tree right behind such a thing. Bushes, flowers and tufts are always `put`.
- `lamps` are `[x, y, radius]` on the screen for every window, lantern and fire, so y is the ground's y less 0.75 of the height. The evening of the last rounds lights them and turns the board blue: no night in the land.
- `berths` are ten places beside the start, one a slot, the first ones where a name covers no space. The land sets something there to stand on.
- What moves in `life` may not stand in the land too, and an event or a trick is drawn over both looks in the places of the board.

## What It Costs

- The pictures one frame copies stay under 32 MiB together where they can. Chromium counts each at its full size, draws out in the middle of the frame when they are over, 0.35 ms more, and starts to count from nothing. So every kept toy and toy layer is cut to what its picture holds (`cutOut`), never drawn from the sheet it was lit on. A painted `drawLayer` is always the whole board, 14 MiB at 2560 x 1440.
- `{ dense: 0.5 }` as the camera of a soft layer such as a sea weighs a quarter.
- Two toy layers with nothing between them go through `drawJoined`, which shows them as one picture and spares what the upper one holds.
- A canvas shared by several layers only grows: one that changed its size within a frame cost High Tide 8 ms.
- Kept pictures leave by themselves: a game's own one second after the next place began without drawing them (`sweep`), what is drawn outside a game after four minutes, in the lobby too. The worker keeps 300,000 corners of models at most (`cornersKept`) and gives back all it holds on the card after 3 s without work (`rest`).
- The driver never gives back the room of many small pictures that were alive at once: fewer at once is the only cure.
- `transferToImageBitmap` leaves a second picture in the `OffscreenCanvas`: empty it at once (`handed`), and set every helper canvas to a width of 0 after its last use.
- Every fill or stroke through a `filter` takes a picture of the whole canvas, all alive in one frame: `blurred` (`Props.ts`) clips to the place, or put all shapes into one path.
- `cutOut` reads pixels back, so it belongs in the worker, after the card has finished.
- The picture held while a new place is laid (`veiled`) replaces what lies under it, so a fresh board stays empty until its toys are there.
- The first stand with a crowd (`tribune`) takes about 100 ms: it belongs on the first layer, under the ready screen.

## What The Graphics Card Forbids

- No loop in a shader whose bounds or exit depend on data: it ran over 2 s and Windows reset the card. The same search as one loop of a fixed length took under 1 ms.
- Windows resets a card after 2 s of one job: work goes in slices with a fence between (`sliceMost`), never one long draw.
- A new pass is tried on an eighth of the picture first (`gl.scissor`) and timed with `EXT_disjoint_timer_query_webgl2`.
- `textureLod` or `texelFetch` inside a loop, never `texture`.
- Compile and link all programs first and ask for their state last (`KHR_parallel_shader_compile`). With two outputs Direct3D compiles a program again at its first draw.
- Few contexts: a worker holds 4 and a page 16 before the oldest is dropped.

## What The Painted Look Has To Keep

- The painter stays: a weak PC sees nothing else. Both looks show the same field to the pixel: edges, holes, walls, sizes, places and the players' colours.
- What a rule or a sign adds comes to both looks. Look at both: `guide.mjs` draws the painting with `--old`.
- Low keeps the toys. It is the card, not the quality, that takes them away.
