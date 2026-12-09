import type { MiniGame, MiniGameState, Point, Random, Rectangle } from "../Contract.ts";
import { between, shuffle, whole } from "../Random.ts";
import { runnerRadius, touches, touchesAny } from "../Runner.ts";
import { alphas, boardHeight, boardWidth, colours, drawFinish, durationText, hudHeight, radii, strokes } from "../Theme.ts";

// A Sliding Gate: Its Fixed End, Reach And Rhythm
interface Bar extends Point {
    length: number;
    vertical: boolean;
    period: number;
    phase: number;
}

// Where A Sent Back Runner Lands, Once Past Its Line
interface Checkpoint extends Point {
    line: number;
}

// Wall Along A Cell Edge, With Its Ends' Overhang
interface Piece {
    horizontal: boolean;
    line: number;
    from: number;
    to: number;
    wall: number;
    before: number;
    after: number;
}

interface Maze {
    walls: Rectangle[];
    doors: Rectangle[];
    bars: Bar[];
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

export interface MazeRaceView {
    endsAt: number;
    walls: Rectangle[];
    doors: Rectangle[];
    bars: Bar[];
    checkpoints: Checkpoint[];
    starts: { [slot: number]: Point | undefined };
    reached: { [slot: number]: number | undefined };
    finished: { [slot: number]: number | undefined };
}

export const length = 90000;
// 21 By 12 Cells Of 78 Px From The Top Bar To The Score Pills, y 72 To 1008
export const cell = 78;
export const columns = 21;
export const rows = 12;
export const mazeLeft = 141;
// One Wall Everywhere, So The Whole Maze Is As Tight
export const wall = 16;
export const corridor = cell - wall;
export const doorWidth = 48;
export const stunFor = 500;
export const firstFinishLeft = 20000;
export const barThickness = 14;
export const gridStep = 8;
export const finishLine = mazeLeft + columns * cell + wall / 2;

// Start Spots 40 Px Apart In One Column
const startGap = 40;

// Under The Maze A Fence Like The Top Bar's, Never Drawn, So Nobody Runs Beneath It Under The Score Pills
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

// A Perfect Maze Inside One Third, Carved Depth First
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

// A Gate That Slides Fully Into The Walls And Back
export const barRect = (bar: Bar, time: number): Rectangle | null => {
    const offset = bar.length * 1.25 * Math.sin(((time - bar.phase) / bar.period) * Math.PI * 2);
    const from = Math.max(0, offset);
    const to = Math.min(bar.length, bar.length + offset);
    if (to <= from) return null;
    return bar.vertical ? { x: bar.x - barThickness / 2, y: bar.y + from, width: barThickness, height: to - from } : { x: bar.x + from, y: bar.y - barThickness / 2, width: to - from, height: barThickness };
};

const rectOf = (piece: Piece): Rectangle =>
    piece.horizontal
        ? { x: piece.from - piece.before, y: piece.line - piece.wall / 2, width: piece.to - piece.from + piece.before + piece.after, height: piece.wall }
        : { x: piece.line - piece.wall / 2, y: piece.from - piece.before, width: piece.wall, height: piece.to - piece.from + piece.before + piece.after };

// Wall Pieces On Cell Edges, Merged, Forks Leave A Door
const buildWalls = (open: Set<string>, forkKeys: (string | null)[], startRow: number, exitRow: number) => {
    const pieces: Piece[] = [];
    const doors: Rectangle[] = [];
    const add = (horizontal: boolean, line: number, from: number, key: string | null) => {
        const half = wall / 2;
        if (!forkKeys.includes(key)) {
            pieces.push({ horizontal, line, from, to: from + cell, wall, before: half, after: half });
            return;
        }
        const middle = from + cell / 2;
        pieces.push({ horizontal, line, from, to: middle - doorWidth / 2, wall, before: half, after: 0 });
        pieces.push({ horizontal, line, from: middle + doorWidth / 2, to: from + cell, wall, before: 0, after: half });
        doors.push(rectOf({ horizontal, line, from: middle - doorWidth / 2, to: middle + doorWidth / 2, wall, before: 0, after: 0 }));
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
        if (last && last.horizontal === piece.horizontal && last.line === piece.line && last.wall === piece.wall && last.to === piece.from && last.after && piece.before) {
            last.to = piece.to;
            last.after = piece.after;
        } else merged.push({ ...piece });
    }
    return { walls: merged.map(rectOf), doors };
};

const gridPoint = (index: number) => ({ x: (index % gridColumns) * gridStep + gridStep / 2, y: hudHeight + Math.floor(index / gridColumns) * gridStep + gridStep / 2 });

const gridIndexOf = (point: Point) => {
    const column = Math.min(gridColumns - 1, Math.max(0, Math.floor(point.x / gridStep)));
    const row = Math.min(gridRows - 1, Math.max(0, Math.floor((point.y - hudHeight) / gridStep)));
    return row * gridColumns + column;
};

// Steps Left To The Finish Wherever A Runner Fits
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

// One Seeded Maze, Rebuilt Until Forks, Bars And Solved
export const build = (random: Random): Maze => {
    for (;;) {
        const open = new Set<string>();
        for (const third of [0, 1, 2]) carve(random, open, third);
        // The Way In Moves Too, Never A Corner Row
        const startRow = whole(random, 1, rows - 2);
        // Each Door And The Way Out On The Row Farthest From Where Its Third Is Entered, Counted In Cells Before Any Door Opens (The Owner's Pick Of 9 December 2026)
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
        // A Short Narrow Door Or The Long Wide Way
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
        // Bars Cross Straight Corridors Of The Last Third
        const respawn = cellIndex(2 * thirdColumns, doorRows[1]);
        const straight = path.slice(1, -1).filter((index) => {
            if (thirdOf(index % columns) !== 2 || index === respawn) return false;
            const ways = neighbours(index).filter((next) => open.has(edgeKey(index, next)));
            return ways.length === 2 && (Math.abs(ways[0] - ways[1]) === 2 || Math.abs(ways[0] - ways[1]) === columns * 2);
        });
        if (forks.includes(null) || straight.length < 4) continue;
        const bars = shuffle(random, straight)
            .slice(0, whole(random, 4, 6))
            .map((index) => {
                const column = index % columns;
                const row = Math.floor(index / columns);
                const vertical = open.has(edgeKey(index, index + 1)) && column < columns - 1;
                const half = wall / 2;
                const period = Math.round(between(random, 2000, 2800));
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
        if (startDistance > 0) return { walls, doors, bars, checkpoints, distances, startDistance };
    }
};

// Share Of The Way Done, Nearest Spot A Runner Fits
const progressOf = (game: MazeRaceGame, point: Point) => {
    const middle = gridIndexOf(point);
    let best = -1;
    for (let rowShift = -2; rowShift <= 2; rowShift++) {
        for (let columnShift = -2; columnShift <= 2; columnShift++) {
            const distance = game.distances[middle + rowShift * gridColumns + columnShift] ?? -1;
            if (distance >= 0 && (best < 0 || distance < best)) best = distance;
        }
    }
    return best < 0 ? 0 : Math.max(0, Math.min(1, 1 - best / game.startDistance));
};

export default {
    id: "mazeRace",
    title: "Maze Race",
    rule: "Reach the finish, walls stun, bars send you back",
    blurb: "Race through the maze",
    track: "party",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const maze = build(random);
        const spot = maze.checkpoints[0];
        // The Start Column Moved Whole To Stay Between The Top Bar And The Score Pills
        const half = ((slots.length - 1) / 2) * startGap;
        const centre = Math.min(Math.max(spot.y, hudHeight + runnerRadius + half), boardHeight - hudHeight - runnerRadius - half);
        return {
            slots,
            goAt,
            endsAt: goAt + length,
            ...maze,
            starts: Object.fromEntries(slots.map((slot, place) => [slot, { x: spot.x, y: Math.round(centre + (place - (slots.length - 1) / 2) * startGap) }])),
            runners: Object.fromEntries(slots.map((slot) => [slot, { checkpoint: 0, finished: null, returnAt: null, stunnedUntil: 0, safeUntil: goAt + returnGrace, last: spot }])),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const bars = game.bars.map((bar) => barRect(bar, now)).filter(Boolean) as Rectangle[];
        for (const slot of game.slots) {
            const runner = game.runners[slot];
            const position = positions[slot];
            if (!position || runner.finished !== null) continue;
            // Back To The Last Checkpoint Once The Stun Ends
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
            // Bars Send You Back, Walls Stun In Place
            if (touchesAny(position, clearance, bars)) {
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
                // The First Finish Cuts The Time Left
                game.endsAt = Math.min(game.endsAt, now + firstFinishLeft);
                effects.push({ kind: "sound", name: "finish" });
            }
        }
    },

    view: (game) => ({
        endsAt: game.endsAt,
        walls: game.walls,
        doors: game.doors,
        bars: game.bars,
        checkpoints: game.checkpoints,
        starts: game.starts,
        reached: Object.fromEntries(game.slots.map((slot) => [slot, game.runners[slot].checkpoint])),
        finished: Object.fromEntries(game.slots.filter((slot) => game.runners[slot].finished !== null).map((slot) => [slot, Math.round(game.runners[slot].finished!)])),
    }),

    // Other Runners Show As Faded Ghosts And Never Collide
    marks: (game, now) => Object.fromEntries(game.slots.map((slot) => [slot, { ghost: true, stunned: now < game.runners[slot].stunnedUntil }])),

    // Walls Block On The Page, The Host Stuns On Contact
    control: (view, slot, now) => ({
        mode: "run",
        walls: [...view.walls, floor, ...view.bars.map((bar) => barRect(bar, now)).filter(Boolean) as Rectangle[]],
        at: view.starts[slot] ?? view.checkpoints[0],
        frozen: view.finished[slot] !== undefined,
    }),

    draw: (context, view, page) => {
        context.fillStyle = colours.tonal;
        context.fillRect(0, hudHeight, mazeLeft, boardHeight - hudHeight);
        drawFinish(context, finishLine);
        // Deadly Walls As One Soft Shape, So Overlaps Never Darken
        context.globalAlpha = alphas.faded;
        context.fillStyle = colours.danger;
        context.beginPath();
        for (const wall of view.walls) context.roundRect(wall.x, wall.y, wall.width, wall.height, radii.small);
        context.fill();
        context.globalAlpha = 1;
        context.beginPath();
        for (const bar of view.bars) {
            const rect = barRect(bar, page.now);
            if (rect) context.roundRect(rect.x, rect.y, rect.width, rect.height, radii.small);
        }
        context.fill();
        // Checkpoint Lines Across The Doors Between Thirds
        context.lineWidth = strokes.bold;
        context.lineCap = "round";
        context.strokeStyle = colours.accent;
        context.beginPath();
        for (const checkpoint of view.checkpoints.slice(1)) {
            context.moveTo(checkpoint.line, checkpoint.y - cell / 2 + wall / 2 + 3);
            context.lineTo(checkpoint.line, checkpoint.y + cell / 2 - wall / 2 - 3);
        }
        context.stroke();
    },

    // The Checkpoint Reached, 1 of 3, Short Enough For 10 Pills
    scoreOf: (view, slot) => (view.finished[slot] !== undefined ? durationText(view.finished[slot]) : `${(view.reached[slot] ?? 0) + 1} of ${view.checkpoints.length}`),

    done: (game, now) => now >= game.endsAt || game.slots.every((slot) => game.runners[slot].finished !== null || game.away?.has(slot)),

    // Finish Time First, Then How Far Along The Way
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
        return `${Math.round(progressOf(game, runner.returnAt !== null ? game.checkpoints[runner.checkpoint] : runner.last) * 100)}% Of The Way`;
    },

    award: (game) => ({
        title: "Speedrunner",
        lines: ["Knew the way before the walls did", "Left the maze behind"],
        lowest: true,
        entries: game.slots.filter((slot) => game.runners[slot].finished !== null).map((slot) => ({ slot, value: game.runners[slot].finished!, text: durationText(game.runners[slot].finished!) })),
    }),
} satisfies MiniGame<MazeRaceGame, MazeRaceView>;
