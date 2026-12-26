import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, BySlot, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { tilesOf } from "../Geometry.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { type Paint, block, disc, line, nightfall, shape, vignette, flood } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, depths, drawBoxes, drawGlow, drawLayer, drawNotice, drawResultCards, drawRound, drawShadowOf, drawText, durationText, ease, edge, fadeFor, gap, hudHeight, markers, pointerSize, pressFor, radii, shownFor, sizes, softLines, strokes, terrain, tileGap, tagHeight } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";
import * as toy from "../Toy/Places/PipeRush.ts";
import { hasToys, layAhead } from "../Toy/Toys.ts";
import { firstAfter, grace, lead, answerFor, answerSlack, clickBehind, zeros, allHidden } from "../Rounds.ts";
import { drawPuff, steam } from "../Toy/Smoke.ts";

export interface Field {
    round: number;
    at: number;
    until: number;
    columns: number;
    rows: number;
    source: number;
    drain: number;
    tiles: string;
}

interface Bench {
    tiles: string;
    heard: number | null;
}

export interface PipeRushGame extends MiniGameState {
    random: Random;
    round: number;
    field: Field | null;
    benches: { [slot: number]: Bench };
    times: BySlot;
    reach: BySlot;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

interface PipeRushView {
    endsAt: number | null;
    round: number;
    field: Field | null;
    times: BySlot;
    reach: BySlot;
    endedAt: number | null;
    points: BySlot;
}

export const plan = [
    { columns: 5, rows: 4, turns: 6, time: 20000 },
    { columns: 6, rows: 4, turns: 8, time: 25000 },
    { columns: 7, rows: 5, turns: 10, time: 30000 },
    { columns: 8, rows: 5, turns: 12, time: 30000 },
];

export const rounds = plan.length;

const runFor = 900;
export const revealFor = 3500;

export const places = 3;

const largestTile = 176;
const boardRoom = { width: 1040, height: boardHeight - hudHeight - gap * 3 - belowRound };
const middle = { x: boardWidth / 2, y: belowRound + gap + boardRoom.height / 2 };
const wellRadius = 40;
const tank = { width: 34, height: 360, gap: 18 };
const sides = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
];
const opens = (mask: number, side: number) => (mask >> side) % 2 === 1;

const turnedOnce = (mask: number) => ((mask << 1) | (mask >> 3)) & 15;
const maskOf = (tiles: string, tile: number) => Number.parseInt(tiles[tile], 16);
export const turned = (tiles: string, tile: number): string => tiles.slice(0, tile) + turnedOnce(maskOf(tiles, tile)).toString(16) + tiles.slice(tile + 1);

type Grid = Pick<Field, "columns" | "rows" | "source" | "drain">;

const nextTo = ({ columns, rows }: Grid, tile: number, side: number) => {
    const [column, row] = [(tile % columns) + sides[side].x, Math.floor(tile / columns) + sides[side].y];
    return column < 0 || row < 0 || column >= columns || row >= rows ? -1 : row * columns + column;
};

export const flowOf = (grid: Grid, tiles: string) => {
    const first = grid.source * grid.columns;
    const last = grid.drain * grid.columns + grid.columns - 1;
    const cameFrom = new Map<number, number>();
    if (opens(maskOf(tiles, first), 3)) cameFrom.set(first, -1);
    for (const tile of cameFrom.keys())
        for (let side = 0; side < 4; side++) {
            const next = opens(maskOf(tiles, tile), side) ? nextTo(grid, tile, side) : -1;
            if (next >= 0 && !cameFrom.has(next) && opens(maskOf(tiles, next), (side + 2) % 4)) cameFrom.set(next, tile);
        }
    return { cameFrom, through: cameFrom.has(last) && opens(maskOf(tiles, last), 1) };
};

const reachOf = (grid: Grid, flow: ReturnType<typeof flowOf>) => (flow.through ? grid.columns + 1 : Math.max(0, ...[...flow.cameFrom.keys()].map((tile) => (tile % grid.columns) + 1)));

interface Step {
    tile: number;
    turns: number;
}

export const wayThrough = (grid: Grid, tiles: string): Step[] => {
    const last = grid.drain * grid.columns + grid.columns - 1;
    const open: { cost: number; tile: number; entry: number; steps: Step[] }[] = [{ cost: 0, tile: grid.source * grid.columns, entry: 3, steps: [] }];
    const seen = new Set<number>();
    while (open.length) {
        const { cost, tile, entry, steps } = open.splice(open.reduce((best, each, index) => (each.cost < open[best].cost ? index : best), 0), 1)[0];
        if (tile < 0) return steps;
        if (seen.has(tile * 4 + entry)) continue;
        seen.add(tile * 4 + entry);
        for (let exit = 0; exit < 4; exit++) {
            if (exit === entry) continue;
            let mask = maskOf(tiles, tile);
            let turns = 0;
            while (turns < 4 && !(opens(mask, entry) && opens(mask, exit))) {
                mask = turnedOnce(mask);
                turns++;
            }
            const next = nextTo(grid, tile, exit);
            const leaves = tile === last && exit === 1;
            if (turns < 4 && (leaves || next >= 0)) open.push({ cost: cost + turns, tile: leaves ? -1 : next, entry: (exit + 2) % 4, steps: [...steps, { tile, turns }] });
        }
    }
    return [];
};

const walkOf = (random: Random, grid: Grid): number[] => {
    const last = grid.drain * grid.columns + grid.columns - 1;
    const seen = new Set<number>();
    const visit = (tile: number): number[] | null => {
        seen.add(tile);
        if (tile === last) return [tile];
        for (const side of shuffle(random, [0, 1, 2, 3])) {
            const next = nextTo(grid, tile, side);
            const rest = next >= 0 && !seen.has(next) ? visit(next) : null;
            if (rest) return [tile, ...rest];
        }
        return null;
    };
    return visit(grid.source * grid.columns) ?? [];
};

export const fieldOf = (random: Random, round: number, at: number): Field => {
    const { columns, rows, turns, time } = plan[round - 1];
    for (;;) {
        const grid = { columns, rows, source: whole(random, 0, rows - 1), drain: whole(random, 0, rows - 1) };
        const walk = walkOf(random, grid);
        if (walk.length < columns + 2 || walk.length > columns + rows + 3) continue;
        let tiles = "";
        for (let tile = 0; tile < columns * rows; tile++) {
            const place = walk.indexOf(tile);
            let mask = pick(random, [3, 3, 5, 5, 7]);
            if (place >= 0) {
                const entry = place ? [0, 1, 2, 3].find((side) => nextTo(grid, tile, side) === walk[place - 1])! : 3;
                const exit = place + 1 < walk.length ? [0, 1, 2, 3].find((side) => nextTo(grid, tile, side) === walk[place + 1])! : 1;
                mask = (1 << entry) | (1 << exit);
            }
            for (let turn = whole(random, 0, 3); turn > 0; turn--) mask = turnedOnce(mask);
            tiles += mask.toString(16);
        }
        const way = wayThrough(grid, tiles);
        const needed = way.reduce((sum, step) => sum + step.turns, 0);
        if (needed >= turns && needed <= turns + 8 && new Set(way.map((step) => step.tile)).size === way.length) return { round, at, until: at + time, ...grid, tiles };
    }
};

export const layoutOf = ({ columns, rows }: Pick<Grid, "columns" | "rows">) => {
    const size = Math.floor(Math.min(largestTile, boardRoom.width / columns, boardRoom.height / rows));
    return { size, left: middle.x - (size * columns) / 2, top: middle.y - (size * rows) / 2 };
};

const tilesIn = (grid: Grid) => {
    const { size, left, top } = layoutOf(grid);
    return tilesOf(left, top, size, grid.columns, grid.rows);
};
export const centreOf = (grid: Grid, tile: number): Point => tilesIn(grid).centreOf(tile);
export const tileAt = (grid: Grid, spot: Point): number => tilesIn(grid).tileAt(spot);

const startRound = (game: PipeRushGame, effects: Effect[]) => {
    game.round += 1;
    const field = fieldOf(game.random, game.round, game.nextAt);
    const start = reachOf(field, flowOf(field, field.tiles));
    Object.assign(game, { field, benches: {}, times: {}, reach: Object.fromEntries(game.slots.map((slot) => [slot, start])), endedAt: null });
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${field.columns} By ${field.rows} Tiles` });
};

const settle = (game: PipeRushGame, now: number, effects: Effect[]) => {
    for (const slot of game.slots) {
        const time = game.times[slot];
        if (time === undefined) continue;
        game.points[slot] += pointsOf(game.times, slot);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
    }
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Finished Round ${game.round}, ${Object.keys(game.times).length} Through` });
};

const isBench = (value: unknown): value is Bench => typeof value === "object" && value !== null && "tiles" in value && typeof value.tiles === "string" && "heard" in value && (value.heard === null || typeof value.heard === "number");
const benchOf = (game: PipeRushGame, slot: number): Bench => game.benches[slot] ?? { tiles: game.field?.tiles ?? "", heard: null };

let taps: { key: string; last: number; list: { tile: number; at: number }[] } = { key: "", last: 0, list: [] };
export const tilesOn = (view: PipeRushView, field: Field, page: DrawPage, spot: Point | undefined): string => {
    const bench = isBench(page.secret) && page.secret.tiles ? page.secret : { tiles: field.tiles, heard: null };
    const key = `${page.you} ${field.at}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    const tiles = taps.list.filter((tap) => tap.at > (bench.heard ?? 0) + answerSlack && page.now - tap.at < answerFor).reduce((sum, tap) => turned(sum, tap.tile), bench.tiles);
    const clicked = page.clickedAt;
    if (clicked === undefined || clicked <= taps.last || clicked < field.at || clicked >= field.until || view.endedAt !== null || flowOf(field, tiles).through) return tiles;
    taps.last = clicked;
    const tile = spot ? tileAt(field, spot) : -1;
    if (tile < 0 || clicked <= (bench.heard ?? 0) + answerSlack) return tiles;
    taps.list.push({ tile, at: clicked });
    return turned(tiles, tile);
};

const shareOf = (role: string, what: number | null, now: number) => ease(shownFor(`pipeRush ${role}`, what, now) / fadeFor);

const levels = new Map<number, { level: number; at: number }>();
const levelOf = (slot: number, wanted: number, now: number) => {
    const last = levels.get(slot);
    const level = last && now >= last.at ? wanted + (last.level - wanted) * Math.exp((last.at - now) / 200) : wanted;
    levels.set(slot, { level, at: now });
    return level;
};

const tracePipe = (context: CanvasRenderingContext2D, mask: number, size: number) => {
    const ends = [0, 1, 2, 3].filter((side) => opens(mask, side));
    const half = size / 2;
    const [first, second] = ends;
    if (ends.length === 2 && second - first !== 2) {
        context.moveTo(sides[first].x * half, sides[first].y * half);
        context.arcTo(0, 0, sides[second].x * half, sides[second].y * half, half);
        return;
    }
    for (const side of ends) {
        context.moveTo(0, 0);
        context.lineTo(sides[side].x * half, sides[side].y * half);
    }
};

const drawPipe = (context: CanvasRenderingContext2D, mask: number, size: number, water: number) => {
    context.lineCap = "butt";
    context.lineJoin = "round";
    const stroke = (width: number, colour: string) => {
        context.beginPath();
        tracePipe(context, mask, size);
        context.lineWidth = size * width;
        context.strokeStyle = colour;
        context.stroke();
    };
    stroke(0.36, terrain.crag);
    context.fillStyle = terrain.rock;
    context.beginPath();
    for (let side = 0; side < 4; side++) {
        if (!opens(mask, side)) continue;
        const [x, y] = [sides[side].x * size * 0.45, sides[side].y * size * 0.45];
        const [width, height] = sides[side].x ? [size * 0.1, size * 0.46] : [size * 0.46, size * 0.1];
        context.roundRect(x - width / 2, y - height / 2, width, height, size * 0.02);
    }
    context.fill();
    stroke(0.2, colours.chrome);
    if (water <= 0) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * water;
    stroke(0.2, colours.accentBlue);
    stroke(0.15, colours.accent);
    context.globalAlpha = base;
};

const drawStream = (context: CanvasRenderingContext2D, field: Field, flow: ReturnType<typeof flowOf>, size: number, now: number, strength: number) => {
    const last = field.drain * field.columns + field.columns - 1;
    const way = [last];
    for (let from = flow.cameFrom.get(last); from !== undefined && from >= 0; from = flow.cameFrom.get(from)) way.unshift(from);
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    context.strokeStyle = colours.text;
    context.lineWidth = size * 0.06;
    context.lineCap = "round";
    way.forEach((tile, place) => {
        const centre = centreOf(field, tile);
        const entry = place ? centreOf(field, way[place - 1]) : { x: centre.x - size, y: centre.y };
        const exit = place + 1 < way.length ? centreOf(field, way[place + 1]) : { x: centre.x + size, y: centre.y };
        const straight = entry.x === exit.x || entry.y === exit.y;
        const length = straight ? size : (Math.PI * size) / 4;
        const seen = size * (hasToys() ? 0.35 : 0.5);
        context.save();
        context.beginPath();
        context.rect(centre.x - seen, centre.y - seen, seen * 2, seen * 2);
        context.clip();
        context.setLineDash([length * 0.14, length * 0.36]);
        context.lineDashOffset = (-now / 900) * length;
        context.beginPath();
        context.moveTo((centre.x + entry.x) / 2, (centre.y + entry.y) / 2);
        if (straight) context.lineTo((centre.x + exit.x) / 2, (centre.y + exit.y) / 2);
        else context.arcTo(centre.x, centre.y, (centre.x + exit.x) / 2, (centre.y + exit.y) / 2, size / 2);
        context.stroke();
        context.restore();
    });
    context.globalAlpha = base;
};

const drawWell = (context: CanvasRenderingContext2D, field: Field, side: -1 | 1, filled: number) => {
    const { size, left } = layoutOf(field);
    const y = centreOf(field, (side < 0 ? field.source : field.drain) * field.columns).y;
    const wall = side < 0 ? left - gap : left + size * field.columns + gap;
    const x = wall + side * (wellRadius + gap * 2);
    if (toy.wellToy(context, side, wall - side * gap, x, y, size, filled)) return;
    const pipe = (width: number, colour: string) => line(context, colour, width, [[x, y], [wall - side * gap, y]], "butt");
    drawShadowOf(context, depths.slight, () => context.arc(x, y, wellRadius, 0, Math.PI * 2));
    pipe(size * 0.36, terrain.crag);
    pipe(size * 0.2, colours.chrome);
    const base = context.globalAlpha;
    context.globalAlpha = base * filled;
    pipe(size * 0.2, colours.accent);
    context.globalAlpha = base;
    disc(context, terrain.crag, x, y, wellRadius);
    disc(context, colours.chrome, x, y, wellRadius - strokes.bold);
    context.globalAlpha = base * filled;
    disc(context, side < 0 ? colours.accent : colours.good, x, y, wellRadius - strokes.bold);
    context.globalAlpha = base * (side < 0 ? 1 : filled);
    context.beginPath();
    if (side < 0) {
        context.moveTo(x, y - 20);
        context.quadraticCurveTo(x + 15, y - 1, x + 13, y + 6);
        context.arc(x, y + 6, 13, 0, Math.PI);
        context.quadraticCurveTo(x - 15, y - 1, x, y - 20);
        context.fillStyle = colours.chrome;
        context.fill();
    } else {
        context.moveTo(x - 14, y + 1);
        context.lineTo(x - 4, y + 11);
        context.lineTo(x + 14, y - 9);
        context.lineWidth = strokes.bold;
        softLines(context);
        context.strokeStyle = colours.chrome;
        context.stroke();
    }
    context.globalAlpha = base;
};

const gauges: readonly (readonly [x: number, y: number, size: number])[] = [[118, 236, 46], [232, 214, 30], [1790, 228, 46], [1672, 250, 30], [1716, 880, 36]];

const gauge = (context: Paint, x: number, y: number, size: number) => {
    block(context, terrain.crag, x - size * 0.18, y + size * 0.7, size * 0.36, size, 2);
    disc(context, terrain.shadow, x + 4, y + 7, size * 1.06);
    disc(context, terrain.gold, x, y, size);
    disc(context, terrain.lane, x + 1.5, y + 1.5, size * 0.92);
    disc(context, terrain.plaster, x, y, size * 0.8);
    for (let mark = 0; mark < 9; mark++) {
        const turn = Math.PI * (0.75 + (mark * 1.5) / 8);
        line(context, mark > 6 ? terrain.tile : terrain.timber, mark > 6 ? 4 : 2.5, [[x + Math.cos(turn) * size * 0.56, y + Math.sin(turn) * size * 0.56], [x + Math.cos(turn) * size * 0.7, y + Math.sin(turn) * size * 0.7]]);
    }
};

const wallPipe = (context: Paint, colour: string, width: number, corners: readonly Point[]) => {
    const trace = (drop: number) => {
        context.beginPath();
        context.moveTo(corners[0].x, corners[0].y + drop);
        for (const [index, corner] of corners.slice(1).entries()) {
            const next = corners[index + 2];
            if (next) context.arcTo(corner.x, corner.y + drop, next.x, next.y + drop, width * 1.1);
            else context.lineTo(corner.x, corner.y + drop);
        }
    };
    context.lineCap = "butt";
    for (const [shade, share, drop] of [[terrain.crag, 1.08, 0], [colour, 1, 0], [terrain.shadow, 0.4, width * 0.28], [alpha(terrain.cap, 0.22), 0.16, width * -0.26]] as const) {
        trace(drop);
        context.lineWidth = width * share;
        context.strokeStyle = shade;
        context.stroke();
    }
    for (const [index, from] of corners.slice(0, -1).entries()) {
        const to = corners[index + 1];
        const flat = from.y === to.y;
        const [x, y] = [(from.x + to.x) / 2, (from.y + to.y) / 2];
        block(context, terrain.cliff, x - (flat ? 8 : width * 0.66), y - (flat ? width * 0.66 : 8), flat ? 16 : width * 1.32, flat ? width * 1.32 : 16, 3);
    }
};

const valve = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 4, y + 7, size * 1.05);
    for (const [colour, radius] of [[terrain.tile, size], [terrain.shadow, size * 0.78]] as const) disc(context, colour, x, y, radius);
    disc(context, terrain.shade, x, y, size * 0.74);
    for (let spoke = 0; spoke < 5; spoke++) line(context, terrain.tile, size * 0.17, [[x, y], [x + Math.cos(spoke * 1.257 - 0.4) * size * 0.84, y + Math.sin(spoke * 1.257 - 0.4) * size * 0.84]]);
    disc(context, terrain.gold, x, y, size * 0.22);
};

const boiler = (context: Paint, x: number, y: number) => {
    block(context, terrain.cliff, x - 128, y - 176, 256, 270, 64);
    context.save();
    context.clip();
    for (const [colour, from, wide] of [[terrain.pack, -104, 62], [alpha(terrain.drift, alphas.faded), -90, 20], [terrain.shadow, 56, 80], [terrain.shadow, 92, 40]] as const) block(context, colour, x + from, y - 180, wide, 280, 0);
    context.restore();
    for (const band of [-116, 34]) {
        block(context, terrain.crag, x - 132, y + band, 264, 14, 3);
        for (let rivet = 0; rivet < 11; rivet++) disc(context, terrain.drift, x - 120 + rivet * 24, y + band + 7, 3.5);
    }
    block(context, terrain.shade, x - 62, y - 84, 124, 100, 14);
    for (let slot = 0; slot < 4; slot++) block(context, terrain.lava, x - 44, y - 66 + slot * 18, 88, 9, 4);
    for (const hinge of [-74, -4]) block(context, terrain.drift, x - 72, y + hinge, 18, 10, 3);
    disc(context, terrain.gold, x + 50, y - 34, 7);
};

const cageLamp = (context: Paint, x: number, y: number) => {
    block(context, colours.chrome, x - 16, y - 34, 32, 14, 4);
    drawGlow(context, x, y, 210, colours.warning);
    disc(context, colours.warning, x, y, 15, 21);
    disc(context, terrain.cap, x, y - 2, 7, 11);
    for (const bar of [-12, 0, 12]) line(context, colours.chrome, 3, [[x + bar * 0.8, y - 22], [x + bar * 1.6, y], [x + bar * 0.8, y + 24]]);
    for (const ring of [-6, 12]) line(context, colours.chrome, 3, [[x - 17, y + ring], [x + 17, y + ring]]);
};

const paintRoom = (context: Paint) => {
    const random = seeded(113);
    flood(context, terrain.timber);
    for (let row = 0; row < 34; row++) for (let x = (row % 2) * -36; x < boardWidth; x += 72) block(context, alpha(random() < 0.72 ? terrain.tile : random() < 0.5 ? terrain.lane : terrain.trunk, between(random, 0.45, 0.8)), x + 2, row * 32 + 2, 68, 28, 3);
    for (let stain = 0; stain < 26; stain++) {
        const [x, y, tall] = [random() * boardWidth, random() * 700, between(random, 90, 320)];
        shape(context, alpha(colours.chrome, 0.1), [[x, y], [x + between(random, 16, 60), y], [x + between(random, 10, 40), y + tall], [x + 6, y + tall * 0.8]]);
    }
    block(context, terrain.cliff, 0, 1000, boardWidth, 90, 0);
    block(context, terrain.crag, 0, 1000, boardWidth, 8, 0);
    nightfall(context, 0.2, 0.46);
    wallPipe(context, terrain.slate, 44, [{ x: 28, y: -20 }, { x: 28, y: 1080 }]);
    wallPipe(context, terrain.lane, 30, [{ x: 28, y: 110 }, { x: 560, y: 110 }, { x: 560, y: -20 }]);
    wallPipe(context, terrain.lane, 30, [{ x: 1360, y: -20 }, { x: 1360, y: 110 }, { x: 1892, y: 110 }, { x: 1892, y: 1080 }]);
    wallPipe(context, terrain.slate, 22, [{ x: 1892, y: 850 }, { x: 1600, y: 850 }, { x: 1600, y: 1080 }]);
    boiler(context, 188, 966);
    for (const [x, y, size] of gauges) gauge(context, x, y, size);
    valve(context, 420, 110, 34);
    valve(context, 1500, 110, 34);
    valve(context, 1808, 880, 44);
    cageLamp(context, 330, 188);
    cageLamp(context, 1580, 188);
    vignette(context, 0.4);
};

const drawRoom = (context: Paint, now: number) => {
    if (toy.roomLayer(context)) {
        toy.fishToys(context, now, (x, y, strength) => drawGlow(context, x, y, 52 * strength, "#bfffe6"));
        toy.pointerToys(context, now);
        toy.lampToys(context, now, (x, y, reach) => drawGlow(context, x, y, reach, "#ffbf66"));
        toy.motorToys(context, now);
        toy.leakToy(context, now);
        toy.sleeperToy(context, now);
        return;
    }
    drawLayer(context, "pipeRushRoom", "room", paintRoom, 2.1);
    for (const [index, [x, y, size]] of gauges.entries()) {
        const turn = Math.PI * (1.2 + 0.28 * Math.sin(now / 2700 + index * 2) + 0.025 * Math.sin(now / 70 + index));
        line(context, terrain.shade, size * 0.08, [[x - Math.cos(turn) * size * 0.2, y - Math.sin(turn) * size * 0.2], [x + Math.cos(turn) * size * 0.62, y + Math.sin(turn) * size * 0.62]]);
        disc(context, terrain.shade, x, y, size * 0.1);
    }
    drawGlow(context, 188, 922, 150 + 14 * Math.sin(now / 110) + 9 * Math.sin(now / 67), terrain.lava);
    for (const [x, y, way, late] of [[438, 92, 1, 0], [1482, 92, -1, 2900], [1764, 856, -1, 1500]]) {
        const age = ((now + late) % 5800) / 1900;
        if (age >= 1) continue;
        for (let puff = 0; puff < 6; puff++) {
            const share = age * 1.5 - puff * 0.09;
            if (share <= 0 || share >= 1) continue;
            const [atX, atY] = [x + way * ease(share) * 120, y - share * 46 + Math.sin(puff * 2.4) * 8 * share];
            if (hasToys()) {
                context.globalAlpha = 0.75 * Math.min(1, share * 6) * (1 - share);
                drawPuff(context, steam, puff, atX, atY, 9 + share * 38, share * way);
                context.globalAlpha = 1;
            } else disc(context, alpha(terrain.cap, 0.3 * (1 - share)), atX, atY, 6 + share * 24);
        }
    }
};

const inGlass = (context: CanvasRenderingContext2D, isGreen: boolean, left: number, right: number): CanvasGradient => {
    const light = context.createLinearGradient(left, 0, right, 0);
    for (const [at, tone] of (isGreen ? ["#07825c", "#25cf97", "#0bb27d", "#067352"] : ["#2468b4", "#56adf8", "#3a94e6", "#1f5da6"]).entries()) light.addColorStop([0, 0.34, 0.62, 1][at], tone);
    return light;
};

const drawTanks = (context: CanvasRenderingContext2D, view: PipeRushView, now: number) => {
    const slots = Object.keys(view.field ? view.reach : view.points).map(Number);
    const onLeft = Math.ceil(slots.length / 2);
    const steps = (view.field ?? plan[0]).columns + 1;
    const boxes = slots.map((slot, place) => {
        const [spot, count, side] = place < onLeft ? [place, onLeft, 0] : [place - onLeft, slots.length - onLeft, 1];
        const room = layoutOf({ columns: 8, rows: 5 }).left - gap - wellRadius * 2 - gap * 3 - edge;
        const width = count * tank.width + (count - 1) * tank.gap;
        const left = side ? boardWidth - edge - room : edge;
        return { x: left + (room - width) / 2 + spot * (tank.width + tank.gap), y: middle.y - tank.height / 2, width: tank.width, height: tank.height, radius: radii.inner };
    });
    const isToy = boxes.every(({ x, y }) => toy.tankToy(context, false, x + tank.width / 2, y + tank.height / 2));
    if (!isToy) drawBoxes(context, boxes);
    drawBoxes(
        context,
        slots.map((slot, place) => ({ x: boxes[place].x + tank.width / 2 - tagHeight / 2, y: boxes[place].y - gap - markers.small - tagHeight / 2, width: tagHeight, height: tagHeight, radius: radii.pill })),
    );
    drawMarkers(
        context,
        slots.map((slot, place) => ({ slot, x: boxes[place].x + tank.width / 2, y: boxes[place].y - gap - markers.small, size: markers.small })),
    );
    const base = context.globalAlpha;
    slots.forEach((slot, place) => {
        const box = boxes[place];
        const through = slot in view.times;
        const inset = strokes.ring;
        const height = (tank.height - inset * 2) / steps;
        const filled = levelOf(slot, height * Math.min(view.reach[slot] ?? 0, steps), now);
        const [left, right, foot] = [box.x + inset, box.x + tank.width - inset, box.y + tank.height - inset];
        const shown = shareOf(`time ${slot}`, through ? 1 : null, now);
        if (filled > 1) {
            const top = foot - filled;
            const sway = 2.5 * Math.sin(now / 330 + slot * 1.7);
            context.beginPath();
            context.moveTo(left, top + sway);
            context.quadraticCurveTo((left + right) / 2, top - sway, right, top - sway);
            context.lineTo(right, foot);
            context.lineTo(left, foot);
            for (const [isGreen, share] of [[false, 1], [true, shown]] as const) {
                context.globalAlpha = base * share;
                context.fillStyle = isToy ? inGlass(context, isGreen, left, right) : isGreen ? colours.good : colours.accent;
                context.fill();
            }
            context.globalAlpha = base;
            if (!isToy) block(context, terrain.shadow, right - 8, top + 3, 8, filled - 3, 0);
            for (let bubble = 0; bubble < 3; bubble++) {
                const rise = (now / 2400 + bubble / 3 + slot * 0.21) % 1;
                disc(context, alpha("#ffffff", alphas.soft * (1 - rise)), left + 6 + ((bubble * 7 + slot * 3) % 13), foot - 4 - rise * Math.max(0, filled - 8), 2.2);
            }
        }
        for (let step = 1; step < steps; step++) block(context, alpha("#ffffff", alphas.tint), left, foot - step * height - 1, step % 2 ? 7 : 11, 2, 0);
        block(context, alpha("#ffffff", alphas.faded), left + 3, box.y + 14, 4, tank.height - 28, 2);
        context.strokeStyle = alpha(terrain.cap, alphas.faded);
        context.lineWidth = strokes.hair;
        context.beginPath();
        context.roundRect(box.x + 1, box.y + 1, tank.width - 2, tank.height - 2, radii.inner);
        context.stroke();
        if (!toy.tankToy(context, true, box.x + tank.width / 2, box.y + tank.height / 2)) for (const y of [box.y - 5, box.y + tank.height - 7]) {
            block(context, terrain.lane, box.x - 4, y, tank.width + 8, 12, 4);
            block(context, terrain.gold, box.x - 4, y, tank.width + 8, 5, 3);
        }
        context.globalAlpha = base * shown;
        const points = through ? pointsOf(view.times, slot) : 0;
        if (points && isToy) drawBoxes(context, [{ x: box.x + tank.width / 2 - 21, y: box.y + tank.height + gap * 1.5 - tagHeight / 2 + 2, width: 42, height: tagHeight - 6, radius: radii.pill }]);
        if (points) drawText(context, `+${points}`, box.x + tank.width / 2, box.y + tank.height + gap * 1.5, { size: sizes.label, weight: 700, colour: colours.good, align: "center" });
        context.globalAlpha = base;
    });
};

const trayOf = (round: number): toy.Tray => ({ round, ...plan[round - 1], ...layoutOf(plan[round - 1]) });

const drawBench = (context: CanvasRenderingContext2D, field: Field, tiles: string, hovered: number, now: number) => {
    const { size, left, top } = layoutOf(field);
    const base = context.globalAlpha;
    context.globalAlpha = 1;
    const isLaid = toy.trayLayer(context, trayOf(field.round));
    context.globalAlpha = base;
    if (!isLaid) drawLayer(context, "pipeRush", `${field.at}`, (layer) => {
        const plate = { x: left - gap, y: top - gap, width: size * field.columns + gap * 2, height: size * field.rows + gap * 2, radius: radii.panel };
        drawBoxes(layer, [plate], { fill: terrain.cliff, depth: depths.panel });
        block(layer, alpha(terrain.cap, alphas.tint), plate.x + 6, plate.y + 2, plate.width - 12, 3, 1);
        block(layer, colours.chrome, left - 3, top - 3, size * field.columns + 6, size * field.rows + 6, radii.small);
        for (let column = 0; column <= field.columns; column++) for (const y of [plate.y + gap / 2, plate.y + plate.height - gap / 2]) disc(layer, terrain.drift, left + (size * field.columns * column) / field.columns, y, 4);
        for (let row = 1; row < field.rows; row++) for (const x of [plate.x + gap / 2, plate.x + plate.width - gap / 2]) disc(layer, terrain.drift, x, top + size * row, 4);
        layer.fillStyle = colours.surface;
        layer.beginPath();
        for (let tile = 0; tile < tiles.length; tile++) {
            const centre = centreOf(field, tile);
            layer.roundRect(centre.x - size / 2 + tileGap / 4, centre.y - size / 2 + tileGap / 4, size - tileGap / 2, size - tileGap / 2, radii.small);
        }
        layer.fill();
    }, 2.5);
    const flow = flowOf(field, tiles);
    const wet = new Map<number, number>();
    for (const [tile, from] of flow.cameFrom) wet.set(tile, shareOf(`wet ${tile}`, from < 0 || (wet.get(from) ?? 0) > 0.5 ? field.at : null, now));
    for (let tile = 0; tile < tiles.length; tile++) if (!wet.has(tile)) shareOf(`wet ${tile}`, null, now);
    const hover = ease(shownFor("pipeRush hover", hovered >= 0 ? hovered : null, now) / pressFor);
    for (let tile = 0; tile < tiles.length; tile++) {
        const centre = centreOf(field, tile);
        context.save();
        context.translate(centre.x, centre.y);
        if (tile === hovered) {
            context.globalAlpha = base * hover;
            if (isLaid) disc(context, alpha("#bfe8c8", alphas.faded), 0, 0, size * 0.474);
            else drawBoxes(context, [{ x: -size / 2 + tileGap / 4, y: -size / 2 + tileGap / 4, width: size - tileGap / 2, height: size - tileGap / 2, radius: radii.small }], { fill: colours.tonal, depth: null });
            context.globalAlpha = base;
        }
        const swing = taps.list.filter((tap) => tap.tile === tile).reduce((sum, tap) => sum + 1 - ease((now - tap.at - clickBehind) / pressFor), 0);
        context.rotate((-swing * Math.PI) / 2);
        if (!toy.pipeToy(context, maskOf(tiles, tile), size, wet.get(tile) ?? 0)) drawPipe(context, maskOf(tiles, tile), size, wet.get(tile) ?? 0);
        context.restore();
    }
    const last = field.drain * field.columns + field.columns - 1;
    const through = shareOf("through", flow.through && (wet.get(last) ?? 0) > 0.5 ? field.at : null, now);
    if (through > 0) drawStream(context, field, flow, size, now, through);
    drawWell(context, field, -1, 1);
    drawWell(context, field, 1, through);
};

const ways = new WeakMap<Field, Step[]>();

export default {
    id: "pipeRush",
    title: "Pipe Rush",
    rules: ["Lead the water across", "Click a pipe to turn it", "The first three score"],
    blurb: "Turn the pipes to let water run",
    track: "clockwork",
    mouse: "point",
    air: "steam",
    noticeTop: belowRound,
    luckySpots: () => [[190, 860], [1730, 860], [175, 236], [1745, 236]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        field: null,
        benches: {},
        times: {},
        reach: {},
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: zeros(slots),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        const third = Object.values(game.times).sort((first, second) => first - second)[places - 1] ?? Infinity;
        const everyone = now >= field.at && game.slots.every((slot) => game.away?.has(slot) || slot in game.times);
        if (everyone || now >= field.at + third + grace || now >= field.until + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || slot in game.times) return;
        const seen = Math.round(now - message.lag);
        const tile = tileAt(field, message);
        if (seen < field.at || seen >= field.until || tile < 0) return;
        const tiles = turned(benchOf(game, slot).tiles, tile);
        game.benches[slot] = { tiles, heard: seen };
        const flow = flowOf(field, tiles);
        game.reach[slot] = reachOf(field, flow);
        if (flow.through) game.times[slot] = seen - field.at;
        effects.push({ kind: "sound", name: flow.through ? "finish" : "tick", slot });
    },

    view: (game) => ({
        endsAt: game.field && game.endedAt === null ? game.field.until : game.nextAt,
        round: game.round,
        field: game.field,
        times: game.times,
        reach: game.reach,
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot): Bench => benchOf(game, slot),

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const { field } = view;
        const bench = page.secret;
        if (!field || view.endedAt !== null || page.slot in view.times || !isBench(bench)) return null;
        const way = ways.get(field) ?? wayThrough(field, field.tiles);
        ways.set(field, way);
        const wrong = way.find(({ tile, turns }) => Array.from({ length: turns }).reduce<number>((mask) => turnedOnce(mask), maskOf(field.tiles, tile)) !== maskOf(bench.tiles, tile));
        if (!wrong) return null;
        const think = page.luck(`${field.round} ${wrong.tile}`);
        const wait = bench.heard === null ? 1500 + 1500 * page.luck(`read ${field.round}`) : tileAt(field, page.at) === wrong.tile ? 200 : 500 + 800 * think + (think > 0.85 ? 900 : 0);
        return page.now < (bench.heard ?? field.at) + wait ? null : { ...centreOf(field, wrong.tile), click: true };
    },

    draw: (context, view, page) => {
        if (view.round < rounds && (!view.round || view.endedAt !== null)) layAhead(`pipeRush ${view.round + 1}`, () => toy.layBench(context, trayOf(view.round + 1)));
        drawRoom(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds, hasToys());
        const { field, endedAt } = view;
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const base = context.globalAlpha;
        const fade = field ? Math.min(ease((page.now - field.at) / fadeFor), endedAt === null || view.round === rounds ? 1 : ease((endedAt + revealFor - lead - page.now) / fadeFor)) : 0;
        const isToy = hasToys();
        if (fade <= 0 && isToy) {
            toy.trayLayer(context, trayOf(field?.round ?? 1));
            drawTanks(context, view, page.now);
        }
        if (field && fade > 0) {
            const cardsAt = endedAt === null ? Infinity : endedAt + runFor;
            const settled = ease((page.now - cardsAt) / fadeFor);
            const tiles = tilesOn(view, field, page, spot);
            const playing = endedAt === null && you !== undefined && !flowOf(field, tiles).through;
            context.globalAlpha = isToy ? fade : fade * (1 - (1 - alphas.faded) * settled);
            drawBench(context, field, tiles, playing && spot ? tileAt(field, spot) : -1, page.now);
            if (isToy && settled > 0) {
                const { size, left, top } = layoutOf(field);
                context.globalAlpha = fade * settled * alphas.soft;
                block(context, "#0b1d1a", left - gap, top - gap, size * field.columns + gap * 2, size * field.rows + gap * 2, radii.panel);
            }
            context.globalAlpha = isToy ? 1 : fade;
            drawTanks(context, view, page.now);
            context.globalAlpha = fade;
            if (settled > 0) {
                const slots = Object.keys(view.times).map(Number).sort((first, second) => view.times[first] - view.times[second]);
                drawResultCards(
                    context,
                    slots.map((slot) => {
                        const points = pointsOf(view.times, slot);
                        return { slot, value: `${durationText(view.times[slot])}${points ? ` +${points}` : ""}`, scored: points > 0, since: cardsAt };
                    }),
                    page,
                );
                context.globalAlpha = fade * settled;
                if (!slots.length) drawNotice(context, { text: "Nobody got the water across", soft: true, top: cardsTop });
            }
        }
        context.globalAlpha = base;
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Master Plumber",
        lines: ["The water barely had to wait", "Knew every bend by heart"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: durationText(fastest) }];
        }),
    }),
} satisfies MiniGame<PipeRushGame, PipeRushView>;
