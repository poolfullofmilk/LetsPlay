import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Rectangle } from "../Contract.ts";
import type { Look } from "../Players.ts";
import { lookOf, trace } from "../Players.ts";
import { boardHeight, boardWidth, colours, countFrom, drawCount, drawNotice, ease, fadeFor, goFor, hudHeight } from "../Theme.ts";
import { cellSize, columns } from "./PaintGrab.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Owners Holds A Slot A Cell, -1 For Nobody
export interface LightTrailsGame extends MiniGameState {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point };
    owners: number[];

    // When Each Cell's Owner Last Swept It
    swept: number[];
    last: { [slot: number]: Point | undefined };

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
    trails: { [slot: number]: BySlot };
    out: { [slot: number]: number | undefined };
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 20000;
export const lastBonus = 20;

// Another's Fresh Cell Is Forgiven, Your Own Stays Safe Longer
export const forgiveFor = 150;
export const ownFor = 600;

// Paint Grab's Cells, Rows Between The Hud And Score Pills
export const rows = Math.floor((boardHeight - hudHeight * 2) / cellSize);
export const gridTop = (boardHeight - rows * cellSize) / 2;
const gridBottom = gridTop + rows * cellSize;
const walls: Rectangle[] = [
    { x: 0, y: 0, width: boardWidth, height: gridTop },
    { x: 0, y: gridBottom, width: boardWidth, height: boardHeight - gridBottom },
];

// The Result Shows, Then A Count Like The Party's
export const showFor = 1500;
export const breakFor = showFor + countFrom * 1000;
const trailAlpha = 0.85;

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

// A Fresh Grid And Nobody Out, Every Round
const freshRound = (slots: readonly number[], starts: { [slot: number]: Point }): Pick<LightTrailsGame, "endedAt" | "winner" | "owners" | "swept" | "last" | "trails" | "out" | "cells"> => ({
    endedAt: null,
    winner: null,
    owners: new Array<number>(columns * rows).fill(-1),
    swept: new Array<number>(columns * rows).fill(0),
    last: { ...starts },
    trails: Object.fromEntries(slots.map((slot) => [slot, {}])),
    out: {},
    cells: Object.fromEntries(slots.map((slot) => [slot, 0])),
});

// Out For The Round, A Ghost That Marks Nothing
const knockOut = (game: LightTrailsGame, slot: number, now: number, effects: Effect[]) => {
    game.out[slot] = Math.round(now);
    effects.push({ kind: "sound", name: "out" });
};

const sweepTrail = (game: LightTrailsGame, slot: number, position: Point, now: number, effects: Effect[]) => {
    const path = cellsAlong(game.last[slot] ?? position, position);
    game.last[slot] = { x: position.x, y: position.y };
    for (const [step, cell] of path.entries()) {
        const owner = game.owners[cell];
        // The First Cell Is Where It Already Stood
        const entered = step > 0;
        if (owner < 0) {
            game.owners[cell] = slot;
            game.swept[cell] = now;
            game.trails[slot][cell] = Math.round(now - game.goAt);
            game.cells[slot] += 1;
            game.points[slot] += 1;
        } else if (owner === slot) {
            // Your Own Trail Stays Safe For 600 Ms
            if (entered && now - game.swept[cell] > ownFor) return knockOut(game, slot, now, effects);
            game.swept[cell] = now;
        } else if (entered && now - game.goAt - game.trails[owner][cell] >= forgiveFor) {
            // Another's Trail Ends It, Unless Crossed Together
            return knockOut(game, slot, now, effects);
        }
    }
};

const endRound = (game: LightTrailsGame, left: number[], now: number, effects: Effect[]) => {
    game.endedAt = now;
    // The Last One Standing Takes The Bonus
    game.winner = left.length === 1 ? left[0] : null;
    if (game.winner !== null) game.points[game.winner] += lastBonus;
    for (const slot of game.slots) game.longest[slot] = Math.max(game.longest[slot], game.cells[slot]);
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = now + breakFor;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

const nextRound = (game: LightTrailsGame, effects: Effect[]) => {
    Object.assign(game, { round: game.round + 1, goAt: game.endedAt! + breakFor }, freshRound(game.slots, game.starts));
    // Back On Their Spots, Frozen Until Go
    for (const slot of game.slots) effects.push({ slot, kind: "snap", x: game.starts[slot].x, y: game.starts[slot].y });
    effects.push({ kind: "note", text: `Started Round ${game.round}` });
};

const drawCells = (context: CanvasRenderingContext2D, look: Look, cells: readonly number[], alpha: number) => {
    if (!cells.length) return;
    context.globalAlpha = alpha * trailAlpha;
    context.fillStyle = look.colour;
    context.beginPath();
    for (const cell of cells) context.rect((cell % columns) * cellSize + 1, gridTop + Math.floor(cell / columns) * cellSize + 1, cellSize - 2, cellSize - 2);
    context.fill();
    context.globalAlpha = alpha * 0.35;
    context.fillStyle = colours.chrome;
    context.beginPath();
    for (const cell of cells) trace(context, look.shape, ((cell % columns) + 0.5) * cellSize, gridTop + (Math.floor(cell / columns) + 0.5) * cellSize, 6);
    context.fill();
    context.globalAlpha = 1;
};

// One Line: The Result, The Next Round Or Out
const noticeOf = (view: LightTrailsView, page: DrawPage) => {
    const you = page.you ?? -1;
    const out = view.out[you];
    if (view.points[you] === undefined) return null;
    if (view.endedAt !== null) {
        const name = page.players?.find((player) => player.slot === view.winner)?.name;
        return { text: name ? `${name} wins round ${view.round}` : `Round ${view.round} is over`, since: view.endedAt, soft: false };
    }
    if (view.round > 1 && page.now < view.goAt) return { text: `Round ${view.round} of ${rounds}`, since: view.goAt - countFrom * 1000, soft: false };
    if (out !== undefined) return { text: "You are out this round", since: out, soft: true };
    return null;
};

export default {
    id: "lightTrails",
    title: "Light Trails",
    rule: "Never cross a trail, yours included, last one left gets +20",
    blurb: "Leave a trail, outlast the rest",

    start: (slots, random, goAt, spots) => ({
        slots,
        round: 1,
        goAt,
        starts: spots,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        longest: Object.fromEntries(slots.map((slot) => [slot, 0])),
        ...freshRound(slots, spots),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Round's Count Starts After The Result
            if (game.round < rounds && now >= game.endedAt + showFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        for (const slot of game.slots) {
            if (game.out[slot] !== undefined) continue;
            // Away Players Are Out At Once, Without A Sound
            if (game.away?.has(slot)) game.out[slot] = Math.round(now);
            else if (positions[slot]) sweepTrail(game, slot, positions[slot], now, effects);
        }
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        if (left.length <= 1 || now >= game.goAt + roundFor) endRound(game, left, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakFor : showFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        winner: game.winner,
        starts: game.starts,
        trails: game.trails,
        out: game.out,
        points: game.points,
    }),

    // Out Runners Show As Ghosts
    marks: (game) => Object.fromEntries(Object.keys(game.out).map((slot) => [slot, { ghost: true }])),

    // Still Before Go And Once The Round Ends
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], walls, frozen: now < view.goAt || view.endedAt !== null }),

    draw: (context, view, page) => {
        // The Ceiling And Floor No Runner Passes
        context.lineWidth = 2;
        context.strokeStyle = colours.lineStrong;
        context.beginPath();
        for (const y of [gridTop, gridBottom]) {
            context.moveTo(0, y);
            context.lineTo(boardWidth, y);
        }
        context.stroke();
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
        const notice = noticeOf(view, page);
        if (notice) {
            context.globalAlpha = ease((page.now - notice.since) / fadeFor);
            drawNotice(context, { text: notice.text, soft: notice.soft });
            context.globalAlpha = 1;
        }
        // 3 2 1 Go, Round 1 Counts With The Party
        const left = view.goAt - page.now;
        if (view.round > 1 && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
        else if (view.round > 1 && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    award: (game) => ({
        title: "Trailblazer",
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] > 0).map((slot) => ({ slot, value: game.longest[slot], text: game.longest[slot] === 1 ? "1 Cell" : `${game.longest[slot]} Cells` })),
    }),
} satisfies MiniGame<LightTrailsGame, LightTrailsView>;
