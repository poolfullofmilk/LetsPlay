import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, tilesOf } from "../Geometry.ts";
import { type Corner, outlinesOf, traceSoft } from "../Outline.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { answerFor, grace, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, block, disc, flood, line, ring, shade, shadow, shape, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, domed, drawGlow, drawLayer, drawProgressRing, drawText, ease, markers, pointerSize, popRise, pressFor, shownFor, sizes, strokes, terrain } from "../Theme.ts";

interface Pop {
    slot: number;
    at: number;
    was: string;
    cells: number[];
    pays: number;
}

interface Box {
    at: number;
    layout: number;
    jellies: string;
    ids: number[];
}

interface Claim {
    seen: number;
    ids: number[];
}

export interface JellyPopGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    turnAt: number;
    specialAt: number;
    layouts: number[];
    looks: string;
    boxes: Box[];
    made: number;
    pops: { [id: number]: Pop };
    popped: number;
    claims: { [id: number]: Claim };
    stuck: SomeSlots;
    points: BySlot;
    biggest: BySlot;
}

interface JellyPopView {
    goAt: number;
    endsAt: number;
    layout: number;
    looks: string;
    box: string;
    pops: { [id: number]: Pop };
    stuck: SomeSlots;
    points: BySlot;
}

export const boxesIn = 3;
export const boxFor = 22000;
export const length = boxesIn * boxFor;
export const columns = 18;
export const rows = 9;
export const cellSize = 84;
export const kinds = 5;
export const looksEach = 3;
export const rainbow = "5";
export const bomb = "6";
const none = ".";
const specialEvery = 5000;
export const stuckFor = 400;
export const nobody = -1;
const alike = 0.12;
const mostAtStart = 6;
const gravity = 62;
const squashFor = 220;
export const showFor = 900;
const keepFor = 1400;

const grid = [...Array(columns * rows).keys()];
export const left = (boardWidth - columns * cellSize) / 2;
export const top = 164;
export const { centreOf } = tilesOf(left, top, cellSize, columns, rows);
const columnOf = (cell: number) => cell % columns;
const rowOf = (cell: number) => Math.floor(cell / columns);

export const shapes: readonly ((x: number, y: number) => boolean)[] = [
    () => true,
    (x) => Math.abs(x) > 1,
    (x, y) => Math.abs(x) > 3 || Math.abs(y) > 1,
    (x, y) => Math.hypot(x / 9.3, y / 4.9) < 1,
    (x, y) => Math.abs(y) < 1.6 + Math.abs(x) * 0.42,
    (x, y) => Math.abs(x) / 10.5 + Math.abs(y) / 5.6 < 1,
    (x, y) => y > Math.floor((x + 9) / 4.5) * 1.5 - 4.5,
    (x, y) => Math.abs(y) < 2 || Math.abs(x) < 4,
    (x) => Math.abs(x) !== 3.5,
    (x, y) => Math.abs(y) !== 2 || (x + 10.5 + y) % 6 > 1,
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

export const payOf = (count: number): number => Math.floor((count * count) / 4);

const besideOf = (cell: number): number[] => [cell >= columns ? cell - columns : -1, cell + columns < grid.length ? cell + columns : -1, columnOf(cell) ? cell - 1 : -1, columnOf(cell) < columns - 1 ? cell + 1 : -1].filter((next) => next >= 0);
const isPlain = (jelly: string | undefined) => jelly !== undefined && jelly < rainbow && jelly !== none;

const floodOf = (box: string, cell: number, kind: string): number[] => {
    const group = [cell];
    for (const each of group) for (const next of besideOf(each)) if ((box[next] === kind || box[next] === rainbow) && !group.includes(next)) group.push(next);
    return group;
};

export const groupOf = (box: string, cell: number): number[] => {
    if (box[cell] === bomb) return [cell, ...grid.filter((other) => other !== cell && box[other] !== none && Math.abs(columnOf(other) - columnOf(cell)) <= 1 && Math.abs(rowOf(other) - rowOf(cell)) <= 1)];
    if (box[cell] !== rainbow) return floodOf(box, cell, box[cell]);
    const floods = besideOf(cell).filter((next) => isPlain(box[next])).map((next) => floodOf(box, cell, box[next]));
    return floods.reduce((best, flood) => (flood.length > best.length ? flood : best), [cell]);
};

const hasGroup = (box: string) => grid.some((cell) => box[cell] === bomb || box[cell] === rainbow || (box[cell] !== none && ((columnOf(cell) < columns - 1 && box[cell] === box[cell + 1]) || box[cell] === box[cell + columns])));

const remaining = (fall: number, age: number) => Math.max(0, fall - (gravity / 2) * (Math.max(0, age) / 1000) ** 2);
const squashed = (fall: number, age: number) => {
    const share = (age - Math.sqrt((2 * fall) / gravity) * 1000) / squashFor;
    return share <= 0 || share >= 1 ? 0 : Math.sin(share * Math.PI) * 0.17;
};

const still = { behind: 0, squash: 0 };
export const posesOf = ({ cells, lanes, laneOf, placeOf }: Layout, pops: readonly Pop[], now: number) => {
    const recent = pops.filter((pop) => now - pop.at < showFor).reverse();
    const gaps = recent.map((pop) => {
        if (pop.slot === nobody) return lanes.map((lane) => [...lane.keys()]);
        const gone: number[][] = lanes.map(() => []);
        for (const cell of pop.cells) gone[laneOf[cell]]?.push(placeOf[cell]);
        return gone.map((each) => each.sort((first, second) => first - second));
    });
    const poses: (typeof still)[] = [];
    for (const cell of cells) {
        const pose = { ...still };
        let from = placeOf[cell];
        for (let each = 0; each < recent.length && from >= 0; each++) {
            const gone = gaps[each][laneOf[cell]];
            if (!gone.length) continue;
            let before = from - gone.length;
            if (before >= 0) for (const place of gone) if (place <= before) before++;
            const age = now - recent[each].at;
            pose.behind += remaining(from - before, age);
            if (from > before) pose.squash = Math.max(pose.squash, squashed(from - before, age));
            from = before;
        }
        poses[cell] = pose;
    }
    return poses;
};

export const jellyAt = (layout: Layout, pops: readonly Pop[], now: number, spot: Point): number => {
    const poses = posesOf(layout, pops, now);
    const inside = grid.find((cell) => Math.abs(centreOf(cell).x - spot.x) <= cellSize / 2 && Math.abs(centreOf(cell).y - spot.y) <= cellSize / 2);
    if (inside === undefined || layout.placeOf[inside] === undefined) return -1;
    return (
        layout.lanes[layout.laneOf[inside]].find((cell) => {
            const { x, y } = spotOf(layout, cell, poses[cell].behind);
            return Math.abs(x - spot.x) <= cellSize / 2 && Math.abs(y - spot.y) <= cellSize / 2;
        }) ?? -1
    );
};

const boxNow = (game: JellyPopGame): Box => game.boxes[game.boxes.length - 1];

const fill = (game: JellyPopGame, layout: number, jellies: string[], ids: number[], now: number) => {
    const fresh = layoutOf(layout).cells.filter((cell) => !jellies[cell]).reverse();
    for (const cell of fresh) {
        const beside = [jellies[cell + columns], columnOf(cell) < columns - 1 ? jellies[cell + 1] : undefined].filter(isPlain);
        jellies[cell] = beside.length && game.random() < alike ? pick(game.random, beside)! : String(whole(game.random, 0, kinds - 1));
        ids[cell] = game.made++;
    }
    game.boxes.push({ at: now, layout, jellies: grid.map((cell) => jellies[cell] || none).join(""), ids });
    return fresh;
};

const freshBox = (game: JellyPopGame, layout: number, now: number) => {
    do {
        if (game.boxes.length && boxNow(game).at === now) game.boxes.pop();
        fill(game, layout, [], [], now);
    } while (!hasGroup(boxNow(game).jellies) || layoutOf(layout).cells.some((cell) => groupOf(boxNow(game).jellies, cell).length > mostAtStart));
};

const refill = (game: JellyPopGame, layout: number, now: number, effects: Effect[]) => {
    const { jellies } = boxNow(game);
    const gone = grid.filter((cell) => jellies[cell] !== none);
    const at = Math.round(now);
    game.pops[++game.popped] = { slot: nobody, at, was: gone.map((cell) => jellies[cell]).join(""), cells: gone, pays: 0 };
    freshBox(game, layout, at);
    effects.push({ kind: "sound", name: "spawn" }, { kind: "note", text: "Filled the Box Afresh" });
};

const popCells = (game: JellyPopGame, slot: number, gone: number[], seen: number, now: number) => {
    const { jellies, ids, layout } = boxNow(game);
    const [nextJellies, nextIds]: [string[], number[]] = [[], []];
    const at = Math.round(now);
    for (const lane of layoutOf(layout).lanes) {
        let place = lane.length - 1;
        for (const cell of lane.toReversed()) {
            if (gone.includes(cell)) continue;
            [nextJellies[lane[place]], nextIds[lane[place]]] = [jellies[cell], ids[cell]];
            place--;
        }
    }
    const id = ++game.popped;
    game.pops[id] = { slot, at, was: gone.map((cell) => jellies[cell]).join(""), cells: gone, pays: payOf(gone.length) };
    game.claims[id] = { seen, ids: gone.map((cell) => ids[cell]) };
    const fresh = fill(game, layout, nextJellies, nextIds, at);
    if (now < game.specialAt) return;
    game.specialAt = now + specialEvery;
    const box = boxNow(game);
    const cell = pick(game.random, fresh);
    box.jellies = box.jellies.slice(0, cell) + (game.random() < 0.5 ? rainbow : bomb) + box.jellies.slice(cell + 1);
};

const tones = ["#e9627f", "#86c65c", "#f3b04a", "#57acdf", "#ab8bea"];

const blobs: { [look: number]: readonly (readonly [x: number, y: number, wide: number, high?: number, tilt?: number])[] } = {
    0: [[-13, -27, 8], [13, -27, 8], [0, -15, 19, 16], [0, 12, 21], [-21, 4, 9, 7], [21, 4, 9, 7], [-13, 28, 11, 8], [13, 28, 11, 8]],
    4: Array.from({ length: 6 }, (_, petal) => [Math.cos(petal * 1.047) * 19, Math.sin(petal * 1.047) * 19, 13.5] as const),
    6: [[-14, -23, 10], [14, -23, 10], [0, -6, 30, 20], [0, 13, 24, 17], [-20, 26, 14, 8], [20, 26, 14, 8]],
    7: [[-5, 13, 27, 19], [11, -13, 17], [30, -10, 9, 5], [-29, 1, 12, 8, 0.7]],
    8: [[-5, 8, 29, 21], [25, -6, 8, 13, -0.5], [19, -22, 12, 7, 0.6], [34, -20, 12, 7, -0.6]],
    9: [[-16, -16, 11.5], [0, -18, 11.5], [16, -16, 11.5], [-8, 0, 11.5], [8, 0, 11.5], [0, 17, 11.5]],
    11: [[-13, -14, 15], [13, -14, 15], [-14, 10, 15], [14, 10, 15], [4, 26, 5, 11, -0.4]],
    14: [[-18, -12, 17, 16, 0.4], [18, -12, 17, 16, -0.4], [-14, 15, 14, 12, -0.4], [14, 15, 14, 12, 0.4], [0, 0, 6, 27]],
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
    } else if (look === 5) {
        context.moveTo(0, 33);
        context.bezierCurveTo(-52, 2, -36, -34, -16, -29);
        context.bezierCurveTo(-6, -27, 0, -20, 0, -15);
        context.bezierCurveTo(0, -20, 6, -27, 16, -29);
        context.bezierCurveTo(36, -34, 52, 2, 0, 33);
    } else if (look === 10) traceSoft(context, [[-28, -18], [0, -26], [28, -18], [23, 10], [0, 35], [-23, 10]], 17);
    else if (look === 12) traceSoft(context, Array.from({ length: 10 }, (_, point): Corner => [Math.sin(point * 0.628) * (point % 2 ? 20 : 38), 2 - Math.cos(point * 0.628) * (point % 2 ? 20 : 38)]), 10);
    else if (look === 13) {
        context.moveTo(0, -36);
        context.bezierCurveTo(8, -14, 28, -2, 27, 13);
        context.bezierCurveTo(25, 38, -25, 38, -27, 13);
        context.bezierCurveTo(-28, -2, -8, -14, 0, -36);
    }
};

const face = (context: Paint, x: number, y: number, apartBy: number, size = 3) => {
    for (const side of [-1, 1]) disc(context, alpha("#1c1826", 0.75), x + side * apartBy, y, size);
};
const shine = (context: Paint, strength: number, x: number, y: number, wide: number, high = wide, tilt = 0) => disc(context, alpha("#ffffff", strength), x, y, wide, high, tilt);

const details: ((context: Paint) => void)[] = [
    (context) => {
        shine(context, 0.26, 0, 14, 13);
        shine(context, alphas.faded, 0, -10, 8, 6);
        face(context, 0, -18, 7, 2.6);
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
        shape(context, "#7cc069", [[-20, -22], [-9, -21], [0, -34], [9, -21], [20, -22], [0, -12]], 4);
        for (const [x, y] of [[-13, -4], [2, -2], [15, -5], [-7, 11], [9, 11], [0, 23]]) disc(context, alpha("#fff3c4", alphas.others), x, y, 1.9, 3);
    },
    (context) => {
        for (const [x, y] of [[-13, -14], [13, -14], [-14, 10], [14, 10]]) shine(context, 0.24, x, y, 7);
    },
    (context) => {
        face(context, 0, -2, 8, 3);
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
];
const glints: Spot[] = [[-9, -26], [-18, -16], [-20, -17], [-18, -13], [-13, -25], [-18, -20], [-20, -10], [4, -22], [-18, -3], [-19, -20], [-15, -12], [-17, -20], [-5, -20], [-7, -14], [-23, -18]];

const drawSpecial = (context: Paint, jelly: string) => {
    if (jelly === bomb) {
        line(context, "#b98f5a", 5, [[12, -20], [18, -33], [29, -32]]);
        drawGlow(context, 30, -32, 20, colours.warning);
        disc(context, "#fff1b8", 30, -32, 5);
        disc(context, "#ffd9a0", 0, 5, 32);
        disc(context, domed(context, "#4a5270", 0, 5, 28), 0, 5, 28);
        block(context, "#ffd9a0", 3, -29, 18, 12, 4);
        return shine(context, alphas.soft, -11, -6, 7, 4.5, -0.7);
    }
    for (const [part, tone] of tones.entries()) {
        context.fillStyle = tone;
        context.beginPath();
        context.moveTo(0, 0);
        context.arc(0, 0, 33, part * 1.257 - 1.571, (part + 1) * 1.257 - 1.55);
        context.fill();
    }
    shape(context, "#ffffff", Array.from({ length: 10 }, (_, point): Spot => [Math.sin(point * 0.628) * (point % 2 ? 8 : 17), -Math.cos(point * 0.628) * (point % 2 ? 8 : 17)]), 4);
    ring(context, alpha("#ffffff", alphas.soft), 3, 0, 0, 32);
    shine(context, alphas.soft, -14, -20, 8, 4.5, -0.7);
};

type Lights = readonly CanvasGradient[];
const drawJelly = (context: Paint, jelly: string, looks: string, lights: Lights, x: number, y: number, size: number, way: Spot = [0, 1], squash = 0, tilt = 0) => {
    const [tight, broad] = [size * (1 - squash), size * (1 + squash * 0.7)];
    context.save();
    context.translate(x + way[0] * squash * 38, y + way[1] * squash * 38);
    if (tilt) context.rotate(tilt);
    context.scale(way[0] ? tight : broad, way[0] ? broad : tight);
    if (isPlain(jelly)) {
        const look = Number(jelly) + kinds * Number(looks[Number(jelly)]);
        context.fillStyle = lights[Number(jelly)];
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
const gearAt: Spot = [1780, 506];
const gauge: Spot = [1826, 640];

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
        line(context, alpha("#ffffff", alphas.tint), 5, [[x - 30, y + 18], [x - 31, y - 30], [x + 18, y - 32]]);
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
        shape(context, terrain.lane, [at(-12, -14), at(-12, 14), at(10, 27), at(10, -27)], 6);
        shape(context, terrain.gold, [at(-5, -5), at(-5, 5), at(5, 0)], 2);
    }
};

const bunting = ["#f7a3bf", "#ffe08a", "#9ad8f2", "#b9e39a"];
const drawShop = (context: Paint, layout: number, pops: readonly Pop[], now: number) => {
    drawLayer(context, "jellyPop", "shop", paintShop);
    drawLayer(context, "jellyPopBox", String(layout), (layer) => paintBox(layer, layout));
    for (const [from, to] of [[-20, 196], [1724, 1940]]) {
        const at = (share: number): Spot => [from + (to - from) * share, 150 + Math.sin(share * Math.PI) * 26];
        line(context, "#f5e9dd", 3, [at(0), [(from + to) / 2, 202], at(1)]);
        for (let flag = 1; flag < 7; flag++) {
            const [x, y] = at(flag / 7);
            const sway = Math.sin(now / 700 + flag + from) * 2.5;
            shape(context, bunting[flag % 4], [[x - 12, y], [x + 12, y], [x + sway, y + 25]], 5);
        }
    }
    const busy = pops.length ? Math.min(1, pops.reduce((sum, pop) => sum + pop.cells.length * Math.max(0, 1 - (now - pop.at) / showFor), 0) / 12) : 0;
    const angle = Math.PI * (0.86 + 1.1 * (0.18 + 0.7 * busy)) + Math.sin(now / 130) * 0.03;
    line(context, "#b8323f", 5, [gauge, [gauge[0] + Math.cos(angle) * 25, gauge[1] + Math.sin(angle) * 25]]);
    disc(context, "#4a3a2c", ...gauge, 6);
    context.save();
    context.translate(...gearAt);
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

const bridge = 30;
const drawBridges = (context: Paint, box: string, layout: Layout, poses: readonly (typeof still)[], gone: ReadonlySet<number>) => {
    for (let kind = 0; kind < kinds; kind++) {
        const joins = (cell: number) => box[cell] === String(kind) || box[cell] === rainbow;
        context.beginPath();
        for (const cell of layout.cells) {
            if (!joins(cell) || gone.has(cell)) continue;
            for (const next of [columnOf(cell) < columns - 1 ? cell + 1 : -1, cell + columns]) {
                if (next < 0 || !joins(next) || (box[next] === rainbow && box[cell] === rainbow) || gone.has(next)) continue;
                const [from, to] = [spotOf(layout, cell, poses[cell].behind), spotOf(layout, next, poses[next].behind)];
                if (apart(from, to) > cellSize * 1.05) continue;
                context.moveTo(from.x, from.y);
                context.lineTo(to.x, to.y);
            }
        }
        context.lineCap = "round";
        context.lineWidth = bridge;
        context.strokeStyle = alpha(tones[kind], 0.5);
        context.stroke();
    }
};

const flashFor = 170;
const drawBurst = (context: Paint, { was, cells }: Pick<Pop, "was" | "cells">, looks: string, lights: Lights, age: number) => {
    const share = age / 420;
    if (share < 0 || share >= 1) return;
    const out = ease(share);
    const base = context.globalAlpha;
    for (const [index, cell] of cells.entries()) {
        const { x, y } = centreOf(cell);
        if (age < flashFor) {
            context.globalAlpha = base * (1 - age / flashFor);
            drawJelly(context, was[index], looks, lights, x, y, 1 + (0.5 * age) / flashFor);
            context.globalAlpha = base;
        }
        ring(context, alpha("#ffffff", alphas.soft * (1 - share)), 8 * (1 - share), x, y, 22 + 26 * out);
        for (let drop = 0; drop < (cells.length > 40 ? 3 : 7); drop++) {
            const angle = drop * 0.898 + cell;
            const far = (22 + ((drop * 37 + cell * 13) % 26)) * out;
            disc(context, alpha(tones[Number(was[index])] ?? "#ffe9a8", 1 - share * share), x + Math.cos(angle) * far, y + Math.sin(angle) * far + share * share * 34, (11 - (drop % 3) * 2.4) * (1 - share * 0.6));
        }
    }
    if (!was.includes(bomb) || cells.length > 9) return;
    const { x, y } = centreOf(cells[was.indexOf(bomb)]);
    disc(context, alpha("#fff1c9", 0.8 * (1 - share)), x, y, 40 + 100 * out);
    ring(context, alpha(colours.warning, 1 - share), 14 * (1 - share), x, y, 40 + 130 * out);
};

let tap: { at: number; last: number; was: string; cells: number[]; single: number; shown: number[] } = { at: 0, last: 0, was: "", cells: [], single: -1, shown: [] };

const tapped = (view: JellyPopView, page: DrawPage, pops: readonly Pop[], spot: Point | undefined) => {
    const { clickedAt, now, you } = page;
    const layout = layoutOf(view.layout);
    const held = you !== undefined && (view.stuck[you] ?? 0) > (clickedAt ?? 0);
    if (clickedAt !== undefined && clickedAt !== tap.at) {
        const open = spot && clickedAt >= view.goAt && clickedAt < view.endsAt && !held && clickedAt >= (tap.single < 0 ? 0 : tap.at + stuckFor);
        const cell = open ? jellyAt(layout, pops, clickedAt, spot) : -1;
        const group = cell < 0 ? [] : groupOf(view.box, cell);
        tap = { at: clickedAt, last: Math.max(0, ...Object.keys(view.pops).map(Number)), was: group.map((each) => view.box[each]).join(""), cells: group.length > 1 ? group : [], single: group.length === 1 ? cell : -1, shown: group.length > 1 ? group : [] };
    }
    for (const [key, pop] of Object.entries(view.pops)) {
        if (Number(key) <= tap.last) continue;
        tap.last = Number(key);
        const moved = (cell: number) => {
            const { lanes, laneOf, placeOf } = layout;
            return lanes[laneOf[cell]][placeOf[cell] + pop.cells.filter((other) => laneOf[other] === laneOf[cell] && placeOf[other] > placeOf[cell]).length];
        };
        if (pop.slot === nobody) tap.single = -1;
        tap.cells = pop.slot === you || pop.slot === nobody ? [] : tap.cells.filter((cell) => !pop.cells.includes(cell)).map(moved);
        if (tap.single >= 0) tap.single = pop.cells.includes(tap.single) ? -1 : moved(tap.single);
    }
    if (now - tap.at > answerFor) tap = { ...tap, cells: [], single: -1, shown: [] };
};

interface Plan {
    cell: number;
    kind: string;
    go: number;
}
const isPlan = (value: unknown): value is Plan => typeof value === "object" && value !== null && "go" in value && "cell" in value;

export default {
    id: "jellyPop",
    title: "Jelly Pop",
    rules: ["Click jellies of one kind that touch", "Bigger groups pay far more"],
    blurb: "Pop the biggest groups of jellies",
    track: "dance",
    mouse: "point",
    air: "glitter",
    golden: "points",

    start: (slots, random, goAt) => {
        const sides = [0, ...shuffle(random, [1, 2, 3])];
        const codes = shuffle(random, [...shapes.keys()]).slice(0, boxesIn).map((shape, box) => shape * 8 + sides[box] * 2 + whole(random, 0, 1));
        const looks = Array.from({ length: kinds }, () => whole(random, 0, looksEach - 1)).join("");
        const game: JellyPopGame = { slots, random, goAt, endsAt: goAt + length, turnAt: goAt + boxFor, specialAt: goAt + specialEvery, layouts: codes, looks, boxes: [], made: 0, pops: {}, popped: 0, claims: {}, stuck: {}, points: zeros(slots), biggest: zeros(slots) };
        freshBox(game, codes[0], 0);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        for (const [key, claim] of Object.entries(game.claims)) {
            if (now < claim.seen + grace) continue;
            const pop = game.pops[Number(key)];
            delete game.claims[Number(key)];
            if (!pop || !game.slots.includes(pop.slot)) continue;
            game.points[pop.slot] = (game.points[pop.slot] ?? 0) + pop.pays;
            game.biggest[pop.slot] = Math.max(game.biggest[pop.slot] ?? 0, pop.cells.length);
        }
        for (const [key, pop] of Object.entries(game.pops)) if (now - pop.at > keepFor) delete game.pops[Number(key)];
        while (game.boxes.length > 1 && game.boxes[1].at < now - keepFor) game.boxes.shift();
        if (now >= game.turnAt && game.turnAt < game.endsAt) {
            refill(game, game.layouts[Math.round((game.turnAt - game.goAt) / boxFor)], now, effects);
            game.turnAt += boxFor;
        } else if (!hasGroup(boxNow(game).jellies)) refill(game, boxNow(game).layout, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = now - message.lag;
        if (seen < game.goAt || seen >= game.endsAt || seen < (game.stuck[slot] ?? 0)) return;
        // A pop by someone else reaches a page its lag late, so this page still saw the box of then
        const saw = game.boxes.findLast((box) => box.at <= seen - Math.max(0, message.lag - 1000 / 60)) ?? game.boxes[0];
        const cell = jellyAt(layoutOf(saw.layout), Object.values(game.pops).filter((pop) => pop.at <= saw.at), seen, message);
        if (cell < 0) return;
        const id = saw.ids[cell];
        const rival = Object.entries(game.claims).find(([, claim]) => claim.ids.includes(id));
        if (rival) {
            const [key, claim] = rival;
            const pop = game.pops[Number(key)];
            if (seen >= claim.seen || pop.slot === slot) return;
            claim.seen = seen;
            pop.slot = slot;
            effects.push({ kind: "sound", name: "match", slot });
            return;
        }
        const { jellies, ids } = boxNow(game);
        if (!ids.includes(id)) return;
        const group = groupOf(saw.jellies, cell).map((each) => ids.indexOf(saw.ids[each]));
        const here = (group.length > 1 ? group : groupOf(jellies, ids.indexOf(id))).filter((each) => each >= 0);
        if (here.length < 2) {
            if (group.length > 1) return;
            game.stuck[slot] = Math.round(seen + stuckFor);
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        popCells(game, slot, here, seen, now);
        const boomed = saw.jellies[cell] === bomb;
        effects.push({ kind: "sound", name: boomed ? "boom" : here.length >= 8 ? "perfect" : `pad${Math.min(5, here.length - 2)}`, slot });
    },

    view: (game, now) => ({
        goAt: game.goAt,
        endsAt: game.endsAt,
        layout: boxNow(game).layout,
        looks: game.looks,
        box: boxNow(game).jellies,
        pops: Object.fromEntries(Object.entries(game.pops).filter(([, pop]) => now - pop.at < showFor)),
        stuck: game.stuck,
        points: game.points,
    }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, at, luck, noticed }) => {
        if (now < view.goAt + 300 + 500 * luck("start") || now >= view.endsAt || now < (view.stuck[slot] ?? 0)) return null;
        const last = noticed?.get("plan");
        let plan = isPlan(last) ? last : null;
        if (!plan || now > plan.go + 1400 || view.box[plan.cell] !== plan.kind) {
            const turn = Math.floor(now / 100);
            const slips = luck(`slip ${turn}`) < 0.04;
            let best = { cell: -1, worth: 0 };
            const done = new Set<number>();
            for (const cell of layoutOf(view.layout).cells) {
                if (done.has(cell)) continue;
                const group = groupOf(view.box, cell);
                if (isPlain(view.box[cell])) for (const each of group) done.add(each);
                if (group.length < 2 && !slips) continue;
                const worth = ((payOf(group.length) + 0.4) * (0.3 + luck(`eye ${turn} ${cell}`))) / (500 + apart(centreOf(cell), at));
                if (worth > best.worth) best = { cell: isPlain(view.box[cell]) ? group[Math.floor(luck(`part ${turn}`) * group.length)] : cell, worth };
            }
            if (best.cell < 0) return null;
            plan = { cell: best.cell, kind: view.box[best.cell], go: now + 350 + 350 * luck("pace") + 700 * luck(`think ${turn}`) };
            noticed?.set("plan", plan);
        }
        const { x, y } = centreOf(plan.cell);
        return { x: x + (luck(`x ${plan.go}`) - 0.5) * 40, y: y + (luck(`y ${plan.go}`) - 0.5) * 40, click: now >= plan.go };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const spot = you === undefined || view.points[you] === undefined ? undefined : page.positions?.[you];
        const pops = Object.values(view.pops);
        const layout = layoutOf(view.layout);
        tapped(view, page, pops, spot);
        drawShop(context, view.layout, pops, now);
        const poses = posesOf(layout, pops, now);
        const gone = new Set(tap.cells);
        const held = you === undefined ? 0 : Math.max((view.stuck[you] ?? 0) - now, tap.single >= 0 ? tap.at + stuckFor - now : 0);
        const under = spot && now >= view.goAt && now < view.endsAt && held <= 0 ? jellyAt(layout, pops, now, spot) : -1;
        const group = under < 0 || gone.has(under) ? [] : groupOf(view.box, under);
        const hover = ease(shownFor("jellyPopHover", group.length > 1 ? `${view.box[under]} ${Math.min(...group)}` : null, now) / pressFor);

        context.save();
        context.beginPath();
        for (const corners of layout.outlines) traceSoft(context, corners, 22);
        context.clip();
        drawBridges(context, view.box, layout, poses, gone);
        if (group.length > 1) {
            context.beginPath();
            for (const loop of outlinesOf(group.map((cell) => cornersOf(spotOf(layout, cell, poses[cell].behind))))) traceSoft(context, loop, 24);
            context.fillStyle = alpha("#ffffff", 0.16 * hover);
            context.fill();
            context.lineWidth = strokes.thin;
            context.strokeStyle = alpha("#ffffff", alphas.soft * hover);
            context.stroke();
        }
        const lights = tones.map((tone) => domed(context, tone, 0, 0, 34));
        const lit = new Set(group.length > 1 ? group : []);
        const resting = grid.map((cell) => (!poses[cell] || gone.has(cell) || cell === tap.single || poses[cell].behind || poses[cell].squash ? none : view.box[cell]));
        drawLayer(context, "jellyPopResting", `${view.looks} ${resting.join("")}`, (layer) => {
            for (const cell of layout.cells) if (resting[cell] !== none) drawJelly(layer, resting[cell], view.looks, lights, centreOf(cell).x, centreOf(cell).y, 1);
        }, null);
        for (const cell of layout.cells) {
            if (gone.has(cell) || (resting[cell] !== none && !lit.has(cell))) continue;
            const { behind, squash } = poses[cell];
            const { x, y } = spotOf(layout, cell, behind);
            const wobble = cell === tap.single && held > 0 ? Math.sin((now - tap.at) / 34) * 0.24 * (held / stuckFor) : 0;
            drawJelly(context, view.box[cell], view.looks, lights, x, y, lit.has(cell) ? 1 + 0.07 * hover : 1, layout.way, squash, wobble);
        }
        context.restore();

        for (const pop of pops) {
            const puff = (now - pop.at) / 520;
            if (puff >= 0 && puff < 1) for (const lane of new Set(pop.cells.map((cell) => layout.laneOf[cell]))) {
                if (lane === undefined) continue;
                const { x, y } = spotOf(layout, layout.lanes[lane][0], 0.55 + 0.2 * puff);
                for (const side of [-1, 1]) disc(context, alpha("#ffffff", 0.42 * (1 - puff)), x + layout.way[1] * side * (12 + 26 * ease(puff)), y + layout.way[0] * side * (12 + 26 * ease(puff)), 8 + 13 * puff);
            }
            if (pop.slot !== you) drawBurst(context, pop, view.looks, lights, now - pop.at);
        }
        if (tap.shown.length) drawBurst(context, { was: tap.was, cells: tap.shown }, view.looks, lights, now - tap.at);
        for (const pop of pops) {
            if (pop.slot === nobody) continue;
            const spots = pop.cells.map(centreOf);
            const [x, y] = [spots.reduce((sum, each) => sum + each.x, 0) / spots.length, spots.reduce((sum, each) => sum + each.y, 0) / spots.length];
            const share = (now - pop.at) / showFor;
            context.globalAlpha = 1 - share ** 3;
            const rise = y - popRise * ease(share);
            drawMarkers(context, [{ slot: pop.slot, x: x - 34, y: rise, size: markers.card, alpha: context.globalAlpha }]);
            drawText(context, `+${pop.pays}`, x - 12, rise, { size: pop.cells.length < 6 ? sizes.title : sizes.heading, weight: 700, colour: lookOf(pop.slot).colour });
            context.globalAlpha = 1;
        }
        if (you === undefined || !spot) return;
        if (group.length > 1) drawText(context, `+${payOf(group.length)}`, spot.x, spot.y - 40, { size: sizes.title, weight: 700, align: "center" });
        if (held > 0) drawProgressRing(context, spot.x, spot.y, pointerSize + strokes.ring, 1 - held / stuckFor, colours.danger);
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: held > 0 ? alphas.soft : 1 }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt + grace && !Object.keys(game.claims).length,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Sweet Tooth",
        lines: ["Waited for the big one", "Left nothing for dessert"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.biggest[slot] ?? 0) >= 5).map((slot) => ({ slot, value: game.biggest[slot], text: `${game.biggest[slot]} Jellies` })),
    }),
} satisfies MiniGame<JellyPopGame, JellyPopView>;
