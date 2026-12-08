import type { MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { lookOf, trace } from "../Players.ts";
import { whole } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { alphas, boardHeight, boardWidth, colours, drawBoxes, edge, gap, hudHeight, radii, strokes } from "../Theme.ts";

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

const drawShapeAt = (context: CanvasRenderingContext2D, shape: Shape, x: number, y: number) => {
    context.fillStyle = colours.chrome;
    context.beginPath();
    trace(context, shape, x, y, 5);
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

// The Cells A Runner Overlaps, Four At Most
const covered = (position: Point) => {
    const cells: number[] = [];
    for (let row = Math.floor((position.y - gridTop - runnerRadius) / cellSize); row <= Math.floor((position.y - gridTop + runnerRadius) / cellSize); row++) {
        for (let column = Math.floor((position.x - runnerRadius) / cellSize); column <= Math.floor((position.x + runnerRadius) / cellSize); column++) {
            if (row < 0 || row >= rows || column < 0 || column >= columns) continue;
            const nearestX = Math.max(column * cellSize, Math.min(position.x, (column + 1) * cellSize));
            const nearestY = Math.max(gridTop + row * cellSize, Math.min(position.y, gridTop + (row + 1) * cellSize));
            if (Math.hypot(position.x - nearestX, position.y - nearestY) < runnerRadius) cells.push(row * columns + column);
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

export default {
    id: "paintGrab",
    title: "Paint Grab",
    rule: "Paint the most cells, grab the buckets",
    blurb: "Paint the most cells",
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
            if (!position) continue;
            for (const index of covered(position)) paint(game, index, slot, now);
            const bucket = game.buckets.find((candidate) => Math.hypot(position.x - candidate.x, position.y - candidate.y) < runnerRadius + bucketRadius);
            if (!bucket) continue;
            splash(game, bucket, slot, now);
            game.buckets = game.buckets.filter((other) => other !== bucket);
            effects.push({ kind: "sound", name: "splash", slot });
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

    draw: (context, view) => {
        // Paint In Three Fills Per Player: Wet, Dry, Then Shapes
        for (const key of Object.keys(view.counts)) {
            const slot = Number(key);
            const look = lookOf(slot);
            for (const [code, alpha] of [
                [wet + slot, 0.85],
                [dry + slot, 0.5],
            ]) {
                context.beginPath();
                for (let index = 0; index < view.grid.length; index++) {
                    if (view.grid.charCodeAt(index) === code) context.rect((index % columns) * cellSize + 1, gridTop + Math.floor(index / columns) * cellSize + 1, cellSize - 2, cellSize - 2);
                }
                context.globalAlpha = alpha;
                context.fillStyle = look.colour;
                context.fill();
            }
            context.beginPath();
            for (let index = 0; index < view.grid.length; index++) {
                const code = view.grid.charCodeAt(index);
                if (code === wet + slot || code === dry + slot) trace(context, look.shape, (index % columns) * cellSize + cellSize / 2, gridTop + Math.floor(index / columns) * cellSize + cellSize / 2, 6);
            }
            context.globalAlpha = alphas.faded;
            context.fillStyle = colours.chrome;
            context.fill();
            context.globalAlpha = 1;
        }
        // Buckets Over Their Light Blue Splash Area
        for (const bucket of view.buckets) {
            context.fillStyle = colours.tonal;
            context.beginPath();
            context.roundRect((bucket.column - splashReach) * cellSize, gridTop + (bucket.row - splashReach) * cellSize, cellSize * (splashReach * 2 + 1), cellSize * (splashReach * 2 + 1), radii.inner);
            context.fill();
            context.beginPath();
            context.arc(bucket.x, bucket.y, bucketRadius, 0, Math.PI * 2);
            context.fillStyle = colours.text;
            context.fill();
            context.lineWidth = strokes.bold;
            context.strokeStyle = colours.accent;
            context.stroke();
        }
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

    award: () => null,
} satisfies MiniGame<PaintGrabGame, PaintGrabView>;
