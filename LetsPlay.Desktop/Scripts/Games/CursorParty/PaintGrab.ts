import type { MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { lookOf, trace } from "../Players.ts";
import { between, seeded, whole } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, disc, lamp, line, pool, shadow, shape, underfoot, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawBoxes, drawGlow, drawLayer, ease, edge, gap, hudHeight, strokes, terrain } from "../Theme.ts";

// A Bucket Sits In The Middle Of Its Cell
export interface Bucket extends Point {
    column: number;
    row: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Owners Holds A Slot A Cell, -1 For Nobody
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
}

export interface PaintGrabView {
    endsAt: number;
    starts: { [slot: number]: Point };
    grid: string;
    buckets: Bucket[];
    counts: BySlot;
}

export const length = 45000;
export const columns = 48;
export const rows = 24;
export const cellSize = 40;

// The Grid Fills The Board Below The Share Bar
export const gridTop = boardHeight - rows * cellSize;
const ceiling = { x: 0, y: 0, width: boardWidth, height: gridTop };
export const wetFor = 1500;
export const bucketEvery = 10000;
export const bucketRadius = 26;
export const splashReach = 2;
const spotTries = 16;
const shareHeight = 16;

const drawShapeAt = (context: Paint, mark: Shape, x: number, y: number) => {
    context.fillStyle = colours.chrome;
    context.beginPath();
    trace(context, mark, x, y, 5);
    context.fill();
};

// One Character A Cell, Dot Empty, Lower Dry, Upper Wet
const dry = 97;
const wet = 65;
const empty = 46;

// Fresh Paint Stays Wet, Nobody Paints Over It Then
const paint = (game: PaintGrabGame, index: number, slot: number, now: number) => {
    if (game.owners[index] === slot || now < game.wetUntil[index]) return;
    if (game.owners[index] >= 0) game.counts[game.owners[index]] -= 1;
    game.owners[index] = slot;
    game.counts[slot] += 1;
    game.wetUntil[index] = now + wetFor;
};

// A Grid Of Square Cells: Its Top, Cell Size And Counts
export interface Grid {
    top: number;
    cell: number;
    columns: number;
    rows: number;
}

const paintGrid: Grid = { top: gridTop, cell: cellSize, columns, rows };

// Every Cell Of A Grid Within radius Of A Point, Light Trails' Brush Too
export const covered = (position: Point, radius: number, grid: Grid = paintGrid) => {
    const cells: number[] = [];
    for (let row = Math.floor((position.y - grid.top - radius) / grid.cell); row <= Math.floor((position.y - grid.top + radius) / grid.cell); row++) {
        for (let column = Math.floor((position.x - radius) / grid.cell); column <= Math.floor((position.x + radius) / grid.cell); column++) {
            if (row < 0 || row >= grid.rows || column < 0 || column >= grid.columns) continue;
            const nearestX = Math.max(column * grid.cell, Math.min(position.x, (column + 1) * grid.cell));
            const nearestY = Math.max(grid.top + row * grid.cell, Math.min(position.y, grid.top + (row + 1) * grid.cell));
            if (Math.hypot(position.x - nearestX, position.y - nearestY) < radius) cells.push(row * grid.columns + column);
        }
    }
    return cells;
};

// The Best Of 16 Spots, Farthest From The Leader's Paint
const dropBucket = (game: PaintGrabGame) => {
    const leader = game.slots.reduce((best, slot) => (game.counts[slot] > game.counts[best] ? slot : best));
    const leaderCells = game.owners.flatMap((owner, index) => (owner === leader ? [index] : []));
    let best: { column: number; row: number } | null = null;
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const column = whole(game.random, splashReach, columns - 1 - splashReach);
        const row = whole(game.random, splashReach, rows - 1 - splashReach);
        const room = Math.min(Infinity, ...leaderCells.map((index) => Math.hypot((index % columns) - column, Math.floor(index / columns) - row)));
        if (room > bestRoom) {
            best = { column, row };
            bestRoom = room;
        }
    }
    game.buckets.push({ column: best!.column, row: best!.row, x: (best!.column + 0.5) * cellSize, y: gridTop + (best!.row + 0.5) * cellSize });
};

// A 5 By 5 Splash, Wet Cells Stay
const splash = (game: PaintGrabGame, bucket: Bucket, slot: number, now: number) => {
    for (let row = bucket.row - splashReach; row <= bucket.row + splashReach; row++) {
        for (let column = bucket.column - splashReach; column <= bucket.column + splashReach; column++) {
            if (row >= 0 && row < rows && column >= 0 && column < columns) paint(game, row * columns + column, slot, now);
        }
    }
};

// One Owner's Cells In A Row, Soft Where They End
export interface Run {
    x: number;
    y: number;
    width: number;
    radii: number[];
}

// Every Owner's Runs, Joined With The Rows Above And Below
export const runsOf = (owners: ArrayLike<number>, radius: number, grid: Grid = paintGrid) => {
    const runs = new Map<number, Run[]>();
    for (let row = 0; row < grid.rows; row++) {
        for (let column = 0; column < grid.columns; column++) {
            const index = row * grid.columns + column;
            const owner = owners[index];
            if (owner < 0) continue;
            const from = index;
            while (column + 1 < grid.columns && owners[row * grid.columns + column + 1] === owner) column++;
            const to = row * grid.columns + column;
            const soft = (cell: number) => (owners[cell] === owner ? 0 : radius);
            const run = { x: (from % grid.columns) * grid.cell, y: grid.top + row * grid.cell, width: (to - from + 1) * grid.cell, radii: [soft(from - grid.columns), soft(to - grid.columns), soft(to + grid.columns), soft(from + grid.columns)] };
            const known = runs.get(owner);
            if (known) known.push(run);
            else runs.set(owner, [run]);
        }
    }
    return runs;
};

export const fillRuns = (context: Paint, runs: readonly Run[], colour: string, grid: Grid = paintGrid) => {
    context.fillStyle = colour;
    context.beginPath();
    for (const run of runs) context.roundRect(run.x, run.y, run.width, grid.cell, run.radii);
    context.fill();
};

// The Back Wall Meets The Floor Under The Top Bar
const wallFoot = 84;

// Muted Paints, So None Looks Like A Player's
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

// A Pot From The Side, Paint Over Its Rim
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
    wash(context, [terrain.slate, terrain.glaze], x - 23, y - 64, 46, 22);
    block(context, colour, x - 23, y - 43, 46, 17, 0);
    disc(context, terrain.gold, x + 9, y - 54, 5);
    block(context, terrain.trunk, x - 30, y - 23, 60, 5);
};

// A Pot From Above, Standing On The Floor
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
    block(context, terrain.shadow, -36, 5, 84, 6, 3);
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
        terrain.shadow,
        folds.map(([alongX, alongY]) => [x + alongX * size + 5, y + alongY * size + 7]),
    );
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

// The Loft: Wall, Windows, Boards And The Sheet Over Them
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

    // Boards Run Across, Their Joints Apart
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

    // The Sheet, Its Edge Uneven, Its Folds Faint
    const rim: [x: number, y: number][] = [];
    for (let x = 20; x < boardWidth - 20; x += 94) rim.push([x, 126 + random() * 6]);
    for (let y = 126; y < 1064; y += 94) rim.push([boardWidth - 18 - random() * 6, y]);
    for (let x = boardWidth - 20; x > 20; x -= 94) rim.push([x, 1064 + random() * 8]);
    for (let y = 1064; y > 126; y -= 94) rim.push([18 + random() * 6, y]);
    pool(
        context,
        alpha(colours.chrome, 0.35),
        rim.map(([x, y]) => [x + 4, y + 8]),
    );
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

    // Squares In Pencil, And The Drips Of Older Pictures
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

    // The Windows' Light Falls Slanting Over The Sheet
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

// Pages Remember Their Buckets, So One Gone Shows Its Splash
const splashFor = 650;
let seen: Bucket[] = [];
let splashes: (Point & { at: number; colour: string })[] = [];

const noteSplashes = (view: PaintGrabView, now: number) => {
    for (const bucket of seen) {
        const owner = view.grid.toLowerCase().charCodeAt(bucket.row * columns + bucket.column) - dry;
        if (owner >= 0 && !view.buckets.some((other) => other.x === bucket.x && other.y === bucket.y)) splashes.push({ x: bucket.x, y: bucket.y, at: now, colour: lookOf(owner).colour });
    }
    seen = view.buckets;
    splashes = splashes.filter((each) => now >= each.at && now - each.at < splashFor);
};

// Drops Thrown Out And Up, Shrinking As They Land
const drawSplashes = (context: Paint, now: number) => {
    for (const each of splashes) {
        const share = (now - each.at) / splashFor;
        for (let drop = 0; drop < 16; drop++) {
            const angle = drop * 2.4;
            const reach = (50 + (drop % 4) * 26) * ease(share);
            disc(context, each.colour, each.x + Math.cos(angle) * reach, each.y + Math.sin(angle) * reach - Math.sin(share * Math.PI) * (20 + (drop % 3) * 16), (9 - (drop % 3) * 2) * (1 - share));
        }
    }
};

// A Pail, Tape Marking What Its Splash Covers
const drawBucket = (context: Paint, bucket: Bucket, now: number) => {
    const side = cellSize * (splashReach * 2 + 1);
    const [left, top] = [bucket.x - side / 2, bucket.y - side / 2];
    context.fillStyle = colours.tonal;
    context.fillRect(left, top, side, side);
    context.strokeStyle = colours.accent;
    context.lineWidth = strokes.bold;
    context.lineCap = "butt";
    context.beginPath();
    for (const [x, y, alongX, alongY] of [
        [left, top, 1, 1],
        [left + side, top, -1, 1],
        [left + side, top + side, -1, -1],
        [left, top + side, 1, -1],
    ]) {
        context.moveTo(x + alongX * 3, y + alongY * 38);
        context.lineTo(x + alongX * 3, y + alongY * 3);
        context.lineTo(x + alongX * 38, y + alongY * 3);
    }
    context.stroke();
    drawGlow(context, bucket.x, bucket.y, 84 + 8 * Math.sin(now / 260), colours.accent);
    disc(context, alpha(colours.chrome, 0.4), bucket.x + 5, bucket.y + 24, bucketRadius, 9);
    const [x, lip] = [bucket.x, bucket.y - 11];
    const tin = (colour: string, from: number, to: number) =>
        shape(context, colour, [
            [x + from, lip],
            [x + to, lip],
            [x + to * 0.74, bucket.y + bucketRadius],
            [x + from * 0.74, bucket.y + bucketRadius],
        ]);
    tin(terrain.capShade, -bucketRadius, bucketRadius);
    tin(terrain.cap, -bucketRadius + 5, -8);
    tin(terrain.rock, 9, bucketRadius);
    disc(context, terrain.cap, x, lip, bucketRadius, 13);
    disc(context, colours.accentBlue, x, lip + 1, bucketRadius - 4, 9.5);
    disc(context, colours.accent, x - 5, lip - 1, 11, 3.5);
    // Paint Run Over The Rim, The Handle Hung In Front
    block(context, colours.accentBlue, x - 4, lip + 6, 8, 17, 4);
    line(context, terrain.crag, strokes.thin, [
        [x - bucketRadius + 2, lip + 3],
        [x - 14, lip + 30],
        [x + 14, lip + 30],
        [x + bucketRadius - 2, lip + 3],
    ]);
};

// Dry Paint Soaks In, Wet Paint Stands Glossy On Top
const drawPaint = (context: Paint, grid: string) => {
    const owned = new Int8Array(grid.length);
    const fresh = new Int8Array(grid.length);
    for (let index = 0; index < grid.length; index++) {
        const code = grid.charCodeAt(index);
        owned[index] = code === empty ? -1 : code >= dry ? code - dry : code - wet;
        fresh[index] = code === empty || code >= dry ? -1 : code - wet;
    }
    const owners = runsOf(owned, 11);
    const wetRuns = runsOf(fresh, 11);
    for (const [slot, runs] of owners) {
        context.globalAlpha = 0.66;
        fillRuns(context, runs, lookOf(slot).colour);
    }
    context.globalAlpha = 1;
    for (const [slot, runs] of wetRuns) fillRuns(context, runs, lookOf(slot).colour);

    // Wet Edges Catch The Light Above And Shade Below
    for (const [above, colour] of [
        [true, alpha("#ffffff", 0.42)],
        [false, alpha(colours.chrome, 0.28)],
    ] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (let index = 0; index < fresh.length; index++) {
            if (fresh[index] < 0) continue;
            const [x, y] = [(index % columns) * cellSize, gridTop + Math.floor(index / columns) * cellSize];
            if (fresh[above ? index - columns : index + columns] === fresh[index]) {
                continue;
            }
            const [first, last] = [fresh[index - 1] !== fresh[index], fresh[index + 1] !== fresh[index]];
            context.rect(x + (first ? 9 : 0), above ? y + 4 : y + cellSize - 5, cellSize - (first ? 9 : 0) - (last ? 9 : 0), above ? 4 : 5);
        }
        context.fill();
    }

    // A Gleam Here And There, Its Dot Beside It
    context.fillStyle = alpha("#ffffff", 0.24);
    context.beginPath();
    for (let index = 0; index < fresh.length; index++) {
        if (fresh[index] < 0 || (index * 7) % 11) continue;
        const [x, y] = [(index % columns) * cellSize, gridTop + Math.floor(index / columns) * cellSize];
        context.roundRect(x + 4, y + 15, 20, 6, 3);
        context.roundRect(x + 28, y + 15, 7, 6, 3);
    }
    context.fill();

    // Each Second Cell, And Any Cell Standing Alone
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
    rule: "Paint the most cells, grab the buckets",
    blurb: "Paint the most cells",
    track: "club",
    mouse: "run",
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
        counts: Object.fromEntries(slots.map((slot) => [slot, 0])),
        buckets: [],
        nextBucketAt: goAt + bucketEvery,
    }),

    tick: (game, now, positions, lags, effects) => {
        if (now >= game.nextBucketAt && game.nextBucketAt < game.endsAt && game.slots.length) {
            dropBucket(game);
            game.nextBucketAt += bucketEvery;
        }
        for (const slot of game.slots) {
            const position = positions[slot];
            if (position) for (const index of covered(position, runnerRadius)) paint(game, index, slot, now);
        }
        // Each Bucket To The Nearest Runner Touching It, Never To The Lower Seat
        for (const bucket of [...game.buckets]) {
            let taker: number | null = null;
            let nearest = runnerRadius + bucketRadius;
            for (const slot of game.slots) {
                const position = positions[slot];
                const distance = position ? Math.hypot(position.x - bucket.x, position.y - bucket.y) : Infinity;
                if (distance >= nearest) continue;
                nearest = distance;
                taker = slot;
            }
            if (taker === null) continue;
            splash(game, bucket, taker, now);
            game.buckets = game.buckets.filter((other) => other !== bucket);
            effects.push({ kind: "sound", name: "splash", slot: taker });
        }
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        grid: game.owners.map((owner, index) => (owner < 0 ? "." : String.fromCharCode((now < game.wetUntil[index] ? wet : dry) + owner))).join(""),
        buckets: game.buckets,
        counts: game.counts,
    }),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: [ceiling] }),

    // Runs To Noticed Buckets, Else To Most Unpainted Cells
    bot: (view, { slot, now, at, luck }) => {
        const bucket = view.buckets.find((candidate) => Math.hypot(candidate.x - at.x, candidate.y - at.y) < 400 + luck(`near ${candidate.column} ${candidate.row}`) * 900 && luck(`take ${candidate.column} ${candidate.row}`) < 0.7);
        if (bucket) return { x: bucket.x, y: bucket.y };
        const unpainted = (spot: Point) => {
            const column = Math.floor(spot.x / cellSize);
            const row = Math.floor((spot.y - gridTop) / cellSize);
            const cell = column < 0 || column >= columns || row < 0 || row >= rows ? "?" : view.grid[row * columns + column];
            return cell === "?" || cell.toLowerCase() === String.fromCharCode(97 + slot) ? 0 : 1;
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
        drawLayer(context, "paintGrab", "loft", paintLoft);
        // Hundreds Of Cells, Painted Again Only When One Changes
        drawLayer(context, "paintGrabPaint", view.grid, (layer) => drawPaint(layer, view.grid), false);
        for (const bucket of view.buckets) drawBucket(context, bucket, page.now);
        noteSplashes(view, page.now);
        drawSplashes(context, page.now);
        underfoot(context, page.positions);
        // The Live Share Bar Under The Hud, Rounded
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
            context.globalAlpha = alphas.soft;
            if (share > 28) drawShapeAt(context, look.shape, left + share / 2, top + shareHeight / 2);
            context.globalAlpha = 1;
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
