import type { Lump } from "./Clay.ts";
import { both, clay, egg, eye, gloss, limb, sculpt, sides } from "./Clay.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model, walled, windowed } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { brass, doorway, facade, formed, ink, iron, luck, timber, whole } from "./Props.ts";

export type Coat = (turn: number, y: number, seed: number) => readonly [deep: number, light: number];
const wood = (colour: string): Skin => ({ kind: "wood", colour });
const paint = (colour: string): Skin => ({ kind: "painted", colour });
const bark: Skin = { kind: "stone", colour: "#7d5a40", along: 1 };
const snow: Skin = { kind: "cotton", colour: "#edf2fa" };
const cutWood = ["#e9c795", "#b98650"] as const;

export const cell = (value: number): number => value - Math.floor(value);
export const ridge = (share: number, soft: number): number => Math.min(1, Math.min(share, 1 - share) / soft);
export const furrowed = (wide: number, long: number, deep: number, slant = 0, reach = 76): Coat => (turn, y, seed) => {
    const across = (turn * reach) / wide + (slant * y) / wide + 1.7 * lumps(turn * 2.2 + seed * 3, y / 52, 1.5);
    const column = Math.floor(across);
    const crack = ridge(cell(y / long + 3 * luck(column, seed)), 0.1);
    const up = ridge(cell(across), 0.34) * (0.3 + 0.7 * crack);
    const rough = lumps(turn * 17, y / 6, seed);
    return [deep * (1 - up) + 2.4 * rough + 1, 0.12 + 0.62 * up + 0.5 * rough + 0.24 * lumps(turn * 3, y / 40, seed + 5)];
};
export const barked = (mould: Mould, kind: Skin["kind"], tones: readonly string[], high: number, reachAt: (turn: number, y: number) => readonly [reach: number, light: number], [columns, rows]: Flat = [92, 27]): void => {
    const [dark, body, light] = tones.map(colourOf);
    const spots: Vec[] = [];
    const shades: Vec[] = [];
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
        const [turn, y] = [-0.14 + (column / (columns - 1)) * (Math.PI + 0.28), -(high * (rows - 1 - row)) / (rows - 1)];
        const [reach, shade] = reachAt(turn, y);
        spots.push([Math.cos(turn) * reach, y, Math.sin(turn) * reach]);
        shades.push(shade < 0.5 ? blend(dark, body, Math.max(0, shade) * 2) : blend(body, light, Math.min(1, shade) * 2 - 1));
    }
    mould.wear({ kind, colour: "#ffffff", along: 1 });
    mould.weave(columns, rows, (column, row) => {
        const here = row * columns + column;
        const [west, east, above, under] = [spots[column ? here - 1 : here], spots[column < columns - 1 ? here + 1 : here], spots[row ? here - columns : here], spots[row < rows - 1 ? here + columns : here]];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], under[0] - above[0], under[1] - above[1], under[2] - above[2]];
        mould.dye(shades[here]);
        mould.corner(...spots[here], az * by - ay * bz, ax * bz - az * bx, ay * bx - ax * by);
    });
};
export const ringed = (mould: Mould, reach: number, [pale, line]: readonly [string, string], seed: number, rings = 5): void => {
    const sidesOf = Math.max(16, Math.min(40, Math.round(reach * 0.9)));
    for (let ring = 0; ring < rings * 2; ring++) {
        const share = 1 - (ring + (ring % 2 ? 0.55 : 0)) / (rings * 2 + 0.4);
        mould.within(moved((1 - share) * reach * 0.13 * (luck(seed, 1) - 0.3), (1 - share) * reach * 0.1 * (luck(seed, 2) - 0.6), ring * 0.003 * reach + 0.02), () => mould.lathe({ kind: "paper", colour: ring % 2 ? pale : line }, 0, 0, 0, [[0, 1, 0, 1], [reach * share, 1, 0, 1], [reach * share, 0, 1, 0]], sidesOf));
    }
    if (reach > 30) for (let crack = 0; crack < 3; crack++) mould.within(spun(seed + crack * 2.2), () => mould.box(clay(line), reach * 0.62, 0, 2.6, reach * (0.3 + 0.24 * luck(seed, crack + 4)), 1.6, 1, 0.4));
};
export const logged = (mould: Mould, [x, y, z]: Vec, reach: number, long: number, turn: number, seed: number, tone = "#8a6242", faces: readonly [string, string] = cutWood): void => mould.within(placed(moved(x, y, z), spun(turn)), () => {
    mould.within(spun(Math.PI / 2, 1), () => mould.lathe({ kind: "stone", colour: tone, along: 2 }, 0, 0, -long / 2, eased([[0, 0], [reach, 0], [reach * (1.02 + 0.05 * Math.sin(seed)), long * 0.32], [reach * (0.99 + 0.04 * Math.sin(seed * 3)), long * 0.7], [reach, long], [0, long]], [0, 1.4, 4, 4, 1.4, 0]), 20));
    for (const end of sides) mould.within(placed(moved((end * long) / 2, 0, 0), spun((end * Math.PI) / 2, 1)), () => ringed(mould, reach * 0.93, faces, seed + end, reach > 14 ? 3 : 2));
});
const steps = [0, 0.4, 0.8, 0.98, 1];
const shingled = (mould: Mould, wide: number, deep: number, high: number, peak: number, over: number, tones: readonly string[], rows: number, broad = 12): void => {
    const [long, count] = [Math.hypot(wide / 2, peak) + over, Math.round((deep + over * 2) / broad)];
    const colours = tones.map(colourOf);
    const lines = rows * steps.length;
    const partOf = (across: number, down: number) => {
        const line = Math.round(down * (lines - 1));
        const [row, part] = [Math.floor(line / steps.length), steps[line % steps.length]];
        const place = across * count + (row % 2) * 0.5;
        return { row, part, which: Math.floor(place + 0.01), gap: 0.3 + 0.7 * ridge(cell(place), 0.12) };
    };
    for (const side of sides) mould.within(placed(moved(0, 0, high + peak + 3), sized(side, 1, 1), spun(Math.atan2(peak, wide / 2), 1)), () => {
        mould.box(wood(tones[0]), long / 2, 0, -5, long, deep + over * 2 - 1, 5, 1);
        formed(mould, "wood", count * 6 + 1, lines, (across, down) => {
            const { row, part, which, gap } = partOf(across, down);
            return [((row + part) / rows) * long + (part > 0.9 ? 3 * (luck(which, row) - 0.5) : 0), (0.5 - across) * (deep + over * 2), (part === 1 ? 0.2 : 0.8 + 3.6 * part) * gap];
        }, (across, down) => {
            const { row, part, which, gap } = partOf(across, down);
            const shade = (0.7 + 0.3 * gap) * (part === 0 || part === 1 ? 0.72 : 1);
            const [red, green, blue] = colours[Math.floor(Math.min(0.99, Math.max(0, luck(which * 3 + side, row * 7) * 1.6 - 0.3)) * colours.length)];
            return [red * shade, green * shade, blue * shade];
        }, false);
    });
    mould.tube({ ...wood(tones[0]), along: 1 }, [[0, -deep / 2 - over, high + peak + 5], [0, deep / 2 + over, high + peak + 5]], 3, 9);
};
const crusted = (mould: Mould, wide: number, deep: number, high: number, peak: number, over: number, seed: number, reach = 0.9): void => {
    const long = Math.hypot(wide / 2, peak) + over;
    for (const side of sides) mould.within(placed(moved(0, 0, high + peak + 4), sized(side, 1, 1), spun(Math.atan2(peak, wide / 2), 1)), () => mould.sheet(snow, 30, 10, (across, down) => {
        const far = Math.min(1, down * 1.06);
        return [far * long * reach * (1 + 0.16 * lumps(across * 6, seed, side + 2.5)), (across - 0.5) * (deep + over * 2 + 3), 1 + 8 * Math.sqrt(1 - far ** 6) * (1 - 0.7 * Math.abs(across * 2 - 1) ** 10) * (1 + 0.6 * lumps(across * 5, down * 3, seed + side))];
    }, -1));
};
const hung = (mould: Mould, [fromX, y, fromZ]: Vec, [toX, , toZ]: Vec, count: number, long: number, seed: number): void => {
    for (let place = 0; place < count; place++) {
        const [share, drop] = [(place + 0.5) / count, long * (0.35 + luck(seed, place))];
        const [x, z] = [fromX + (toX - fromX) * share, fromZ + (toZ - fromZ) * share];
        mould.tube(gloss("#cfe8f5"), [[x, y, z + 1], [x, y, z - drop]], (along) => 0.13 * long * (1.08 - along), 6);
    }
};

const crowns = [
    [[-20, -2, 46, 19], [19, 4, 52, 21], [2, -8, 72, 21], [-4, 9, 54, 18], [14, 2, 87, 14], [-14, 4, 80, 13]],
    [[0, 0, 45, 23], [-15, 4, 65, 17], [14, -3, 69, 18], [1, 3, 93, 16], [-6, 9, 79, 12]],
    [[-27, 0, 52, 17], [-6, 6, 61, 20], [21, -4, 48, 18], [29, 3, 66, 14], [8, -4, 82, 17], [-16, -3, 78, 15]],
    [[-12, 4, 39, 17], [14, 2, 43, 18], [2, -4, 61, 19], [-10, 3, 75, 14], [10, 4, 83, 13], [0, 0, 99, 11]],
] as const;
export const maple = (variant: number): Mould =>
    model(`wood maple${variant % 4}`, (mould) => {
        mould.tube(bark, [[0, 0, -5], [1, 0, 16], [-1, 0, 42]], (share) => 5.2 - 2 * share + 3 * (1 - share) ** 6, 10);
        for (const [place, [x, y, z, reach]] of crowns[variant % 4].entries()) {
            const leaf: Skin = { kind: "foliage", colour: place % 2 ? "#ffffff" : "#dedede", tint: place % 3 === 2 ? 2 : 1 };
            mould.tube(bark, [[0, 0, 22], [x * 0.6, y * 0.6, z - reach * 0.6]], (share) => 2.8 - 1.4 * share, 7);
            mould.blob(leaf, x, y, z, reach, reach * 0.9, reach * 0.8, 0.42, place * 3.1 + variant * 7, 2.4, 20);
            for (let clump = 0; clump < 8; clump++) {
                const [turn, up] = [clump * 0.79 + place, 0.86 * Math.sin(clump * 2.4 + place)];
                const wide = Math.sqrt(1 - up * up) * reach * 0.84;
                mould.blob({ ...leaf, tint: clump % 3 ? leaf.tint : 2 }, x + Math.cos(turn) * wide, y + Math.sin(turn) * wide * 0.9, z + up * reach * 0.72, reach * 0.36, reach * 0.34, reach * 0.3, 0.5, clump + place * 9, 2, 10);
            }
        }
    });

export const logPile = (variant: number): Mould =>
    model(`wood logPile${variant % 4}`, (mould) => {
        const [first, layers, long] = ([[4, 3, 66], [3, 2, 54], [5, 3, 74], [2, 1, 60]] as const)[variant % 4];
        for (let layer = 0; layer < layers; layer++) for (let place = 0; place < first - layer; place++) {
            const reach = 15 + 2.4 * luck(layer * 7 + place, variant);
            logged(mould, [(place - (first - layer - 1) / 2) * 32 + 2 * Math.sin(place * 3), 4 * Math.sin(layer * 5 + place * 2), 14 + layer * 27], reach, long, Math.PI / 2 + 0.05 * Math.sin(place * 7 + layer), place + layer * 5, ["#8a6242", "#7c583c", "#96704c"][(place + layer) % 3]);
        }
        for (const side of sides) mould.post(timber, side * (first * 16 + 5), long * 0.3, -4, 4, 44, 1.6);
    });

export const logHouse = (): Mould =>
    model("wood logHouse", (mould) => {
        const [half, front, high, peak] = [72, 46, 56, 54];
        const log = (row: number): Skin => ({ kind: "wood", colour: ["#ab7342", "#96623b", "#b8804f"][row % 3] });
        mould.box({ kind: "stone", colour: "#8f867b" }, 0, 0, -8, half * 2 + 12, front * 2 + 12, 19, 5);
        walled(mould, half * 2 - 8, front * 2 - 8, high + 6, peak - 4, wood("#6f4a30"));
        for (let row = 0; row < 12; row++) {
            const z = 16 + row * 9.2;
            const reach = z < high + 4 ? half + 9 : (high + 6 + peak - z) * (half / peak) - 5;
            if (reach < 9) break;
            mould.tube(log(row), [[-reach, front - 2, z], [0, front - 2, z], [reach, front - 2, z]], 5.2, 12);
            if (z < high) for (const side of sides) {
                mould.tube({ ...log(row + 1), along: 1 }, [[side * half, -front, z + 4.6], [side * half, front + 8, z + 4.6]], 5.2, 12);
                facade(mould, side * half, front + 8.3, z + 4.6, () => ringed(mould, 4.8, cutWood, row, 1));
            }
        }
        shingled(mould, half * 2 + 6, front * 2, high + 8, peak, 18, ["#a5785c", "#b98a6a", "#94694f", "#c79a78"], 9);
        for (let moss = 0; moss < 15; moss++) {
            const [side, along] = [moss % 2 ? 1 : -1, 12 + 78 * luck(moss, 3)];
            mould.within(placed(moved(0, 0, high + peak + 11), sized(side, 1, 1), spun(Math.atan2(peak, half + 3), 1)), () => mould.blob({ kind: "foliage", colour: moss % 3 ? "#7f9a48" : "#94a94e" }, along, (luck(moss, 5) - 0.5) * 112, 1, 7 + 9 * luck(moss, 7), 5 + 7 * luck(moss, 8), 3.4, 0.5, moss, 2, 12));
        }
        for (let course = 0; course < 9; course++) for (let stone = 0; stone < 3; stone++) mould.blob({ kind: "stone", colour: ["#a79c8f", "#93887c", "#b8ada0"][(course + stone) % 3] }, half - 34 + stone * 11 + (course % 2) * 3, -8, high + 12 + course * 9, 7.4, 13, 5.6, 0.2, course * 3 + stone, 1.4, 12);
        mould.box({ kind: "stone", colour: "#7d7369" }, half - 22, -8, high + 91, 42, 32, 6, 2);
        doorway(mould, -30, front + 4, 9, 27, 46, paint("#efe2c8"), paint("#46745f"));
        for (const [x, z, wide, tall] of [[26, 26, 36, 26], [0, high + 20, 22, 20]] as const) {
            windowed(mould, x, front + 4, z, wide, tall, true, "#efe2c8");
            for (const side of sides) if (z < high) mould.box(paint("#b0503a"), x + side * (wide / 2 + 9), front + 5, z - 1, 12, 3, tall + 3, 1.4);
        }
        mould.box(timber, 26, front + 9, 15, 44, 9, 7, 2);
        for (let bloom = 0; bloom < 9; bloom++) mould.blob({ kind: "foliage", colour: ["#d8603f", "#e9a63c", "#7c9a4a"][bloom % 3] }, 7 + bloom * 4.8, front + 10, 24 + 2 * Math.sin(bloom * 2), 4.6, 4.2, 4, 0.4, bloom, 2, 10);
        for (const side of sides) mould.tube(clay("#ead9bb"), [[side * 2, front + 6, high + 9], [side * 15, front + 9, high + 13], [side * 21, front + 9, high + 24]], (share) => 2.2 - 1.2 * share, 7);
        for (let row = 0; row < 4; row++) for (let place = 0; place < 5 - (row === 3 ? 2 : 0); place++) facade(mould, -half - 26 + place * 9 + (row % 2) * 3, front + 2, 4 + row * 8.4, () => {
            mould.post({ ...bark, colour: "#8a6242" }, 0, 0, -30, 4.6, 30, 0.6);
            mould.within(moved(0, 0, 0.2), () => ringed(mould, 4.2, cutWood, row + place, 1));
        });
        mould.box({ kind: "stone", colour: "#a89d90" }, -30, front + 14, -4, 40, 16, 11, 3);
    });

export const bladeAt: Vec = [2, 34, 47];
export const sawMill = (snowy = false): Mould =>
    model(`wood sawMill ${snowy}`, (mould) => {
        const [half, front, high, peak] = [122, 48, 98, 46];
        const boards = ["#a8764a", "#966741", "#b58355", "#8a5d3b"];
        mould.box({ kind: "stone", colour: "#8d857b" }, 0, 0, -14, half * 2 + 6, front * 2 + 6, 20, 4);
        for (let board = 0; board < 9; board++) mould.box(wood(["#c39866", "#b68a59"][board % 2]), 0, -front + 6 + board * 10.8, 5, half * 2 + 10, 10.2, 6, 1.4);
        for (let board = 0; board < 18; board++) mould.box({ ...wood(boards[(board * 3) % 4]), along: 2 }, -half + 7 + board * 13.4, -front + 6, 8, 12.8, 5, high - 8, 1);
        for (let board = 0; board < 5; board++) mould.box({ ...wood(boards[(board * 3 + 1) % 4]), along: 2 }, 66 + board * 13.2, front - 6, 8, 12.6, 5, high - 8, 1);
        for (const side of sides) mould.within(placed(moved(side * (half - 3), 0, 6), spun(Math.PI / 2)), () => walled(mould, front * 2 - 4, 6, high - 6, peak - 4, wood("#8f6240")));
        for (const x of [-half + 5, -52, 56]) {
            mould.box({ ...timber, along: 2 }, x, front - 6, 6, 11, 11, high - 6, 2);
            for (const side of sides) if (x + side * 26 > -half && x + side * 26 < 60) mould.tube(timber, [[x + side * 3, front - 6, high - 26], [x + side * 25, front - 6, high - 4]], 3.4, 8);
        }
        mould.box(timber, 0, front - 6, high - 6, half * 2 + 8, 12, 12, 2.4);
        mould.within(spun(Math.PI / 2), () => {
            shingled(mould, front * 2, half * 2, high, peak, 16, snowy ? ["#7f5a48", "#94694f"] : ["#cf7350", "#dd855f", "#bd6446", "#e2967a"], 7);
            if (snowy) crusted(mould, front * 2, half * 2, high, peak, 16, 4);
        });
        for (const y of [front - 24, front - 6]) mould.box(iron, -34, y, 24, 158, 3.4, 4, 1);
        for (const x of [-100, -60, -14, 34]) mould.box({ ...timber, along: 2 }, x, front - 15, 10, 9, 24, 15, 2);
        logged(mould, [-54, front - 14, 39], 12, 96, 0, 3, "#8d6646");
        mould.box(wood("#e6c18c"), 30, front - 14, 29, 64, 16, 11, 1.4);
        facade(mould, bladeAt[0], bladeAt[1] - 3, bladeAt[2], () => mould.lathe({ kind: "metal", colour: "#b9c2c8" }, 0, 0, 0, [[0, 1.6, 0, 1], [38, 1.6, 0, 1], [38, 0, 1, 0]], 48));
        for (let plank = 0; plank < 13; plank++) mould.box(wood(["#ecc894", "#dcb27a", "#e4be88"][plank % 3]), 96 + 3 * Math.sin(plank * 4), front + 22, 2 + (plank % 7) * 6.4, 60, 24 - Math.floor(plank / 7) * 3, 5.4, 1);
        mould.lathe({ kind: "sand", colour: "#e3bd83" }, -4, front + 10, -2, eased([[0, 0], [30, 0], [14, 10], [0, 17]], [0, 6, 8, 3]), 26);
        windowed(mould, 92, front - 2, 38, 30, 26, true, "#efe2c8");
        mould.within(moved(56, front + 1, 62), () => {
            mould.tube(iron, ringOf(4, 0, 10).map(([x, y]): Vec => [x, 3, y + 15]), 1, 5);
            mould.box({ kind: "glow", colour: "#ffcf7a", glow: 0.5 }, 0, 3, 0, 8, 8, 11, 2);
        });
        if (snowy) hung(mould, [-half - 8, front + 14, high - 12], [half + 8, front + 14, high - 12], 34, 16, 5);
        if (snowy) for (const [x, y, z, wide] of [[96, front + 22, 46, 34], [-56, front + 14, 2, 46], [26, front + 20, 0, 30]] as const) mould.blob(snow, x, y, z, wide, 14, 6, 0.22, x, 1.7, 22);
    });

export const millWheel = (mould: Mould, turn: number, icy = false): void => mould.within(placed(spun(-0.1, 0), spun(turn)), () => {
    const [reach, deep] = [70, 17];
    for (const z of [-deep, deep]) for (const [out, thick, tone] of [[reach, 5.4, "#7a5238"], [reach - 17, 3.6, "#8f6343"]] as const) mould.within(moved(0, 0, z), () => mould.lathe(wood(tone), 0, 0, 0, eased([[out - thick, 0], [out + thick, 0], [out + thick, 6], [out - thick, 6], [out - thick, 0]], 1), 48));
    for (let spoke = 0; spoke < 8; spoke++) mould.within(spun((spoke / 8) * whole), () => {
        mould.box(wood("#9c6d45"), reach / 2, 0, deep + 2, reach - 6, 8, 6, 1.6);
        for (const half of [0, whole / 16]) mould.within(placed(spun(half), moved(reach - 4, 0, 0), spun(0.36)), () => mould.box(wood("#b98a5a"), 0, 0, -deep, 26, 5, deep * 2 + 2, 1.4));
        if (icy) mould.within(moved(reach - 2, 0, deep + 5), () => mould.blob(snow, 0, 0, 0, 13, 9, 5, 0.3, spoke, 1.8, 12));
    });
    mould.post(timber, 0, 0, -deep, 14, deep * 2 + 12, 3);
    mould.post(iron, 0, 0, deep + 10, 6, 5, 1.6);
});
const teeth = 26;
export const sawBlade = (mould: Mould, share: number): void => {
    const edge = Array.from({ length: teeth * 2 + 2 }, (_, step): Flat => {
        const turn = Math.PI + ((step / 2 + share) / teeth) * Math.PI;
        const out = step % 2 ? 34 : 39.5;
        return [Math.cos(Math.min(whole, turn)) * out, Math.min(0, Math.sin(Math.min(whole, turn)) * out)];
    });
    mould.slab({ kind: "metal", colour: "#c7d0d6" }, [[[-34, 0], ...edge, [34, 0]]], 0, 3, 0.8);
    for (let slot = 0; slot < 4; slot++) mould.within(spun(-0.35 - (slot + share * 0.5) * 0.78), () => mould.box({ kind: "metal", colour: "#8f9aa2" }, 24, 0, 2.6, 9, 2.4, 1.4, 0.5));
};

export const staveChurch = (): Mould =>
    model("wood staveChurch", (mould) => {
        const [tar, shingle] = [wood("#6d452d"), { kind: "wood", colour: "#7b5138" } as const];
        const tier = (wide: number, deep: number, low: number, high: number, peak: number, over: number, seed: number) => mould.within(moved(0, 0, low), () => {
            walled(mould, wide, deep, high, peak, tar);
            for (let stave = 0; stave < wide / 11; stave++) {
                const x = (stave + 0.5) * 11 - wide / 2;
                mould.box({ ...wood(stave % 2 ? "#7c5034" : "#64402a"), along: 2 }, x, deep / 2 + 1, 0, 9.6, 3, high + (1 - Math.abs(x) / (wide / 2)) * peak - 3, 1);
            }
            shingled(mould, wide, deep, high, peak, over, ["#94634a", "#a8755a", "#84563f"], 7, 9);
            crusted(mould, wide, deep, high, peak, over, seed, 0.72);
            for (const side of sides) mould.tube(tar, [[side * (wide / 2 + over * 0.7), deep / 2 + over, high - 6], [0, deep / 2 + over, high + peak + 5]], 2.6, 8);
            mould.tube(wood("#8c5c3a"), [[0, deep / 2 + over, high + peak + 3], [0, deep / 2 + over + 9, high + peak + 13], [0, deep / 2 + over + 7, high + peak + 23], [0, deep / 2 + over + 16, high + peak + 27]], (share) => 3.4 - 1.8 * share, 9);
        });
        mould.box({ kind: "stone", colour: "#8b8a90" }, 0, 0, -8, 168, 112, 14, 4);
        tier(156, 100, 4, 34, 46, 12, 1);
        tier(98, 78, 56, 34, 52, 11, 2);
        tier(56, 54, 118, 26, 40, 9, 3);
        mould.box({ ...tar, along: 2 }, 0, 0, 170, 22, 22, 24, 1.6);
        for (const [low, reach, tall] of [[190, 23, 26], [208, 14, 48]] as const) {
            mould.within(spun(Math.PI / 4), () => mould.lathe(shingle, 0, 0, low, [[0, 0, 0, -1], [reach, 0, 0, -1], [reach, 0, 0.8, 0.5], [1.4, tall, 0.8, 0.5]], 4));
            mould.within(spun(Math.PI / 4), () => mould.lathe(snow, 0, 0, low + 2, [[reach * 0.86, 3, 0.8, 0.5], [2, tall, 0.8, 0.5]], 4));
        }
        mould.tube(iron, [[0, 0, 250], [0, 0, 272]], 1.4, 6);
        mould.box(brass, 0, 0, 262, 13, 1.6, 2.4, 0.6);
        doorway(mould, 0, 58, 6, 27, 48, wood("#a8754a"), paint("#9c4634"));
        for (const x of [-44, 44]) windowed(mould, x, 52, 20, 13, 19, true, "#c99a66");
        for (const x of [-20, 20]) windowed(mould, x, 41, 70, 9, 15, true, "#c99a66");
        windowed(mould, 0, 29, 130, 10, 15, true, "#c99a66");
        hung(mould, [-84, 62, 30], [-52, 62, 50], 6, 12, 2);
        hung(mould, [52, 62, 50], [84, 62, 30], 6, 12, 6);
        for (const [x, wide] of [[-66, 34], [62, 40], [0, 24]] as const) mould.blob(snow, x, 60, -3, wide, 16, 10, 0.2, x, 1.6, 22);
    });

export const blackFarm = (): Mould =>
    model("wood blackFarm", (mould) => {
        const front = 56;
        const [plaster, beam] = [clay("#f1e4cb"), wood("#6b442c")];
        mould.box({ kind: "stone", colour: "#9b9084" }, 0, 0, -8, 148, front * 2 + 8, 20, 4);
        mould.box(plaster, 0, 0, 8, 138, front * 2, 40, 2);
        walled(mould, 138, front * 2 - 4, 66, 66, beam);
        for (let board = 0; board < 13; board++) {
            const x = (board - 6) * 10.4;
            mould.box({ ...wood(["#8a5b3a", "#7b4f33", "#96653f"][board % 3]), along: 2 }, x, front - 1, 47, 9.6, 4, 84 - Math.abs(x) * 0.94, 1);
        }
        shingled(mould, 176, front * 2, 44, 98, 20, ["#b08a6c", "#c39c7c", "#9f7a5e", "#cba988"], 13, 11);
        for (let row = 0; row < 6; row++) for (let tile = 0; tile <= row; tile++) mould.within(placed(moved((tile - row / 2) * 12, front + 1 + row * 4.6, 143 - row * 7.6), spun(-0.6, 0)), () => mould.box({ ...wood(["#a27c60", "#b48d6f", "#94705a"][(row + tile * 2) % 3]), along: 2 }, 0, 0, -7, 11.6, 3, 13, 1));
        for (const [z, wide] of [[50, 128], [84, 74]] as const) {
            mould.box(beam, 0, front + 10, z - 4, wide + 6, 20, 5, 1.4);
            for (let post = 0; post <= wide / 9; post++) mould.box({ ...wood("#a87548"), along: 2 }, -wide / 2 + post * 9, front + 18, z, 3, 3, 15, 0.8);
            mould.box(wood("#8d5d3b"), 0, front + 18, z + 14, wide + 6, 5, 4, 1.4);
            for (let bloom = 0; bloom < wide / 6; bloom++) mould.blob({ kind: "foliage", colour: ["#d9443c", "#6f9a45", "#e8655a", "#c93a4a"][bloom % 4] }, -wide / 2 + 3 + bloom * 6, front + 22, z + 11 + 2.4 * Math.sin(bloom * 2.3), 5.4, 4.6, 4.8, 0.5, bloom + z, 2, 10);
        }
        for (const x of [-46, 46]) {
            windowed(mould, x, front, 19, 22, 20, true, "#8d5d3b");
            for (const side of sides) mould.box(paint("#4f7f5a"), x + side * 18, front + 1.4, 17, 10, 3, 24, 1.2);
        }
        for (const x of [-30, 0, 30]) windowed(mould, x, front + 1, 66, 14, 12, true, "#efe2c8");
        windowed(mould, 0, front + 1, 100, 15, 12, true, "#efe2c8");
        doorway(mould, 0, front + 1, 6, 24, 38, beam, paint("#4f7f5a"));
        mould.box({ kind: "stone", colour: "#a2978b" }, 44, -14, 116, 20, 22, 44, 3);
        mould.box({ kind: "stone", colour: "#85796e" }, 44, -14, 158, 26, 28, 6, 2);
        mould.box({ kind: "stone", colour: "#b0a598" }, 0, front + 9, -6, 40, 20, 13, 3);
    });

const giant = furrowed(26, 330, 13, 0, 80);
const giantTones = ["#4f2a20", "#8d4b36", "#bd7350"];
export const redwood = (variant: number): Mould =>
    model(`wood redwood${variant % 3}`, (mould) => {
        const lean = [0.02, -0.015, 0.01][variant % 3];
        mould.within(spun(lean, 1), () => facade(mould, 0, 0, 0, () => barked(mould, "stone", giantTones, 760, (turn, y) => {
            const [deep, light] = giant(turn * 1.2 + variant * 2, y, variant + 2);
            const foot = Math.exp(y / 46);
            return [(62 - 0.016 * -y) * (1 + foot * (0.42 + 0.3 * Math.sin(turn * 5 + variant))) - deep, light - 0.1 * foot];
        }, [84, 46])));
        for (let stub = 0; stub < 4; stub++) mould.within(placed(moved(0, 0, 330 + stub * 90), spun(0.5 + stub * 1.9 + variant)), () => mould.tube(bark, [[48, 0, 0], [76 + stub * 8, 0, 9], [88 + stub * 8, 0, 6]], (share) => 6 - 3.6 * share, 8));
    });
export const tunnelTree = (): Mould =>
    model("wood tunnelTree", (mould) => {
        const [wide, tall] = [44, 104];
        const insideOf = (x: number, up: number) => {
            const arch = up < tall - wide ? Math.abs(x) / wide : Math.hypot(x, up - tall + wide) / wide;
            return smooth(1.08, 0.94, arch);
        };
        facade(mould, 0, 0, 0, () => barked(mould, "stone", giantTones, 720, (turn, y) => {
            const [deep, light] = giant(turn * 2, y, 5);
            const foot = Math.exp(y / 54);
            const reach = (108 - 0.02 * -y) * (1 + foot * (0.3 + 0.2 * Math.sin(turn * 6 + 1))) - deep;
            const inside = insideOf(Math.cos(turn) * reach, -y);
            return [reach * (1 - 0.64 * inside), light * (1 - 0.86 * inside)];
        }, [190, 100]));
        mould.within(moved(0, 58, 0), () => mould.sheet({ kind: "glow", colour: "#ffb45e", glow: 0.26 }, 12, 14, (across, down) => {
            const up = tall * 0.9 * (1 - down);
            const half = wide * 0.86 * (up < tall - wide ? 1 : Math.sqrt(Math.max(0, 1 - ((up - tall + wide) / wide) ** 2)));
            return [(across - 0.5) * 2 * half, 0, up];
        }, 1));
        mould.tube(clay("#b5744c"), Array.from({ length: 25 }, (_, step): Vec => {
            const share = step / 24;
            const turn = Math.PI * (share * 1.6 - 0.3);
            const [x, z] = turn < 0 ? [-wide, (tall - wide) * (1 + turn / (0.3 * Math.PI))] : turn > Math.PI ? [wide, (tall - wide) * (1 - (turn - Math.PI) / (0.3 * Math.PI))] : [-Math.cos(turn) * wide, tall - wide + Math.sin(turn) * wide];
            return [x, Math.sqrt(Math.max(0, (106 * (1 + 0.32 * Math.exp(-z / 54))) ** 2 - x * x)) + 2, z];
        }), 3, 8);
    });

export const beaverLodge = (): Mould =>
    model("wood beaverLodge", (mould) => {
        mould.blob({ kind: "sand", colour: "#6d5038" }, 0, 0, -8, 68, 38, 54, 0.2, 3, 2, 34);
        for (let stick = 0; stick < 96; stick++) {
            const [turn, out, way, long] = [stick * 2.399, Math.sqrt((stick + 0.5) / 96), stick * 1.713, 13 + 22 * luck(stick, 4)];
            const [x, y] = [Math.cos(turn) * out * 70, Math.sin(turn) * out * 38];
            const z = 50 * Math.sqrt(Math.max(0, 1 - (x / 74) ** 2 - (y / 42) ** 2)) - 6;
            const [endX, endY, endZ] = [x + Math.cos(way) * long * 0.8, y + Math.sin(way) * long * 0.5, z + 8 * luck(stick, 6) - 4];
            mould.tube(wood(["#8a6242", "#a5774e", "#6f4f38", "#b78a5c"][stick % 4]), [[x - Math.cos(way) * long * 0.8, y - Math.sin(way) * long * 0.5, z - 6], [x, y, z + 2], [endX, endY, endZ]], (share) => 2.7 - 0.7 * share, 7);
            mould.ball(clay("#efd6a6"), endX, endY, endZ, 2.2);
        }
        for (const [x, y, tilt] of [[-26, 30, 0.4], [34, 26, -0.5], [6, 34, 0.1]] as const) for (let leaf = 0; leaf < 4; leaf++) mould.within(placed(moved(x + leaf * 5, y, 14 + leaf * 2), spun(tilt + leaf * 0.8, 1)), () => mould.blob(clay(leaf % 2 ? "#8fae4c" : "#c9a13e"), 7, 0, 0, 7, 3.4, 1.6, 0, 0, 1, 10));
    });
export const beaver = (pose: number): Mould =>
    model(`wood beaver${pose % 3}`, (mould) => {
        const [gnaws, slaps] = [pose % 3 === 1, pose % 3 === 2];
        const nod = gnaws ? -3 : 0;
        const fur = "#96633d";
        sculpt(mould, clay(fur), 1.5, [
            egg(0, 0, 17, 15, 13, 17), egg(0, 5, 38 + nod, 11, 10.4, 10), egg(0, 13, 35.4 + nod, 6.4, 5, 5, 2),
            ...both((side) => [egg(side * 8.4, 1, 46 + nod, 3.2, 2.4, 3.2, 1.4), ...limb([[side * 11, 5, 25], [side * 12, 13, 21], [side * 5, 17, 25 + nod * 0.5]], 3.8, 3), egg(side * 8.6, 9, 3.4, 5.4, 9, 3.8, 1.4)]),
        ], [{ skin: clay("#d3a26c"), lumps: [egg(0, 13, 14, 9, 7, 13, 0)] }, { skin: clay("#c08a58"), lumps: [egg(0, 17, 34.4 + nod, 7.4, 5, 5.4, 0)] }]);
        for (const side of sides) {
            eye(mould, side * 5, 14, 41 + nod, 1.7, Math.PI / 2);
            mould.box(gloss("#fff4dd"), side * 1.7, 17.6, 28.6 + nod, 3.1, 1.8, 5, 0.7);
        }
        mould.ball(ink, 0, 18, 38 + nod, 2.6, 1.8, 1.9);
        mould.tube(wood("#e4c08d"), [[-19, 17, 26 + nod * 0.5], [0, 18, 27 + nod * 0.5], [21, 17, 30 + nod * 0.5]], 2.2, 8);
        for (const [x, tone] of [[21, "#89a94a"], [25, "#a5bd58"]] as const) mould.within(placed(moved(x, 17, 31), spun(x - 21.4, 1)), () => mould.blob(clay(tone), 5, 0, 0, 6, 3, 1.6, 0, 0, 1, 10));
        mould.within(placed(moved(13, -4, 6), spun(slaps ? -1 : -0.24, 1)), () => {
            mould.blob(clay("#5d4334"), 17, 0, 0, 18, 10, 3.2, 0, 0, 1, 26);
            for (let line = 0; line < 4; line++) for (const side of sides) mould.tube(clay("#775645"), [[6 + line * 7, side * 7.4, 2.4], [12 + line * 6, 0, 3.4]], 0.7, 5);
        });
    });

export const honeyBear = (pose: number): Mould =>
    model(`wood bear${pose % 4}`, (mould) => {
        const at = pose % 4;
        const [fur, pale] = ["#8a5735", "#d6a670"];
        const seat = 30;
        const paw: Vec = ([[13, 29, 58], [20, 34, 74], [9, 34, 87], [11, 33, 84]] as const)[at] as Vec;
        const nod = at === 0 ? -4 : 0;
        mould.within(moved(0, 2, 0), () => {
            mould.lathe({ kind: "stone", colour: "#8a6242" }, 0, 0, -6, eased([[44, 0], [36, 14], [35, seat + 4], [0, seat + 5]], [0, 8, 2, 0]), 40);
            mould.within(moved(0, 0, seat - 1), () => ringed(mould, 33, cutWood, 4));
            for (let root = 0; root < 6; root++) mould.tube(bark, [[Math.cos(root) * 34, Math.sin(root) * 34, 8], [Math.cos(root) * 54, Math.sin(root) * 50, -5]], (share) => 9 - 5 * share, 8);
        });
        const reach = (side: number, to: Vec): Lump[] => limb([[side * 23, 4, 80], [side * 32, 15, 62], to], 9, 7.6);
        sculpt(mould, clay(fur), 2.2, [
            egg(0, 0, 58, 29, 25, 33, 5), egg(0, 8, 104 + nod, 22, 20, 19, 5), egg(0, 25, 98 + nod, 10, 9, 8, 3),
            ...both((side) => [egg(side * 17, 3, 121 + nod, 7, 5, 7, 2), ...limb([[side * 15, 10, 38], [side * 24, 30, 34], [side * 25, 34, 15]], 12, 9.4), egg(side * 26, 42, 11, 9, 12, 7.6, 3)]),
            ...reach(-1, [-13, 30, 50]), ...reach(1, paw), egg(...paw, 8, 8, 8, 2),
        ], [{ skin: clay(pale), lumps: [egg(0, 31, 97 + nod, 10, 9, 8.4, 0)] }, { skin: clay("#a87047"), lumps: [egg(0, 26, 56, 19, 12, 24, 0)] }]);
        for (const side of sides) {
            if (at === 2) mould.tube(ink, [[side * 8 - 3.4, 26, 109], [side * 8, 27, 107.4], [side * 8 + 3.4, 26, 109]], 1.1, 6);
            else eye(mould, side * 8, 26, 109 + nod, 2.7, Math.PI / 2);
            mould.ball(clay("#c98a63"), side * 17, 7.6, 121 + nod, 4, 1.8, 4);
        }
        mould.ball(ink, 0, 34, 103 + nod, 4.4, 3, 3.2);
        if (at > 1) mould.blob(clay("#e8808a"), 3.4, 34, 91, 4, 5, 2.6, 0, 0, 1, 12);
        if (at) for (const [x, z] of [[-3, 6], [3, 3]] as const) mould.ball(gloss("#f0a020"), paw[0] + x, paw[1] + 6, paw[2] + z, 4.6, 3.4, 4);
        mould.within(moved(-4, 34, 34), () => {
            mould.lathe(clay("#c8683f"), 0, 0, 0, eased([[0, 0], [12, 0], [17, 11], [13, 24], [15, 28], [11.6, 28], [11, 22]], [0, 3, 8, 4, 1, 1, 0]), 30);
            mould.lathe(gloss("#f2a91f"), 0, 0, 22, eased([[0, 5], [11.6, 5], [15.4, 6], [15, 1]], [0, 2, 1.4, 0]), 30);
            for (const [turn, long] of [[1.2, 13], [1.9, 7], [0.5, 9]] as const) mould.tube(gloss("#f2a91f"), [[Math.cos(turn) * 15, Math.sin(turn) * 15, 27], [Math.cos(turn) * 16.4, Math.sin(turn) * 16.4, 27 - long * 0.6], [Math.cos(turn) * 17, Math.sin(turn) * 17, 27 - long]], (share) => 2 + 1.4 * share, 8);
        });
    });

export const macaw = (pose: number): Mould =>
    model(`wood macaw${pose % 3}`, (mould) => {
        const [red, blue, gold] = [clay("#d8402f"), clay("#2f74b8"), clay("#f0b93a")];
        const turn = [0.3, -0.45, 0.1][pose % 3];
        mould.within(spun(-0.16, 0), () => {
            sculpt(mould, red, 1.1, [egg(0, 0, 19, 8.4, 7.6, 12), egg(0, 2, 33, 7, 6.8, 6.6, 3)]);
            for (const side of sides) mould.within(placed(moved(side * 7.6, 0, 24), spun(side * (pose % 3 === 2 ? 0.95 : 0.14), 1)), () => {
                mould.blob(red, 0, 0, -3, 2.6, 6, 6, 0, 0, 1, 16);
                mould.blob(gold, side * 0.4, -0.6, -9, 2.4, 5.6, 6, 0, 0, 1, 16);
                mould.blob(blue, side * 0.5, -1.4, -16, 2, 4.8, 8.4, 0, 0, 1, 16);
            });
            for (const [x, tone, long] of [[-2.4, blue, 27], [2.4, red, 30], [0, red, 36]] as const) mould.tube(tone, [[x * 0.6, -4, 11], [x, -7, -4], [x * 1.4, -8, 9 - long]], (share) => 2.6 - 1.6 * share, 8);
            for (const side of sides) for (const toe of [-1.2, 1.2]) mould.ball(clay("#5a5560"), side * 3.4 + toe, 6, 8, 1.2, 2.6, 1.3);
        });
        mould.within(placed(moved(0, 5, 34), spun(turn)), () => {
            mould.ball(clay("#fbeedd"), 0, 3.6, 0, 5.4, 3.8, 4.4);
            mould.tube(gloss("#38333c"), [[0, 6, 1.4], [0, 11, 1], [0, 12.4, -5]], (share) => 3.2 - 2.2 * share, 10);
            for (const side of sides) eye(mould, side * 3.8, 6, 1.6, 1.2, Math.PI / 2 - side * 0.5);
        });
    });

export const logRaft = (): Mould =>
    model("wood logRaft", (mould) => {
        for (let log = 0; log < 7; log++) logged(mould, [(log - 3) * 25, 6 * Math.sin(log * 2.3), 12 + 1.4 * Math.sin(log * 4)], 12.6 + 1.2 * Math.sin(log * 3), 104, Math.PI / 2, log, ["#94694a", "#8a6242", "#a3775a"][log % 3]);
        for (const y of [-34, 34]) {
            logged(mould, [0, y, 29], 5, 184, 0, y, "#a3775a");
            for (let log = 0; log < 7; log++) for (const turn of [-0.7, 0.7]) mould.tube({ kind: "cloth", colour: "#e6cf9f" }, [[(log - 3) * 25 - turn * 9, y + 6, 24], [(log - 3) * 25, y + 6.6, 30], [(log - 3) * 25 + turn * 9, y + 5, 34]], 1.6, 6);
        }
        mould.tube(wood("#b58355"), [[4, -4, 20], [5, -4, 90], [3, -4, 166]], (share) => 5.4 - 2 * share, 10);
        mould.tube(wood("#c39866"), [[-62, 2, 140], [4, 2, 146], [66, 2, 140]], 3.2, 9);
        for (let roll = 0; roll < 9; roll++) mould.blob({ kind: "cloth", colour: roll % 2 ? "#f6ecd8" : "#dd6a4c" }, -48 + roll * 12, 5, 136 - 2 * Math.abs(Math.sin(roll * 1.57)), 7.4, 7, 8.4, 0.12, roll, 1.4, 14);
        for (const x of [-42, -6, 30]) mould.tube({ kind: "cloth", colour: "#c9a86c" }, ringOf(9.4, 0, 12).map(([y, z]): Vec => [x, 5 + y, 137 + z]), 1.3, 5);
        for (const side of sides) mould.tube({ kind: "cloth", colour: "#d8bd88" }, [[4, -4, 160], [side * 80, 0, 24]], 1, 5);
        mould.box(wood("#c39866"), -46, 26, 34, 34, 26, 24, 2);
        for (const z of [38, 50]) mould.box(wood("#94653f"), -46, 26, z, 36, 28, 4, 1);
        for (const [x, y] of [[38, 24], [54, 30], [46, 14]] as const) mould.ball(wood("#6d4a32"), x, y, 40, 9.4);
    });

export const breakfast = (): Mould =>
    model("wood breakfast", (mould) => {
        const [enamel, syrup] = [gloss("#3f6f9a"), gloss("#b5611c")];
        barkBlock(mould, 47, 48);
        mould.lathe(gloss("#f3ead8"), -11, 4, 50, eased([[0, 0], [20, 0], [27, 3], [26, 4.4], [0, 3]], [0, 2, 1, 1, 0]), 34);
        for (let cake = 0; cake < 6; cake++) mould.lathe({ kind: "clay", colour: cake % 2 ? "#e0a05a" : "#d38f4a" }, -11 + 1.4 * Math.sin(cake * 4), 4 + Math.cos(cake * 3), 53 + cake * 5, eased([[0, 0], [18, 0], [19.6, 2.6], [18, 5.2], [0, 5.4]], [0, 2, 2.4, 2, 0]), 32);
        mould.blob(syrup, -11, 4, 83, 14, 14, 2.4, 0.3, 3, 1.4, 24);
        for (const [turn, long] of [[1, 17], [1.9, 24], [0.2, 12], [2.7, 14], [3.6, 10]] as const) mould.tube(syrup, [[-11 + Math.cos(turn) * 11, 4 + Math.sin(turn) * 11, 83], [-11 + Math.cos(turn) * 19.6, 4 + Math.sin(turn) * 19.6, 81], [-11 + Math.cos(turn) * 20.4, 4 + Math.sin(turn) * 20.4, 82 - long]], (share) => 2.6 + 0.9 * share, 9);
        mould.within(placed(moved(-11, 4, 85), spun(0.5)), () => mould.box(clay("#ffe28a"), 0, 0, 0, 11, 9, 5, 1.8));
        mould.within(moved(27, -10, 50), () => {
            mould.lathe(enamel, 0, 0, 0, eased([[0, 0], [14, 0], [9.4, 26], [10.6, 28], [7, 31], [0, 33]], [0, 2, 3, 1, 3, 0]), 30);
            mould.ball(enamel, 0, 0, 34.6, 2.6);
            mould.tube(enamel, [[11, 0, 8], [19, 0, 17], [21, 0, 26]], (share) => 3.6 - 1.4 * share, 9);
            mould.tube(ink, [[-9, 0, 24], [-19, 0, 22], [-18, 0, 8], [-12, 0, 6]], 1.5, 7);
        });
        mould.within(moved(19, 19, 50), () => {
            mould.lathe(gloss("#c9473e"), 0, 0, 0, eased([[0, 0], [6.4, 0], [6.8, 11], [5.6, 11], [5.4, 8.6], [0, 8.6]], [0, 1, 0.6, 0.6, 0, 0]), 24);
            mould.lathe(clay("#5b3a26"), 0, 0, 8, [[0, 1, 0, 1], [5.8, 1, 0, 1]], 20);
            mould.tube(gloss("#c9473e"), [[6, 0, 9], [11, 0, 7], [6, 0, 3]], 1.2, 6);
        });
    });
const barkBlock = (mould: Mould, reach: number, high: number): void => {
    mould.lathe({ kind: "stone", colour: "#86603f" }, 0, 0, -6, eased([[reach + 9, 0], [reach + 1, 12], [reach, high + 6], [0, high + 7]], [0, 7, 2, 0]), 44);
    for (let root = 0; root < 7; root++) mould.tube(bark, [[Math.cos(root * 0.9) * reach, Math.sin(root * 0.9) * reach, 9], [Math.cos(root * 0.9) * (reach + 21), Math.sin(root * 0.9) * (reach + 18), -5]], (share) => 9 - 5 * share, 8);
    mould.within(moved(0, 0, high + 0.6), () => ringed(mould, reach - 2, cutWood, 4));
};
export const choppingBlock = (variant: number): Mould =>
    model(`wood choppingBlock${variant % 2}`, (mould) => {
        barkBlock(mould, 34, 34);
        if (variant % 2) return mould.within(moved(0, 0, 36), () => {
            mould.box({ kind: "metal", colour: "#5c5a66" }, 0, 0, 0, 20, 20, 4, 1.4);
            for (const x of sides) for (const y of sides) mould.post({ kind: "metal", colour: "#5c5a66" }, x * 8, y * 8, 4, 1.2, 22, 0.4);
            mould.post({ kind: "glow", colour: "#ffc566", glow: 0.7 }, 0, 0, 4, 6.4, 19, 3);
            mould.lathe({ kind: "metal", colour: "#5c5a66" }, 0, 0, 25, eased([[0, 0], [14, 0], [5, 8], [0, 9]], 1), 24);
            mould.tube(iron, ringOf(6, 0, 12).map(([x, z]): Vec => [x, 0, 38 + z]), 1, 6);
        });
        mould.within(placed(moved(-3, 6, 40), spun(-0.5, 1)), () => {
            mould.tube(wood("#c9975c"), [[0, 0, 4], [2, 0, 34], [-1, 0, 66]], (share) => 2.8 + 0.8 * share ** 6, 9);
            facade(mould, 0, 0, 2, () => mould.slab({ kind: "metal", colour: "#c0c8ce" }, [[[-6, -8], [9, -7], [17, -15], [17, 12], [9, 5], [-6, 5]]], -3, 6, 1.4));
        });
        logged(mould, [48, 16, 5], 9, 40, 0.5, 2);
        logged(mould, [-46, 22, 4], 8, 36, -0.7, 5, "#96704c");
    });

export const litTent = (variant: number): Mould =>
    model(`wood litTent${variant % 2}`, (mould) => {
        const [half, deep, high] = ([[52, 62, 66], [40, 52, 74]] as const)[variant % 2];
        const side = (way: number, y: number, up: number): Vec => [way * half * (1 - up) * (1 + 0.1 * Math.sin(up * Math.PI) * -1), y, high * up + 1];
        for (const way of sides) mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1, glow: 0.3 }, 16, 14, (across, down) => {
            const [x, y, z] = side(way, (across - 0.5) * 2 * deep, 1 - down);
            return [x, y, z - 5 * Math.sin(across * Math.PI) * (1 - down)];
        }, way);
        const door = (from: number, to: number, y: number, skin: Skin) => mould.sheet(skin, 12, 12, (across, down) => [(from + (to - from) * across) * half * down * 0.985, y, high * (1 - down) + 1], 1);
        door(-1, 1, deep * 0.5, { kind: "glow", colour: "#ffce82", glow: 0.42 });
        for (const way of sides) {
            mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1, glow: 0.14 }, 10, 12, (across, down) => [way * half * down * (0.42 + 0.58 * across), deep + 2 * Math.sin(across * 9) * down, high * (1 - down) + 1], way);
            mould.tube(clay("#d9c7a0"), [[0, deep, high], [way * half * 1.5, deep + 34, 0]], 0.8, 5);
            mould.post(timber, way * half * 1.5, deep + 34, -3, 2, 10, 0.6);
        }
        mould.post(timber, 0, deep, 0, 2, high + 7, 0.8);
        mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, [[0, -deep, high + 1], [0, deep + 2, high + 1]], 2.4, 8);
        mould.blob({ kind: "cloth", colour: "#7a5a8a" }, -8, deep * 0.74, 5, 20, 16, 7, 0.1, 2, 1.5, 18);
    });
