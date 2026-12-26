import type { MiniGame, MiniGameState, Point, Random, Rectangle } from "../Contract.ts";
import { apart, clamp, smooth, tilesOf } from "../Geometry.ts";
import { between, seeded, shuffle, whole } from "../Random.ts";
import { runnerRadius, touches, touchesAny } from "../Runner.ts";
import { type Paint, type Spot, block, finishLine as chequers, disc, dots, flame, line, nightfall, pillar, shadow, shape, torch, tuft, vignette, flood } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, drawGlow, drawLayer, drawSoon, durationText, ease, glideOf, hudHeight, radii, strokes, terrain, strokeGlow, toldAhead } from "../Theme.ts";
import { drawCrete, drawCreteLife, drawFireball, drawHall, drawRod, drawThreshold } from "../Toy/Places/MazeRace.ts";

interface Bar extends Point {
    length: number;
    vertical: boolean;
    period: number;
    phase: number;
}

interface Orb {
    way: Point[];
    period: number;
    phase: number;
}

interface Checkpoint extends Point {
    line: number;
}

interface Piece {
    horizontal: boolean;
    line: number;
    from: number;
    to: number;
    before: number;
    after: number;
}

interface Maze {
    walls: Rectangle[];
    doors: Rectangle[];
    bars: Bar[];
    orbs: Orb[];
    checkpoints: Checkpoint[];
    distances: Int32Array;
    startDistance: number;
}

interface MazeRunner {
    checkpoint: number;
    finished: number | null;
    returnAt: number | null;
    stunnedUntil: number;
    safeUntil: number;
    last: Point;
}

export interface MazeRaceGame extends MiniGameState, Maze {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    runners: { [slot: number]: MazeRunner };
}

interface MazeRaceView {
    endsAt: number;
    walls: Rectangle[];
    bars: Bar[];
    orbs: Orb[];
    checkpoints: Checkpoint[];
    starts: { [slot: number]: Point | undefined };
    reached: { [slot: number]: number | undefined };
    finished: { [slot: number]: number | undefined };
}

const length = 90000;
export const cell = 78;
export const columns = 21;
export const rows = 12;
export const mazeLeft = 141;
export const wall = 16;
export const corridor = cell - wall;
export const doorWidth = 48;
export const stunFor = 500;
export const firstFinishLeft = 20000;
const barThickness = 14;
const fewestBars = 7;
const mostBars = 10;
const orbRadius = 13;
const orbSpeed = 220;
export const fewestOrbs = 3;
export const mostOrbs = 5;

const sight = 150;
const gridStep = 8;
export const finishLine = mazeLeft + columns * cell + wall / 2;

const startGap = 40;

export const floor: Rectangle = { x: 0, y: hudHeight + rows * cell + wall / 2, width: boardWidth, height: boardHeight };
const thirdColumns = columns / 3;
const clearance = runnerRadius + 1;
const returnGrace = 300;
const gridColumns = boardWidth / gridStep;
const gridRows = (boardHeight - hudHeight) / gridStep;
const steps = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
];

const cellIndex = (column: number, row: number) => row * columns + column;
const thirdOf = (column: number) => Math.min(2, Math.floor(column / thirdColumns));
const edgeKey = (first: number, second: number) => (first < second ? `${first}:${second}` : `${second}:${first}`);
const rowMiddle = (row: number) => hudHeight + (row + 0.5) * cell;

const neighbours = (index: number) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return steps
        .map(([moveX, moveY]) => [column + moveX, row + moveY])
        .filter(([nextColumn, nextRow]) => nextColumn >= 0 && nextColumn < columns && nextRow >= 0 && nextRow < rows)
        .map(([nextColumn, nextRow]) => cellIndex(nextColumn, nextRow));
};

const carve = (random: Random, open: Set<string>, third: number) => {
    const begin = cellIndex(third * thirdColumns + whole(random, 0, thirdColumns - 1), whole(random, 0, rows - 1));
    const visited = new Set([begin]);
    const stack = [begin];
    while (stack.length) {
        const current = stack.at(-1)!;
        const choices = neighbours(current).filter((next) => thirdOf(next % columns) === third && !visited.has(next));
        if (!choices.length) {
            stack.pop();
            continue;
        }
        const next = choices[Math.floor(random() * choices.length)];
        open.add(edgeKey(current, next));
        visited.add(next);
        stack.push(next);
    }
};

const cellPath = (open: Set<string>, from: number, to: number) => {
    const previous = new Map([[from, -1]]);
    const queue = [from];
    while (queue.length && !previous.has(to)) {
        const current = queue.shift()!;
        for (const next of neighbours(current)) {
            if (open.has(edgeKey(current, next)) && !previous.has(next)) {
                previous.set(next, current);
                queue.push(next);
            }
        }
    }
    const path: number[] = [];
    for (let current = to; current !== -1; current = previous.get(current)!) path.unshift(current);
    return path;
};

const offsetOf = (bar: Bar, time: number) => bar.length * 1.25 * Math.sin(((time - bar.phase) / bar.period) * Math.PI * 2);

export const barRect = (bar: Bar, time: number): Rectangle | null => {
    const offset = offsetOf(bar, time);
    const from = Math.max(0, offset);
    const to = Math.min(bar.length, bar.length + offset);
    if (to <= from) return null;
    return bar.vertical ? { x: bar.x - barThickness / 2, y: bar.y + from, width: barThickness, height: to - from } : { x: bar.x + from, y: bar.y - barThickness / 2, width: to - from, height: barThickness };
};

const barsAt = (bars: readonly Bar[], time: number) => bars.flatMap((bar) => barRect(bar, time) ?? []);

export const orbAt = (orb: Orb, time: number): Point => {
    const share = (((time - orb.phase) / orb.period) % 1 + 1) % 1;
    const along = (share < 0.5 ? share * 2 : 2 - share * 2) * (orb.way.length - 1);
    const place = Math.min(Math.floor(along), orb.way.length - 2);
    const [from, to] = [orb.way[place], orb.way[place + 1]];
    return { x: from.x + (to.x - from.x) * (along - place), y: from.y + (to.y - from.y) * (along - place) };
};

const { centreOf: middleOf } = tilesOf(mazeLeft, hudHeight, cell, columns, rows);

const placeOrbs = (random: Random, open: Set<string>, path: number[]): Orb[] => {
    const deepest = (from: number, behind: number, room: number): number[] => {
        const nexts = room > 1 ? neighbours(from).filter((next) => next !== behind && open.has(edgeKey(from, next))) : [];
        const ways = nexts.map((next) => deepest(next, from, room - 1));
        return [from, ...ways.reduce((longest, way) => (way.length > longest.length ? way : longest), [])];
    };
    const middle = path.filter((index) => thirdOf(index % columns) === 1);
    const taken = new Set<number>();
    const orbs: Orb[] = [];
    for (const place of shuffle(
        random,
        middle.map((index, order) => order).slice(3, -1),
    )) {
        if (orbs.length === mostOrbs) break;
        const sides = neighbours(middle[place]).filter((next) => open.has(edgeKey(middle[place], next)) && !path.includes(next));
        const branch = sides.map((side) => deepest(side, middle[place], 3)).find((way) => way.length > 1);
        const shared = (random() < 0.5 ? middle.slice(Math.max(3, place - 2), place + 1).reverse() : middle.slice(place, place + 3)).filter((index) => index !== undefined);
        if (!branch || shared.length < 2 || shared.some((index) => taken.has(index))) continue;
        for (const index of shared) taken.add(index);
        const cells = [...branch.reverse(), ...shared];
        const period = Math.round((((cells.length - 1) * cell * 2) / (orbSpeed * between(random, 0.8, 1))) * 1000);
        orbs.push({ way: cells.map(middleOf), period, phase: Math.round(random() * period) });
    }
    return orbs;
};

const rectOf = (piece: Piece): Rectangle =>
    piece.horizontal
        ? { x: piece.from - piece.before, y: piece.line - wall / 2, width: piece.to - piece.from + piece.before + piece.after, height: wall }
        : { x: piece.line - wall / 2, y: piece.from - piece.before, width: wall, height: piece.to - piece.from + piece.before + piece.after };

const buildWalls = (open: Set<string>, forkKeys: (string | null)[], startRow: number, exitRow: number) => {
    const pieces: Piece[] = [];
    const doors: Rectangle[] = [];
    const add = (horizontal: boolean, line: number, from: number, key: string | null) => {
        const half = wall / 2;
        if (!forkKeys.includes(key)) {
            pieces.push({ horizontal, line, from, to: from + cell, before: half, after: half });
            return;
        }
        const middle = from + cell / 2;
        pieces.push({ horizontal, line, from, to: middle - doorWidth / 2, before: half, after: 0 });
        pieces.push({ horizontal, line, from: middle + doorWidth / 2, to: from + cell, before: 0, after: half });
        doors.push(rectOf({ horizontal, line, from: middle - doorWidth / 2, to: middle + doorWidth / 2, before: 0, after: 0 }));
    };
    for (let column = 0; column <= columns; column++) {
        for (let row = 0; row < rows; row++) {
            const inside = column > 0 && column < columns;
            const key = inside ? edgeKey(cellIndex(column - 1, row), cellIndex(column, row)) : null;
            const passage = column === 0 ? row === startRow : column === columns ? row === exitRow : open.has(key!);
            if (!passage) add(false, mazeLeft + column * cell, hudHeight + row * cell, key);
        }
    }
    for (let row = 0; row <= rows; row++) {
        for (let column = 0; column < columns; column++) {
            const key = row > 0 && row < rows ? edgeKey(cellIndex(column, row - 1), cellIndex(column, row)) : null;
            if (!key || !open.has(key)) add(true, hudHeight + row * cell, mazeLeft + column * cell, key);
        }
    }
    pieces.sort((first, second) => Number(first.horizontal) - Number(second.horizontal) || first.line - second.line || first.from - second.from);
    const merged: Piece[] = [];
    for (const piece of pieces) {
        const last = merged.at(-1);
        if (last && last.horizontal === piece.horizontal && last.line === piece.line && last.to === piece.from && last.after && piece.before) {
            last.to = piece.to;
            last.after = piece.after;
        } else merged.push({ ...piece });
    }
    return { walls: merged.map(rectOf), doors };
};

const gridPoint = (index: number) => ({ x: (index % gridColumns) * gridStep + gridStep / 2, y: hudHeight + Math.floor(index / gridColumns) * gridStep + gridStep / 2 });

const gridIndexOf = (point: Point) => {
    const column = clamp(Math.floor(point.x / gridStep), 0, gridColumns - 1);
    const row = clamp(Math.floor((point.y - hudHeight) / gridStep), 0, gridRows - 1);
    return row * gridColumns + column;
};

const distancesToFinish = (walls: Rectangle[]) => {
    const free = new Uint8Array(gridColumns * gridRows);
    for (let index = 0; index < free.length; index++) {
        const point = gridPoint(index);
        free[index] = point.x >= runnerRadius && point.x <= boardWidth - runnerRadius && point.y >= hudHeight + runnerRadius && point.y <= boardHeight - runnerRadius ? 1 : 0;
    }
    for (const wall of walls) {
        const fromColumn = Math.max(0, Math.floor((wall.x - clearance) / gridStep));
        const toColumn = Math.min(gridColumns - 1, Math.floor((wall.x + wall.width + clearance) / gridStep));
        const fromRow = Math.max(0, Math.floor((wall.y - clearance - hudHeight) / gridStep));
        const toRow = Math.min(gridRows - 1, Math.floor((wall.y + wall.height + clearance - hudHeight) / gridStep));
        for (let row = fromRow; row <= toRow; row++) {
            for (let column = fromColumn; column <= toColumn; column++) {
                const index = row * gridColumns + column;
                if (free[index] && touches(gridPoint(index), clearance, wall)) free[index] = 0;
            }
        }
    }
    const distances = new Int32Array(free.length).fill(-1);
    const queue = new Int32Array(free.length);
    let head = 0;
    let tail = 0;
    for (let index = 0; index < free.length; index++) {
        if (free[index] && gridPoint(index).x > finishLine) {
            distances[index] = 0;
            queue[tail++] = index;
        }
    }
    while (head < tail) {
        const current = queue[head++];
        const column = current % gridColumns;
        const nexts = [column > 0 ? current - 1 : -1, column < gridColumns - 1 ? current + 1 : -1, current - gridColumns, current + gridColumns];
        for (const next of nexts) {
            if (next < 0 || next >= free.length || !free[next] || distances[next] >= 0) continue;
            distances[next] = distances[current] + 1;
            queue[tail++] = next;
        }
    }
    return distances;
};

export const build = (random: Random): Maze => {
    for (;;) {
        const open = new Set<string>();
        for (const third of [0, 1, 2]) carve(random, open, third);
        const startRow = whole(random, 1, rows - 2);
        const farthest = (entry: number, column: number) => {
            const away = [...Array(rows).keys()].map((row) => cellPath(open, entry, cellIndex(column, row)).length);
            return away.indexOf(Math.max(...away));
        };
        const firstDoor = farthest(cellIndex(0, startRow), thirdColumns - 1);
        const doorRows = [firstDoor, farthest(cellIndex(thirdColumns, firstDoor), thirdColumns * 2 - 1)];
        const exitRow = farthest(cellIndex(thirdColumns * 2, doorRows[1]), columns - 1);
        doorRows.forEach((row, index) => open.add(edgeKey(cellIndex((index + 1) * thirdColumns - 1, row), cellIndex((index + 1) * thirdColumns, row))));
        const path = cellPath(open, cellIndex(0, startRow), cellIndex(columns - 1, exitRow));
        const order = new Map(path.map((index, place) => [index, place]));
        const forks = [0, 1].map((third) => {
            const choices: string[] = [];
            for (const index of path) {
                if (thirdOf(index % columns) !== third) continue;
                for (const next of neighbours(index)) {
                    if (next > index && thirdOf(next % columns) === third && order.has(next) && !open.has(edgeKey(index, next)) && Math.abs(order.get(next)! - order.get(index)!) >= 6) choices.push(edgeKey(index, next));
                }
            }
            return choices.length ? choices[Math.floor(random() * choices.length)] : null;
        });
        const respawn = cellIndex(2 * thirdColumns, doorRows[1]);
        const straight = path.slice(1, -1).filter((index) => {
            if (thirdOf(index % columns) !== 2 || index === respawn) return false;
            const ways = neighbours(index).filter((next) => open.has(edgeKey(index, next)));
            return ways.length === 2 && (Math.abs(ways[0] - ways[1]) === 2 || Math.abs(ways[0] - ways[1]) === columns * 2);
        });
        const orbs = placeOrbs(random, open, path);
        if (forks.includes(null) || straight.length < fewestBars || orbs.length < fewestOrbs) continue;
        const bars = shuffle(random, straight)
            .slice(0, whole(random, fewestBars, mostBars))
            .map((index) => {
                const column = index % columns;
                const row = Math.floor(index / columns);
                const vertical = open.has(edgeKey(index, index + 1)) && column < columns - 1;
                const half = wall / 2;
                const period = Math.round(between(random, 1500, 2300));
                const phase = Math.round(random() * period);
                return vertical
                    ? { x: mazeLeft + (column + 0.5) * cell, y: hudHeight + row * cell + half, length: corridor, vertical, period, phase }
                    : { x: mazeLeft + column * cell + half, y: rowMiddle(row), length: corridor, vertical, period, phase };
            });
        const { walls, doors } = buildWalls(open, forks, startRow, exitRow);
        const distances = distancesToFinish([...walls, floor]);
        const checkpoints = [
            { x: mazeLeft / 2, y: rowMiddle(startRow), line: 0 },
            { x: mazeLeft + (thirdColumns + 0.5) * cell, y: rowMiddle(doorRows[0]), line: mazeLeft + thirdColumns * cell },
            { x: mazeLeft + (thirdColumns * 2 + 0.5) * cell, y: rowMiddle(doorRows[1]), line: mazeLeft + thirdColumns * 2 * cell },
        ];
        const startDistance = distances[gridIndexOf(checkpoints[0])];
        if (startDistance > 0) return { walls, doors, bars, orbs, checkpoints, distances, startDistance };
    }
};

const known = new WeakMap<Rectangle[], Int32Array>();

const progressOf = (game: MazeRaceGame, point: Point) => {
    const middle = gridIndexOf(point);
    let best = -1;
    for (let rowShift = -2; rowShift <= 2; rowShift++) {
        for (let columnShift = -2; columnShift <= 2; columnShift++) {
            const distance = game.distances[middle + rowShift * gridColumns + columnShift] ?? -1;
            if (distance >= 0 && (best < 0 || distance < best)) best = distance;
        }
    }
    return best < 0 ? 0 : clamp(1 - best / game.startDistance, 0, 1);
};

const traceWalls = (context: Paint, walls: readonly Rectangle[], inset = 0) => {
    context.beginPath();
    for (const each of walls) context.roundRect(each.x + inset, each.y + inset, each.width - inset * 2, each.height - inset * 2, radii.small - inset);
};

const openRowAt = (walls: readonly Rectangle[], x: number) => [...Array(rows).keys()].find((row) => !walls.some((each) => each.x <= x && each.x + each.width >= x && each.y <= rowMiddle(row) && each.y + each.height >= rowMiddle(row))) ?? 0;

const paintGate = (context: Paint, y: number) => {
    const [left, right] = [finishLine + 52, boardWidth + 20];
    shadow(context, (left + right) / 2, y + 62, 70);
    block(context, colours.chrome, left + 12, y - 66, right - left - 24, 130, 0);
    block(context, colours.goodTonal, left + 12, y - 66, right - left - 24, 130, 0);
    for (const x of [left, right - 46]) {
        block(context, terrain.slab, x, y - 78, 26, 144, 3);
        block(context, terrain.shadow, x + 15, y - 78, 11, 144, 3);
        for (let course = 0; course < 5; course++) block(context, terrain.shadow, x, y - 52 + course * 26, 26, 3, 0);
        block(context, terrain.ruin, x - 5, y + 56, 36, 12, 3);
    }
    block(context, terrain.ruin, left - 10, y - 102, right - left, 28, 4);
    block(context, terrain.slab, left - 10, y - 102, right - left, 10, 4);
    for (let mark = 0; mark < 5; mark++) disc(context, terrain.moss, left + 4 + mark * 23, y - 82, 5, 4);
    shape(context, terrain.slab, [[left + 8, y - 100], [left + 44, y - 126], [right - 30, y - 126], [right, y - 100]]);
};

const paintMaze = (context: Paint, view: MazeRaceView) => {
    const random = seeded(view.bars[0].phase + 7);
    flood(context, terrain.wall);
    const size = cell / 2;
    for (let row = -1; row < boardHeight / size; row++)
        for (let x = mazeLeft - size * 4 - (row % 2 ? size / 2 : 0); x < boardWidth; x += size) {
            const wide = random() < 0.25 ? size * 2 : size;
            const y = hudHeight + row * size;
            block(context, alpha(random() < 0.7 ? terrain.stone : terrain.ruin, between(random, 0.4, 0.85)), x + 1.5, y + 1.5, wide - 3, size - 3, 5);
            if (random() < 0.1) line(context, alpha(colours.chrome, alphas.faded), 1.5, [[x + random() * size, y + 4], [x + random() * size, y + size / 2], [x + random() * size, y + size - 4]]);
            x += wide - size;
        }
    for (let patch = 0; patch < 190; patch++) {
        const [x, y] = [random() * boardWidth, random() * boardHeight];
        for (let leaf = 0; leaf < 5; leaf++) disc(context, alpha(random() < 0.6 ? terrain.moss : terrain.lichen, 0.6), x + between(random, -20, 20), y + between(random, -10, 10), between(random, 3, 9), between(random, 2, 5));
    }
    const entry = rowMiddle(openRowAt(view.walls, mazeLeft));
    const growth = mazeLeft - wall / 2;
    for (let bush = 0; bush < 60; bush++) {
        const [x, y] = [random() ** 2 * 60, random() * boardHeight];
        if (Math.abs(y - entry) < 70) continue;
        for (const [colour, share] of [[terrain.thicket, 1], [terrain.canopy, 0.72], [terrain.crown, 0.4]] as const) disc(context, colour, x - (1 - share) * 8, y - (1 - share) * 10, 30 * share, 22 * share);
    }
    for (let blade = 0; blade < 26; blade++) tuft(context, terrain.moss, between(random, 50, growth - 12), random() * boardHeight, between(random, 0.7, 1.1));
    for (const [x, y] of [[34, entry - 128], [34, entry + 150]]) if (y > 150 && y < 960) pillar(context, x, y, 62);
    nightfall(context, 0.26, 0.22);
    for (const [x, y] of torchesOf(view)) torch(context, x, y);
    chequers(context, finishLine);
    paintGate(context, rowMiddle(openRowAt(view.walls, finishLine - wall / 2)));
    vignette(context, 0.3);
    traceWalls(context, view.walls);
    context.lineJoin = "round";
    strokeGlow(context, colours.danger, [[36, 0.05], [20, 0.07], [9, 0.1]]);
    for (const [inset, shades] of [
        [0, [colours.danger]],
        [2.5, [colours.chrome, alpha(colours.danger, 0.46)]],
        [5, [alpha(colours.chrome, 0.4)]],
    ] as const) {
        traceWalls(context, view.walls, inset);
        for (const shade of shades) {
            context.fillStyle = shade;
            context.fill();
        }
    }
};

const paintEmbers = (context: Paint, walls: readonly Rectangle[]) => {
    const random = seeded(97);
    for (const each of walls) {
        const along = each.width > each.height;
        const length = Math.max(each.width, each.height) - wall;
        const at = (far: number, aside: number): Spot => (along ? [each.x + wall / 2 + far, each.y + wall / 2 + aside] : [each.x + wall / 2 + aside, each.y + wall / 2 + far]);
        for (let from = 0; from < length; from += between(random, 22, 46)) {
            const crack = [0, 7, 14, 21].map((step) => at(Math.min(length, from + step), between(random, -3, 3)));
            line(context, alpha(terrain.lava, alphas.soft), 6, crack);
            line(context, colours.warning, 2.5, crack);
        }
    }
};

const torchesOf = (view: MazeRaceView): Spot[] => {
    const exit = rowMiddle(openRowAt(view.walls, finishLine - wall / 2));
    return [[22, 150], [22, 990], ...([[1886, exit - 150], [1886, exit + 150]] as const).filter(([, y]) => y > 130 && y < 1000)];
};

const drawSparks = (context: Paint, walls: readonly Rectangle[], now: number) => {
    for (const [first, colour] of [colours.warning, terrain.lava, terrain.lava].entries()) dots(context, alpha(colour, 0.7), Array.from({ length: 20 }, (_, third) => {
        const spark = first + third * 3;
        const turn = now / 1600 + spark * 0.618;
        const rise = turn % 1;
        const each = walls[(Math.floor(turn) * 31 + spark * 17) % walls.length];
        const share = (spark * 0.271 + Math.floor(turn) * 0.37) % 1;
        return [each.x + each.width * share + Math.sin(rise * 5 + spark) * 4, each.y + each.height * share - rise * 22, (2.4 - rise) * Math.sqrt(Math.sin(rise * Math.PI))] as const;
    }));
};

const drawBars = (context: Paint, bars: readonly Bar[], now: number) => {
    const rects = barsAt(bars, now);
    traceWalls(context, rects);
    strokeGlow(context, colours.danger, [[22, 0.12], [10, 0.22]]);
    context.fillStyle = colours.danger;
    context.fill();
    context.fillStyle = alpha(colours.warning, alphas.others);
    context.beginPath();
    for (const rect of rects) if (Math.min(rect.width, rect.height) > 8) context.roundRect(rect.x + 4, rect.y + 4, rect.width - 8, rect.height - 8, strokes.thin);
    context.fill();
};

const openFor = 260;
let sights: (Point & { since: number; until: number })[] = [];
const sightsOf = (own: Point | null, now: number, reach: number) => {
    const last = sights.at(-1);
    if (last && last.since > now) sights = [];
    if (own && last?.until === Infinity && last.since <= now && apart(last, own) < sight * 0.7) Object.assign(last, { x: own.x, y: own.y });
    else {
        if (last) last.until = Math.min(last.until, now);
        if (own) sights.push({ x: own.x, y: own.y, since: now, until: Infinity });
    }
    sights = sights.filter(({ until }) => now < until + openFor);
    return sights.map(({ x, y, since, until }) => ({ x, y, reach: reach * Math.min(ease((now - since) / openFor), 1 - ease((now - until) / openFor)) }));
};

const drawOrb = (context: Paint, orb: Orb, now: number, isToys: boolean) => {
    const { x, y } = orbAt(orb, now);
    drawGlow(context, x, y, orbRadius * 3.6, colours.danger);
    for (let step = 5; step > 0; step--) {
        const behind = orbAt(orb, now - step * 34);
        context.globalAlpha = 0.8 - step * 0.13;
        drawGlow(context, behind.x + Math.sin(now / 60 + step * 2) * 2, behind.y + Math.cos(now / 70 + step) * 2, orbRadius * (1.9 - step * 0.2), step > 2 ? colours.danger : terrain.lava);
    }
    context.globalAlpha = 1;
    if (isToys && drawFireball(context, x, y, now)) return;
    disc(context, colours.danger, x, y, orbRadius);
    disc(context, terrain.lava, x, y + 1, orbRadius * 0.72);
    disc(context, colours.warning, x + Math.sin(now / 110) * 2, y + 1 + Math.cos(now / 130) * 2, orbRadius * 0.42);
};

export default {
    id: "mazeRace",
    title: "Maze Race",
    rules: ["Reach the finish first", "Walls stun you", "Red bars and orbs send you back"],
    blurb: "Race through the maze",
    track: "party",
    mouse: "run",
    air: "fireflies",
    level: true,

    start: (slots, random, goAt) => {
        const maze = build(random);
        const spot = maze.checkpoints[0];
        const half = ((slots.length - 1) / 2) * startGap;
        const centre = clamp(spot.y, hudHeight + runnerRadius + half, boardHeight - hudHeight - runnerRadius - half);
        return {
            slots,
            goAt,
            endsAt: goAt + length,
            ...maze,
            starts: Object.fromEntries(shuffle(random, slots).map((slot, place) => [slot, { x: spot.x, y: Math.round(centre + (place - (slots.length - 1) / 2) * startGap) }])),
            runners: Object.fromEntries(slots.map((slot) => [slot, { checkpoint: 0, finished: null, returnAt: null, stunnedUntil: 0, safeUntil: goAt + returnGrace, last: spot }])),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const bars = barsAt(game.bars, now);
        const orbs = game.orbs.map((orb) => orbAt(orb, now));
        for (const slot of game.slots) {
            const runner = game.runners[slot];
            const position = positions[slot];
            if (!position || runner.finished !== null) continue;
            if (runner.returnAt !== null) {
                if (now < runner.returnAt) continue;
                const spot = game.checkpoints[runner.checkpoint];
                effects.push({ slot, kind: "snap", x: spot.x, y: spot.y });
                runner.returnAt = null;
                runner.safeUntil = now + returnGrace;
                runner.last = spot;
                continue;
            }
            if (now < runner.safeUntil) continue;
            runner.last = { x: position.x, y: position.y };
            if (touchesAny(position, clearance, bars) || orbs.some((orb) => apart(orb, position) < runnerRadius + orbRadius)) {
                runner.returnAt = now + stunFor;
                runner.stunnedUntil = now + stunFor;
                effects.push({ slot, kind: "stun", until: now + stunFor });
                effects.push({ kind: "sound", name: "miss", slot });
                continue;
            }
            if (touchesAny(position, clearance, game.walls)) {
                runner.stunnedUntil = now + stunFor;
                runner.safeUntil = now + stunFor + returnGrace;
                effects.push({ slot, kind: "stun", until: now + stunFor });
                effects.push({ kind: "sound", name: "miss", slot });
                continue;
            }
            while (runner.checkpoint < game.checkpoints.length - 1 && position.x > game.checkpoints[runner.checkpoint + 1].line) runner.checkpoint += 1;
            if (position.x > finishLine) {
                runner.finished = now - game.goAt;
                game.endsAt = Math.min(game.endsAt, now + firstFinishLeft);
                effects.push({ kind: "sound", name: "finish" });
            }
        }
    },

    view: (game) => ({
        endsAt: game.endsAt,
        walls: game.walls,
        bars: game.bars,
        orbs: game.orbs,
        checkpoints: game.checkpoints,
        starts: game.starts,
        reached: Object.fromEntries(game.slots.map((slot) => [slot, game.runners[slot].checkpoint])),
        finished: Object.fromEntries(game.slots.filter((slot) => game.runners[slot].finished !== null).map((slot) => [slot, Math.round(game.runners[slot].finished!)])),
    }),

    marks: (game, now) => Object.fromEntries(game.slots.map((slot) => [slot, { ghost: true, stunned: now < game.runners[slot].stunnedUntil }])),

    control: (view, slot, now) => ({
        mode: "run",
        walls: [...view.walls, floor, ...barsAt(view.bars, now)],
        at: view.starts[slot] ?? view.checkpoints[0],
        frozen: view.finished[slot] !== undefined,
    }),

    draw: (context, view, page) => {
        const maze = `${view.walls.length} ${view.bars[0].phase} ${view.orbs[0].phase}`;
        const plan = { key: maze, walls: view.walls, entry: rowMiddle(openRowAt(view.walls, mazeLeft)), exit: rowMiddle(openRowAt(view.walls, finishLine - wall / 2)) };
        const isToys = drawCrete(context, plan, page.now);
        if (!isToys) {
            drawLayer(context, "mazeRace", maze, (layer) => paintMaze(layer, view), 2.0);
            context.globalAlpha = 0.6 + 0.3 * Math.sin(page.now / 700);
            drawLayer(context, "mazeRaceEmbers", maze, (layer) => paintEmbers(layer, view.walls));
            context.globalAlpha = 1;
        }
        drawSparks(context, view.walls, page.now);
        if (!isToys || !view.bars.every((bar) => drawRod(context, bar, offsetOf(bar, page.now)))) drawBars(context, view.bars, page.now);
        const you = page.you ?? page.slot ?? -1;
        const own = view.starts[you] && view.finished[you] === undefined ? (page.positions?.[you] ?? view.starts[you]) : null;
        const flicker = sight + Math.sin(page.now / 170) * 3 + Math.sin(page.now / 97) * 2;
        const holes = sightsOf(own, page.now, flicker);
        const dark = smooth(glideOf("maze roof", own !== null, page.now, openFor));
        if (dark && isToys) drawHall(context, holes, dark);
        else if (dark && holes.length) {
            const { x, y } = holes[holes.length - 1];
            const night = context.createRadialGradient(x, y, flicker * 0.55, x, y, flicker);
            night.addColorStop(0, alpha(colours.chrome, 0));
            night.addColorStop(1, colours.chrome);
            context.save();
            context.beginPath();
            context.roundRect(mazeLeft + thirdColumns * cell + wall / 2, hudHeight, thirdColumns * cell - wall, rows * cell + wall / 2, radii.panel);
            context.clip();
            context.globalAlpha = alphas.faded * dark;
            drawGlow(context, x, y, flicker, colours.warning);
            context.globalAlpha = dark;
            context.fillStyle = night;
            context.fillRect(mazeLeft, hudHeight, boardWidth, boardHeight);
            dots(context, alpha(terrain.lava, 0.24), Array.from({ length: 18 }, (_, ash) => {
                const rise = (page.now / (9000 + ash * 400) + ash * 0.618) % 1;
                return [mazeLeft + thirdColumns * cell + 30 + ((ash * 149) % 490) + Math.sin(page.now / 1500 + ash) * 18, boardHeight - 60 - rise * 940, 2 * Math.sqrt(Math.sin(rise * Math.PI))] as const;
            }));
            context.restore();
        }
        const thresholds = view.checkpoints.slice(1);
        if (!isToys || !thresholds.every(({ line, y }) => drawThreshold(context, line, y))) {
            context.lineCap = "round";
            context.beginPath();
            for (const checkpoint of thresholds) {
                context.moveTo(checkpoint.line, checkpoint.y - cell / 2 + wall / 2 + 3);
                context.lineTo(checkpoint.line, checkpoint.y + cell / 2 - wall / 2 - 3);
            }
            strokeGlow(context, colours.accent, [[24, 0.1], [14, 0.2], [strokes.bold, 1]]);
        }
        for (const orb of view.orbs) drawOrb(context, orb, page.now, isToys);
        if (isToys) drawCreteLife(context, plan, page.now);
        else for (const [x, y] of torchesOf(view)) flame(context, x, y - 30, page.now);
        if (Object.keys(view.finished).length) drawSoon(context, "20s Left", view.endsAt - firstFinishLeft + toldAhead - page.now);
    },

    bot: (view, { now, at, luck }) => {
        let distances = known.get(view.walls);
        if (!distances) known.set(view.walls, (distances = distancesToFinish([...view.walls, floor])));
        const here = thirdOf((at.x - mazeLeft) / cell);
        if (luck(Math.floor(now / 600)) < [0.35, 0.55, 0.4][here]) return null;
        const around = (index: number) => [-1, 0, 1].flatMap((row) => [-1, 0, 1].map((column) => index + row * gridColumns + column)).filter((index) => (distances[index] ?? -1) >= 0);
        const downhill = (index: number) => around(index).reduce((best, next) => (distances[best] < 0 || distances[next] < distances[best] ? next : best), index);
        let index = gridIndexOf(at);
        for (let step = 0; step < 3; step++) index = downhill(index);
        const next = gridPoint(index);
        const bars = view.bars.some((bar) => [0, 150, 300].some((ahead) => {
            const rect = barRect(bar, now + ahead);
            return rect && touches(next, runnerRadius + 12, rect);
        }));
        const orbs = view.orbs.some((orb) => [0, 250, 500].some((ahead) => {
            const spot = orbAt(orb, now + ahead);
            return apart(spot, next) < runnerRadius + orbRadius + 20;
        }));
        return bars || orbs ? null : next;
    },

    scoreOf: (view, slot) => (view.finished[slot] !== undefined ? durationText(view.finished[slot]) : `${(view.reached[slot] ?? 0) + 1} of ${view.checkpoints.length}`),

    done: (game, now) => now >= game.endsAt || game.slots.every((slot) => game.runners[slot].finished !== null || game.away?.has(slot)),

    standings: (game) =>
        game.slots.map((slot) => {
            const runner = game.runners[slot];
            if (runner.finished !== null) return { slot, score: 1000000 - runner.finished };
            const spot = runner.returnAt !== null ? game.checkpoints[runner.checkpoint] : runner.last;
            return { slot, score: Math.round(progressOf(game, spot) * 1000) };
        }),

    resultOf: (game, slot) => {
        const runner = game.runners[slot];
        if (runner.finished !== null) return durationText(runner.finished);
        return `${Math.round(progressOf(game, runner.returnAt !== null ? game.checkpoints[runner.checkpoint] : runner.last) * 100)}% of the Way`;
    },

    award: (game) => ({
        title: "Speedrunner",
        lines: ["Knew the way before the walls did", "Left the maze behind"],
        lowest: true,
        entries: game.slots.filter((slot) => game.runners[slot].finished !== null).map((slot) => ({ slot, value: game.runners[slot].finished!, text: durationText(game.runners[slot].finished!) })),
    }),
} satisfies MiniGame<MazeRaceGame, MazeRaceView>;
