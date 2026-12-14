import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { type Paint, block, disc, line, nightfall, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, depths, drawBoxes, drawGlow, drawLayer, drawNotice, drawResultCards, drawRound, drawShadowOf, drawText, durationText, ease, edge, fadeFor, gap, hudHeight, markers, pointerSize, pressFor, radii, shownFor, sizes, strokes, terrain, tileGap } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";

// A Tile's Open Sides Add Up To A Hex Digit
export interface Field {
    round: number;
    at: number;
    until: number;
    columns: number;
    rows: number;

    // The Rows Where Water Comes In And Goes Out
    source: number;
    drain: number;
    tiles: string;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// A Player's Own Board And Last Click
export interface Bench {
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
    fastest: { [slot: number]: number | undefined };
}

export interface PipeRushView {
    endsAt: number | null;
    round: number;
    field: Field | null;

    // Time Of Each Finish, Columns Everyone's Water Crossed
    times: BySlot;
    reach: BySlot;
    endedAt: number | null;
    points: BySlot;
}

// Each Round's Size, Fewest Turns And Time
export const plan = [
    { columns: 5, rows: 4, turns: 6, time: 20000 },
    { columns: 6, rows: 4, turns: 8, time: 25000 },
    { columns: 7, rows: 5, turns: 10, time: 30000 },
    { columns: 8, rows: 5, turns: 12, time: 30000 },
];

export const rounds = plan.length;

// The Last Water Runs A Moment Before The Cards Show
export const runFor = 900;
export const revealFor = 3500;

// Boards Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const grace = 150;

// The First Board Waits Until The Go Has Gone
export const firstAfter = 600;
export const places = 3;

// A Click The Host Never Answers Is Forgotten
const answerFor = 600;

// The Page's Clock And The Host's Differ By Less
const answerSlack = 40;

// The Board In The Middle, Tanks At The Sides
const largestTile = 176;
const boardRoom = { width: 1040, height: boardHeight - hudHeight - gap * 3 - belowRound };
const middle = { x: boardWidth / 2, y: belowRound + gap + boardRoom.height / 2 };
const wellRadius = 40;
const tank = { width: 34, height: 360, gap: 18 };
const pointer: Control = { mode: "point" };

// Up Is 1, Right 2, Down 4, Left 8
const sides = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
];
const opens = (mask: number, side: number) => (mask >> side) % 2 === 1;

// A Quarter Clockwise
const turnedOnce = (mask: number) => ((mask << 1) | (mask >> 3)) & 15;
const maskOf = (tiles: string, tile: number) => Number.parseInt(tiles[tile], 16);
export const turned = (tiles: string, tile: number): string => tiles.slice(0, tile) + turnedOnce(maskOf(tiles, tile)).toString(16) + tiles.slice(tile + 1);

type Grid = Pick<Field, "columns" | "rows" | "source" | "drain">;

// The Tile Next Door, Or None Past The Edge
const nextTo = ({ columns, rows }: Grid, tile: number, side: number) => {
    const [column, row] = [(tile % columns) + sides[side].x, Math.floor(tile / columns) + sides[side].y];
    return column < 0 || row < 0 || column >= columns || row >= rows ? -1 : row * columns + column;
};

// Every Wet Tile, With The One It Came From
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

// A Tile On The Way, How Often To Turn
export interface Step {
    tile: number;
    turns: number;
}

// The Way Through With The Fewest Turns, Cheapest First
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

// A Random Walk From Source To Drain, Never Crossing Itself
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

// Built Round A Walk, So It Is Always Solvable
export const fieldOf = (random: Random, round: number, at: number): Field => {
    const { columns, rows, turns, time } = plan[round - 1];
    for (;;) {
        const grid = { columns, rows, source: whole(random, 0, rows - 1), drain: whole(random, 0, rows - 1) };
        const walk = walkOf(random, grid);
        if (walk.length < columns + 2 || walk.length > columns + rows + 3) continue;
        let tiles = "";
        for (let tile = 0; tile < columns * rows; tile++) {
            const place = walk.indexOf(tile);
            // Elbows, Straights And A Few Tees Off The Walk
            let mask = pick(random, [3, 3, 5, 5, 7]);
            if (place >= 0) {
                const entry = place ? [0, 1, 2, 3].find((side) => nextTo(grid, tile, side) === walk[place - 1])! : 3;
                const exit = place + 1 < walk.length ? [0, 1, 2, 3].find((side) => nextTo(grid, tile, side) === walk[place + 1])! : 1;
                mask = (1 << entry) | (1 << exit);
            }
            for (let turn = whole(random, 0, 3); turn > 0; turn--) mask = turnedOnce(mask);
            tiles += mask.toString(16);
        }
        // Solvable As Planned, No Tile Passed Twice
        const way = wayThrough(grid, tiles);
        const needed = way.reduce((sum, step) => sum + step.turns, 0);
        if (needed >= turns && needed <= turns + 8 && new Set(way.map((step) => step.tile)).size === way.length) return { round, at, until: at + time, ...grid, tiles };
    }
};

// The Tiles On The Canvas
export const layoutOf = ({ columns, rows }: Grid) => {
    const size = Math.floor(Math.min(largestTile, boardRoom.width / columns, boardRoom.height / rows));
    return { size, left: middle.x - (size * columns) / 2, top: middle.y - (size * rows) / 2 };
};

export const centreOf = (grid: Grid, tile: number): Point => {
    const { size, left, top } = layoutOf(grid);
    return { x: left + ((tile % grid.columns) + 0.5) * size, y: top + (Math.floor(tile / grid.columns) + 0.5) * size };
};

export const tileAt = (grid: Grid, spot: Point): number => {
    const { size, left, top } = layoutOf(grid);
    const [column, row] = [Math.floor((spot.x - left) / size), Math.floor((spot.y - top) / size)];
    return column < 0 || row < 0 || column >= grid.columns || row >= grid.rows ? -1 : row * grid.columns + column;
};

// Made 150 Ms Before The Board Shows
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
        game.points[slot] = (game.points[slot] ?? 0) + pointsOf(game.times, slot);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
    }
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Finished Round ${game.round}, ${Object.keys(game.times).length} Through` });
};

const isBench = (value: unknown): value is Bench => typeof value === "object" && value !== null && "tiles" in value && typeof value.tiles === "string" && "heard" in value && (value.heard === null || typeof value.heard === "number");
const benchOf = (game: PipeRushGame, slot: number): Bench => game.benches[slot] ?? { tiles: game.field?.tiles ?? "", heard: null };

// This Page's Own Clicks, Until The Host Answers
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
    if (tile < 0) return tiles;
    taps.list.push({ tile, at: clicked });
    return turned(tiles, tile);
};

// Fades In While It Holds, Gone At Once
const shareOf = (role: string, on: boolean, now: number) => ease(shownFor(`pipeRush ${role}`, on ? 1 : null, now) / fadeFor);

// A Pipe's Middle Line, A Bend As A Quarter Round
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
    // A Collar At Every Open End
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

// Light Runs Along The Finished Way, Two Dashes A Tile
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
        context.setLineDash([length * 0.14, length * 0.36]);
        context.lineDashOffset = (-now / 900) * length;
        context.beginPath();
        context.moveTo((centre.x + entry.x) / 2, (centre.y + entry.y) / 2);
        if (straight) context.lineTo((centre.x + exit.x) / 2, (centre.y + exit.y) / 2);
        else context.arcTo(centre.x, centre.y, (centre.x + exit.x) / 2, (centre.y + exit.y) / 2, size / 2);
        context.stroke();
    });
    context.setLineDash([]);
    context.globalAlpha = base;
};

// Where Water Comes In And Goes Out
const drawWell = (context: CanvasRenderingContext2D, field: Field, side: -1 | 1, filled: number) => {
    const { size, left } = layoutOf(field);
    const y = centreOf(field, (side < 0 ? field.source : field.drain) * field.columns).y;
    const wall = side < 0 ? left - gap : left + size * field.columns + gap;
    const x = wall + side * (wellRadius + gap * 2);
    const line = (width: number, colour: string) => {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(wall - side * gap, y);
        context.lineWidth = width;
        context.lineCap = "butt";
        context.strokeStyle = colour;
        context.stroke();
    };
    drawShadowOf(context, depths.slight, () => context.arc(x, y, wellRadius, 0, Math.PI * 2));
    line(size * 0.36, terrain.crag);
    line(size * 0.2, colours.chrome);
    const base = context.globalAlpha;
    context.globalAlpha = base * filled;
    line(size * 0.2, colours.accent);
    context.globalAlpha = base;
    const disc = (radius: number, colour: string) => {
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = colour;
        context.fill();
    };
    disc(wellRadius, terrain.crag);
    disc(wellRadius - strokes.bold, colours.chrome);
    context.globalAlpha = base * filled;
    disc(wellRadius - strokes.bold, side < 0 ? colours.accent : colours.good);
    context.globalAlpha = base * (side < 0 ? 1 : filled);
    // A Drop Where It Starts, A Tick Where It Ends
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
        context.lineCap = "round";
        context.lineJoin = "round";
        context.strokeStyle = colours.chrome;
        context.stroke();
    }
    context.globalAlpha = base;
};

// A Round Gauge, Its Needle Drawn Apart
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

// A Pipe Along The Wall, Held By Straps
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
    for (const [shade, share, drop] of [[terrain.shadow, 1, 9], [terrain.crag, 1.08, 0], [colour, 1, 0], [terrain.shadow, 0.4, width * 0.28], [alpha(terrain.cap, 0.22), 0.16, width * -0.26]] as const) {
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

const valve = (context: Paint, x: number, y: number, size: number, paint: string) => {
    disc(context, terrain.shadow, x + 4, y + 7, size * 1.05);
    for (const [colour, radius] of [[paint, size], [terrain.shadow, size * 0.78]] as const) disc(context, colour, x, y, radius);
    disc(context, terrain.shade, x, y, size * 0.74);
    for (let spoke = 0; spoke < 5; spoke++) line(context, paint, size * 0.17, [[x, y], [x + Math.cos(spoke * 1.257 - 0.4) * size * 0.84, y + Math.sin(spoke * 1.257 - 0.4) * size * 0.84]]);
    disc(context, terrain.gold, x, y, size * 0.22);
};

// The Riveted Boiler, Fire Behind Its Door
const boiler = (context: Paint, x: number, y: number) => {
    block(context, terrain.shadow, x - 120, y - 168, 256, 260, 60);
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

// A Lamp In Its Cage
const cageLamp = (context: Paint, x: number, y: number) => {
    block(context, colours.chrome, x - 16, y - 34, 32, 14, 4);
    drawGlow(context, x, y, 210, colours.warning);
    disc(context, colours.warning, x, y, 15, 21);
    disc(context, terrain.cap, x, y - 2, 7, 11);
    for (const bar of [-12, 0, 12]) line(context, colours.chrome, 3, [[x + bar * 0.8, y - 22], [x + bar * 1.6, y], [x + bar * 0.8, y + 24]]);
    for (const ring of [-6, 12]) line(context, colours.chrome, 3, [[x - 17, y + ring], [x + 17, y + ring]]);
};

// The Boiler Room: Brick, Pipes And Valves, All Dim
const paintRoom = (context: Paint) => {
    const random = seeded(113);
    context.fillStyle = terrain.timber;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let row = 0; row < 34; row++) for (let x = (row % 2) * -36; x < boardWidth; x += 72) block(context, alpha(random() < 0.72 ? terrain.tile : random() < 0.5 ? terrain.lane : terrain.trunk, between(random, 0.45, 0.8)), x + 2, row * 32 + 2, 68, 28, 3);
    // Damp And Soot Down The Wall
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
    valve(context, 420, 110, 34, terrain.tile);
    valve(context, 1500, 110, 34, terrain.tile);
    valve(context, 1808, 880, 44, terrain.tile);
    cageLamp(context, 330, 188);
    cageLamp(context, 1580, 188);
    vignette(context, 0.4);
};

// Needles Tremble, The Fire Flickers, Valves Let Off Steam
const drawRoom = (context: Paint, now: number) => {
    drawLayer(context, "pipeRushRoom", "room", paintRoom);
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
            if (share > 0 && share < 1) disc(context, alpha(terrain.cap, 0.3 * (1 - share)), x + way * ease(share) * 120, y - share * 46 + Math.sin(puff * 2.4) * 8 * share, 6 + share * 24);
        }
    }
};

// A Glass Tank For Everyone, Its Water Green Once Through
const drawTanks = (context: CanvasRenderingContext2D, view: PipeRushView, field: Field, now: number) => {
    const slots = Object.keys(view.reach).map(Number);
    const onLeft = Math.ceil(slots.length / 2);
    const steps = field.columns + 1;
    const boxes = slots.map((slot, place) => {
        const [spot, count, side] = place < onLeft ? [place, onLeft, 0] : [place - onLeft, slots.length - onLeft, 1];
        const room = layoutOf({ ...field, columns: 8, rows: 5 }).left - gap - wellRadius * 2 - gap * 3 - edge;
        const width = count * tank.width + (count - 1) * tank.gap;
        const left = side ? boardWidth - edge - room : edge;
        return { x: left + (room - width) / 2 + spot * (tank.width + tank.gap), y: middle.y - tank.height / 2, width: tank.width, height: tank.height, radius: radii.inner };
    });
    drawBoxes(context, boxes);
    drawBoxes(
        context,
        slots.map((slot, place) => ({ x: boxes[place].x + tank.width / 2 - 19, y: boxes[place].y - gap - markers.small - 19, width: 38, height: 38, radius: radii.pill })),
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
        let filled = 0;
        for (let step = 0; step < steps; step++) filled += height * shareOf(`tank ${slot} ${step}`, (view.reach[slot] ?? 0) > step, now);
        const [left, right, foot] = [box.x + inset, box.x + tank.width - inset, box.y + tank.height - inset];
        if (filled > 0) {
            // Water With A Rocking Top, Bubbles Rising Through It
            const top = foot - filled;
            const sway = 2.5 * Math.sin(now / 330 + slot * 1.7);
            context.fillStyle = through ? colours.good : colours.accent;
            context.beginPath();
            context.moveTo(left, top + sway);
            context.quadraticCurveTo((left + right) / 2, top - sway, right, top - sway);
            context.lineTo(right, foot);
            context.lineTo(left, foot);
            context.fill();
            block(context, terrain.shadow, right - 8, top + 3, 8, filled - 3, 0);
            for (let bubble = 0; bubble < 3; bubble++) {
                const rise = (now / 2400 + bubble / 3 + slot * 0.21) % 1;
                disc(context, alpha("#ffffff", alphas.soft * (1 - rise)), left + 6 + ((bubble * 7 + slot * 3) % 13), foot - 4 - rise * Math.max(0, filled - 8), 2.2);
            }
        }
        // Marks, Light Down The Glass, Brass At Both Ends
        for (let step = 1; step < steps; step++) block(context, alpha("#ffffff", alphas.tint), left, foot - step * height - 1, step % 2 ? 7 : 11, 2, 0);
        block(context, alpha("#ffffff", alphas.faded), left + 3, box.y + 14, 4, tank.height - 28, 2);
        context.strokeStyle = alpha(terrain.cap, alphas.faded);
        context.lineWidth = strokes.hair;
        context.beginPath();
        context.roundRect(box.x + 1, box.y + 1, tank.width - 2, tank.height - 2, radii.inner);
        context.stroke();
        for (const y of [box.y - 5, box.y + tank.height - 7]) {
            block(context, terrain.lane, box.x - 4, y, tank.width + 8, 12, 4);
            block(context, terrain.gold, box.x - 4, y, tank.width + 8, 5, 3);
        }
        const shown = shareOf(`time ${slot}`, through, now);
        context.globalAlpha = base * shown;
        const points = through ? pointsOf(view.times, slot) : 0;
        if (points) drawText(context, `+${points}`, box.x + tank.width / 2, box.y + tank.height + gap * 1.5, { size: sizes.label, weight: 700, colour: colours.good, align: "center" });
        context.globalAlpha = base;
    });
};

const drawBench = (context: CanvasRenderingContext2D, field: Field, tiles: string, hovered: number, now: number) => {
    const { size, left, top } = layoutOf(field);
    const base = context.globalAlpha;
    drawLayer(context, "pipeRush", `${field.at}`, (layer) => {
        // An Iron Plate Bolted To The Wall Holds Every Tile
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
    });
    const flow = flowOf(field, tiles);
    // Water Runs On From Tile To Tile
    const wet = new Map<number, number>();
    for (const [tile, from] of flow.cameFrom) wet.set(tile, shareOf(`wet ${field.at} ${tile}`, from < 0 || (wet.get(from) ?? 0) > 0.5, now));
    for (let tile = 0; tile < tiles.length; tile++) if (!wet.has(tile)) shareOf(`wet ${field.at} ${tile}`, false, now);
    const hover = ease(shownFor("pipeRush hover", hovered >= 0 ? hovered : null, now) / pressFor);
    for (let tile = 0; tile < tiles.length; tile++) {
        const centre = centreOf(field, tile);
        context.save();
        context.translate(centre.x, centre.y);
        if (tile === hovered) {
            context.globalAlpha = base * hover;
            drawBoxes(context, [{ x: -size / 2 + tileGap / 4, y: -size / 2 + tileGap / 4, width: size - tileGap / 2, height: size - tileGap / 2, radius: radii.small }], { fill: colours.tonal, depth: null });
            context.globalAlpha = base;
        }
        // A Turn Swings Round Over 120 Ms
        const swing = taps.list.filter((tap) => tap.tile === tile).reduce((sum, tap) => sum + 1 - ease((now - tap.at - 2000 / 60) / pressFor), 0);
        context.rotate((-swing * Math.PI) / 2);
        drawPipe(context, maskOf(tiles, tile), size, wet.get(tile) ?? 0);
        context.restore();
    }
    const last = field.drain * field.columns + field.columns - 1;
    const through = shareOf(`through ${field.at}`, flow.through && (wet.get(last) ?? 0) > 0.5, now);
    if (through > 0) drawStream(context, field, flow, size, now, through);
    drawWell(context, field, -1, 1);
    drawWell(context, field, 1, through);
};

// The Way A Bot Takes, Worked Out Once A Board
const ways = new WeakMap<Field, Step[]>();

export default {
    id: "pipeRush",
    title: "Pipe Rush",
    rule: "Click the pipes to lead the water across, the first three score",
    blurb: "Turn the pipes, let the water run",
    track: "arcade",
    mouse: "point",
    noticeTop: belowRound,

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
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        // Three Sure Finishes, Everyone Present, Or The Time
        const third = Object.values(game.times).sort((first, second) => first - second)[places - 1] ?? Infinity;
        const everyone = now >= field.at && game.slots.every((slot) => game.away?.has(slot) || slot in game.times);
        if (everyone || now >= field.at + third + grace || now >= field.until + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || slot in game.times) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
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

    // The Shared Start Board, Never Anyone's Own Tiles
    view: (game) => ({
        endsAt: game.field && game.endedAt === null ? game.field.until : game.nextAt,
        round: game.round,
        field: game.field,
        times: game.times,
        reach: game.reach,
        endedAt: game.endedAt,
        points: game.points,
    }),

    // Only Your Own Tiles
    secret: (game, slot): Bench => benchOf(game, slot),

    // Nobody Follows A Rival's Turns
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    bot: (view, page) => {
        const { field } = view;
        const bench = page.secret;
        if (!field || view.endedAt !== null || page.slot in view.times || !isBench(bench)) return null;
        const way = ways.get(field) ?? wayThrough(field, field.tiles);
        ways.set(field, way);
        const wrong = way.find(({ tile, turns }) => Array.from({ length: turns }).reduce<number>((mask) => turnedOnce(mask), maskOf(field.tiles, tile)) !== maskOf(bench.tiles, tile));
        if (!wrong) return null;
        // Reads The Board First, Then Thinks Before Each New Tile
        const think = page.luck(`${field.round} ${wrong.tile}`);
        const wait = bench.heard === null ? 1500 + 1500 * page.luck(`read ${field.round}`) : tileAt(field, page.at) === wrong.tile ? 200 : 500 + 800 * think + (think > 0.85 ? 900 : 0);
        return page.now < (bench.heard ?? field.at) + wait ? null : { ...centreOf(field, wrong.tile), click: true };
    },

    draw: (context, view, page) => {
        drawRoom(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const { field, endedAt } = view;
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const base = context.globalAlpha;
        const fade = field ? Math.min(ease((page.now - field.at) / fadeFor), endedAt === null ? 1 : ease((endedAt + revealFor - lead - page.now) / fadeFor)) : 0;
        if (field && fade > 0) {
            const cardsAt = endedAt === null ? Infinity : endedAt + runFor;
            const settled = ease((page.now - cardsAt) / fadeFor);
            const tiles = tilesOn(view, field, page, spot);
            const playing = endedAt === null && you !== undefined && !flowOf(field, tiles).through;
            context.globalAlpha = fade * (1 - (1 - alphas.faded) * settled);
            drawBench(context, field, tiles, playing && spot ? tileAt(field, spot) : -1, page.now);
            context.globalAlpha = fade;
            drawTanks(context, view, field, page.now);
            if (settled > 0) {
                const slots = Object.keys(view.times).map(Number).sort((first, second) => view.times[first] - view.times[second]);
                drawResultCards(
                    context,
                    slots.map((slot) => {
                        const points = pointsOf(view.times, slot);
                        return { slot, value: `${durationText(view.times[slot])}${points ? ` +${points}` : ""}`, colour: points ? colours.good : colours.text, scored: points > 0, since: cardsAt };
                    }),
                    page,
                );
                context.globalAlpha = fade * settled;
                if (!slots.length) drawNotice(context, { text: "Nobody got the water across", soft: true, top: cardsTop });
            }
        }
        context.globalAlpha = base;
        // Every Pointer Hidden, Yours Drawn Here
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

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
