import type { BySlot, DrawPage, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { luckyFor } from "../CursorParty/Lucky.ts";
import { clamp, mix, smooth, tilesOf } from "../Geometry.ts";
import { type Corner, outlinesOf, traceSoft } from "../Outline.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, newSeed, pick, seeded, shuffle, whole } from "../Random.ts";
import { allHidden, answerFor, answerSlack, zeros } from "../Rounds.ts";
import { type Paint, type Spot, block, disc, fireball, flood, line, ring, shade, shadow, shape, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, daylight, domed, drawFinds, drawGlow, drawJoined, drawLayer, drawPlate, drawProgressRing, drawSoon, ease, fadeFor, gap, pillsAt, pointerSize, popRise, pressFor, shownFor, sizes, strokes, terrain, toldAhead } from "../Theme.ts";
import { flavours, jellyBomb, keepJellies, showDrop, showJelly } from "../Toy/Jellies.ts";
import { frosty, layShop, stirShop } from "../Toy/Places/JellyPop.ts";
import { recorded } from "../Toy/Record.ts";
import { drawPuff, steam } from "../Toy/Smoke.ts";
import { drawToyLayer, hasToys, layAhead } from "../Toy/Toys.ts";

type Swap = readonly [cell: number, to: number, at: number];

export interface Bench {
    slot: number;
    swaps: Swap[];
    picked: readonly [cell: number, at: number] | null;
    heard: number;
}

interface Row {
    kind: number;
    cells: number[];
    pays: number;
}

export interface Turn {
    at: number;
    free: number;
    box: number[];
    behind: number[];
    swap: readonly number[];
    missed: boolean;
    gone: number[];
    fresh: number[];
    rows: Row[];
    step: number;
    made: number;
}

export interface Plan {
    goAt: number;
    seed: number;
    layouts: number[];
}

export interface JellyPopGame extends MiniGameState, Plan {
    looks: string;
    benches: { [slot: number]: Bench };
    points: BySlot;
    longest: BySlot;
    hits: { [slot: number]: readonly [at: number, pays: number] };
    paidTill: number;
    leader: number;
}

interface JellyPopView extends Plan {
    endsAt: number;
    looks: string;
    points: BySlot;
    hits: { [slot: number]: readonly [at: number, pays: number] };
}

export const boxesIn = 3;
export const boxFor = 22000;
export const length = boxesIn * boxFor;
export const columns = 18;
export const rows = 9;
export const cellSize = 84;
export const kinds = 6;
export const looksEach = 3;
export const rainbow = kinds * 2;
const none = -1;
export const swapFor = 180;
export const beatFor = 120;
export const stuckFor = 1000;
export const mostMoves = 10;
export const leastMoves = 7;
const gravity = 62;
const squashFor = 220;
const swellFor = 60;
const shrinkFor = 130;
export const showFor = 900;
const hintAfter = 5000;

const grid = [...Array(columns * rows).keys()];
export const left = (boardWidth - columns * cellSize) / 2;
export const top = 164;
export const { centreOf } = tilesOf(left, top, cellSize, columns, rows);
const columnOf = (cell: number) => cell % columns;
const rowOf = (cell: number) => Math.floor(cell / columns);

export const shapes: readonly ((x: number, y: number) => boolean)[] = [
    (x) => Math.abs(x) < 6,
    (x) => Math.abs(Math.abs(x) - 4.5) < 3.5,
    (x, y) => Math.abs(x) < 8 && (Math.abs(x) > 3 || Math.abs(y) > 1),
    (x, y) => Math.hypot(x / 8.3, y / 4.9) < 1,
    (x, y) => Math.abs(y) < 1.6 + Math.abs(x) * 0.42,
    (x, y) => Math.abs(x) / 10.5 + Math.abs(y) / 5.6 < 1,
    (x, y) => y > Math.floor((x + 9) / 4.5) * 1.5 - 4.5,
    (x, y) => Math.abs(y) < 2 || Math.abs(x) < 4,
    (x) => Math.abs(x) !== 3.5 && Math.abs(x) < 8,
    (x, y) => Math.abs(x) < 8 && (Math.abs(y) !== 2 || (x + 10.5 + y) % 6 > 2),
    (x, y) => ((x / 7.2) ** 2 + ((0.5 - y) / 3.9) ** 2 - 1) ** 3 < (x / 7.2) ** 2 * ((0.5 - y) / 3.9) ** 3,
    (x, y) => Math.abs(y - 1.7 * Math.sin(x / 2.6)) < 2.6,
];

export const ways: Spot[] = [[0, 1], [0, -1], [1, 0], [-1, 0]];

interface Layout {
    cells: number[];
    lanes: number[][];
    laneOf: number[];
    placeOf: number[];
    way: Spot;
    outlines: Corner[][];
}

const layouts: Layout[] = [];
export const layoutOf = (code: number): Layout => {
    const known = layouts[code];
    if (known) return known;
    const [inside, way] = [shapes[Math.floor(code / 8)], ways[(code % 8) >> 1]];
    const cells = grid.filter((cell) => inside((code % 2 ? -1 : 1) * (columnOf(cell) - (columns - 1) / 2), rowOf(cell) - (rows - 1) / 2));
    const lanes = [...Map.groupBy(cells, way[0] ? rowOf : columnOf).values()].map((lane) => (way[0] + way[1] > 0 ? lane : lane.toReversed()));
    const [laneOf, placeOf]: number[][] = [[], []];
    for (const [lane, each] of lanes.entries()) for (const [place, cell] of each.entries()) [laneOf[cell], placeOf[cell]] = [lane, place];
    const outlines = outlinesOf(cells.map((cell) => cornersOf(centreOf(cell))));
    return (layouts[code] = { cells, lanes, laneOf, placeOf, way, outlines });
};

const cornersOf = ({ x, y }: Point, reach = cellSize / 2): Corner[] => [[x - reach, y - reach], [x + reach, y - reach], [x + reach, y + reach], [x - reach, y + reach]];

export const spotOf = ({ lanes, laneOf, placeOf, way }: Layout, cell: number, behind: number): Point => {
    const lane = lanes[laneOf[cell]];
    const place = placeOf[cell] - behind;
    const { x, y } = centreOf(lane[Math.max(0, Math.floor(place))]);
    if (place <= 0) return { x: x + way[0] * place * cellSize, y: y + way[1] * place * cellSize };
    const next = centreOf(lane[Math.ceil(place)]);
    return { x: x + (next.x - x) * (place % 1), y: y + (next.y - y) * (place % 1) };
};

const beside = [
    grid.map((cell) => (columnOf(cell) ? cell - 1 : none)),
    grid.map((cell) => (columnOf(cell) < columns - 1 ? cell + 1 : none)),
    grid.map((cell) => cell - columns),
    grid.map((cell) => (cell + columns < grid.length ? cell + columns : none)),
];
const pairs = [1, 3].flatMap((way) => grid.filter((cell) => beside[way][cell] >= 0).map((cell) => [cell, beside[way][cell]] as const));
const kindsOf = Array.from({ length: rainbow + 1 }, (_, jelly) => (jelly === rainbow ? [...Array(kinds).keys()] : [jelly % kinds]));
const isBomb = (jelly: number) => jelly >= kinds && jelly < rainbow;

const runFrom = (box: readonly number[], cell: number, way: number, kind: number): number => {
    let run = 0;
    for (let next = beside[way][cell]; next >= 0 && (box[next] === kind || box[next] === kind + kinds || box[next] === rainbow); next = beside[way][next]) run++;
    return run;
};
const longestAt = (box: readonly number[], cell: number): number => {
    let long = 0;
    for (const kind of kindsOf[box[cell]]) long = Math.max(long, runFrom(box, cell, 0, kind) + runFrom(box, cell, 1, kind), runFrom(box, cell, 2, kind) + runFrom(box, cell, 3, kind));
    return long + 1;
};
const exchange = (box: number[], cell: number, to: number): number[] => {
    [box[cell], box[to]] = [box[to], box[cell]];
    return box;
};

export interface Move {
    cell: number;
    to: number;
    long: number;
}

export const movesIn = (box: number[], among: readonly (readonly [cell: number, to: number])[] = pairs): Move[] => {
    const moves: Move[] = [];
    for (const [cell, to] of among) {
        if (box[cell] < 0 || box[to] < 0 || box[cell] === box[to]) continue;
        exchange(box, cell, to);
        const long = Math.max(longestAt(box, cell), longestAt(box, to));
        exchange(box, cell, to);
        if (long > 2) moves.push({ cell, to, long });
    }
    return moves;
};

export const payOf = (long: number): number => (long < 4 ? 1 : long < 5 ? 3 : 6);

export const rowsIn = (box: readonly number[], step: number): Row[] =>
    [1, 3].flatMap((way) =>
        grid.filter((cell) => box[cell] >= 0).flatMap((cell) =>
            kindsOf[box[cell]].flatMap((kind): Row[] => {
                const long = runFrom(box, cell, way, kind) + 1;
                if (long < 3 || runFrom(box, cell, way - 1, kind)) return [];
                const cells = Array.from({ length: long }, (_, place) => cell + place * (way > 1 ? columns : 1));
                return !kind || cells.some((each) => box[each] !== rainbow) ? [{ kind, cells, pays: payOf(long) + step - 1 }] : [];
            }),
        ),
    );

const pairsBy = grid.map((cell) => pairs.filter((pair) => pair.some((own) => (Math.abs(columnOf(own) - columnOf(cell)) < 3 && rowOf(own) === rowOf(cell)) || (Math.abs(rowOf(own) - rowOf(cell)) < 3 && columnOf(own) === columnOf(cell)))));
const tallyOf = (box: number[], among: readonly (readonly [cell: number, to: number])[]): number[] => {
    const moves = movesIn(box, among);
    return [moves.length, moves.filter(({ long }) => long > 3).length, moves.filter(({ long }) => long > 4).length, among.filter(([cell, to]) => box[cell] >= 0 && box[cell] === box[to]).length];
};
const priceOf = ([moves, big, huge, alike]: readonly number[]): number => alike * 0.2 + Math.max(0, moves - mostMoves) + 2 * Math.max(0, leastMoves - moves) + 3 * Math.max(0, 2 - big) + (huge ? 0 : 4);
const settle = (box: number[], cells: readonly number[], seed: number, tries: number): void => {
    const random = seeded(seed);
    const draw = (cell: number) => {
        let again = 0;
        do box[cell] = Math.floor(random() * kinds);
        while (longestAt(box, cell) > 2 && ++again < 20);
    };
    for (const cell of cells) draw(cell);
    let tally = tallyOf(box, pairs);
    for (let round = 0; round < tries; round++) {
        const cell = pick(random, cells);
        const [was, before] = [box[cell], tallyOf(box, pairsBy[cell])];
        draw(cell);
        const after = tallyOf(box, pairsBy[cell]);
        const next = tally.map((count, part) => count - before[part] + after[part]);
        if (priceOf(next) > priceOf(tally)) box[cell] = was;
        else tally = next;
    }
};

const fallFor = (behind: readonly number[]) => Math.sqrt((2 * Math.max(...behind)) / gravity) * 1000;
const newBox = ({ cells, lanes, laneOf }: Layout, seed: number, made: number, at: number, isFalling: boolean): Turn => {
    const box = grid.map(() => none);
    settle(box, cells, seed + made * 7919, 600);
    const behind = grid.map((cell) => (isFalling ? (lanes[laneOf[cell]]?.length ?? 0) : 0));
    return { at, free: at + fallFor(behind), box, behind, swap: [], missed: false, gone: [], fresh: [], rows: [], step: 0, made: made + cells.length };
};

const popped = (layout: Layout, seed: number, last: Turn, found: Row[], at: number, step: number): Turn => {
    const gone = new Set(found.flatMap(({ cells }) => cells));
    for (const cell of gone) if (isBomb(last.box[cell])) for (const next of layout.cells) if (Math.abs(columnOf(next) - columnOf(cell)) <= 1 && Math.abs(rowOf(next) - rowOf(cell)) <= 1) gone.add(next);
    const stays = last.box.map((jelly, cell) => (gone.has(cell) ? none : jelly));
    for (const { kind, cells } of found.toSorted((one, two) => one.cells.length - two.cells.length)) if (cells.length > 3) stays[cells.find((cell) => last.swap.includes(cell)) ?? cells[cells.length >> 1]] = cells.length > 4 ? rainbow : kind + kinds;
    const [box, behind] = [grid.map(() => none), grid.map(() => 0)];
    const [come, fresh]: number[][] = [[], []];
    for (const lane of layout.lanes) {
        const old = lane.filter((cell) => stays[cell] >= 0);
        const holes = lane.length - old.length;
        come.push(...lane.slice(0, holes));
        for (const [place, cell] of lane.entries()) {
            const from = old[place - holes];
            behind[cell] = place - (layout.placeOf[from] ?? place - holes);
            if (from === undefined) continue;
            box[cell] = stays[from];
            if (gone.has(from)) fresh.push(cell);
        }
    }
    settle(box, come, seed + last.made * 7919, 120);
    return { at, free: at + fallFor(behind), box, behind, swap: [], missed: false, gone: [...gone], fresh, rows: found, step, made: last.made + come.length };
};

export const swapped = (layout: Layout, seed: number, turns: readonly Turn[], [cell, to, at]: Swap): Turn[] => {
    const { box, made } = turns[turns.length - 1];
    const still = { behind: grid.map(() => 0), missed: false, gone: [], fresh: [], rows: [], step: 0, made };
    const list: Turn[] = [...turns, { ...still, at, free: at + swapFor, box: exchange([...box], cell, to), swap: [cell, to] }];
    for (let step = 1; ; step++) {
        const last = list[list.length - 1];
        const found = rowsIn(last.box, step);
        if (found.length) {
            list.push(popped(layout, seed, last, found, last.free + (step > 1 ? beatFor : 0), step));
            continue;
        }
        if (step < 2) list.push({ ...still, at: last.free, free: at + stuckFor, box, swap: [to, cell], missed: true });
        else if (!movesIn(last.box).length) list.push({ ...newBox(layout, seed, last.made, last.free + beatFor * 3, true), gone: layout.cells });
        return list;
    }
};

export const placeAt = ({ goAt }: Plan, at: number): number => clamp(Math.floor((at - goAt) / boxFor), 0, boxesIn - 1);
const endOf = ({ goAt }: Plan, place: number) => goAt + (place + 1) * boxFor;

const known = new Map<string, Turn[]>();
export const turnsOf = (plan: Plan, place: number, swaps: readonly Swap[]): Turn[] => {
    const own = swaps.filter(([, , at]) => placeAt(plan, at) === place);
    const key = `${plan.goAt} ${plan.seed} ${plan.layouts[place]} ${place} ${own.join(" ")}`;
    const turns = known.get(key);
    if (turns) return turns;
    const [layout, seed] = [layoutOf(plan.layouts[place]), plan.seed + place];
    const last = own.pop();
    const next = last ? swapped(layout, seed, turnsOf(plan, place, own), last) : [newBox(layout, seed, 0, place && endOf(plan, place - 1) + swellFor + shrinkFor, place > 0)];
    known.set(key, next);
    if (known.size > 400) known.delete(known.keys().next().value!);
    return next;
};

const formerOf = ({ lanes, laneOf, placeOf }: Layout, { behind, swap }: Turn, cell: number): number => {
    if (swap.includes(cell)) return swap[0] === cell ? swap[1] : swap[0];
    return lanes[laneOf[cell]][placeOf[cell] - behind[cell]] ?? none;
};
const followed = (layout: Layout, turns: readonly Turn[], index: number, cell: number): number => turns.slice(index + 1).reduce((at, turn) => (at < 0 ? at : (layout.cells.find((each) => formerOf(layout, turn, each) === at) ?? none)), cell);
const turnAt = (turns: readonly Turn[], now: number) => Math.max(0, turns.findLastIndex(({ at }) => at <= now));

const remaining = (fall: number, age: number) => Math.max(0, fall - (gravity / 2) * (Math.max(0, age) / 1000) ** 2);
const squashed = (fall: number, age: number) => {
    const share = (age - Math.sqrt((2 * fall) / gravity) * 1000) / squashFor;
    return !fall || share <= 0 || share >= 1 ? 0 : Math.sin(share * Math.PI) * 0.17;
};

interface Pose extends Point {
    behind: number;
    squash: number;
}

export const posesOf = (layout: Layout, turns: readonly Turn[], now: number): Pose[] => {
    const index = turnAt(turns, now);
    const [turn, before] = [turns[index], turns[index - 1]];
    const poses: Pose[] = [];
    for (const cell of layout.cells) {
        const was = before ? formerOf(layout, turn, cell) : none;
        const behind = remaining(turn.behind[cell], now - turn.at);
        const squash = squashed(turn.behind[cell], now - turn.at) || (was < 0 ? 0 : squashed(before.behind[was], now - before.at));
        poses[cell] = { ...spotOf(layout, cell, behind), behind, squash };
    }
    const over = smooth(clamp((now - turn.at) / swapFor, 0, 1));
    if (over < 1) for (const cell of turn.swap) {
        const [from, to] = [centreOf(formerOf(layout, turn, cell)), centreOf(cell)];
        Object.assign(poses[cell], { x: mix(from.x, to.x, over), y: mix(from.y, to.y, over), behind: 1 - over });
    }
    return poses;
};

export const jellyAt = (layout: Layout, turns: readonly Turn[], now: number, spot: Point): number => {
    const isOn = ({ x, y }: Point) => Math.abs(x - spot.x) <= cellSize / 2 && Math.abs(y - spot.y) <= cellSize / 2;
    if (!layout.cells.some((cell) => isOn(centreOf(cell)))) return none;
    const poses = posesOf(layout, turns, now);
    return layout.cells.find((cell) => isOn(poses[cell])) ?? none;
};

const pickedIn = (plan: Plan, { picked }: Bench, now: number): number => (picked && placeAt(plan, picked[1]) === placeAt(plan, now) ? picked[0] : none);

export const pressed = (plan: Plan, bench: Bench, spot: Point, at: number): Bench => {
    const place = placeAt(plan, at);
    const layout = layoutOf(plan.layouts[place]);
    const turns = turnsOf(plan, place, bench.swaps);
    const last = turns[turns.length - 1];
    if (last.missed && at >= last.at && at < last.free) return bench;
    const cell = followed(layout, turns, turnAt(turns, at), jellyAt(layout, turns, at, spot));
    const picked = pickedIn(plan, bench, at);
    if (picked < 0 || cell < 0 || !beside.some((way) => way[picked] === cell)) return { ...bench, heard: at, picked: cell < 0 ? null : [cell, at] };
    const start = Math.max(at, Math.ceil(last.free));
    return { ...bench, heard: at, picked: null, swaps: start < endOf(plan, place) ? [...bench.swaps, [picked, cell, start]] : bench.swaps };
};

const blobs: { [look: number]: readonly (readonly [x: number, y: number, wide: number, high?: number, tilt?: number])[] } = {
    0: [[-13, -27, 8], [13, -27, 8], [0, -15, 19, 16], [0, 12, 21], [-21, 4, 9, 7], [21, 4, 9, 7], [-13, 28, 11, 8], [13, 28, 11, 8]],
    4: Array.from({ length: 6 }, (_, petal) => [Math.cos(petal * 1.047) * 19, Math.sin(petal * 1.047) * 19, 13.5] as const),
    5: [[-9, -25, 7, 14, -0.16], [9, -25, 7, 14, 0.16], [0, -4, 18, 15], [0, 15, 20, 17], [-13, 28, 11, 8], [13, 28, 11, 8]],
    7: [[-14, -23, 10], [14, -23, 10], [0, -6, 30, 20], [0, 13, 24, 17], [-20, 26, 14, 8], [20, 26, 14, 8]],
    8: [[-5, 13, 27, 19], [11, -13, 17], [30, -10, 9, 5], [-29, 1, 12, 8, 0.7]],
    9: [[-5, 8, 29, 21], [25, -6, 8, 13, -0.5], [19, -22, 12, 7, 0.6], [34, -20, 12, 7, -0.6]],
    10: [[-16, -16, 11.5], [0, -18, 11.5], [16, -16, 11.5], [-8, 0, 11.5], [8, 0, 11.5], [0, 17, 11.5]],
    13: [[-13, -14, 15], [13, -14, 15], [-14, 10, 15], [14, 10, 15], [4, 26, 5, 11, -0.4]],
    16: [[-18, -12, 17, 16, 0.4], [18, -12, 17, 16, -0.4], [-14, 15, 14, 12, -0.4], [14, 15, 14, 12, 0.4], [0, 0, 6, 27]],
    17: [[-9, -9, 17, 16], [13, -6, 14], [-22, 9, 14, 12], [22, 9, 14, 12], [0, 9, 25, 15]],
};

const traceJelly = (context: Paint, look: number) => {
    for (const [x, y, wide, high = wide, tilt = 0] of blobs[look] ?? []) {
        context.moveTo(x + Math.cos(tilt) * wide, y + Math.sin(tilt) * wide);
        context.ellipse(x, y, wide, high, tilt, 0, Math.PI * 2);
    }
    if (look === 1) {
        context.moveTo(-30, 12);
        context.bezierCurveTo(-36, -18, -10, -36, 12, -31);
        context.bezierCurveTo(36, -26, 38, 6, 20, 8);
        context.bezierCurveTo(8, 9, 8, 12, 4, 22);
        context.bezierCurveTo(-4, 38, -27, 32, -30, 12);
    } else if (look === 2) traceSoft(context, [[-22, -27], [22, -27], [34, 28], [-34, 28]], 15);
    else if (look === 3) {
        context.ellipse(-6, 0, 27, 20, 0, 0, Math.PI * 2);
        context.moveTo(14, 2);
        context.quadraticCurveTo(28, -22, 37, -21);
        context.quadraticCurveTo(30, 0, 37, 21);
        context.quadraticCurveTo(28, 22, 14, -2);
        context.moveTo(4, -17);
        context.ellipse(-8, -17, 12, 7, -0.3, 0, Math.PI * 2);
    } else if (look === 6) {
        context.moveTo(0, 33);
        context.bezierCurveTo(-52, 2, -36, -34, -16, -29);
        context.bezierCurveTo(-6, -27, 0, -20, 0, -15);
        context.bezierCurveTo(0, -20, 6, -27, 16, -29);
        context.bezierCurveTo(36, -34, 52, 2, 0, 33);
    } else if (look === 11) {
        context.moveTo(-27, 31);
        context.bezierCurveTo(-31, -56, 31, -56, 27, 31);
        for (let wave = 1; wave < 5; wave++) context.quadraticCurveTo(33.7 - wave * 13.5, wave % 2 ? 21 : 41, 27 - wave * 13.5, 31);
    } else if (look === 12) traceSoft(context, [[-28, -18], [0, -26], [28, -18], [23, 10], [0, 35], [-23, 10]], 17);
    else if (look === 14) traceSoft(context, Array.from({ length: 10 }, (_, point): Corner => [Math.sin(point * 0.628) * (point % 2 ? 20 : 38), 2 - Math.cos(point * 0.628) * (point % 2 ? 20 : 38)]), 10);
    else if (look === 15) {
        context.moveTo(0, -36);
        context.bezierCurveTo(8, -14, 28, -2, 27, 13);
        context.bezierCurveTo(25, 38, -25, 38, -27, 13);
        context.bezierCurveTo(-28, -2, -8, -14, 0, -36);
    }
};

const face = (context: Paint, y: number, apartBy: number, size: number) => {
    for (const side of [-1, 1]) disc(context, alpha("#1c1826", 0.75), side * apartBy, y, size);
};
const shine = (context: Paint, strength: number, x: number, y: number, wide: number, high = wide, tilt = 0) => disc(context, alpha("#ffffff", strength), x, y, wide, high, tilt);

const details: ((context: Paint) => void)[] = [
    (context) => {
        shine(context, 0.26, 0, 14, 13);
        shine(context, alphas.faded, 0, -10, 8, 6);
        face(context, -18, 7, 2.6);
        disc(context, alpha("#4a1022", 0.75), 0, -12, 3, 2.2);
    },
    (context) => line(context, alpha("#ffffff", 0.3), 8, [[-17, 12], [-16, -10], [8, -17]]),
    (context) => {
        for (const rib of [-14, 0, 14]) line(context, alpha("#ffffff", 0.24), 5, [[rib, -18], [rib * 1.5, 20]]);
        disc(context, alpha("#8a4a12", alphas.soft), 0, -26, 21, 6);
    },
    (context) => {
        disc(context, "#ffffff", -19, -5, 5.5);
        disc(context, "#173a52", -20, -5, 2.8);
        for (const scale of [-4, 6]) line(context, alpha("#ffffff", 0.34), 3.4, [[scale, -10], [scale + 6, 0], [scale, 10]]);
    },
    (context) => {
        disc(context, alpha("#fff3c4", alphas.others), 0, 0, 10);
        for (let petal = 0; petal < 6; petal++) shine(context, 0.2, Math.cos(petal * 1.047) * 20, Math.sin(petal * 1.047) * 20, 6);
    },
    (context) => {
        for (const side of [-1, 1]) disc(context, alpha("#f08a98", alphas.soft), side * 9, -25, 3.4, 9, side * 0.16);
        face(context, -7, 7, 2.6);
        disc(context, alpha("#d8606e", alphas.others), 0, -1, 2.8, 2);
    },
    (context) => line(context, alpha("#ffffff", 0.3), 7, [[-24, -8], [-22, -20], [-13, -21]]),
    (context) => {
        for (const side of [-14, 14]) {
            disc(context, "#ffffff", side, -24, 6.5);
            disc(context, "#1c1826", side, -24, 3.4);
        }
        line(context, alpha("#1d4a1a", alphas.others), 3.4, [[-13, -4], [0, 5], [13, -4]]);
        shine(context, 0.24, 0, 16, 14, 9);
    },
    (context) => {
        disc(context, alpha("#8a4a12", alphas.soft), 31, -10, 8, 4);
        disc(context, alpha("#1c1826", 0.75), 15, -17, 3);
        shine(context, 0.28, -10, 12, 14, 8, -0.3);
    },
    (context) => {
        disc(context, alpha("#1c1826", 0.75), -19, 4, 3);
        shine(context, 0.4, -10, 20, 18, 7, 0.1);
    },
    (context) => {
        for (const [x, y] of [[0, -18], [16, -16], [-8, 0], [8, 0], [0, 17]]) shine(context, alphas.faded, x - 3, y - 4, 3.6, 2.6, -0.6);
        line(context, "#7fae5c", 4, [[0, -27], [3, -36]]);
    },
    (context) => {
        face(context, -12, 9, 4);
        disc(context, alpha("#1c1826", 0.75), 0, 2, 4, 5);
    },
    (context) => {
        shape(context, "#7cc069", [[-20, -22], [-9, -21], [0, -34], [9, -21], [20, -22], [0, -12]], 4);
        for (const [x, y] of [[-13, -4], [2, -2], [15, -5], [-7, 11], [9, 11], [0, 23]]) disc(context, alpha("#fff3c4", alphas.others), x, y, 1.9, 3);
    },
    (context) => {
        for (const [x, y] of [[-13, -14], [13, -14], [-14, 10], [14, 10]]) shine(context, 0.24, x, y, 7);
    },
    (context) => {
        face(context, -2, 8, 3);
        line(context, alpha("#1c1826", 0.7), 3, [[-5, 7], [0, 11], [5, 7]]);
    },
    (context) => line(context, alpha("#ffffff", 0.36), 6, [[-17, 10], [-14, 22], [-4, 26]]),
    (context) => {
        for (const side of [-1, 1]) {
            shine(context, 0.32, side * 19, -12, 8, 7);
            shine(context, 0.26, side * 15, 15, 6, 5);
        }
        disc(context, alpha("#3a1c5a", alphas.soft), 0, 0, 4, 22);
    },
    (context) => {
        face(context, 2, 9, 3);
        line(context, alpha("#1c1826", 0.7), 3, [[-5, 10], [0, 13], [5, 10]]);
    },
];
const glints: Spot[] = [[-9, -26], [-18, -16], [-20, -17], [-18, -13], [-13, -25], [-9, -30], [-18, -20], [-20, -10], [4, -22], [-18, -3], [-19, -20], [-12, -24], [-15, -12], [-17, -20], [-5, -20], [-7, -14], [-23, -18], [-18, -20]];

const drawSpecial = (context: Paint, jelly: number) => {
    if (jelly !== rainbow) {
        line(context, "#b98f5a", 5, [[12, -20], [18, -33], [29, -32]]);
        drawGlow(context, 30, -32, 20, colours.warning);
        disc(context, "#fff1b8", 30, -32, 5);
        disc(context, "#ffd9a0", 0, 5, 32);
        disc(context, domed(context, flavours[jelly % kinds], 0, 5, 28), 0, 5, 28);
        block(context, "#ffd9a0", 3, -29, 18, 12, 4);
        return shine(context, alphas.soft, -11, -6, 7, 4.5, -0.7);
    }
    const part = (Math.PI * 2) / kinds;
    for (const [kind, tone] of flavours.entries()) {
        context.fillStyle = tone;
        context.beginPath();
        context.moveTo(0, 0);
        context.arc(0, 0, 33, kind * part - 1.571, (kind + 1) * part - 1.55);
        context.fill();
    }
    shape(context, "#ffffff", Array.from({ length: 10 }, (_, point): Spot => [Math.sin(point * 0.628) * (point % 2 ? 8 : 17), -Math.cos(point * 0.628) * (point % 2 ? 8 : 17)]), 4);
    ring(context, alpha("#ffffff", alphas.soft), 3, 0, 0, 32);
    shine(context, alphas.soft, -14, -20, 8, 4.5, -0.7);
};

type Lights = readonly CanvasGradient[];
const variantOf = (jelly: number, looks: string) => (jelly < kinds ? jelly + kinds * Number(looks[jelly]) : jellyBomb + jelly - kinds);
const drawJelly = (context: Paint, jelly: number, looks: string, lights: Lights, x: number, y: number, size: number, way: Spot = [0, 1], squash = 0) => {
    const [tight, broad] = [size * (1 - squash), size * (1 + squash * 0.7)];
    context.save();
    context.translate(x + way[0] * squash * 38, y + way[1] * squash * 38);
    context.scale(way[0] ? tight : broad, way[0] ? broad : tight);
    const look = variantOf(jelly, looks);
    if (showJelly(context, look)) return context.restore();
    if (jelly < kinds) {
        context.fillStyle = lights[jelly];
        context.beginPath();
        traceJelly(context, look);
        context.fill();
        details[look](context);
        shine(context, alphas.others, ...glints[look], 5.5, 3.2, -0.6);
    } else drawSpecial(context, jelly);
    context.restore();
};

const frameOf = { x: left - 16, y: top - 16, width: columns * cellSize + 32, height: rows * cellSize + 32 };

const paintJar = (context: Paint, random: Random, x: number, foot: number, size: number, sweets: string) => {
    const [wide, high] = [64 * size, 82 * size];
    shadow(context, x, foot, wide * 0.5);
    block(context, alpha(terrain.cap, 0.2), x - wide / 2, foot - high, wide, high, 15 * size);
    context.save();
    context.beginPath();
    context.roundRect(x - wide / 2 + 4, foot - high * between(random, 0.6, 0.82), wide - 8, high * 0.9, 11 * size);
    context.clip();
    for (let sweet = 0; sweet < 34; sweet++) {
        const [sweetX, sweetY] = [x + between(random, -0.5, 0.5) * wide, foot - random() * high * 0.8];
        disc(context, random() < 0.75 ? sweets : terrain.sail, sweetX, sweetY, 8.5 * size, 7 * size, random() * 3);
        disc(context, alpha("#ffffff", alphas.tint), sweetX - 2, sweetY - 2, 3 * size, 2 * size);
    }
    context.restore();
    block(context, alpha("#ffffff", 0.26), x - wide / 2 + 7 * size, foot - high + 12 * size, 6 * size, high - 26 * size, 3);
    block(context, terrain.gold, x - wide * 0.42, foot - high - 12 * size, wide * 0.84, 16 * size, 6);
    disc(context, terrain.gold, x, foot - high - 16 * size, 8 * size, 7 * size);
};

const paintLolly = (context: Paint, x: number, foot: number, high: number, tone: string) => {
    line(context, terrain.sail, 5, [[x, foot], [x, foot - high]]);
    disc(context, tone, x, foot - high, 23);
    for (const [reach, turn] of [[15, 0.6], [7, 3.4]]) {
        context.strokeStyle = alpha("#ffffff", alphas.soft);
        context.lineWidth = 5;
        context.beginPath();
        context.arc(x, foot - high, reach, turn, turn + 4.4);
        context.stroke();
    }
};

const brass = "#95783f";
const boiler = { x: 1820, foot: 912 };
const paintedAt = { gauge: [1826, 640], gear: [1780, 506] } as const;

const paintShop = (context: Paint) => {
    const random = seeded(48);
    flood(context, "#6b4a5c");
    for (let x = 0; x < boardWidth; x += 64) block(context, alpha(terrain.bloom, 0.16), x, 0, 32, boardHeight, 0);
    wash(context, [alpha(colours.chrome, 0.36), alpha(colours.chrome, 0.04), alpha(colours.chrome, 0.2)], 0, 0, boardWidth, boardHeight);
    for (const x of [94, 1826]) drawGlow(context, x, 240, 320, terrain.gold);

    for (const [shelf, y] of [300, 440, 580, 720, 872].entries()) {
        block(context, terrain.trunk, -20, y, 202, 16, 6);
        block(context, terrain.plank, -20, y - 3, 202, 9, 4);
        for (const bracket of [34, 140]) line(context, terrain.gold, 5, [[bracket, y + 16], [bracket, y + 32], [bracket + 14, y + 17]]);
        const sweets = [terrain.tile, terrain.gold, terrain.leaf, terrain.macaw, "#8a6a9c"];
        if (shelf === 2) {
            for (const [along, tone] of [terrain.tile, terrain.leaf, terrain.bloom, terrain.macaw].entries()) paintLolly(context, 34 + along * 38, y - 4, 66 + (along % 2) * 14, tone);
            block(context, terrain.plaster, 16, y - 32, 150, 30, 10);
            continue;
        }
        paintJar(context, random, 46, y - 4, between(random, 0.9, 1.1), sweets[shelf]);
        if (shelf !== 3) paintJar(context, random, 130, y - 4, between(random, 0.86, 1.08), sweets[(shelf + 2) % 5]);
        else for (const [along, up] of [[112, 0], [144, 0], [128, 27]]) {
            block(context, terrain.bloom, along - 15, y - 27 - up, 30, 24, 7);
            disc(context, terrain.sail, along, y - 29 - up, 17, 9);
            disc(context, terrain.tile, along, y - 38 - up, 5);
        }
    }
    for (const [x, high] of [[1762, 150], [1798, 182], [1834, 156]]) paintLolly(context, x, 372, high - 70, pick(random, [terrain.tile, terrain.gold, terrain.leaf, terrain.macaw]));
    block(context, terrain.plaster, 1742, 338, 112, 40, 12);
    block(context, terrain.tile, 1742, 350, 112, 12, 0);
    block(context, terrain.trunk, 1736, 380, 204, 16, 6);
    block(context, terrain.plank, 1736, 377, 204, 9, 4);

    const { x, foot } = boiler;
    const { gauge } = paintedAt;
    shadow(context, x, foot, 96);
    for (const leg of [-58, 44]) block(context, terrain.trunk, x + leg, foot - 34, 16, 34, 5);
    block(context, brass, x - 78, foot - 372, 156, 344, 60);
    block(context, alpha("#ffffff", 0.16), x - 62, foot - 340, 20, 280, 10);
    block(context, terrain.shadow, x + 34, foot - 360, 34, 320, 18);
    for (const band of [-318, -206, -90]) {
        block(context, terrain.lane, x - 82, foot + band, 164, 16, 7);
        for (let rivet = 0; rivet < 7; rivet++) disc(context, terrain.sail, x - 69 + rivet * 23, foot + band + 8, 3);
    }
    disc(context, terrain.trunk, ...gauge, 41);
    disc(context, terrain.sail, ...gauge, 34);
    for (let mark = 0; mark < 7; mark++) {
        const angle = Math.PI * (0.8 + mark * 0.233);
        line(context, mark > 4 ? colours.danger : terrain.timber, 3.5, [[gauge[0] + Math.cos(angle) * 24, gauge[1] + Math.sin(angle) * 24], [gauge[0] + Math.cos(angle) * 30, gauge[1] + Math.sin(angle) * 30]]);
    }
    block(context, terrain.trunk, x - 40, foot - 80, 80, 46, 14);
    for (let slit = 0; slit < 4; slit++) block(context, terrain.lava, x - 30 + slit * 16, foot - 72, 9, 30, 4);

    for (const [colour, wide] of [[terrain.lane, 40], [brass, 32], [alpha("#ffffff", alphas.tint), 7]] as const) line(context, colour, wide, [[x + 46, foot - 350], [x + 70, 500], [x + 74, 160], [1860, 136], [1700, 136], [180, 136]]);
    for (const [ringX, ringY] of [[1724, 136], [1120, 136], [620, 136], [200, 136]]) block(context, terrain.lane, ringX - 9, ringY - 24, 18, 48, 6);
    for (let stripe = 0; stripe < 30; stripe++) {
        const tone = stripe % 2 ? terrain.sail : terrain.tile;
        block(context, tone, stripe * 64, 0, 64, 92, 0);
        disc(context, tone, stripe * 64 + 32, 92, 32, 19);
    }
    wash(context, [alpha(colours.chrome, alphas.faded), alpha(colours.chrome, 0)], 0, 0, boardWidth, 100);

    shade(context, boardWidth / 2, frameOf.y + frameOf.height / 2, frameOf.width * 0.54, frameOf.height * 0.56, 0, 0.2);
    block(context, brass, frameOf.x, frameOf.y + 10, frameOf.width, frameOf.height - 10, 30);
    wash(context, [terrain.plank, terrain.trunk, terrain.timber], 0, 944, boardWidth, boardHeight - 944);
    block(context, alpha("#ffffff", 0.16), 0, 944, boardWidth, 5, 0);
    for (const [tray, tone] of [[330, terrain.bloom], [820, terrain.gold], [1260, terrain.leaf], [1620, terrain.macaw]] as const) for (let sweet = -2; sweet < 3; sweet++) {
        disc(context, terrain.sail, tray + sweet * 34, 966, 17, 8);
        disc(context, tone, tray + sweet * 34, 958, 14, 12);
    }
    vignette(context, 0.3);
};

const paintBox = (context: Paint, code: number) => {
    const { cells, lanes, way, outlines } = layoutOf(code);
    const trace = (colour: string, width: number) => {
        context.beginPath();
        for (const corners of outlines) traceSoft(context, corners, 22);
        context.fillStyle = context.strokeStyle = colour;
        context.lineWidth = width;
        context.fill();
        if (width) context.stroke();
    };
    block(context, terrain.timber, left - 5, top - 2, columns * cellSize + 10, rows * cellSize + 6, 22);
    for (const cell of grid) {
        if (cells.includes(cell)) continue;
        const { x, y } = centreOf(cell);
        block(context, "#4c332a", x - 39, y - 39, 78, 78, 14);
        block(context, "#412b24", x - 29, y - 29, 58, 58, 10);
        if (!hasToys()) line(context, alpha("#ffffff", alphas.tint), 5, [[x - 30, y + 18], [x - 31, y - 30], [x + 18, y - 32]]);
    }
    context.shadowColor = "transparent";
    trace(brass, 12);
    trace("#1c1826", 0);
    for (const cell of cells) {
        const { x, y } = centreOf(cell);
        block(context, alpha("#8a6a9c", 0.1), x - 38, y - 38, 76, 76, 20);
    }
    for (const lane of lanes) {
        const { x, y } = centreOf(lane[0]);
        const [mouthX, mouthY] = [x - way[0] * (cellSize / 2 + 6), y - way[1] * (cellSize / 2 + 6)];
        const at = (along: number, side: number): Spot => [mouthX + way[0] * along + way[1] * side, mouthY + way[1] * along + way[0] * side];
        shape(context, terrain.lane, [at(-12, -14), at(-12, 14), at(6, 27), at(6, -27)], 6);
        shape(context, terrain.gold, [at(-5, -5), at(-5, 5), at(5, 0)], 2);
    }
};

const boxOf = ({ layouts }: Plan, place: number): Parameters<typeof drawJoined>[2][number] => {
    const style = {};
    return [`jellyPopBox ${place % 2}`, String(layouts[place]), recorded((layer) => paintBox(layer, layouts[place]), daylight, true, style), style];
};

const bunting = ["#f7a3bf", "#ffe08a", "#9ad8f2", "#b9e39a"];
const drawShop = (context: Paint, view: JellyPopView, place: number, fresh: number, busy: number, now: number) => {
    if (place < boxesIn - 1 && fresh === 1) layAhead(`jellyPop ${place + 1} ${view.endsAt}`, () => {
        turnsOf(view, place + 1, []);
        drawToyLayer(context, ...boxOf(view, place + 1));
    });
    const angle = Math.PI * (0.86 + 1.1 * (0.18 + 0.7 * busy)) + Math.sin(now / 130) * 0.03;
    const shop = ["jellyPop", "shop", layShop, frosty] as const;
    if (fresh > 0 && fresh < 1 && drawToyLayer(context, ...shop)) {
        for (const each of [place - 1, place]) {
            context.globalAlpha = Math.min(1, 2 * (each < place ? 1 - fresh : fresh));
            drawToyLayer(context, ...boxOf(view, each));
        }
        context.globalAlpha = 1;
        return stirShop(context, now, angle);
    }
    if (drawJoined(context, "jellyPopWhole", [shop, boxOf(view, fresh ? place : place - 1)])) return stirShop(context, now, angle);
    drawLayer(context, "jellyPop", "shop", paintShop);
    const code = view.layouts[fresh ? place : place - 1];
    drawLayer(context, "jellyPopBox", String(code), (layer) => paintBox(layer, code));
    const { gauge } = paintedAt;
    for (const [from, to] of [[-20, 196], [1724, 1940]]) {
        const at = (share: number): Spot => [from + (to - from) * share, 150 + Math.sin(share * Math.PI) * 26];
        line(context, "#f5e9dd", 3, [at(0), [(from + to) / 2, 202], at(1)]);
        for (let flag = 1; flag < 7; flag++) {
            const [x, y] = at(flag / 7);
            const sway = Math.sin(now / 700 + flag + from) * 2.5;
            shape(context, bunting[flag % 4], [[x - 12, y], [x + 12, y], [x + sway, y + 25]], 5);
        }
    }
    line(context, "#b8323f", 5, [gauge, [gauge[0] + Math.cos(angle) * 25, gauge[1] + Math.sin(angle) * 25]]);
    disc(context, "#4a3a2c", ...gauge, 6);
    context.save();
    context.translate(...paintedAt.gear);
    context.rotate(now / 900);
    for (let tooth = 0; tooth < 9; tooth++) {
        context.rotate((Math.PI * 2) / 9);
        block(context, "#c9a24d", -7, -40, 14, 16, 5);
    }
    disc(context, domed(context, "#d9b25a", 0, 0, 30), 0, 0, 30);
    disc(context, "#8a6a32", 0, 0, 11);
    context.restore();
    for (let puff = 0; puff < 4; puff++) {
        const rise = (now / 2600 + puff / 4) % 1;
        disc(context, alpha("#ffffff", 0.34 * Math.sin(rise * Math.PI)), boiler.x + 62 + Math.sin(rise * 5 + puff) * 8, 520 - rise * 120, 10 + rise * 22);
    }
};

const burstFor = 420;
const drawBurst = (context: Paint, jellies: readonly (Point & { jelly: number })[], looks: string, lights: Lights, age: number) => {
    const share = age / burstFor;
    if (share < 0 || share >= 1) return;
    const out = ease(share);
    const size = age < swellFor ? 1 + (0.16 * age) / swellFor : 1.16 * (1 - smooth((age - swellFor) / shrinkFor));
    for (const { jelly, x, y } of jellies) {
        const kind = jelly === rainbow ? kinds : jelly % kinds;
        for (let drop = 0; drop < (jellies.length > 40 ? 3 : 7); drop++) {
            const angle = drop * 0.898 + x + y;
            const far = (22 + ((drop * 37 + x + y) % 26)) * out;
            const [dropX, dropY, size] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far + share * share * 34, (11 - (drop % 3) * 2.4) * (1 - share * 0.6)];
            if (!showDrop(context, kind, dropX, dropY, size * Math.min(1, 2.4 - 2.4 * share))) disc(context, alpha(flavours[kind] ?? "#ffe9a8", 1 - share * share), dropX, dropY, size);
        }
        if (age < swellFor + shrinkFor) drawJelly(context, jelly, looks, lights, x, y, size);
        context.globalCompositeOperation = "lighter";
        context.globalAlpha = (1 - share) ** 3;
        drawGlow(context, x, y, cellSize * 0.8, flavours[kind] ?? "#ffd98a");
        context.globalAlpha = 1;
        if (isBomb(jelly) && share < 0.5) fireball(context, x, y, 60 + 90 * out, 1 - share * 2);
        context.globalCompositeOperation = "source-over";
    }
};

const isBench = (value: unknown): value is Bench => typeof value === "object" && value !== null && "swaps" in value && "heard" in value;

let taps: { key: string; last: number; list: (Point & { at: number })[] } = { key: "", last: 0, list: [] };
export const runOn = (view: JellyPopView, said: Bench, { clickedAt, clickedOn, now }: DrawPage): Bench => {
    const key = `${view.goAt} ${said.slot}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    if (clickedOn && clickedAt !== undefined && clickedAt !== taps.last) {
        taps.last = clickedAt;
        if (clickedAt >= view.goAt && clickedAt < view.endsAt) taps.list.push({ ...clickedOn, at: Math.round(clickedAt) });
    }
    taps.list = taps.list.filter(({ at }) => at > said.heard + answerSlack && now - at < answerFor);
    return taps.list.reduce((bench, tap) => pressed(view, bench, tap, tap.at), said);
};

const drawMark = (context: Paint, text: string, x: number, y: number, share: number, fill: string, size = sizes.title) => {
    if (share < 0 || share >= 1) return;
    context.globalAlpha = Math.min(1, 4 * (1 - share));
    drawPlate(context, text, x, y - popRise * ease(share), size, null, `color-mix(in srgb, ${fill} 80%, white)`);
    context.globalAlpha = 1;
};
const marksOf = (found: readonly Row[]) => {
    const marks: { cells: number[]; pays: number }[] = [];
    for (const { cells, pays } of found) {
        const met = marks.find((mark) => mark.cells.some((cell) => cells.includes(cell) || beside.some((way) => cells.includes(way[cell]))));
        if (!met) marks.push({ cells: [...cells], pays });
        else Object.assign(met, { cells: [...met.cells, ...cells], pays: met.pays + pays });
    }
    return marks;
};

const soundOf = ({ missed, rows: found, step, swap }: Turn, isBoom: boolean): string => {
    if (missed) return "miss";
    if (swap.length) return "flip";
    if (!step) return "spawn";
    return isBoom ? "boom" : found.some(({ cells }) => cells.length > 4) ? "perfect" : `pad${Math.min(5, step - 1 + (found.some(({ cells }) => cells.length > 3) ? 1 : 0))}`;
};

export default {
    id: "jellyPop",
    title: "Jelly Pop",
    rules: ["Click two neighbors to swap them", "Rows of three pop and longer ones pay more"],
    blurb: "Swap jellies into rows and pop them",
    track: "dance",
    mouse: "point",
    air: "glitter",
    golden: "points",

    start: (slots, random, goAt) => {
        const sides = [0, ...shuffle(random, [1, 2, 3])];
        return {
            slots,
            goAt,
            seed: newSeed(random),
            layouts: shuffle(random, [...shapes.keys()]).slice(0, boxesIn).map((shape, box) => shape * 8 + sides[box] * 2 + whole(random, 0, 1)),
            looks: Array.from({ length: kinds }, () => whole(random, 0, looksEach - 1)).join(""),
            benches: Object.fromEntries(slots.map((slot) => [slot, { slot, swaps: [], picked: null, heard: 0 }])),
            points: zeros(slots),
            longest: zeros(slots),
            hits: {},
            paidTill: goAt,
            leader: slots[0],
        };
    },

    tick: (game, now, positions, lags, effects) => {
        if (now <= game.paidTill) return;
        const [before, place] = [placeAt(game, game.paidTill), placeAt(game, now)];
        for (const slot of game.slots) for (const box of new Set([before, place])) for (const { at, rows: found, step } of turnsOf(game, box, game.benches[slot].swaps)) {
            if (!step || at <= game.paidTill || at > now || at >= endOf(game, box)) continue;
            const pays = found.reduce((sum, row) => sum + row.pays, 0);
            game.points[slot] += pays;
            game.longest[slot] = Math.max(game.longest[slot], step);
            game.hits[slot] = [Math.round(at), pays];
        }
        if (placeAt(game, now + toldAhead) > placeAt(game, game.paidTill + toldAhead)) effects.push({ kind: "sound", name: "whistle" });
        game.paidTill = now;
        if (place > before) effects.push({ kind: "sound", name: "spawn" });
        const here = game.slots.filter((slot) => !game.away?.has(slot));
        if (here.length && (place > before || !here.includes(game.leader))) game.leader = here.reduce((best, slot) => (game.points[slot] > game.points[best] ? slot : best));
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = Math.round(now - message.lag);
        if (seen < game.goAt || seen >= game.goAt + length) return;
        const [bench, place] = [game.benches[slot], placeAt(game, seen)];
        const next = pressed(game, bench, message, seen);
        game.benches[slot] = next;
        if (next.picked && next !== bench) effects.push({ kind: "sound", name: "tick", slot });
        if (next.swaps === bench.swaps) return;
        const turns = turnsOf(game, place, next.swaps);
        for (let index = turnsOf(game, place, bench.swaps).length; index < turns.length && turns[index].at < endOf(game, place); index++)
            effects.push({ kind: "sound", name: soundOf(turns[index], turns[index].gone.some((cell) => isBomb(turns[index - 1].box[cell]))), slot, at: turns[index].at });
    },

    view: ({ goAt, seed, layouts, looks, points, hits }) => ({ goAt, endsAt: goAt + length, seed, layouts, looks, points, hits }),

    secret: (game, slot) => game.benches[game.slots.includes(slot) ? slot : game.leader] ?? null,

    marks: allHidden,

    luckySpots: (game, now) => grid.filter((cell) => [now, now + luckyFor].every((at) => !layoutOf(game.layouts[placeAt(game, at)]).cells.includes(cell))).map(centreOf),

    control: () => ({ ...pointing, drag: cellSize }),

    bot: (view, { now, luck, secret }) => {
        if (!isBench(secret) || now < view.goAt || now >= view.endsAt) return null;
        const place = placeAt(view, now);
        const turns = turnsOf(view, place, secret.swaps);
        const { box, free } = turns[turns.length - 1];
        const key = `${place} ${turns.length}`;
        const go = Math.max(view.goAt, free) + 1000 + 1500 * luck(`look ${key}`);
        if (now < go - 500) return null;
        const open = pairs.filter(([cell, to]) => box[cell] >= 0 && box[to] >= 0);
        const moves = movesIn(box).sort((one, two) => two.long - one.long);
        const move = moves[Math.floor(luck(`pick ${key}`) ** 2 * Math.min(6, moves.length))];
        const [cell, to] = move && luck(`slip ${key}`) > 0.06 + 0.1 * luck("hand") ? [move.cell, move.to] : open[Math.floor(luck(`pick ${key}`) * open.length)];
        const isHeld = pickedIn(view, secret, now) === cell;
        return { ...centreOf(isHeld ? to : cell), click: now >= go + (isHeld ? 250 + 200 * luck(`hand ${key}`) : 0) };
    },

    draw: (context, view, page) => {
        const { now, you, pointer } = page;
        const said: Bench = isBench(page.secret) ? page.secret : { slot: none, swaps: [], picked: null, heard: 0 };
        const isMine = said.slot === you;
        const bench = isMine ? runOn(view, said, page) : said;
        const place = placeAt(view, now);
        const layout = layoutOf(view.layouts[place]);
        const turns = turnsOf(view, place, bench.swaps);
        const index = turnAt(turns, now);
        const turn = turns[index];
        const poses = posesOf(layout, turns, now);
        const over = endOf(view, place - 1);
        const past = place ? turnsOf(view, place - 1, bench.swaps).filter(({ at }) => at < over) : [];
        const old = layoutOf(view.layouts[Math.max(0, place - 1)]);
        const bursts = [...past, ...(place ? [{ at: over, gone: old.cells }] : []), ...turns];
        const busy = Math.min(1, bursts.reduce((sum, { at, gone }) => sum + gone.length * ease((now - at) / pressFor) * Math.max(0, 1 - (now - at) / showFor), 0) / 12);
        drawShop(context, view, place, place ? clamp((now - turns[0].at) / fadeFor, 0, 1) : 1, busy, now);

        const wait = isMine && turn.missed ? turn.free - now : 0;
        const under = isMine && pointer && now < view.endsAt && wait <= 0 ? jellyAt(layout, turns, now, pointer) : none;
        const picked = pickedIn(view, bench, now);
        const held = picked < 0 ? none : (layout.cells.find((cell) => followed(layout, turns, index, cell) === picked) ?? none);
        const idle = isMine && held < 0 ? now - Math.max(turn.free, view.goAt, bench.heard) - hintAfter : 0;
        const [hint] = idle > 0 ? movesIn([...turn.box]).sort((one, two) => one.long - two.long) : [];
        const lit = new Set([held, under, hint?.cell ?? none, hint?.to ?? none]);
        if (hint) for (const [cell, to] of [[hint.cell, hint.to], [hint.to, hint.cell]]) {
            const lean = 0.16 * Math.sin(Math.PI * Math.min(1, (idle % 1400) / 700)) ** 2;
            Object.assign(poses[cell], { x: mix(centreOf(cell).x, centreOf(to).x, lean), y: mix(centreOf(cell).y, centreOf(to).y, lean) });
        }
        const framed = held < 0 ? [] : [held, ...(under >= 0 && beside.some((way) => way[held] === under) ? [under] : [])];
        const rise = ease(shownFor("jellyPopPicked", held < 0 ? null : picked, now) / pressFor);
        const hover = ease(shownFor("jellyPopHover", under < 0 ? null : under, now) / pressFor);

        if (framed.length) {
            context.beginPath();
            for (const loop of outlinesOf(framed.map((cell) => cornersOf(poses[cell], cellSize / 2 - 3)))) traceSoft(context, loop, 24);
            context.fillStyle = alpha("#ffffff", 0.2 * rise);
            context.fill();
            context.lineWidth = strokes.thin;
            context.strokeStyle = alpha("#ffffff", alphas.others * rise);
            context.stroke();
        }
        const lights = flavours.map((tone) => domed(context, tone, 0, 0, 34));
        const grown = clamp((now - turn.at - swellFor) / 260, 0, 1);
        const isStill = (cell: number) => !lit.has(cell) && !poses[cell].behind && !poses[cell].squash && (grown === 1 || !turn.fresh.includes(cell));
        const resting = layout.cells.map((cell) => (isStill(cell) ? turn.box[cell] : none));
        const isToy = keepJellies(context, Array.from({ length: rainbow + 1 }, (_, jelly) => variantOf(jelly, view.looks)));
        drawLayer(context, "jellyPopResting", `${isToy} ${view.looks} ${view.layouts[place]} ${resting.join(" ")}`, (layer) => {
            for (const [order, cell] of layout.cells.entries()) if (resting[order] >= 0) drawJelly(layer, resting[order], view.looks, lights, centreOf(cell).x, centreOf(cell).y, 1);
        }, null);
        const paint = (cell: number) => {
            const { x, y, behind, squash } = poses[cell];
            const grows = turn.fresh.includes(cell) ? ease(grown) * (1 + 0.3 * Math.sin(grown * Math.PI)) : 1;
            const passes = turn.swap.includes(cell) ? Math.sin(behind * Math.PI) * (cell === turn.swap[1] ? 0.14 : -0.12) : 0;
            const lifts = cell === held ? 0.08 * rise + 0.03 * Math.sin(now / 130) * rise : cell === under ? 0.07 * hover : 0;
            drawJelly(context, turn.box[cell], view.looks, lights, x, y, grows * (1 + passes + lifts), layout.way, squash);
        };
        const [sliding, inside]: number[][] = [[], []];
        for (const cell of layout.cells) if (!isStill(cell) && !turn.swap.includes(cell)) (poses[cell].behind ? sliding : inside).push(cell);
        context.save();
        context.beginPath();
        for (const corners of layout.outlines) traceSoft(context, corners, 22);
        context.clip();
        for (const cell of sliding) if (layout.cells.some((open) => Math.max(Math.abs(centreOf(open).x - poses[cell].x), Math.abs(centreOf(open).y - poses[cell].y)) < cellSize)) paint(cell);
        context.restore();
        [...inside, ...turn.swap.filter((cell) => !isStill(cell))].forEach(paint);

        if (isToy) for (const { at, behind } of turns) {
            const puff = (now - at) / 520;
            if (puff >= 0 && puff < 1) for (const lane of layout.lanes) {
                if (!behind[lane[0]]) continue;
                const { x, y } = spotOf(layout, lane[0], 0.55 + 0.2 * puff);
                context.globalAlpha = 0.8 * Math.min(1, puff * 8) * (1 - puff);
                for (const side of [-1, 1]) drawPuff(context, steam, lane[0] + side, x + layout.way[1] * side * (12 + 26 * ease(puff)), y + layout.way[0] * side * (12 + 26 * ease(puff)), 12 + 20 * puff, lane[0] + side * puff);
                context.globalAlpha = 1;
            }
        }
        if (place && now - over < burstFor) {
            const [{ box }, were] = [past[past.length - 1], posesOf(old, past, over)];
            drawBurst(context, old.cells.map((cell) => ({ jelly: box[cell], x: were[cell].x, y: were[cell].y })), view.looks, lights, now - over);
        }
        for (const [order, { at, gone }] of turns.entries()) if (gone.length && now - at < burstFor) drawBurst(context, gone.map((cell) => ({ jelly: turns[order - 1].box[cell], ...centreOf(cell) })), view.looks, lights, now - at);
        for (const [order, { at, rows: found, step }] of turns.entries()) {
            const share = (now - at) / Math.min(showFor, turns[order + 1]?.step ? turns[order + 1].at - at : showFor);
            for (const { cells, pays } of marksOf(found)) {
                const spots = cells.map(centreOf);
                const [x, y] = [spots.reduce((sum, each) => sum + each.x, 0) / spots.length, spots.reduce((sum, each) => sum + each.y, 0) / spots.length];
                drawMark(context, `${step > 1 ? "Chain " : ""}+${pays}`, x, y - cellSize * 0.4, share, pays > 2 ? "#ffd75e" : "#ffffff", pays > 2 ? sizes.heading : sizes.title);
            }
        }
        for (const slot of Object.keys(view.hits).map(Number)) {
            const [pill, [at, pays]] = [pillsAt.get(slot), view.hits[slot]];
            if (pill && slot !== you) drawMark(context, `+${pays}`, pill.x + pill.width / 2, pill.y, (now - at) / showFor, lookOf(slot).colour);
        }
        if (!isMine && said.slot >= 0) drawFinds(context, [{ slot: said.slot, text: page.players?.find(({ slot }) => slot === said.slot)?.name }], boardWidth / 2, top + rows * cellSize + gap);
        for (const box of [place - 1, place]) if (box >= 0 && box < boxesIn - 1) drawSoon(context, "New Box", endOf(view, box) - now, countFrom * 1000);
        if (you === undefined || view.points[you] === undefined || !pointer) return;
        if (wait > 0) {
            disc(context, alpha("#1c1826", alphas.others), pointer.x, pointer.y, pointerSize + gap);
            drawProgressRing(context, pointer.x, pointer.y, pointerSize + strokes.ring, 1 - wait / (turn.free - turn.at), colours.danger);
            drawMark(context, "No Row", pointer.x, pointer.y - 50, (now - turn.at) / showFor, colours.danger);
        }
        drawMarkers(context, [{ slot: you, x: pointer.x, y: pointer.y, size: pointerSize, alpha: wait > 0 ? alphas.soft : 1 }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.goAt + length,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Sweet Tooth",
        lines: ["One swap did all the rest", "Left nothing for dessert"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] > 1).map((slot) => ({ slot, value: game.longest[slot], text: `Chain of ${game.longest[slot]}` })),
    }),
} satisfies MiniGame<JellyPopGame, JellyPopView>;
