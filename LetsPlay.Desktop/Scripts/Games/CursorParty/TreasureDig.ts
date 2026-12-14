import type { MiniGame, MiniGameState, Point, Random, Wall } from "../Contract.ts";
import { drawShape, lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import type { Paint } from "../Scenery.ts";
import { block, disc, line, shape, tuft, underfoot, vignette } from "../Scenery.ts";
import { type Box, alpha, boardHeight, boardWidth, colours, countText, drawLayer, drawPop, drawProgressRing, drawText, ease, edge, fadeFor, fadeOutFor, hudHeight, popFor, radii, sizes, strokes, terrain, tileGap } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// A Dig Under Way: Which Tile, Since When
export interface Dig {
    tile: number;
    since: number;
}

// A Dug Tile, And Who Found Treasure There If Anyone Did
export interface Hole {
    at: number;
    finder?: number;
}

// What Every Page Sees Of A Hole: How Far The Nearest Treasure Is, Or Who Found One There
export interface HoleView extends Hole {
    near?: number;
}

export interface TreasureDigGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };

    // Hidden Tiles, Never In The View
    treasures: number[];
    dug: { [tile: number]: Hole };
    digs: { [slot: number]: Dig };
    found: BySlot;

    // Every Tile Each Player Dug, For Prospector
    tilesDug: BySlot;
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

export interface TreasureDigView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // Keyed By Tile And Slot, So A Patch Carries Only What Changed
    dug: { [tile: number]: HoleView };
    digs: { [slot: number]: Dig };
    found: BySlot;
}

export const length = 45000;
export const columns = 16;
export const rows = 8;

// 114 Px Tiles From Side To Side, 48 Px In, Centred Between The Bars
export const cellSize = (boardWidth - edge * 2) / columns;
export const gridLeft = edge;
export const gridTop = hudHeight + (boardHeight - hudHeight * 2 - rows * cellSize) / 2;
export const treasureCount = 3;
export const digFor = 700;

// Sand Blows Back Into A Hole, So Eight Diggers Never Run Out Of Ground
export const refillAfter = 12000;
// Dig Holds While Runner's Middle Is This Near
export const keepsWithin = 10;

// A Runner Only Crossing A Tile Shows No Ring
const ringAfter = 200;

// Runners Stay Over The Sand
const gridRight = gridLeft + columns * cellSize;
const gridBottom = gridTop + rows * cellSize;
const fence: Wall[] = [
    { x: 0, y: 0, width: boardWidth, height: gridTop },
    { x: 0, y: gridBottom, width: boardWidth, height: boardHeight - gridBottom },
    { x: 0, y: 0, width: gridLeft, height: boardHeight },
    { x: gridRight, y: 0, width: boardWidth - gridRight, height: boardHeight },
];

// The Tile Under A Point, -1 Off The Grid
export const tileAt = (point: Point) => {
    const column = Math.floor((point.x - gridLeft) / cellSize);
    const row = Math.floor((point.y - gridTop) / cellSize);
    return column < 0 || column >= columns || row < 0 || row >= rows ? -1 : row * columns + column;
};

export const centreOf = (tile: number): Point => ({ x: gridLeft + ((tile % columns) + 0.5) * cellSize, y: gridTop + (Math.floor(tile / columns) + 0.5) * cellSize });

// Tiles Apart, The Larger Of The Column And Row Gaps
export const gapOf = (first: number, second: number) => Math.max(Math.abs((first % columns) - (second % columns)), Math.abs(Math.floor(first / columns) - Math.floor(second / columns)));

// Never More Than The Grid Is Wide, Even With Nothing Hidden
export const nearOf = (treasures: readonly number[], tile: number) => Math.min(columns, ...treasures.map((treasure) => gapOf(tile, treasure)));

const reachOf = (tile: number, point: Point) => {
    const centre = centreOf(tile);
    return Math.hypot(Math.max(0, Math.abs(point.x - centre.x) - cellSize / 2), Math.max(0, Math.abs(point.y - centre.y) - cellSize / 2));
};

// Dig Choice Order: Own Dig, Tile Underneath, Then Nearest
export const digAt = (dug: { [tile: number]: unknown }, point: Point, digging: number | undefined): number => {
    if (digging !== undefined && !dug[digging] && reachOf(digging, point) <= keepsWithin) return digging;
    const under = tileAt(point);
    if (under < 0 || !dug[under]) return under;
    const touched = [-1, 0, 1].flatMap((row) => [-1, 0, 1].map((column) => tileAt({ x: point.x + column * runnerRadius, y: point.y + row * runnerRadius })));
    return touched.filter((tile) => tile >= 0 && !dug[tile]).sort((first, second) => reachOf(first, point) - reachOf(second, point))[0] ?? -1;
};

// Under Sand, Apart From The Others, Not Under A Runner; The Rules Ease Only If Nothing Fits
const hide = (game: TreasureDigGame, runners: Point[]) => {
    const under = new Set(runners.map(tileAt));
    while (game.treasures.length < treasureCount) {
        const free = Array.from({ length: columns * rows }, (_, tile) => tile).filter((tile) => !game.dug[tile] && !game.treasures.includes(tile));
        const apart = (tile: number) => game.treasures.every((other) => gapOf(tile, other) > 1);
        const choices = [free.filter((tile) => apart(tile) && !under.has(tile)), free.filter(apart), free].find((list) => list.length);
        if (!choices) return;
        game.treasures.push(pick(game.random, choices));
    }
};

const boxOf = (tile: number): Box => ({ x: gridLeft + (tile % columns) * cellSize + tileGap / 2, y: gridTop + Math.floor(tile / columns) * cellSize + tileGap / 2, width: cellSize - tileGap, height: cellSize - tileGap, radius: radii.inner });
const sand = Array.from({ length: columns * rows }, (_, tile) => boxOf(tile));

// Warmer The Nearer, The Number Always With It
const warmthOf = (near: number) => (near === 1 ? { tint: colours.warningTonal, ink: colours.warning, edged: true } : near === 2 ? { tint: colours.warningTonal, ink: colours.warning, edged: false } : near === 3 ? { tint: colours.tonal, ink: colours.accent, edged: false } : { tint: null, ink: colours.textSoft, edged: false });

// Damp Sand In A Hole, How Long Its Grains Fly
const damp = "#282219";
const sprayFor = 450;

const traceBoxes = (context: Paint, boxes: readonly Box[]) => {
    context.beginPath();
    for (const box of boxes) context.roundRect(box.x, box.y, box.width, box.height, box.radius);
};

const starfish = (context: Paint, x: number, y: number, size: number, turn: number) => {
    context.strokeStyle = terrain.tile;
    context.lineWidth = 7 * size;
    context.lineCap = "round";
    context.beginPath();
    for (let arm = 0; arm < 5; arm++) {
        context.moveTo(x, y);
        context.lineTo(x + Math.cos(turn + arm * 1.257) * 12 * size, y + Math.sin(turn + arm * 1.257) * 12 * size);
    }
    context.stroke();
};

const shell = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 2, y + 4, 10 * size, 6 * size);
    context.fillStyle = terrain.plaster;
    context.beginPath();
    context.moveTo(x, y + 6 * size);
    context.arc(x, y, 10 * size, Math.PI * 0.95, Math.PI * 2.05);
    context.fill();
    for (const lean of [-6, 0, 6])
        line(context, terrain.shadow, 1.5, [
            [x, y + 5 * size],
            [x + lean * size, y - 7 * size],
        ]);
};

// Rippled Sand In Tiles, Nothing On Them Like A Clue
const paintBeach = (context: Paint) => {
    const random = seeded(19);
    context.fillStyle = terrain.sand;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = alpha(colours.chrome, 0.16);
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let dune = 0; dune < 60; dune++) disc(context, alpha(random() < 0.5 ? terrain.plaster : colours.chrome, 0.06), random() * boardWidth, random() * boardHeight, between(random, 60, 170), between(random, 10, 26));

    // Furrows Between The Tiles, Then Each Tile Lit From Above
    traceBoxes(
        context,
        sand.map((box) => ({ ...box, y: box.y + 3 })),
    );
    context.fillStyle = alpha(colours.chrome, 0.24);
    context.fill();
    traceBoxes(context, sand);
    context.fillStyle = terrain.sand;
    context.fill();
    context.save();
    context.clip();
    for (let patch = 0; patch < 110; patch++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.05), between(random, gridLeft, gridRight), between(random, gridTop, gridBottom), between(random, 50, 190), between(random, 16, 50));
    // Little Crescents The Wind Blew, Dark With A Lit Lip
    const ripples = Array.from({ length: 620 }, () => ({ x: between(random, gridLeft, gridRight), y: between(random, gridTop, gridBottom), half: between(random, 12, 30) }));
    for (const [drop, colour] of [
        [0, alpha(colours.chrome, 0.15)],
        [3, alpha(terrain.sail, 0.16)],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        context.beginPath();
        for (const { x, y, half } of ripples) {
            context.moveTo(x - half, y + drop);
            context.quadraticCurveTo(x, y + drop - half * 0.4, x + half, y + drop);
        }
        context.stroke();
    }
    for (let grain = 0; grain < 900; grain++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.18), between(random, gridLeft, gridRight), between(random, gridTop, gridBottom), 1 + random());
    context.restore();
    context.fillStyle = alpha(terrain.sail, 0.2);
    context.beginPath();
    for (const box of sand) context.roundRect(box.x + 8, box.y + 1, box.width - 16, strokes.hair, 1);
    context.fill();
    vignette(context, 0.34);
};

// Round The Field: A Pier, A Boat, Grass And Shells
const paintShore = (context: Paint) => {
    const random = seeded(33);
    for (const x of [1466, 1534]) for (const y of [8, 46]) block(context, terrain.timber, x, y, 10, 30);
    for (let y = -6; y < 78; y += 13) {
        block(context, terrain.shadow, 1460, y + 5, 98, 12);
        block(context, y % 2 ? terrain.plank : terrain.lane, 1456, y, 98, 11);
    }
    // A Rowing Boat Pulled Up Between The Bars
    disc(context, terrain.shadow, 1640, 62, 64, 14);
    shape(context, terrain.trunk, [
        [1578, 34],
        [1702, 34],
        [1682, 64],
        [1598, 64],
    ]);
    block(context, terrain.plank, 1574, 28, 132, 9, 4);
    for (const x of [1612, 1656]) block(context, terrain.plank, x, 34, 14, 5, 1);

    for (const x of [0, boardWidth - 46])
        for (let y = 120; y < gridBottom; y += 74) {
            const spot = { x: x + between(random, 8, 38), y: y + between(random, -18, 18) };
            const roll = random();
            if (roll < 0.45) tuft(context, terrain.tuft, spot.x, spot.y, 1.3);
            else if (roll < 0.7) shell(context, spot.x, spot.y, 1);
            else if (roll < 0.82) starfish(context, spot.x, spot.y, 1, random() * 3);
            else disc(context, terrain.rock, spot.x, spot.y, 8, 6);
        }
    // A Spade Left Standing In Its Heap
    line(context, terrain.plank, 6, [
        [1896, 690],
        [1898, 632],
    ]);
    line(context, terrain.plank, 6, [
        [1886, 630],
        [1910, 630],
    ]);
    disc(context, terrain.sand, 1896, 694, 20, 10);
    // Dune Grass Along The Foot, Behind The Pills
    for (let x = 14; x < boardWidth; x += between(random, 18, 46)) tuft(context, random() < 0.5 ? terrain.tuft : terrain.frond, x, between(random, 1012, 1084), between(random, 1, 1.7));
};

// Waves Roll Up And Back, Foam At Their Lip
const drawSea = (context: Paint, now: number) => {
    const lipAt = (x: number, late: number) => 58 + Math.sin(now / 1500 - late) * 8 + Math.sin(x / 130 + now / 2600 + late) * 6 + Math.sin(x / 47 - now / 1900) * 2.5;
    for (const [late, lower, colour] of [
        [0.9, 10, alpha(colours.chrome, 0.24)],
        [0, 3, terrain.sail],
        [0, 0, terrain.glaze],
        [0.3, -13, terrain.ice],
        [0.6, -32, terrain.water],
    ] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(0, 0);
        for (let x = 0; x <= boardWidth; x += 24) context.lineTo(x, lipAt(x, late) + lower);
        context.lineTo(boardWidth, 0);
        context.fill();
    }
};

// Palms Off The Board Throw Their Swaying Shadow
const drawPalmShade = (context: Paint, now: number) => {
    context.strokeStyle = alpha(colours.chrome, 0.13);
    context.lineCap = "round";
    context.lineWidth = 30;
    context.beginPath();
    for (const [x, y, size, from] of [
        [130, 900, 1, 0],
        [1800, 250, 1.1, 2],
    ])
        for (let frond = 0; frond < 8; frond++) {
            const turn = frond * 0.785 + from + Math.sin(now / 1700 + frond) * 0.05;
            const reach = (170 + (frond % 3) * 26) * size;
            context.moveTo(x + Math.cos(turn) * 24, y + Math.sin(turn) * 24);
            context.quadraticCurveTo(x + Math.cos(turn) * reach * 0.6, y + Math.sin(turn) * reach * 0.6, x + Math.cos(turn + 0.3) * reach, y + Math.sin(turn + 0.3) * reach);
        }
    context.stroke();
};

// Gulls Glide Over, Only Their Shadows On The Sand
const drawGulls = (context: Paint, now: number) => {
    context.strokeStyle = alpha(colours.chrome, 0.16);
    context.lineWidth = 9;
    context.lineCap = "round";
    context.beginPath();
    for (let gull = 0; gull < 3; gull++) {
        const x = ((now / 9 + gull * 190) % (boardWidth + 1600)) - 300;
        const y = 300 + gull * 74 + x * 0.22;
        const wing = 14 + Math.sin(now / 380 + gull * 2) * 5;
        context.moveTo(x - 38, y - wing);
        context.quadraticCurveTo(x - 14, y - wing, x, y);
        context.quadraticCurveTo(x + 14, y - wing, x + 38, y - wing);
    }
    context.stroke();
};

// Grains Thrown Out Of A Tile
const drawGrains = (context: Paint, spot: Point, share: number, count: number, reach: number) => {
    context.fillStyle = terrain.plaster;
    context.beginPath();
    for (let grain = 0; grain < count; grain++) {
        const angle = grain * 2.4 + spot.x;
        const [x, y] = [spot.x + Math.cos(angle) * reach * (0.5 + (grain % 3) * 0.25) * ease(share), spot.y + Math.sin(angle) * reach * 0.6 * ease(share) - Math.sin(share * Math.PI) * (16 + (grain % 4) * 9)];
        context.moveTo(x + 4, y);
        context.arc(x, y, 4 * (1 - share), 0, Math.PI * 2);
    }
    context.fill();
};

const digsIn = (tile: number) => {
    const box = sand[tile];
    return { box, centre: centreOf(tile), right: box.x + box.width, foot: box.y + box.height };
};

// Holes: Their Dark, Their Walls' Shade And The Heap
const drawHoles = (context: Paint, tiles: readonly number[]) => {
    const holes = tiles.map(digsIn);
    traceBoxes(
        context,
        holes.map((hole) => hole.box),
    );
    context.fillStyle = damp;
    context.fill();
    context.fillStyle = alpha(colours.chrome, 0.55);
    context.beginPath();
    for (const { box } of holes) context.roundRect(box.x, box.y, box.width, 15, [box.radius, box.radius, 4, 4]);
    for (const { box } of holes) context.roundRect(box.x, box.y, 8, box.height, [box.radius, 4, 4, box.radius]);
    context.fill();
    for (const [colour, lift] of [
        ["#57492f", 0],
        ["#7d6e4c", 5],
    ] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (const { box, right, foot } of holes) {
            context.moveTo(box.x + 12, foot);
            context.quadraticCurveTo(box.x + 20, foot - 20 + lift, box.x + 38, foot - 13 + lift);
            context.quadraticCurveTo(right - 46, foot - 5 + lift, right - 34, foot - 12 + lift);
            context.quadraticCurveTo(right - 18, foot - 22 + lift, right - 8, foot);
        }
        context.fill();
    }
};

// A Gem In Its Finder's Colour, Cut And Shining
const drawFound = (context: Paint, spot: Point, colour: string, age: number, now: number) => {
    const size = 20 + 9 * (1 - ease(age / popFor));
    for (const reach of [30, 37, 45]) disc(context, alpha(colour, 0.1 + 0.03 * Math.sin(now / 500 + spot.y)), spot.x, spot.y, reach);
    drawShape(context, "diamond", spot.x, spot.y, size, colour);
    shape(context, alpha("#ffffff", 0.4), [
        [spot.x - size * 1.1, spot.y],
        [spot.x, spot.y - size * 1.1],
        [spot.x, spot.y - size * 0.35],
        [spot.x - size * 0.45, spot.y],
    ]);
    shape(context, alpha(colours.chrome, 0.25), [
        [spot.x + size * 1.1, spot.y],
        [spot.x, spot.y + size * 1.1],
        [spot.x, spot.y + size * 0.35],
        [spot.x + size * 0.45, spot.y],
    ]);
    // A Glint Comes And Goes On Its Corner
    const glint = Math.max(0, Math.sin(now / 340 + spot.x)) * 9;
    context.strokeStyle = "#ffffff";
    context.lineWidth = strokes.thin;
    context.beginPath();
    context.moveTo(spot.x + 13 - glint, spot.y - 15);
    context.lineTo(spot.x + 13 + glint, spot.y - 15);
    context.moveTo(spot.x + 13, spot.y - 15 - glint);
    context.lineTo(spot.x + 13, spot.y - 15 + glint);
    context.stroke();
};

export default {
    id: "treasureDig",
    title: "Treasure Dig",
    rule: "Stand on a tile to dig, a number tells how far the nearest treasure is",
    blurb: "Follow the numbers to the treasure",
    track: "shanty",
    mouse: "run",
    level: true,

    start: (slots, random, goAt, spots) => {
        const game: TreasureDigGame = {
            random,
            slots,
            endsAt: goAt + length,
            starts: spots,
            treasures: [],
            dug: {},
            digs: {},
            found: Object.fromEntries(slots.map((slot) => [slot, 0])),
            tilesDug: Object.fromEntries(slots.map((slot) => [slot, 0])),
            knocked: {},
            pauses: {},
        };
        hide(game, Object.values(spots));
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        for (const [tile, hole] of Object.entries(game.dug)) if (now >= hole.at + refillAfter) delete game.dug[Number(tile)];

        // A Dash Shoves And Stuns, Which Spoils A Dig
        for (const { victim } of bump(game.slots, positions, game.pauses, now, effects)) game.knocked[victim] = now + shoveStun;

        for (const slot of game.slots) {
            const position = positions[slot];
            // Away, Stunned Or Off The Tile Digs Nothing
            const tile = position && !game.away?.has(slot) && now >= (game.knocked[slot] ?? 0) ? digAt(game.dug, position, game.digs[slot]?.tile) : -1;
            if (tile < 0 || game.dug[tile]) {
                delete game.digs[slot];
                continue;
            }
            const dig = game.digs[slot];
            if (dig?.tile !== tile) {
                game.digs[slot] = { tile, since: Math.round(now) };
                continue;
            }
            if (now - dig.since < digFor) continue;
            delete game.digs[slot];
            game.tilesDug[slot] += 1;
            const treasure = game.treasures.indexOf(tile);
            if (treasure < 0) {
                game.dug[tile] = { at: Math.round(now) };
                effects.push({ kind: "sound", name: "tick", slot });
                continue;
            }
            game.dug[tile] = { at: Math.round(now), finder: slot };
            game.treasures.splice(treasure, 1);
            game.found[slot] += 1;
            effects.push({ kind: "sound", name: "coin", slot }, { kind: "sound", name: "bank" });
        }

        // A Found Treasure Hides Again At Once, Before Any Page Sees The Numbers
        hide(game, game.slots.flatMap((slot) => positions[slot] ?? []));
    },

    view: (game): TreasureDigView => ({
        endsAt: game.endsAt,
        starts: game.starts,
        dug: Object.fromEntries(Object.entries(game.dug).map(([tile, hole]) => [tile, hole.finder === undefined ? { at: hole.at, near: nearOf(game.treasures, Number(tile)) } : hole])),
        digs: game.digs,
        found: game.found,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: fence }),

    // Digs Where Nearby Numbers Allow, Sometimes Misreading One
    bot: (view, { slot, now, at, luck }) => {
        const dig = view.digs[slot];
        if (dig && now - dig.since > 120) return null;
        const clues = Object.entries(view.dug).filter(([tile, hole]) => hole.near !== undefined && luck(`miss ${tile} ${hole.at}`) > 0.12);
        const closest = [...clues].sort(([, first], [, second]) => first.near! - second.near!).slice(0, 2);
        const choices = sand.map((_, tile) => tile).filter((tile) => !view.dug[tile] && closest.every(([clue, hole]) => gapOf(tile, Number(clue)) === hole.near));
        const free = choices.length ? choices : sand.map((_, tile) => tile).filter((tile) => !view.dug[tile]);
        const beat = Object.keys(view.dug).length;
        const costOf = (tile: number) => Math.hypot(centreOf(tile).x - at.x, centreOf(tile).y - at.y) * (0.6 + luck(`${beat} ${tile}`));
        return centreOf(free.reduce((best, tile) => (costOf(tile) < costOf(best) ? tile : best), free[0]));
    },

    draw: (context, view, page) => {
        drawLayer(context, "treasureDig", "beach", paintBeach);
        drawSea(context, page.now);
        drawLayer(context, "treasureDigShore", "shore", paintShore);
        drawPalmShade(context, page.now);
        drawGulls(context, page.now);

        // Holes Open Over The Sand And Fill Back In Over Their Last Second
        const holes = Object.entries(view.dug).map(([key, hole]) => {
            const age = page.now - hole.at;
            return { ...hole, tile: Number(key), age, shown: ease(age / fadeFor) * (1 - ease((age - refillAfter + fadeOutFor) / fadeOutFor)) };
        });
        for (const [shown, alike] of Map.groupBy(holes, (hole) => hole.shown)) {
            context.globalAlpha = shown;
            drawHoles(
                context,
                alike.map((hole) => hole.tile),
            );
            for (const [near, level] of Map.groupBy(alike, (hole) => (hole.finder === undefined ? (hole.near ?? columns) : 0))) {
                const { tint, ink, edged } = warmthOf(near);
                if (!near) continue;
                traceBoxes(
                    context,
                    level.map((hole) => sand[hole.tile]),
                );
                if (tint) {
                    context.fillStyle = tint;
                    context.fill();
                }
                if (edged) {
                    context.lineWidth = strokes.thin;
                    context.strokeStyle = ink;
                    context.stroke();
                }
                for (const { tile } of level) {
                    const centre = centreOf(tile);
                    drawText(context, String(near), centre.x, centre.y - 1, { size: sizes.heading, weight: 700, colour: ink, align: "center" });
                }
            }
        }
        for (const { tile, finder, age, shown } of holes) {
            const centre = centreOf(tile);
            context.globalAlpha = shown;
            if (finder !== undefined) {
                const { colour } = lookOf(finder);
                drawFound(context, centre, colour, age, page.now);
                drawPop(context, "+1", centre.x, centre.y - 40, age, colour);
            }
            if (age < sprayFor) drawGrains(context, centre, Math.max(0, age) / sprayFor, 16, 74);
        }
        context.globalAlpha = 1;
        // A Hollow Grows In Each Tile Being Dug
        for (const dig of Object.values(view.digs)) {
            const share = (page.now - dig.since - ringAfter) / (digFor - ringAfter);
            const { x, y } = centreOf(dig.tile);
            if (share > 0) disc(context, alpha(colours.chrome, 0.45), x, y, 46 * Math.min(1, share), 40 * Math.min(1, share));
        }
        underfoot(context, page.positions);

        // Lights The Tile Under The Shovel To Show It Counts
        const mine = view.digs[page.you ?? -1];
        if (mine) {
            const box = sand[mine.tile];
            context.globalAlpha = ease((page.now - mine.since) / fadeFor);
            context.lineWidth = strokes.thin;
            context.strokeStyle = lookOf(page.you!).colour;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, box.radius);
            context.stroke();
        }

        // A Thin Ring Fills Round Each Digger, On Every Page
        for (const [key, dig] of Object.entries(view.digs)) {
            const at = page.positions?.[Number(key)];
            const held = page.now - dig.since;
            if (!at || held < ringAfter) continue;
            context.globalAlpha = ease((held - ringAfter) / fadeFor);
            drawGrains(context, { x: at.x, y: at.y + 10 }, (page.now / 260) % 1, 7, 46);
            drawProgressRing(context, at.x, at.y, runnerRadius, held / digFor, lookOf(Number(key)).colour);
        }
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.found[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.found[slot] })),

    resultOf: (game, slot) => countText(game.found[slot], "Treasure"),

    award: (game) => ({
        title: "Prospector",
        lines: ["Dug up half the beach", "No tile left unturned"],
        lowest: false,
        entries: game.slots.filter((slot) => game.tilesDug[slot] > 0).map((slot) => ({ slot, value: game.tilesDug[slot], text: countText(game.tilesDug[slot], "Tile") })),
    }),
} satisfies MiniGame<TreasureDigGame, TreasureDigView>;
