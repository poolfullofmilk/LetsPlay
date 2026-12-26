import { below, bone, both, clay, egg, eyes, limb, sculpt, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { person } from "./Folk.ts";
import { curve, model, skirt, windowed } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { formed, luck, skin, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const white: Skin = { kind: "cotton", colour: "#ffffff", tint: 1 };
const fresh = skin("cotton", "#e8eef8");
const lit: Skin = { kind: "glow", colour: "#ffb044", glow: 0.42 };
const dark = skin("metal", "#3f3a40");
const logs = ["#8d5f40", "#7b5036", "#9a6a47"] as const;
const heap = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number): void => mould.blob(fresh, x, y, z, wide, deep, high, 0.26, seed, 1.9, 20);
const blanket = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number): void =>
    formed(mould, "cotton", 7 + Math.ceil(deep / 4), 9 + Math.ceil(wide / 5), (along, down) => {
        const [aside, far] = [along * 2 - 1, down * 2 - 1];
        const edge = ((1 - aside ** 6) * (1 - Math.abs(far) ** (wide / 7))) ** 0.55;
        const wavy = 1 + 0.13 * lumps(down * wide * 0.09, Math.sign(aside) * 3, seed) * aside ** 4;
        return [x + (far * wide) / 2, y + (aside * wavy * deep) / 2, z - 1.4 + (high + 1.4 + high * 0.8 * lumps(along * deep * 0.07, down * wide * 0.06, seed)) * edge];
    }, (along, down) => { const tone = 0.9 + 0.08 * lumps(along * 3, down * 5, seed); return [tone - 0.03, tone, Math.min(1, tone + 0.04)]; }, false);
const across = (mould: Mould, x: number, y: number, z: number, turn: number, axis: 0 | 1 | 2, shape: () => void): void => mould.within(placed(moved(x, y, z), spun(turn, axis)), shape);

const spruces = [[112, 20, 12, 8], [88, 23, -22, 6], [128, 18, 32, 9], [68, 22, 9, 5], [102, 19, -36, 8], [50, 18, -5, 4], [94, 26, 5, 7]] as const;
export const bentSpruce = (variant: number): Mould =>
    model(`lapland spruce ${variant % spruces.length}`, (mould) => {
        const kind = variant % spruces.length;
        const [up, broad, bend, tiers] = spruces[kind];
        const spot = (share: number): Vec => [bend * share ** 2.8, 2 * Math.sin(share * 5 + kind), up * share - Math.abs(bend) * 0.5 * share ** 6];
        mould.tube({ kind: "wood", colour: "#6a5244", along: 2 }, [spot(-0.04), spot(0.3), spot(0.6), spot(0.94)], (share) => 4 - 3 * share, 7);
        for (let tier = 0; tier < tiers; tier++) {
            const share = tier / (tiers - 1);
            const [x, y, z] = spot(0.08 + 0.85 * share);
            const reach = broad * (1 - 0.74 * share ** 0.9) * (0.84 + 0.32 * luck(kind + 3, tier));
            mould.within(moved(x, y, 0), () => skirt(mould, { kind: "foliage", colour: "#ffffff", tint: 2 }, z - 3, z + 13, reach * 1.1, 1.5, 9 - Math.floor(share * 4), kind * 13 + tier, 0.6));
            mould.blob(white, x + reach * 0.14 * Math.sin(tier * 2.4), y - 1, z + 8, reach * 0.96, reach * 0.92, 5.4 + reach * 0.3, 0.34, kind * 7 + tier, 2.2, 16);
        }
        mould.blob(white, ...spot(1), 3.4, 3.4, 5, 0.2, kind, 1.6, 9);
    });

export const logSauna = (): Mould =>
    model("lapland sauna", (mould) => {
        const [half, front, eave, peak] = [38, 34, 33, 34];
        const fall = peak / half;
        mould.box(skin("wood", "#5f4030"), 0, -1, 0, half * 2 - 3, front * 2 - 4, eave, 1);
        across(mould, 0, front - 3, 0, -Math.PI / 2, 0, () => mould.slab(skin("wood", "#5f4030"), [[[-half, -eave + 2], [half, -eave + 2], [0, -eave - peak]]], -front * 2 + 8, front * 2 - 8, 1));
        for (let row = 0; row < 11; row++) {
            const z = 3 + row * 6;
            const reach = z < eave ? half + 6 : (eave + peak - z) / fall - 1;
            if (reach > 5) mould.tube({ kind: "wood", colour: logs[row % 3], along: 0 }, [[-reach, front - 2, z], [0, front - 2, z], [reach, front - 2, z]], 3.5, 9);
            if (z < eave) for (const side of sides) mould.tube({ kind: "wood", colour: logs[(row + 1) % 3], along: 1 }, [[side * half, -front, z + 3], [side * half, 0, z + 3], [side * half, front + 4, z + 3]], 3.5, 9);
        }
        formed(mould, "cotton", 26, 46, (along, down) => {
            const [aside, x] = [Math.abs(along * 2 - 1), (down * 2 - 1) * (half + 15)];
            const edge = ((1 - aside ** 9) * (1 - Math.abs(down * 2 - 1) ** 15)) ** 0.6;
            return [x, (along - 0.5) * (front * 2 + 15) - 2 + 4 * lumps(down * 11, 1.5, 7) * aside ** 6 * Math.sign(along - 0.5), eave + peak + 5 - fall * (Math.hypot(x, 8) - 8) + (12 + 8 * lumps(along * 5, down * 7, 6)) * edge - 5 * (1 - edge)];
        }, (along, down) => { const tone = 0.9 + 0.08 * lumps(along * 5, down * 7, 2) - 0.03 * Math.abs(down * 2 - 1); return [tone - 0.03, tone, Math.min(1, tone + 0.04)]; }, false);
        for (const side of sides) mould.within(placed(moved(0, front + 5, eave + peak + 1), sized(side, 1, 1), spun(Math.atan(fall), 1)), () => mould.box({ kind: "wood", colour: "#a8774e", along: 0 }, 33, 0, -5, 72, 3.4, 6, 1.2));
        for (let drip = 0; drip < 13; drip++) { const x = drip * 7.4 - 44.4; if (Math.abs(x) > 8 && luck(drip, 5) > 0.42) mould.tube(skin("glass", "#cfe6f2"), [[x, front + 6, eave + peak + 1 - Math.abs(x) * fall], [x, front + 6, eave + peak - 4 - 9 * luck(drip, 2) - Math.abs(x) * fall]], (share) => 1.5 * (1.1 - share), 6); }
        mould.box(skin("stone", "#8a8d96"), 20, -14, eave + 6, 15, 14, 48, 2);
        mould.box(skin("stone", "#747883"), 20, -14, eave + 52, 19, 18, 4, 1.2);
        heap(mould, 20, -14, eave + 57, 9, 8, 3.4, 2);
        mould.box(skin("wood", "#c69a66"), 11, front + 1.6, 0, 22, 4, 33, 1.2);
        mould.box(lit, 11, front + 3, 1, 16, 3, 29, 0.8);
        across(mould, 19, front + 4, 0, 1.05, 2, () => { mould.box(skin("wood", "#b1583f"), -8, 0, 1, 16, 2.4, 29, 0.8); for (const z of [7, 22]) mould.box(dark, -8, 1.4, z, 14, 1.4, 1.8, 0.4); });
        windowed(mould, -17, front + 2.6, 14, 15, 13, true, "#ead9b6");
        heap(mould, -17, front + 4, 11.8, 11, 3, 2.4, 4);
        across(mould, 0, front + 1.8, eave + 13, -Math.PI / 2, 0, () => mould.lathe(lit, 0, 0, 0, eased([[0, 0], [4.6, 0], [4.6, 1.6], [0, 1.6]], 0.4), 18));
        for (const [y, z] of [[front + 8, 3.4], [front + 16, 0]]) mould.box({ kind: "wood", colour: "#b98a5c", along: 0 }, 11, y, z, 32, 8, 4, 1.2);
        mould.box({ kind: "wood", colour: "#a97a50", along: 0 }, -22, front + 10, 8, 28, 8, 2.6, 1);
        for (const x of [-33, -11]) mould.box(skin("wood", "#7b5036"), x, front + 10, 0, 3, 7, 8.4, 0.8);
        mould.lathe(skin("wood", "#d2a56d"), -27, front + 10, 10.4, eased([[0, 0], [4, 0], [5, 7], [4.2, 7], [3.6, 2], [0, 2]], 0.4), 14);
        mould.tube(skin("wood", "#d2a56d"), [[30, front + 3, 28], [30.6, front + 3.4, 15]], 0.9, 6);
        mould.lathe(skin("metal", "#c98352"), 30.8, front + 4, 9, eased([[0, 0], [3.4, 0], [4, 5], [0, 5]], 0.8), 14);
        for (const [x, y, wide, seed] of [[-44, 26, 13, 3], [42, 30, 12, 5], [-6, 38, 8, 7]]) heap(mould, x, y, 0, wide, 9, 6, seed);
    });

export const plungeHole = (): Mould =>
    model("lapland plunge", (mould) => {
        const oval = (wide: number, high: number, power: number): Flat[] => Array.from({ length: 40 }, (_, step): Flat => { const [x, y] = [Math.cos((step / 40) * whole), Math.sin((step / 40) * whole)]; const far = (Math.abs(x) ** power + Math.abs(y) ** power) ** (-1 / power); return [x * far * wide, y * far * high]; });
        mould.slab(skin("glass", "#c3dcee"), [oval(50, 37, 2.4)], -5, 8, 1.6);
        const rim = oval(53, 40, 2.4);
        mould.tube(fresh, [...rim, rim[0]].map(([x, y], place): Vec => [x, y, 1 + lumps(place / 4, 3, 1) * 3 * Math.sin((place / 40) * Math.PI)]), (share) => 7 + 7 * lumps(share * 9, 2, 5) * Math.sin(share * Math.PI), 12);
        mould.slab(skin("enamel", "#123a55"), [oval(27, 17, 5)], 0, 3.6, 0.4);
        for (const [x, y, wide, high] of [[0, -19, 64, 5], [0, 19, 64, 5], [-29.5, 0, 5, 34], [29.5, 0, 5, 34]]) mould.box({ kind: "wood", colour: wide > high ? "#c19462" : "#a97c50", along: wide > high ? 0 : 1 }, x, y, 2.4, wide, high, 4, 1.2);
        for (const x of [6, 17]) mould.tube(skin("metal", "#c3ccd4"), [[x, -10, 3], [x, -14, 15], [x, -21, 17], [x, -26, 14], [x, -27, 5]], 1.3, 8);
        for (const [y, z] of [[-11.4, 6], [-13, 10.4]]) mould.box(skin("wood", "#d2a56d"), 11.5, y, z, 12, 3, 1.6, 0.5);
    });

export const mailSledge = (): Mould =>
    model("lapland sledge", (mould) => {
        for (const side of sides) {
            mould.tube({ kind: "wood", colour: "#9a6a47", along: 0 }, [[-46, side * 17, 3], [0, side * 17, 1.4], [38, side * 17, 3], [52, side * 17, 13], [50, side * 17, 25]], 2.5, 9);
            for (const x of [-34, -4, 26]) mould.post(skin("wood", "#7b5036"), x, side * 16, 3, 2, 12, 0.6);
            mould.tube({ kind: "wood", colour: "#8d5f40", along: 0 }, [[-44, side * 19, 27], [36, side * 19, 26], [50, side * 17, 25]], 1.8, 8);
            for (const x of [-44, -18, 10, 34]) mould.post(skin("wood", "#8d5f40"), x, side * 19, 15, 1.4, 12, 0.4);
        }
        for (let board = 0; board < 6; board++) mould.box({ kind: "wood", colour: board % 2 ? "#b98a5c" : "#c99c6b", along: 0 }, -4, board * 6.6 - 16.5, 14, 80, 6, 3, 0.9);
        for (const [row, [y, z]] of ([[-12, 21], [-3, 21], [6, 21], [14, 21], [-8, 28], [1, 28.4], [10, 28], [-3, 35], [6, 35]] as const).entries()) {
            const [from, to] = [-43 + 3 * luck(row, 1), -9 + 4 * luck(row, 2)];
            mould.tube({ kind: "wood", colour: ["#8a6748", "#9b7754", "#7d5c41"][row % 3], along: 0 }, [[from, y, z], [(from + to) / 2, y + 0.6, z], [to, y, z]], 4.5, 10);
            mould.tube(skin("wood", "#e6c697"), [[to - 0.4, y, z], [to + 0.9, y, z]], 3.7, 10);
        }
        for (const [stripe, colour] of ["#c8402f", "#2f5fa0", "#e8bd4a"].entries()) mould.tube(skin("cloth", colour), [[stripe * 3.2 - 30, -17.5, 20], [stripe * 3.2 - 30, -10, 33.4], [stripe * 3.2 - 30, 1.5, 40.4], [stripe * 3.2 - 30, 12.4, 33.4], [stripe * 3.2 - 30, 19.5, 20]], 1.7, 8);
        for (const [x, y, wide, high, tone] of [[7, -5, 13, 15, "#c4ad85"], [24, 6, 12, 14, "#8b9eab"], [24, -11, 9, 11, "#b59a70"]] as const) {
            mould.blob(skin("cloth", tone), x, y, 16 + high * 0.8, wide, wide * 0.88, high, 0.16, x, 1.8, 22);
            mould.blob(skin("cloth", tone), x + 1, y - 1, 16 + high * 1.86, wide * 0.36, wide * 0.32, 4.4, 0.3, x + 2, 2.4, 14);
            mould.lathe(skin("cloth", "#efe0bd"), x + 0.6, y - 0.6, 15 + high * 1.68, eased([[0, 0], [wide * 0.3, 0], [wide * 0.3, 1.8], [0, 1.8]], 0.5), 14);
        }
    });

export const reindeer = (looks: number): Mould =>
    model(`lapland reindeer ${looks}`, (mould) => {
        const at = ([x, y, z]: Vec): Vec => [10 + (x - 10) * Math.cos(looks) - y * Math.sin(looks), (x - 10) * Math.sin(looks) + y * Math.cos(looks), z + 4 * Math.abs(looks) * (x > 18 ? -0.6 : 0.2)];
        const [poll, nose] = [at([18.4, 0, 36]), at([27, 0, 31.6])];
        sculpt(mould, clay("#84705f"), 1.5, [
            egg(-1, 0, 24, 13, 6.8, 6.8), egg(8, 0, 24.6, 6.4, 6.4, 7.2), egg(-10, 0, 25, 6.4, 6.6, 6.8),
            ...both((side) => [...limb([[8, side * 3.6, 19], [8.4, side * 3.6, 10], [8.6, side * 3.6, 2]], 2.8, 1.9, 2), ...limb([[-10, side * 3.6, 19], [-12, side * 3.7, 11], [-10.6, side * 3.6, 2]], 3.3, 1.9, 2)]),
            bone([10, 0, 27], at([17, 0, 34]), 5.8, 4.2, 3.5), egg(...poll, 5.2, 4.6, 4.7, 2), bone(at([20.4, 0, 35.2]), nose, 3.6, 2.7, 2), bone([-14, 0, 28], [-18, 0, 28.6], 2.4, 1.8, 1.5),
        ], [{ skin: clay("#ded3c4"), lumps: [bone([12, 0, 24], at([15, 0, 30]), 7, 5.4, 0), egg(-17.6, 0, 26, 4, 5, 5, 0), egg(...at([26, 0, 30]), 3.4, 3.4, 2.6, 0)] }, { skin: clay("#54463e"), lumps: [below(2.8)] }]);
        const antler = clay("#dcc49c");
        for (const side of sides) {
            const stem = curve([17.8, side * 2.2, 39.6], [6, side * 7, 49], [19, side * 11, 62], 7);
            const tine = (from: Vec, onward: Vec) => bone(at(from), at([from[0] + onward[0], from[1] + side * onward[1], from[2] + onward[2]]), 1.3, 1, 0.8);
            sculpt(mould, antler, 1, [...limb(stem.map(at), 1.5, 1.2, 0.8), tine(stem[1], [8, 1, 4]), tine(stem[3], [-5, 1.6, 6]), tine(stem[4], [-4, 3, 7]), tine(stem[5], [6, -1.4, 5])]);
            mould.within(placed(moved(...at([16.4, side * 4.4, 38])), spun(looks), spun(side * -0.3, 0), spun(side * -0.4)), () => mould.ball(clay("#84705f"), 0, side * 2.6, 0, 1.5, 3.8, 2.1));
        }
        mould.within(placed(moved(10, 0, 0), spun(looks), moved(-10, 0, 0)), () => eyes(mould, [18.4, 0, 36], [5.3, 4.7, 4.8], 0.95, 0.24, 1.3));
        mould.ball(clay("#3f3532"), nose[0] + 1.8 * Math.cos(looks), nose[1] + 1.8 * Math.sin(looks), nose[2] + 0.5, 1.5, 1.8, 1.3);
        const hoop = (x: number, reach: number, thick: number, tone: string) => mould.tube(skin("felt", tone), Array.from({ length: 21 }, (_, step): Vec => [x, Math.sin((step / 20) * whole) * reach, 24.6 - Math.cos((step / 20) * whole) * (reach + 0.4)]), thick, 8);
        hoop(11.6, 7.6, 1.7, "#c94f45");
        hoop(-3, 7.6, 1.2, "#33679c");
        hoop(-5, 7.6, 1.2, "#e6b94e");
        hoop(-1, 7.6, 1.2, "#c94f45");
        for (const side of sides) mould.tube(skin("cloth", "#7b5036"), [[11, side * 7.8, 23], [-4, side * 8.6, 22], [-20, side * 9, 19]], 0.8, 6);
    });

const waxed = ["#c9574a", "#d9a640", "#4a7ba6", "#5d8f62", "#d2a56d", "#b7654f"] as const;
export const skiRow = (): Mould =>
    model("lapland skis", (mould) => {
        for (const x of [-48, 48]) { mould.post(skin("wood", "#7b5036"), x, -4, -4, 3, 46, 0.8); heap(mould, x, -4, 42, 5, 4.6, 3, x); }
        mould.tube({ kind: "wood", colour: "#9a6a47", along: 0 }, [[-54, -4, 34], [0, -4, 34], [54, -4, 34]], 2.4, 8);
        for (let pair = 0; pair < 6; pair++) for (const side of sides) across(mould, pair * 15.6 - 39 + side * 3.2, 4 + 2 * luck(pair, 2), -5, 0.14 + 0.04 * luck(pair, 5), 0, () => {
            const long = 60 + 14 * luck(pair, 1);
            mould.box(skin("enamel", waxed[pair]), 0, 0, 0, 4.6, 1.8, long, 0.8);
            mould.tube(skin("enamel", waxed[pair]), [[0, 0, long - 2], [0, 0.8, long + 4], [0, 3.4, long + 9]], (share) => 2.3 - share, 7);
            mould.box(skin("enamel", "#efe6d2"), 0, 0.3, long * 0.72, 4.8, 1.8, 3, 0.5);
            mould.box(dark, 0, 1.6, long * 0.42, 4.6, 2.6, 7, 0.8);
        });
        for (const [x, wide] of [[-26, 30], [22, 34]]) heap(mould, x, 8, -3, wide, 9, 6, x);
    });

export const splitWood = (): Mould =>
    model("lapland split wood", (mould) => {
        for (const x of [-45, 45]) for (const y of [-12, 12]) mould.post(skin("wood", "#7b5036"), x, y, -3, 2.6, 48, 0.8);
        mould.box(skin("wood", "#4f382c"), 0, -4, 0, 84, 16, 37, 1);
        for (let row = 0; row < 5; row++) for (let place = 0; place < 9; place++) {
            const [x, z, turn, reach] = [place * 9.8 - 39.6 + (row % 2) * 4 - 2, 4.6 + row * 7.8, luck(place, row) * 6, 5 + 1.2 * luck(row, place + 3)];
            across(mould, x, 0, z, Math.PI / 2, 0, () => mould.slab(skin("wood", ["#e2be8a", "#d3a872", "#ecd0a2"][(row * 2 + place) % 3]), [[0, 0.7, 1.5, 2.6, 3.7].map((step): Flat => [Math.cos(turn + step) * reach * (step ? 1 : 0.5), Math.sin(turn + step) * reach * (step ? 1 : 0.5)])], -8 - 3 * luck(place, row + 7), 14, 1.2));
        }
        across(mould, 0, 0, 43, 0.16, 0, () => { mould.box({ kind: "wood", colour: "#8d5f40", along: 0 }, 0, -4, 0, 104, 27, 3, 1); blanket(mould, 0, -4, 3, 109, 33, 8.5, 3); });
        for (const [x, y, wide, seed] of [[-40, 14, 14, 1], [34, 16, 18, 2]]) heap(mould, x, y, -1, wide, 8, 5, seed);
    });

export const poleLantern = (lean: number): Mould =>
    model(`lapland lantern ${lean}`, (mould) => {
        mould.tube({ kind: "wood", colour: "#a98f78", along: 2 }, [[0, 0, -4], [lean * 1.6, 0, 26], [0, 0, 50], [lean * 3, 0, 57]], (share) => 2.9 - 1.1 * share, 9);
        mould.tube({ kind: "wood", colour: "#8f7661", along: 0 }, [[0, 0, 47], [lean * 7, 0, 53], [lean * 15, 0, 51]], 1.5, 7);
        mould.within(moved(lean * 13.6, 0, 0), () => {
            mould.tube(dark, [[0, 0, 51], [0, 0, 45]], 0.6, 5);
            mould.lathe(dark, 0, 0, 24, eased([[0, 0], [6.4, 0], [6.4, 2.4], [0, 2.4]], 0.7), 14);
            mould.lathe({ ...lit, glow: 0.9 }, 0, 0, 26, eased([[0, 0], [4.8, 0], [5.4, 6], [4.6, 12], [0, 12]], 1.4), 16);
            for (let bar = 0; bar < 4; bar++) { const turn = bar * 1.5708 + 0.785; mould.tube(dark, [[Math.cos(turn) * 5.8, Math.sin(turn) * 5.8, 26], [Math.cos(turn) * 5.6, Math.sin(turn) * 5.6, 38]], 0.6, 5); }
            mould.lathe(dark, 0, 0, 37.4, eased([[0, 0], [7.4, 0], [2.4, 6], [0, 7]], 0.8), 14);
            heap(mould, 0, 0, 42, 6, 5.6, 2.6, 3);
        });
        heap(mould, 0, 0, 58, 5, 4.4, 2.8, 5);
    });

export const kickSledge = (): Mould =>
    model("lapland kick sledge", (mould) => {
        for (const side of sides) {
            mould.tube(skin("metal", "#a9b3bc"), [[-34, side * 9, 1], [26, side * 9, 1], [38, side * 9, 5], [40, side * 9, 11]], 1.2, 7);
            mould.tube(skin("wood", "#c69a66"), [[-2, side * 9, 1], [-6, side * 9, 22], [-9, side * 9, 38]], 1.6, 8);
            mould.tube(skin("wood", "#c69a66"), [[20, side * 9, 1], [19, side * 9, 17]], 1.5, 8);
        }
        for (let slat = 0; slat < 4; slat++) mould.box(skin("wood", slat % 2 ? "#c9574a" : "#d2685a"), -1 + slat * 6.6, 0, 17, 5.6, 22, 2.4, 0.9);
        mould.tube(skin("wood", "#8d5f40"), [[-9, -13, 38], [-9, 13, 38]], 1.7, 8);
    });

export const layAngler = (toys: Diorama, x: number, y: number, z: number): void => {
    const { loose } = toys;
    toys.put(person({ legs: "sit", arms: "reach", wears: "trousers", shirt: "#b5533f", trousers: "#4f5d75", head: "beanie", hat: "#d9a640", beard: "full", hair: "#d8d2c8", build: 1 }), x, y, { size: 1.5, turn: -0.7, z: z + 9 });
    toys.upright(x - 3, y - 4, z, () => {
        for (let leg = 0; leg < 3; leg++) loose.tube(skin("wood", "#8d5f40"), [[Math.cos(leg * 2.1) * 10, Math.sin(leg * 2.1) * 8, -2], [Math.cos(leg * 2.1) * 5, Math.sin(leg * 2.1) * 4, 11]], 1.6, 7);
        loose.lathe(skin("wood", "#c69a66"), 0, 0, 10, eased([[0, 0], [11, 0], [11, 3], [0, 3]], 1), 20);
    });
    const [holeX, holeY] = [x + 62, y + 22];
    loose.lathe(skin("cotton", "#dfe8f6"), holeX, holeY, z - 3, eased([[0, 2], [10, 3], [14, 7], [19, 4.5], [25, 0]], 3), 30);
    for (let heap = 0; heap < 7; heap++) loose.ball(skin("cotton", heap % 2 ? "#cfdcf0" : "#dfe8f6"), holeX + Math.cos(heap * 0.9 + 0.5) * (18 + 4 * luck(heap, 1)), holeY + Math.sin(heap * 0.9 + 0.5) * (15 + 4 * luck(heap, 2)), z + 1, 3.6 + 3 * luck(heap, 3), 3 + 2 * luck(heap, 4), 10);
    loose.lathe(skin("enamel", "#14405c"), holeX, holeY, z, eased([[0, 0], [10, 0], [10, 1], [0, 1]], 0.3), 26);
    loose.tube(skin("wood", "#a9683c"), [[x + 15, y + 10, z + 22], [x + 24, y + 13, z + 28], [x + 42, y + 18, z + 35], [holeX, holeY - 2, z + 37]], (share) => (share < 0.3 ? 2.6 : 1.7 - 1.1 * share), 7);
    loose.tube(skin("cloth", "#e8eef8"), [[holeX, holeY - 2, z + 37], [holeX, holeY, z + 1]], 0.45, 4);
    loose.lathe(skin("metal", "#8fa3b4"), x - 34, y + 20, z - 1, eased([[0, 0], [9, 0], [11, 15], [9.6, 15], [8.4, 3], [0, 3]], 0.6), 20);
    for (const [aside, lift, turn] of [[-37, 13, 0.5], [-32, 15, -0.4]]) loose.within(placed(moved(x + aside, y + 19, z + lift), spun(turn, 1)), () => loose.ball(skin("enamel", "#9fb8c6"), 0, 0, 0, 2.6, 2, 8));
    loose.within(placed(moved(x + 86, y - 12, z), spun(0.16, 1)), () => {
        loose.tube(skin("metal", "#c3ccd4"), [[0, 0, -4], [0, 0, 46]], 1.2, 7);
        loose.tube(skin("enamel", "#d9743f"), Array.from({ length: 41 }, (_, step): Vec => [Math.cos(step * 0.63) * 4.6, Math.sin(step * 0.63) * 4.6, step * 0.62]), 1.2, 6);
        loose.tube(dark, [[0, 0, 45], [10, 0, 47], [10, 0, 54]], 1.6, 7);
    });
};

const steps = 2;
const [towelled, bather] = [
    { wears: "dress", shirt: "#f1e9d8", short: true, head: "bun", hair: "#a55f3d" },
    { wears: "shorts", shirt: "#ecb98f", trousers: "#f1e9d8", head: "short", hair: "#d3ad6a", beard: "full" },
] as const;
export const baths = [towelled, bather].flatMap((look, who) => [0, 1].flatMap((isBack) => Array.from({ length: steps }, (_, step): Wanted => ({
    key: `lapland bather ${who} ${isBack} ${step}`,
    box: [64, 86, 22],
    floats: true,
    build: (toys) => toys.copy(person({ ...look, legs: "walk", arms: isBack ? "hips" : "cheer" }), placed(sized(step ? -1.4 : 1.4, 1.4 * toys.squash, 1.4 * toys.squash), spun(isBack ? Math.PI : 0))),
}))));
