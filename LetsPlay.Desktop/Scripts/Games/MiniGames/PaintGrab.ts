import type { DrawPage, MiniGame, MiniGameState, Point, Random, BySlot, SomeSlots } from "../Contract.ts";
import { apart, clamp, roomiest, tilesOf } from "../Geometry.ts";
import type { Corner } from "../Outline.ts";
import { outlinesOf, traceSoft } from "../Outline.ts";
import { lookOf, trace } from "../Players.ts";
import { between, seeded, whole } from "../Random.ts";
import { nearestTo, runnerRadius } from "../Runner.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, disc, lamp, line, lure, pool, shadow, shape, underfoot, vignette, wash, shade } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawBoxes, drawLayer, drawProgressRing, ease, edge, gap, hudHeight, ringGap, shownFor, strokes, swell, terrain } from "../Theme.ts";
import { zeros } from "../Rounds.ts";
import { bounceIn } from "../Toon.ts";
import { bucketToy, drawLoftLife, dropToy, rollerToy, showLoft } from "../Toy/Places/PaintGrab.ts";
import { keepPaint, layPaint } from "../Toy/WetPaint.ts";

interface Bucket extends Point {
    column: number;
    row: number;
    rolls: boolean;
}

export interface PaintGrabGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    owners: number[];
    wetUntil: number[];
    counts: BySlot;
    buckets: Bucket[];
    nextBucketAt: number;
    rolling: SomeSlots;
}

export interface PaintGrabView {
    endsAt: number;
    starts: { [slot: number]: Point };
    grid: string;
    buckets: Bucket[];
    rolling: SomeSlots;
    counts: BySlot;
}

const length = 45000;
export const columns = 48;
const rows = 24;
export const cellSize = 40;

export const gridTop = boardHeight - rows * cellSize;
const { tileAt, centreOf } = tilesOf(0, gridTop, cellSize, columns, rows);
const ceiling = { x: 0, y: 0, width: boardWidth, height: gridTop };
const wetFor = 1500;
const bucketFirst = 10000;
const bucketEvery = 5000;
const bucketRadius = 26;
export const roller = { reach: 40, lasts: 3000 };
export const splashReach = 2;
const spotTries = 16;
const shareHeight = 16;

const dry = 97;
const wet = 65;
const empty = 46;

const isCloth = (index: number) => index % columns > 0 && index % columns < columns - 1;

const paint = (game: PaintGrabGame, index: number, slot: number, now: number) => {
    if (!isCloth(index) || game.owners[index] === slot || now < game.wetUntil[index]) return;
    if (game.owners[index] >= 0) game.counts[game.owners[index]] -= 1;
    game.owners[index] = slot;
    game.counts[slot] += 1;
    game.wetUntil[index] = now + wetFor;
};

export interface Grid {
    top: number;
    cell: number;
    columns: number;
    rows: number;
}

const paintGrid: Grid = { top: gridTop, cell: cellSize, columns, rows };

export const covered = (position: Point, radius: number, grid: Grid = paintGrid) => {
    const cells: number[] = [];
    for (let row = Math.floor((position.y - grid.top - radius) / grid.cell); row <= Math.floor((position.y - grid.top + radius) / grid.cell); row++) {
        for (let column = Math.floor((position.x - radius) / grid.cell); column <= Math.floor((position.x + radius) / grid.cell); column++) {
            if (row < 0 || row >= grid.rows || column < 0 || column >= grid.columns) continue;
            const nearest = { x: clamp(position.x, column * grid.cell, (column + 1) * grid.cell), y: clamp(position.y, grid.top + row * grid.cell, grid.top + (row + 1) * grid.cell) };
            if (apart(position, nearest) < radius) cells.push(row * grid.columns + column);
        }
    }
    return cells;
};

const dropBucket = (game: PaintGrabGame) => {
    const leader = game.slots.reduce((best, slot) => (game.counts[slot] > game.counts[best] ? slot : best));
    const leaderCells = game.owners.flatMap((owner, index) => (owner === leader ? [{ x: index % columns, y: Math.floor(index / columns) }] : []));
    const { x: column, y: row } = roomiest(spotTries, leaderCells, () => ({ x: whole(game.random, splashReach + 1, columns - 2 - splashReach), y: whole(game.random, splashReach, rows - 1 - splashReach) }));
    game.buckets.push({ column, row, rolls: ((game.nextBucketAt - game.goAt) / bucketEvery) % 2 === 1, ...centreOf(row * columns + column) });
};

const splash = (game: PaintGrabGame, bucket: Bucket, slot: number, now: number) => {
    for (let row = bucket.row - splashReach; row <= bucket.row + splashReach; row++) {
        for (let column = bucket.column - splashReach; column <= bucket.column + splashReach; column++) {
            if (row >= 0 && row < rows && column >= 0 && column < columns) paint(game, row * columns + column, slot, now);
        }
    }
};

const outlined = (cells: readonly number[]) =>
    outlinesOf(
        cells.map((index) => {
            const [x, y] = [(index % columns) * cellSize, gridTop + Math.floor(index / columns) * cellSize];
            return [[x, y], [x + cellSize, y], [x + cellSize, y + cellSize], [x, y + cellSize]];
        }),
    );

const fillOutlines = (context: Paint, outlines: readonly (readonly Corner[])[], colour: string, reach: number) => {
    context.fillStyle = colour;
    context.beginPath();
    for (const corners of outlines) traceSoft(context, corners, reach);
    context.fill();
};

const wallFoot = 84;

const daubs = [terrain.tile, terrain.slate, terrain.moss, terrain.gold, terrain.plaster];

const jar = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 14 * size);
    for (const [index, lean, high] of [
        [0, -11, 50],
        [1, -3, 60],
        [4, 5, 48],
        [3, 12, 55],
    ]) {
        line(context, terrain.plank, 3 * size, [
            [x + lean * 0.3 * size, y - 12 * size],
            [x + lean * size, y - high * size],
        ]);
        disc(context, daubs[index], x + lean * size, y - (high + 3) * size, 3 * size, 6 * size);
    }
    block(context, terrain.glaze, x - 12 * size, y - 27 * size, 24 * size, 27 * size, 4 * size);
    block(context, terrain.foam, x - 8 * size, y - 23 * size, 4 * size, 18 * size, 2 * size);
};

const pot = (context: Paint, colour: string, x: number, y: number, size: number) => {
    shadow(context, x, y, 15 * size);
    block(context, terrain.rock, x - 13 * size, y - 24 * size, 26 * size, 24 * size, 3 * size);
    block(context, terrain.shadow, x + 3 * size, y - 24 * size, 10 * size, 24 * size, 3 * size);
    block(context, colour, x - 14 * size, y - 26 * size, 28 * size, 6 * size, 3 * size);
    block(context, colour, x - 9 * size, y - 24 * size, 6 * size, 15 * size, 3 * size);
};

const easel = (context: Paint, x: number, y: number, colour: string) => {
    shadow(context, x, y, 26);
    for (const side of [-20, 20])
        line(context, terrain.timber, 4, [
            [x, y - 74],
            [x + side, y],
        ]);
    block(context, terrain.plaster, x - 27, y - 68, 54, 46, 1);
    wash(context, [terrain.slate, terrain.glaze], x - 23, y - 64, 46, 22, 5);
    block(context, colour, x - 23, y - 43, 46, 17, 0);
    disc(context, terrain.gold, x + 9, y - 54, 5);
    block(context, terrain.trunk, x - 30, y - 23, 60, 5);
};

const potAbove = (context: Paint, colour: string, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 5, y + 7, size * 1.05);
    disc(context, terrain.rock, x, y, size);
    disc(context, terrain.crag, x, y, size * 0.86);
    disc(context, colour, x, y, size * 0.8);
    disc(context, terrain.wave, x - size * 0.25, y - size * 0.3, size * 0.35, size * 0.18, -0.6);
};

const brush = (context: Paint, colour: string, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.plank, -40, -3, 58, 6, 3);
    block(context, terrain.rock, 16, -4, 12, 8, 1);
    block(context, colour, 28, -5, 17, 10, 5);
    context.restore();
};

const rag = (context: Paint, colour: string, x: number, y: number, size: number) => {
    const folds = [
        [-40, -16],
        [-8, -34],
        [36, -22],
        [44, 14],
        [10, 34],
        [-34, 24],
    ] as const;
    pool(
        context,
        colour,
        folds.map(([alongX, alongY]) => [x + alongX * size, y + alongY * size]),
    );
    for (const fold of [-14, 4, 20])
        line(context, terrain.shadow, 3, [
            [x + (fold - 8) * size, y - 18 * size],
            [x + fold * size, y],
            [x + (fold - 4) * size, y + 20 * size],
        ]);
};

const palette = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 6, y + 8, 58, 42, -0.3);
    disc(context, terrain.plank, x, y, 58, 42, -0.3);
    disc(context, terrain.lane, x + 20, y + 12, 11, 8, -0.3);
    daubs.forEach((colour, index) => disc(context, colour, x - 34 + index * 15, y + 4 - Math.sin(index * 0.8) * 20, 8, 6));
};

const paintLoft = (context: Paint) => {
    const random = seeded(41);
    wash(context, [terrain.wall, terrain.floor], 0, 0, boardWidth, wallFoot);
    for (const left of [372, 1398]) {
        block(context, terrain.timber, left - 6, 0, 168, 70, 3);
        wash(context, [terrain.water, terrain.glaze], left, 0, 156, 64);
        for (const bar of [49, 101]) block(context, terrain.timber, left + bar, 0, 6, 64, 0);
        block(context, terrain.timber, left, 30, 156, 5, 0);
        block(context, terrain.plank, left - 12, 66, 180, 8);
    }

    context.fillStyle = terrain.timber;
    context.fillRect(0, wallFoot, boardWidth, boardHeight - wallFoot);
    for (let y = wallFoot; y < boardHeight; y += 36) {
        for (let x = -random() * 300; x < boardWidth; x += 340) {
            block(context, alpha(terrain.trunk, 0.08 + random() * 0.22), x, y, 338, 34, 0);
            block(context, terrain.shadow, x + 338, y, 2, 34, 0);
        }
        block(context, terrain.shadow, 0, y + 34, boardWidth, 2, 0);
    }
    block(context, terrain.shadow, 0, wallFoot, boardWidth, 10, 0);
    block(context, terrain.trunk, 0, wallFoot - 8, boardWidth, 8, 0);

    for (const [x, colour] of [
        [300, terrain.moss],
        [1320, terrain.tile],
        [1606, terrain.field],
    ] as const) easel(context, x, wallFoot + 2, colour);
    for (const [x, size] of [
        [400, 0.9],
        [1530, 0.9],
        [642, 1],
    ]) jar(context, x, size === 1 ? wallFoot + 2 : 67, size);
    for (const [index, x] of [432, 462, 492, 1420, 1452, 1488].entries()) pot(context, daubs[index % daubs.length], x, 67, 0.8);
    for (const [index, x] of [572, 602, 1652, 1256].entries()) pot(context, daubs[(index + 2) % daubs.length], x, wallFoot + 3, 1.1);

    const rim: [x: number, y: number][] = [];
    for (let x = 20; x < boardWidth - 20; x += 94) rim.push([x, 126 + random() * 6]);
    for (let y = 126; y < 1064; y += 94) rim.push([boardWidth - 18 - random() * 6, y]);
    for (let x = boardWidth - 20; x > 20; x -= 94) rim.push([x, 1064 + random() * 8]);
    for (let y = 1064; y > 126; y -= 94) rim.push([18 + random() * 6, y]);
    pool(context, terrain.ruin, rim);
    pool(context, alpha(terrain.trunk, 0.22), rim);
    pool(context, alpha(colours.chrome, 0.2), rim);
    for (const [from, to] of [
        [480, 470],
        [962, 958],
        [1440, 1452],
    ]) {
        line(context, terrain.deep, 5, [
            [from + 4, 130],
            [to + 4, 1062],
        ]);
        line(context, colours.line, 2, [
            [from, 130],
            [to, 1062],
        ]);
    }
    line(context, terrain.deep, 5, [
        [22, 603],
        [1898, 597],
    ]);

    context.strokeStyle = alpha("#ffffff", 0.035);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (let column = 1; column < columns; column++) {
        context.moveTo(column * cellSize, 130);
        context.lineTo(column * cellSize, 1062);
    }
    for (let row = 1; row < rows; row++) {
        context.moveTo(24, gridTop + row * cellSize);
        context.lineTo(boardWidth - 24, gridTop + row * cellSize);
    }
    context.stroke();
    for (let drip = 0; drip < 90; drip++) disc(context, alpha(colours.chrome, 0.06 + random() * 0.08), between(random, 60, 1860), between(random, 160, 1030), between(random, 2, 11));

    for (const left of [372, 1398]) beam(context, terrain.cap, 0.14, [left + 78, 90], [left + 250, 940], 150, 420);

    for (const [index, x, y, size] of [
        [0, 46, 196, 25],
        [1, 92, 168, 18],
        [3, 1878, 420, 24],
        [2, 1856, 1010, 26],
        [4, 1896, 966, 17],
        [1, 30, 820, 21],
    ]) potAbove(context, daubs[index], x, y, size);
    palette(context, 58, 520);
    palette(context, 1850, 214);
    rag(context, terrain.slate, 42, 1004, 1.1);
    rag(context, terrain.tile, 1880, 680, 0.9);
    brush(context, terrain.moss, 66, 618, 1.2);
    brush(context, terrain.tile, 1836, 486, 1.9);
    brush(context, terrain.gold, 124, 1030, -0.3);
    brush(context, terrain.slate, 1800, 1034, 0.2);
    brush(context, terrain.plaster, 160, 152, 0.1);
    lamp(context, 1694, wallFoot + 2, 60);
    vignette(context, 0.3);
};

const splashFor = 650;
let seen: Bucket[] = [];
let splashes: (Point & { at: number; colour: string })[] = [];

const noteSplashes = (view: PaintGrabView, now: number) => {
    for (const bucket of seen) {
        const owner = view.grid.toLowerCase().charCodeAt(bucket.row * columns + bucket.column) - dry;
        if (owner >= 0 && !bucket.rolls && !view.buckets.some((other) => other.x === bucket.x && other.y === bucket.y)) splashes.push({ x: bucket.x, y: bucket.y, at: now, colour: lookOf(owner).colour });
    }
    seen = view.buckets;
    splashes = splashes.filter((each) => now >= each.at && now - each.at < splashFor);
};

const drawSplashes = (context: Paint, now: number) => {
    for (const each of splashes) {
        const share = (now - each.at) / splashFor;
        for (let drop = 0; drop < 16; drop++) {
            const angle = drop * 2.4;
            const reach = (50 + (drop % 4) * 26) * ease(share);
            const [x, y, size] = [each.x + Math.cos(angle) * reach, each.y + Math.sin(angle) * reach - Math.sin(share * Math.PI) * (20 + (drop % 3) * 16), (9 - (drop % 3) * 2) * (1 - share)];
            if (!dropToy(context, each.colour, x, y, size / 9)) disc(context, each.colour, x, y, size);
        }
    }
};

const paintRoller = (context: Paint, x: number, y: number, size: number) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    line(context, terrain.crag, 4, [[28, -18], [36, -18], [36, 2], [0, 2], [0, 14]]);
    block(context, terrain.plank, -6, 12, 12, 30, 5);
    block(context, colours.accentBlue, -28, -30, 56, 24, 7);
    context.restore();
};

const drawRoller = (context: Paint, { x, y: rest }: Bucket, now: number) => {
    const y = rest + lure(context, x, rest, bucketRadius * 1.8, now);
    if (!rollerToy(context, x, y, 1)) paintRoller(context, x, y, 1);
};

const drawRolling = (context: Paint, { rolling }: PaintGrabView, { now, positions }: DrawPage) => {
    for (const [key, until] of Object.entries(rolling)) {
        const spot = positions?.[Number(key)];
        const left = (until ?? 0) - now;
        if (!spot || left <= 0) continue;
        drawProgressRing(context, spot.x, spot.y, runnerRadius + ringGap, left / roller.lasts, colours.warning);
        const y = spot.y - runnerRadius * 2.8;
        if (!rollerToy(context, spot.x, y, 0.6)) paintRoller(context, spot.x, y, 0.6);
    }
};

const drawBucket = (context: Paint, { x, y: rest }: Bucket, now: number) => {
    const side = cellSize * (splashReach * 2 + 1);
    const [left, top] = [x - side / 2, rest - side / 2];
    block(context, colours.tonal, left, top, side, side, 14);
    context.strokeStyle = colours.accent;
    context.lineWidth = strokes.bold;
    context.beginPath();
    for (const [cornerX, cornerY, alongX, alongY] of [
        [left, top, 1, 1],
        [left + side, top, -1, 1],
        [left + side, top + side, -1, -1],
        [left, top + side, 1, -1],
    ]) {
        context.moveTo(cornerX + alongX * 3, cornerY + alongY * 38);
        context.lineTo(cornerX + alongX * 3, cornerY + alongY * 3);
        context.lineTo(cornerX + alongX * 38, cornerY + alongY * 3);
    }
    context.stroke();
    const y = rest + lure(context, x, rest, bucketRadius * 1.8, now);
    if (bucketToy(context, x, y)) return;
    shade(context, x, y + 22, bucketRadius, 12, 0, 0.5);
    const lip = y - 11;
    const tin = (colour: string, from: number, to: number) =>
        shape(context, colour, [
            [x + from, lip],
            [x + to, lip],
            [x + to * 0.74, y + bucketRadius],
            [x + from * 0.74, y + bucketRadius],
        ]);
    tin(terrain.capShade, -bucketRadius, bucketRadius);
    tin(terrain.cap, -bucketRadius + 5, -8);
    tin(terrain.rock, 9, bucketRadius);
    disc(context, terrain.cap, x, lip, bucketRadius, 13);
    disc(context, colours.accentBlue, x, lip + 1, bucketRadius - 4, 9.5);
    disc(context, colours.accent, x - 5, lip - 1, 11, 3.5);
    block(context, colours.accentBlue, x - 4, lip + 6, 8, 17, 4);
    line(context, terrain.crag, strokes.thin, [
        [x - bucketRadius + 2, lip + 3],
        [x - 14, lip + 30],
        [x + 14, lip + 30],
        [x + bucketRadius - 2, lip + 3],
    ]);
};

const cellsOf = (grid: string) => {
    const owned = new Int8Array(grid.length);
    const fresh = new Int8Array(grid.length);
    for (let index = 0; index < grid.length; index++) {
        const code = grid.charCodeAt(index);
        owned[index] = code === empty ? -1 : code >= dry ? code - dry : code - wet;
        fresh[index] = code === empty || code >= dry ? -1 : code - wet;
    }
    return { owned, fresh };
};

const drawToyPaint = (layer: Paint, grid: string, before = "") => {
    const changed: number[] = [];
    for (let index = 0; index < grid.length; index++) if (grid.charCodeAt(index) !== (before.charCodeAt(index) || empty)) changed.push(index);
    if (changed.length) layPaint(layer, { ...paintGrid, ...cellsOf(grid) }, changed);
};

const drawPaint = (context: Paint, grid: string) => {
    const { owned, fresh } = cellsOf(grid);
    const soft = cellSize * 0.4;
    const fill = (cells: Int8Array) => {
        for (const [slot, own] of Map.groupBy(cells.keys(), (index) => cells[index])) if (slot >= 0) fillOutlines(context, outlined(own), lookOf(slot).colour, soft);
    };
    context.globalAlpha = 0.66;
    fill(owned);
    fill(fresh);
    context.globalAlpha = 1;

    context.fillStyle = alpha(colours.chrome, 0.5);
    context.beginPath();
    for (let index = 0; index < owned.length; index++) {
        const owner = owned[index];
        if (owner < 0) continue;
        const [column, row] = [index % columns, Math.floor(index / columns)];
        const joined = owned[index - 1] === owner || owned[index + 1] === owner || owned[index - columns] === owner || owned[index + columns] === owner;
        if ((column + row) % 2 === 0 || !joined) trace(context, lookOf(owner).shape, (column + 0.5) * cellSize, gridTop + (row + 0.5) * cellSize, 6.5);
    }
    context.fill();
};

export default {
    id: "paintGrab",
    title: "Paint Grab",
    rules: ["Paint the most cells", "Grab buckets and rollers"],
    blurb: "Paint the most cells",
    track: "club",
    mouse: "run",
    air: "paper",
    twists: "all",
    level: true,
    noticeTop: gridTop + gap,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        owners: new Array<number>(columns * rows).fill(-1),
        wetUntil: new Array<number>(columns * rows).fill(0),
        counts: zeros(slots),
        buckets: [],
        nextBucketAt: goAt + bucketFirst,
        rolling: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        if (now >= game.nextBucketAt && game.nextBucketAt < game.endsAt && game.slots.length) {
            dropBucket(game);
            game.nextBucketAt += bucketEvery;
        }
        for (const slot of game.slots) {
            const position = positions[slot];
            if (position) for (const index of covered(position, now < (game.rolling[slot] ?? 0) ? roller.reach : runnerRadius)) paint(game, index, slot, now);
        }
        for (const bucket of [...game.buckets]) {
            const taker = nearestTo(bucket, game.slots, positions, runnerRadius + bucketRadius);
            if (taker === null) continue;
            if (bucket.rolls) game.rolling[taker] = Math.round(now) + roller.lasts;
            else splash(game, bucket, taker, now);
            game.buckets = game.buckets.filter((other) => other !== bucket);
            effects.push({ kind: "sound", name: "splat", slot: taker });
        }
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        grid: game.owners.map((owner, index) => (owner < 0 ? "." : String.fromCharCode((now < game.wetUntil[index] ? wet : dry) + owner))).join(""),
        buckets: game.buckets,
        rolling: game.rolling,
        counts: game.counts,
    }),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: [ceiling] }),

    bot: (view, { slot, now, at, luck }) => {
        const bucket = view.buckets.find((candidate) => apart(candidate, at) < 400 + luck(`near ${candidate.column} ${candidate.row}`) * 900 && luck(`take ${candidate.column} ${candidate.row}`) < 0.7);
        if (bucket) return { x: bucket.x, y: bucket.y };
        const unpainted = (spot: Point) => {
            const cell = tileAt(spot);
            return cell < 0 || !isCloth(cell) || view.grid[cell].toLowerCase() === String.fromCharCode(dry + slot) ? 0 : 1;
        };
        const ways = [...Array(12).keys()].map((index) => {
            const angle = (index * Math.PI) / 6;
            const worth = [80, 160, 240].reduce((sum, reach) => sum + unpainted({ x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach }), 0);
            return { angle, worth: worth + luck(`way ${Math.floor(now / 500)} ${index}`) * 1.5 };
        });
        const best = ways.reduce((most, way) => (way.worth > most.worth ? way : most));
        return { x: at.x + Math.cos(best.angle) * 240, y: at.y + Math.sin(best.angle) * 240 };
    },

    draw: (context, view, page) => {
        const isToy = showLoft(context);
        if (isToy) drawLoftLife(context, page.now);
        else drawLayer(context, "paintGrab", "loft", paintLoft);
        if (keepPaint(context, Object.keys(view.counts).map(Number)) && isToy) drawLayer(context, "paintGrabWet", view.grid, (layer) => drawToyPaint(layer, view.grid), null, (layer, before) => drawToyPaint(layer, view.grid, before));
        else drawLayer(context, "paintGrabPaint", view.grid, (layer) => drawPaint(layer, view.grid), null);
        for (const bucket of view.buckets) swell(context, bucket.x, bucket.y, Math.max(0.01, bounceIn(shownFor(`paintGrab ${bucket.x} ${bucket.y}`, view.endsAt, page.now) / 300)), () => (bucket.rolls ? drawRoller : drawBucket)(context, { ...bucket, x: 0, y: 0 }, page.now));
        noteSplashes(view, page.now);
        drawSplashes(context, page.now);
        underfoot(context, page.positions);
        drawRolling(context, view, page);
        const total = Object.values(view.counts).reduce((sum, count) => sum + count, 0);
        const top = hudHeight + (gridTop - hudHeight - shareHeight) / 2;
        const width = boardWidth - edge * 2;
        drawBoxes(context, [{ x: edge, y: top, width, height: shareHeight, radius: shareHeight / 2 }]);
        context.save();
        context.beginPath();
        context.roundRect(edge, top, width, shareHeight, shareHeight / 2);
        context.clip();
        let left = edge;
        for (const [slot, count] of Object.entries(view.counts)) {
            if (!total || !count) continue;
            const share = (count / total) * width;
            const look = lookOf(Number(slot));
            context.fillStyle = look.colour;
            context.fillRect(left, top, share, shareHeight);
            context.fillStyle = alpha(colours.chrome, alphas.soft);
            context.beginPath();
            trace(context, look.shape, left + share / 2, top + shareHeight / 2, clamp((share - 14) / 4, 0, 5));
            context.fill();
            left += share;
        }
        context.restore();
    },

    scoreOf: (view, slot) => String(view.counts[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.counts[slot] })),

    resultOf: (game, slot) => countText(game.counts[slot], "Cell"),

    award: () => null,
} satisfies MiniGame<PaintGrabGame, PaintGrabView>;
