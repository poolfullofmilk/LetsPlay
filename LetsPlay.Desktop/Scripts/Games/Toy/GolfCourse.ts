import type { Point, Random } from "../Contract.ts";
import { apart, clamp, mix, nearestOn } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { areaOf, eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { crossed, Field, isInside, nested } from "./Outlines.ts";
import { graded, lanterns } from "./Props.ts";
import { lean, rise } from "./Stage.ts";
import type { Build } from "./Toys.ts";

export interface Laid {
    course: Course;
    random: Random;
    sign: number;
}

export interface Lake extends Point {
    wide: number;
    high: number;
}
export interface Ground {
    lake: Lake | null;
    corner: Point | null;
    farAt: (x: number, y: number) => number;
    dipAt: (x: number, y: number) => number;
    heightAt: (x: number, y: number) => number;
    reachAt: (turn: number) => number;
    outline: (grown: number, wave: number, seed: number) => Flat[][][];
}

export const whole = Math.PI * 2;
export const drop = 36;
export const curbHigh = 10;
export const curbDown = 3;
export const rampLong = 62;
export const rampWide = 66;
export const rampHigh = 30;
export const railHalf = 7;
const bowlDeep = 17;
const lipOf = 32;
export const highAt = ({ ramps, funnels }: Pick<Course, "ramps" | "funnels">, spot: Point): number => {
    const funnel = funnels.find((funnel) => apart(funnel, spot) < funnel.reach);
    if (funnel) return -bowlDeep * (1 - Math.max(apart(funnel, spot), lipOf) / funnel.reach) ** 1.4;
    const ramp = ramps.find(({ x, y, push }) => Math.abs((spot.x - x) * push.x + (spot.y - y) * push.y) <= rampLong && Math.abs((spot.x - x) * push.y - (spot.y - y) * push.x) < rampWide);
    return ramp ? (((spot.x - ramp.x) * ramp.push.x + (spot.y - ramp.y) * ramp.push.y) / rampLong + 1) * (rampHigh / 2) : 0;
};
const room = [-140, -140, 2200, 1360] as const;
export const soft = (share: number): number => {
    const at = clamp(share, 0, 1);
    return at * at * (3 - 2 * at);
};
export const oval = (x: number, y: number, wide: number, high: number, sides = 56): Flat[] => Array.from({ length: sides }, (_, side): Flat => [x + Math.cos((side / sides) * whole) * wide, y + Math.sin((side / sides) * whole) * high]);
export const boxed = (x: number, y: number, wide: number, high: number, round: number): Flat[] =>
    [
        [1, 1, 0],
        [-1, 1, 1],
        [-1, -1, 2],
        [1, -1, 3],
    ].flatMap(([across, down, quarter]) => Array.from({ length: 7 }, (_, step): Flat => [x + across * (wide - round) + Math.cos((quarter + step / 6) * (Math.PI / 2)) * round, y + down * (high - round) + Math.sin((quarter + step / 6) * (Math.PI / 2)) * round]));

const sampled = ({ far, left, top, cell, columns, rows }: Field, most: number) => (x: number, y: number): number => {
    const [atX, atY] = [clamp((x - left) / cell, 0, columns - 1.001), clamp((y - top) / cell, 0, rows - 1.001)];
    const [column, row] = [Math.floor(atX), Math.floor(atY)];
    const at = (across: number, down: number) => clamp(far[(row + down) * columns + column + across], -most, most);
    return mix(mix(at(0, 0), at(1, 0), atX - column), mix(at(0, 1), at(1, 1), atX - column), atY - row);
};
const farFrom = (loops: readonly Flat[][], reach: number, cell: number): Field => {
    const field = Field.of(loops, ...room, cell);
    for (const loop of loops) loop.forEach((from, index) => field.near(from, loop[(index + 1) % loop.length], reach));
    return field;
};

export const along = (loop: readonly Flat[], step: (place: number) => number, put: (x: number, y: number, turn: number, place: number) => void): void => {
    let [left, place] = [step(0), 0];
    for (let index = 1; index < loop.length; index++) {
        const [[fromX, fromY], [toX, toY]] = [loop[index - 1], loop[index]];
        const long = Math.hypot(toX - fromX, toY - fromY);
        let gone = left;
        for (; gone < long; gone += step(++place)) put(fromX + ((toX - fromX) * gone) / long, fromY + ((toY - fromY) * gone) / long, Math.atan2(toY - fromY, toX - fromX), place);
        left = gone - long;
    }
};
export const dashes = (line: readonly Flat[], lengths: (place: number) => readonly [gap: number, long: number]): Flat[][] => {
    const parts: Flat[][] = [];
    let [place, isGap, left] = [0, true, lengths(0)[0]];
    for (let index = 1; index < line.length; index++) {
        const [[fromX, fromY], [toX, toY]] = [line[index - 1], line[index]];
        const long = Math.hypot(toX - fromX, toY - fromY);
        let gone = 0;
        while (long - gone > left) {
            gone += left;
            const spot: Flat = [mix(fromX, toX, gone / long), mix(fromY, toY, gone / long)];
            if (isGap) parts.push([spot]);
            else parts.at(-1)!.push(spot);
            isGap = !isGap;
            left = lengths(isGap ? ++place : place)[isGap ? 0 : 1];
        }
        left -= long - gone;
        if (!isGap) parts.at(-1)!.push([toX, toY]);
    }
    return parts.filter((part) => part.length > 1);
};
const wound = (loop: readonly Flat[], way: 1 | -1): Flat[] => (areaOf(loop) * way > 0 ? [...loop] : loop.toReversed());
export const closed = (loop: readonly Flat[]): Flat[] => [...loop, loop[0], loop[1]];

export const layGround = ({ loose }: Diorama, skinOf: (x: number, y: number) => Skin, heightAt: (x: number, y: number) => number, step = 11): void => {
    const [columns, rows] = [Math.ceil(2120 / step), Math.ceil(1320 / step)];
    const highs = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) highs[row * columns + column] = heightAt(column * step - 100, row * step - 120);
    const at = (column: number, row: number) => highs[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];
    loose.weave(columns, rows, (column, row) => {
        const [x, y] = [column * step - 100, row * step - 120];
        loose.wear(skinOf(x, y));
        loose.corner(x, y, at(column, row), at(column - 1, row) - at(column + 1, row), at(column, row - 1) - at(column, row + 1), step * 2);
    });
};

const patch = ({ loose }: Diorama, skin: Skin, loop: readonly Flat[], [middleX, middleY]: Flat, z: number, [tiltX, tiltY]: Flat = [0, 0]): void => {
    loose.wear(skin);
    loose.weave(loop.length, 2, (side, row) => void loose.corner(row ? loop[side][0] : middleX, row ? loop[side][1] : middleY, z, tiltX, tiltY, 1), true);
};

const puddle = (toys: Diorama, { x, y, wide, high }: { x: number; y: number; wide: number; high: number }, [shallow, middle, deep]: readonly [string, string, string], bank: Skin, z = 0): void => {
    const water = (colour: string): Skin => ({ kind: "water", colour });
    toys.swell(x, y, wide, high, [
        [0, z - 9, water(deep)],
        [0.45, z - 9, water(deep)],
        [0.72, z - 8.8, water(middle)],
        [0.88, z - 8.4, water(shallow)],
        [0.95, z - 7.6, water(shallow)],
        [0.955, z - 6.6, bank],
        [1.03, z - 0.4, bank],
        [1.12, z - 2.4, bank],
    ], 0);
};

export const curbShape: readonly Flat[] = [
    [11.4, -4],
    [11.4, 5],
    [9.8, 8.4],
    [6, curbHigh],
    [0, curbHigh + 0.7],
    [-6, curbHigh],
    [-9.8, 8.4],
    [-11.4, 5],
    [-11.4, -4],
];
export const hoop = ({ loose }: Diorama, skin: Skin, x: number, y: number, turn: number, thick: number, up = 0): void =>
    loose.within(placed(moved(x, y + curbDown), spun(turn)), () => loose.tube(skin, curbShape.map(([out, high]): Vec => [0, out * 1.02, high + up]), thick, 6));
const curbs = (toys: Diorama, lines: readonly Flat[][], skin: Skin): void => {
    for (const line of lines) {
        const spots = line.map(([x, y]): Flat => [x, y + curbDown]);
        if (skin.kind !== "wood") {
            toys.lane(skin, spots, curbShape);
            continue;
        }
        const isDown = (place: number) => Math.abs(spots[place + 1][1] - spots[place][1]) > Math.abs(spots[place + 1][0] - spots[place][0]);
        for (let first = 0, last = 1; last < spots.length; last++) {
            if (last < spots.length - 1 && isDown(last) === isDown(first)) continue;
            toys.lane({ along: isDown(first) ? 1 : 0, ...skin }, spots.slice(Math.max(0, first - 1), last + 2), curbShape);
            first = last;
            if (line.length > 3) hoop(toys, { kind: "metal", colour: "#7d8289" }, line[last][0], line[last][1], Math.atan2(spots[last][1] - spots[last - 1][1], spots[last][0] - spots[last - 1][0]), 3.2, -1.4);
        }
    }
};
export const markSpot = ({ x, y, size }: Course["mark"], foot: number, scale: number, [across, down, up]: Vec, z = -drop): Point => ({ x: x + across * scale * size, y: y + foot * size - z * rise + (lean * down - rise * lean * up) * scale * size });

const chevrons = ({ loose }: Diorama, skin: Skin, { x, y, wide, high, push }: Course["slopes"][number]): void => {
    const [ahead, across] = push.x ? [wide, high] : [high, wide];
    const columns = Math.floor(across / 62);
    for (let column = -columns; column <= columns; column++)
        for (const row of ahead > 90 ? [-0.5, 0, 0.5] : [-0.38, 0.38]) {
            const at = (aside: number, on: number): Vec => (push.x ? [x + push.x * (row * ahead + on), y + column * 58 + aside, 0.9] : [x + column * 58 + aside, y + push.y * (row * ahead + on), 0.9]);
            loose.tube(skin, [at(-16, -7), at(-8, 0), at(0, 7), at(8, 0), at(16, -7)], 2.7, 7);
        }
};

export interface Coat {
    felt: readonly [string, string];
    curb: Skin;
    deco: (toys: Diorama, line: readonly Flat[], random: Random) => void;
    pond: readonly [string, string, string];
    bank: Skin;
    pebbles: (toys: Diorama, x: number, y: number, random: Random, place: number) => void;
    floats: (toys: Diorama, one: Flat, other: Flat, place: number) => void;
    sand: readonly [string, string];
    ice: readonly [string, string];
    chevron: Skin;
    tee: (toys: Diorama, x: number, y: number) => void;
    bumper: (mould: Mould, radius: number) => void;
    straw?: Skin;
    band?: Skin;
}
export interface Land {
    coat: Coat;
    sign: readonly [board: Skin, plate: string];
    basin: number;
    relief: (x: number, y: number, seed: number) => number;
    lay: (toys: Diorama, laid: Laid, ground: Ground) => void | ((x: number, y: number) => boolean);
    landmark: (toys: Diorama, mark: Course["mark"], course: Course) => void;
    corner: (toys: Diorama, spot: Point) => void;
    singles: readonly Placed[];
    berth?: number;
    things: readonly Thing[];
}

const afloat = [[-0.34, 0.2, 0.4, -0.12], [0.1, 0.52, -0.52, -0.36], [0.62, 0.36, -0.02, -0.5]] as const;
const layRamps = ({ loose }: Diorama, { ramps }: Course): void => {
    const [red, cream, gold]: Skin[] = [{ kind: "enamel", colour: "#dd4f38" }, { kind: "enamel", colour: "#f6eedf" }, { kind: "enamel", colour: "#f2b632" }];
    const side: Skin = { kind: "wood", colour: "#b98a55", along: 0 };
    const long = Math.hypot(rampLong * 2, rampHigh);
    for (const { x, y, push } of ramps)
        loose.within(placed(moved(x, y), spun(Math.atan2(push.y, push.x))), () => {
            for (const aside of [-1, 1]) loose.sheet(side, 9, 3, (on, up) => [(on * 2 - 1) * rampLong, aside * (rampWide + 3), up * (on * rampHigh + 1) - 1], -aside);
            loose.sheet(side, 3, 3, (on, up) => [rampLong, (on * 2 - 1) * (rampWide + 3), up * (rampHigh + 1) - 1]);
            loose.within(placed(moved(0, 0, rampHigh / 2 - 5), spun(-Math.atan2(rampHigh, rampLong * 2), 1)), () => {
                loose.box(red, 0, 0, 0, long, rampWide * 2, 6, 2);
                for (const on of [-34, -4, 26]) loose.tube(cream, [[on - 14, -36, 4.6], [on - 1, -17, 4.6], [on + 12, 0, 4.6], [on - 1, 17, 4.6], [on - 14, 36, 4.6]], 4.6, 9);
                loose.box(gold, long / 2 - 5, 0, 1.4, 11, rampWide * 2 - 10, 6.6, 2.6);
                for (const aside of [-1, 1]) loose.box(cream, 0, aside * rampWide, 1, long + 5, railHalf * 2, 16, 5);
            });
        });
};
const layFunnel = (toys: Diorama, course: Course, { x, y, reach, turn }: Course["funnels"][number], felt: string, inner: number): void => {
    const deep = graded([felt, "#13241f"], 24);
    const at = (share: number, aside: number, up: number): Vec => {
        const [spotX, spotY] = [x + Math.cos(aside) * share * reach, y + Math.sin(aside) * share * reach];
        return [spotX, spotY, highAt(course, { x: spotX, y: spotY }) + up];
    };
    const rows = Array.from({ length: 16 }, (_, ring) => {
        const share = mix(inner / reach, 0.999, ring / 15);
        return [share, at(share, 0, 0)[2], { kind: "felt", colour: deep[Math.round(13 * (1 - share) ** 1.15)] }] as const;
    });
    toys.swell(x, y, reach, reach, [...rows, [1.03, -1.4, { kind: "felt", colour: felt }]], 0);
    const chalk: Skin = { kind: "cotton", colour: "#e9f2e4" };
    toys.loose.tube(chalk, Array.from({ length: 65 }, (_, step): Vec => at(0.985, (step / 64) * whole, 0.7)), 2.8, 7);
    for (let arm = 0; arm < 5; arm++) toys.loose.tube(chalk, Array.from({ length: 26 }, (_, step): Vec => {
        const share = mix(0.93, (inner + 12) / reach, step / 25);
        return at(share, (arm / 5) * whole + turn * share * 2.3, 0.7);
    }), (share) => 3.4 - share * 2, 7);
};
const layCup = ({ loose }: Diorama, x: number, y: number, z: number): void => {
    loose.lathe({ kind: "painted", colour: "#fbf6ea" }, x, y, z, eased([[26.6, -9], [28, 0.4], [30, 1.7], [32.4, 0.6], [32.6, -2]], 0.8), 48);
    loose.lathe({ kind: "painted", colour: "#5b5047" }, x, y, z, eased([[27, -34 - z], [26.6, -9]], 0.1), 48);
    loose.lathe({ kind: "painted", colour: "#1d1a19" }, x, y, -34, eased([[0, 0], [28, 0], [28, 0.6], [0, 0.6]], 0.1), 40);
};
const layGreen = (toys: Diorama, course: Course, coat: Coat, random: Random, farAt: Ground["farAt"]): void => {
    const { rims, boards, bumpers, sands, ices, ponds, slopes, bars, rotors, pipes, fans, funnels, wheels, tee, cup } = course;
    const { loose } = toys;
    const isSunk = (spot: Point) => [...funnels, ...wheels].some((round) => apart(round, spot) < round.reach);
    const holes = [...[...ponds.filter((pond) => !isSunk(pond)), ...sands, ...ices].map(({ x, y, wide, high }) => oval(x, y, wide, high)), ...funnels.map(({ x, y, reach }) => oval(x, y, reach, reach, 72)), ...wheels.map(({ x, y, reach }) => oval(x, y, reach + 9, reach + 9, 72))];
    const feltHoles = [...holes, ...(isSunk(cup) ? [] : [oval(cup.x, cup.y, 30, 30, 40)]), ...pipes.filter(({ from }) => !isSunk(from)).map(({ from }) => oval(from.x, from.y, 28, 28, 40))];
    const isOn = (rim: readonly Flat[]) => (hole: readonly Flat[]) => hole.some(([x, y]) => isInside(rim, x, y));
    const felt: Skin = { kind: "felt", colour: coat.felt[0] };
    for (const rim of rims) loose.slab(felt, [rim, ...feltHoles.filter(isOn(rim))], -14, 14, 0.8);
    const stripes = Array.from({ length: 13 }, (_, stripe): Flat[] => {
        const left = stripe * 236 - 560 + 34 * lumps(stripe * 3.1, 2.5, 1);
        return [[left + 560, 80], [left + 672 + 26 * lumps(stripe, 7.5, 3), 80], [left + 112, 1000], [left, 1000]];
    });
    const kept = [...rims.map((rim) => wound(rim, 1)), ...[...ponds.filter((pond) => !isSunk(pond)), ...sands, ...ices].map(({ x, y, wide, high }) => wound(oval(x, y, wide + 5, high + 5), -1)), ...funnels.map(({ x, y, reach }) => wound(oval(x, y, reach + 5, reach + 5, 72), -1)), ...wheels.map(({ x, y, reach }) => wound(oval(x, y, reach + 14, reach + 14, 72), -1)), ...[cup, ...pipes.map(({ from }) => from)].filter(({ x, y }) => !holes.some((hole) => isInside(hole, x, y))).map(({ x, y }) => wound(oval(x, y, 36, 36), -1))];
    for (const loops of nested(crossed(stripes.map((stripe) => wound(stripe, 1)), kept))) loose.slab({ kind: "felt", colour: coat.felt[1] }, loops, -1, 1.35, 0.5);
    for (const { x, y, wide, high, push } of fans) {
        for (const loops of nested(crossed([wound(boxed(x, y, wide, high, 14), 1)], kept))) loose.slab({ kind: "felt", colour: graded([coat.felt[1], "#dcf1fb"], 14)[3] }, loops, -1, 1.8, 0.5);
        const [long, aside] = push.x ? [wide, high] : [high, wide];
        for (const side of [-1, 1])
            for (let on = 20 - long; on < long - 20; on += 38) {
                const [from, to] = [on, on + 19].map((far): Flat => (push.x ? [x + far, y + side * (aside - 7)] : [x + side * (aside - 7), y + far]));
                if ([from, to].every((end) => farAt(...end) < -16) && ![...ponds, ...sands].some((area) => Math.hypot((from[0] - area.x) / area.wide, (from[1] - area.y) / area.high) < 1.12)) loose.tube({ kind: "cotton", colour: "#e4f3f8" }, [[...from, 1], [...to, 1]], 2.6, 7);
            }
    }
    for (const [place, pond] of ponds.entries()) {
        const { wide, high } = pond;
        puddle(toys, pond, coat.pond, coat.bank, isSunk(pond) ? highAt(course, { x: pond.x + wide * 1.06, y: pond.y }) : 0);
        if (isSunk(pond)) continue;
        let [turn, stone] = [random(), 0];
        for (const end = turn + whole - 0.1; turn < end; stone++) {
            const [x, y] = [pond.x + Math.cos(turn) * (wide + 6), pond.y + Math.sin(turn) * (high + 6)];
            if (farAt(x, y) < -22) coat.pebbles(toys, x, y, random, stone);
            turn += (random() < 0.3 ? between(random, 34, 62) : between(random, 13, 21)) / Math.hypot(Math.sin(turn) * wide, Math.cos(turn) * high);
        }
        const across = place % 2 ? -wide : wide;
        for (const [part, [left, low, right, up]] of afloat.slice(0, Math.max(1, Math.round((wide * high) / 21000))).entries()) coat.floats(toys, [pond.x + across * left, pond.y + high * low], [pond.x + across * right, pond.y + high * up], place * 2 + part);
    }
    for (const { x, y, wide, high } of sands) {
        const rows = Array.from({ length: 19 }, (_, ring) => {
            const share = ring / 18;
            const rake = Math.sin(share * 9 * Math.PI) * 0.9 * (share > 0.92 ? 0 : 1);
            return [share * 1.04, -5.6 * (1 - share ** 3) - 0.6 + rake, { kind: "sand", colour: coat.sand[share > 0.86 ? 1 : 0] }] as const;
        });
        toys.swell(x, y, wide, high, rows, 0);
    }
    for (const { x, y, wide, high } of ices) {
        const ice = (colour: string): Skin => ({ kind: "ice", colour });
        if (Math.hypot((cup.x - x) / wide, (cup.y - y) / high) < 1) {
            const kept = [wound(oval(x, y, wide * 1.03, high * 1.03), 1), wound(oval(cup.x, cup.y, 30, 30, 40), -1)];
            for (const [step, colour] of graded([coat.ice[1], coat.ice[0]], 14).entries()) for (const loops of nested(crossed([wound(oval(x, y, wide * (1.02 - step * 0.034), high * (1.02 - step * 0.034)), 1)], kept))) loose.slab(ice(colour), loops, -3.4, 1.8 + step * 0.02, 0.1);
        } else toys.swell(x, y, wide, high, [[0, -1.6, ice(coat.ice[0])], [0.6, -1.6, ice(coat.ice[0])], [0.93, -1.4, ice(coat.ice[1])], [1.03, -0.6, ice(coat.ice[1])]], 0);
        for (let scratch = 0; scratch < Math.round(wide / 11); scratch++) {
            const [turn, far, long] = [random() * whole, Math.sqrt(random()) * 0.72, between(random, 10, 26)];
            const [fromX, fromY] = [x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * high];
            if (apart(cup, { x: fromX, y: fromY }) > 34 + long) loose.tube({ kind: "cotton", colour: "#f1f8fb" }, [[fromX - long, fromY + long * 0.72, -1.4], [fromX, fromY + 2, -1.2], [fromX + long, fromY - long * 0.72, -1.4]], 1, 5);
        }
    }
    for (const funnel of funnels) layFunnel(toys, course, funnel, coat.felt[0], ponds.find((pond) => apart(pond, funnel) < 1)?.wide ?? (apart(cup, funnel) < 1 ? lipOf : 39));
    for (const { x, y, reach } of wheels) {
        loose.lathe({ kind: "painted", colour: "#241d1b" }, x, y, -9, eased([[0, 0], [reach + 8, 0], [reach + 8, 2], [0, 2]], 0.2), 96);
        loose.lathe({ kind: "metal", colour: "#d9b25a" }, x, y, 0, eased([[reach + 3, -8], [reach + 3, 1.4], [reach + 6, 3.4], [reach + 13, 3], [reach + 15, -1.5]], [0, 1.4, 2, 1.6, 0], 4), 96);
    }
    layRamps(toys, course);
    for (const slope of slopes) {
        const { x, y, wide, high, push } = slope;
        patch(toys, { kind: "felt", colour: coat.felt[0] }, boxed(x, y, wide, high, 16), [x, y], 0.62, [push.x * 0.34, push.y * 0.34]);
        chevrons(toys, coat.chevron, slope);
    }
    for (const { x, y, rail, upright } of bars) {
        const sized = (across: number, long: number) => (upright ? [across, long] as const : [long, across] as const);
        for (const side of [-1, 1]) {
            const [wide, high] = sized(12, rail);
            patch(toys, { kind: "felt", colour: coat.felt[1] }, boxed(x + (upright ? side * 18 : 0), y + (upright ? 0 : side * 18), wide, high, 3), [x + (upright ? side * 18 : 0), y + (upright ? 0 : side * 18)], 0.7, upright ? [side * 0.24, 0] : [0, side * 0.24]);
            const [thin, long] = sized(1.7, rail - 6);
            loose.box({ kind: "metal", colour: "#d9b25a" }, x + (upright ? side * 6 : 0), y + (upright ? 0 : side * 6), -1, thin * 2, long * 2, 2.6, 1);
        }
        const [wide, high] = sized(5, rail - 8);
        loose.box({ kind: "painted", colour: "#2c3530" }, x, y, -1, wide * 2, high * 2, 1.5, 0.5);
    }
    for (const { x, y, reach } of rotors) {
        const ring = (out: number, colour: string) => loose.slab({ kind: "felt", colour }, [oval(x, y, out, out), oval(x, y, out - 7, out - 7)], -1, 1.8, 0.5);
        ring(reach + 12, coat.felt[1]);
        ring(reach * 0.62, coat.felt[1]);
        loose.lathe({ kind: "metal", colour: "#d9b25a" }, x, y, 0, eased([[0, 0], [29, 0], [27, 3], [0, 3]], 1.4), 40);
    }
    coat.tee(toys, tee.x, tee.y);
    if (!wheels.some((wheel) => apart(wheel, cup) < wheel.reach)) layCup(toys, cup.x, cup.y, highAt(course, cup));
    const lines = [...rims.map(closed), ...boards.map(([from, to]): Flat[] => [from, [mix(from[0], to[0], 0.5), mix(from[1], to[1], 0.5)], to])];
    curbs(toys, rims.map(closed), coat.curb);
    for (const [from, to] of boards) {
        const long = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2);
        const beam = model(`beam ${coat.curb.kind} ${coat.curb.colour} ${long}`, (mould) => {
            mould.wear(coat.curb);
            mould.weave(curbShape.length, 5, (across, on) => {
                const [[beforeOut, beforeUp], [out, up], [afterOut, afterUp]] = [-1, 0, 1].map((step) => curbShape[clamp(across + step, 0, curbShape.length - 1)]);
                mould.corner((on / 2 - 1) * long, out, up, 0, beforeUp - afterUp, afterOut - beforeOut);
            });
        });
        toys.copy(beam, placed(moved((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + curbDown), spun(Math.atan2(to[1] - from[1], to[0] - from[0]))));
    }
    for (const [from, to] of boards) for (const [x, y] of [from, to]) loose.lathe(coat.curb, x, y + curbDown, -4, eased([[0, 0], [11.4, 0], [11.4, 11], [6, 14], [0, 14.7]], [0, 0, 3, 3, 0], 4), 26);
    for (const line of lines) coat.deco(toys, line, random);
    for (const { x, y, radius } of bumpers) loose.within(moved(x, y + 6), () => coat.bumper(loose, radius));
};

const layPipes = ({ loose }: Diorama, course: Course, { straw, band }: Coat, farAt: Ground["farAt"]): void => {
    const { pipes } = course;
    for (const [index, { from, to, way }] of pipes.entries()) {
        const skin: Skin = { kind: "enamel", colour: ["#3f97dc", "#eab33c", "#e0574a"][index % 3] };
        const dark: Skin = { kind: "painted", colour: "#171c22" };
        const [long, turn] = [apart(from, to), Math.atan2(to.y - from.y, to.x - from.x)];
        const steps = Math.max(18, Math.round(long / 9));
        const spots = Array.from({ length: steps + 1 }, (_, step): Point => ({ x: mix(from.x, to.x, mix(58, long - 34, step / steps) / long), y: mix(from.y, to.y, mix(58, long - 34, step / steps) / long) }));
        const fars = spots.map(({ x, y }) => farAt(x, y));
        const most = fars.lastIndexOf(Math.max(...fars));
        const isOver = fars[most] > 50;
        const upAt = (step: number) => (isOver ? mix(-27, 9, soft((step - most) / Math.max(2, (steps - most) * 0.5))) : mix(-27, 2, soft((step - steps * 0.6) / (steps * 0.4))));
        loose.tube(straw ?? skin, spots.map(({ x, y }, step): Vec => [x, y, upAt(step)]), 23, 32);
        const tiltAt = (step: number) => Math.atan2(upAt(Math.min(steps, step + 1)) - upAt(Math.max(0, step - 1)), (2 * (long - 92)) / steps);
        const at = (place: number, all: (step: number) => number) => mix(all(Math.floor(place)), all(Math.min(steps, Math.floor(place) + 1)), place % 1);
        const winds = Math.max(2, Math.round((long - 90) / 54));
        if (straw)
            loose.sheet(skin, winds * 32 + 1, 5, (spot, side) => {
                const [step, bend] = [clamp(spot + ((side - 0.5) * 0.52) / winds, 0, 1) * steps, spot * winds * whole];
                const aside = Math.cos(bend) * 24.9;
                const tilt = at(step, tiltAt);
                const back = -Math.sin(tilt) * Math.sin(bend) * 24.9;
                return [at(step, (place) => spots[place].x) - Math.sin(turn) * aside + Math.cos(turn) * back, at(step, (place) => spots[place].y) + Math.cos(turn) * aside + Math.sin(turn) * back, at(step, upAt) + Math.cos(tilt) * Math.sin(bend) * 24.9];
            });
        else
            for (let ring = 0; ring < winds; ring++) {
                const step = ((ring + 0.35) / winds) * steps;
                loose.within(placed(moved(at(step, (place) => spots[place].x), at(step, (place) => spots[place].y), at(step, upAt)), spun(turn), spun(-at(step, tiltAt), 1), spun(Math.PI / 2, 1)), () => loose.lathe(band ?? skin, 0, 0, 0, eased([[22, -5], [25.4, -5], [25.4, 5], [22, 5]], 1.6), 40));
            }
        const mouth = (z: number, deep: number) => {
            loose.lathe(skin, 0, 0, z, eased([[26, -12], [26, 1], [30, 7], [37, 5], [40, -1]], [0, 3, 3.6, 3, 0], 5), 48);
            loose.lathe({ kind: "painted", colour: "#27435c" }, 0, 0, z - deep, eased([[28, 0], [26.6, deep + 0.6]], 0.1), 40);
            loose.lathe(dark, 0, 0, z - deep, eased([[0, 0], [29, 0], [29, 1], [0, 1]], 0.1), 40);
        };
        loose.within(moved(from.x, from.y, highAt(course, from)), () => mouth(0, 13));
        loose.within(placed(moved(to.x, to.y), spun(Math.atan2(way.y, way.x))), () => {
            loose.within(placed(moved(-4, 0, 6), spun(0.5, 1)), () => {
                loose.lathe(skin, 0, 0, -24, eased([[0, 0], [24, 0], [30, 8], [30, 30]], [0, 5, 6, 0], 4), 44);
                mouth(13, 2.6);
            });
            for (const far of [58, 86]) loose.tube({ kind: "felt", colour: skin.colour }, [[far, -15, 1], [far + 14, 0, 1], [far, 15, 1]], 3, 7);
        });
    }
};

const layFans = (toys: Diorama, { fans }: Course): void => {
    const { loose } = toys;
    for (const { stand, push } of fans) {
        loose.within(moved(stand.x, stand.y, fanHigh), () => golfFan(wayOf(push), 0)(toys));
        loose.within(moved(stand.x, stand.y), () => {
            loose.lathe({ kind: "enamel", colour: "#f1e6d2" }, 0, 0, -drop - 6, eased([[0, 0], [33, 0], [33, drop], [29, drop + 5], [0, drop + 6]], [0, 0, 4, 4, 0], 4), 40);
            loose.lathe({ kind: "enamel", colour: "#d9443f" }, 0, 0, -9, eased([[33, -3], [34.4, -3], [34.4, 4], [33, 4]], 1), 40);
            loose.lathe({ kind: "metal", colour: "#d9b25a" }, 0, 0, 0, eased([[0, 0], [11, 0], [9, 4], [4.4, 6], [4.4, fanHigh], [0, fanHigh]], [0, 1, 3, 3, 1, 0], 3), 20);
        });
    }
};

const hangSign = ({ loose }: Diorama, sign: number, farAt: Ground["farAt"], board: Skin, plate: string): void => {
    const [left, middle, right] = [829, 960, 1091].map((x) => farAt(x, sign + 16));
    const z = Math.min(left, middle, right) > 48 && left + middle + right > 240 ? 12 - drop : 30;
    const y = sign - 1 + (z + 10) * rise;
    for (const side of [-92, 92]) loose.tube({ kind: "cloth", colour: "#c9ab78" }, [[960 + side, y - 24, z + 3], [960 + side, y - 160, z + 2]], 3, 8);
    loose.box(board, 960, y, z, 262, 56, 9, 4);
    loose.box({ kind: "painted", colour: plate }, 960, y, z + 6, 244, 40, 4.4, 1.6);
    for (const side of [-92, 92]) loose.ball({ kind: "metal", colour: "#d9b25a" }, 960 + side, y - 24, z + 8, 4.4, 4.4, 3);
};

export const of = <Each>(all: readonly Each[], place: number): Each => all[place % all.length];
type Placed = (toys: Diorama, x: number, y: number, z: number, random: Random, place: number, ground: Ground) => void;
export type Thing = readonly [name: string, put: Placed];
export const layRing = ({ loose }: Diorama, { outline }: Ground, { rims }: Course, [grown, wave, seed]: readonly [number, number, number], skin: Skin, z: number, high: number, round: number): void => {
    for (const group of outline(grown, wave, seed)) loose.slab(skin, [...group, ...rims.filter((rim) => isInside(group[0], ...rim[0])).map((rim) => [...rim] as Flat[])], z, high, round);
};
export const layBorder = ({ pipes }: Course, { outline }: Ground, random: Random, [few, near, far, gap]: readonly [few: number, near: number, far: number, gap: number], put: (x: number, y: number, turn: number, place: number) => void, grown = 30): void => {
    let left = few;
    const step = () => {
        if (left-- > 0) return between(random, near, far);
        left = Math.floor(random() * (few + 2));
        return between(random, gap * 0.5, gap);
    };
    for (const loop of outline(grown, 4, 11).flat())
        along(closed(loop), step, (x, y, turn, place) => {
            if (pipes.every(({ from, to }) => apart(nearestOn(from, to, { x, y }), { x, y }) > 48)) put(x, y + between(random, -4, 5), turn, place);
        });
};
const scatter = (toys: Diorama, spots: readonly Point[], things: readonly Thing[], ground: Ground, random: Random): void => {
    const laid: (Point & { name: string })[] = [];
    for (const [place, { x, y }] of [...spots.entries()].sort((one, other) => one[1].y - other[1].y)) {
        const near = laid.filter((spot) => apart(spot, { x, y }) < 230).map(({ name }) => name);
        const used = (name: string) => laid.filter((spot) => spot.name === name).length;
        const [name, put] = [...things].sort((one, other) => near.filter((each) => each === one[0]).length * 9 + used(one[0]) - near.filter((each) => each === other[0]).length * 9 - used(other[0]) + (random() - 0.5) * 1.4)[0];
        const base = ground.farAt(x, y + 34) < 74 ? y + 14 : Math.min(y + 34, 1016);
        if (Math.abs(x - 960) < 190 && base < 262) continue;
        if (ground.lake && Math.hypot((x - ground.lake.x) / (ground.lake.wide + 34), (base - ground.lake.y) / (ground.lake.high + 30)) < 1) continue;
        put(toys, x, base, ground.heightAt(x, base), random, used(name) + (place % 2) * 3, ground);
        laid.push({ x, y, name });
    }
};

const lakeOf = ({ mark, spots }: Course, farAt: Ground["farAt"]): Lake | null => {
    let best: Lake | null = null;
    for (let x = 90; x <= 1830; x += 30)
        for (let y = 150; y <= 960; y += 30) {
            const clear = Math.min(farAt(x, y) - 74, apart({ x, y }, mark) - 176 * mark.size, Math.hypot(Math.max(0, Math.abs(x - 960) - 150), Math.max(0, y - 270)) * 1.2);
            const wide = Math.min(clear, 170);
            if (wide > (best?.wide ?? 62)) best = { x: x < 260 ? x - 40 : x > 1660 ? x + 40 : x, y, wide: wide * 1.06, high: wide * 0.78 };
        }
    return best && spots.length > 8 ? best : null;
};
const cornerOf = ({ mark }: Course, lake: Lake | null, farAt: Ground["farAt"]): Point | null =>
    [{ x: 1846, y: 890 }, { x: 74, y: 890 }, { x: 1862, y: 150 }, { x: 58, y: 160 }].find((spot) => farAt(spot.x, spot.y) > 150 && apart(spot, mark) > 250 * mark.size && (!lake || apart(spot, lake) > lake.wide + 130)) ?? null;

const standsOf = ({ fans }: Course): Flat[][] => fans.map(({ stand }) => oval(stand.x, stand.y, 24, 24, 12));
const sights = new WeakMap<Course, Pick<Ground, "farAt" | "lake" | "corner">>();
export const sightsOf = (course: Course): Pick<Ground, "farAt" | "lake" | "corner"> => {
    const known = sights.get(course);
    if (known) return known;
    const farAt = sampled(farFrom([...course.greens.map((green) => [...green] as Flat[]), ...standsOf(course)], 320, 20), 320);
    const lake = lakeOf(course, farAt);
    const seen = { farAt, lake, corner: cornerOf(course, lake, farAt) };
    sights.set(course, seen);
    return seen;
};

const groundOf = ({ course, random }: Laid, relief: Land["relief"], basin: number): Ground => {
    const band = farFrom([...course.rims.map((rim) => [...rim] as Flat[]), ...standsOf(course)], 100, 10);
    const { farAt, lake, corner } = sightsOf(course);
    const seed = random() * 40;
    const reachAt = (turn: number) => 1 + 0.1 * Math.sin(turn * 2 + seed) + 0.07 * Math.sin(turn * 3 + seed * 2);
    const dipAt = (x: number, y: number) => {
        if (!lake) return 0;
        const turn = Math.atan2((y - lake.y) / lake.high, (x - lake.x) / lake.wide);
        const far = Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high) / reachAt(turn);
        return soft((1.1 - far) / 0.24);
    };
    const { mark } = course;
    return {
        farAt,
        dipAt,
        lake,
        reachAt,
        corner,
        heightAt: (x, y) => {
            const dip = dipAt(x, y);
            const foot = soft((Math.hypot(x - mark.x, y - mark.y - 60 * mark.size) / mark.size - 90) / 60);
            return -drop + (1 - dip) * foot * soft((farAt(x, y) - 60) / 90) * relief(x, y, seed) + (dip > 0 && dip < 1 ? Math.sin(dip * Math.PI) * 9 : 0) - dip * basin;
        },
        outline: (grown, wave, number) => {
            const field = new Field(...room, 10);
            band.far.forEach((far, at) => {
                const [x, y] = [room[0] + (at % band.columns) * 10, room[1] + Math.floor(at / band.columns) * 10];
                field.far[at] = far - grown - (wave && wave * lumps(x / 74, y / 74, number));
            });
            field.soften(1, 60);
            return nested(field.contours());
        },
    };
};

export const layGolf = (toys: Diorama, laid: Laid, { coat, sign, basin, relief, lay, landmark, corner, singles, berth = 84, things }: Land): void => {
    const { course, random } = laid;
    const { mark, spots } = course;
    toys.floor = -drop - 34;
    toys.top = 210;
    const ground = groundOf(laid, relief, basin);
    const { lake, farAt, heightAt } = ground;
    const isShut = lay(toys, laid, ground);
    landmark(toys, mark, course);
    layGreen(toys, course, coat, random, farAt);
    layPipes(toys, course, coat, farAt);
    layFans(toys, course);
    if (ground.corner) corner(toys, ground.corner);
    const kept = ground.corner ? [{ x: ground.corner.x, y: ground.corner.y + 10, reach: 156 }] : [];
    const isAfloat = (x: number, y: number) => !!lake && Math.hypot((x - lake.x) / (lake.wide + 34), (y - lake.y) / (lake.high + 30)) < 1;
    const isFree = ({ x, y }: Point) => !isShut?.(x, y) && !isAfloat(x, y) && farAt(x, y) > 56 && x > 34 && x < 1886 && y > 150 && y < 990 && kept.every((other) => apart(other, { x, y }) > other.reach) && course.pipes.every(({ from, to }) => apart(nearestOn(from, to, { x, y }), { x, y }) > 86);
    const seats = [
        ...(mark.size > 0.7 ? [1, -1] : []).map((side) => ({ x: mark.x + side * 200 * mark.size, y: mark.y + 100 * mark.size })),
        ...(lake ? [0.7, 2.4, 1.6, 5.4].map((turn) => ({ x: lake.x + Math.cos(turn) * lake.wide * 1.3, y: lake.y + Math.sin(turn) * lake.high * 1.36 })) : []),
        ...spots.toSorted((one, other) => farAt(other.x, other.y) - farAt(one.x, one.y)),
    ];
    for (const [place, put] of singles.entries()) {
        const spot = seats.find((seat) => isFree(seat) && farAt(seat.x, seat.y) > 112) ?? seats.find(isFree);
        if (!spot) break;
        put(toys, spot.x, spot.y, heightAt(spot.x, spot.y), random, place, ground);
        kept.push({ x: spot.x, y: spot.y - 26, reach: berth });
    }
    scatter(toys, spots.filter((spot) => !isShut?.(spot.x, spot.y) && kept.every((other) => apart(other, spot) > other.reach)), things, ground, random);
    const lit: Flat[] = [];
    for (const loop of ground.outline(66, 0, 1).flat()) along(closed(loop), () => 320, (x, y) => { if (isFree({ x, y })) lit.push([x, y]); });
    lanterns(toys, lit, { heightAt });
    hangSign(toys, laid.sign, farAt, ...sign);
};

export const golfBall: Build = (toys) =>
    toys.facing(0, 10.8, 14.4, () => {
        toys.loose.ball({ kind: "enamel", colour: "#f3efe6" }, 0, 0, 0, 18);
        toys.loose.ball({ kind: "enamel", colour: "#262b33" }, 0, 0, 13.6, 13.6, 13.6, 5.6);
    });

const banded = (mould: Mould, half: number, reach: number, shares: readonly (readonly [number, number])[]): void =>
    mould.within(spun(Math.PI / 2, 1), () => {
        const cap = Array.from({ length: 7 }, (_, step): Ridge => {
            const turn = (step / 6) * (Math.PI / 2);
            return [Math.cos(turn) * reach, half + Math.sin(turn) * reach, Math.cos(turn), Math.sin(turn)];
        });
        mould.lathe({ kind: "enamel", colour: "#f6eedf" }, 0, 0, 0, [...cap.toReversed().map(([out, up, outward, upward]): Ridge => [out, -up, outward, -upward]), ...cap], 26);
        for (const [from, to] of shares) mould.lathe({ kind: "enamel", colour: "#d9443f" }, 0, 0, 0, eased([[reach - 1, half * from], [reach + 0.7, half * from], [reach + 0.7, half * to], [reach - 1, half * to]], 0.8), 26);
    });
export const golfBar = (half: number, upright: boolean, reach: number): Build => ({ loose }) =>
    loose.within(placed(moved(0, 9, 12), sized(1, upright ? 1 : 0.86, 0.86), spun(upright ? Math.PI / 2 : 0)), () => banded(loose, half, reach, [[-0.94, -0.62], [-0.3, 0.02], [0.34, 0.66]]));
export const golfArm = (half: number, turn: number, reach: number): Build => ({ loose }) =>
    loose.within(placed(moved(0, 9, 12), sized(1, 1, 0.86), spun(turn)), () => banded(loose, half, reach, [[-0.98, -0.74], [-0.5, -0.26], [0.26, 0.5], [0.74, 0.98]]));
export const golfKicker = (reach: number, lit: boolean): Build => ({ loose }) =>
    loose.within(moved(0, 6), () => {
        const [red, cream]: Skin[] = [{ kind: "enamel", colour: "#d9443f" }, { kind: "enamel", colour: "#f6eedf" }];
        const lamp: Skin = { kind: "enamel", colour: "#ffb21f", glow: 0.2 };
        const up = lit ? 6 : 0;
        loose.lathe(red, 0, 0, -1, eased([[0, 0], [reach, 0], [reach, 12], [reach * 0.8, 15], [0, 15]], [0, 2, 6, 2, 0], 5), 44);
        loose.lathe(cream, 0, 0, 13, eased([[0, 0], [reach * 0.8, 0], [reach * 0.76, 4], [0, 4]], [0, 1, 2, 0], 3), 40);
        for (let ray = 0; ray < 8; ray++)
            loose.slab(lit ? lamp : { kind: "enamel", colour: "#f0b32f" }, [[[0, 0.75], [-0.24, 0.52], [0.24, 0.52]].map(([aside, far]): Flat => [Math.cos((ray / 8) * whole + aside) * far * reach, Math.sin((ray / 8) * whole + aside) * far * reach])], 16, 2.4, 0.8);
        loose.lathe(lit ? lamp : red, 0, 0, 16 + up, eased([[0, -up], [reach * 0.44, -up], [reach * 0.47, 5], [reach * 0.4, 9], [0, 10]], [0, 1, 3, 4, 0], 5), 40);
    });
export const wayOf = ({ x, y }: Point): number => (x > 0 ? 0 : y > 0 ? 1 : x < 0 ? 2 : 3);
export const fanPhases = 8;
export const fanHigh = 50;
const fanFaces = [[0.62, 0.42], [Math.PI / 2, 0.42], [Math.PI - 0.62, 0.42], [-Math.PI / 2, -0.1]] as const;
export const golfFan = (way: number, phase: number): Build => (toys) => {
    const { loose } = toys;
    const [yaw, tilt] = fanFaces[way];
    toys.upright(0, 0, 0, () => loose.within(spun(Math.PI / 2 - tilt, 1), () => {
        const teal: Skin = { kind: "enamel", colour: "#2f9d95" };
        const hoopOf = (reach: number, z: number): Vec[] => Array.from({ length: 41 }, (_, step): Vec => [Math.cos((step / 40) * whole) * reach, Math.sin((step / 40) * whole) * reach, z]);
        loose.lathe({ kind: "painted", colour: "#1f4a4c" }, 0, 0, way === 3 ? 7 : -10, eased([[0, 0], [36, 0], [36, 1.6], [0, 1.6]], 0.4), 40);
        loose.lathe(teal, 0, 0, -22, eased([[0, 0], [8, 0], [10, 5], [10, 12], [0, 12]], [0, 3, 4, 1, 0], 4), 28);
        loose.lathe(teal, 0, 0, 0, eased([[34, -10], [40, -10], [41, 0], [40, 9], [35, 9]], [1, 3, 3, 3, 1], 4), 48);
        for (let blade = 0; blade < 3; blade++)
            loose.within(placed(moved(0, 0, -1), spun(((blade + phase / fanPhases) / 3) * whole), spun(0.42, 0)), () => loose.slab({ kind: "enamel", colour: "#f7dc8a" }, [[[5, -4], [14, -10], [25, -13], [31.5, -8], [32, 1], [27, 7], [16, 6], [5, 4]]], -1.4, 2.8, 1.2));
        loose.ball({ kind: "metal", colour: "#e7c057" }, 0, 0, 3, 8, 8, 6);
        loose.tube({ kind: "metal", colour: "#e6ddc8" }, hoopOf(22, 9), 0.9, 6);
        for (let rib = 0; rib < 4; rib++) loose.tube({ kind: "metal", colour: "#e6ddc8" }, [[Math.cos(rib * 0.785) * -37, Math.sin(rib * 0.785) * -37, 8], [0, 0, 11], [Math.cos(rib * 0.785) * 37, Math.sin(rib * 0.785) * 37, 8]], 0.9, 6);
    }), yaw);
};
const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const letters: Record<string, readonly (readonly [Flat, Flat])[]> = { I: [[[0, -1], [0, 1]]], V: [[[-0.42, -1], [0, 1]], [[0.42, -1], [0, 1]]], X: [[[-0.42, -1], [0.42, 1]], [[0.42, -1], [-0.42, 1]]] };
export const hoursOn = (mould: Mould, reach: number, high: number, thick: number, up: number, skinOf: (hour: number) => Skin): void => {
    for (const [hour, numeral] of numerals.entries()) {
        const wide = [...numeral].map((letter) => (letter === "I" ? 0.72 : 1.3) * high);
        let left = -wide.reduce((sum, each) => sum + each, 0) / 2;
        mould.within(placed(spun((hour / 12) * whole), moved(0, -reach)), () => {
            for (const [place, letter] of [...numeral].entries()) {
                for (const ends of letters[letter]) mould.tube(skinOf(hour), ends.map(([across, down]): Vec => [left + wide[place] / 2 + across * high, down * high, up]), thick, 6);
                left += wide[place];
            }
        });
    }
};
export const golfWheel = (reach: number): Build => ({ loose }) => {
    const [oak, walnut, brass, ink]: Skin[] = [{ kind: "wood", colour: "#d8a868" }, { kind: "wood", colour: "#8d5836" }, { kind: "metal", colour: "#e2bb62" }, { kind: "painted", colour: "#33231c" }];
    loose.lathe(brass, 0, 0, -4, eased([[0, 0], [reach + 1, 0], [reach + 1, 4], [reach - 3, 5], [0, 5]], 1), 96);
    const wedge = (from: number, to: number, near: number, far: number): Flat[] => {
        const arc = (out: number) => Array.from({ length: 7 }, (_, step): Flat => [Math.cos(mix(from, to, step / 6)) * out, Math.sin(mix(from, to, step / 6)) * out]);
        return [...arc(far), ...arc(near).toReversed()];
    };
    for (let hour = 0; hour < 12; hour++) {
        const turn = ((hour - 3) / 12) * whole;
        loose.slab({ ...(hour % 2 ? walnut : oak), turn }, [wedge(turn - whole / 24 + 0.012, turn + whole / 24 - 0.012, reach * 0.3, reach * 0.94)], 0.6, 1.2, 0.4);
    }
    hoursOn(loose, reach * 0.78, reach * 0.085, reach * 0.014, 1.9, (hour) => (hour % 2 ? { kind: "painted", colour: "#f3dfb8" } : ink));
    loose.lathe(brass, 0, 0, 1, eased([[0, 0], [reach * 0.3, 0], [reach * 0.29, 1.6], [0, 1.6]], 0.6), 64);
    for (let ray = 0; ray < 8; ray++) loose.slab(ray % 2 ? walnut : { kind: "enamel", colour: "#2f6f8f" }, [[[0, reach * 0.27], [-0.2, reach * 0.09], [0.2, reach * 0.09]].map(([aside, far]): Flat => [Math.cos((ray / 8) * whole + aside) * far, Math.sin((ray / 8) * whole + aside) * far])], 2.4, 1, 0.4);
    for (let stud = 0; stud < 24; stud++) loose.ball(brass, Math.cos((stud / 24) * whole) * reach * 0.965, Math.sin((stud / 24) * whole) * reach * 0.965, 1.2, reach * 0.014);
};
export const golfCup: Build = (toys) => {
    toys.loose.lathe({ kind: "painted", colour: "#6b5f54" }, 0, 0, -1, eased([[0, 0], [28, 0], [28, 1], [0, 1]], 0.1), 40);
    toys.loose.lathe({ kind: "painted", colour: "#1d1a19" }, 0, 3.4, 0, eased([[0, 0], [23.6, 0], [23.6, 0.4], [0, 0.4]], 0.1), 40);
    toys.loose.lathe({ kind: "painted", colour: "#fbf6ea" }, 0, 0, 0, eased([[26.6, -2], [28, 0.4], [30, 2.4], [32.4, 0.8], [33, -2]], 0.8), 48);
};
export const golfHub = (reach: number): Build => ({ loose }) =>
    loose.within(moved(0, 6), () => {
        loose.lathe({ kind: "enamel", colour: "#e09a35" }, 0, 0, -1, eased([[0, 0], [reach, 0], [reach, 16], [reach * 0.6, 27], [0, 29]], [0, 2, 9, 9, 0], 5), 40);
        loose.ball({ kind: "metal", colour: "#e7c766" }, 0, 0, 28, 7, 7, 5);
    });
export const flagPhases = 14;
const poleAt = (up: number): Vec => [0, -0.4 * up, 0.8 * up];
export const golfFlag = (phase: number): Build => ({ loose }) => {
    loose.tube({ kind: "enamel", colour: "#f4ecdc" }, [poleAt(-8), poleAt(50), poleAt(109)], 3, 12);
    loose.ball({ kind: "metal", colour: "#e7c057" }, ...poleAt(112), 5.6);
    const beat = (phase / flagPhases) * whole;
    loose.sheet({ kind: "cloth", colour: "#e2562f" }, 22, 9, (across, down) => {
        const [x, y, z] = poleAt(107 - down * 42 - across * 3 + across * down * 5);
        const wave = Math.sin(beat - across * 5.4) * 6.5 * Math.min(1, across * 1.7);
        return [x + 2 + across * 62, y - wave * 0.5, z + wave];
    });
};
