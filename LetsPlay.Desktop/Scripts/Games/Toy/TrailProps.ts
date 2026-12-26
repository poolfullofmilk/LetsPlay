import type { Paint, Spot } from "../Scenery.ts";
import { disc } from "../Scenery.ts";
import { drawStill as paintStill, swell } from "../Theme.ts";
import { splined } from "./Front.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, rgbaOf, sized, spun } from "./Mould.ts";
import { flat, isRecording, pose } from "./Record.ts";
import { rise } from "./Stage.ts";
import { hatModels } from "./Tokens.ts";
import { gemIn, ghostIn } from "./Pieces.ts";
import type { Wanted } from "./Toys.ts";
import { drawToy } from "./Toys.ts";

type Shape = (mould: Mould, colour: string, step: number) => void;
type Model = readonly [shape: Shape, lift?: number, more?: number];

const whole = Math.PI * 2;
const quarter = Math.PI / 2;
const enamel = (colour: string, glow = 0): Skin => ({ kind: "enamel", colour, glow });
const metal = (colour: string): Skin => ({ kind: "metal", colour });
const painted = (colour: string): Skin => ({ kind: "painted", colour });
const cloth = (colour: string): Skin => ({ kind: "cloth", colour });
const glow = (colour: string, power = 0.45): Skin => ({ kind: "glow", colour, glow: power });
const brass = metal("#ffc53d");
const bronze = metal("#c98a2c");
const steel = metal("#cfd8e4");
const iron = metal("#566179");
const dark = metal("#363e50");
const timber: Skin = { kind: "wood", colour: "#b0743f" };
const oak: Skin = { kind: "wood", colour: "#8a5733" };
const pine: Skin = { kind: "wood", colour: "#d59a5b" };
const cream = painted("#fff0d0");
const red = enamel("#e8434a");

const mixed = (colour: string, other: string, share: number): string => {
    const [one, two] = [rgbaOf(colour), rgbaOf(other)];
    return `rgb(${[0, 1, 2].map((part) => Math.round((one[part] + (two[part] - one[part]) * share) * 255)).join(", ")})`;
};
const soft = (spots: readonly Flat[], reach: number): Flat[] =>
    spots.flatMap(([x, y], at): Flat[] => {
        const near = ([toX, toY]: Flat): Flat => {
            const far = Math.hypot(toX - x, toY - y);
            const share = Math.min(0.48, reach / far);
            return [x + (toX - x) * share, y + (toY - y) * share];
        };
        const [[fromX, fromY], [toX, toY]] = [near(spots[(at + spots.length - 1) % spots.length]), near(spots[(at + 1) % spots.length])];
        return Array.from({ length: 6 }, (_, step): Flat => {
            const share = step / 5;
            const [one, two, three] = [(1 - share) ** 2, 2 * share * (1 - share), share ** 2];
            return [fromX * one + x * two + toX * three, fromY * one + y * two + toY * three];
        });
    });
const oval = (x: number, y: number, wide: number, tall = wide, sides = 40): Flat[] => Array.from({ length: sides }, (_, side): Flat => [x + Math.cos((side / sides) * whole) * wide, y + Math.sin((side / sides) * whole) * tall]);
const star = (reach: number): Flat[] => soft(Array.from({ length: 10 }, (_, tip): Flat => [Math.sin((tip / 10) * whole) * reach * (tip % 2 ? 0.52 : 1), -Math.cos((tip / 10) * whole) * reach * (tip % 2 ? 0.52 : 1)]), reach * 0.16);
const heart = (reach: number): Flat[] =>
    Array.from({ length: 56 }, (_, step): Flat => {
        const turn = (step / 56) * whole;
        return [(Math.sin(turn) ** 3 * 16 * reach) / 16.5, (-(13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) * reach) / 16.5 - reach * 0.08];
    });
type Triple = [number, number, number];
export const pips: readonly (readonly Flat[])[] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
const disk = (mould: Mould, skin: Skin, z: number, wide: number, high: number, top = wide, x = 0, y = 0): void => mould.lathe(skin, x, y, z, eased([[0, 0], [wide, 0], [top, high], [0, high]], [0, Math.min(2, high * 0.3), Math.min(2, high * 0.3), 0]), 36);
const hoop = (mould: Mould, skin: Skin, z: number, inner: number, outer: number, high: number, x = 0, y = 0): void => mould.lathe(skin, x, y, z, eased([[inner, 0], [outer, 0], [outer, high], [inner, high]], Math.min(2, high * 0.3)), 36);
const puffed = (mould: Mould, skin: Skin, loop: readonly Flat[], deep: number, z = 0): void => {
    for (const side of [-1, 1]) mould.sheet(skin, loop.length + 1, 9, (across, down) => {
        const at = across * loop.length;
        const [from, to] = [loop[Math.floor(at) % loop.length], loop[(Math.floor(at) + 1) % loop.length]];
        const [share, out] = [at % 1, Math.cos(down * quarter)];
        return [(from[0] + (to[0] - from[0]) * share) * out, (from[1] + (to[1] - from[1]) * share) * out, z + side * deep * Math.sin(down * quarter)];
    }, side);
};
const up = (mould: Mould, x: number, y: number, shape: () => void, tilt = 0.3): void => mould.within(placed(moved(x, y, 0), spun(quarter - tilt, 0)), shape);
const along = (mould: Mould, x: number, y: number, z: number, shape: () => void): void => mould.within(placed(moved(x, y, z), spun(quarter, 1)), shape);
const rod = (mould: Mould, skin: Skin, spots: readonly Vec[], thick: number | ((share: number) => number), sides = 12): void => mould.tube(skin, splined([...spots], 6), thick, sides);
const ring = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number, thick: number, tall = reach): void => mould.tube(skin, Array.from({ length: 41 }, (_, step): Vec => [x + Math.cos((step / 40) * whole) * reach, y + Math.sin((step / 40) * whole) * tall, z]), thick, 10);
const leaf = (mould: Mould, skin: Skin, [x, y, z]: Vec, [wide, tall, deep]: Vec, turn: number): void => mould.within(placed(moved(x, y, z), spun(turn)), () => mould.ball(skin, 0, 0, 0, wide, tall, deep));

const inflated = (mould: Mould, colour: string, x: number, y: number, wide: number, tall: number): void => {
    const size = wide / 34;
    up(mould, x, y, () => mould.lathe(enamel(colour), 0, 0, 0, Array.from({ length: 25 }, (_, step): Ridge => {
        const turn = (step / 24) * Math.PI;
        const [out, high] = [Math.sin(turn), -Math.cos(turn)];
        return [out * wide * (step < 12 ? 1 - 0.1 * high ** 2 : 1), high * tall, out, (high * wide) / tall];
    }), 44), 0);
    up(mould, x, y + tall, () => {
        mould.lathe(enamel(mixed(colour, "#000000", 0.18)), 0, 0, -8 * size, eased([[0, 0], [7 * size, 0], [2.6 * size, 7 * size], [4 * size, 11 * size], [0, 11 * size]], [0, 1, 2, 1, 0]), 20);
    }, 0);
    leaf(mould, enamel(mixed(colour, "#ffffff", 0.72), 0.12), [x - wide * 0.42, y - tall * 0.44, wide * 0.72], [wide * 0.12, tall * 0.2, wide * 0.05], 0.55);
};
const spoked = (mould: Mould, rim: Skin, spoke: Skin, hub: Skin, reach: number, count: number, thick: number): void => {
    hoop(mould, rim, -thick, reach * 0.8, reach, thick * 2);
    for (let each = 0; each < count; each++) {
        const turn = (each / count) * whole + 0.2;
        mould.tube(spoke, [[0, 0, 0], [Math.cos(turn) * reach * 0.86, Math.sin(turn) * reach * 0.86, 0]], thick * 0.62, 8);
    }
    mould.lathe(hub, 0, 0, -thick * 0.6, eased([[0, 0], [reach * 0.3, 0], [reach * 0.26, thick * 2], [0, thick * 2.4]], [0, 1, 2, 0]), 24);
};
const gloved = (skin: string, cuff: string, trim: string, shut: boolean): Shape => (mould) => {
    const [hand, edge] = [{ kind: "clay", colour: skin }, enamel(cuff)] satisfies Skin[];
    mould.ball(hand, 7, 0, 0, 19, 18, 13);
    const fingers = shut ? ([[19, -13, 11, 0.4], [23, -4, 11, 0.16], [22, 6, 11, -0.16], [16, 13, 10, -0.5]] as const) : ([[27, -19, 14, -0.55], [35, -7, 16, -0.18], [34, 6, 15, 0.18], [25, 17, 13, 0.55]] as const);
    for (const [x, y, long, turn] of fingers) leaf(mould, hand, [x, y, shut ? 7 : 2], [long, 7.2, shut ? 9 : 7.2], turn);
    leaf(mould, hand, shut ? [13, 11, 13] : [4, 23, 5], [12.5, 7, 7], shut ? -0.6 : 1.1);
    for (const y of [-7, 0, 7]) mould.tube({ kind: "felt", colour: mixed(skin, "#000000", 0.3) }, [[2, y, 13], [12, y * 1.2, 13.4]], 1, 6);
    along(mould, -20, 0, 0, () => {
        hoop(mould, edge, 0, 11, 17, 14);
        hoop(mould, enamel(trim), 10.6, 14, 19, 4);
    });
    mould.ball(brass, -12, 0, 17.6, 3, 3, 2);
};
const mine = (isLit: boolean): Shape => (mould) =>
    up(mould, 0, 6, () => {
        mould.lathe(iron, 0, 0, -8, eased([[0, 0], [15, 0], [21, 6], [21, 10], [14, 19], [0, 21]], [0, 3, 3, 4, 5, 0]), 44);
        hoop(mould, dark, -1.6, 19, 22.6, 4.4);
        for (let stud = 0; stud < 8; stud++) mould.ball(steel, Math.cos((stud / 8) * whole + 0.2) * 22, Math.sin((stud / 8) * whole + 0.2) * 22, 0.8, 4);
        disk(mould, dark, 11, 9.6, 4, 9);
        mould.lathe(isLit ? glow("#ff4a4a", 0.5) : enamel("#8b1d2b"), 0, 0, 14, eased([[0, 0], [7, 0], [6.4, 3.4], [0, 4.6]], [0, 1, 2, 0]), 28);
    }, 0.72);
const trapped = (half: number): Shape => (mould, colour, step) =>
    up(mould, 0, 0, () => {
        const shut = (step / 5) * quarter;
        const jaw = (side: number) => {
            const spot = (turn: number): Vec => [-Math.cos(turn) * 26, side * Math.sin(turn) * 26 * Math.cos(shut), 5 + Math.sin(turn) * 26 * Math.sin(shut)];
            mould.tube(steel, Array.from({ length: 19 }, (_, part): Vec => spot((part / 18) * Math.PI)), 3.4, 10);
            for (let tooth = 1; tooth < 7; tooth++) {
                const [x, y, z] = spot((tooth / 7) * Math.PI);
                mould.tube(cream, [[x, y, z], [x, y - side * Math.sin(shut) * 11, z + Math.cos(shut) * 11]], (share) => 4 - 3.4 * share, 10);
            }
        };
        if (half < 1) {
            disk(mould, dark, -3, 31, 5, 30);
            disk(mould, brass, 1, 17, 4, 16);
            mould.lathe(enamel(colour), 0, 0, 3, eased([[0, 0], [14, 0], [13, 5], [0, 6]], [0, 1, 2, 0]), 36);
            jaw(-1);
        }
        if (half > -1) jaw(1);
        for (const side of [-1, 1]) for (let coil = 0; coil < 3; coil++) mould.within(placed(moved(side * (26 + coil * 3.4), 0, 5), spun(quarter, 1)), () => ring(mould, iron, 0, 0, 0, 4.6, 1.7));
    }, 0.5);
const chested: Shape = (mould, _, step) =>
    up(mould, 0, 18, () => {
        const [board, lining]: Skin[] = [{ kind: "wood", colour: "#b87238" }, enamel("#5a2f22")];
        for (const [x, y, wide, deep] of [[0, 18, 60, 5], [0, -18, 60, 5], [-28, 0, 5, 40], [28, 0, 5, 40]] as const) mould.box(board, x, y, 0, wide, deep, 27, 1.6);
        mould.box(lining, 0, 0, 0, 54, 34, 14, 1);
        for (const x of [-22, 22]) mould.box(brass, x, 0, -0.6, 8, 43.4, 28.4, 1.6);
        mould.box(brass, 0, 20.4, 0, 62, 2.6, 4, 1);
        if (step) for (let coin = 0; coin < 16; coin++) mould.within(placed(moved(-20 + ((coin * 7) % 41), -11 + ((coin * 5) % 23), 15 + 7 * Math.sin((((coin * 7) % 41) / 41) * Math.PI)), spun(0.5 * Math.sin(coin * 5), 0), spun(0.5 * Math.cos(coin * 3), 1)), () => disk(mould, metal("#ffc83a"), 0, 7, 2.6));
        mould.within(placed(moved(0, -20, 27), spun((step / 5) * 1.75, 0), moved(0, 20, 0)), () => {
            mould.box(board, 0, 0, 0, 61, 41, 17, 8);
            for (const x of [-22, 22]) mould.box(brass, x, 0, -0.4, 8, 43, 18.6, 8.6);
            mould.box(brass, 0, 0, -0.6, 62, 42, 3, 1.4);
            mould.box(lining, 0, 0, -1.2, 52, 33, 2, 0.6);
            mould.box(brass, 0, 21, -9, 17, 5, 17, 3);
            mould.ball(dark, 0, 23.6, -0.6, 2.8, 1.6, 2.8);
            mould.box(dark, 0, 23.2, -6, 2.6, 2, 6, 0.8);
        });
    }, 0.3);
const coined = (mould: Mould, x: number, y: number, reach: number): void => mould.within(placed(moved(x, y, x > 0 ? 6 : 0), sized(reach / 22), spun(0.16, 1)), () => {
    mould.lathe(metal("#ffc02e"), 0, 0, -5, eased([[0, 0], [22, 0], [22, 9], [17, 9], [16, 7], [0, 7]], [0, 2, 2, 1, 1, 0]), 48);
    mould.slab(metal("#ffe38a"), [star(11)], 1, 4, 1.4);
});
const bomb = (colour: string, neck: Skin): Shape => (mould) => {
    mould.ball(enamel(colour), 0, 4, 0, 28, 28, 28);
    mould.within(placed(moved(9.6, -20, 2), spun(0.42), spun(quarter - 0.3, 0)), () => mould.lathe(neck, 0, 0, -3, eased([[0, 0], [9.6, 0], [9.6, 9], [6, 9], [5, 7], [0, 7]], [0, 1, 1.4, 1, 1, 0]), 28));
    rod(mould, { kind: "cloth", colour: "#d8b384" }, [[12, -25, 2], [15, -33, 4], [20, -39, 3], [28, -41, 1]], 2.4);
    leaf(mould, enamel("#ffffff", 0.2), [-11, -9, 22.4], [6, 3.4, 2], -0.7);
};
const saddled = (mould: Mould, colour: string): void => {
    const body = enamel(colour);
    const loop = soft([[-60, 17], [-62, -10], [-38, -21], [30, -19], [64, -8], [73, 6], [70, 18]], 12);
    mould.slab(body, [loop], -25, 50, 9, 5);
    mould.slab(enamel(mixed(colour, "#000000", 0.28)), [soft([[-58, 23], [-60, 13], [72, 13], [66, 23]], 5)], -26.5, 53, 3);
    mould.slab(cream, [soft([[-52, -4], [-54, -8], [60, -4], [62, 0]], 1.5)], 24, 2.2, 0.8);
    for (const side of [-1, 1]) {
        for (const wheel of [-31, 31]) mould.within(placed(moved(wheel, 17, side * 21)), () => mould.slab(enamel(mixed(colour, "#000000", 0.16)), [[...oval(0, 0, 22, 22, 40).slice(20), [22, 4], [-22, 4]]], -6, 12, 3));
        mould.ball(glow("#fff0b0", 0.4), 68, -2, side * 15, 6, 6.4, 6.4);
        mould.ball(glow("#ff6058", 0.3), -60, -4, side * 16, 3, 4.4, 4.4);
    }
    mould.box(steel, 71, 15, -24, 11, 10, 48, 4.4);
    mould.box(steel, -61, 16, -22, 8, 9, 44, 3.6);
    mould.within(placed(moved(27, -19, 0), spun(0.42)), () => {
        mould.box(steel, 0, -13, -18, 4.6, 27, 36, 2);
        mould.box({ kind: "glass", colour: "#bfe6f7" }, 0.6, -14, -15, 5, 21, 30, 2);
    });
    rod(mould, dark, [[8, -20, 4], [15, -29, 4]], 1.8);
    mould.within(placed(moved(15, -30, 4), spun(-0.7), spun(quarter, 1)), () => ring(mould, dark, 0, 0, 0, 7, 1.6));
    mould.within(placed(moved(4, 4, 25)), () => {
        disk(mould, cream, 0, 9, 2);
        mould.slab(enamel(colour), [star(5.6)], 1.4, 1.8, 0.6);
    });
};
const pumped: Shape = (mould) => {
    up(mould, 0, 48, () => {
        mould.box(dark, 0, 0, -1, 82, 34, 10, 4);
        for (const side of [-1, 1]) mould.box({ kind: "felt", colour: "#4b4656" }, side * 29, 3, 8, 20, 26, 3, 1.2);
        mould.lathe(red, 0, 0, 8, eased([[0, 0], [22, 0], [19, 7], [19, 78], [21, 82], [0, 84]], [0, 2, 3, 3, 2, 0]), 40);
        for (const high of [16, 74]) hoop(mould, brass, high, 17, 21, 5);
        mould.lathe(dark, 0, 0, 90, eased([[0, 0], [23, 0], [23, 10], [7, 13], [0, 13]], [0, 3, 3, 2, 0]), 40);
    }, 0.16);
    mould.within(moved(0, 0, 21), () => {
        mould.lathe(brass, 0, 0, 0, eased([[0, 0], [15, 0], [15, 5], [11.6, 5], [11.6, 3.4], [0, 3.4]], [0, 1.4, 1.4, 1, 0.4, 0]), 32);
        disk(mould, cream, 2, 11.6, 2);
        for (let mark = 0; mark < 7; mark++) mould.ball(dark, Math.cos(2.4 + mark * 0.78) * 8.8, Math.sin(2.4 + mark * 0.78) * 8.8, 4.2, 1);
        mould.tube(red, [[-2, 3, 5], [6, -7, 5]], 1.3, 6);
        mould.ball(dark, 0, 0, 5, 2.2);
    });
};
const wheeled: Shape = (mould) => {
    const lilac = enamel("#c39be4");
    for (const deep of [-9, 9]) {
        ring(mould, lilac, 0, 0, deep, 128, 5);
        ring(mould, lilac, 0, 0, deep, 103, 3.4);
        for (let spoke = 0; spoke < 8; spoke++) {
            const turn = (spoke * Math.PI) / 4;
            mould.tube(enamel("#a57acb"), [[0, 0, deep], [Math.cos(turn) * 126, Math.sin(turn) * 126, deep]], 3, 8);
            mould.tube(lilac, [[Math.cos(turn + 0.39) * 103, Math.sin(turn + 0.39) * 103, deep], [Math.cos(turn) * 127, Math.sin(turn) * 127, deep]], 1.8, 6);
            mould.tube(lilac, [[Math.cos(turn + 0.39) * 103, Math.sin(turn + 0.39) * 103, deep], [Math.cos(turn + 0.785) * 127, Math.sin(turn + 0.785) * 127, deep]], 1.8, 6);
        }
    }
    for (let light = 0; light < 24; light++) mould.ball(glow(light % 2 ? "#ffd76b" : "#ff8fa4", 0.6), Math.cos((light * Math.PI) / 12) * 128, Math.sin((light * Math.PI) / 12) * 128, 13, 4.4);
    mould.lathe(brass, 0, 0, -12, eased([[0, 0], [17, 0], [17, 26], [10, 31], [0, 32]], [0, 2, 3, 3, 0]), 32);
    mould.slab(cream, [star(9)], 19, 3, 1);
};

const models: { [key: string]: Model } = {
    "prop boot": [(mould) => {
        const hide = enamel("#ffab1f");
        up(mould, -2, 4, () => {
            mould.lathe(hide, 0, 0, 0, eased([[0, 0], [9.4, 0], [8.2, 9], [9, 21], [0, 21]], [0, 2, 3, 1, 0]), 28);
            hoop(mould, red, 16, 6, 11, 6);
        }, 0.2);
        mould.ball(hide, 9, 2, 0, 13, 8.6, 10);
        mould.ball(hide, -4, 4, 0, 9, 7, 9.4);
        mould.slab(cream, [soft([[-14, 5], [23, 5], [22, 11], [-13, 11]], 3)], -10.5, 21, 2.4);
        mould.slab(oak, [soft([[-14, 10], [-2, 10], [-2, 14], [-14, 14]], 1.6)], -9.5, 19, 1.4);
        for (const [x, y] of [[4, -8], [6, -4]] as const) mould.tube(cream, [[x - 5, y, 8.6], [x + 4, y + 1, 8]], 1.1, 6);
        for (const [side, size] of [[8, 1], [-9, 0.86]] as const) for (const [x, y, reach, turn] of [[-19, -13, 13, 0.55], [-18, -5.6, 12, 0.3], [-15, 1, 9, 0.05]] as const) leaf(mould, { kind: "felt", colour: "#ffffff" }, [x, y, side - 2 + y * 0.1], [reach * size, 4.4 * size, 2.6], turn);
    }],
    "prop balloon": [(mould, colour) => inflated(mould, colour, 0, -1, 34, 40)],
    "prop barrel": [(mould) => along(mould, 0, 0, 0, () => {
        mould.lathe(iron, 0, 0, -58, eased([[0, 0], [8, 1], [9, 8], [5, 14], [23, 16], [27, 22], [25, 44], [21, 106], [26, 110], [27.4, 117], [26, 126], [16, 128], [14, 116], [0, 112]], [0, 4, 4, 2, 4, 6, 6, 2, 3, 3, 3, 1.4, 2, 0]), 48);
        for (const [at, reach] of [[-30, 26.6], [14, 23.6], [40, 22]] as const) hoop(mould, brass, at, reach - 4, reach + 2, 8);
        mould.ball(brass, 0, 24, -8, 6, 6, 6);
        rod(mould, cloth("#e6c896"), [[-24, 0, -40], [-32, 0, -42], [-36, 0, -48]], 1.8);
    })],
    "prop wheel": [(mould) => spoked(mould, oak, timber, brass, 27, 8, 4.4)],
    "prop magnet": [(mould) => {
        const bow: Vec[] = [[-20, 18, 0], ...Array.from({ length: 15 }, (_, step): Vec => [-Math.cos((step / 14) * Math.PI) * 20, -6 - Math.sin((step / 14) * Math.PI) * 20, 0]), [20, 18, 0]];
        mould.tube(red, bow, 10.4, 22);
        for (const side of [-1, 1]) up(mould, side * 20, 34, () => disk(mould, steel, 0, 10.6, 16, 10.8), 0);
        rod(mould, enamel("#ffffff", 0.16), Array.from({ length: 6 }, (_, step): Vec => [-Math.cos(0.5 + step * 0.2) * 24, -6 - Math.sin(0.5 + step * 0.2) * 24, 9]), 1.5, 6);
    }],
    "prop machine": [(mould) => {
        const shell = enamel("#f0485f");
        mould.slab(shell, [[...oval(0, -44, 44, 30, 40).slice(20), [46, -40], [46, 62], [-46, 62], [-46, -40]]], -34, 62, 9, 5);
        for (const side of [-1, 1]) mould.box(brass, side * 45, 12, -30, 5, 88, 58, 2.4);
        mould.slab(brass, [soft([[-42, -34], [42, -34], [42, 24], [-42, 24]], 9), soft([[-34, -27], [34, -27], [34, 17], [-34, 17]], 5)], 24, 10, 3);
        mould.box(enamel("#7c2434"), 0, -5, 20, 72, 48, 8, 1);
        for (const reel of [-1, 0, 1]) mould.within(placed(moved(reel * 23, -5, 13), spun(quarter, 1)), () => disk(mould, cream, -10.2, 21, 20.4));
        mould.within(moved(0, -54, 0), () => mould.slab(brass, [star(13)], 26, 6, 2));
        mould.box(dark, 0, 42, 22, 72, 19, 10, 5);
        mould.box(brass, 0, 51, 24, 78, 7, 18, 3);
        for (const [x, tone] of [[-24, "#ffd24a"], [-10, "#ffc02e"], [6, "#ffd24a"], [22, "#ffbe2a"]] as const) mould.within(placed(moved(x, 45, 34), spun(0.9, 0), spun(x * 0.02, 1)), () => disk(mould, metal(tone), 0, 8, 3));
        mould.box(bronze, 0, 64, -36, 108, 14, 72, 5);
        along(mould, 46, 13, 0, () => mould.lathe(steel, 0, 0, 0, eased([[0, 0], [10, 0], [9, 8], [5, 14], [0, 14]], [0, 1, 2, 2, 0]), 28));
        for (let lamp = 0; lamp < 7; lamp++) mould.ball(glow("#ffe08a", 0.5), Math.cos(Math.PI + ((lamp + 0.5) / 7) * Math.PI) * 38, -46 + Math.sin(Math.PI + ((lamp + 0.5) / 7) * Math.PI) * 25, 27, 3.4);
    }, 34, 60],
    "prop crate": [(mould) => {
        up(mould, 0, 34, () => {
            const violet = enamel("#8f55e8");
            mould.box(violet, 0, 0, 0, 72, 58, 56, 6);
            for (const x of [-32, 32]) for (const y of [-25, 25]) mould.box(brass, x, y, -1, 11, 11, 58, 3);
            for (const z of [0, 49]) for (const side of [-1, 1]) {
                mould.box(brass, 0, side * 27, z, 72, 8, 8, 2.6);
                mould.box(brass, side * 34, 0, z, 8, 58, 8, 2.6);
            }
        }, 0.24);
        rod(mould, brass, [[-10, -8, 40], [-9, -14, 41], [0, -18, 42], [10, -13, 41], [9, -5, 40], [1, 2, 38], [0, 9, 37]], 4.2);
        mould.ball(brass, 0, 18, 35, 5, 5, 4);
    }, 20, 40],
    "prop lid": [(mould) => up(mould, 0, 8, () => {
        mould.box(brass, 0, 0, -6, 88, 64, 14, 5);
        mould.box(enamel("#8f55e8"), 0, 0, 6, 74, 50, 5, 2.4);
        mould.ball(brass, 0, 0, 12, 8, 8, 6);
    }, 0.28)],
    "prop heart": [(mould) => puffed(mould, enamel("#ef4153", 0.04), heart(28), 15)],
    "prop gem": [(mould) => gemIn(mould, "#ffa629")],
    "prop mineOn": [mine(true), 14],
    "prop mineOff": [mine(false), 14],
    "prop peel": [(mould) => {
        const [skin, pale] = [enamel("#ffd02e"), enamel("#fff0b4")];
        for (const [tips, thick] of [[[[0, -14, 6], [-16, -14, 8], [-29, -2, 5], [-36, 15, 0]], 1], [[[0, -14, 6], [16, -14, 8], [29, -2, 5], [36, 15, 0]], 1], [[[0, -14, 6], [-1, -2, 16], [1, 12, 17], [4, 25, 10]], 1.1], [[[0, -14, 2], [-6, -20, -6], [-12, -22, -14], [-20, -14, -20]], 0.8]] as const) {
            const spots = tips.map(([x, y, z]): Vec => [x, y, z]);
            const wide = (share: number) => thick * (3 + 8.4 * Math.sin((0.12 + share * 0.84) * Math.PI) ** 0.8);
            rod(mould, skin, spots, wide, 16);
            rod(mould, pale, spots.map(([x, y, z]): Vec => [x * 0.94, y - 1.4, z + 4]), (share) => wide(share) * 0.7, 14);
            mould.ball(enamel("#6f4d1c"), ...spots[3], 3.8, 3.8, 3.8);
        }
        rod(mould, skin, [[0, -12, 8], [0, -19, 7], [1, -26, 6]], (share) => 7 - 2.6 * share);
        mould.ball(enamel("#8a6420"), 1, -27, 6, 4.2, 2.6, 4.2);
    }, 12],
    "prop fork": [(mould) => {
        rod(mould, timber, [[0, 40, 0], [0.6, 22, 0], [0, 4, 0]], (share) => 7 - share);
        for (const side of [-1, 1]) {
            rod(mould, timber, [[0, 6, 0], [side * 13, -6, 0], [side * 19, -16, 0], [side * 20, -32, 0]], 5.4);
            up(mould, side * 20, -20, () => hoop(mould, red, 0, 4, 7.4, 8), 0.1);
        }
        up(mould, 0, 34, () => { for (let band = 0; band < 4; band++) hoop(mould, { kind: "cloth", colour: "#5a3a2c" }, band * 4.6, 4, 8.4, 4.4); }, 0.1);
    }],
    "prop stone": [(mould, colour) => mould.blob({ kind: "stone", colour }, 0, 0, 0, 12, 11, 11, 0.16, 4, 1, 22)],
    "prop rocket": [(mould) => {
        const fin = soft([[10, 8], [29, 28], [29, 42], [10, 32]], 5);
        for (const side of [-1, 1]) mould.within(sized(side, 1, 1), () => mould.slab(red, [fin], -3.6, 7.2, 3));
        mould.within(spun(quarter, 1), () => mould.slab(red, [fin.map(([x, y]): Flat => [-x, y])], -3.6, 7.2, 3));
        up(mould, 0, 0, () => {
            disk(mould, dark, -44, 12, 12, 8);
            mould.lathe(enamel("#ffffff"), 0, 0, -34, eased([[0, 0], [12, 0], [18, 16], [19, 42], [16, 62], [0, 86]], [0, 3, 8, 12, 14, 0]), 44);
            mould.lathe(red, 0, 0, 24, eased([[0, 0], [17.4, 0], [14.6, 9], [8, 22], [0, 31]], [0, 1, 6, 8, 0]), 44);
            hoop(mould, red, -25, 12, 18.4, 6);
        }, 0);
        mould.within(placed(moved(0, -6, 15)), () => {
            hoop(mould, steel, 0, 7, 11, 5);
            mould.ball(glow("#69cdff", 0.2), 0, 0, 1, 8, 8, 4);
        });
    }],
    "prop bomb": [bomb("#3b4762", dark)],
    "prop bombHot": [bomb("#ff4a3e", enamel("#8a1f2a"))],
    "prop cloud": [(mould) => {
        for (const [x, y, z, reach, tone] of [[-66, 14, 0, 38, "#66779c"], [-28, -14, 6, 46, "#7386ad"], [22, -20, 4, 50, "#7c90b8"], [66, 8, 0, 42, "#687aa1"], [0, 20, 16, 46, "#5d6d92"], [-40, 24, 10, 32, "#566689"], [42, 24, 12, 34, "#576788"]] as const) mould.blob({ kind: "cotton", colour: tone }, x, y, z, reach, reach * 0.84, reach * 0.6, 0.16, reach, 1.6, 40);
    }],
    "prop ball": [(mould, colour) => mould.ball(enamel(colour), 0, 0, 0, 27, 27, 27)],
    "prop stick": [(mould, colour) => {
        mould.tube(pine, [[0, 0, -8], [0, 42, -8]], 2.4, 8);
        up(mould, 0, 0, () => {
            disk(mould, painted(colour), -9, 9, 35);
            for (const high of [-2, 10]) hoop(mould, cream, high, 7, 9.6, 5.4);
            mould.lathe(brass, 0, 0, 24, eased([[0, 0], [13, 0], [12, 3], [0, 22]], [0, 1, 1, 0]), 32);
        }, 0.12);
    }],
    "prop glass": [(mould) => up(mould, 0, 0, () => {
        for (const high of [-41, 29]) {
            disk(mould, timber, high, 31, 12);
            hoop(mould, brass, high + 4, 28, 32, 4);
        }
        for (let post = 0; post < 4; post++) mould.post(timber, Math.cos(post * quarter + 0.5) * 26, Math.sin(post * quarter + 0.5) * 26, -30, 3, 60, 1);
        mould.lathe({ kind: "glass", colour: "#d9f1fb" }, 0, 0, -30, eased([[0, 0], [19, 0], [20, 10], [16, 20], [4, 30], [16, 40], [20, 50], [19, 60], [0, 60]], [0, 3, 6, 8, 3, 8, 6, 3, 0]), 44);
        mould.lathe({ kind: "sand", colour: "#ffae35" }, 0, 0, -30, eased([[0, 0], [19.6, 0], [20.6, 9], [12, 14], [0, 19]], [0, 2, 3, 4, 0]), 44);
        mould.lathe({ kind: "sand", colour: "#ffae35" }, 0, 0, 3, eased([[0, 0], [5.4, 1], [17, 11], [18, 15], [0, 15]], [0, 1, 4, 1, 0]), 44);
        mould.tube({ kind: "sand", colour: "#ffae35" }, [[0, 3.6, 4], [0, 3.6, -14]], 1.7, 6);
    }, 0.1)],
    "prop pocketHand": [gloved("#4a5677", "#e6ebf5", "#ffffff", false)],
    "prop pocketFist": [gloved("#4a5677", "#e6ebf5", "#ffffff", true)],
    "prop purseHand": [gloved("#ffb02a", "#7c3aed", "#a978ff", false)],
    "prop purseFist": [gloved("#ffb02a", "#7c3aed", "#a978ff", true)],
    "prop thiefHand": [gloved("#b256ee", "#ffc53d", "#ffe08a", false)],
    "prop thiefFist": [gloved("#b256ee", "#ffc53d", "#ffe08a", true)],
    "prop pipe": [(mould) => {
        disk(mould, brass, -12, 22, 24, 22, 8, 0);
        mould.slab(brass, [soft([[-38, -20], [8, -22], [8, -3], [-38, -4]], 5)], -10, 20, 4);
        mould.box(dark, -7, -20, -8, 13, 7, 17, 2);
        hoop(mould, bronze, 11, 9, 14, 3, 8, 0);
        mould.ball(dark, 8, 0, 9, 9, 9, 3.4);
        ring(mould, steel, 36, 3, 0, 6.4, 2);
        rod(mould, red, [[42, 5, 0], [40, 16, 3], [30, 24, 4], [20, 32, 0]], 2.2);
    }],
    "prop saucer": [(mould) => up(mould, 0, 4, () => {
        mould.lathe(enamel("#c9d6ea"), 0, 0, -14, eased([[0, 0], [30, 0], [52, 5], [78, 13], [80, 17], [70, 21], [38, 27], [0, 28]], [0, 4, 6, 3, 2, 5, 5, 0]), 72);
        hoop(mould, steel, 10, 28, 38, 6);
        mould.ball({ kind: "glass", colour: "#7fe6f8", glow: 0.12 }, 0, 0, 13, 32, 32, 25);
        disk(mould, glow("#8df4ff", 0.5), -18, 24, 6, 28);
    }, 0.27)],
    trap: [trapped(0), 8, 10],
    trapBack: [trapped(-1), 8, 10],
    trapFront: [trapped(1), 8, 10],
    "find key": [(mould) => {
        ring(mould, brass, -11, 0, 0, 9, 3.4);
        mould.lathe(red, -11, 0, -3, eased([[0, 0], [5.6, 0], [5, 6], [0, 7]], [0, 1, 2, 0]), 24);
        mould.tube(brass, [[-2, 0, 0], [21, 0, 0]], 3.2, 14);
        mould.ball(brass, 0, 0, 0, 4.6);
        for (const [x, tall] of [[10, 9], [18, 11]] as const) mould.box(brass, x, tall / 2, -2.6, 5, tall, 5.2, 1.6);
    }],
    "find chest": [chested, 12, 34],
    "find trader": [(mould) => {
        up(mould, 0, 14, () => mould.lathe({ kind: "clay", colour: "#7a55dd" }, 0, 0, 0, eased([[0, 0], [15, 0], [11, 22], [0, 27]], [0, 2, 6, 0]), 32), 0.1);
        mould.ball({ kind: "clay", colour: "#f4c99c" }, 0, -23, 0, 11, 11, 11);
        for (const side of [-1, 1]) {
            mould.ball(dark, side * 4, -23, 10.2, 1.5, 1.9, 1);
            mould.ball(enamel("#f0a08a"), side * 7, -19, 8.4, 2.4, 1.8, 1);
        }
        rod(mould, oak, [[-7, -18, 9], [-3, -17, 12], [0, -18.4, 12], [3, -17, 12], [7, -18, 9]], (share) => 0.8 + 1.6 * Math.sin(share * Math.PI), 8);
        up(mould, 0, -29, () => {
            mould.lathe(enamel("#6c43d6"), 0, 0, -2, eased([[0, 0], [17, 0], [17, 3], [11, 5], [6, 14], [0, 24]], [0, 1.4, 1.4, 3, 6, 0]), 36);
            hoop(mould, brass, 1.6, 8, 12, 3.6);
        }, 0.24);
    }],
    "find cart": [(mould) => up(mould, 0, 22, () => {
        for (const [x, y] of [[-24, 18], [24, 18], [-24, -18], [24, -18]]) mould.within(placed(moved(x, y, 10), spun(quarter, 0)), () => spoked(mould, oak, pine, brass, 11, 6, 2.6));
        mould.box({ kind: "wood", colour: "#b87a48" }, 0, 0, 10, 74, 34, 20, 4);
        mould.box(cloth("#5b3fc0"), 0, 1, 27, 78, 38, 4, 2);
        for (let drape = 0; drape < 6; drape++) mould.ball(cloth(drape % 2 ? "#ffd45c" : "#6d4fd6"), -32.5 + drape * 13, 19.6, 27, 6.6, 1.8, 8);
        for (const [x, y] of [[-34, 13], [34, 13], [-34, -13], [34, -13]]) mould.post(timber, x, y, 28, 2.4, 46, 1);
        for (let stripe = 0; stripe < 7; stripe++) {
            const [x, skin] = [-37.5 + stripe * 12.5, cloth(stripe % 2 ? "#fff3d6" : "#ea4a4e")];
            mould.within(placed(moved(x, 0, 79), spun(-0.5, 0)), () => mould.box(skin, 0, 2, 0, 12.7, 50, 5, 2.2));
            mould.ball(skin, x, 24.4, 66, 6.3, 2.6, 7);
        }
        for (const [x, tone] of [[-18, "#ffc83a"], [-10, "#ffc83a"]] as const) for (let coin = 0; coin < 3; coin++) disk(mould, metal(tone), 31 + coin * 2.8, 5.4, 2.4, 5.4, x, 8);
        mould.lathe({ kind: "glass", colour: "#4cc9f0" }, 14, 9, 31, eased([[0, 0], [5, 0], [5, 7], [1.8, 10], [1.8, 13], [0, 13]], [0, 1, 2, 1, 1, 0]), 20);
        mould.lathe({ kind: "glass", colour: "#ff7eb6" }, 25, 8, 31, eased([[0, 0], [4, 0], [4, 9], [1.6, 12], [0, 12]], [0, 1, 2, 1, 0]), 20);
    }, 0.24), 14, 56],
    "emblem gem": [(mould) => mould.within(placed(moved(0, -2, 0), sized(40 / 18)), () => gemIn(mould, "#ffa629"))],
    "item ghost": [(mould) => ghostIn(mould, "awake")],
    "item whirl": [(mould) => {
        up(mould, 0, 0, () => {
            mould.lathe({ kind: "cotton", colour: "#c3d3ec" }, 0, 0, -9, eased([[30, 0], [88, 2], [98, 10], [90, 17], [40, 15]], [2, 6, 8, 6, 2]), 64);
            for (const start of [0, 2.1, 4.2]) mould.tube(enamel("#ffffff", 0.06), Array.from({ length: 15 }, (_, step): Vec => [Math.cos(start + step * 0.1) * (92 - step), Math.sin(start + step * 0.1) * (92 - step), 5 - step * 0.2]), (share) => 1 + 5 * Math.sin(share * Math.PI), 10);
        }, 0.34);
    }],
    "item scroll": [(mould) => {
        mould.sheet({ kind: "paper", colour: "#f7e2ad" }, 14, 8, (across, down) => [(across - 0.5) * 92, (down - 0.5) * 57, 3 * Math.sin(across * 9 + down * 2)], 1);
        mould.sheet({ kind: "paper", colour: "#d9b878" }, 14, 8, (across, down) => [(across - 0.5) * 92, (down - 0.5) * 60, 3 * Math.sin(across * 9 + down * 2) - 1], 1);
    }],
    "item roller": [(mould) => up(mould, 0, 0, () => {
        disk(mould, { kind: "paper", colour: "#eed295" }, -30, 7.6, 60);
        for (const side of [-1, 1]) disk(mould, timber, side * 33 - 4, 5, 8, 5.6);
        hoop(mould, red, -4, 6, 8.8, 8);
    }, 0.12)],
    "item mark": [(mould) => { for (const side of [-1, 1]) mould.tube(enamel("#ec3f47"), [[-10, -10 * side, 2], [0, 0, 5], [10, 10 * side, 2]], 4, 12); }],
    "item lever": [(mould) => {
        rod(mould, steel, [[-22, 0, 0], [14, 0, 0]], 4);
        mould.ball(red, 16, 0, 0, 11);
    }],
    "item sleeve": [(mould, colour) => mould.ball(enamel(colour), 0, 0, 0, 8, 12.5, 12.5)],
    "item band": [(mould) => mould.box({ kind: "painted", colour: "#5a3626" }, 0, 0, -3, 46, 8, 6, 3)],
    "item die": [(mould, _, value) => mould.within(placed(spun(-0.95, 0), spun(0.62, 1)), () => {
        const others = [1, 2, 3, 4, 5, 6].filter((other) => other !== value && other !== 7 - value);
        mould.box(enamel("#fbf5e6"), 0, 0, -50, 100, 100, 100, 15);
        for (const [number, out, across, down] of [[value, [0, -1, 0], [1, 0, 0], [0, 0, 1]], [others[0], [1, 0, 0], [0, 0, -1], [0, 1, 0]], [7 - others[0], [-1, 0, 0], [0, 0, 1], [0, 1, 0]], [others[1], [0, 0, 1], [1, 0, 0], [0, 1, 0]]] as const) {
            const size = number === 1 ? 13 : 9;
            for (const [left, top] of pips[number]) mould.ball(number === 1 ? enamel("#d3263c") : enamel("#23232c"), ...([0, 1, 2].map((axis) => out[axis] * 49.6 + (across[axis] * left + down[axis] * top) * 23.5) as Triple), ...([0, 1, 2].map((axis) => (out[axis] ? 1.6 : size)) as Triple));
        }
    }), 34, 60],
    "item shield": [(mould) => {
        const crest = soft([[-29, -29], [0, -37], [29, -29], [26, 8], [0, 37], [-26, 8]], 9);
        mould.slab(steel, [crest], -6, 12, 5);
        puffed(mould, enamel("#16b981"), crest.map(([x, y]): Flat => [x * 0.8, y * 0.8]), 11, 4);
        mould.within(moved(0, -1, 13), () => puffed(mould, enamel("#ffffff"), star(13), 5));
        for (const [x, y] of [[-23, -25], [23, -25], [0, 30]] as const) mould.ball(brass, x, y, 6, 3, 3, 2.4);
    }],
    "item pane": [(mould) => {
        mould.tube(brass, Array.from({ length: 49 }, (_, step): Vec => [Math.cos((step / 48) * whole) * 22, Math.sin((step / 48) * whole) * 32, 0]), 5, 14);
        mould.ball({ kind: "glass", colour: "#8fd3f7", glow: 0.1 }, 0, 0, -1, 20, 30, 4);
        for (const [x, y, long] of [[-6, -8, 13], [3, 4, 9]] as const) mould.tube(enamel("#ffffff", 0.3), [[x - long * 0.55, y + long * 0.85, 3], [x + long * 0.55, y - long * 0.85, 3]], (share) => 0.6 + 2 * Math.sin(share * Math.PI), 8);
        for (const y of [-36, 36]) mould.ball(red, 0, y, 2, 4.4, 4, 4);
    }],
    "item kit": [(mould) => {
        rod(mould, steel, [[-15, -20, 0], [-14, -31, 0], [0, -35, 0], [14, -31, 0], [15, -20, 0]], 4);
        mould.slab(enamel("#ffffff"), [soft([[-41, -25], [41, -25], [41, 33], [-41, 33]], 13)], -16, 32, 7, 5);
        mould.slab(enamel("#dfe7f3"), [soft([[-41.6, -5], [41.6, -5], [41.6, 2], [-41.6, 2]], 2)], -16.6, 33.2, 1.6);
        for (const x of [-28, 28]) mould.box(brass, x, -1, 14, 8, 13, 5, 2);
        mould.within(moved(0, 4, 16), () => puffed(mould, enamel("#ef4153", 0.04), heart(18), 8));
    }],
    "item bolt": [(mould) => mould.slab(enamel("#ffd23a", 0.16), [soft([[3, -21], [-13, 5], [-3, 5], [-7, 21], [13, -6], [3, -6], [10, -21]], 2)], -5, 10, 2.6)],
    "item pin": [(mould) => up(mould, 0, 33, () => {
        mould.lathe(enamel("#ffffff"), 0, 0, 0, eased([[0, 0], [8, 0], [13.6, 21], [6, 43], [8.4, 56], [0, 65]], [0, 3, 14, 10, 7, 0]), 32);
        for (const high of [40, 46]) hoop(mould, red, high, 4, 7.2, 3);
    }, 0.06)],
    "item ground": [(mould) => {
        const crack: Flat[] = [[-3, -8], [6, 4], [-7, 14], [3, 28]];
        for (const side of [-1, 1]) {
            const edge = crack.map(([x, y]): Flat => [x + side * 5, y]);
            mould.slab({ kind: "clay", colour: "#80502c" }, [[...(side < 0 ? edge : [...edge].reverse()), ...(side < 0 ? [[-66, 26], [-66, -6]] : [[66, -6], [66, 26]]) as Flat[]]], -18, 36, 4);
            mould.box({ kind: "grass", colour: "#86bd56" }, side * 36, -8, -19, 60, 10, 39, 4);
            for (let stone = 0; stone < 4; stone++) mould.blob({ kind: "stone", colour: "#bda58c" }, side * (18 + stone * 12), 8 + 11 * Math.sin(stone * 2.3 + side), 17, 5, 4, 3, 0.2, stone, 1.4, 14);
        }
    }],
    "emblem star": [(mould) => mould.within(moved(0, 2, 0), () => puffed(mould, enamel("#ffc02a", 0.05), star(46), 19))],
    "emblem heart": [(mould) => puffed(mould, enamel("#ef4153", 0.04), heart(41), 22)],
    "emblem broken": [(mould) => {
        const crack: Vec[] = [[3, -28, 14], [-8, -12, 19], [8, 2, 19], [-6, 15, 16], [0, 34, 5]];
        puffed(mould, enamel("#b5384f"), heart(41), 20);
        mould.tube(enamel("#4a0f1e"), crack, 4, 8);
        for (const [at, turn] of [[1, 2.6], [2, 0.3]] as const) mould.tube(enamel("#4a0f1e"), [crack[at], [crack[at][0] + Math.cos(turn) * 13, crack[at][1] + Math.sin(turn) * 9, 15]], (share) => 3 - 2 * share, 8);
    }],
    "emblem coins": [(mould) => {
        coined(mould, -22, 16, 24);
        coined(mould, 23, 18, 23);
        mould.within(moved(0, 0, 14), () => coined(mould, 0, -14, 28));
    }],
    "emblem gifts": [(mould) => up(mould, 0, 38, () => {
        mould.box(enamel("#4486ff"), 0, 0, 0, 66, 52, 46, 5);
        mould.box(enamel("#5b98ff"), 0, 0, 42, 76, 60, 15, 5);
        for (const [wide, deep] of [[15, 62], [78, 15]]) mould.box(brass, 0, 0, 41.4, wide, deep, 17, 3);
        mould.box(brass, 0, 0, -0.6, 15, 54, 46, 2);
        for (const side of [-1, 1]) mould.within(placed(moved(side * 13, 0, 66), spun(side * 0.5, 1)), () => mould.within(spun(quarter, 0), () => ring(mould, brass, 0, 0, 0, 11, 5, 8)));
        mould.ball(brass, 0, 0, 61, 7);
    }, 0.36)],
    "duel barrel": [(mould) => {
        mould.lathe(oak, 0, 0, -70, eased([[0, 0], [50, 0], [60, 40], [58, 74], [53, 74], [53, 68], [0, 68]], [0, 4, 20, 3, 1, 1, 0]), 64);
        hoop(mould, iron, -8, 55, 61, 10);
        for (let board = 0; board < 6; board++) {
            const [top, bottom] = [-51 + board * 17, -51 + (board + 1) * 17 - 1.6];
            const wide = (y: number) => Math.sqrt(Math.max(9, 52 ** 2 - y ** 2));
            mould.slab({ ...pine, colour: ["#d8a062", "#c98f52", "#dda86c"][board % 3] }, [[[-wide(top), top], [wide(top), top], [wide((top + bottom) / 2), (top + bottom) / 2], [wide(bottom), bottom], [-wide(bottom), bottom], [-wide((top + bottom) / 2), (top + bottom) / 2]]], -6, 8, 1.4);
        }
        disk(mould, oak, 0, 8, 6, 7, 0, 9);
        for (let nail = 0; nail < 8; nail++) mould.ball(steel, Math.cos(nail * 0.785 + 0.3) * 57.4, Math.sin(nail * 0.785 + 0.3) * 57.4, 2, 2.4);
    }],
    "duel plank": [(mould) => {
        mould.box(pine, 0, 2, -34, 780, 25, 56, 5);
        for (const x of [-388, 388]) mould.box(iron, x * 0.982, 2, -35.4, 15, 28, 59, 3);
        for (const x of [-376, -200, 200, 376]) for (const y of [-4, 7]) mould.ball(steel, x, y, 22.6, 3.2, 3.2, 2);
        for (const x of [-9, 0, 9]) mould.box(cloth("#c2955c"), x, 2, -35, 8.4, 27.2, 58.2, 3.4);
    }, 0, 20],
    "duel fin": [(mould, _, step) => mould.within(sized(step || 1, 1, 1), () => {
        mould.slab(enamel("#6b8197"), [soft([[-27, 6], [-14, -27], [4, -44], [8, -42], [4, -20], [21, 6]], 8)], -6, 12, 5);
        mould.tube(enamel("#dfe9f0"), splined([[-22, 2, 6], [-10, -22, 6.4], [2, -38, 5.6]], 6), 1.1, 6);
    })],
    "duel mill": [(mould) => {
        for (let sail = 0; sail < 4; sail++) mould.within(spun((sail * Math.PI) / 2), () => {
            mould.box(oak, 0, -52, -3, 7, 100, 7, 2);
            for (const x of [6, 18, 30]) mould.box(timber, x, -64, 0, 2.6, 70, 3, 1);
            for (let slat = 0; slat < 5; slat++) mould.within(placed(moved(17, -95 + slat * 15, 2.4), spun(0.2, 0)), () => mould.box({ kind: "cloth", colour: slat % 2 ? "#fff1da" : "#f8e4c6" }, 0, 0, 0, 27, 13, 2.4, 1));
        });
        mould.lathe(oak, 0, 0, -6, eased([[0, 0], [13, 0], [12, 14], [0, 18]], [0, 2, 3, 0]), 28);
        mould.ball(brass, 0, 0, 13, 5, 5, 4);
    }],
    "duel pig": [(mould) => {
        const [rose, blush] = [enamel("#ff9db4"), enamel("#ff86a2")];
        for (const [x, z] of [[-24, 13], [-10, -13], [16, 13], [29, -13]]) {
            mould.tube(rose, [[x, 14, z], [x, 34, z]], 7.4, 16);
            mould.ball(enamel("#a4526a"), x, 36, z, 7.6, 4, 7.6);
        }
        mould.ball(rose, 3, -1, 0, 43, 29, 30);
        mould.ball(rose, -34, -9, 4, 25, 23, 24);
        for (const side of [-1, 1]) mould.within(placed(moved(-31, -31, 4 + side * 13), spun(-0.3), spun(side * 0.5, 0)), () => mould.ball(blush, 0, 0, 0, 7, 11, 4));
        for (const [x, y] of [[-46, -15], [-31, -15]] as const) mould.ball(enamel("#33222c"), x, y, 27, 2.7, 3.2, 1.8);
        for (const x of [-52, -24]) mould.ball(blush, x, -5, 24, 5, 3.4, 2);
        mould.tube(rose, Array.from({ length: 20 }, (_, step): Vec => [46 + step * 0.55, -10 + Math.sin(step * 0.72) * 6, Math.cos(step * 0.72) * 6]), 2.6, 10);
        for (const [x, y, reach] of [[16, -14, 8], [28, 2, 6], [2, 8, 5]] as const) leaf(mould, enamel("#a8705a"), [x, y, 28.4 * Math.sqrt(Math.max(0.1, 1 - ((x - 3) / 43) ** 2 - ((y + 1) / 29) ** 2))], [reach, reach * 0.7, 2.4], 0.4);
    }],
    "duel snout": [(mould) => {
        mould.lathe(enamel("#ff86a2"), 0, 0, 0, eased([[0, 0], [12, 0], [11, 8], [0, 9]], [0, 3, 3, 0]), 28);
        for (const x of [-4, 4]) mould.ball(enamel("#8f3f57"), x, 0, 8.6, 2.4, 3.4, 1.4);
    }],
    "duel bell": [(mould) => {
        mould.tube(iron, [[0, -44, 0], [0, -26, 0]], 4.4, 10);
        mould.ball(bronze, 0, 34, 0, 9, 9, 9);
        up(mould, 0, 29, () => {
            mould.lathe(brass, 0, 0, 0, eased([[0, 4], [30, 4], [38, 0], [39, 5], [29, 17], [23, 36], [17, 52], [8, 58], [0, 59]], [0, 2, 2, 3, 8, 12, 6, 4, 0]), 56);
            for (const [reach, high] of [[34, 9], [22.4, 41]]) hoop(mould, bronze, high, reach - 6, reach, 3.6);
        }, 0.08);
        mould.slab(bronze, [star(8)], 22, 4, 1.4);
    }],
    "duel popgun": [(mould) => {
        mould.slab(oak, [soft([[-22, -2], [-5, -4], [-4, 26], [-20, 27]], 6)], -6, 12, 4);
        along(mould, 0, -4, 0, () => {
            mould.lathe(red, 0, 0, -24, eased([[0, 0], [9, 0], [11, 5], [11, 34], [8, 40], [0, 40]], [0, 3, 4, 4, 3, 0]), 32);
            disk(mould, brass, 10, 7.6, 22);
            for (const high of [-14, 6]) hoop(mould, brass, high, 8, 12, 4.4);
            mould.lathe(bronze, 0, 0, 29, eased([[4, 0], [10, 0], [11, 10], [6.4, 10], [5, 6], [0, 6]], [1, 2, 2, 1, 1, 0]), 32);
        });
        ring(mould, brass, 2, 10, 0, 6, 1.6);
        mould.slab(cream, [star(5.4)], 9.6, 3, 1);
        mould.slab(dark, [soft([[-20, -14], [-13, -21], [-9, -20], [-12, -12]], 2)], -2.4, 4.8, 1.6);
    }],
    "duel cork": [(mould) => along(mould, -12, 0, 0, () => disk(mould, { kind: "clay", colour: "#d8a468" }, 0, 7, 24, 8.4))],
    "duel hat": [(mould, _, step) => mould.within(placed(spun(Math.PI / 2 - 0.34, 0), sized(54)), () => hatModels[step](mould))],
    "duel shoe": [(mould) => {
        mould.ball({ kind: "clay", colour: "#5f3b22" }, 0, 3.4, -1, 16.6, 6, 9);
        mould.ball({ kind: "clay", colour: "#9a6239" }, 0, -0.6, 0, 15.4, 8.4, 9);
    }],
    "duel tumbleweed": [(mould) => {
        for (let twig = 0; twig < 15; twig++) {
            const [lean, turn, reach] = [twig * 1.9, twig * 2.7, 20 + 6 * Math.sin(twig * 5)];
            mould.within(placed(spun(lean, 0), spun(turn, 1)), () => ring(mould, { kind: "wood", colour: ["#c79a58", "#a77f45", "#d9b272"][twig % 3] }, 2 * Math.sin(twig), 2 * Math.cos(twig * 2), 0, reach, 1.5, reach * (0.8 + 0.2 * Math.sin(twig * 3))));
        }
    }],
    "duel wheel": [wheeled],
    "duel cabin": [(mould, colour) => {
        rod(mould, steel, [[-12, 0, 0], [0, -11, 0], [12, 0, 0]], 1.8, 8);
        mould.box(enamel(colour), 0, 17, -12, 34, 18, 24, 6);
        mould.box({ kind: "glass", colour: "#5a4a86", glow: 0.06 }, 0, 6, -10, 29, 11, 20, 3);
        mould.box(enamel(colour), 0, -1, -13, 36, 6, 26, 2.6);
        mould.slab(cream, [star(4.6)], 11, 2, 0.8);
    }],
    "duel pump": [pumped],
    "duel handle": [(mould) => {
        up(mould, 0, 60, () => disk(mould, steel, -30, 4.6, 90), 0);
        along(mould, 0, 0, 0, () => {
            mould.lathe(oak, 0, 0, -46, eased([[0, 0], [7.4, 0], [8.6, 16], [6.6, 40], [6.6, 52], [8.6, 76], [7.4, 92], [0, 92]], [0, 4, 6, 6, 6, 6, 4, 0]), 28);
            hoop(mould, brass, -8, 5, 10, 16);
        });
    }],
    "duel balloon": [(mould, colour, step) => inflated(mould, step ? mixed(colour, "#ffffff", 0.09 * step) : colour, 0, -104, 96, 101)],
    "duel car": [saddled],
    "duel wheel small": [(mould) => {
        hoop(mould, enamel("#2f2d36"), -8, 10, 17, 15);
        hoop(mould, cream, 5, 9, 12, 3);
        mould.within(moved(0, 0, 2), () => spoked(mould, brass, brass, red, 10, 5, 3));
    }],
    "duel crank": [(mould) => {
        along(mould, -2, 0, 0, () => disk(mould, steel, 0, 3.6, 18));
        for (const side of [-1, 1]) ring(mould, steel, -8, side * 10, 0, 8, 3.2);
        mould.ball(steel, -5, 0, 0, 5, 5, 4);
    }],
    "prop drop": [(mould, colour) => mould.blob(enamel(colour), 0, 0, 0, 12, 11.2, 11, 0.14, 5, 2, 16)],
    "duel lump": [(mould) => mould.ball({ kind: "clay", colour: "#4a4654" }, 0, 0, 0, 15, 9.6, 9.6)],
    "duel shred": [(mould, colour) => mould.sheet({ kind: "enamel", colour }, 14, 6, (along, down) => [(along - 0.5) * 42, (down - 0.5) * 22 * Math.sqrt(1 - Math.abs(2 * along - 1) ** 3), 8 - 7 * (2 * along - 1) ** 2 - 5 * (2 * down - 1) ** 2])],
    "duel drop": [(mould) => mould.ball({ kind: "glass", colour: "#bfeaf8" }, 0, 0, 0, 12, 12, 12)],
    "duel rope": [(mould) => {
        for (const start of [0, 2.094, 4.189]) mould.tube({ kind: "cloth", colour: start ? (start > 3 ? "#d2ab70" : "#e8c98f") : "#dcb87c" }, Array.from({ length: 17 }, (_, step): Vec => [-20 + step * 2.5, Math.cos(start + (step / 16) * whole) * 4, Math.sin(start + (step / 16) * whole) * 4]), 4.2, 10);
    }],
    "duel ribbon": [(mould) => {
        mould.box(red, 0, 0, -11, 25, 26, 22, 8);
        for (const side of [-1, 1]) mould.sheet({ kind: "cloth", colour: "#ff5a50" }, 5, 10, (across, down) => [(across - 0.5) * (14 + 8 * down) + side * 7 * down, 9 + down * 44 - Math.abs(across - 0.5) * 8 * down, 6 + side * 2 + 4 * Math.sin(down * 5 + side)], -1);
    }],
};

export const drawStill = (context: Paint, key: string, box: readonly [x: number, y: number, wide: number, tall: number, up?: number], paint: (still: Paint) => void, finer?: number): void => {
    const [, name, colour = "", step = "0"] = /^(.*?)(?: (#[0-9a-f]{6}))?(?: (-?\d+))? ?$/i.exec(key)!;
    const [x, y, wide, tall, up = 0] = box;
    const model = models[name];
    if (/^prop (glint|fire|bubble)$/.test(name)) flat.add(key);
    if (model) {
        const [shape, lift = 0, more = 0] = model;
        if (isRecording(context)) return pose(context, key, (mould) => shape(mould, colour, Number(step)), x, y, Math.max(wide, tall) / 2);
        const wanted = (key: string, step: number): Wanted => ({ key: `trail ${key}`, box: [wide + 12 + more, tall + 12 + more, up, more / 4], build: (toys) => toys.facing(0, rise * lift, lift, () => shape(toys.loose, colour, step)), floats: !lift });
        const later = (name: string, wide: number, tall: number): Wanted => ({ key: `trail ${name}`, box: [wide + 12, tall + 12, 0, 0], build: (toys) => toys.facing(0, 0, 0, () => models[name.replace(/ #.*/, "")][0](toys.loose, colour, 0)), floats: true });
        const own = wanted(key, Number(step));
        if (drawToy(context, own.key, x, y, own.box, own.build, { finer: 1.5, floats: !lift, others: () => (name === "duel balloon" ? [...[0, 1, 2, 3, 4].map((other) => wanted(`${name} ${colour} ${other}`, other)), later(`duel shred ${colour}`, 60, 40)] : name === "duel car" ? [later("duel drop", 32, 32)] : []) })) return;
    }
    paintStill(context, key, box, paint, finer);
};

const pools = { sea: "#dcebee", river: "#8fc3cf", lava: "#ffcf7a", mud: "#7b4824" };
export const drawPool = (context: Paint, kind: keyof typeof pools, colour: string, x: number, y: number, wide: number, tall: number): void => {
    context.save();
    context.translate(x, y);
    context.scale(wide / 100, tall / 22);
    const isDrawn = drawToy(context, `trail pool ${kind}`, 0, 0, [236, 64], (toys) => toys.facing(0, 0, 0, () => {
        if (kind === "mud") for (let clod = 0; clod < 17; clod++) toys.loose.blob(enamel(["#7b4824", "#6b3d1d", "#87512b"][clod % 3]), Math.cos((clod / 16) * Math.PI) * 94, Math.sin((clod / 16) * Math.PI) * 17 + 3 * Math.sin(clod * 5), 0, 11 + 3 * Math.sin(clod * 2.3), 7 + 2 * Math.sin(clod * 3.7), 6, 0.3, clod, 2, 14);
        else toys.loose.tube({ kind: "cotton", colour: pools[kind] }, Array.from({ length: 61 }, (_, step): Vec => [Math.cos((step / 60) * whole) * 100, Math.sin((step / 60) * whole) * 22, 0]), (share) => 1.1 + 2.6 * Math.sin(share * Math.PI) ** 2 * (0.5 + 0.5 * Math.sin(share * whole * 9) ** 2), 8);
    }), { floats: true });
    context.restore();
    if (!isDrawn) disc(context, colour, x, y, wide, tall);
};
export const drawDrops = (context: Paint, keys: readonly string[], x: number, y: number, wide: number, high: number, size: number, share: number, pieces: number): void => {
    for (let piece = 0; piece < pieces; piece++) {
        const own = share / (0.6 + 0.4 * ((piece * 0.618) % 1));
        if (own <= 0 || own >= 1) continue;
        const key = keys[piece % keys.length];
        const reach = (size / 12) * (0.6 + 0.4 * ((piece * 0.417) % 1)) * Math.min(1, own * 8) * (1 - own * 0.55);
        swell(context, x + (((piece * 0.755 + 0.3) % 1) - 0.5) * 2 * wide * own, y - Math.sin(own * Math.PI) * high * (0.32 + 0.68 * ((piece * 0.57 + 0.6) % 1)), reach, () => drawStill(context, key, [0, 0, 32, 32], (still) => disc(still, /#[0-9a-f]{6}/.exec(key)?.[0] ?? "#bfeaf8", 0, 0, 12)));
    }
};
export const drawAlong = (context: Paint, key: string, spots: readonly Spot[], every: number, size = 1): boolean => {
    const [, name, colour = ""] = /^(.*?)(?: (#[0-9a-f]{6}))?$/i.exec(key)!;
    const long = spots.map((spot, at) => (at ? Math.hypot(spot[0] - spots[at - 1][0], spot[1] - spots[at - 1][1]) : 0));
    for (let [leg, along] = [1, every / 2]; leg < spots.length; ) {
        if (along > long[leg]) {
            along -= long[leg++];
            continue;
        }
        const [[x, y], [endX, endY]] = [spots[leg - 1], spots[leg]];
        context.save();
        context.translate(x + ((endX - x) * along) / long[leg], y + ((endY - y) * along) / long[leg]);
        context.rotate(Math.atan2(endY - y, endX - x));
        const isDrawn = drawToy(context, `trail ${key}`, 0, 0, [56, 34], (toys) => toys.facing(0, 0, 0, () => models[name][0](toys.loose, colour, 0)), { finer: 1.5, floats: true, size });
        context.restore();
        if (!isDrawn) return false;
        along += every;
    }
    return true;
};
