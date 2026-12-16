import type { DrawPage, Effect, Lags, Marks, MiniGame, MiniGameState, Point, Random, Wall } from "../Contract.ts";
import { drawMarker } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { type Spot, beam, block, disc, glint, line, pool, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawShield, durationText, ease, gap, markers, popFor, popRise, ringGap, strokes, terrain } from "../Theme.ts";

// A Bomb In A Cell, And When It Goes Off
export interface Bomb {
    id: number;
    slot: number;
    cell: number;
    at: number;

    // Who Still Stands On It, Solid To Everyone Else
    on: number[];
}

// Cells Burnt Up, Right, Down And Left, And Crates Broken
export interface Blast extends Bomb {
    arms: number[];
    broken: number[];
}

// All A Page Needs To Work Every Blast Out Itself
export interface Field {
    goAt: number;
    endsAt: number;

    // Row By Row, A Crate As #
    crates: string;
    bombs: { [id: number]: Bomb };
    blasts: { [id: number]: Blast };
}

type BySlot = { [slot: number]: number };

export interface ShortFuseGame extends MiniGameState, Field {
    starts: { [slot: number]: Point };
    nextId: number;
    lives: BySlot;

    // The Last Time Each Was Caught, And By Whose Bomb
    hits: { [slot: number]: { at: number; by: number } | undefined };
    out: { [slot: number]: number | undefined };

    // Hits On Rivals, And By Their Own Bomb
    blasted: BySlot;
    backfires: BySlot;

    // Right Clicks Already Answered, And Bombs Already Heard
    signalled: { [slot: number]: boolean | undefined };
    sounded: { [id: number]: boolean | undefined };
}

export interface ShortFuseView extends Field, Pick<ShortFuseGame, "starts" | "lives" | "hits" | "out"> {}

export const length = 60000;
export const speed = 430;
export const startLives = 3;
export const fuseFor = 2000;

// A Bomb Caught In A Blast Follows This Much Later
export const chainFor = 150;
export const flameFor = 350;
export const stunFor = 400;
export const safeFor = 2000;

// A Blast Reaches A Cell Further Every 10 S
export const reachAt = (goAt: number, at: number): number => 2 + Math.floor(Math.max(0, at - goAt) / 10000);

// Right Click Only Signals, Sooner Again The Fewer Play
export const droppingFor = (columns: number): { factor: number; cooldown: number } => ({ factor: 1, cooldown: columns < 17 ? 700 : columns < 21 ? 1300 : 1800 });

// Judged Where They Saw It, At Most This Much Later
export const judgeMost = 100;
const endRest = 1000;

// A Sound Goes Out This Long Before Its Blast
const lead = 150;

// A Blast Stays Until Its Smoke Is Gone
const coolFor = 1200;

// Eleven Rows Between The Bars, More Columns For More Runners
export const rows = 11;
export const cellSize = 82;
const top = 90;

// So Wide That No Runner's Middle Fits In Its Cell
export const pillarRadius = 43;
export const columnsFor = (count: number): number => (count < 4 ? 13 : count < 7 ? 17 : 21);
const columnsOf = (crates: string) => crates.length / rows;
const leftOf = (columns: number) => (boardWidth - columns * cellSize) / 2;

export const middleOf = (cell: number, columns: number): Point => ({ x: leftOf(columns) + ((cell % columns) + 0.5) * cellSize, y: top + (Math.floor(cell / columns) + 0.5) * cellSize });
export const cellAt = ({ x, y }: Point, columns: number): number => {
    const held = (value: number, most: number) => Math.min(most - 1, Math.max(0, Math.floor(value / cellSize)));
    return held(y - top, rows) * columns + held(x - leftOf(columns), columns);
};

// Up, Right, Down, Left
const ways = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Solid Once You Have Stepped Off It
export const bombRadius = 30;
const steppedOff = bombRadius + runnerRadius + 4;

// Anyone This Near When It Drops Gets Time To Pass
const nearBy = cellSize;
export const passFor = 300;

// Column And Row Of Every Start, For 2 Players Up
const layouts = [
    [[0, 0], [12, 10]],
    [[0, 0], [12, 0], [6, 10]],
    [[4, 0], [16, 0], [0, 10], [12, 10]],
    [[0, 0], [16, 0], [8, 4], [0, 10], [16, 10]],
    [[0, 0], [8, 0], [16, 0], [0, 8], [8, 10], [16, 10]],
    [[4, 0], [16, 0], [10, 4], [0, 6], [20, 6], [6, 10], [14, 10]],
    [[6, 0], [20, 0], [14, 2], [0, 4], [8, 6], [20, 8], [2, 10], [14, 10]],
    [[0, 0], [6, 0], [14, 0], [20, 0], [10, 4], [0, 8], [20, 8], [6, 10], [14, 10]],
    [[0, 0], [10, 0], [20, 0], [4, 4], [16, 4], [10, 6], [0, 10], [6, 10], [14, 10], [20, 10]],
];

// Each Hall's Own Uneven Pillars, Racks And Open Floor
interface Plan {
    pillars: Set<number>;
    racks: Set<number>;
    opened: number[];
}
const plans = new Map<number, Plan>();
export const planOf = (columns: number): Plan => {
    const known = plans.get(columns);
    if (known) return known;
    const random = seeded(columns * 5);
    const homes = layouts.filter((_, place) => columnsFor(place + 2) === columns).flat();
    const plan: Plan = { pillars: new Set(), racks: new Set(), opened: [] };
    const far = (column: number, row: number, least: number) => homes.every((home) => Math.abs(home[0] - column) + Math.abs(home[1] - row) > least);
    for (let row = 1; row < rows; row += 2) {
        for (let column = 1; column < columns; column += 2) {
            const cell = row * columns + column;
            if (far(column, row, 1) && random() < 0.3) plan.opened.push(cell);
            else plan.pillars.add(cell);
        }
    }
    // A Rack Always Joins Two Pillars, Never Near Another
    for (let cell = 0; cell < rows * columns; cell++) {
        const [column, row] = [cell % columns, Math.floor(cell / columns)];
        if (column % 2 === row % 2 || !far(column, row, 3)) continue;
        const ends = row % 2 ? [cell - 1, cell + 1] : [cell - columns, cell + columns];
        const crowded = [...plan.racks].some((rack) => Math.abs((rack % columns) - column) + Math.abs(Math.floor(rack / columns) - row) < 6);
        if (column > 0 && column < columns - 1 && row > 0 && row < rows - 1 && !crowded && ends.every((end) => plan.pillars.has(end)) && random() < 0.8) plan.racks.add(cell);
    }
    plans.set(columns, plan);
    return plan;
};

// Steel That No Blast Passes, A Pillar Or A Rack
export const isPillar = (cell: number, columns: number): boolean => planOf(columns).pillars.has(cell) || planOf(columns).racks.has(cell);

// The Next Cell One Way, -1 Where None Is
export const beside = (cell: number, way: number, columns: number): number => {
    const [column, row] = [(cell % columns) + ways[way][0], Math.floor(cell / columns) + ways[way][1]];
    const next = row * columns + column;
    return column < 0 || column >= columns || row < 0 || row >= rows || isPillar(next, columns) ? -1 : next;
};

const crateShare = 0.62;

// Two Cells Each Way And A Corner To Hide Behind
const clearOf = (home: number, columns: number): number[] => {
    const arms = ways.flatMap((_, way) => {
        const next = beside(home, way, columns);
        return next < 0 ? [] : [next, beside(next, way, columns)];
    });
    const [column, row] = [home % columns, Math.floor(home / columns)];
    return [home, ...arms, (row + (row < rows / 2 ? 1 : -1)) * columns + column + (column < columns / 2 ? 2 : -2)];
};

// Out Each Way Until A Pillar Or The First Crate
export const blastOf = (crates: string, bomb: Bomb, reach: number): Blast => {
    const columns = columnsOf(crates);
    const broken: number[] = [];
    const arms = ways.map((_, way) => {
        let far = 0;
        for (let cell = beside(bomb.cell, way, columns); cell >= 0 && far < reach; cell = beside(cell, way, columns)) {
            far += 1;
            if (crates[cell] !== "#") continue;
            broken.push(cell);
            break;
        }
        return far;
    });
    return { ...bomb, arms, broken };
};

export const cellsOf = ({ cell, arms }: Blast, columns: number): number[] => {
    const cells = [cell];
    for (const [way, far] of arms.entries()) for (let along = 1; along <= far; along++) cells.push(cell + (ways[way][0] + ways[way][1] * columns) * along);
    return cells;
};

// Sets Off All That Is Due, Alike On Every Page
export const fieldAt = (field: Field, now: number): Field => {
    const nextOf = (bombs: Field["bombs"]) => Object.values(bombs).reduce<Bomb | null>((first, bomb) => (bomb.at <= now && bomb.at < field.endsAt && (!first || bomb.at < first.at) ? bomb : first), null);
    let due = nextOf(field.bombs);
    if (!due) return field;
    const after = { ...field, bombs: { ...field.bombs }, blasts: { ...field.blasts } };
    for (; due; due = nextOf(after.bombs)) {
        const { id, at } = due;
        const blast = blastOf(after.crates, due, reachAt(field.goAt, at));
        const burnt = cellsOf(blast, columnsOf(field.crates));
        after.blasts[id] = blast;
        delete after.bombs[id];
        for (const cell of blast.broken) after.crates = `${after.crates.slice(0, cell)}.${after.crates.slice(cell + 1)}`;
        for (const bomb of Object.values(after.bombs)) if (burnt.includes(bomb.cell)) after.bombs[bomb.id] = { ...bomb, at: Math.min(bomb.at, at + chainFor) };
    }
    return after;
};

// The Same Crates Give The Same Walls, Worked Out Once
let built: { crates: string; walls: Wall[] } = { crates: "", walls: [] };
const wallsOf = (crates: string): Wall[] => {
    if (built.crates === crates) return built.walls;
    const columns = columnsOf(crates);
    const left = leftOf(columns);
    const bottom = top + rows * cellSize;
    const walls: Wall[] = [
        { x: 0, y: 0, width: left, height: boardHeight },
        { x: boardWidth - left, y: 0, width: left, height: boardHeight },
        { x: 0, y: 0, width: boardWidth, height: top },
        { x: 0, y: bottom, width: boardWidth, height: boardHeight - bottom },
    ];
    for (let cell = 0; cell < crates.length; cell++) {
        const { x, y } = middleOf(cell, columns);
        if (planOf(columns).pillars.has(cell)) walls.push({ x, y, radius: pillarRadius });
        else if (crates[cell] === "#" || planOf(columns).racks.has(cell)) walls.push({ x: x - cellSize / 2, y: y - cellSize / 2, width: cellSize, height: cellSize });
    }
    built = { crates, walls };
    return walls;
};

// Crates, Steel And Every Bomb They Are Not On
const wallsFor = (field: Field, slot: number): Wall[] => {
    const columns = columnsOf(field.crates);
    const bombs = Object.values(field.bombs).filter((bomb) => !bomb.on.includes(slot));
    return bombs.length ? [...wallsOf(field.crates), ...bombs.map((bomb) => ({ ...middleOf(bomb.cell, columns), radius: bombRadius }))] : wallsOf(field.crates);
};

// Their Lag Beyond The Host's
const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), judgeMost);

const playing = (game: ShortFuseGame) => game.slots.filter((slot) => game.out[slot] === undefined && !game.away?.has(slot));

// Whoever Stands In A Blast They See Loses A Life
const judge = (game: ShortFuseGame, slot: number, cell: number, seenAt: number, now: number, effects: Effect[]) => {
    if (seenAt >= game.endsAt || now < (game.hits[slot]?.at ?? -Infinity) + safeFor) return;
    const blast = Object.values(game.blasts).find((each) => seenAt >= each.at && seenAt < each.at + flameFor && cellsOf(each, columnsOf(game.crates)).includes(cell));
    if (!blast) return;
    game.lives[slot] -= 1;
    game.hits[slot] = { at: Math.round(now), by: blast.slot };
    if (blast.slot === slot) game.backfires[slot] += 1;
    else game.blasted[blast.slot] += 1;
    effects.push({ kind: "stun", slot, until: now + stunFor }, { kind: "sound", name: "crash", slot });
    if (game.lives[slot] > 0) return;
    // The Blast's Own Time, So One Blast Is One Place
    game.out[slot] = blast.at;
    effects.push({ kind: "sound", name: "out" });
};

// Containers Seen From Above, Their Steel Ribbed
const container = (context: CanvasRenderingContext2D, colour: string, x: number, y: number, long: number) => {
    const wide = 80;
    block(context, terrain.shadow, x + 6, y + 8, wide, long, 4);
    block(context, colour, x, y, wide, long, 4);
    block(context, alpha(colours.chrome, 0.42), x, y, wide, long, 4);
    for (let rib = 12; rib < long - 8; rib += 13) block(context, rib % 2 ? alpha(colours.chrome, alphas.tint) : alpha(terrain.cap, 0.06), x + 6, y + rib, wide - 12, 5, 0);
    for (const along of [0, wide - 12]) for (const down of [0, long - 12]) block(context, alpha(terrain.drift, alphas.soft), x + along, y + down, 12, 12, 2);
};

// A Forklift Seen From Above, Its Forks Under A Pallet
const forklift = (context: CanvasRenderingContext2D, x: number, y: number) => {
    block(context, terrain.shadow, x - 30, y - 44, 76, 116, 8);
    for (const side of [-16, 12]) block(context, terrain.drift, x + side, y - 104, 6, 70, 1);
    block(context, terrain.plank, x - 34, y - 112, 68, 46, 2);
    for (let board = 0; board < 4; board++) block(context, alpha(colours.chrome, 0.35), x - 34, y - 102 + board * 11, 68, 3, 0);
    for (const [along, down] of [[-34, -26], [24, -26], [-34, 34], [24, 34]]) block(context, colours.chrome, x + along, y + down, 12, 26, 3);
    block(context, terrain.gold, x - 27, y - 40, 54, 104, 8);
    block(context, alpha(colours.chrome, 0.3), x - 27, y - 40, 54, 104, 8);
    block(context, terrain.shade, x - 20, y - 22, 40, 48, 4);
    block(context, terrain.slate, x - 14, y - 2, 28, 22, 5);
    disc(context, colours.chrome, x, y - 10, 8);
    for (const bar of [-20, -7, 6, 17]) block(context, alpha(terrain.drift, 0.5), x + bar, y - 22, 3, 48, 0);
};

const barrel = (context: CanvasRenderingContext2D, colour: string, x: number, y: number) => {
    disc(context, terrain.shadow, x + 4, y + 5, 21);
    disc(context, colour, x, y, 20);
    disc(context, alpha(colours.chrome, 0.35), x, y, 20);
    disc(context, colour, x, y, 15);
    disc(context, alpha(colours.chrome, 0.5), x + 6, y - 5, 3);
};

// Sacks Heaped On A Pallet
const sacks = (context: CanvasRenderingContext2D, x: number, y: number) => {
    block(context, terrain.shadow, x - 42, y - 36, 92, 84, 4);
    block(context, terrain.timber, x - 46, y - 42, 92, 84, 3);
    for (const [along, down, tilt] of [[-22, -20, 0.1], [22, -22, -0.08], [-23, 18, -0.06], [21, 19, 0.12], [0, -2, 0.7]]) {
        disc(context, terrain.shadow, x + along + 2, y + down + 3, 24, 17, tilt);
        disc(context, terrain.thatch, x + along, y + down, 23, 16, tilt);
        disc(context, alpha(colours.chrome, 0.18), x + along, y + down, 14, 8, tilt);
    }
};

// Round Steel, A Worn Yellow Band At Its Foot
const pillar = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, colours.chrome, x, y, pillarRadius);
    for (let stripe = 0; stripe < 10; stripe++) {
        context.fillStyle = alpha(terrain.gold, stripe % 2 ? 0.08 : 0.42);
        context.beginPath();
        context.arc(x, y, pillarRadius - 1, (stripe * Math.PI) / 5, ((stripe + 1) * Math.PI) / 5);
        context.arc(x, y, pillarRadius - 7, ((stripe + 1) * Math.PI) / 5, (stripe * Math.PI) / 5, true);
        context.fill();
    }
    disc(context, terrain.cliff, x, y, pillarRadius - 8);
    disc(context, terrain.shade, x, y, pillarRadius - 17);
    disc(context, terrain.slate, x - 1, y - 1, pillarRadius - 19);
    drawGlow(context, x - 8, y - 10, 22, terrain.cap);
    for (let bolt = 0; bolt < 6; bolt++) disc(context, alpha(colours.chrome, 0.5), x + Math.cos(bolt * 1.05) * 30, y + Math.sin(bolt * 1.05) * 30, 2.2);
};

// Steel Shelves, As Solid As The Pillars
const rack = (context: CanvasRenderingContext2D, x: number, y: number, upright: boolean, random: Random) => {
    const half = cellSize / 2;
    context.save();
    context.translate(x, y);
    if (upright) context.rotate(Math.PI / 2);
    block(context, alpha("#000000", 0.35), -half + (upright ? 9 : 6), -half + (upright ? -6 : 9), cellSize, cellSize, 4);
    block(context, terrain.slate, -half, -half + 2, cellSize, cellSize - 4, 3);
    block(context, terrain.shade, -half + 4, -half + 8, cellSize - 8, cellSize - 16, 2);
    const goods = [terrain.tile, terrain.gold, terrain.moss, terrain.sail, terrain.plank];
    for (const row of [-half + 11, 3]) {
        let along = -half + 7;
        while (along < half - 18) {
            const wide = Math.min(between(random, 13, 27), half - 7 - along);
            block(context, pick(random, goods), along, row, wide - 2, 26, 2);
            block(context, alpha(terrain.cap, 0.28), along + 2, row + 2, wide - 6, 3, 1);
            along += wide;
        }
    }
    for (const bar of [-half + 2, half - 8]) block(context, terrain.gold, -half, bar, cellSize, 5, 1);
    block(context, alpha(colours.chrome, 0.34), -half, -half + 2, cellSize, cellSize - 4, 3);
    context.restore();
};

// Painted Lanes, Arrows, Puddles, Drains And Straw
const paintFloor = (context: CanvasRenderingContext2D, columns: number, random: Random) => {
    const [left, wide, high] = [leftOf(columns), columns * cellSize, rows * cellSize];
    context.save();
    context.beginPath();
    context.rect(left, top, wide, high);
    context.clip();
    // A Yellow Walkway Bends Through The Hall
    const bend = wide * 0.36;
    const walk: Spot[] = [[left - 20, top + cellSize * 6.5], [left + bend, top + cellSize * 6.5], [left + bend + 170, top + cellSize * 2.5], [left + wide + 20, top + cellSize * 2.5]];
    line(context, alpha(terrain.gold, 0.1), 74, walk);
    context.setLineDash([46, 22]);
    for (const side of [-40, 40]) line(context, alpha(terrain.gold, 0.42), 5, walk.map(([x, y]): Spot => [x, y + side]));
    context.setLineDash([]);
    // A Loading Bay, Painted White And Scuffed
    const bay = { x: left + wide * 0.6, y: top + cellSize * 7.2, width: cellSize * 3.6, height: cellSize * 2.6 };
    line(context, alpha(terrain.cap, 0.26), 7, [[bay.x, bay.y], [bay.x + bay.width, bay.y], [bay.x + bay.width, bay.y + bay.height], [bay.x, bay.y + bay.height], [bay.x, bay.y]]);
    for (let stripe = 1; stripe < 7; stripe++) line(context, alpha(terrain.cap, 0.12), 8, [[bay.x + stripe * 40, bay.y + bay.height - 8], [bay.x + stripe * 40 + 46, bay.y + 8]]);
    for (const [column, row, turn] of [[2.5, 8.5, 0], [columns - 4.5, 5.5, -1.2], [columns * 0.42, 1.5, 2.6]]) {
        context.save();
        context.translate(left + column * cellSize, top + row * cellSize);
        context.rotate(turn);
        shape(context, alpha(terrain.cap, 0.3), [[-52, -9], [8, -9], [8, -27], [52, 0], [8, 27], [8, 9], [-52, 9]]);
        context.restore();
    }
    // Wet Patches That Catch The Lamps
    for (let puddle = 0; puddle < columns / 3; puddle++) {
        const [x, y, size] = [left + random() * wide, top + random() * high, between(random, 0.6, 1.3)];
        pool(context, alpha(terrain.water, 0.55), [[x - 66 * size, y], [x - 26 * size, y - 26 * size], [x + 30 * size, y - 18 * size], [x + 70 * size, y + 6 * size], [x + 20 * size, y + 30 * size], [x - 34 * size, y + 22 * size]]);
        disc(context, alpha(terrain.cap, 0.16), x - 14 * size, y - 8 * size, 24 * size, 5 * size, -0.2);
    }
    // A Drain Or A Spill Where A Pillar Is Missing
    for (const [place, cell] of planOf(columns).opened.entries()) {
        const { x, y } = middleOf(cell, columns);
        if (place % 2) {
            block(context, colours.chrome, x - 27, y - 27, 54, 54, 6);
            for (let slot = 0; slot < 5; slot++) block(context, terrain.slate, x - 21, y - 21 + slot * 9.4, 42, 5, 2);
            continue;
        }
        for (let straw = 0; straw < 34; straw++) {
            const [angle, far, turn] = [random() * 6.3, random() ** 0.6 * 44, random() * 3];
            const [fromX, fromY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
            line(context, alpha(straw % 3 ? terrain.thatch : terrain.gold, 0.6), strokes.hair, [[fromX, fromY], [fromX + Math.cos(turn) * 15, fromY + Math.sin(turn) * 15]]);
        }
    }
    // Tyre Marks Where The Forklift Turned
    for (const side of [0, 30]) line(context, alpha(colours.chrome, 0.24), 10, [[left + wide * 0.12 + side, top + high + 10], [left + wide * 0.2 + side, top + high * 0.62], [left + wide * 0.5, top + high * 0.5 + side], [left + wide + 10, top + high * 0.56 + side]], "butt");
    context.restore();
};

// The Harbour Beyond The Open Door, Moonlight On Its Water
const quay = boardWidth - 64;
const door = { top: 330, bottom: 750 };
const boat = { x: 1889, y: 660 };
const hoist = { x: 1890, y: 430 };

const paintWarehouse = (context: CanvasRenderingContext2D, columns: number) => {
    const random = seeded(8);
    const left = leftOf(columns);
    const right = boardWidth - left;
    const bottom = top + rows * cellSize;
    context.fillStyle = terrain.shade;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Concrete: Patches, Cracks, Old Oil
    for (let patch = 0; patch < 90; patch++) disc(context, alpha(random() < 0.5 ? terrain.cliff : colours.chrome, 0.1), random() * boardWidth, random() * boardHeight, between(random, 60, 200), between(random, 30, 90), random() * 3);
    for (let crack = 0; crack < 16; crack++) {
        const [x, y, turn] = [random() * boardWidth, random() * boardHeight, random() * 6];
        line(context, alpha(colours.chrome, 0.3), strokes.hair, [0, 1, 2, 3].map((step): Spot => [x + Math.cos(turn + random() * 0.8) * step * 40, y + Math.sin(turn + random() * 0.8) * step * 40]));
    }
    for (const side of [0, 46]) line(context, alpha(colours.chrome, 0.2), 14, [[left * 0.5, 1080], [700 + side, 760 + side], [1200, 560 + side], [boardWidth, 520 + side]], "butt");
    // The Floor's Own Grid, Every Other Cell Darker
    context.fillStyle = alpha(colours.chrome, 0.09);
    for (let cell = 0; cell < rows * columns; cell++) {
        const { x, y } = middleOf(cell, columns);
        if (((cell % columns) + Math.floor(cell / columns)) % 2) context.fillRect(x - cellSize / 2, y - cellSize / 2, cellSize, cellSize);
    }
    paintFloor(context, columns, random);
    // Worn Hazard Paint Round The Edge
    context.save();
    context.beginPath();
    context.rect(left - 12, top - 12, columns * cellSize + 24, rows * cellSize + 24);
    context.rect(left, top, columns * cellSize, rows * cellSize);
    context.clip("evenodd");
    context.fillStyle = colours.chrome;
    context.fillRect(left - 12, 0, columns * cellSize + 24, boardHeight);
    for (let stripe = left - 1100; stripe < right; stripe += 44) shape(context, alpha(terrain.gold, between(random, 0.45, 0.8)), [[stripe, bottom + 14], [stripe + 22, bottom + 14], [stripe + 950, top - 14], [stripe + 928, top - 14]]);
    context.restore();
    // Outside: The Quay, Then Deep Water
    block(context, terrain.crag, quay - 22, 0, 22, boardHeight, 0);
    block(context, terrain.water, quay, 0, boardWidth - quay, boardHeight, 0);
    for (let wave = 0; wave < 70; wave++) line(context, terrain.wave, strokes.hair, [[quay + random() * 40, wave * 16], [quay + 24 + random() * 40, wave * 16 + 3]]);
    for (const y of [160, 372, 770, 930]) {
        disc(context, terrain.shadow, quay - 7, y + 4, 11);
        disc(context, colours.chrome, quay - 10, y, 10);
        disc(context, terrain.crag, quay - 12, y - 2, 5);
    }
    // The Wall, Its Door Slid Open
    for (const [from, to] of [[0, door.top], [door.bottom, boardHeight]]) block(context, terrain.slate, quay - 34, from, 14, to - from, 0);
    for (const [from, to] of [[door.top - 190, door.top], [door.bottom, door.bottom + 190]]) block(context, terrain.drift, quay - 21, from, 7, to - from, 2);
    beam(context, terrain.capShade, 0.75, [quay - 20, 540], [quay - 1150, 660], 400, 900);
    for (let cell = 0; cell < rows * columns; cell++) {
        const { x, y } = middleOf(cell, columns);
        if (planOf(columns).racks.has(cell)) rack(context, x, y, Math.floor(cell / columns) % 2 === 0, random);
        if (!planOf(columns).pillars.has(cell)) continue;
        disc(context, alpha("#000000", 0.35), x + 7, y + 10, pillarRadius);
        pillar(context, x, y);
    }
    // Everything Stacked Along The Walls
    for (const [index, tone] of [terrain.tile, terrain.slate, terrain.moss, terrain.lane].entries()) container(context, tone, 1, 92 + index * 232, 222);
    if (left > 200) {
        forklift(context, 172, 300);
        sacks(context, 170, 560);
        for (const [x, y, tone] of [[134, 780, terrain.tile], [178, 800, terrain.slate], [150, 824, terrain.moss], [1726, 180, terrain.slate], [1768, 200, terrain.tile], [1716, 880, terrain.lane]] as const) barrel(context, tone, x, y);
        sacks(context, 1736, 800);
    }
    if (left > 400) {
        for (const [tone, x, y] of [[terrain.lane, 262, 110], [terrain.slate, 262, 720], [terrain.tile, 1552, 100], [terrain.moss, 1552, 730]] as const) container(context, tone, x, y, 240);
        sacks(context, 320, 540);
    }
    // Lamps Pool Their Light On The Floor
    context.globalAlpha = 0.42;
    for (const [x, y] of [[560, 330], [1300, 330], [930, 800]]) drawGlow(context, x, y, 420, terrain.sail);
    context.globalAlpha = 1;
    vignette(context, 0.5);
};

// Glittering Water, A Boat, A Crate On The Hoist
const drawHarbour = (context: CanvasRenderingContext2D, now: number) => {
    context.fillStyle = terrain.capShade;
    for (let glitter = 0; glitter < 26; glitter++) {
        const light = Math.sin(now / 420 + glitter * 2.4);
        if (light <= 0) continue;
        context.globalAlpha = light * 0.5;
        context.fillRect(quay + 32 + Math.sin(glitter * 5 + now / 1600) * (8 + (glitter % 5) * 4) - 9 * light, 150 + glitter * 22, 18 * light, 3);
    }
    context.globalAlpha = 1;
    const sway = Math.sin(now / 1300) * 3;
    block(context, terrain.shadow, hoist.x - 12 + sway, hoist.y - 4, 46, 46, 6);
    context.save();
    context.translate(hoist.x + sway / 2, hoist.y);
    context.rotate(Math.sin(now / 2100) * 0.3);
    context.scale(0.6, 0.6);
    paintCrate(context, 0, 0, seeded(4));
    context.restore();
    block(context, terrain.gold, quay - 34, hoist.y - 5, boardWidth, 10, 0);
    block(context, alpha(colours.chrome, alphas.faded), quay - 34, hoist.y + 1, boardWidth, 4, 0);
    block(context, colours.chrome, hoist.x - 9 + sway / 2, hoist.y - 9, 18, 18, 4);
    line(context, terrain.thatch, strokes.hair, [[quay - 10, 770], [quay + 8, 748], [boat.x + sway, boat.y + 62]]);
    context.save();
    context.translate(boat.x + sway, boat.y);
    context.rotate(sway * 0.012);
    for (const [colour, size] of [[terrain.timber, 1], [terrain.plank, 0.84], [terrain.trunk, 0.66]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(0, -66 * size);
        context.quadraticCurveTo(30 * size, -30 * size, 22 * size, 56 * size);
        context.lineTo(-22 * size, 56 * size);
        context.quadraticCurveTo(-30 * size, -30 * size, 0, -66 * size);
        context.fill();
    }
    for (const bench of [-18, 22]) block(context, terrain.plank, -20, bench, 40, 9, 2);
    context.restore();
};

// Four Drums On A Pallet, One Red Or Yellow
const paintBarrels = (context: CanvasRenderingContext2D, x: number, y: number, random: Random) => {
    block(context, terrain.timber, x - 38, y - 38, 76, 76, 4);
    for (let board = 0; board < 5; board++) block(context, terrain.plank, x - 38, y - 36 + board * 15.4, 76, 10, 1);
    const bright = Math.floor(random() * 4);
    for (const [place, [along, down]] of [[-19, -19], [19, -19], [-19, 19], [19, 19]].entries()) barrel(context, place === bright ? pick(random, [terrain.tile, terrain.gold]) : terrain.slate, x + along, y + down);
};

// Boards With Braces, Stencils Or Ropes
const paintCrate = (context: CanvasRenderingContext2D, x: number, y: number, random: Random) => {
    const half = cellSize / 2;
    const kind = random();
    const turned = random() < 0.5;
    const other = random();
    // Not Everything Comes In A Crate
    if (other < 0.17) return paintBarrels(context, x, y, random);
    if (other < 0.27) return sacks(context, x, y);
    context.save();
    context.translate(x, y);
    context.rotate((turned ? Math.PI / 2 : 0) + between(random, -0.045, 0.045));
    block(context, terrain.timber, -half + 1, -half + 1, cellSize - 2, cellSize - 2, 4);
    for (let board = 0; board < 4; board++) block(context, pick(random, [terrain.trunk, terrain.plank, terrain.lane]), -half + 4, -half + 5 + board * 18.2, cellSize - 8, 17, 1);
    if (kind < 0.45) line(context, terrain.trunk, 11, [[-half + 10, half - 10], [half - 10, -half + 10]], "butt");
    for (const side of [-half + 2, half - 13]) block(context, terrain.trunk, side, -half + 2, 11, cellSize - 4, 2);
    for (const side of [-half + 2, half - 13]) block(context, terrain.plank, -half + 2, side, cellSize - 4, 11, 2);
    for (const along of [-half + 7.5, half - 7.5]) for (const down of [-half + 7.5, half - 7.5]) disc(context, terrain.timber, along, down, 2);
    if (kind > 0.45 && kind < 0.72) {
        // This Way Up, Twice
        for (const side of [-13, 13]) {
            shape(context, alpha(colours.chrome, alphas.soft), [[side - 9, -3], [side, -16], [side + 9, -3]]);
            block(context, alpha(colours.chrome, alphas.soft), side - 3, -4, 6, 18, 0);
        }
        block(context, alpha(colours.chrome, alphas.soft), -23, 18, 46, 4, 0);
    } else if (kind >= 0.72) {
        for (const [from, to] of [[[-half, 0], [half, 0]], [[0, -half], [0, half]]] as const) {
            line(context, terrain.shadow, 9, [from, to], "butt");
            line(context, terrain.thatch, 5, [from, to], "butt");
        }
        disc(context, terrain.thatch, 0, 0, 7);
        disc(context, terrain.timber, 0, 0, 2.5);
    }
    context.restore();
    // Night Dims It, A Lamp Catches Its Upper Edge
    block(context, alpha(colours.chrome, 0.3), x - half, y - half, cellSize, cellSize, 4);
    block(context, alpha(terrain.cap, 0.16), x - half + 2, y - half + 1, cellSize - 4, 2, 1);
};

// Crates Over Their Shadows, Painted Again Only When One Breaks
const paintCrates = (context: CanvasRenderingContext2D, crates: string) => {
    const columns = columnsOf(crates);
    const standing = [...crates].flatMap((kind, cell) => (kind === "#" ? [cell] : []));
    for (const cell of standing) {
        const { x, y } = middleOf(cell, columns);
        block(context, alpha("#000000", 0.35), x - cellSize / 2 + 6, y - cellSize / 2 + 9, cellSize, cellSize, 5);
    }
    for (const cell of standing) {
        const { x, y } = middleOf(cell, columns);
        paintCrate(context, x, y, seeded(cell * 31 + columns));
    }
};

// Its Owner On It, Its Fuse Burning Down
const drawBomb = (context: CanvasRenderingContext2D, bomb: Pick<Bomb, "slot" | "cell" | "at">, columns: number, now: number) => {
    const { x, y } = middleOf(bomb.cell, columns);
    const left = Math.max(0, bomb.at - now);
    const last = Math.max(0, 1 - left / 500);
    const size = 28 * (0.7 + 0.3 * ease((fuseFor - left) / 140)) * (1 + last * 0.3 + Math.sin(now / (last ? 26 : 110)) * (0.02 + last * 0.04));
    disc(context, alpha("#000000", 0.4), x + 5, y + 8, size, size * 0.92);
    disc(context, colours.chrome, x, y, size);
    if (last) disc(context, alpha(colours.danger, last * alphas.soft), x, y, size);
    disc(context, alpha(terrain.cap, 0.28), x - size * 0.4, y - size * 0.45, size * 0.26, size * 0.18, -0.7);
    // The Cord Shortens As It Burns
    const burnt = left / fuseFor;
    const tip: Spot = [x + size * 0.62 + 20 * burnt, y - size * 0.74 - 14 * Math.sin(burnt * 2.2)];
    line(context, terrain.thatch, 4, [[x + size * 0.55, y - size * 0.6], [x + size * 0.62 + 10 * burnt, y - size * 0.74 - 12 * burnt], tip]);
    drawGlow(context, tip[0], tip[1], 26 + 8 * Math.sin(now / 37 + x), colours.warning);
    glint(context, terrain.cap, tip[0], tip[1], 8 + 4 * Math.sin(now / 29 + y));
    drawMarker(context, bomb.slot, x, y + 1, size * 0.42);
};

// Flames Thin Out As They End
const thinAt = (age: number) => Math.min(1, (flameFor - age) / 130);

// Exactly The Cells That Burn, Then Soot
const drawBurnt = (context: CanvasRenderingContext2D, blast: Blast, columns: number, now: number) => {
    const age = now - blast.at;
    for (const cell of cellsOf(blast, columns)) {
        const { x, y } = middleOf(cell, columns);
        context.globalAlpha = 1 - age / coolFor;
        drawGlow(context, x, y, 56, "#000000");
        context.globalAlpha = 1;
        if (age < flameFor) block(context, alpha(terrain.lava, 0.34 * thinAt(age)), x - cellSize / 2 + 2, y - cellSize / 2 + 2, cellSize - 4, cellSize - 4, 18);
    }
};

// Fire Rolls Out Cell By Cell, Then Smoke And Splinters
const drawBlast = (context: CanvasRenderingContext2D, blast: Blast, columns: number, now: number) => {
    const age = now - blast.at;
    const { x, y } = middleOf(blast.cell, columns);
    if (age < flameFor) {
        // Half A Cell Apart, Each Later Than The Last
        const balls = [{ x, y, wait: 0, size: 1.25, seed: blast.cell }];
        for (const [way, far] of blast.arms.entries()) {
            for (let step = 1; step <= far * 2; step++) balls.push({ x: x + (ways[way][0] * step * cellSize) / 2, y: y + (ways[way][1] * step * cellSize) / 2, wait: step * 11, size: 0.84 + (((blast.cell + way * 3 + step * 7) % 5) / 5) * 0.4, seed: blast.cell + way * 17 + step * 5 });
        }
        const thin = thinAt(age);
        for (const [colour, wide] of [[terrain.tile, 39], [terrain.lava, 34], [colours.warning, 24], [terrain.cap, 12]] as const) {
            for (const ball of balls) {
                const grown = ease((age - ball.wait) / 90);
                if (grown <= 0) continue;
                const roll = now / 60 + ball.seed;
                const size = wide * ball.size * grown * (0.35 + 0.65 * thin);
                disc(context, colour, ball.x, ball.y, size * 0.86);
                // Three Lobes Turn, So Its Edge Never Stands Still
                for (let lobe = 0; lobe < 3; lobe++) disc(context, colour, ball.x + Math.cos(roll + lobe * 2.1) * size * 0.4, ball.y + Math.sin(roll + lobe * 2.1) * size * 0.4, size * (0.56 + 0.1 * Math.sin(roll * 1.7 + lobe)));
            }
        }
        // A Ring Runs Out, Sparks Fly Past It
        const share = age / flameFor;
        context.globalAlpha = (1 - share) ** 1.5;
        context.strokeStyle = terrain.cap;
        context.lineWidth = 10 * (1 - share) + 1;
        context.beginPath();
        context.arc(x, y, 24 + 110 * ease(share), 0, Math.PI * 2);
        context.stroke();
        const random = seeded(blast.cell + 11);
        for (let spark = 0; spark < 14; spark++) {
            const [angle, far] = [random() * Math.PI * 2, between(random, 60, 170) * ease(share)];
            disc(context, spark % 2 ? colours.warning : terrain.cap, x + Math.cos(angle) * far, y + Math.sin(angle) * far, 5 * (1 - share));
        }
        context.globalAlpha = 1;
    }
    const smoked = (age - 180) / (coolFor - 180);
    context.globalAlpha = Math.max(0, Math.sin(Math.min(1, smoked * 4) * (Math.PI / 2)) * (1 - smoked));
    if (smoked > 0) {
        for (const [index, cell] of cellsOf(blast, columns).entries()) {
            const spot = middleOf(cell, columns);
            drawGlow(context, spot.x + Math.sin(index * 2.3 + smoked * 2) * 12, spot.y - smoked * 30, 40 + 26 * smoked, terrain.capShade);
        }
    }
    context.globalAlpha = 1;
    const flown = age / 520;
    if (flown >= 1) return;
    for (const cell of blast.broken) {
        const random = seeded(cell + 3);
        const from = middleOf(cell, columns);
        for (let splinter = 0; splinter < 11; splinter++) {
            const [angle, far, turn] = [random() * Math.PI * 2, between(random, 26, 88) * ease(flown), random() * 6 + flown * between(random, -7, 7)];
            const [middleX, middleY, reach] = [from.x + Math.cos(angle) * far, from.y + Math.sin(angle) * far - Math.sin(flown * Math.PI) * 14, between(random, 6, 15)];
            line(context, alpha(splinter % 3 ? terrain.plank : terrain.trunk, 1 - flown ** 2), between(random, 4, 8), [[middleX - Math.cos(turn) * reach, middleY - Math.sin(turn) * reach], [middleX + Math.cos(turn) * reach, middleY + Math.sin(turn) * reach]], "butt");
        }
    }
};

// Your Own Bomb Lies There Before The Host's Word
const waitFor = 400;
let laid: { key: string; cell: number; at: number } | null = null;
const drawLaid = (context: CanvasRenderingContext2D, view: ShortFuseView, field: Field, page: DrawPage) => {
    const { now, you = -1 } = page;
    const columns = columnsOf(field.crates);
    const spot = page.positions?.[you];
    const key = `${view.goAt} ${you}`;
    if (spot?.dashing && view.lives[you] && (laid?.key !== key || now > laid.at + waitFor)) laid = { key, cell: cellAt(spot, columns), at: now };
    if (laid?.key !== key || now > laid.at + waitFor || now < laid.at) return;
    const bomb = { slot: you, cell: laid.cell, at: laid.at + fuseFor };
    // The Host's Word Is In, Or Another's Lies There
    const known = Object.values(field.bombs).some(({ slot, cell, at }) => cell === bomb.cell || (slot === you && at > bomb.at - waitFor));
    if (!known) drawBomb(context, bomb, columns, now);
};

// A Bot Crosses A Cell In This Long
const cellFor = (cellSize / speed) * 1000;

// When Each Cell Burns, By The Bombs Lying Now
const burnsOf = (field: Field): number[][] => {
    const burns: number[][] = [];
    for (const blast of Object.values(fieldAt(field, Infinity).blasts)) for (const cell of cellsOf(blast, columnsOf(field.crates))) (burns[cell] ??= []).push(blast.at);
    return burns;
};

// First Step To The Nearest Cell That Fits, Around Fire
const wayTo = (crates: string, burns: number[][], here: number, now: number, fits: (cell: number, at: number) => boolean): number | null => {
    const columns = columnsOf(crates);
    const seen = new Set([here]);
    let edge = [{ cell: here, first: here }];
    for (let distance = 0; edge.length; distance++) {
        const at = now + distance * cellFor;
        const found = edge.find(({ cell }) => fits(cell, at));
        if (found) return found.first;
        edge = edge.flatMap(({ cell, first }) =>
            ways.flatMap((_, way) => {
                const next = beside(cell, way, columns);
                if (next < 0 || seen.has(next) || crates[next] === "#" || burns[next]?.some((burnsAt) => burnsAt < at + cellFor * 2 && burnsAt + flameFor > at)) return [];
                seen.add(next);
                return [{ cell: next, first: distance ? first : next }];
            }),
        );
    }
    return null;
};

export default {
    id: "shortFuse",
    title: "Short Fuse",
    rule: "Right click drops a bomb, bombs block you and set each other off",
    blurb: "Drop a bomb, then run",
    track: "arcade",
    mouse: "run",

    start: (slots, random, goAt) => {
        const columns = columnsFor(slots.length);
        const homes = shuffle(random, layouts[Math.max(0, slots.length - 2)].map(([column, row]) => row * columns + column));
        const clear = new Set(homes.flatMap((home) => clearOf(home, columns)));
        const every = (value: number) => Object.fromEntries(slots.map((slot) => [slot, value]));
        return {
            slots,
            goAt,
            endsAt: goAt + length,
            starts: Object.fromEntries(slots.map((slot, place) => [slot, middleOf(homes[place], columns)])),
            crates: Array.from({ length: rows * columns }, (_, cell) => (isPillar(cell, columns) || clear.has(cell) || random() >= crateShare ? "." : "#")).join(""),
            bombs: {},
            blasts: {},
            nextId: 0,
            lives: every(startLives),
            hits: {},
            out: {},
            blasted: every(0),
            backfires: every(0),
            signalled: {},
            sounded: {},
        };
    },

    tick: (game, now, positions, lags, effects) => {
        Object.assign(game, fieldAt(game, now));
        for (const blast of Object.values(game.blasts)) if (now >= blast.at + coolFor) delete game.blasts[blast.id];
        const columns = columnsOf(game.crates);
        for (const slot of playing(game)) {
            const spot = positions[slot];
            if (!spot) continue;
            const seenAt = now - delayOf(lags, slot);
            const cell = cellAt(spot, columns);
            // One Bomb A Right Click, One A Cell
            if (spot.dashing && !game.signalled[slot] && seenAt < game.endsAt && !Object.values(game.bombs).some((bomb) => bomb.cell === cell)) {
                const middle = middleOf(cell, columns);
                const on = game.slots.filter((each) => each === slot || (positions[each] && Math.hypot(positions[each].x - middle.x, positions[each].y - middle.y) < nearBy));
                game.bombs[game.nextId] = { id: game.nextId, slot, cell, at: Math.round(seenAt + fuseFor), on };
                game.nextId += 1;
            }
            game.signalled[slot] = Boolean(spot.dashing);
            judge(game, slot, cell, seenAt, now, effects);
        }
        for (const bomb of Object.values(game.bombs)) {
            // Stepped Off, It Turns Solid For That Runner
            const middle = middleOf(bomb.cell, columns);
            const left = (slot: number) => now > bomb.at - fuseFor + passFor && Math.hypot((positions[slot]?.x ?? Infinity) - middle.x, (positions[slot]?.y ?? Infinity) - middle.y) > steppedOff;
            if (bomb.on.some(left)) game.bombs[bomb.id] = { ...bomb, on: bomb.on.filter((slot) => !left(slot)) };
            // One Due After The End Goes Cold, Unheard
            if (game.sounded[bomb.id] || now < bomb.at - lead || bomb.at >= game.endsAt) continue;
            game.sounded[bomb.id] = true;
            effects.push({ kind: "sound", name: "boom", at: bomb.at });
        }
        // One Left, Or Nobody, Ends It After A Moment
        if (playing(game).length <= 1) game.endsAt = Math.min(game.endsAt, Math.round(now) + endRest);
    },

    view: ({ endsAt, goAt, starts, crates, bombs, blasts, lives, hits, out }) => ({ endsAt, goAt, starts, crates, bombs, blasts, lives, hits, out }),

    marks: (game, now) => {
        const marks: Marks = {};
        for (const slot of game.slots) if (now < (game.hits[slot]?.at ?? -Infinity) + stunFor) marks[slot] = { stunned: true };
        return marks;
    },

    // A Broken Crate Opens The Moment It Breaks
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed, walls: wallsFor(fieldAt(view, now), slot), dash: droppingFor(columnsOf(view.crates)) }),

    draw: (context, view, page) => {
        const { now } = page;
        const columns = columnsOf(view.crates);
        const field = fieldAt(view, now);
        const blasts = Object.values(field.blasts).filter((blast) => now < blast.at + coolFor);
        drawLayer(context, "shortFuse", `floor ${columns}`, (layer) => paintWarehouse(layer, columns));
        drawHarbour(context, now);
        drawLayer(context, "shortFuseCrates", field.crates, (layer) => paintCrates(layer, field.crates));
        for (const blast of blasts) drawBurnt(context, blast, columns, now);
        for (const blast of blasts) drawBlast(context, blast, columns, now);
        // At The End Every Fuse Left Goes Cold
        for (const bomb of Object.values(field.bombs)) drawBomb(context, bomb, columns, Math.min(now, view.endsAt));
        drawLaid(context, view, field, page);
        // Every Blast Lights Up The Hall For A Moment
        for (const { cell, at } of blasts) {
            const light = 1 - (now - at) / 260;
            if (light <= 0) continue;
            const { x, y } = middleOf(cell, columns);
            context.globalAlpha = light;
            drawGlow(context, x, y, 360, colours.warning);
            context.globalAlpha = 1;
        }
        for (const [key, hit] of Object.entries(view.hits)) {
            const spot = page.positions?.[Number(key)];
            if (!spot || !hit) continue;
            if (view.out[Number(key)] === undefined && now < hit.at + safeFor) drawShield(context, spot.x, spot.y, runnerRadius + ringGap);
            // Whose Bomb It Was, Beside What It Cost
            const [popY, age] = [Math.max(top + popRise, spot.y - runnerRadius - gap), now - hit.at];
            drawPop(context, "-1 Life", spot.x, popY, age, colours.danger);
            const share = ease(age / popFor);
            if (share < 1) drawMarker(context, hit.by, spot.x - 64, popY - 9 - share * popRise, markers.small, 1 - share);
        }
    },

    // Out Of Danger First, Then Bombs Crates And Rivals
    bot: (view, page) => {
        if (page.now < view.goAt || view.out[page.slot] !== undefined) return null;
        const field = fieldAt(view, page.now);
        const columns = columnsOf(view.crates);
        const here = cellAt(page.at, columns);
        // A Rival's Bomb Is Noticed Late
        const noticed = Object.fromEntries(Object.entries(field.bombs).filter(([id, bomb]) => bomb.slot === page.slot || page.now > bomb.at - fuseFor + 250 + page.luck(`notice ${id}`) ** 2 * 1900));
        const calmFrom = (burns: number[][]) => (cell: number, at: number) => !burns[cell]?.some((burnsAt) => burnsAt + flameFor > at);
        // At Times It Thinks A Blast Falls A Cell Short
        const beat = Math.floor(page.now / 2500);
        const goAt = view.goAt + (page.luck(`short ${beat}`) < 0.3 ? 10000 : 0);
        const burns = burnsOf({ ...field, goAt, bombs: noticed });
        const calm = calmFrom(burns);
        // Bombs Are In The Way Like Crates
        const paths = Object.values(field.bombs).reduce((crates, { cell }) => `${crates.slice(0, cell)}#${crates.slice(cell + 1)}`, field.crates);
        const toward = (cell: number | null) => middleOf(cell ?? here, columns);
        if (!calm(here, page.now)) return toward(wayTo(paths, burns, here, page.now, calm));
        const reach = reachAt(view.goAt, page.now + fuseFor);
        const rivals = new Set(Object.entries(page.positions).flatMap(([key, spot]) => (spot && Number(key) !== page.slot && view.out[Number(key)] === undefined ? [cellAt(spot, columns)] : [])));
        // Hunts Rivals Half The Time, A Last One Mostly
        const pays = (cell: number, hunting: boolean) => {
            const blast = blastOf(field.crates, { id: -1, slot: page.slot, cell, at: page.now + fuseFor, on: [] }, reach);
            return (!hunting && blast.broken.length > 0) || cellsOf(blast, columns).some((burnt) => rivals.has(burnt));
        };
        const loaded = !Object.values(field.bombs).some((bomb) => bomb.cell === here || (bomb.slot === page.slot && page.now < bomb.at - fuseFor + droppingFor(columns).cooldown));
        if (loaded && pays(here, false)) {
            // Only With A Way Out, Unless It Blunders
            const after = burnsOf({ ...field, goAt, bombs: { ...noticed, [-1]: { id: -1, slot: page.slot, cell: here, at: page.now + fuseFor, on: [] } } });
            if (page.luck(`blunder ${beat}`) < 0.04 || wayTo(paths, after, here, page.now, calmFrom(after)) !== null) return { ...toward(here), dash: true };
        }
        const seek = (hunting: boolean) => wayTo(paths, burns, here, page.now, (cell, at) => cell !== here && calm(cell, at) && page.luck(`taste ${beat} ${cell}`) < 0.6 && pays(cell, hunting));
        return toward((page.luck(`hunt ${beat}`) < (rivals.size > 1 ? 0.5 : 0.85) ? seek(true) : null) ?? seek(false));
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => (view.out[slot] === undefined ? countText(view.lives[slot] ?? 0, "Life", "Lives") : "Out"),

    // The Last Moments Still On Their Way Get Judged
    done: (game, now) => now >= game.endsAt + judgeMost,

    // By Lives, Then Rivals Blasted, Then Time Lasted
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.out[slot] === undefined ? 1000000 + game.lives[slot] * 1000 + game.blasted[slot] : game.out[slot] - game.goAt })),

    resultOf: (game, slot) => (game.out[slot] === undefined ? `${countText(game.lives[slot], "Life", "Lives")} Left` : `Out After ${durationText(game.out[slot] - game.goAt)}`),

    award: (game) => ({
        title: "Backfire",
        lines: ["Their own worst enemy", "Read the fuse, not the instructions"],
        lowest: false,
        entries: game.slots.filter((slot) => game.backfires[slot] > 0).map((slot) => ({ slot, value: game.backfires[slot], text: countText(game.backfires[slot], "Own Blast") })),
    }),
} satisfies MiniGame<ShortFuseGame, ShortFuseView>;
