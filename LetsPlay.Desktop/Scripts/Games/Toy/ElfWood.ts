import type { Lump } from "./Clay.ts";
import { bone, both, clay, egg, gloss, mixed, sculpt } from "./Clay.ts";
import { clamp } from "../Geometry.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { archway, brass, facade, luck, pendant, whole } from "./Props.ts";
import { woven } from "./SeaLand.ts";

type Shade = (turn: number, z: number, groove: number) => Vec;
export interface Elder {
    reach: number;
    high: number;
    seed: number;
    roots: readonly (readonly [turn: number, long: number, thick: number])[];
    far?: number;
}
const stoneSkin: Skin = { kind: "stone", colour: "#ffffff" };
const barks = ["#332b36", "#54474c", "#77645e", "#9d8573"].map(colourOf);
const mosses = ["#2c5b47", "#548a52"].map(colourOf);
const dusk = colourOf("#1c3a4a");
const toned = (tones: readonly Vec[], share: number): Vec => {
    const at = clamp(share, 0, 0.999) * (tones.length - 1);
    return blend(tones[Math.floor(at)], tones[Math.floor(at) + 1], at % 1);
};
const apart = (one: number, other: number): number => Math.abs(Math.atan2(Math.sin(one - other), Math.cos(one - other)));
export const girthOf = ({ reach, high, seed, roots }: Elder, turn: number, z: number): number => {
    const low = Math.exp(-Math.max(0, z) / (reach * 0.6));
    const lobe = roots.reduce((most, [way, , thick]) => Math.max(most, Math.exp(-((apart(turn, way) / 0.34) ** 2)) * thick), 0) / 30;
    return reach * (1 - (0.17 * z) / high + (0.13 + 0.36 * lobe) * low) * (1 + 0.12 * lumps(Math.cos(turn) * 1.7 + seed, Math.sin(turn) * 1.7, z / (reach * 1.5)));
};
const barkOf = ({ reach, seed, far = 0 }: Elder): Shade => (turn, z, groove) => {
    const bark = toned(barks, 0.46 + 0.3 * groove + 0.5 * lumps(Math.cos(turn) * 3 + seed, Math.sin(turn) * 3, z / 46));
    const green = smooth(0.02, 0.36, lumps(Math.cos(turn) * 1.5 + seed * 3, Math.sin(turn) * 1.5, z / 74) + 0.46 * Math.exp(-Math.max(0, z) / (reach * 0.9)) - 0.2 - 0.16 * Math.cos(turn));
    return blend(blend(bark, toned(mosses, 0.5 + lumps(turn * 5, z / 19, seed)), green * 0.88), dusk, far);
};
export const gnarled = (mould: Mould, path: readonly Vec[], thickAt: (share: number) => number, toneAt: (share: number, up: number) => Vec, sides = 12): void => {
    const last = path.length - 1;
    woven(mould, stoneSkin, path.map(([x, y, z], step) => {
        const [from, to] = [path[Math.max(0, step - 1)], path[Math.min(last, step + 1)]];
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const [asideX, asideY] = [(to[1] - from[1]) / long, (from[0] - to[0]) / long];
        const thick = thickAt(step / last);
        return Array.from({ length: sides }, (_, side): Vec => {
            const turn = (side / sides) * whole;
            return [x + asideX * Math.cos(turn) * thick, y + asideY * Math.cos(turn) * thick, z + Math.sin(turn) * thick];
        });
    }), (_, side, step) => toneAt(step / last, Math.sin((side / sides) * whole)), true);
};
export const elder = (mould: Mould, tree: Elder): void => {
    const { reach, high, seed, roots } = tree;
    const [columns, rows] = reach > 80 ? [88, 20] : reach > 30 ? [64, 14] : [40, 8];
    const toneAt = barkOf(tree);
    const spots = Array.from({ length: rows }, (_, row) => {
        const z = high * (1 - row / (rows - 1)) ** 1.6 - 6;
        return Array.from({ length: columns }, (_, column) => {
            const turn = -(column / columns) * whole;
            const groove = Math.sin(turn * Math.round(columns / 5.2) + seed + 5 * lumps(Math.cos(turn) * 2, Math.sin(turn) * 2, z / 90 + seed));
            const far = girthOf(tree, turn, z) + reach * 0.034 * groove;
            return { spot: [Math.cos(turn) * far, Math.sin(turn) * far, z] as Vec, turn, groove };
        });
    });
    woven(mould, stoneSkin, spots.map((row) => row.map(({ spot }) => spot)), ([, , z], column, row) => toneAt(spots[row][column].turn, z, spots[row][column].groove), true);
    for (const [index, [way, long, thick]] of roots.entries()) {
        const bend = (luck(seed + index, 3) - 0.5) * 1.2;
        gnarled(mould, Array.from({ length: 12 }, (_, step): Vec => {
            const share = step / 11;
            const [turn, out] = [way + bend * share * share + 0.1 * Math.sin(share * 9 + seed), reach * 0.86 + long * share];
            return [Math.cos(turn) * out, Math.sin(turn) * out, thick * (1.1 * (1 - share) ** 2 - 0.42 * share) + 4 * Math.sin(share * 8 + index) * (1 - share)];
        }), (share) => thick * (1 - 0.76 * share) * (1 + 0.1 * Math.sin(share * 15 + seed + index)), (share, up) => toneAt(way + share, 34 - 40 * up, 0.7 * Math.sin(up * 5 + share * 9)));
    }
};

const fire = (glow: number): Skin => ({ kind: "glow", colour: "#ffb75a", glow });
const twig: Skin = { kind: "stone", colour: "#6f5a4c" };
const board: Skin = { kind: "wood", colour: "#8a5c3c" };
const arched = (wide: number, high: number, z: number): Vec[] => { const [first, ...rest] = archway(wide, high); return [...rest, first].map(([x, y]): Vec => [x, y, z]); };
const ringed = (x: number, y: number, z: number, wide: number, high = wide): Vec[] => Array.from({ length: 25 }, (_, step): Vec => [x + Math.cos((step / 24) * whole) * wide, y + Math.sin((step / 24) * whole) * high, z]);
const round = (y: number, wide: number, high = wide): Flat[] => ringed(0, y, 0, wide, high).slice(1).map(([atX, atY]): Flat => [atX, atY]);
interface Cap {
    colour: string;
    isLit: boolean;
    seed: number;
    warts: readonly { angle: number; reach: number; size: number }[];
}
export const giantCap = (mould: Mould, { colour, isLit, seed, warts }: Cap): void => {
    const rim = 126.7;
    const [deep, bright, edge] = (isLit ? [colour, mixed(colour, "#fff4d8", 0.3), mixed(colour, "#20122a", 0.16)] : [mixed(colour, "#1c2230", 0.44), mixed(colour, "#5a5866", 0.36), mixed(colour, "#1c2230", 0.6)]).map(colourOf);
    const upAt = (reach: number) => rim + 27 * (1 - (reach / 100) ** 2) ** 0.62;
    const rings: readonly Flat[] = [...Array.from({ length: 15 }, (_, step): Flat => { const reach = 100 * Math.sin((step / 14) * (Math.PI / 2)); return [reach, upAt(reach)]; }), [99.4, rim - 4], [96.4, rim - 7.6], [91, rim - 9], [40, rim - 6]];
    mould.wear({ kind: "clay", colour: "#ffffff", glow: isLit ? 0.13 : 0.035 });
    mould.weave(96, rings.length, (column, row) => {
        const turn = (column / 96) * whole;
        const [reach, up] = rings[row];
        const [before, after] = [rings[Math.max(0, row - 1)], rings[Math.min(rings.length - 1, row + 1)]];
        const vein = 0.12 * Math.sin(turn * 31 + 2 * lumps(turn * 3, reach / 30, seed)) * smooth(50, 100, reach);
        mould.dye(blend(blend(bright, deep, smooth(20, 74, reach) + vein), edge, smooth(80, 101, reach) * 0.8 + (row > 14 ? 0.2 : 0)));
        mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, up, Math.cos(turn) * (before[1] - after[1]), Math.sin(turn) * (before[1] - after[1]), after[0] - before[0]);
    }, true);
    const pale: Skin = { kind: "clay", colour: isLit ? "#fff3d6" : mixed("#d8cdb8", colour, 0.26), glow: isLit ? 0.16 : 0.02 };
    for (const [wart, { angle, reach, size }] of warts.entries()) mould.within(placed(moved(Math.cos(angle) * reach, Math.sin(angle) * reach, upAt(reach) - 1), spun(angle), spun(0.4, 1)), () => mould.blob(pale, 0, 0, 0, size * 0.86, size, size * 0.5, 0.2, wart + seed * 7, 1.6, 14));
    const [bare, root] = (isLit ? [mixed(colour, "#fff0d0", 0.55), mixed(colour, "#d8c8a8", 0.5)] : ["#a79c8c", "#7d7568"]).map(colourOf);
    mould.wear({ kind: "clay", colour: "#ffffff", glow: isLit ? 0.12 : 0.02 });
    mould.weave(40, 9, (column, row) => {
        const [turn, share] = [(column / 40) * whole, row / 8];
        const reach = (23 + 11 * smooth(0.5, 1, share) - 5 * smooth(0.92, 1, share)) * (1 + 0.05 * Math.sin(turn * 7 + seed) * share);
        mould.dye(blend(bare, root, clamp(share + 0.5 * lumps(turn * 3, share * 5, seed), 0, 1)));
        mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, (rim - 6) * (1 - share) - 3, Math.cos(turn), Math.sin(turn), 0.1);
    }, true);
};
export const lantern = (mould: Mould, x: number, y: number, z: number, size = 1, isFlat = false): void => mould.within(placed(moved(x, y, z), spun(isFlat ? Math.PI / 2 : 0, 0), sized(size)), () => {
    mould.lathe(fire(0.55), 0, 0, -9, eased([[0, 0], [4.4, 0], [5, 9], [0, 9]], 1), 12);
    mould.lathe({ kind: "metal", colour: "#4b4148" }, 0, 0, 0, eased([[0, 0], [6.6, 0], [2, 5], [0, 5]], 0.8), 12);
    mould.lathe({ kind: "metal", colour: "#4b4148" }, 0, 0, -11, eased([[0, 0], [5.8, 0], [5.8, 2], [0, 2]], 0.6), 12);
});
export const elfDoor = (variant: number): Mould => model(`elf door${variant % 3}`, (mould) => facade(mould, 0, 0, 0, () => {
    const kind = variant % 3;
    mould.box({ kind: "stone", colour: "#77737c" }, 0, 3, 2, 58, 8, 22, 3);
    if (kind === 1) {
        mould.lathe({ kind: "painted", colour: "#3f7f86" }, 0, -31, 0, eased([[0, 0], [29, 0], [29, 4], [0, 4]], 1.2), 36);
        for (const x of [-17, -6, 6, 17]) mould.box({ kind: "clay", colour: "#2c5c66" }, x, -31, 3.4, 1.2, 2 * Math.sqrt(27 ** 2 - x ** 2), 1.2, 0.4);
        for (let stone = 0; stone < 17; stone++) mould.blob({ kind: "stone", colour: of(["#8d8690", "#726c78", "#a0979c"], stone * 2) }, Math.cos((stone / 17) * whole) * 33, -31 + Math.sin((stone / 17) * whole) * 33, 3, 6.6, 6, 5, 0.24, stone, 1.4, 12);
        mould.slab(fire(0.4), [round(-44, 8, 6)], 4, 1.4, 0.5);
        mould.tube(brass, ringed(0, -44, 5, 8.6, 6.6), 1.3, 6);
        mould.ball(brass, 0, -27, 6, 3.4);
        return;
    }
    mould.slab(kind ? fire(0.32) : board, [archway(42, 68)], 0, 3, 0.8);
    mould.tube(twig, arched(48, 72, 3), 4.6, 9);
    mould.tube({ ...twig, colour: "#8a705c" }, arched(52, 76, -1), 3.6, 8);
    if (kind) {
        mould.box({ kind: "painted", colour: "#a2503c" }, 0, -16, 3, 42, 32, 4, 1.2);
        for (const x of [-7, 7]) mould.box({ kind: "clay", colour: "#6e3228" }, x, -16, 6, 1, 30, 1.2, 0.3);
        mould.box(board, 0, -32, 4, 45, 4, 9, 1.2);
        mould.lathe(clay("#d9c9a4"), -9, -34, 9, eased([[0, 0], [4, 0], [4, 5], [0, 5]], 1), 12);
        mould.box({ kind: "cloth", colour: "#b9534a" }, 13, -53, 3.4, 11, 26, 1.6, 0.8);
    } else {
        for (const x of [-10.5, 0, 10.5]) mould.box({ kind: "clay", colour: "#553526" }, x, -30, 2.6, 1.1, 58, 0.9, 0.3);
        mould.slab(fire(0.45), [round(-45, 9)], 3, 1.2, 0.5);
        mould.tube(twig, ringed(0, -45, 4, 9.6), 1.8, 7);
        for (const way of [0, 1]) mould.box(twig, 0, -45, 4, way ? 1.8 : 18, way ? 18 : 1.8, 1.4, 0.5);
        for (const y of [-20, -60]) mould.box({ kind: "metal", colour: "#4b4148" }, -7, y, 3, 26, 3, 1.4, 0.6);
        mould.ball(brass, 14, -26, 5.4, 2.7);
    }
    mould.tube({ kind: "metal", colour: "#4b4148" }, [[33, -62, 0], [34, -64, 9], [34, -60, 14]], 1.2, 6);
    lantern(mould, 34, -48, 14, 1, true);
}));
export const elfWindow = (variant: number): Mould => model(`elf window${variant % 4}`, (mould) => facade(mould, 0, 0, 0, () => {
    const kind = variant % 4;
    const [wide, high] = of([[14, 14], [11, 17], [16, 11], [9, 9]] as const, kind);
    mould.slab(fire(0.42), [round(0, wide, high)], 0, 2, 0.4);
    mould.tube(twig, ringed(0, 0, 2.4, wide + 1.4, high + 1.4), 3.1, 8);
    mould.box(twig, 0, 0, 2, 2, high * 2, 1.6, 0.5);
    if (kind !== 3) mould.box(twig, 0, -high * 0.1, 2, wide * 2, 2, 1.6, 0.5);
    if (kind === 1) for (const side of [-1, 1]) mould.within(placed(moved(side * (wide + 9), 0, 3), spun(side * 0.5, 1)), () => { mould.box({ kind: "painted", colour: "#3f7f86" }, 0, 0, 0, 12, 32, 2.4, 1); mould.ball(fire(0.2), 0, -4, 2.4, 2.4, 3, 1); });
    if (kind === 0 || kind === 2) {
        mould.box(board, 0, high + 4, 0, wide * 2 + 10, 5, 11, 1.4);
        for (let head = 0; head < 9; head++) mould.blob({ kind: "foliage", colour: head % 3 ? "#5f9058" : of(["#e8a0a8", "#e9d08a"], head) }, (head - 4) * wide * 0.27, high + 0.6, 7 + 2 * luck(head, variant), 3.6, 3.4, 3, 0.3, head, 1.6, 8);
    }
    if (kind === 2) mould.within(placed(moved(0, -high - 1, 4), spun(-0.7, 0)), () => mould.blob({ kind: "foliage", colour: "#4b7f52" }, 0, 0, 0, wide + 8, 9, 3, 0.2, variant, 1.6, 18));
}));

export const bracket = (variant: number): Mould => model(`elf bracket${variant % 3}`, (mould) => {
    const [rim, band, heart] = of([["#dcc7a0", "#a9764a", "#6d4a3a"], ["#e0d2b4", "#b98a55", "#7d5a44"], ["#cdbb9c", "#8f6a52", "#5c4440"]] as const, variant);
    const bands = [heart, band, heart, band, rim].map(colourOf);
    mould.wear({ kind: "clay", colour: "#ffffff" });
    const rings: readonly Flat[] = [[0, 9], [9, 8.6], [17, 7.4], [24, 5.2], [29, 2], [30, -0.6], [27, -2.6], [10, -5], [0, -5]];
    mould.weave(40, rings.length, (column, row) => {
        const turn = (column / 40) * whole;
        const [out, up] = rings[row];
        const wave = 1 + 0.07 * Math.sin(turn * 5 + variant) + 0.05 * Math.sin(turn * 9);
        const [before, after] = [rings[Math.max(0, row - 1)], rings[Math.min(rings.length - 1, row + 1)]];
        mould.dye(row > 5 ? colourOf(rim) : toned(bands, out / 31));
        mould.corner(Math.cos(turn) * out * wave, Math.sin(turn) * out * wave * 0.86, up + (out / 30) ** 2 * 2.4 * Math.sin(turn * 3 + variant), Math.cos(turn) * (before[1] - after[1]), Math.sin(turn) * (before[1] - after[1]), after[0] - before[0]);
    }, true);
});

export const ropeWalk = (mould: Mould, from: Vec, to: Vec, { sag = 26, wide = 15, seed = 1 }: { sag?: number; wide?: number; seed?: number } = {}): void => {
    const [alongX, alongY] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(alongX, alongY);
    const [asideX, asideY] = [-alongY / long, alongX / long];
    const at = (share: number, out: number, up: number, drop = sag): Vec => [from[0] + alongX * share + asideX * out, from[1] + alongY * share + asideY * out, from[2] + (to[2] - from[2]) * share - 4 * drop * share * (1 - share) + up];
    const planks = Math.round(long / 10);
    for (let step = 1; step < planks; step++) {
        const share = step / planks;
        mould.within(placed(moved(...at(share, 0, 0)), spun(Math.atan2(alongY, alongX) + 0.1 * (luck(seed, step) - 0.5)), spun(0.1 * (luck(seed + 3, step) - 0.5), 1)), () => mould.box({ kind: "wood", colour: of(["#a07a56", "#8b6747", "#b48c63", "#7c5b42"], step * 3 + (step >> 2)), along: 2 }, 0, 0, -1.4, 7.6, wide * 2 + 3 * luck(seed + 5, step), 2.8, 0.9));
    }
    const rope: Skin = { kind: "cotton", colour: "#c4ab80" };
    for (const side of [-1, 1]) {
        const line = (up: number, drop: number) => Array.from({ length: 19 }, (_, step) => at(step / 18, side * wide, up, drop));
        mould.tube(rope, line(23, sag * 0.86), 1.7, 6);
        mould.tube(rope, line(0, sag), 1.5, 6);
        for (let tie = 1; tie < planks; tie += 2) mould.tube(rope, [at(tie / planks, side * wide, 0), at(tie / planks, side * wide, 23, sag * 0.86)], 0.9, 5);
        for (const end of [0, 1]) mould.tube(twig, [at(end, side * wide, -8), at(end, side * (wide + 1), 32)], 3.2, 8);
    }
};

export const woodCap = (variant: number, lit = false): Mould => model(`elf cap${variant % 5}${lit}`, (mould) => {
    const kind = variant % 5;
    const skin: Skin = lit ? { kind: "glow", colour: "#49ab9a", glow: 0.06 } : { kind: "clay", colour: "#ffffff", tint: 1 };
    const stem: Skin = lit ? { kind: "glow", colour: "#8fb9ad", glow: 0.02 } : clay("#cdbfa4");
    const one = (x: number, y: number, high: number, reach: number, shape: number, lean: number): void => mould.within(placed(moved(x, y), spun(kind * 1.3 + x), spun(lean, 1)), () => {
        mould.lathe(stem, 0, 0, -2, eased([[0, 0], [reach * 0.3, 0], [reach * 0.17, high * 0.5], [reach * 0.2, high], [0, high]], [0, 1, 4, 0, 0]), 10);
        mould.lathe(skin, 0, 0, high - 2, of<ReturnType<typeof eased>>([
            eased([[0, -1], [reach * 0.8, -2], [reach, 0], [reach * 0.72, reach * 0.62], [0, reach * 0.8]], [0, 1, 1.4, reach * 0.3, 0]),
            eased([[0, 1], [reach * 0.7, -reach * 0.8], [reach * 0.78, -reach * 0.8], [reach * 0.42, reach * 0.5], [0, reach * 0.9]], [0, 0.4, 0.4, reach * 0.4, 0]),
            eased([[0, -1], [reach * 0.9, 2], [reach * 1.14, 4], [reach * 0.6, reach * 0.34], [0, reach * 0.3]], [0, 1, 1.2, 3, 0]),
        ], shape), 20);
    });
    if (kind < 3) return one(0, 0, [24, 30, 20][kind], [12, 10, 12][kind], kind, 0.1);
    for (const [step, [x, y]] of ([[0, 0], [11, 5], [-10, 6], [3, 11], [-4, -8]] as const).slice(0, kind === 3 ? 3 : 5).entries()) one(x, y, 26 - step * 4, 9.6 - step * 1.1, (kind + step) % 3, 0.24 * (luck(kind, step) - 0.5));
});
export const cushion = (variant: number): Mould => model(`elf cushion${variant % 5}`, (mould) => mould.blob({ kind: "foliage", colour: "#ffffff", tint: 1 }, 0, 0, -2, 21, 17, [11, 14, 9, 12, 10][variant % 5], 0.2, (variant % 5) * 3.7, 2.4, 24));

const greens = ["#5f9a40", "#8ba53c", "#3f8b68"] as const;
const frogBody = (mould: Mould, tone: number): void => {
    const [skin, dark] = [clay(of(greens, tone)), clay(of(["#3f7434", "#667e2e", "#2c6653"], tone))];
    const toes = (x: number, y: number, side: number): Lump[] => [-0.5, 0, 0.5].map((way) => bone([x, y, 2.4], [x + 9 * Math.cos(way), y + side * 2 + 9 * Math.sin(way), 1.6], 2, 1.7, 1.4));
    sculpt(mould, skin, 1.6, [
        egg(-1, 0, 19, 13, 14.5, 18), egg(1, 0, 40, 12.5, 16.5, 9.6, 6),
        ...both((side) => [egg(0.4, side * 8.6, 48.4, 5.6, 5.8, 5.6, 2), egg(-2, side * 13.6, 8.6, 12.4, 6.6, 8, 3), bone([7, side * 16.4, 4], [13, side * 17.6, 3], 3.8, 3, 2), ...toes(14, side * 17.8, side)]),
    ], [
        { skin: clay("#dcd9a2"), lumps: [egg(11, 0, 20, 8.4, 11, 17, 0), egg(12, 0, 33.6, 6, 13, 3.4, 0)] },
        { skin: dark, lumps: [egg(-8, 7, 41, 5, 4, 5, 0), egg(-7, -8, 38, 4, 4, 6, 0), egg(-13, 2, 27, 4, 5, 5, 0), egg(-12, -7, 18, 4, 4, 4, 0), ...both((side) => [egg(-4, side * 20, 11, 4, 4, 3.4, 0)])] },
    ]);
    for (const side of [-1, 1]) {
        mould.ball(gloss("#e9c65a"), 3.6, side * 9.4, 49.4, 3.4, 4, 4);
        mould.ball(gloss("#2b2328"), 5.6, side * 9.9, 49.6, 1.7, 2.4, 2.1);
    }
};
const arms = (mould: Mould, tone: number, hands: readonly [Vec, Vec]): void => {
    for (const [place, hand] of hands.entries()) {
        const side = place ? 1 : -1;
        mould.tube(clay(of(greens, tone)), curve([2, side * 12, 29], [8, side * 21, 20], hand, 6), (share) => 3.9 - 1.1 * share, 9);
        mould.ball(clay(of(greens, tone)), ...hand, 3.6, 3.6, 3.2);
    }
};
const held = (mould: Mould, spot: Vec, frame: number, axis: 0 | 1 | 2, shape: () => void): void => mould.within(placed(moved(...spot), spun(frame, axis)), shape);
const nut = clay("#a8713f");
const walnut = (mould: Mould, wide: number, high: number): void => {
    mould.blob(nut, 0, 0, 0, wide * 0.5, wide, high, 0.16, 5, 3.4, 26);
    for (const up of [-0.45, 0.42]) mould.blob(nut, 1, 0, high * up, wide * 0.5, wide * (up < 0 ? 1.12 : 0.92), high * 0.56, 0.16, 7, 3.4, 22);
    mould.lathe(clay("#3f2a22"), wide * 0.5, 0, 0, eased([[0, -0.6], [wide * 0.24, -0.6], [wide * 0.24, 1], [0, 1]], 0.3), 14);
};
const bow = (mould: Mould, from: Vec, to: Vec): void => {
    mould.tube({ kind: "wood", colour: "#c9a06a" }, [from, [(from[0] + to[0]) / 2 + 3, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + 2], to], 0.9, 6);
    mould.tube(clay("#efe6cd"), [from, to], 0.5, 4);
};
export const frogPlayer = (kind: number, up: number): Mould => model(`elf frog${kind % 6} ${up.toFixed(2)}`, (mould) => {
    const tone = kind * 2 + (kind > 2 ? 1 : 0);
    frogBody(mould, tone);
    if (up) mould.ball(clay("#ebe6b8"), 13, 0, 31, 6 + 3.4 * up, 7 + 5 * up, 6 + 4 * up);
    const mouth: Vec = [14 + up * 2, 0, 37];
    if (kind === 0) {
        arms(mould, tone, [[27, -5, 37], [22, 5, 35]]);
        mould.tube(clay("#7fa05a"), [mouth, [26, 0, 38], [40, 0, 43 + up * 5]], (share) => 1.6 + share * 1.4, 9);
        held(mould, [38, 0, 42 + up * 5], Math.PI / 2 - 0.4 - up * 0.2, 1, () => {
            mould.lathe(clay("#cdb4ea"), 0, 0, 0, eased([[0, 0], [3.4, 0], [6, 9], [15, 18], [13, 18.6], [4, 8], [0, 7]], [0, 1, 6, 0.8, 0.6, 3, 0]), 22);
            for (let petal = 0; petal < 5; petal++) mould.ball(clay("#dccaf2"), Math.cos((petal / 5) * whole) * 13.6, Math.sin((petal / 5) * whole) * 13.6, 18, 4.4, 4.4, 1.2);
        });
    } else if (kind === 1) {
        arms(mould, tone, [[20, -13, 47], [27, 6, 24 + up * 3]]);
        held(mould, [20, -6, 22], 0.16, 0, () => {
            walnut(mould, 13, 19);
            mould.box({ kind: "wood", colour: "#6b4630", along: 2 }, 6, 0, 17, 4, 4, 38, 1.2);
            mould.ball(clay("#6b4630"), 6, 0, 57, 3.4, 3.4, 4);
            for (const y of [-1.3, 1.3]) mould.tube(clay("#efe6cd"), [[9.4, y, -10], [8.6, y, 52]], 0.5, 4);
        });
        bow(mould, [29, -16 + up * 9, 25], [29, 20 + up * 9, 22]);
    } else if (kind === 2) {
        for (const [y, reach] of [[-10, 11], [12, 9]] as const) {
            mould.lathe(clay("#7b5a3a"), 25, y, 0, eased([[0, 0], [reach * 0.6, 0], [reach, 9], [reach, 13], [0, 13]], [0, 3, 3, 0.8, 0]), 22);
            mould.lathe(clay("#eadfc2"), 25, y, 12.6, eased([[0, 0], [reach * 0.93, 0], [reach * 0.93, 1.8], [0, 1.8]], 0.6), 22);
            for (let knot = 0; knot < 10; knot++) mould.ball(clay("#94703f"), 25 + Math.cos((knot / 10) * whole) * reach, y + Math.sin((knot / 10) * whole) * reach, 8.4, 2, 2, 2.6);
        }
        const [left, right]: [Vec, Vec] = [[17, -12, 26 + up * 11], [17, 13, 34 - up * 10]];
        arms(mould, tone, [left, right]);
        for (const [hand, y] of [[left, -9], [right, 11]] as const) { mould.tube({ kind: "wood", colour: "#d8b27c" }, [[hand[0] - 3, hand[1], hand[2] + 3], [27, y, hand[2] - 10]], 1.1, 6); mould.ball(clay("#efe6cd"), 27, y, hand[2] - 10, 2.2); }
    } else if (kind === 3) {
        arms(mould, tone, [[18, -11, 33], [18, 11, 33]]);
        for (let pipe = 0; pipe < 7; pipe++) mould.lathe({ kind: "wood", colour: of(["#c7c07a", "#aeb468"], pipe) }, 18 + up, (pipe - 3) * 3.7, 38 - 24 + pipe * 2, eased([[0, 0], [1.9, 0], [1.9, 25 - pipe * 2], [0, 25 - pipe * 2]], 0.4), 9);
        mould.box({ kind: "cloth", colour: "#b9534a" }, 18 + up, 0, 27, 5, 27, 3, 1);
    } else if (kind === 4) {
        arms(mould, tone, [[27, -19, 36], [24, 9 + up * 7, 41]]);
        held(mould, [16, -5, 35], 0.3, 0, () => mould.within(spun(-0.7), () => {
            mould.within(spun(Math.PI / 2, 0), () => walnut(mould, 8, 11));
            mould.box({ kind: "wood", colour: "#6b4630" }, 2, -20, -1, 3, 20, 3, 1);
        }));
        bow(mould, [17, 16 + up * 8, 47], [25, -14 + up * 8, 41]);
    } else {
        arms(mould, tone, [[20, -8, 25], [19, 15, 30]]);
        const coil = Array.from({ length: 40 }, (_, step): Vec => { const share = step / 39; const turn = 1.2 - share * 13; const out = 2 + 13 * share; return [22 - 5 * share, 8 + Math.cos(turn) * out, 30 + Math.sin(turn) * out]; });
        mould.tube(clay("#d9ad78"), coil, (share) => 1.4 + 5.2 * share, 12);
        mould.tube(clay("#a8693f"), coil.map(([x, y, z], step): Vec => [x + 1.2 + step * 0.14, y, z]), (share) => 0.6 + 2.4 * share, 8);
        held(mould, [15, 21, 42], -0.5, 0, () => mould.lathe(clay("#ecd2a4"), 0, 0, 0, eased([[0, 0], [6, 0], [8, 10], [15 + up * 1.4, 19], [13, 19.6], [5, 9], [0, 8]], [0, 1, 5, 0.8, 0.6, 3, 0]), 22));
        mould.tube(clay("#8a6a4a"), curve(mouth, [22, -4, 34], [22, 6, 30], 6), 1.6, 7);
    }
});

export const postBeetle = (step: number): Mould => model(`elf beetle${step % 4}`, (mould) => {
    const [shell, dark]: Skin[] = [gloss("#2f7f78"), clay("#33303a")];
    mould.ball(shell, -7, 0, 9, 19.6, 14.4, 11);
    mould.tube(clay("#174343"), Array.from({ length: 13 }, (_, step): Vec => { const turn = 0.5 + step * 0.17; return [-7 + Math.cos(turn) * 19.8, 0, 9 + Math.sin(turn) * 11.2]; }), 0.8, 5);
    for (const [x, y] of [[2, 7], [-12, 7.6]] as const) for (const side of [-1, 1]) mould.ball(gloss("#e0a94a"), x, side * y, 9 + 11 * Math.sqrt(1 - ((x + 7) / 19.6) ** 2 - (y / 14.4) ** 2), 3, 2.7, 0.9);
    mould.ball(gloss("#256a68"), 14, 0, 9, 7.6, 11, 7.4);
    mould.ball(dark, 23, 0, 8, 6.4, 7.6, 6);
    for (const side of [-1, 1]) {
        mould.ball(gloss("#f0e2b0"), 27, side * 4, 10.4, 2.1);
        mould.ball(gloss("#2b2328"), 28.6, side * 4.2, 10.8, 1.1);
        mould.tube(dark, curve([27, side * 3, 11], [35, side * 6, 19], [42, side * 11, 15], 6), 0.9, 5);
        mould.ball(dark, 42, side * 11, 15, 1.8);
        for (const [pair, x] of [12, -3, -17].entries()) {
            const swing = 5 * Math.sin((step / 4) * whole + pair * Math.PI + (side > 0 ? Math.PI : 0));
            mould.tube(dark, [[x, side * 8, 6], [x + swing * 0.6 + (1 - pair) * 3, side * 18, 11], [x + swing + (1 - pair) * 6, side * 23, 0]], (share) => 2 - 0.8 * share, 6);
        }
    }
    mould.within(placed(moved(21, 0, 13), spun(-0.12, 1)), () => {
        mould.lathe({ kind: "cloth", colour: "#34568f" }, 0, 0, 0, eased([[0, 0], [6.6, 0], [6.4, 3], [8.6, 7], [0, 8.6]], [0, 0.6, 0.6, 1.6, 0]), 20);
        mould.lathe({ kind: "cloth", colour: "#c8524a" }, 0, 0, 0.4, eased([[0, 0], [7, 0], [6.9, 2.2], [0, 2.2]], 0.4), 20);
        mould.ball(clay("#26283a"), 5.4, 0, 0.8, 5.4, 6, 1.1);
        mould.ball(brass, 7.4, 0, 4.6, 1.2, 2, 2);
    });
    mould.tube(clay("#8a5a34"), [[6, -10, 11], [3, -5, 18.6], [-1, 4, 19.4], [-6, 13, 14]], 1.3, 6);
    mould.within(placed(moved(-8, 17, 12), spun(0.24, 0)), () => {
        for (const [x, z, tint] of [[-4, 8.6, "#f0e6cf"], [3, 9.6, "#e4c9a6"], [0, 11, "#dfe4e2"]] as const) mould.within(placed(moved(x, 6.4 - z * 0.66, z), spun(x * 0.05, 1)), () => mould.box(clay(tint), 0, 0, 0, 11, 1.4, 8, 0.4));
        mould.box(clay("#a86c3c"), 0, 0, 0, 20, 7.6, 13, 2.4);
        mould.box(clay("#8a5630"), 0, 2.6, 6, 21, 4.6, 7.6, 1.8);
        mould.ball(brass, 0, 5.2, 7.4, 1.6);
    });
});

export const snailLamp = (mould: Mould): void => {
    mould.tube({ kind: "metal", colour: "#4b4148" }, curve([-10, 0, 66], [-6, 0, 104], [22, 0, 92], 10), 2, 7);
    mould.lathe({ kind: "metal", colour: "#4b4148" }, -10, 0, 60, eased([[0, 0], [8, 0], [3, 6], [0, 6]], 1), 14);
    lantern(mould, 22, 0, 80, 1.9);
};
export const clothesPeg = (mould: Mould, x: number, y: number, high: number): void => {
    mould.tube(twig, [[x, y, -2], [x + 1.4, y, high * 0.5], [x - 0.6, y, high]], 2.2, 7);
    mould.tube(twig, [[x, y, high * 0.72], [x + 7, y, high * 0.95]], 1.4, 6);
};
export const hangLights = (mould: Mould, from: Vec, to: Vec, count: number, sag: number): void => {
    pendant(mould, twig, from, to, sag, 0.9);
    for (let step = 1; step <= count; step++) {
        const share = step / (count + 1);
        const [x, y, z] = blend(from, to, share);
        lantern(mould, x, y, z - 4 * sag * share * (1 - share) - 10, 1.15);
    }
};
export const trunkLog = (mould: Mould, from: Vec, to: Vec, reach: number, seed: number): void => {
    const toneAt = barkOf({ reach: 30, high: 1, seed, roots: [] });
    const spot = (share: number): Vec => {
        const [x, y, z] = blend(from, to, share);
        return [x, y, z + 2.4 * Math.sin(share * 9 + seed)];
    };
    gnarled(mould, Array.from({ length: 26 }, (_, step) => spot(step / 25)), (share) => reach * (1 + 0.05 * Math.sin(share * 23 + seed) + 0.07 * smooth(0.12, 0, share)), (share, up) => toneAt(share * 7 + up, 30 - 36 * up, Math.sin(up * 9 + share * 5)), 26);
    const turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
    for (const [end, way] of [[0, -1], [1, 1]] as const) mould.within(placed(moved(...spot(end)), spun(turn), spun((way * Math.PI) / 2, 1)), () => {
        for (const [ring, tone] of ["#5b4739", "#c79a66", "#a97b4e", "#d2a873", "#a97b4e", "#c79a66"].entries()) mould.lathe({ kind: "clay", colour: tone }, 0, 0, -3 + ring * 0.5, eased([[0, 0], [reach * (1.02 - ring * 0.17), 0], [reach * (1 - ring * 0.17), 3], [0, 3]], 0.4), 30);
    });
};
export const wayTo = (spots: readonly Vec[]): ((share: number) => Vec) => (share) => {
    const at = clamp(share, 0, 0.9999) * (spots.length - 1);
    const [from, to] = [spots[Math.floor(at)], spots[Math.floor(at) + 1]];
    return blend(from, to, at % 1);
};
