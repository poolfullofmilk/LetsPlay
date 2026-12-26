import { both, clay, egg, eyes, limb, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { curve, model, roofed, skirt, walled, windowed } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { archway, ink, iron, luck, plank, timber, whole } from "./Props.ts";

export const snow: Skin = { kind: "cotton", colour: "#e6eef6" };
const lit: Skin = { kind: "glow", colour: "#ffd078", glow: 0.42 };
export const ice = (colour: string, glow = 0.04): Skin => ({ kind: "glass", colour, glow });
export const wood = (colour = "#8a5d3e", along?: 0 | 1 | 2): Skin => ({ kind: "wood", colour, along });
export const [gloss, stone, paint, cloth] = (["enamel", "stone", "painted", "cloth"] as const).map((kind) => (colour: string): Skin => ({ kind, colour }));
const leaves = (light: number): Skin => ({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light})`, tint: 1 });
const sides = [-1, 1];

export const pose = (mould: Mould, x: number, y: number, z: number, turn: number, axis: 0 | 1 | 2, draw: () => void): void => mould.within(placed(moved(x, y, z), spun(turn, axis)), draw);
const facing = (mould: Mould, x: number, y: number, z: number, draw: () => void): void => pose(mould, x, y, z, -Math.PI / 2, 0, draw);
export const cap = (mould: Mould, x: number, y: number, z: number, broad: number, deep = broad * 0.6, up = 4, seed = x): void => mould.blob(snow, x, y, z, broad, deep, up, 0.24, seed, 1.7, 20);
const rolled = (mould: Mould, x: number, y: number, z: number, reach: number, long: number): void => pose(mould, x - long / 2, y, z, Math.PI / 2, 1, () => {
    mould.post(wood(), 0, 0, 0, reach, long, 0.6);
    for (const end of [-0.4, long - 0.4]) mould.post(plank, 0, 0, end, reach * 0.86, 0.8, 0.2);
});
const icicles = (mould: Mould, from: Vec, to: Vec, count: number, long: number, seed: number): void => {
    for (let place = 0; place < count; place++) {
        const [share, drop] = [(place + 0.5) / count, long * (0.4 + 0.9 * luck(seed, place))];
        const [x, y, z] = [0, 1, 2].map((axis) => from[axis] + (to[axis] - from[axis]) * share);
        mould.tube(ice("#cfe9f4", 0), [[x, y, z + 1], [x, y, z - drop]], (along) => 0.11 * long * (1.05 - along), 6);
    }
};
const snowed = (mould: Mould, broad: number, deep: number, up: number, peak: number, over: number, reach: number, seed: number): void => {
    const long = Math.hypot(broad / 2, peak) + over;
    for (const side of sides) mould.within(placed(moved(0, 0, up + peak + 2), sized(side, 1, 1), spun(Math.atan2(peak, broad / 2), 1)), () => mould.sheet(snow, 26, 11, (across, down) => {
        const far = Math.min(1, down * 1.06);
        return [far * (long * reach * (1 + 0.34 * lumps(across * 5.4, seed, side + 2.5)) + 2) - 1.4 * (1 - down), (across - 0.5) * (deep + over * 2 + 1.6), 1.6 + 5.2 * Math.sqrt(1 - far ** 6) * (1 - 0.6 * Math.abs(across * 2 - 1) ** 10) * (1 + 0.5 * lumps(across * 4, down * 3, seed + side))];
    }, -1));
};

export const roundLog = (variant: number): Mould =>
    model(`frost log ${variant % 4}`, (mould) => {
        const [bend, long] = [[1.2, 19], [-1.4, 20.5], [0.6, 18], [-0.5, 21]][variant % 4];
        mould.tube({ ...wood("#ffffff", 1), tint: 1 }, [[0, -long, 0], [bend, -7, 0.3], [bend, 7, 0.2], [0, long, 0]], (share) => 4.9 - 0.5 * Math.abs(share - 0.4), 9);
    });
export const conifer = (kind: number, isGold = false): Mould =>
    kind >= 3 ? conifer(kind % 3, isGold) : model(`frost conifer ${kind} ${isGold}`, (mould) => {
        const [tiers, broad, up, load] = (isGold ? [[7, 20, 96, 0.5], [6, 23, 78, 0.6], [8, 18, 108, 0.44]] : [[6, 20, 92, 0.88], [5, 23, 74, 0.8], [7, 17, 108, 0.94]])[kind];
        mould.tube(wood("#7a5642", 2), [[0, 0, -3], [1.4, 0, up * 0.5], [0, 0, up - 8]], (share) => 4.4 - 3.4 * share, 8);
        for (let tier = 0; tier < tiers; tier++) {
            const share = tier / (tiers - 1);
            const [low, reach] = [(isGold ? 15 : 7) + share * (up - (isGold ? 32 : 26)), broad * (1 - 0.7 * share) * (tier % 2 ? 0.9 : 1.05)];
            const high = low + (isGold ? 17 : 25) - share * 5;
            skirt(mould, leaves(190 + 60 * share), low, high, reach, 1.5, (isGold ? 12 : 9) - Math.floor(share * 4), kind * 11 + tier, isGold ? 0.5 : 0.34);
            if (!isGold || tier % 2) mould.within(moved(-reach * 0.1, -reach * 0.06), () => skirt(mould, snow, low + 5.6, high + 1.6, reach * load, 1.5, 7, kind * 7 + tier + 40, 0.44));
        }
        mould.ball(snow, 0, 0, up - (isGold ? 6 : 1), 2.8, 2.8, 4.2);
    });

export const chalet = (kind: number): Mould =>
    kind >= 6 ? chalet(kind % 6) : model(`frost chalet ${kind}`, (mould) => {
        const [broad, deep, up, peak, load] = [[52, 40, 29, 18, 0.7], [42, 38, 36, 17, 0.8], [64, 38, 25, 20, 0.64], [46, 44, 31, 22, 0.74], [38, 28, 26, 15, 0.74], [74, 34, 28, 17, 0.6]][kind];
        const [face, floor, door] = [deep / 2, up * 0.52, kind === 5 ? 0 : (kind % 2 ? -0.24 : 0.24) * broad];
        cap(mould, 0, 5, -1, broad * 0.72, deep * 0.78, 5);
        walled(mould, broad, deep, up, peak, { ...wood("#ffffff"), tint: 1 });
        roofed(mould, broad, deep, up, peak, { ...paint("#ffffff"), tint: 2 }, 4, 8);
        snowed(mould, broad, deep, up, peak, 8, load, kind * 3 + 1);
        for (const side of sides) {
            mould.box(wood(), side * (broad / 2), face, 9, 4, 4, up - 8, 1);
            icicles(mould, [side * (broad / 2 + 6), face + 7, up - 1], [side * broad * 0.2, face + 7.4, up + peak * 0.44], 6, 6, kind + side);
        }
        mould.box(paint("#fbf3e4"), door, face + 1.6, 0, 11.6, 2.4, 16, 1);
        mould.box(paint(["#b5463d", "#3c7a6a", "#3f6f9f"][kind % 3]), door, face + 2.6, 0, 9, 2.2, 14.6, 0.8);
        for (const x of kind === 5 ? [-24, 24] : [-door * 1.1]) windowed(mould, x, face + 1.4, 5, kind === 5 ? 13 : 9, 8, true);
        mould.ball(lit, 0, face + 1, up + peak * 0.3, 3.4, 1.4);
        if (kind < 4) {
            mould.box(wood(), 0, face + 5, floor, broad * 0.92, 9, 2.4, 0.8);
            for (let rail = 0; rail <= 8; rail++) mould.box(plank, (rail / 8 - 0.5) * broad * 0.88, face + 8.6, floor + 2, 2.2, 1.2, 6.4, 0.4);
            mould.box(wood(), 0, face + 8.8, floor + 8, broad * 0.92, 2, 1.8, 0.7);
            for (const share of [-0.28, 0, 0.28]) cap(mould, share * broad, face + 8.8, floor + 10.4, 6.2, 2.6, 2.4);
            for (const side of kind === 1 ? [0] : sides) windowed(mould, side * broad * 0.23, face, floor + 5, 8.4, 9, true);
            mould.box(stone("#a98f7e"), broad * 0.24, -deep * 0.18, up + 2, 8.6, 8.6, peak + 8, 1.2);
            cap(mould, broad * 0.24, -deep * 0.18, up + peak + 11, 6, 6, 3.4);
        } else if (kind === 5) {
            mould.box(stone("#bdb3a6"), 0, 16, -6, 132, 36, 8, 2);
            mould.box(paint("#3c7a6a"), 0, 25, 22, 118, 16, 3, 1.2);
            cap(mould, 0, 25, 25, 57, 8, 3.2);
            for (const x of [-54, -20, 20, 54]) mould.post(iron, x, 31, 1, 1.4, 22, 0.5);
            icicles(mould, [-56, 32.6, 22.4], [56, 32.6, 22.4], 17, 5, 6);
        } else {
            mould.post(gloss("#d9a441"), 27, 4, -2, 2.4, 26, 0.6);
            mould.lathe(iron, 27, 4, 24, eased([[4, 0], [12.6, 0], [11.2, 1.6], [12.6, 3.4], [4, 3.4]], 0.6), 26);
        }
    });
export const minsterSnow = (): Mould =>
    model("frost minster snow", (mould) => {
        mould.within(moved(0, -12), () => snowed(mould, 42, 56, 28, 24, 5, 0.8, 3));
        cap(mould, 0, 18, 63, 15.6, 14.4, 3.4);
        cap(mould, 0, 8, -1, 38, 50, 5);
        for (const side of sides) pose(mould, side * 7.4, 20, 80, side * -0.34, 1, () => mould.ball(snow, 0, 0, 0, 2.2, 7, 13));
        facing(mould, 0, 33.4, 24.4, () => mould.lathe({ kind: "foliage", colour: "#4b8a56" }, 0, 0, 0, eased([[3.6, -1.6], [6.4, 0], [3.6, 1.8]], 1.6), 18));
    });
export const sawmill = (): Mould =>
    model("frost sawmill", (mould) => {
        mould.box(wood("#b58a5e", 0), 0, 5, -2, 82, 56, 6, 1.6);
        for (const x of [-37, 0, 37]) mould.box(wood(), x, 8, 2, 4.4, 4.4, 26, 1);
        pose(mould, 0, -10, 0, Math.PI / 2, 2, () => {
            roofed(mould, 36, 78, 27, 13, paint("#a54d3c"), 4, 6);
            snowed(mould, 36, 78, 27, 13, 6, 0.62, 11);
        });
        rolled(mould, -14, 22, 12, 5, 40);
        facing(mould, 13, 27, 10, () => mould.slab({ kind: "metal", colour: "#c9d0d6" }, [Array.from({ length: 36 }, (_, tooth): Flat => [Math.cos((tooth / 36) * whole) * (tooth % 2 ? 13 : 10.6), Math.sin((tooth / 36) * whole) * (tooth % 2 ? 13 : 10.6)])], -0.7, 1.6, 0.4));
        for (let log = 0; log < 6; log++) rolled(mould, 50, 13 - (log % 3) * 9 - Math.floor(log / 3) * 4.5, 7 + Math.floor(log / 3) * 7.6, 4.4, 30);
    });
export const iceShip = (): Mould =>
    model("frost ship", (mould) => {
        const [stern, long] = [-70, 142];
        const breadth = (along: number) => 21 * Math.min(1, 0.7 + 1.2 * along) * (1 - Math.max(0, along - 0.5) ** 2 * 3.8);
        const sheer = (along: number) => 20 + 16 * (1 - along) ** 3 + 12 * along ** 4;
        const spot = (along: number, girth: number): Vec => {
            const side = Math.abs(girth * 2 - 1);
            return [stern + long * along + 7 * along ** 3 * side, Math.sign(girth - 0.5) * Math.max(0.6, breadth(along)) * (0.72 + 0.28 * side), -10 + (sheer(along) + 10) * side];
        };
        mould.sheet(wood("#7f5138"), 34, 25, spot, -1);
        mould.sheet(snow, 26, 6, (along, across) => [stern + 2 + (long - 4) * along, (across * 2 - 1) * Math.max(0.5, breadth(along) - 1), sheer(along) - 3.4 + 2.4 * lumps(along * 7, across * 3, 2.5)]);
        for (const side of sides) for (const [up, thick, tone] of [[1, 1.8, "#d8b06a"], [0.66, 1.2, "#5a8f8a"]] as const) mould.tube(paint(tone), Array.from({ length: 21 }, (_, step) => spot(step / 20, 0.5 + side * 0.5 * up)), thick, 7);
        mould.box(wood("#945f3e"), -56, 0, 26, 25, 29, 15, 2);
        mould.box(paint("#5a8f8a"), -56, 0, 40, 28, 32, 3, 1);
        cap(mould, -56, 0, 43, 15, 16, 5);
        for (const x of [-64, -55, -46]) mould.box(lit, x, 14.6, 29, 5, 1.4, 7, 0.5);
        mould.tube(timber, [[64, 0, 32], [102, 0, 46]], (share) => 2.6 - 1.2 * share, 9);
        for (const [x, up] of [[-34, 92], [2, 118], [38, 64]] as const) {
            mould.post(wood(), x, 0, 14, 2.7, up - 14, 0.8, 1.5);
            for (const [yard, reach] of up > 70 ? [[up - 14, 17], [up - 44, 25]] : []) {
                mould.tube(timber, [[x - reach, 4, yard - 2], [x, 3, yard], [x + reach, 4, yard + 3]], 1.4, 7);
                mould.tube(cloth("#d9cdb8"), Array.from({ length: 11 }, (_, step): Vec => [x + (step / 5 - 1) * reach * 0.86, 5.4, yard - 3.4 - 2.4 * Math.abs(Math.sin(step * 1.57))]), 2.6, 8);
                for (let lump = -1.5; lump < 2; lump++) cap(mould, x + lump * reach * 0.44, 4.4, yard + 2.4, 4.4, 2.6, 2.2);
                icicles(mould, [x - reach * 0.9, 5, yard - 5], [x + reach * 0.9, 5, yard - 3], 6, 7, x);
            }
            for (const side of sides) for (const out of [-12, 11]) mould.tube(cloth("#6a5648"), [[x, 0, up - 12], [x + out, side * 18, 24]], 0.5, 4);
        }
        mould.sheet(cloth("#c6433b"), 12, 4, (across, down) => [2 - across * 21, Math.sin(across * 6) * 2 * across, 117 - down * 10 - across * 4]);
    });

export const iceBlock = (kind: number): Mould =>
    kind >= 3 ? iceBlock(kind % 3) : model(`frost block ${kind}`, (mould) => {
        const [broad, up] = [[30, 20], [24, 24], [36, 15]][kind];
        mould.box(ice("#9bd3e8", 0.05), 0, 0, 0, broad, 24, up, 2.4);
        mould.box(gloss("#d9f0f7"), 0, 0, up - 1.4, broad - 3, 21, 2, 0.9);
    });
export const mammoth = (): Mould =>
    model("frost mammoth", (mould) => {
        mould.box(ice("#8fcde4", 0.06), 0, -9, -2, 60, 40, 50, 5);
        cap(mould, 0, -11, 48, 30, 19, 6);
        sculpt(mould, clay("#8a5a3c"), 1.9, [egg(0, 6, 30, 17, 14, 16), egg(0, 15, 34, 11.4, 9.4, 12), egg(0, 12, 45, 7.6, 7, 6), ...limb([[0, 23, 30], [0, 28, 18], [2, 29, 8], [6, 33, 5]], 4.4, 2.2, 2), ...both((side) => [egg(side * 13, 12, 34, 5.4, 2.6, 7.4, 2), ...limb([[side * 9, 9, 18], [side * 9.4, 13, 1]], 5.4, 5, 2)])]);
        for (const side of sides) mould.tube(gloss("#f2e6cc"), curve([side * 6, 21, 27], [side * 17, 32, 6], [side * 9, 40, 24], 12), (share) => 2.7 - 2 * share, 9);
        eyes(mould, [0, 16, 36], [8.4, 8.4, 9], 0.7, 0.3, 1.5, Math.PI / 2);
    });
export const cave = (): Mould =>
    model("frost cave", (mould) => {
        facing(mould, 0, 0, 0, () => {
            ["#d8f6ff", "#93e2f4", "#4bb8de", "#2377b4", "#15477f", "#0f2f5c"].forEach((colour, ring) => mould.slab({ kind: "glow", colour, glow: [0.08, 0.14, 0.18, 0.12, 0.05, 0][ring] }, [archway(116 - ring * 15, 106 - ring * 14).map(([x, y]): Flat => [x * (1 + 0.16 * lumps(x * 0.07, y * 0.07, ring)), y * (1 + 0.12 * lumps(x * 0.09, y * 0.05, ring + 3))])], ring * 0.8, 0.7, 0.2));
            for (const [colour, up, z] of [["#2a86b4", 17, 5], ["#3fa9c8", 9, 6]] as const) mould.slab({ kind: "sea", colour }, [[[-30, 0], [30, 0], [28, -up], [0, -up - 3], [-28, -up]]], z, 0.7, 0.2);
        });
        for (let lump = 0; lump < 13; lump++) {
            const turn = (lump / 12) * Math.PI;
            const [x, z, size] = [-Math.cos(turn) * 62, Math.sin(turn) * 100, 15 + 8 * luck(3, lump)];
            mould.blob(ice(lump % 2 ? "#a9dcee" : "#8accea"), x, 2, z, size, 10, size * 0.9, 0.5, lump * 3.7, 1.5, 20);
            cap(mould, x * 1.05 - 1, -1, z + size * 0.7, size * 0.95, 9.6, size * 0.4);
        }
        for (const [from, up, to, high, long] of [[-50, 62, -18, 96, 24], [-14, 98, 16, 98, 34], [20, 95, 52, 60, 23]]) icicles(mould, [from, 9, up], [to, 9, high], 6, long, from + 60);
    });
export const tent = (): Mould =>
    model("frost tent", (mould) => {
        const canvas = (colour: string): Skin => ({ ...cloth(colour), tint: 1 });
        for (const side of sides) {
            mould.sheet(canvas(side < 0 ? "#ffffff" : "#dcdcdc"), 9, 12, (across, down) => [side * down * 25, (across - 0.5) * 42 * (1 + 0.06 * down), 33 - down * 34 - 1.6 * Math.sin(across * Math.PI)], side);
            pose(mould, side * 7, -4, 27, side * 0.94, 1, () => cap(mould, 0, 0, 0, 7, 17, 2.6, side + 4));
            mould.post(timber, 0, side * 21, 0, 1.2, 36, 0.4);
            facing(mould, 0, 21.6, 0, () => mould.slab(canvas("#efefef"), [[[side * 23, 0], [0, -32], [side * 5, -12], [side * 13, 0]]], -0.8, 1.8, 0.5));
        }
        facing(mould, 0, 20, 0, () => mould.slab({ ...lit, glow: 0.2 }, [[[-22, 0], [22, 0], [0, -31]]], -1, 1, 0.3));
    });
export const pylon = (): Mould =>
    model("frost pylon", (mould) => {
        mould.post(gloss("#d9a441"), 0, 0, -6, 2.8, 64, 0.8, 1.8);
        mould.box(iron, 0, 0, 56, 32, 4, 3, 1);
        cap(mould, 0, 0, 60, 13, 4, 2.4);
    });

const rim = (reach: number, rough: number, seed: number, count: number): Flat[] => Array.from({ length: count }, (_, side): Flat => {
    const [turn, far] = [((side + 0.3 * lumps(side * 1.7, seed, 2.5)) / count) * whole, reach * (1 + rough * lumps(side * 2.3, seed * 3.1, 5.5))];
    return [Math.cos(turn) * far, Math.sin(turn) * far];
});
const slice = (variant: number): Mould =>
    model(`frost slice ${variant}`, (mould) => {
        mould.slab(wood("#8a5f42", 2), [rim(29.4, 0.1, variant, 32)], -4, 10.6, 2);
        mould.slab(clay(["#f0d9b0", "#e9cfa2", "#f3dfba", "#e6ca9a", "#eed5aa"][variant]), [rim(25, 0.06, variant, 32)], 5, 2.2, 0.8);
        for (const [reach, thick] of [[20, 0.5], [15, 0.7], [10.4, 0.5], [6, 0.6]]) {
            const ring = rim(reach, 0.1, variant + reach, 20).map(([x, y]): Vec => [x, y, 7]);
            mould.tube(clay("#cfa976"), [...ring, ring[0]], thick, 5);
        }
    });
const plate = (variant: number, isIce = false): Mould =>
    model(`frost plate ${variant} ${isIce}`, (mould) => {
        mould.slab(isIce ? gloss("#8fc8e0") : stone("#8b91a0"), [rim(30, 0.1, variant, 10)], -4, 8.4, 2.4);
        mould.slab(isIce ? gloss(["#dff2f9", "#cfeaf4", "#e0f3f9", "#d6eef6", "#cce8f3"][variant]) : stone(["#e6e3de", "#d9dade", "#ebe5da", "#dddcda", "#e2ded8"][variant]), [rim(26, 0.08, variant, 10)], 3.6, 3.4, 1.4);
        for (let crumb = 0; crumb < 7; crumb++) cap(mould, Math.cos(crumb * 0.9 + variant * 1.3) * 27.6, Math.sin(crumb * 0.9 + variant * 1.3) * 27.6, 4.6, 5.4 + 3 * luck(variant, crumb), 4, 2.4);
    });
const medal = (variant: number): Mould =>
    model(`frost medal ${variant}`, (mould) => {
        mould.lathe(stone("#8f7663"), 0, 0, 0, eased([[29.6, -4], [29.6, 3.6], [22, 4.6], [0, 4.6]], [0, 2.6, 1, 0]), 48);
        for (let brick = 0; brick < 16; brick++) mould.within(placed(spun(((brick + 0.12 * lumps(brick, variant, 1.5)) / 16) * whole), moved(25.4, 0)), () => mould.box(stone(["#cf9f7c", "#dbb291", "#c08d70", "#d6a988"][(brick * 3 + variant) % 4]), 0, 0, 2, 7, 9, 5 + 0.7 * luck(variant, brick), 1.6));
        mould.lathe(stone(["#f0e6d2", "#e8dfd0", "#f3e8d0", "#e9e2d6", "#eee2cb"][variant]), 0, 0, 0, eased([[21.4, 3], [21.2, 7.2], [18, 7.4], [0, 7.2]], [0, 1.6, 0.6, 0]), 44);
    });
export const frostSpace = (variant: number, x: number, y: number): Mould => (x < 446 && y > 470 ? slice : x > 1180 && y > 590 ? medal : plate)(variant % 5);
export const frostStep = (variant: number): Mould => plate(variant % 5, true);

export const narwhal = (): Mould =>
    model("frost narwhal", (mould) => {
        sculpt(mould, clay("#7391bd"), 1.7, [egg(0, 0, 18, 15.4, 13, 24), egg(0, 5, 30, 12, 10.4, 11), ...both((side) => [egg(side * 16, 3, 16, 6.4, 3, 10, 2, spun(side * 0.5, 1))])], [{ skin: clay("#e3ebf5"), lumps: [egg(0, 12, 16, 11, 9, 20, 0)] }]);
        mould.tube(gloss("#f3e4bd"), Array.from({ length: 22 }, (_, step): Vec => [Math.sin(step * 1.5) * 0.7, 9 + step * 0.14, 38 + step * 1.6]), (share) => 2.7 - 2.1 * share, 9);
        for (const side of sides) {
            mould.ball(ink, side * 7, 13, 31, 1.7, 1.2, 2);
            mould.ball(clay("#e49a93"), side * 9.6, 12, 26.4, 2.2, 1, 1.5);
        }
        mould.tube(ink, [[-3, 15.6, 25], [0, 16.2, 23.8], [3, 15.6, 25]], 0.7, 6);
    });
export const yeti = (): Mould =>
    model("frost yeti", (mould) => {
        const [dim, eye] = [{ kind: "cotton", colour: "#c3d3e8" } as const, gloss("#fbfbf6")];
        mould.blob(snow, 0, 0, 25, 21, 17, 26, 0.2, 2, 2.6, 34);
        mould.blob(snow, 0, 2, 50, 17, 15, 15.4, 0.24, 5, 2.8, 30);
        mould.blob(dim, 0, 12, 21, 11, 7, 12, 0.16, 7, 2, 22);
        mould.ball(clay("#6f9fd6"), 0, 10, 50, 11.4, 8, 9.4);
        for (const side of sides) {
            mould.blob(dim, side * 10, 4, 3, 9, 11, 5, 0.2, side + 2, 1.8, 20);
            mould.ball(eye, side * 4.6, 16.4, 52.6, 3.6, 2.4, 4);
            mould.ball(ink, side * 4.2, 18.6, 52.4, 1.7, 1, 2.1);
            mould.tube(clay("#d8c08e"), curve([side * 9, 2, 61], [side * 15, 2, 64], [side * 14, 2, 72], 6), (share) => 2.6 - 2 * share, 8);
            mould.ball(eye, side * 2.6, 17.6, 44.4, 1.1, 0.9, 1.7);
        }
        mould.ball(ink, 0, 17, 45.6, 4.2, 1.4, 1.5);
    });
export const yetiArm = ({ loose }: Diorama): void => {
    loose.blob(snow, 0, 11, 0, 7.4, 16, 7, 0.26, 3, 2.4, 22);
    loose.ball(clay("#6f9fd6"), 0, 26, 1, 5, 4.6, 4.4);
};
export const caught = ({ loose }: Diorama, isBoot: boolean): void => {
    if (isBoot) for (const [skin, x, y, wide, tall] of [[clay("#8a5a3c"), 1, 9, 9, 16], [clay("#8a5a3c"), -4, 17, 18, 9], [snow, 1, 1.6, 10.4, 4]] as const) loose.box(skin, x, y, -4, wide, tall, 8.6, 2.4);
    else {
        loose.ball(gloss("#ef9a3a"), 0, 13, 0, 6, 11, 4.4);
        loose.slab(gloss("#d97f2a"), [[[0, 21], [7, 31], [0, 28], [-7, 31]]], -1.2, 2.4, 0.8);
        loose.ball(ink, 2.6, 7, 3.8, 1.3, 1.3, 1);
    }
};
