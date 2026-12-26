import { added } from "./CaveLand.ts";
import { clay, gloss, sides } from "./Clay.ts";
import { sunflower } from "./GardenLand.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import { looped, porthole, shine } from "./MoonModels.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, softly } from "./Outdoors.ts";
import { formed, luck, whole } from "./Props.ts";
import { walk } from "./RaceTrack.ts";
import { curved } from "./Sewing.ts";

const shell = clay("#cfcac2");
const worn = clay("#a9a6a3");
const rust = clay("#c8643a");
const steel: Skin = { kind: "metal", colour: "#8f959e" };
const dark = clay("#2b2d34");
const planks: Skin = { kind: "wood", colour: "#a06b3e" };
const lamp = shine("#ffc873", 0.62);
const moonDust = "#5a5d67";

export const wreck = (): Mould => model("moon wreck", (mould) => {
    mould.within(placed(moved(0, 0, 42), spun(Math.PI / 2, 1)), () => {
        mould.lathe(shell, 0, 0, 0, eased([[0, -172], [42, -172], [52, -140], [56, -60], [56, 40], [49, 106], [38, 142], [0, 142]], [0, 3, 14, 40, 40, 20, 3, 0]), 56);
        for (const [from, to, reach, end] of [[-58, -36, 57.4, 57.6], [66, 78, 55.6, 54.2]] as const) mould.lathe(rust, 0, 0, 0, eased([[reach - 3, from], [reach, from + 1], [end, to - 1], [end - 3, to]], 1), 56);
        mould.lathe(rust, 0, 0, 138, eased([[0, 0], [39, 0], [36, 18], [19, 50], [7, 62], [0, 63]], [0, 2, 14, 18, 5, 0]), 44);
        mould.lathe(steel, 0, 0, -172, eased([[0, 4], [24, 4], [25, 0], [38, -32], [34, -32], [20, -4], [0, -4]], [0, 1, 1, 1.4, 1.4, 1, 0]), 40);
        mould.lathe(dark, 0, 0, -178, [[0, 0, 0, -1], [21, 0, 0, -1]], 30);
        for (const z of [-112, 0, 104]) mould.lathe(worn, 0, 0, z, eased([[z > 90 ? 47 : z ? 53 : 55, 0], [z > 90 ? 49.6 : z ? 54.8 : 57, 0.4], [z > 90 ? 49.4 : z ? 54.9 : 57, 2.2], [47, 2.6]], 0.5), 56);
    });
    for (const [turn, tall] of [[0.62, 74], [Math.PI - 0.62, 62]] as const) mould.within(placed(moved(0, 0, 42), spun(turn, 0)), () => mould.slab(rust, [softly([[-104, 46], [-150, 46], [-196, 46 + tall * 0.9], [-178, 46 + tall], [-128, 74]], [4, 4, 7, 7, 16])], -4, 8, 2.4));
    const on = (x: number, turn: number, reach: number, shape: () => void, roll = 0): void => mould.within(placed(moved(x, 0, 42), spun(turn, 0), moved(0, 0, reach), spun(roll)), shape);
    for (const [x, turn] of [[24, 0.84], [66, 0.74], [-94, 0.95]] as const) on(x, turn, 54.4, () => {
        porthole(mould, 13, shine("#ffd98c", 0.85), steel);
        for (const side of sides) mould.slab(clay("#f1ead9"), [softly([[side * 3, -12], [side * 10, -8.6], [side * 12, 0], [side * 9, 7.6], [side * 9.4, -1]], 2)], 1, 1.4, 0.5);
    });
    on(46, 1.12, 56, () => {
        mould.box(planks, 0, 0, 0, 82, 13, 11, 2);
        for (let bloom = 0; bloom < 13; bloom++) {
            const [x, y] = [bloom * 6.2 - 37, 5 * Math.sin(bloom * 2.6)];
            mould.ball({ kind: "foliage", colour: "#4f8f4d" }, x, y, 11, 6.4, 6.4, 5);
            mould.ball(gloss(of(["#f0b43c", "#e8604f", "#f3e2c4", "#e88bb0"], bloom * 3)), x + 2, y * 1.4, 16.4, 3.9, 3.9, 3);
        }
    });
    on(-52, 0.3, 55, () => { mould.box(worn, 0, 0, 0, 30, 24, 2.6, 1); for (const x of sides) for (const y of sides) mould.ball(steel, x * 12, y * 9, 2.6, 1.7, 1.7, 1.2); }, 0.1);
    on(98, 0.62, 50, () => { mould.box(planks, 0, 0, 0, 34, 9, 3, 1.2); }, 0.7);
    for (const roll of [0.5, -0.9]) on(66, 0.1, 53.4 + roll * 0.6, () => { mould.box(clay("#e0b088"), 0, 0, 0, 34, 10, 2.4, 2.2); mould.box(clay("#f0d3b4"), 0, 0, 1, 9, 9, 2, 1); }, roll);
    mould.within(moved(-36, -64, 0), () => {
        mould.box(planks, 0, 0, -4, 62, 50, 50, 3);
        for (const side of sides) mould.within(placed(moved(0, 0, 63), spun(side * -0.6, 0)), () => mould.box({ kind: "painted", colour: "#3f7f78" }, 0, side * 15, -3, 74, 34, 4, 1.4));
        mould.within(placed(moved(-31.6, 0, 0), spun(-Math.PI / 2, 1)), () => {
            mould.slab({ kind: "painted", colour: "#d9a03e" }, [softly([[-2, -11], [28, -11], [36, 0], [28, 11], [-2, 11]], 4)], 0, 3, 1);
            mould.ball(lamp, 25, 0, 3, 5, 5, 1.6);
        });
        mould.box(clay("#8d5a48"), -47, 0, -1, 22, 30, 2.4, 1);
    });
    const pipe: Skin = { kind: "metal", colour: "#5f646d" };
    mould.tube(pipe, [[62, -8, 86], [62, -8, 118], [60, -9, 134]], 7, 16);
    mould.lathe(pipe, 60, -9, 138, eased([[0, 0], [12, 0], [2, 9], [0, 9.4]], 1), 20);
    for (const turn of [0, 2.1, 4.2]) mould.tube(pipe, [[60 + Math.cos(turn) * 6, -9 + Math.sin(turn) * 6, 131], [60 + Math.cos(turn) * 8, -9 + Math.sin(turn) * 8, 140]], 1.1, 5);
    for (const [from, to] of [[[150, 0, 76], [156, -4, 118]], [[142, -16, 112], [170, 8, 114]], [[146, -14, 102], [164, 4, 103]]] as const) mould.tube(steel, [from, to], 1.5, 6);
});

export const moonTunnel = (mould: Mould, bends: readonly Flat[], z: number, reach: number): void => {
    const spots = curved(bends);
    mould.tube(clay("#bdb9b3"), spots.map(([x, y]): Vec => [x, y, z]), reach, 22);
    walk(spots, 19, (x, y, turn, place) => {
        if (place % 2) mould.ball(lamp, x, y, z + reach - 1, 7, 7, 2.6);
        else mould.tube(rust, Array.from({ length: 25 }, (_, step): Vec => [x - Math.sin(turn) * Math.cos((step / 24) * whole) * reach, y + Math.cos(turn) * Math.cos((step / 24) * whole) * reach, z + Math.sin((step / 24) * whole) * reach]), 3.6, 9);
    });
};

export const mailBox = (): Mould => model("moon mail", (mould) => {
    mould.box(planks, 0, 0, -2, 5, 5, 34, 1.2);
    mould.within(placed(moved(0, 0, 38), spun(-Math.PI / 2, 0)), () => mould.slab({ kind: "painted", colour: "#c94f43" }, [softly([[-9, 6], [-9, -4], [-6, -10], [0, -12], [6, -10], [9, -4], [9, 6]], 3)], -16, 30, 2));
    mould.box({ kind: "paper", colour: "#f1e4c6" }, 1, 15, 36, 12, 5, 7, 0.6);
    mould.tube(steel, [[9.6, -4, 40], [9.6, -4, 56]], 1, 5);
    mould.box(gloss("#e5ae3f"), 9.6, 0, 50, 1.4, 9, 7, 0.6);
});

export const moonPod = (variant: number): Mould => model(`moon pod ${variant % 2}`, (mould) => {
    const reach = variant % 2 ? 62 : 84;
    mould.lathe(shell, 0, 0, -4, eased([[0, 0], [reach, 0], [reach + 2, 6], [reach, 40], [reach - 7, 48], [0, 48]], [0, 3, 6, 6, 4, 0]), 64);
    mould.lathe(rust, 0, 0, 4, eased([[reach + 0.6, 0], [reach + 3, 0.6], [reach + 3, 6], [reach + 0.6, 7]], 0.8), 64);
    const [light, deep] = [moonDust, "#464952"].map(colourOf);
    formed(mould, "sand", 60, 9, (across, down) => {
        const ragged = 1 + 0.07 * lumps(across * 9, variant + 2.5, 1.5) * down;
        const away = (reach - 4) * Math.sin(down * 1.45) * ragged;
        return [Math.cos(across * whole) * away, Math.sin(across * whole) * away, 38 + (variant % 2 ? 26 : 34) * Math.cos(down * 1.45) + 5 * lumps(across * 12, down * 5, 6)];
    }, (_, down) => (down > 0.9 ? deep : light));
    const count = variant % 2 ? 9 : 12;
    for (let window = 0; window < count; window++) mould.within(placed(spun(((window + 0.5) / count) * whole), moved(reach + 1.4, 0, 22), spun(Math.PI / 2, 1)), () => {
        mould.lathe(steel, 0, 0, -1, eased([[7, 0], [10, 0], [9.4, 2.6], [7, 2.6]], 0.6), 18);
        mould.ball(lamp, 0, 0, 0.4, 7.4, 7.4, 1.2);
    });
    mould.lathe(worn, 0, 0, variant % 2 ? 60 : 68, eased([[0, 0], [23, 0], [23, 6], [17, 10], [0, 10]], [0, 2, 3, 2, 0]), 32);
    mould.tube(rust, looped(10, variant % 2 ? 72.4 : 80.4), 1.8, 7);
    for (const turn of [0.5, 2.6]) mould.tube(rust, [[Math.cos(turn) * 10, Math.sin(turn) * 10, variant % 2 ? 72 : 80], [-Math.cos(turn) * 10, -Math.sin(turn) * 10, variant % 2 ? 72 : 80]], 1.4, 6);
});

const vines: readonly (readonly [x: number, y: number, high: number])[] = [[-52, -44, 40], [-20, -60, 46], [16, -56, 42], [50, -40, 38], [-66, -6, 36], [-34, -14, 44], [2, -20, 48], [38, -4, 42], [70, 2, 34], [-50, 30, 34], [-14, 22, 40], [24, 30, 36], [54, 36, 30], [2, 60, 28], [-30, 60, 26]];
export const glassGarden = (): Mould => model("moon garden", (mould) => {
    mould.lathe(shell, 0, 0, -4, eased([[88, 0], [104, 0], [106, 5], [104, 20], [98, 24], [90, 24], [88, 20]], [0, 2, 4, 4, 3, 2, 0]), 72);
    mould.lathe({ kind: "sand", colour: "#5b3b26" }, 0, 0, 0, [[0, 7, 0, 1], [90, 7, 0, 1]], 48);
    for (const [bed, [x, y, high]] of vines.entries()) {
        if (bed % 5 === 3) {
            added(mould, sunflower(bed % 3), placed(moved(x, y, 6), spun(bed), sized(0.62 + 0.1 * luck(bed, 2))));
            continue;
        }
        mould.tube(planks, [[x, y, 4], [x + 1, y - 1, high + 14]], 1.3, 6);
        for (let leaf = 0; leaf < 5; leaf++) mould.blob({ kind: "foliage", colour: of(["#4c9146", "#5fa352", "#3f8243"], leaf + bed) }, x + 8 * Math.cos(leaf * 2.4 + bed), y + 8 * Math.sin(leaf * 2.4 + bed), 12 + (high - 8) * (leaf / 4), 10 - leaf, 10 - leaf, 8, 0.3, leaf + bed * 5, 1.7, 14);
        for (let fruit = 0; fruit < 6; fruit++) mould.ball(gloss(fruit % 4 === 3 ? "#e9a13b" : "#dd3f2f"), x + 11 * Math.cos(fruit * 2.1 + bed * 1.3), y + 11 * Math.sin(fruit * 2.1 + bed * 1.3) + 2, 13 + (high - 12) * ((fruit + 0.5) / 6), 4.8, 4.8, 4.6);
    }
});
export const glassRibs = (): Mould => model("moon ribs", (mould) => {
    const dome = (turn: number): Vec[] => Array.from({ length: 33 }, (_, step): Vec => { const up = (step / 32) * Math.PI; return [Math.cos(turn) * Math.cos(up) * 96, Math.sin(turn) * Math.cos(up) * 96, 18 + 78 * Math.sin(up)]; });
    for (let rib = 0; rib < 4; rib++) mould.tube(shell, dome((rib / 4) * Math.PI + 0.3), 2.1, 8);
    mould.tube(shell, looped(74, 18 + 78 * Math.sin(0.69), 74, 60), 1.9, 8);
    mould.lathe(rust, 0, 0, 92, eased([[0, 0], [11, 0], [9, 7], [0, 8]], 2), 22);
});

export const hangar = (): Mould => model("moon hangar", (mould) => {
    const arch = (reach: number): Flat[] => Array.from({ length: 29 }, (_, step): Flat => [Math.cos((step / 28) * Math.PI) * reach, -Math.sin((step / 28) * Math.PI) * reach]);
    const upright = (y: number, shape: () => void): void => mould.within(placed(moved(0, y, 0), spun(-Math.PI / 2, 0)), shape);
    upright(-96, () => mould.slab(shine("#e9b06a", 0.34), [arch(80)], 0, 5, 1));
    upright(-96, () => mould.slab(shell, [[...arch(90), ...arch(82).toReversed()]], 0, 100, 1.4));
    for (const y of [-70, -36, 0]) upright(y, () => mould.slab(y ? worn : rust, [[...arch(94), ...arch(82).toReversed()]], 0, 9, 2.4));
    mould.slab({ kind: "stone", colour: "#b3a48e" }, [[[-80, -92], [80, -92], [80, 30], [-80, 30]]], -3, 5, 1.6);
    for (let bulb = 0; bulb < 9; bulb++) { const turn = ((bulb + 0.5) / 9) * Math.PI; mould.ball(shine("#ffe2a0", 1), Math.cos(turn) * 88, 9.4, Math.sin(turn) * 88, 4, 3, 4); }
    for (const x of [-52, 52]) mould.box(clay("#dfae3a"), x, -30, 2, 4, 110, 0.8, 0.3);
    for (const side of sides) mould.within(moved(side * 112, 6, 0), () => {
        mould.within(spun(-Math.PI / 2, 0), () => mould.slab(worn, [softly([[-26, 0], [26, 0], [26, side > 0 ? -44 : -78], [side > 0 ? -8 : 8, -78], [-26, side > 0 ? -78 : -44]], 5)], -3, 7, 2));
        for (let bar = 0; bar < 4; bar++) mould.within(placed(moved(bar * 13 - 19, 4.4, 9), spun(0.6, 1)), () => mould.box(clay(bar % 2 ? "#2b2d34" : "#dfae3a"), 0, 0, -6, 6.4, 1.4, 14, 0.4));
    });
    mould.box(planks, -46, -22, 2, 50, 26, 24, 2);
    mould.box({ kind: "metal", colour: "#c04a3c" }, -56, -22, 26, 24, 15, 12, 3);
    mould.tube(steel, looped(5, 38, 0.1, 12).map(([x]): Vec => [x - 56, -22, 38 + Math.sqrt(Math.max(0, 25 - x * x))]), 1.4, 6);
    mould.ball(gloss("#3f8f8a"), -30, -20, 32, 7, 7, 7);
    for (const [x, tone] of [[30, "#4f7fa6"], [56, "#d9a03e"]] as const) mould.lathe({ kind: "metal", colour: tone }, x, -26 + x * 0.2, 2, eased([[0, 0], [12, 0], [12.6, 16], [12, 34], [0, 34]], [0, 2, 3, 2, 0]), 26);
    mould.tube(steel, [[0, -40, 82], [0, -40, 66]], 1, 5);
    mould.lathe(shine("#fff0c4", 1), 0, -40, 58, eased([[0, 0], [10, 0], [4, 9], [0, 9]], 1.6), 22);
});

export const strayRock = (shape: number): Mould => model(`moon rock ${shape}`, (mould) => mould.blob({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 3, 10, 8.4 + (shape % 2), 6 + (shape % 3), 0.42, shape * 7 + 3, 1.2, 18));

export const fallen = (shape: number): Mould => model(`moon fallen ${shape % 3}`, (mould) => {
    const [stone, hot] = ["#4a3a33", "#ff9a3c"].map(colourOf);
    formed(mould, "stone", 76, 46, (across, down) => {
        const [turn, tip] = [across * whole, down * Math.PI];
        const [x, y, z] = [Math.cos(turn) * Math.sin(tip), Math.sin(turn) * Math.sin(tip), Math.cos(tip)];
        const reach = 32 * (1 + 0.3 * lumps(x * 1.5 + shape * 5, y * 1.5, z * 1.5) + 0.12 * lumps(x * 4, y * 4 + shape, z * 4));
        return [x * reach, y * reach, z * reach * 0.86];
    }, (across, down) => blend(hot, stone, smooth(0.02, 0.1, Math.abs(lumps(Math.cos(across * whole) * Math.sin(down * Math.PI) * 2.4, Math.sin(across * whole) * Math.sin(down * Math.PI) * 2.4 + shape * 3, Math.cos(down * Math.PI) * 2.4)))));
});
