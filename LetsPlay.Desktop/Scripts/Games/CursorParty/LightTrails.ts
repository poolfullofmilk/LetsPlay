import type { Effect, MiniGame, MiniGameState, Point, Rectangle } from "../Contract.ts";
import type { Look } from "../Players.ts";
import { lookOf, trace } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import type { Paint } from "../Scenery.ts";
import { block, disc, line, stars, underfoot, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBetweenRounds, drawGlow, drawLayer, ease, revealFor, strokes } from "../Theme.ts";
import { covered, fillRuns, runsOf } from "./PaintGrab.ts";
import type { Grid, Run } from "./PaintGrab.ts";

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

const skyline = (context: Paint, seed: number, foot: number, tallest: number, colour: string, windows: number) => {
    const random = seeded(seed);
    for (let x = -10; x < boardWidth; ) {
        const [width, height] = [between(random, 34, 92), between(random, tallest * 0.4, tallest)];
        block(context, colour, x, foot - height, width, height + 2, 0);
        // A Mast Or A Smaller Storey On Some Roofs
        if (random() < 0.3) block(context, colour, x + width * 0.45, foot - height - 12, 3, 12, 0);
        else if (random() < 0.5) block(context, colour, x + width * 0.2, foot - height - 7, width * 0.5, 8, 0);
        for (let column = x + 7; column < x + width - 8; column += 11)
            for (let storey = foot - height + 7; storey < foot - 5; storey += 11) if (random() < windows) block(context, alpha(random() < 0.7 ? colours.warning : colours.accent, 0.2 + random() * 0.4), column, storey, 5, 6, 0);
        x += width + between(random, 0, 8);
    }
};

// Lines Of Light Every Four Cells
const lineEvery = cellSize * 4;

// The Arena: A City Behind, A Floor Of Light Lines
const paintArena = (context: Paint) => {
    wash(context, ["#0c0f1c", "#241f3a"], 0, 0, boardWidth, gridTop);
    stars(context, 12, 0, 0, boardWidth, 46, 80);
    skyline(context, 3, gridTop, 66, "#171a2b", 0.16);
    skyline(context, 8, gridTop, 40, "#10121e", 0.4);

    wash(context, ["#131b30", "#101624", "#131b30"], 0, gridTop, boardWidth, rows * cellSize);
    // Each Line Glows Soft Under Its Thin Bright Middle
    for (const [width, strength] of [
        [11, 0.05],
        [5, 0.08],
        [1.5, 0.26],
    ]) {
        context.strokeStyle = alpha(colours.accentBlue, strength);
        context.lineWidth = width;
        context.beginPath();
        for (let x = lineEvery; x < boardWidth; x += lineEvery) {
            context.moveTo(x, gridTop);
            context.lineTo(x, gridBottom);
        }
        for (let y = gridTop + lineEvery; y < gridBottom; y += lineEvery) {
            context.moveTo(0, y);
            context.lineTo(boardWidth, y);
        }
        context.stroke();
    }
    for (let x = lineEvery; x < boardWidth; x += lineEvery) for (let y = gridTop + lineEvery; y < gridBottom; y += lineEvery) disc(context, alpha(colours.accent, 0.3), x, y, 2);

    wash(context, ["#10121e", "#0b0d16"], 0, gridBottom, boardWidth, boardHeight - gridBottom);
    skyline(context, 21, boardHeight, 62, "#1a1e30", 0.3);
    vignette(context, 0.3);

    // The Deadly Rim, One Red Tube Along The Floor's Edge
    for (const [width, strength] of [
        [34, 0.07],
        [20, 0.12],
        [strokes.bold, 1],
    ]) {
        context.strokeStyle = alpha(colours.danger, strength);
        context.lineWidth = width;
        context.strokeRect(strokes.bold / 2, gridTop + strokes.bold / 2, boardWidth - strokes.bold, rows * cellSize - strokes.bold);
    }
    context.strokeStyle = alpha("#ffffff", alphas.faded);
    context.lineWidth = strokes.hair;
    context.strokeRect(strokes.bold / 2, gridTop + strokes.bold / 2, boardWidth - strokes.bold, rows * cellSize - strokes.bold);
};

// Sparks Run Along The Lines, Cars Fly Over The City
const drawCity = (context: Paint, now: number) => {
    context.strokeStyle = alpha(colours.accent, alphas.faded);
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.beginPath();
    for (let spark = 0; spark < 14; spark++) {
        const down = spark % 3 === 0;
        const length = down ? rows * cellSize : boardWidth;
        const along = ((now / (7 + (spark % 5)) + spark * 431) % (length + 400)) - 100;
        const from = Math.min(length, Math.max(0, spark % 2 ? along : length - along));
        const to = Math.min(length, Math.max(0, from + 34));
        if (from === to) continue;
        const beside = ((spark * 7) % (down ? 23 : 10)) * lineEvery + lineEvery;
        context.moveTo(down ? beside : from, gridTop + (down ? from : beside));
        context.lineTo(down ? beside : to, gridTop + (down ? to : beside));
    }
    context.stroke();
    for (let car = 0; car < 6; car++) {
        const ahead = car % 2 ? 1 : -1;
        const x = (((now / (16 + car * 3)) * ahead + car * 337) % (boardWidth + 80)) + (ahead < 0 ? boardWidth : 0);
        const y = 14 + ((car * 23) % 34);
        disc(context, alpha(colours.warning, 0.8), x, y, 2.5);
        disc(context, alpha(colours.danger, 0.7), x - ahead * 9, y, 2);
    }
};

// Where A Trail Ran: Its Cells' Middle Every 60 Ms
const stepEvery = 60;
const middleOf = (trail: BySlot) => {
    const steps: { x: number; y: number; count: number }[] = [];
    for (const key in trail) {
        const cell = Number(key);
        const step = (steps[Math.floor(trail[cell] / stepEvery)] ??= { x: 0, y: 0, count: 0 });
        step.x += ((cell % columns) + 0.5) * cellSize;
        step.y += gridTop + (Math.floor(cell / columns) + 0.5) * cellSize;
        step.count++;
    }
    const spots = steps.filter(Boolean).map((step) => ({ x: step.x / step.count, y: step.y / step.count }));
    // Evened Out With The Steps Beside It, Never Jittering
    return spots.map((spot, index) => {
        const [before, after] = [spots[index - 1] ?? spot, spots[index + 1] ?? spot];
        return { x: (before.x + spot.x * 2 + after.x) / 4, y: (before.y + spot.y * 2 + after.y) / 4 };
    });
};

// Light Wall Over Its Cells, In Its Owner's Shape
const markEvery = 4;
const drawTrail = (context: Paint, look: Look, runs: readonly Run[], middle: readonly Point[]) => {
    context.strokeStyle = look.colour;
    context.lineJoin = "round";
    fillRuns(context, runs, look.colour, grid);
    for (const [width, strength] of [
        [30, 0.08],
        [16, 0.14],
    ]) {
        context.globalAlpha = strength;
        context.lineWidth = width;
        context.stroke();
    }
    context.globalAlpha = 1;
    context.fill();
    context.lineCap = "round";
    context.beginPath();
    middle.forEach((spot, index) => {
        const next = middle[index + 1] ?? spot;
        if (index) context.quadraticCurveTo(spot.x, spot.y, (spot.x + next.x) / 2, (spot.y + next.y) / 2);
        else context.moveTo(spot.x, spot.y);
    });
    for (const [width, strength] of [
        [13, 0.22],
        [strokes.ring, 0.75],
    ]) {
        context.strokeStyle = alpha("#ffffff", strength);
        context.lineWidth = width;
        context.stroke();
    }
    context.fillStyle = colours.chrome;
    context.beginPath();
    for (let index = 2; index < middle.length; index += markEvery) trace(context, look.shape, middle[index].x, middle[index].y, 8);
    context.fill();
};

// Sparks Where A Runner Went Out, At Its Trail's End
const burstFor = 700;
const drawBurst = (context: Paint, colour: string, spot: Point | undefined, age: number) => {
    if (!spot || age < 0 || age >= burstFor) return;
    const share = age / burstFor;
    context.globalAlpha = 1 - share;
    drawGlow(context, spot.x, spot.y, 150, colour);
    for (let spark = 0; spark < 14; spark++) {
        const angle = spark * 2.4;
        const reach = (46 + (spark % 4) * 22) * ease(share);
        line(context, spark % 3 ? colour : "#ffffff", strokes.ring * (1 - share), [
            [spot.x + Math.cos(angle) * reach * 0.6, spot.y + Math.sin(angle) * reach * 0.6],
            [spot.x + Math.cos(angle) * (reach + 12), spot.y + Math.sin(angle) * (reach + 12)],
        ]);
    }
    context.globalAlpha = 1;
};

export default {
    id: "lightTrails",
    title: "Light Trails",
    rule: "Never touch a trail or the wall, you cannot stop, outlast the rest",
    blurb: "Leave a trail, outlast the rest",
    track: "arcade",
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

    // Steers Toward The Longest Clear Way Ahead, Rarely Dozing Off
    bot: (view, { slot, now, at, positions, luck }) => {
        if (now < view.goAt || view.endedAt !== null || view.out[slot] !== undefined || luck(`doze ${Math.floor(now / 700)}`) < 0.04) return null;
        const from = positions[slot]?.from ?? at;
        const heading = Math.hypot(at.x - from.x, at.y - from.y) > 0.5 ? Math.atan2(at.y - from.y, at.x - from.x) : (view.headings[slot] ?? 0);
        const free = (spot: Point) => spot.x > runnerRadius + 8 && spot.x < boardWidth - runnerRadius - 8 && spot.y > gridTop + runnerRadius + 8 && spot.y < gridTop + rows * cellSize - runnerRadius - 8 && !Object.values(view.trails).some((trail) => Math.floor((spot.y - gridTop) / cellSize) * columns + Math.floor(spot.x / cellSize) in trail);
        const ways = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((offset) => {
            let reach = 0;
            while (reach < 320 && free({ x: at.x + Math.cos(heading + offset) * (reach + 40), y: at.y + Math.sin(heading + offset) * (reach + 40) })) reach += 20;
            return { offset, worth: reach - Math.abs(offset) * 40 + luck(`way ${Math.floor(now / 300)} ${offset}`) * 60 };
        });
        const best = ways.reduce((most, way) => (way.worth > most.worth ? way : most));
        return { x: at.x + Math.cos(heading + best.offset) * 200, y: at.y + Math.sin(heading + best.offset) * 200 };
    },

    draw: (context, view, page) => {
        drawLayer(context, "lightTrails", "arena", paintArena);
        drawCity(context, page.now);
        const owners = new Int8Array(columns * rows).fill(-1);
        for (const [key, trail] of Object.entries(view.trails)) for (const cell in trail) owners[Number(cell)] = Number(key);
        const middles = new Map<number, Point[]>();
        for (const [slot, runs] of runsOf(owners, 8, grid)) {
            const middle = middleOf(view.trails[slot]);
            middles.set(slot, middle);
            drawTrail(context, lookOf(slot), runs, middle);
        }
        for (const [key, at] of Object.entries(view.out)) drawBurst(context, lookOf(Number(key)).colour, middles.get(Number(key))?.at(-1), page.now - (at ?? 0));
        underfoot(context, page.positions);
        drawBetweenRounds(context, view, page, rounds);
    },

    outs: (view) => Object.keys(view.out).map(Number),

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
