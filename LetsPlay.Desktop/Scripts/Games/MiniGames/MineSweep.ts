import type { BySlot, MiniGame, MiniGameState, Random, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, tilesOf } from "../Geometry.ts";
import { drawMarkers, drawShape, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { answerFor, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, block, bush, disc, dust, fireball, flood, house, line, luckAt, oak, pool, shade, shadow, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, domed, drawGlow, drawLayer, drawPop, drawProgressRing, drawShadows, drawText, ease, fadeFor, fadeOutFor, pointerSize, pressFor, radii, shownFor, sizes, strokes, terrain } from "../Theme.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import { drawClouds, drawLife, keepField, layPolder, layRaft, plates, showField, soot, turfKey } from "../Toy/Places/MineSweep.ts";
import { drawPoof } from "../Toy/Smoke.ts";
import { drawToyLayer, hasLayer, hasToys, inWeather, layAhead } from "../Toy/Toys.ts";

type Opened = [count: number, by: number, at: number];

export interface MineSweepGame extends MiniGameState {
    random: Random;
    endsAt: number;
    field: number;
    shapes: number[];
    crops: number[];
    at: number;
    mines: Set<number>;
    pockets: number[];
    open: { [tile: number]: Opened };
    seen: { [tile: number]: number };
    nextAt: number | null;
    points: BySlot;
    stuck: SomeSlots;
    stepped: BySlot;
}

interface MineSweepView {
    endsAt: number;
    field: number;
    shape: number;
    next: number;
    crop: number;
    at: number;
    open: { [tile: number]: Opened };
    points: BySlot;
    stuck: SomeSlots;
}

export const length = 75000;
export const columns = 22;
export const rows = 11;
export const tileSize = 68;
export const mineShare = 0.18;
export const mine = 9;
export const mineCost = 3;
export const stuckFor = 2500;
export const freshAfter = 1500;
export const freshLeft = 6000;
const coverFor = 900;
const rippleFor = 35;
const startSafe = 8;
const pocketsIn = 3;
const guessAfter = 1800;
const nobody = -1;

const grid = [...Array(columns * rows).keys()];
export const left = (boardWidth - columns * tileSize) / 2;
export const top = (boardHeight - rows * tileSize) / 2;
export const { tileAt, centreOf } = tilesOf(left, top, tileSize, columns, rows);

export const shapes: readonly ((x: number, y: number) => boolean)[] = [
    (x, y) => Math.abs(x) + Math.abs(y) < 14,
    (x, y) => Math.hypot(Math.abs(x) - 6, y) < 5.1,
    (x, y) => Math.hypot(x / 11, y / 5.7) < 1 && Math.hypot(x / 5.4, y / 2) > 1,
    (x, y) => ((x / 8.4) ** 2 + ((0.6 - y) / 4.6) ** 2 - 1) ** 3 < (x / 8.4) ** 2 * ((0.6 - y) / 4.6) ** 3,
    (x, y) => Math.abs(y - Math.floor((x + 11) / 3.67) + 2.5) < 3,
    (x, y) => Math.abs(y) < 1.6 + Math.abs(x) * 0.42,
    (x, y) => Math.abs(Math.abs(Math.abs(x) - 3.5) - 3.5) / 4 + Math.abs(y) / 6 < 1,
    (x, y) => Math.abs(Math.abs(x) * 0.5 - Math.abs(y)) < 1.8,
    (x, y) => Math.abs(y) % 4 !== 2 || (y < 0 ? x > 6 : x < -6),
    (x, y) => Math.abs(y - 2.6 * Math.sin(x / 3)) < 2.9,
    (x, y) => Math.hypot(x / 9.4, y / 5.7) < 1 && Math.hypot(Math.abs(x) - 3.5, y + 1.6) > 1.3 && !(Math.abs(x) < 5 && y === 2) && !(Math.abs(Math.abs(x) - 4.5) < 1 && y === 1),
    (x, y) => (x + 10.5) % 8 < 6 && y !== 0,
    (x, y) => Math.hypot((x + 2.5) / 8.2, y / 5) < 1 || (x > 4 && Math.abs(y) < (x - 3) * 0.75),
    (x, y) => Math.abs(y) < 2 || Math.abs(Math.abs(x) - 5.5) < 3,
];

interface Layout {
    tiles: number[];
    near: number[][];
    parts: number[][];
}

const layouts: Layout[] = [];
export const layoutOf = (shape: number): Layout => {
    const known = layouts[shape];
    if (known) return known;
    const inside = shapes[Math.floor(shape / 4)];
    const tiles = grid.filter((tile) => inside((shape % 2 ? -1 : 1) * ((tile % columns) - (columns - 1) / 2), (shape % 4 > 1 ? -1 : 1) * (Math.floor(tile / columns) - (rows - 1) / 2)));
    const near = grid.map((tile) => tiles.filter((other) => other !== tile && Math.abs((other % columns) - (tile % columns)) <= 1 && Math.abs(Math.floor(other / columns) - Math.floor(tile / columns)) <= 1));
    const parts: number[][] = [];
    for (const from of tiles) {
        if (parts.some((part) => part.includes(from))) continue;
        const part = new Set([from]);
        for (const tile of part) for (const next of near[tile]) part.add(next);
        parts.push([...part]);
    }
    return (layouts[shape] = { tiles, near, parts });
};

const countOf = (mines: ReadonlySet<number>, near: readonly number[]) => near.filter((other) => mines.has(other)).length;

export const readField = (open: { [tile: number]: Opened }, near: readonly (readonly number[])[]): { safe: number[]; mines: Set<number> } => {
    const [safe, mines] = [new Set<number>(), new Set<number>()];
    for (let pass = 0; pass < 3; pass++)
        for (const [key, [count]] of Object.entries(open)) {
            if (!count || count === mine) continue;
            const around = near[Number(key)];
            const hidden = around.filter((tile) => !open[tile] && !mines.has(tile));
            const left = count - around.filter((tile) => mines.has(tile) || open[tile]?.[0] === mine).length;
            if (!left) for (const tile of hidden) safe.add(tile);
            else if (left === hidden.length) for (const tile of hidden) mines.add(tile);
        }
    return { safe: [...safe], mines };
};

const reads = new WeakMap<MineSweepView, ReturnType<typeof readField>>();

export const shapeOf = ({ shapes: order, field }: MineSweepGame): number => order[(field - 1) % order.length];

const reveal = (game: MineSweepGame, from: number, by: number, seen: number, at: number) => {
    const { near } = layoutOf(shapeOf(game));
    const ripple: [tile: number, step: number][] = [[from, 0]];
    for (const [tile, step] of ripple) {
        if (game.open[tile]) continue;
        const count = game.mines.has(tile) ? mine : countOf(game.mines, near[tile]);
        game.open[tile] = [count, step ? nobody : by, Math.round(at + step * rippleFor)];
        game.seen[tile] = seen;
        if (!count) for (const next of near[tile]) if (!game.open[next]) ripple.push([next, step + 1]);
    }
};

const layField = (game: MineSweepGame, at: number) => {
    game.field += 1;
    game.at = at;
    game.nextAt = null;
    const { tiles, near, parts } = layoutOf(shapeOf(game));
    do {
        game.open = {};
        game.seen = {};
        game.pockets = Array.from({ length: Math.max(pocketsIn, parts.length) }, (_, each) => pick(game.random, parts[each % parts.length].filter((tile) => near[tile].length === 8)));
        const free = new Set(game.pockets.flatMap((tile) => [tile, ...near[tile]]));
        game.mines = new Set(shuffle(game.random, tiles.filter((tile) => !free.has(tile))).slice(0, Math.round(tiles.length * mineShare)));
        for (const tile of game.pockets) reveal(game, tile, nobody, at, at);
    } while (game.pockets.some((tile, each) => game.pockets.slice(0, each).some((other) => apart(centreOf(tile), centreOf(other)) < tileSize * 4.4)) || readField(game.open, near).safe.length < startSafe);
    game.open = {};
    game.seen = {};
};

const isCleared = (game: MineSweepGame) => layoutOf(shapeOf(game)).tiles.every((tile) => game.open[tile] || game.mines.has(tile));

const boxOf = (tile: number, inset = 3) => {
    const { x, y } = centreOf(tile);
    return { x: x - tileSize / 2 + inset, y: y - tileSize / 2 + inset, width: tileSize - inset * 2, height: tileSize - inset * 2, radius: radii.inner };
};

const crops = [["#659c5a", "#5b9152"], ["#b4984f", "#a68b45"], ["#8577a8", "#796b9c"], ["#5b9487", "#51897c"], ["#a67f86", "#98727a"]];

const drawCrop = (context: Paint, crop: number, x: number, y: number, random: Random) => {
    if (crop === 3) {
        for (const [reach, tone] of [[21, "#3f7a5e"], [15, "#6fae86"], [8, "#a3cfa4"]] as const) for (let leaf = 0; leaf < 6; leaf++) disc(context, tone, x + Math.cos(leaf * 1.047 + reach) * reach * 0.55, y + Math.sin(leaf * 1.047 + reach) * reach * 0.55, reach * 0.55, reach * 0.42, leaf * 1.047 + reach);
        return;
    }
    for (let stem = 0; stem < (crop ? 5 : 4); stem++) {
        const [stemX, stemY] = [x + between(random, -20, 20), y + between(random, -6, 24)];
        if (!crop) for (const lean of [-4, 0, 4]) line(context, alpha("#37683a", alphas.soft), 2, [[stemX + lean * 0.4, stemY], [stemX + lean, stemY - 8]]);
        else if (crop === 4) tulip(context, "#d98a9c", stemX, stemY, 0.8);
        else {
            line(context, alpha(crop === 1 ? "#6f5a22" : "#4f7a4a", alphas.others), 2, [[stemX, stemY], [stemX + 1, stemY - 22]]);
            for (let ear = 0; ear < 4; ear++) for (const side of [-1, 1]) disc(context, crop === 1 ? "#e3c878" : "#b9a6e0", stemX + 1 + side * 2.4, stemY - 12 - ear * 4, 2.6, 3.4, side * 0.5);
        }
    }
    if (crop || random() > 0.16) return;
    const [flowerX, flowerY] = [x + between(random, -16, 16), y + between(random, -14, 14)];
    for (let petal = 0; petal < 5; petal++) disc(context, alpha("#ffffff", alphas.others), flowerX + Math.cos(petal * 1.257) * 4.5, flowerY + Math.sin(petal * 1.257) * 4.5, 3);
    disc(context, terrain.gold, flowerX, flowerY, 2.6);
};

const drawTurf = (context: Paint, tile: number, crop: number) => {
    const { x, y, width, height, radius } = boxOf(tile);
    const middle = centreOf(tile);
    const [column, row] = [tile % columns, Math.floor(tile / columns)];
    if (showField(context, turfKey(crop, column, row), middle.x, middle.y, 7.5)) return;
    context.fillStyle = domed(context, crops[crop][(column + row) % 2], middle.x, middle.y, tileSize * 0.8);
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
    drawCrop(context, crop, middle.x, middle.y, luckAt(middle.x, middle.y));
};

const drawBomb = (context: Paint, x: number, y: number) => {
    for (let clod = 0; clod < 11; clod++) disc(context, clod % 2 ? "#8a6848" : "#6f523a", x + Math.cos(clod * 0.571) * 24, y + Math.sin(clod * 0.571) * 24, 8 + (clod % 3), 6, clod * 0.571);
    disc(context, "#171210", x, y, 24);
    line(context, terrain.plank, 4, [[x + 9, y - 14], [x + 15, y - 23], [x + 22, y - 21]]);
    block(context, "#5b6672", x + 2, y - 19, 13, 9, 3);
    disc(context, domed(context, "#4b5563", x - 1, y + 2, 18), x - 1, y + 2, 18);
    disc(context, alpha("#ffffff", alphas.soft), x - 8, y - 6, 4.5, 3, -0.7);
};

const drawOpened = (context: Paint, tile: number, [count, by]: Opened, isToy: boolean) => {
    const { x, y } = centreOf(tile);
    if (count === mine) showField(context, `polder mine ${tile % 3}`, x, y, 4) || drawBomb(context, x, y);
    else if (count) {
        const plate = boxOf(tile, 5);
        if (!showField(context, `polder plate ${count}`, x, y, 3)) {
            context.fillStyle = domed(context, plates[count], x, y, tileSize * 0.7);
            context.beginPath();
            context.roundRect(plate.x, plate.y, plate.width, plate.height, plate.radius);
            context.fill();
        }
        drawText(context, String(count), x, y, { size: sizes.heading, weight: 700, colour: "#ffffff", align: "center" });
    } else if (!isToy) {
        const random = luckAt(x, y);
        for (let crumb = 0; crumb < 3; crumb++) disc(context, alpha(terrain.trunk, alphas.soft), x + between(random, -22, 22), y + between(random, -22, 22), between(random, 1.6, 3.4));
    }
    if (by === nobody) return;
    disc(context, "#2a211b", x + 21, y + 21, 11);
    drawShape(context, lookOf(by).shape, x + 21, y + 21, 6.5, lookOf(by).colour);
};

const tulip = (context: Paint, colour: string, x: number, y: number, size: number) => {
    line(context, terrain.frond, 2.4 * size, [[x, y], [x, y - 13 * size]]);
    for (const side of [-1, 1]) disc(context, terrain.leaf, x + side * 3.6 * size, y - 5 * size, 1.9 * size, 6 * size, side * 0.5);
    shape(context, colour, [[x - 5 * size, y - 23 * size], [x - 2.4 * size, y - 19.5 * size], [x, y - 24.5 * size], [x + 2.4 * size, y - 19.5 * size], [x + 5 * size, y - 23 * size], [x + 4.6 * size, y - 13 * size], [x, y - 10.5 * size], [x - 4.6 * size, y - 13 * size]], 3 * size);
    disc(context, alpha("#ffffff", alphas.tint), x - 2 * size, y - 17 * size, 1.4 * size, 3.6 * size);
};

const tulipTones = [terrain.bloom, terrain.gold, terrain.tile, terrain.sail, "#8a6a9c", terrain.lava];
const tulipRow = (context: Paint, random: Random, colour: string, from: number, to: number, y: number) => {
    block(context, alpha(terrain.timber, alphas.others), from - 8, y - 6, to - from + 16, 12, 6);
    for (let x = from; x <= to; x += 13) tulip(context, colour, x + between(random, -1.5, 1.5), y + between(random, -2, 2), between(random, 0.95, 1.15));
};

const mills = [{ x: 100, y: 944, size: 0.98 }, { x: 1816, y: 336, size: 0.82 }];
const hubOf = ({ x, y, size }: (typeof mills)[number]): Spot => [x, y - 146 * size];
const paintMill = (context: Paint, mill: (typeof mills)[number]) => {
    const { x, y, size } = mill;
    const at = (along: number, up: number): Spot => [x + along * size, y - up * size];
    shadow(context, x, y, 60 * size);
    shape(context, terrain.tile, [at(-46, 0), at(-39, 54), at(39, 54), at(46, 0)], 8);
    shape(context, terrain.plaster, [at(-38, 52), at(-24, 138), at(24, 138), at(38, 52)], 8);
    shape(context, terrain.shadow, [at(10, 52), at(10, 138), at(24, 138), at(38, 52)], 8);
    shape(context, terrain.slate, [at(-30, 134), at(-18, 170), at(18, 170), at(30, 134)], 14 * size);
    line(context, terrain.timber, 7 * size, [at(-54, 54), at(54, 54)]);
    for (const post of [-50, -25, 0, 25, 50]) line(context, terrain.timber, 3 * size, [at(post, 54), at(post, 70)]);
    line(context, terrain.timber, 3 * size, [at(-50, 70), at(50, 70)]);
    block(context, terrain.timber, ...at(-11, 34), 22 * size, 34 * size, [11 * size, 11 * size, 0, 0]);
    for (const [along, up] of [[-27, 34], [27, 34], [0, 112], [0, 88]]) block(context, terrain.water, ...at(along - 6, up), 12 * size, 14 * size, 4);
};

const drawBlades = (context: Paint, mill: (typeof mills)[number], now: number) => {
    const [x, y] = hubOf(mill);
    context.save();
    context.translate(x, y);
    context.scale(mill.size, mill.size);
    context.rotate(now / 2600 + mill.x);
    for (let blade = 0; blade < 4; blade++) {
        context.rotate(Math.PI / 2);
        line(context, "#8a6a4a", 6, [[0, 0], [0, -92]]);
        block(context, "#f1ece0", 3, -90, 19, 66, 5);
        for (let rung = 0; rung < 4; rung++) line(context, "#b79a75", 2, [[3, -78 + rung * 14], [21, -78 + rung * 14]]);
    }
    disc(context, domed(context, "#c4a071", 0, 0, 9), 0, 0, 9);
    context.restore();
};

export const cow = (context: Paint, x: number, y: number, side: number): void => {
    context.save();
    context.translate(x, y);
    context.scale(side, 1);
    shadow(context, 0, 0, 34);
    for (const leg of [-22, -12, 12, 22]) block(context, terrain.sail, leg - 3, -16, 7, 16, 3);
    block(context, terrain.sail, -31, -42, 62, 30, 14);
    disc(context, terrain.shade, -12, -33, 11, 8, 0.3);
    disc(context, terrain.shade, 14, -24, 9, 7, -0.4);
    line(context, terrain.sail, 3, [[-30, -36], [-37, -26], [-36, -16]]);
    disc(context, terrain.sail, 36, -42, 11, 9, 0.5);
    disc(context, terrain.bloom, 43, -37, 6, 5);
    disc(context, terrain.shade, 29, -50, 6, 3, -0.5);
    disc(context, colours.chrome, 37, -45, 1.8);
    context.restore();
};

const paintPolder = (context: Paint) => {
    const random = seeded(61);
    flood(context, terrain.meadow);
    for (let patch = 0; patch < 70; patch++) disc(context, alpha(random() < 0.5 ? terrain.leaf : terrain.grass, alphas.faded), random() * boardWidth, random() * boardHeight, between(random, 40, 130), between(random, 14, 40));
    for (let row = 0; row < 42; row++) {
        const y = 24 + row * 26;
        const colour = tulipTones[Math.floor((row + 2) / 3) % tulipTones.length];
        if (y < top - 14 || y > top + rows * tileSize + 34) tulipRow(context, random, colour, y < 300 ? 250 : 236, y < 300 ? 1666 : boardWidth + 10, y);
        else if (y > 420) tulipRow(context, random, colour, boardWidth - left + 34, boardWidth + 10, y);
    }

    const banks = (off: number): Spot[] => [[88 + off, -30], [66 + off, 160], [104 + off, 380], [70 + off, 600], [28 + off, 780], [-60 + off, 900]];
    line(context, terrain.crop, 124, banks(0), "butt");
    line(context, terrain.shoal, 104, banks(0), "butt");
    line(context, terrain.shallows, 84, banks(-2), "butt");
    for (let wave = 0; wave < 26; wave++) {
        const [x, y] = [between(random, 46, 118), between(random, 80, 700)];
        line(context, terrain.foam, 3, [[x - 12, y], [x, y - 4], [x + 12, y]]);
    }
    for (const [x, y] of [[20, 236], [146, 330], [160, 470], [8, 520], [130, 690]]) for (const lean of [-9, -3, 3, 9]) {
        line(context, terrain.frond, 4, [[x + lean, y], [x + lean * 1.8, y - 34 + Math.abs(lean)]]);
        if (lean % 2 === 0 || lean > 0) block(context, terrain.trunk, x + lean * 1.8 - 3, y - 46 + Math.abs(lean), 6, 15, 3);
    }
    disc(context, terrain.shadow, 88, 590, 80, 22);
    for (const [colour, drop, wide] of [[terrain.trunk, 8, 34], [terrain.plank, 0, 28]] as const) line(context, colour, wide, [[6, 596 + drop], [86, 552 + drop], [166, 590 + drop]]);
    for (let board = 0; board < 11; board++) line(context, alpha(terrain.timber, alphas.faded), 2, [[14 + board * 15, 590 - Math.sin((board / 10) * Math.PI) * 22 - 11], [14 + board * 15, 590 - Math.sin((board / 10) * Math.PI) * 22 + 11]]);
    for (const down of [-17, 17]) line(context, terrain.sail, 5, [[4, 582 + down], [86, 540 + down], [168, 576 + down]]);
    pool(context, terrain.timber, [[50, 396], [60, 366], [118, 366], [130, 396], [114, 412], [64, 412]]);
    pool(context, terrain.tile, [[56, 392], [66, 372], [112, 372], [122, 392], [110, 402], [68, 402]]);
    for (const along of [76, 98]) block(context, terrain.plank, along, 374, 9, 26, 3);

    for (const [x, y, size] of [[1768, 168, 0.5], [1886, 380, 1]]) oak(context, x, y, size);
    house(context, 1876, 214, 2.1, terrain.tile, terrain.slate);
    for (const mill of mills) paintMill(context, mill);
    for (const [x, y] of [[1748, 372], [1904, 250], [204, 944], [24, 950], [190, 130]]) bush(context, random, x, y, 1.3);
    cow(context, 1800, 400, 1);
    cow(context, 158, 258, -1);

    const bed = { x: left - 12, y: top - 12, width: columns * tileSize + 24, height: rows * tileSize + 24 };
    shade(context, boardWidth / 2, boardHeight / 2, bed.width * 0.54, bed.height * 0.6, 0, 0.16);
    block(context, terrain.plank, bed.x - 8, bed.y - 8, bed.width + 16, bed.height + 16, 34);
    block(context, terrain.water, bed.x, bed.y, bed.width, bed.height, 28);
    for (const [inset, strength] of [[10, 0.5], [26, 0.5]]) block(context, alpha(terrain.shoal, strength), bed.x + inset, bed.y + inset, bed.width - inset * 2, bed.height - inset * 2, 28);
    for (let wave = 0; wave < 90; wave++) {
        const [x, y] = [bed.x + 40 + random() * (bed.width - 80), bed.y + 30 + random() * (bed.height - 50)];
        line(context, terrain.foam, 3, [[x - 14, y], [x, y - 4], [x + 14, y]]);
    }
    vignette(context, 0.3);
};

const paintBed = (context: Paint, laid: number) => {
    const { tiles, near } = layoutOf(laid);
    const random = seeded(laid + 9);
    for (const tile of grid) {
        if (tiles.includes(tile) || near[tile].length) continue;
        const { x, y } = centreOf(tile);
        if (random() < 0.45) for (let pad = 0; pad < 2; pad++) {
            const [padX, padY, size] = [x + between(random, -18, 18), y + between(random, -18, 18), between(random, 11, 17)];
            disc(context, terrain.leaf, padX, padY, size, size * 0.66);
            shape(context, terrain.shoal, [[padX, padY], [padX + size * 1.1, padY - size * 0.4], [padX + size * 1.1, padY + size * 0.1]], 2);
            if (random() < 0.4) for (let petal = 0; petal < 5; petal++) disc(context, terrain.bloom, padX + Math.cos(petal * 1.257) * 5, padY - 3 + Math.sin(petal * 1.257) * 4, 4.6);
        }
    }
    context.shadowColor = "transparent";
    for (const [inset, drop, colour] of [[-19, 7, alpha("#000000", 0.28)], [-18, 0, terrain.plank], [-12, 0, terrain.trunk], [-7, 0, "#251d17"]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (const tile of tiles) {
            const { x, y, width, height } = boxOf(tile, inset);
            context.roundRect(x, y + drop, width, height, 18);
        }
        context.fill();
    }
    for (const tile of tiles) {
        const { x, y } = centreOf(tile);
        for (let crumb = 0; crumb < 2; crumb++) disc(context, alpha(random() < 0.6 ? terrain.trunk : colours.chrome, alphas.faded), x + between(random, -28, 28), y + between(random, -28, 28), between(random, 1.4, 3.6));
    }
};

const raftOf = (field: number): string => `mineSweepRaft ${field % 2}`;
const drawRaft = (context: Paint, shape: number, field: number) =>
    drawToyLayer(context, raftOf(field), String(shape), (toys) => {
        const { tiles, near } = layoutOf(shape);
        layRaft(toys, tiles.map(centreOf), grid.filter((tile) => !near[tile].length && !tiles.includes(tile)).map(centreOf), shape);
    });

const drawPolder = (context: Paint, { shape, field }: MineSweepView, now: number, isJoined: boolean) => {
    if (drawToyLayer(context, "mineSweepLand", "", layPolder)) {
        drawClouds(context, now);
        if (!isJoined) drawRaft(context, shape, field);
        return inWeather({}, () => drawLife(context, now), true);
    }
    drawLayer(context, "mineSweep", "polder", paintPolder);
    drawLayer(context, "mineSweepBed", String(shape), (layer) => paintBed(layer, shape));
    for (const mill of mills) drawBlades(context, mill, now);
    for (const [home, pace] of [[150, 46], [520, 58]]) {
        const y = home + Math.sin(now / 2100 + home) * 26;
        const x = 82 + Math.sin(now / (pace * 60) + home) * 16;
        const bob = Math.sin(now / 420 + home) * 1.5;
        disc(context, alpha("#ffffff", alphas.tint), x, y + 9, 20, 6);
        disc(context, "#f4f1e6", x, y + bob, 15, 9);
        disc(context, "#e2ddca", x - 5, y - 2 + bob, 9, 5, -0.3);
        disc(context, "#3f8f5a", x + 13, y - 9 + bob, 6.5);
        block(context, "#f2a13c", x + 18, y - 10 + bob, 8, 4, 2);
    }
};

const paintTurf = (context: Paint, crop: number) => {
    drawShadows(context, grid.map((tile) => boxOf(tile)));
    for (const tile of grid) drawTurf(context, tile, crop);
};

let pressed = { tile: -1, at: 0 };

const drawField = (context: Paint, view: MineSweepView, now: number, isJoined: boolean) => {
    const { tiles } = layoutOf(view.shape);
    const cover = view.field === 1 ? 1 : (now - (view.at - coverFor)) / coverFor;
    const opening = tiles.filter((tile) => view.open[tile] && now < view.open[tile][2] + fadeFor);
    if (cover < 1) {
        for (const tile of tiles) {
            const grown = bounceIn((cover * 1.6 - ((tile % columns) / columns) * 0.9) / 0.6);
            if (grown <= 0) continue;
            const { x, y } = centreOf(tile);
            context.save();
            context.translate(x, y);
            context.scale(grown, grown);
            context.translate(-x, -y);
            drawTurf(context, tile, view.crop);
            context.restore();
        }
        return;
    }
    const lying = tiles.filter((tile) => !view.open[tile] && tile !== pressed.tile);
    const shown = Object.entries(view.open).filter(([, [, , at]]) => now >= at);
    const isToy = isJoined || keepField(context);
    const key = `${view.field} ${shown.map(([tile, [, by]]) => `${tile} ${by}`).join()}`;
    const drawShown = (layer: Paint) => shown.forEach(([tile, opened]) => drawOpened(layer, Number(tile), opened, isToy));
    if (isToy)
        drawLayer(context, "mineSweepField", `${key} ${view.crop} ${pressed.tile} ${isJoined}`, (layer) => {
            if (isJoined) drawRaft(layer, view.shape, view.field);
            drawShown(layer);
            for (const tile of lying) drawTurf(layer, tile, view.crop);
        }, null);
    else if (lying.length) {
        context.save();
        context.beginPath();
        for (const tile of lying) context.rect(left + (tile % columns) * tileSize, top + Math.floor(tile / columns) * tileSize, tileSize, tileSize);
        context.clip();
        drawLayer(context, "mineSweepTurf", String(view.crop), (layer) => paintTurf(layer, view.crop), null);
        context.restore();
    }
    if (!isToy) drawLayer(context, "mineSweepOpen", key, drawShown, null);
    for (const tile of opening) {
        const { x, y } = centreOf(tile);
        const share = ease((now - view.open[tile][2]) / fadeFor);
        context.save();
        context.globalAlpha = 1 - share;
        context.translate(x, y - share * 22);
        context.scale(1 + share * 0.12, 1 + share * 0.12);
        context.translate(-x, -y);
        drawTurf(context, tile, view.crop);
        context.restore();
    }
    if (view.open[pressed.tile]) return;
    const { x, y } = centreOf(pressed.tile);
    context.save();
    context.translate(x, y);
    context.scale(0.9, 0.9);
    context.translate(-x, -y);
    if (tiles.includes(pressed.tile)) drawTurf(context, pressed.tile, view.crop);
    context.restore();
};

const boomFor = 700;
const drawBooms = (context: Paint, view: MineSweepView, now: number) => {
    for (const [key, [count, , at]] of Object.entries(view.open)) {
        const age = now - at;
        if (count !== mine || age < 0 || age >= fadeOutFor) continue;
        const { x, y } = centreOf(Number(key));
        const share = age / boomFor;
        if (share < 0.35) {
            drawGlow(context, x, y, 130, colours.warning);
            fireball(context, x, y, 24 + 70 * ease(share / 0.35), 1 - share / 0.35);
        }
        if (hasToys()) drawPoof(context, soot, x, y, 52, share);
        else for (const [colour, reach, delay] of [["#4a443f", 62, 0], ["#8b837b", 44, 0.12]] as const) dust(context, colour, x, y - share * 16, reach, share - delay);
        drawBurst(context, x, y, 110, colours.danger, share);
        drawPop(context, `-${mineCost}`, x, y - 44, age, colours.danger);
    }
};

export default {
    id: "mineSweep",
    title: "Mine Sweep",
    rules: ["A number counts the mines around it", "Every tile pays 1", "A mine costs 3"],
    blurb: "Race to clear one shared minefield",
    track: "tense",
    mouse: "point",
    air: "petals",

    start: (slots, random, goAt) => {
        const game: MineSweepGame = { slots, random, endsAt: goAt + length, field: 0, shapes: shuffle(random, [...shapes.keys()]).map((shape) => shape * 4 + whole(random, 0, 3)), crops: shuffle(random, [...crops.keys()]), at: goAt, mines: new Set(), pockets: [], open: {}, seen: {}, nextAt: null, points: zeros(slots), stuck: {}, stepped: zeros(slots) };
        layField(game, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.nextAt !== null && now >= game.nextAt - coverFor) {
            layField(game, game.nextAt);
            effects.push({ kind: "note", text: `Laid Field ${game.field}` });
        }
        if (!game.pockets.length || now < game.at - lead) return;
        for (const tile of game.pockets) reveal(game, tile, nobody, game.at, game.at);
        game.pockets = [];
        effects.push({ kind: "sound", name: "dig", at: game.at });
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = now - message.lag;
        const tile = tileAt(message);
        if (!layoutOf(shapeOf(game)).tiles.includes(tile) || seen < game.at || seen >= game.endsAt || seen < (game.stuck[slot] ?? 0)) return;
        const known = game.open[tile];
        if (known) {
            const [count, by] = known;
            if (count === mine || by === slot || seen >= game.seen[tile]) return;
            if (by !== nobody) game.points[by] = Math.max(0, (game.points[by] ?? 0) - 1);
            game.open[tile] = [count, slot, known[2]];
            game.seen[tile] = seen;
        } else {
            reveal(game, tile, slot, seen, now);
            if (game.mines.has(tile)) {
                game.points[slot] = Math.max(0, (game.points[slot] ?? 0) - mineCost);
                game.stepped[slot] = (game.stepped[slot] ?? 0) + 1;
                game.stuck[slot] = Math.round(seen + stuckFor);
                effects.push({ kind: "sound", name: "boom", slot });
                return;
            }
        }
        game.points[slot] = (game.points[slot] ?? 0) + 1;
        effects.push({ kind: "sound", name: game.open[tile][0] ? "dig" : "ding", slot });
        if (game.nextAt !== null || !isCleared(game)) return;
        effects.push({ kind: "sound", name: "cheer" });
        if (game.endsAt - now >= freshLeft) game.nextAt = Math.round(now) + freshAfter;
        else game.endsAt = Math.round(now);
    },

    view: (game) => ({ endsAt: game.endsAt, field: game.field, shape: shapeOf(game), next: game.shapes[game.field % game.shapes.length], crop: game.crops[game.field % game.crops.length], at: game.at, open: game.open, points: game.points, stuck: game.stuck }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, at, luck, noticed }) => {
        const mine = Object.values(view.open).filter(([, by]) => by === slot);
        const key = `${view.field} ${mine.length}`;
        const waited = now - Math.max(view.at, view.stuck[slot] ?? 0, ...mine.map((opened) => opened[2])) - 450 - 500 * luck("pace") - 800 * luck(key);
        if (waited < 0) return null;
        const plan = noticed?.get("tile");
        let tile = typeof plan === "string" && plan.startsWith(`${key} `) ? Number(plan.split(" ")[2]) : -1;
        if (tile < 0 || view.open[tile]) {
            const { tiles, near } = layoutOf(view.shape);
            const { safe, mines } = reads.get(view) ?? readField(view.open, near);
            reads.set(view, { safe, mines });
            const list = safe.length ? safe : tiles.filter((other) => !view.open[other] && !mines.has(other));
            const slips = luck(`slip ${key}`) < 0.08;
            if (!list.length || (!safe.length && !slips && waited < guessAfter)) return null;
            const reach = (other: number) => apart(centreOf(other), at) * (0.6 + 0.8 * luck(`near ${key} ${other}`));
            tile = slips ? pick(() => luck(`guess ${key}`), near[list[0]].filter((other) => !view.open[other]).concat(list[0])) : list.reduce((best, other) => (reach(other) < reach(best) ? other : best));
            noticed?.set("tile", `${key} ${tile}`);
        }
        const { x, y } = centreOf(tile);
        return { x: x + (luck(`x ${key}`) - 0.5) * 34, y: y + (luck(`y ${key}`) - 0.5) * 34, click: true };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const spot = you === undefined || view.points[you] === undefined ? undefined : page.positions?.[you];
        const held = you === undefined ? 0 : (view.stuck[you] ?? 0) - now;
        const under = spot && now >= view.at && now < view.endsAt && held <= 0 ? tileAt(spot) : -1;
        if (page.clickedAt !== undefined && page.clickedAt !== pressed.at) pressed = { tile: under, at: page.clickedAt };
        if (now - pressed.at > answerFor) pressed.tile = -1;
        layAhead(`mineSweep ${view.field + 1} ${view.at}`, () => drawRaft(context, view.next, view.field + 1));
        const isJoined = (view.field === 1 || now >= view.at) && hasLayer(context, raftOf(view.field), String(view.shape)) && keepField(context);
        drawPolder(context, view, now, isJoined);
        drawField(context, view, now, isJoined);
        const hover = ease(shownFor("mineSweepHover", layoutOf(view.shape).tiles.includes(under) && !view.open[under] ? under : null, now) / pressFor);
        if (hover > 0 && under !== pressed.tile) {
            const box = boxOf(under);
            block(context, alpha("#ffffff", alphas.tint * hover), box.x, box.y, box.width, box.height, box.radius);
        }
        drawBooms(context, view, now);
        if (you === undefined || !spot) return;
        if (held > 0) drawProgressRing(context, spot.x, spot.y, pointerSize + strokes.ring, 1 - held / stuckFor, colours.danger);
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: held > 0 ? alphas.soft : 1 }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt + grace,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Big Boots",
        lines: ["Found the mines by foot", "Never liked math anyway"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.stepped[slot] ?? 0) >= 2).map((slot) => ({ slot, value: game.stepped[slot], text: `${game.stepped[slot]} Mines` })),
    }),
} satisfies MiniGame<MineSweepGame, MineSweepView>;
