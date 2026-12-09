import type { Effect, MiniGame, MiniGameState, Point, Rectangle } from "../Contract.ts";
import type { Look } from "../Players.ts";
import { lookOf, trace } from "../Players.ts";
import { runnerRadius } from "../Runner.ts";
import { alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBetweenRounds, ease, fadeFor, revealFor, strokes } from "../Theme.ts";
import { covered } from "./PaintGrab.ts";
import type { Grid } from "./PaintGrab.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Owners Holds A Slot A Cell, -1 For Nobody
export interface LightTrailsGame extends MiniGameState {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point };

    // Where Each Runner Faces At Go, Clockwise Along The Ellipse Of Starts
    headings: BySlot;
    owners: number[];

    // When Each Cell's Owner Last Brushed It
    swept: number[];
    last: { [slot: number]: Point | undefined };

    // Where Each Runner Last Got 20 Px From, And When
    still: { [slot: number]: (Point & { at: number }) | undefined };

    // Each Player's Cells, Marked At Ms After The Round's Go
    trails: { [slot: number]: BySlot };
    out: { [slot: number]: number | undefined };
    cells: BySlot;
    points: BySlot;
    longest: BySlot;
}

export interface LightTrailsView {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point };
    headings: BySlot;
    trails: { [slot: number]: BySlot };
    out: { [slot: number]: number | undefined };
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 20000;

// Always Moving At 480 Px/s, Turning At Most 8 Rad/s: A 60 Px Turn, So A U Turn Lands 120 Px Over
export const speed = 480;
export const turn = 8;

// Another's Fresh Cell Is Forgiven, Your Own Stays Safe Longer, 1 S Without Moving 20 Px Is Out
export const forgiveFor = 100;
export const ownFor = 600;
export const stallFor = 1000;
export const stallReach = 20;

// Its Own Grid: 96 By 46 Cells Of 20 Px, y 80 To 1000, Between The Top Bar And The Score Pills
export const cellSize = 20;
export const columns = 96;
export const rows = 46;
export const gridTop = 80;
const gridBottom = gridTop + rows * cellSize;
export const grid: Grid = { top: gridTop, cell: cellSize, columns, rows };

// The Trail A Brush 20 Px Wide, Laid Every 10 Px Along The Centre's Sweep
export const brush = 10;

// Coming Within 2 Px Of Touching The Rim Is Out
export const rimGap = 2;
const walls: Rectangle[] = [
    { x: 0, y: 0, width: boardWidth, height: gridTop },
    { x: 0, y: gridBottom, width: boardWidth, height: boardHeight - gridBottom },
];

// Starts Evenly On An Ellipse 640 By 300 Round The Middle
const ellipse = { x: boardWidth / 2, y: (gridTop + gridBottom) / 2, across: 640, down: 300 };

// The Result Shows, Then A Count Like The Party's
export const showFor = revealFor;
export const breakFor = showFor + countFrom * 1000;
const trailAlpha = 0.85;
const markSize = 5;

const columnOf = (x: number) => Math.min(columns - 1, Math.max(0, Math.floor(x / cellSize)));
const rowOf = (y: number) => Math.min(rows - 1, Math.max(0, Math.floor((y - gridTop) / cellSize)));

// Every Cell A Centre Sweeps Through, In Order
export const cellsAlong = (from: Point, to: Point): number[] => {
    let column = columnOf(from.x);
    let row = rowOf(from.y);
    const lastColumn = columnOf(to.x);
    const lastRow = rowOf(to.y);
    const cells = [row * columns + column];
    while (column !== lastColumn || row !== lastRow) {
        // Whichever Cell Edge The Line Reaches First
        const acrossAt = column === lastColumn ? Infinity : ((column + (lastColumn > column ? 1 : 0)) * cellSize - from.x) / (to.x - from.x);
        const downAt = row === lastRow ? Infinity : (gridTop + (row + (lastRow > row ? 1 : 0)) * cellSize - from.y) / (to.y - from.y);
        if (acrossAt <= downAt) column += Math.sign(lastColumn - column);
        else row += Math.sign(lastRow - row);
        cells.push(row * columns + column);
    }
    return cells;
};

// Evenly Round The Ellipse, Each Facing Clockwise Along It, So Nobody Starts Toward A Wall Or A Rival
export const startsOf = (slots: readonly number[]) => {
    const starts: { [slot: number]: Point } = {};
    const headings: BySlot = {};
    slots.forEach((slot, place) => {
        const angle = Math.PI + (place * Math.PI * 2) / slots.length;
        starts[slot] = { x: Math.round(ellipse.x + Math.cos(angle) * ellipse.across), y: Math.round(ellipse.y + Math.sin(angle) * ellipse.down) };
        headings[slot] = Math.atan2(Math.cos(angle) * ellipse.down, -Math.sin(angle) * ellipse.across);
    });
    return { starts, headings };
};

// A Fresh Grid And Nobody Out, Every Round
const freshRound = (slots: readonly number[], starts: { [slot: number]: Point }, goAt: number): Pick<LightTrailsGame, "endedAt" | "winner" | "owners" | "swept" | "last" | "still" | "trails" | "out" | "cells"> => ({
    endedAt: null,
    winner: null,
    owners: new Array<number>(columns * rows).fill(-1),
    swept: new Array<number>(columns * rows).fill(0),
    last: { ...starts },
    still: Object.fromEntries(slots.map((slot) => [slot, { ...starts[slot], at: goAt }])),
    trails: Object.fromEntries(slots.map((slot) => [slot, {}])),
    out: {},
    cells: Object.fromEntries(slots.map((slot) => [slot, 0])),
});

// Out: The Rim, 1 S Without Moving 20 Px, Or The Centre Entering Another's Cell Marked 100 Ms Ago Or Your Own Brushed Over 600 Ms Ago
const crashes = (game: LightTrailsGame, slot: number, from: Point, to: Point, now: number) => {
    if (to.x - runnerRadius <= rimGap || to.x + runnerRadius >= boardWidth - rimGap || to.y - runnerRadius <= gridTop + rimGap || to.y + runnerRadius >= gridBottom - rimGap) return true;
    const still = game.still[slot];
    if (!still || Math.hypot(to.x - still.x, to.y - still.y) >= stallReach) game.still[slot] = { x: to.x, y: to.y, at: now };
    else if (now - still.at >= stallFor) return true;
    // The First Cell Is Where It Already Stood
    return cellsAlong(from, to)
        .slice(1)
        .some((cell) => {
            const owner = game.owners[cell];
            if (owner < 0) return false;
            return owner === slot ? now - game.swept[cell] > ownFor : now - game.goAt - game.trails[owner][cell] >= forgiveFor;
        });
};

// The Brush: Every 10 Px Along The Sweep, Each Cell Within 10 Px Takes Your Colour If Free, Your Own Fresh Ones Stay Fresh
const mark = (game: LightTrailsGame, slot: number, from: Point, to: Point, now: number) => {
    const samples = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / brush));
    for (let sample = 0; sample <= samples; sample++) {
        const at = { x: from.x + ((to.x - from.x) * sample) / samples, y: from.y + ((to.y - from.y) * sample) / samples };
        for (const cell of covered(at, brush, grid)) {
            const owner = game.owners[cell];
            if (owner < 0) {
                game.owners[cell] = slot;
                game.swept[cell] = now;
                game.trails[slot][cell] = Math.round(now - game.goAt);
                game.cells[slot] += 1;
            } else if (owner === slot && now - game.swept[cell] <= ownFor) game.swept[cell] = now;
        }
    }
};

const endRound = (game: LightTrailsGame, left: number[], now: number, effects: Effect[]) => {
    game.endedAt = now;
    game.winner = left.length === 1 ? left[0] : null;
    for (const slot of game.slots) game.longest[slot] = Math.max(game.longest[slot], game.cells[slot]);
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = now + breakFor;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

const nextRound = (game: LightTrailsGame, effects: Effect[]) => {
    const goAt = game.endedAt! + breakFor;
    Object.assign(game, { round: game.round + 1, goAt }, freshRound(game.slots, game.starts, goAt));
    // Back On Their Spots, Facing Their Way Again, Frozen Until Go
    for (const slot of game.slots) effects.push({ slot, kind: "snap", x: game.starts[slot].x, y: game.starts[slot].y });
    effects.push({ kind: "note", text: `Started Round ${game.round}` });
};

const drawCells = (context: CanvasRenderingContext2D, look: Look, cells: readonly number[], alpha: number) => {
    if (!cells.length) return;
    context.globalAlpha = alpha * trailAlpha;
    context.fillStyle = look.colour;
    context.beginPath();
    for (const cell of cells) context.rect((cell % columns) * cellSize, gridTop + Math.floor(cell / columns) * cellSize, cellSize, cellSize);
    context.fill();
    // The Owner's Shape Faint On Every Second Cell Each Way, So A Trail Never Reads By Colour Alone
    context.globalAlpha = alpha * alphas.faded;
    context.fillStyle = colours.chrome;
    context.beginPath();
    for (const cell of cells) {
        const column = cell % columns;
        const row = Math.floor(cell / columns);
        if (column % 2 === 0 && row % 2 === 0) trace(context, look.shape, (column + 0.5) * cellSize, gridTop + (row + 0.5) * cellSize, markSize);
    }
    context.fill();
    context.globalAlpha = 1;
};

export default {
    id: "lightTrails",
    title: "Light Trails",
    rule: "Never touch a trail or the wall, you cannot stop, outlast the rest",
    blurb: "Leave a trail, outlast the rest",
    track: "chase",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const { starts, headings } = startsOf(slots);
        return {
            slots,
            round: 1,
            goAt,
            starts,
            headings,
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            longest: Object.fromEntries(slots.map((slot) => [slot, 0])),
            ...freshRound(slots, starts, goAt),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Round's Count Starts After The Result
            if (game.round < rounds && now >= game.endedAt + showFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        // Every Runner Judged Against The Grid As The Tick Found It, Then Marked, So Two Who Cross In One Tick Are Judged Alike
        const fallen: number[] = [];
        const moved: { slot: number; from: Point; to: Point }[] = [];
        for (const slot of game.slots) {
            if (game.out[slot] !== undefined) continue;
            // Away Players Are Out At Once, Silently, And Nobody Outlasts Them
            if (game.away?.has(slot)) {
                game.out[slot] = Math.round(now);
                continue;
            }
            const position = positions[slot];
            if (!position) continue;
            const from = game.last[slot] ?? position;
            game.last[slot] = { x: position.x, y: position.y };
            if (crashes(game, slot, from, position, now)) fallen.push(slot);
            else moved.push({ slot, from, to: position });
        }
        for (const move of moved) mark(game, move.slot, move.from, move.to, now);
        for (const slot of fallen) game.out[slot] = Math.round(now);
        if (fallen.length) effects.push({ kind: "sound", name: "out" });
        // Everyone Still In Outlasted Each Rival Who Went Out
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        for (const slot of left) game.points[slot] += fallen.length;
        if (left.length <= 1 || now >= game.goAt + roundFor) endRound(game, left, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakFor : showFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        winner: game.winner,
        starts: game.starts,
        headings: game.headings,
        trails: game.trails,
        out: game.out,
        points: game.points,
    }),

    // Out Runners Show As Ghosts
    marks: (game) => Object.fromEntries(Object.keys(game.out).map((slot) => [slot, { ghost: true }])),

    // Always Moving Once Go Comes, Still Before It And Once The Round Ends
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], walls, speed, steer: { turn, heading: view.headings[slot] ?? 0 }, frozen: now < view.goAt || view.endedAt !== null }),

    draw: (context, view, page) => {
        // The Rim As One Deadly Band, Like The Maze's Walls
        context.globalAlpha = alphas.faded;
        context.strokeStyle = colours.danger;
        context.lineWidth = strokes.bold;
        context.strokeRect(strokes.bold / 2, gridTop + strokes.bold / 2, boardWidth - strokes.bold, rows * cellSize - strokes.bold);
        context.globalAlpha = 1;
        // Settled Cells In One Fill Each, Fresh Ones Fading In
        for (const [key, trail] of Object.entries(view.trails)) {
            const look = lookOf(Number(key));
            const settled: number[] = [];
            for (const [cell, markedAt] of Object.entries(trail)) {
                const shown = ease((page.now - view.goAt - markedAt) / fadeFor);
                if (shown >= 1) settled.push(Number(cell));
                else if (shown > 0) drawCells(context, look, [Number(cell)], shown);
            }
            drawCells(context, look, settled, 1);
        }
        drawBetweenRounds(context, view, page, rounds);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => `${game.points[slot]} Outlasted`,

    award: (game) => ({
        title: "Trailblazer",
        lines: ["Drew the longest line", "Left a mark on the board"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] > 0).map((slot) => ({ slot, value: game.longest[slot], text: countText(game.longest[slot], "Cell") })),
    }),
} satisfies MiniGame<LightTrailsGame, LightTrailsView>;
