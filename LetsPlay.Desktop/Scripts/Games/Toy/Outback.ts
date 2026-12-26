import { clamp } from "../Geometry.ts";
import { block, bone, both, clay, egg, eyes, gloss, limb, pupil, sculpt, sides } from "./Clay.ts";
import { splined } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { blade, brass, facade, luck, whole } from "./Props.ts";
import { woven } from "./SeaLand.ts";

const skin = (kind: Kind, colour: string, tint?: 1 | 2, along?: 1 | 2): Skin => ({ kind, colour, tint, along });
const steel = skin("metal", "#8f969c");
const dark = skin("metal", "#4b4a4e");

export const coated = (mould: Mould, kind: Kind, columns: number, rows: number, spotOf: (column: number, row: number) => Vec, toneOf: (spot: Vec, column: number, row: number) => Vec, closed = true): void =>
    woven(mould, { kind, colour: "#ffffff" }, Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => spotOf(column, row))), toneOf, closed);

export const redRock = (): Mould => model("outback redRock", (mould) => {
    const [columns, rows] = [230, 22];
    const [deep, warm, light] = ["#86382a", "#bd5530", "#dd7a45"].map(colourOf);
    const folds = (x: number, up: number): number => lumps(x / 9, up * 1.2, 5) + 0.7 * lumps(x / 4.2, up * 1.7, 9);
    coated(mould, "stone", columns, rows, (column, row) => {
        const [turn, up] = [(column / columns) * whole, row / (rows - 1)];
        const flat = Math.cos(turn) * 215;
        const x = flat * (1 - 0.1 * up * up) * (1 + 0.02 * Math.sin(turn * 3 + 1));
        const top = (1 - 0.22 * smooth(20, 205, x) - 0.3 * smooth(-90, -215, x) + 0.05 * Math.sin(x * 0.045) + 0.03 * Math.sin(x * 0.13 + 2)) * (1 - Math.abs(Math.cos(turn)) ** 7) ** 0.45;
        return [x, Math.sin(turn) * 74 * (1 - up ** 3) ** 0.55 * (1 + 0.16 * folds(flat, up)), up * 50 * top - 3];
    }, ([x, , z], column, row) => {
        const share = clamp(0.62 + 1.1 * folds(Math.cos((column / columns) * whole) * 215, row / rows) + 0.3 * lumps(z / 6, x / 160, 3), 0, 1);
        return share < 0.5 ? blend(deep, warm, share * 2) : blend(warm, light, share * 2 - 1);
    });
});

export const termiteHill = (variant: number): Mould => model(`outback termiteHill${variant % 3}`, (mould) => {
    const spires = [[[0, 0, 17, 64], [-13, 4, 12, 41], [12, 5, 11, 31]], [[0, 0, 21, 45], [15, 4, 12, 27]], [[0, 0, 13, 80], [9, 4, 11, 54], [-10, 3, 10, 37], [2, 9, 10, 24]]][variant % 3];
    const [low, light] = ["#8f452b", "#bd7046"].map(colourOf);
    for (const [at, [x, y, reach, high]] of spires.entries()) coated(mould, "sand", 24, 15, (column, row) => {
        const [turn, up] = [(column / 24) * whole, (row / 14) * 0.998];
        const out = reach * (1 - up ** 1.9) ** 0.66 * (1 + 0.5 * lumps(Math.cos(turn) * 2.4 + at * 3, Math.sin(turn) * 2.4 + up * 2.2, variant + 2));
        return [x + Math.cos(turn) * out + 3 * Math.sin(up * 3 + at), y + Math.sin(turn) * out, up * high - 3];
    }, ([spotX, , z]) => blend(low, light, clamp(z / high + 0.7 * lumps(spotX / 7, z / 9, at), 0, 1)));
});

const barkTones = ["#d9c2a4", "#a9a097", "#b77a52", "#e6d6bd"].map(colourOf);
const barked = (mould: Mould, spots: readonly Vec[], thick: (share: number) => number, seed: number, around = 14, grain = 1): void => coated(mould, "clay", around, spots.length, (column, row) => {
    const [[x, y, z], from, to] = [spots[row], spots[Math.max(0, row - 1)], spots[Math.min(spots.length - 1, row + 1)]];
    const [wayX, wayZ] = [to[0] - from[0], to[2] - from[2]];
    const [turn, reach] = [(column / around) * whole, thick(row / (spots.length - 1)) / (Math.hypot(wayX, wayZ) || 1)];
    return [x + Math.cos(turn) * reach * wayZ, y + Math.sin(turn) * thick(row / (spots.length - 1)), z - Math.cos(turn) * reach * wayX];
}, ([x, y, z]) => {
    const patch = lumps((x + y * 0.6) / (7 * grain) + seed, z / (15 * grain), seed + 1);
    const tone = blend(barkTones[0], barkTones[3], clamp(0.5 + lumps(x / (3 * grain), z / (22 * grain), seed), 0, 1));
    return blend(blend(tone, barkTones[1], 0.85 * smooth(0.1, 0.2, patch)), barkTones[2], 0.8 * smooth(0.12, 0.22, -patch));
});
const sickles = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, seed: number, size = 1): void => {
    for (let puff = 0; puff < 4; puff++) {
        const [turn, share] = [puff * 1.9 + seed, 0.5 + 0.24 * luck(seed + 8, puff)];
        mould.blob(skin("foliage", "#ffffff", 1), x + Math.cos(turn) * wide * 0.46, y + Math.sin(turn) * wide * 0.3, z + high * (0.5 * luck(seed + 9, puff) - 0.3), wide * share, wide * share * 0.7, high * (0.8 + 0.4 * luck(seed + 6, puff)), 0.42, seed + puff, 1.2, 14);
    }
    const count = Math.round(20 + 22 * size);
    for (let leaf = 0; leaf < count; leaf++) {
        const [turn, far, long] = [luck(seed, leaf) * whole, 0.55 + 0.5 * luck(seed + 1, leaf), (7 + 7 * luck(seed + 2, leaf)) * size];
        const [atX, atY] = [x + Math.cos(turn) * wide * far, y + Math.abs(Math.sin(turn)) * wide * 0.66 * far];
        const top = z + high * (0.7 - 1.5 * luck(seed + 4, leaf));
        const swing = Math.cos(turn) * 4 * size + (luck(seed + 5, leaf) - 0.4) * 6 * size;
        mould.tube(skin("clay", leaf % 7 ? "#ffffff" : "#e0b896", leaf % 3 ? 2 : 1), [[atX, atY, top], [atX + swing * 0.4, atY + 2, top - long * 0.42], [atX + swing * 0.8, atY + 2.6, top - long]], (share) => size * (0.3 + 0.95 * Math.sin(share * 2.6 + 0.3)), 5);
    }
};

export const ghostGum = (variant: number): Mould => model(`outback ghostGum${variant % 3}`, (mould) => {
    const kind = variant % 3;
    const lean = [4, -7, 9][kind];
    const fork: Vec = [lean, 0, [46, 38, 52][kind]];
    barked(mould, splined([[0, 0, -3], [lean * 0.3, 0, 20], fork], 5), (share) => 6.2 - 2.6 * share + 3 * Math.max(0, 0.14 - share) * 7, variant);
    const tips = ([[[-26, 2, 78], [6, -4, 98], [34, 3, 80], [18, 6, 62]], [[-34, 2, 66], [-10, -3, 90], [18, 2, 82]], [[-14, 2, 92], [12, -4, 116], [38, 4, 92], [-30, 4, 70]]] as const)[kind];
    for (const [at, [x, y, z]] of tips.entries()) {
        barked(mould, splined([fork, [lean + (x - lean) * 0.42, y, fork[2] + (z - fork[2]) * 0.62], [x, y, z]], 4), (share) => 3.3 - 2.3 * share, variant + at, 9);
        sickles(mould, x, y, z + 5, 17 + 4 * luck(variant, at), 8.6, variant * 9 + at);
        if (at % 2 === 0) sickles(mould, x * 0.6 + lean * 0.4, y - 5, z - 7, 12, 6.6, variant * 9 + at + 40);
    }
});

export const oldGum = (): Mould => model("outback oldGum", (mould) => {
    const crotch: Vec = [-2, 0, 186];
    barked(mould, splined([[4, 0, -8], [8, 0, 26], [-2, 0, 100], [-2, 0, 212]], 9), (share) => (31 + 34 * Math.max(0, 0.3 - share) ** 1.6 * 4) * Math.sqrt(1 - 0.99 * clamp((share - 0.78) / 0.22, 0, 1) ** 2.6), 3, 30, 2.6);
    for (const [turn, long] of [[0.3, 62], [1.5, 44], [2.7, 66], [3.6, 40], [5.8, 46]]) mould.tube(clay("#c2a383"), curve([8 + Math.cos(turn) * 22, Math.sin(turn) * 20, 30], [8 + Math.cos(turn) * 40, Math.sin(turn) * 30, 8], [8 + Math.cos(turn) * long, Math.sin(turn) * long * 0.6, -5], 7), (share) => 15 - 10 * share, 12);
    const limbs: readonly (readonly [Vec[], number, number])[] = [
        [[crotch, [-52, 8, 268], [-104, 10, 338], [-178, 4, 384]], 22, 7],
        [[crotch, [14, -10, 290], [10, -12, 400], [30, -12, 520], [16, -10, 640]], 23, 9],
        [[crotch, [54, 6, 272], [112, 10, 352], [176, 6, 398], [236, 0, 442]], 23, 6],
        [[[8, -6, 330], [-24, 8, 412], [-86, 8, 452], [-150, 4, 520]], 12, 5],
        [[[76, 6, 306], [82, 12, 392], [52, 14, 448], [70, 8, 540]], 11, 4.6],
        [[[-104, 10, 338], [-126, 6, 420], [-196, 2, 470]], 9, 4],
        [[[14, -10, 460], [90, -14, 540], [160, -14, 590]], 10, 4],
    ];
    for (const [at, [spots, from, to]] of limbs.entries()) barked(mould, splined(spots, 7), (share) => from + (to - from) * share, at + 5, at < 3 ? 20 : 13, 1.8);
    for (const [at, [x, z, high, side]] of ([[-24, 150, 74, -1], [18, 118, 62, 1], [-8, 84, 52, -1], [26, 176, 58, 1], [2, 196, 40, 1], [-30, 92, 44, -1]] as const).entries()) mould.sheet(skin("wood", of(["#8f5b3d", "#a66f4b", "#7d4d36"], at), undefined, 2), 5, 12, (across, down) => {
        const [curl, wide] = [down * down * (13 + at * 2), 11 - 5 * down];
        return [x + side * curl * 0.9 + (across - 0.5) * wide * side, 26 + curl * 0.8 + 3 * Math.sin(across * 3), z - down * high + 5 * Math.sin(across * 5 + at) * down];
    });
    const pads: readonly (readonly [number, number, number, number, number])[] = [[-196, 6, 398, 46, 17], [-150, -4, 470, 50, 20], [-214, 0, 520, 54, 24], [-96, 8, 492, 44, 18], [-160, -8, 580, 60, 28], [-52, -10, 560, 50, 24], [14, -12, 652, 70, 32], [74, 10, 556, 48, 21], [160, -12, 604, 58, 26], [232, 2, 462, 44, 17], [196, -6, 516, 46, 20], [178, 10, 424, 30, 12], [30, 4, 500, 34, 14], [120, -10, 498, 34, 14], [-106, 0, 640, 60, 28], [110, -14, 670, 60, 28]];
    for (const [at, [x, y, z, wide, high]] of pads.entries()) sickles(mould, x, y, z, wide, high, at * 7 + 3, 2.1);
});

export const koala = (awake = false): Mould => model(`outback koala ${awake}`, (mould) => {
    const [fur, pale] = ["#8b8a95", "#cfc4bd"].map(clay);
    sculpt(mould, fur, 1.7, [egg(0, 0, 19, 18, 14, 19), egg(0, 7, 43, 15.6, 12.6, 13.4), ...both((side) => [...limb([[side * 13, 3, 30], [side * 17, 12, 22], [side * 6, 17, 19]], 5.8, 4.6, 2), bone([side * 11, 5, 8], [side * 13, 17, 5], 7.4, 5.4, 2)])], [
        { skin: pale, lumps: [egg(0, 15, 28, 9, 7, 10, 0), egg(0, 20, 36.4, 6, 4, 4, 0), ...both((side) => [egg(side * 14, 24, 4, 5, 4, 5, 0)])] },
    ]);
    for (const side of sides) {
        mould.blob(fur, side * 16.6, 3, 53, 8.6, 4.6, 8.4, 0.4, side + 4, 1.1, 20);
        mould.blob(pale, side * 16.8, 6.4, 52.6, 5.6, 2.6, 5.6, 0.45, side + 7, 1, 16);
        if (awake && side > 0) mould.ball(pupil, side * 7.6, 18.2, 46.6, 2.3, 1.7, 2.6);
        else mould.tube(pupil, [-0.8, -0.4, 0, 0.4, 0.8].map((share): Vec => [side * 7.6 + share * 3.4, 18.2 - Math.abs(share) * 0.6, 45.6 + share * share * 1.8]), 0.55, 6);
    }
    mould.blob(gloss("#3b3338"), 0, 20.2, 42.4, 3.7, 2.7, 5.4, 0, 1, 1, 16);
});

const [roo, rooPale] = ["#a07a58", "#e0c49c"].map(clay);
export const kangaroo = (): Mould => model("outback kangaroo", (mould) => {
    sculpt(mould, roo, 1.8, [egg(-6, 0, 26, 16, 12.6, 18), egg(3, 0, 38, 12.6, 11.6, 17), egg(5, 0, 58, 9.2, 8.6, 13), bone([7, 0, 66], [12, 0, 82], 6.2, 4.6), ...limb([[-17, 0, 17], [-36, 0, 8], [-58, 2, 4], [-78, 6, 4]], 8.4, 3.2), ...both((side) => [egg(1, side * 10, 22, 13, 6.4, 14), bone([9, side * 12, 13], [-6, side * 12, 6], 5, 4), bone([-6, side * 12, 3], [21, side * 12.6, 2.6], 3.7, 2.8, 2), ...limb([[8, side * 8, 62], [15, side * 10, 51], [23, side * 6.6, 53]], 3.7, 2.4, 2)])], [
        { skin: rooPale, lumps: [egg(15, 0, 44, 7.4, 8.4, 22, 0), egg(12, 0, 74, 4, 4.4, 8, 0)] },
        { skin: clay("#5d4636"), lumps: both((side) => [egg(24.6, side * 6.4, 53, 3.4, 3, 3, 0), egg(19, side * 12.6, 2.4, 5, 5, 3.4, 0)]) },
    ]);
    mould.tube(roo, Array.from({ length: 15 }, (_, step): Vec => { const turn = -1.5 + (step / 14) * 3; return [4 + 13.6 * Math.cos(turn), 11.6 * Math.sin(turn), 40.6 - 3.4 * Math.cos(turn)]; }), 1.9, 8);
});
const rooHead = (mould: Mould, fur: Skin, inner: Skin, cell: number): void => {
    sculpt(mould, fur, cell, [egg(1, 0, 6, 7.4, 6, 6.6), bone([4, 0, 5], [14.6, 0, 1.4], 4.8, 3.5), ...both((side) => [bone([-1.4, side * 3.6, 11], [-4.4, side * 7, 25], 2.5, 1.9, 1.5), egg(-3.2, side * 5.6, 18, 2.2, 3.2, 7.4, 1.5)])], [{ skin: inner, lumps: [egg(13, 0, -2, 7, 4, 3, 0), ...both((side) => [egg(-0.4, side * 6, 18.4, 2, 2.2, 6, 0)])] }]);
    eyes(mould, [1, 0, 6], [7.4, 6.2, 6.8], 0.86, 0.24, 1.6);
    mould.blob(pupil, 17.6, 0, 2.2, 1.7, 2.3, 1.6, 0, 0, 1, 12);
};
export const kangarooHead = (): Mould => model("outback kangarooHead", (mould) => rooHead(mould, roo, rooPale, 1.3));
export const joey = (): Mould => model("outback joey", (mould) => {
    const [fur, inner] = ["#b48c66", "#ecd3ac"].map(clay);
    sculpt(mould, fur, 1.4, [bone([-2, 0, -14], [0, 0, 3], 5.4, 4.2), ...both((side) => [bone([1, side * 4.6, -7], [7, side * 4, -5], 2.2, 1.8, 1.5)])]);
    rooHead(mould, fur, inner, 1.3);
});

const plume = (mould: Mould, tone: string, x: number, z: number, turn: number, long: number, wide: number): void => mould.tube(clay(tone), curve([x, 0, z], [x + Math.cos(turn) * long * 0.5, 0, z + Math.sin(turn) * long * 0.62], [x + Math.cos(turn - 0.5) * long, 0, z + Math.sin(turn - 0.5) * long], 6), (share) => wide * (0.5 + Math.sin(share * 2.7) * 0.6), 7);
export const cockatoo = (pose: "sit" | "call" | number): Mould => model(`outback cockatoo ${pose}`, (mould) => {
    const [feather, shade, yellow] = [clay("#e4d9c6"), clay("#cdbfa9"), "#e3ac2c"];
    const flies = typeof pose === "number";
    const [headX, headZ] = flies ? [13, 4.6] : [2.4, 28];
    sculpt(mould, feather, 1.2, flies ? [egg(0, 0, 0, 12, 5.6, 5.6), egg(headX, 0, headZ, 5.4, 5, 5.2)] : [egg(-1, 0, 14, 6.6, 6.4, 10.4), egg(headX, 0, headZ, 5.4, 5, 5.2), bone([-5, 0, 7], [-9, 0, -7], 3.6, 2.6, 2)]);
    if (flies) for (const side of sides) {
        const lift = Math.sin((pose / 6) * whole) * 0.8 + 0.16;
        mould.sheet(feather, 9, 5, (across, down) => [5 - down * (12 - 5 * across) - across * across * 7, side * (3 + across * 27 * Math.cos(lift)), 2 + across * 27 * Math.sin(lift) - down * 1.4], side);
        mould.tube(shade, [[-10, side * 2, 0], [-22, side * 4, 0]], (share) => 2.4 + share, 7);
    } else for (const side of sides) {
        mould.within(placed(moved(-2.4, side * 5.6, 14), spun(0.24, 1)), () => mould.blob(shade, 0, 0, 0, 5.6, 2, 10, 0.14, side + 3, 1.2, 14));
        mould.tube(clay("#5b5458"), [[0, side * 2.2, 4], [1, side * 2.4, -1.4]], 1.2, 6);
    }
    for (let feathered = 0; feathered < 5; feathered++) plume(mould, feathered % 2 ? "#f0c24a" : yellow, headX - 1.4 + feathered * 0.4, headZ + 3.6, pose === "call" ? 2.5 - feathered * 0.3 : 3 - feathered * 0.12, pose === "call" ? 13 : 9, 1.3);
    mould.blob(gloss("#4a4549"), headX + 5.4, 0, headZ - 0.8, 2.9, 1.9, 3.2, 0, 1, 1, 12);
    eyes(mould, [headX, 0, headZ], [5.5, 5.1, 5.3], 0.86, 0.26, 1);
});

export const cattleDog = (wag: number): Mould => model(`outback cattleDog ${wag}`, (mould) => {
    const [coat, blue, tan] = ["#6f7680", "#4a4f5c", "#c98a4f"].map(clay);
    const tail = curve([-10, 0, 5], [-17, wag * 5, 2], [-21, wag * 9, 10], 6);
    sculpt(mould, coat, 1.3, [bone([-4, 0, 7.6], [3.4, 0, 18], 7.2, 6), ...both((side) => [egg(-3.6, side * 5, 5.6, 6.2, 3.2, 5.6, 2), bone([5.2, side * 3.3, 15], [7.2, side * 3.6, 2.4], 2.7, 2.3, 2), egg(2.6, side * 6.2, 1.8, 3.6, 2.7, 2, 1.5), egg(8.4, side * 3.7, 1.8, 3.4, 2.7, 2, 1.5)]), bone([4, 0, 18], [7, 0, 25], 5.2, 4.6), ...limb(tail, 2.5, 1.8, 2.5)], [
        { skin: blue, lumps: [egg(-7, 0, 17, 7, 9, 8, 0), egg(...tail[6], 5, 5, 5, 0)] },
        { skin: tan, lumps: [egg(8, 0, 14, 4.6, 5, 6, 0), ...both((side) => [egg(8, side * 4.4, 4, 4.6, 3.4, 6, 0), egg(2, side * 7, 2, 5, 4, 4, 0)])] },
    ]);
    mould.tube(skin("cloth", "#c93f35"), Array.from({ length: 19 }, (_, step): Vec => [5.6 + Math.cos((step / 18) * whole) * 6, Math.sin((step / 18) * whole) * 6.2, 21 - Math.cos((step / 18) * whole) * 1.8]), 1.7, 8);
    mould.sheet(skin("cloth", "#c93f35"), 9, 7, (across, down) => [11.4 + 1.6 * Math.sin(across * 3.1) - down * 0.6, (across - 0.5) * 11 * (1 - down), 20 - down * 8.6]);
});
export const cattleDogHead = (isStartled = false): Mould => model(`outback cattleDogHead ${isStartled}`, (mould) => {
    const [coat, blue, tan, pale] = ["#777e88", "#454a57", "#cd8f54", "#e3d3bd"].map(clay);
    sculpt(mould, coat, 1.05, [egg(0, 0, 0, 7.2, 6.9, 6.7, 2.5), egg(6.8, 0, -2, 5.4, 3.9, 3.4), egg(6, 0, -5 - (isStartled ? 1.6 : 0.6), 4, 2.9, 1.5, 1)], [
        { skin: blue, lumps: both((side) => [egg(2, side * 6, 1.6, 6, 4.4, 5.6, 0)]) },
        { skin: tan, lumps: [egg(8, 0, -6, 6, 5, 3.2, 0), ...both((side) => [egg(5.6, side * 3.4, 5, 2, 1.6, 1.5, 0)])] },
        { skin: pale, lumps: [egg(6, 0, 5, 4, 1.6, 5, 1)] },
    ]);
    for (const side of sides) {
        sculpt(mould, blue, 0.9, [bone([-2, side * 4.4, 4.6], [-3, side * (isStartled ? 5.4 : 7), 12.4], 2.9, 0.9, 1)], [{ skin: clay("#d79f93"), lumps: [egg(0.4, side * 5.6, 8, 1.7, 1.7, 3, 0)] }]);
        if (isStartled) mould.ball(gloss("#f4e8d2"), 6.2, side * 3.9, 2.2, 1.5, 2, 2.2);
    }
    eyes(mould, [0, 0, 0], [isStartled ? 8.2 : 7.4, 7, 6.8], 0.62, 0.24, isStartled ? 1.2 : 1.55);
    mould.blob(pupil, 12, 0, -0.6, 1.8, 2.2, 1.6, 0, 0, 1, 12);
    if (!isStartled) mould.within(placed(moved(9.4, 1, -6.2), spun(0.7, 1)), () => mould.box(clay("#e58a86"), 0, 0, -4, 2, 3.6, 6.4, 0.9));
});

const iron = (mould: Mould, spotOf: (across: number, down: number) => Vec, wide: number, seed: number, tones: readonly [string, string]): void => {
    const [clean, rust] = tones.map(colourOf);
    const ribs = Math.round(wide / 5);
    mould.sheet(skin("painted", "#ffffff"), ribs * 5 + 1, 6, (across, down) => {
        const [x, y, z] = spotOf(across, down);
        mould.dye(blend(clean, rust, smooth(0.08, 0.34, lumps(x / 16 + seed, down * 1.4, seed) + 0.16 * down)));
        return [x, y, z + 0.8 * Math.sin(across * ribs * whole)];
    });
};
export const homestead = (): Mould => model("outback homestead", (mould) => {
    const [plank, trim, deck] = [skin("painted", "#e0c795"), skin("painted", "#f0dfba"), skin("wood", "#8c6a4c", undefined, 1)];
    for (let stump = 0; stump < 11; stump++) mould.box(skin("wood", "#6b4d38"), -115 + stump * 23, 38, -2, 5, 5, 11, 1);
    mould.box(skin("wood", "#4b3a30"), 0, -4, 0, 226, 74, 6, 1);
    for (let board = 0; board < 7; board++) mould.box(deck, 0, 11 + board * 5.2, 7, 240, 4.8, 3, 0.8);
    for (let row = 0; row < 9; row++) mould.box(plank, 0, -14 + (row % 2) * 0.3, 10 + row * 4.4, 210, 44, 4.8, 0.9);
    for (const x of [-76, -36, 44, 82]) {
        mould.box(trim, x, 8.4, 20, 21, 2.4, 23, 0.8);
        for (const side of sides) mould.box(skin("glass", side > 0 ? "#5d8693" : "#6d99a4"), x + side * 4.5, 9.4, 22.4, 7.6, 1.6, 18, 0.5);
        for (const side of sides) mould.box(skin("painted", "#4f7f78"), x + side * 14, 8.6, 20, 6.6, 1.6, 23, 0.6);
    }
    mould.box(trim, 4, 8.4, 10, 21, 2.4, 37, 0.8);
    mould.box(skin("painted", "#4f7f78"), 4, 9.4, 10, 16.6, 1.8, 33.6, 0.6);
    mould.box(skin("glass", "#3e4a52"), 4, 10.2, 27, 11.6, 1.4, 13, 0.6);
    mould.ball(brass, 10, 11, 25, 1.2);
    iron(mould, (across, down) => [(across - 0.5) * (124 + 104 * down), -16 + down * 38, 86 - down * 32], 228, 3, ["#a9b7b4", "#b5714d"]);
    for (const side of sides) iron(mould, (across, down) => [side * (62 + 52 * down), -16 + (across - 0.5) * side * -76 * down, 86 - down * 32], 76, 5 + side, ["#a9b7b4", "#b5714d"]);
    iron(mould, (across, down) => [(across - 0.5) * 246, 14 + down * 36, 51 - down * 9], 246, 9, ["#b4bfba", "#b06a48"]);
    mould.tube(skin("painted", "#9ba8a5"), [[-64, -16, 86.6], [64, -16, 86.6]], 2, 8);
    mould.tube(skin("painted", "#c9b48c"), [[-122, 50, 41], [122, 50, 41]], 1.7, 8);
    const posts = [-118, -78, -40, 48, 84, 118];
    for (const x of posts) {
        mould.box(trim, x, 46, 10, 3.6, 3.6, 32, 0.8);
        for (const side of sides) if (Math.abs(x + side * 8) < 118) mould.tube(trim, curve([x, 46, 33], [x + side * 3, 46, 39], [x + side * 9, 46, 40.4], 6), 0.9, 6);
    }
    for (const [from, to] of [[-118, -40], [48, 118]]) {
        for (const z of [22, 13]) mould.box(trim, (from + to) / 2, 46, z, to - from, 2, 1.8, 0.5);
        for (let rail = from + 5; rail < to; rail += 5.4) mould.box(trim, rail, 46, 14, 1.4, 1.2, 9, 0.4);
    }
    for (const [at, z] of [6, 2].entries()) mould.box(deck, 4, 52 + at * 6, z - 3, 40, 8, 4, 0.9);
    mould.box(skin("stone", "#a5583c"), -84, -26, 60, 15, 13, 38, 1.4);
    mould.box(skin("stone", "#bb6c4c"), -84, -26, 95, 18, 16, 4, 1);
    for (const x of [-94, 66]) {
        mould.tube(dark, [[x, 40, 41], [x, 40, 38]], 0.5, 5);
        mould.lathe(skin("glow", "#ffc46a", undefined), x, 40, 31, eased([[0, 0], [2.6, 0.6], [3.2, 4], [1.8, 7], [0, 7]], 1), 12);
        mould.lathe(dark, x, 40, 37, eased([[0, 0], [5, 0], [1.4, 3], [0, 3]], 0.5), 14);
    }
});

export const waterTank = (): Mould => model("outback waterTank", (mould) => {
    const [clean, rust] = ["#a7b3b1", "#a8623f"].map(colourOf);
    for (const [x, y] of [[-17, -12], [17, -12], [-17, 12], [17, 12]]) mould.tube(skin("wood", "#7c5a41"), [[x, y, -3], [x, y, 14]], 2.8, 8);
    mould.box(skin("wood", "#8c6a4c"), 0, 0, 13, 52, 48, 4, 1);
    coated(mould, "painted", 40, 33, (column, row) => {
        const [turn, z] = [(column / 40) * whole, 17 + row * 1.25];
        const reach = 22 + (row % 4 < 2 ? 0.7 : -0.4);
        return [Math.cos(turn) * reach, Math.sin(turn) * reach, z];
    }, ([x, y, z]) => blend(clean, rust, smooth(0.05, 0.3, lumps((x + y) / 9, z / 15, 4) + (z < 26 ? 0.14 : 0))));
    mould.lathe(skin("painted", "#b9c3bf"), 0, 0, 56, eased([[24, 0], [24, 2], [0, 10]], [0, 1, 0]), 40);
    mould.tube(brass, [[21, 8, 21], [27, 10, 21], [28, 10, 17]], 1.3, 7);
});
export const pumpTower = (): Mould => model("outback pumpTower", (mould) => {
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    const frame = skin("metal", "#a59a8c");
    for (const [x, y] of legs) mould.tube(frame, [[x * 17, y * 17, -4], [x * 2.6, y * 2.6, 112]], 1.6, 6);
    for (let level = 0; level < 5; level++) for (let side = 0; side < 4; side++) {
        const [low, high] = [17 - level * 2.8, 17 - (level + 1) * 2.8];
        const [[ax, ay], [bx, by]] = [legs[side], legs[(side + 1) % 4]];
        mould.tube(frame, [[ax * high, ay * high, (level + 1) * 22], [bx * high, by * high, (level + 1) * 22]], 0.9, 5);
        mould.tube(frame, [[ax * low, ay * low, level * 22], [bx * high, by * high, (level + 1) * 22]], 0.7, 4);
    }
    mould.tube(steel, [[0, 0, 0], [0, 0, 112]], 1.1, 6);
    mould.box(steel, 0, 0, 111, 8, 12, 8, 1.8);
    mould.tube(steel, [[4, -3, 115], [40, -14, 115]], 1, 6);
    facade(mould, 46, -14, 115, () => mould.slab(skin("painted", "#b5482f"), [[[-13, -4], [12, -11], [12, 11], [-13, 4]]], -0.8, 1.6, 0.6));
});
export const pumpWheel = (mould: Mould, phase: number): void => mould.within(spun((phase / 16) * whole), () => {
    for (let sail = 0; sail < 16; sail++) mould.within(spun((sail / 16) * whole), () => mould.within(placed(moved(21, 0, 0), spun(0.5, 0)), () => mould.slab(skin("metal", sail % 8 ? "#c3c8c4" : "#c4573a"), [[[-10, -2], [11, -4.6], [11, 4.6], [-10, 2]]], -0.6, 1.2, 0.5)));
    for (const reach of [13, 28]) mould.tube(steel, Array.from({ length: 33 }, (_, step): Vec => [Math.cos((step / 32) * whole) * reach, Math.sin((step / 32) * whole) * reach, -1]), 0.8, 5);
    mould.lathe(steel, 0, 0, -2, eased([[0, 0], [5, 0], [4, 5], [0, 6]], [0, 0.8, 1.6, 0]), 16);
});

export const drumGrill = (): Mould => model("outback drumGrill", (mould) => {
    const [red, sooty] = [skin("painted", "#b03f2a"), skin("metal", "#4a4143")];
    const [half, reach, top] = [114, 45, 150];
    for (const x of sides) {
        for (const y of sides) mould.tube(dark, [[x * 82, y * 27, 118], [x * 98, y * 37, 0]], 4.4, 9);
        mould.tube(dark, [[x * 92, -34, 38], [x * 92, 34, 38]], 3, 8);
    }
    for (let slat = 0; slat < 5; slat++) mould.box(skin("wood", slat % 2 ? "#8c6343" : "#9c7150", undefined, 1), 0, -26 + slat * 13, 38, 190, 11, 4, 1.2);
    for (const [at, [x, y, z]] of ([[-46, 8, 51], [-28, -8, 51], [-38, 2, 66], [-12, 10, 50]] as const).entries()) {
        mould.tube(skin("wood", of(["#7a5238", "#8c6343"], at), undefined, 1), [[x - 32, y, z], [x + 32, y + 3, z]], 8.4, 12);
        for (const side of sides) mould.tube(skin("wood", "#c99d68"), [[x + side * 38, y + (side > 0 ? 3 : 0), z], [x + side * 40.8, y + (side > 0 ? 3 : 0), z]], 6.4, 12);
    }
    mould.blob(skin("cloth", "#d9c39a"), 48, 4, 58, 21, 13, 17, 0.1, 3, 1.4);
    mould.box(skin("cloth", "#b8553b"), 48, 16, 50, 24, 4, 14, 1.4);
    const drum = (coat: Skin, wide: number, far: number, turned: number): void => mould.sheet(coat, 33, 19, (across, down) => {
        const [x, turn] = [(across - 0.5) * 2 * wide, Math.PI * (1 + down)];
        const rib = far + (Math.abs(Math.abs(x) - 42) < 4 ? 2.4 * Math.cos(((Math.abs(x) - 42) / 4) * (Math.PI / 2)) : 0);
        return [x, -Math.cos(turn) * rib, top + Math.sin(turn) * rib];
    }, turned);
    drum(red, half, reach, 1);
    drum(sooty, half - 2, reach - 3, -1);
    for (const side of sides) {
        mould.within(placed(moved(side * half, 0, top), spun((side * Math.PI) / 2), spun(-Math.PI / 2, 0)), () => mould.slab(red, [Array.from({ length: 21 }, (_, step): Flat => [Math.cos((step / 20) * Math.PI) * reach, Math.sin((step / 20) * Math.PI) * reach])], -2, 4, 1.4));
        mould.tube(steel, [[side * half, -reach, top], [side * half, reach, top]], 2.6, 9);
        mould.tube(steel, [[-half, side * reach, top], [half, side * reach, top]], 2.6, 9);
    }
    for (let coal = 0; coal < 74; coal++) {
        const [x, y] = [(luck(coal, 1) - 0.5) * 204, (luck(coal, 2) - 0.5) * 66];
        const hot = luck(coal, 3);
        mould.blob(hot > 0.42 ? { kind: "glow", colour: of(["#ff7326", "#ff9434", "#f2541f"], coal), glow: 0.62 } : skin("stone", hot > 0.2 ? "#4c3f3d" : "#a0887c"), x, y, top - 23 + 5 * luck(coal, 4), 8 + 4 * luck(coal, 5), 7.4, 5.6, 0.3, coal, 1, 9);
    }
    for (let bar = 0; bar < 27; bar++) mould.tube(steel, [[-108 + bar * 8.3, -reach, top - 1], [-108 + bar * 8.3, reach, top - 1]], 0.95, 5);
    const sausage = (x: number, y: number, turn: number, at: number): void => mould.within(placed(moved(x, y, top + 5), spun(turn)), () => {
        mould.tube(skin("enamel", of(["#a34a2a", "#b4582f", "#93402a"], at)), curve([-17, 0, 0], [0, 6, 0], [17, 0, 0], 9), (share) => 5.4 * Math.sin(0.35 + share * 2.44) ** 0.4, 12);
        for (const along of [-8, 0, 8]) mould.box(skin("clay", "#5d2a1d"), along, 2.6, 4.2, 1.6, 6, 1.4, 0.5);
    });
    for (const [at, [x, y, turn]] of ([[-84, -18, 0.2], [-82, 0, 0.1], [-86, 18, 0.24], [-44, 20, -0.1], [-46, -20, 0.05]] as const).entries()) sausage(x, y, turn, at);
    for (const [x, y, turn] of [[-6, -14, 0.3], [2, 17, -0.5]]) mould.within(placed(moved(x, y, top), spun(turn)), () => {
        const loop = (grown: number): Flat[] => Array.from({ length: 18 }, (_, step): Flat => { const way = (step / 18) * whole; return [Math.cos(way) * 21 * grown * (1 + 0.16 * Math.sin(way * 2)), Math.sin(way) * 12 * grown * (1 + 0.2 * Math.cos(way * 3))]; });
        mould.slab(skin("clay", "#e3b78c"), [loop(1)], 0, 6, 2);
        mould.slab(skin("clay", "#8b3f2c"), [loop(0.86)], 1, 6.4, 1.6);
        for (const along of [-9, 0, 9]) mould.box(skin("clay", "#4f2620"), along, 0, 7, 2, 14, 1, 0.4);
    });
    for (const [x, turn] of [[44, 1.35], [62, 1.5]]) mould.within(placed(moved(x, 0, top + 6.4), spun(turn)), () => {
        mould.tube(skin("clay", "#c99a2e"), [[-20, 0, 0], [20, 0, 0]], (share) => 6.4 - 2 * share, 12);
        for (let grain = 0; grain < 90; grain++) { const [along, way] = [-20 + Math.floor(grain / 9) * 4.2, ((grain % 9) / 8) * Math.PI]; mould.ball(skin("enamel", grain % 13 ? "#f0bf3f" : "#a8702a"), along, Math.cos(way) * (6.2 - (along + 20) * 0.045), Math.sin(way) * (6.2 - (along + 20) * 0.045), 2.1, 1.5, 1.5); }
    });
    for (const [at, y] of [-20, 4, 24].entries()) {
        mould.tube(steel, [[72, y, top + 5], [112, y + 2, top + 5]], 0.8, 5);
        for (let piece = 0; piece < 5; piece++) mould.box(skin("clay", of(["#a4482f", "#d99a2f", "#6f8f3a", "#a4482f", "#c94f38"], piece + at)), 77 + piece * 7, y + piece * 0.4, top + 1, 6, 8, 8, 2);
    }
    mould.box(skin("wood", "#a87b50", undefined, 1), 143, 0, top - 9, 54, 62, 5, 2);
    mould.tube(dark, [[114, 0, top - 30], [160, 0, top - 9]], 2.6, 8);
    mould.lathe(skin("enamel", "#e6d8bb"), 146, 8, top - 4, eased([[0, 0], [12, 0], [19, 3], [18, 4.4], [0, 2.4]], [0, 1, 0.6, 0.6, 0]), 26);
    for (const [x, y] of [[139, 6], [152, 12], [147, 1]]) mould.blob(skin("clay", "#cf9350"), x, y, top + 4, 8, 7, 6, 0.06, x, 1, 14);
    for (const [x, tone, cap] of [[126, "#b93424", "#e6d8bb"], [134, "#d8a12f", "#b93424"]] as const) mould.lathe(skin("enamel", tone), x, -18, top - 4, eased([[0, 0], [5.4, 0], [5.4, 15], [2, 21], [1, 27], [0, 27]], [0, 1.4, 3, 2, 0.6, 0]), 14), mould.ball(clay(cap), x, -18, top + 18, 2.2, 2.2, 2.4);
    mould.tube(dark, [[-114, -16, top - 14], [-130, -16, top - 12], [-130, 16, top - 12], [-114, 16, top - 14]], 2.4, 8);
    mould.tube(skin("wood", "#8c6343"), [[-130, -11, top - 12], [-130, 11, top - 12]], 4.4, 10);
    for (const side of sides) mould.tube(steel, curve([-128 + side * 2, 20, top - 12], [-128 + side * 6, 24, top - 44], [-128 + side * 1.4, 22, top - 70], 8), 1.4, 6);
});

export const coolBox = (): Mould => model("outback coolBox", (mould) => {
    const [body, cream, ice] = [skin("painted", "#2f7f92"), skin("painted", "#eadcc0"), skin("glass", "#d6e9ea")];
    mould.box(body, 0, 0, 0, 58, 36, 27, 4);
    for (const side of [-1, 1]) { mould.box(cream, 0, side * 16.6, 25, 60, 5.4, 6, 2); mould.box(cream, side * 27.6, 0, 25, 5.4, 37, 6, 2); mould.tube(steel, curve([side * 29, -9, 20], [side * 37, 0, 20], [side * 29, 9, 20], 8), 1.4, 7); }
    mould.within(placed(moved(0, -20, 30), spun(1.15, 0)), () => { mould.box(cream, 0, -18, 0, 61, 38, 6, 3); mould.box(body, 0, -18, 5, 48, 27, 2.6, 1.2); });
    for (let cube = 0; cube < 46; cube++) mould.within(placed(moved((luck(cube, 1) - 0.5) * 46, (luck(cube, 2) - 0.5) * 24, 23 + 5 * luck(cube, 3)), spun(cube), spun(cube * 0.7, 0)), () => mould.box(ice, 0, 0, -3, 7, 6.4, 6, 1.4));
    for (const [at, [x, y, lean]] of ([[-18, 2, -0.2], [-9, -5, 0.14], [2, 4, 0.1], [13, -4, -0.16], [20, 5, 0.24]] as const).entries()) mould.within(placed(moved(x, y, 22), spun(lean, 1)), () => {
        mould.lathe(skin("enamel", of(["#6f4322", "#4f7a3c", "#6f4322", "#c7532f", "#4f7a3c"], at)), 0, 0, 0, eased([[0, 0], [4.4, 0], [4.4, 11], [1.9, 16], [1.8, 23], [0, 23]], [0, 1, 2.4, 1.4, 0.4, 0]), 12);
        mould.lathe(skin("metal", "#d9b04a"), 0, 0, 22, eased([[0, 0], [2.4, 0], [2.2, 2.4], [0, 2.6]], 0.5), 10);
    });
});

export const ute = (): Mould => model("outback ute", (mould) => {
    const [paint, cream, glass, tyre] = [skin("painted", "#ffffff", 1), skin("painted", "#ead9b4"), skin("glass", "#48636f"), skin("felt", "#3d383b")];
    const bodied = (coat: Skin, lumps: Parameters<typeof sculpt>[3]): void => sculpt(mould, coat, 2.4, lumps);
    bodied(paint, [block(-2, 0, 34, 204, 78, 26, 8), block(64, 0, 45, 74, 70, 17, 8), block(-62, 0, 43, 84, 78, 17, 5), { ...block(-62, 0, 50, 74, 66, 22, 3), cuts: true }, ...both((side) => [{ ...bone([64, side * 28, 20], [64, side * 60, 20], 19), cuts: true, soft: 1 }, { ...bone([-62, side * 28, 20], [-62, side * 60, 20], 19), cuts: true, soft: 1 }])]);
    bodied(paint, [block(4, 0, 58, 62, 68, 40, 13), block(6, 0, 52, 72, 66, 14, 6)]);
    mould.box(cream, 4, 0, 77, 50, 58, 4, 2);
    mould.within(placed(moved(33.4, 0, 53), spun(-0.22, 1)), () => mould.box(glass, 0, 0, 0, 3, 56, 19, 1.4));
    mould.box(glass, -27, 0, 56, 2.4, 50, 14, 1);
    for (const side of sides) {
        for (const [x, wide] of [[17, 22], [-9, 22]]) mould.box(glass, x, side * 33.4, 55, wide, 2, 15, 1);
        mould.box(cream, -2, side * 38.6, 30, 200, 2, 3.4, 0.8);
        mould.tube(steel, [[8, side * 34.4, 24], [8, side * 34.4, 53]], 0.5, 4);
        mould.box(steel, 2, side * 35, 44, 7, 2, 2, 0.6);
        mould.tube(dark, [[30, side * 33, 54], [32, side * 42, 56]], 1, 6);
        mould.box(steel, 32, side * 44, 52, 3, 8, 10, 1.4);
        for (const x of [64, -62]) {
            const wheel = (coat: Skin, reach: number, from: number, to: number, sidesOf = 28): void => mould.within(placed(moved(x, side * from, 16), spun((-side * Math.PI) / 2, 0)), () => mould.lathe(coat, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, to - from], [0, to - from]], [0, 2.4, 2.4, 0]), sidesOf));
            wheel(tyre, 17, 24, 38);
            wheel(cream, 9.4, 30, 39.4, 22);
            wheel(steel, 4.6, 30, 41, 16);
        }
        mould.within(placed(moved(100, side * 27, 40), spun(Math.PI / 2, 1)), () => { mould.lathe(steel, 0, 0, 0, eased([[0, 0], [9, 0], [8.4, 3.4], [0, 3.4]], [0, 0.6, 1, 0]), 22); mould.lathe(skin("glow", "#ffeec0"), 0, 0, 1.6, eased([[0, 0], [6.6, 0], [4, 3.6], [0, 4.4]], 0.6), 18); });
        mould.box(skin("enamel", "#e08a2c"), 101, side * 27, 25, 3, 8, 4, 1.2);
        mould.tube(steel, [[104, side * 20, 14], [110, side * 20, 24], [109, side * 20, 50]], 2.6, 8);
    }
    for (let slot = 0; slot < 5; slot++) mould.box(slot % 2 ? dark : steel, 100, 0, 31 + slot * 4, 3, 36, 3.6, 0.8);
    mould.tube(steel, [[106, -39, 22], [110, -30, 22], [110, 30, 22], [106, 39, 22]], 4.2, 10);
    mould.tube(steel, [[109, -20, 50], [109, 20, 50]], 2.6, 8);
    mould.box(steel, -104, 0, 16, 5, 76, 7, 2);
    mould.box(cream, 111.6, 0, 18.4, 1.6, 22, 7, 0.6);
    for (let slat = 0; slat < 7; slat++) mould.box(skin("wood", of(["#9c7150", "#8c6343", "#a87b56"], slat), undefined, 1), -62, -27 + slat * 9, 38, 74, 8.4, 3, 0.8);
});

export const kangarooSign = (): Mould => model("outback kangarooSign", (mould) => {
    mould.tube(steel, [[0, 0, -4], [0.6, 0, 58]], 1.6, 8);
    facade(mould, 0.6, 2.4, 60, () => mould.within(spun(Math.PI / 4 + 0.06), () => {
        mould.slab(skin("painted", "#3a3230"), [[[-17, -17], [17, -17], [17, 17], [-17, 17]]], -1.4, 2.4, 1);
        mould.slab(skin("painted", "#e3a71f"), [[[-15.4, -15.4], [15.4, -15.4], [15.4, 15.4], [-15.4, 15.4]]], 0, 2, 0.8);
    }));
    const shape: Flat[] = [[13, -11], [16, -9.6], [15.4, -8], [11, -7], [8, -3.4], [10, 0], [9.6, 1.4], [6, -0.4], [3, 3], [2, 6], [6.4, 10], [6, 11.4], [0, 8.6], [-2.4, 5], [-7, 4.4], [-13, 7.4], [-17, 7], [-12, 3.6], [-7, -0.6], [-2, -5], [4, -7], [8, -10], [8.6, -14], [10, -11.4], [11.4, -14.4]];
    facade(mould, 0.6, 4.6, 60, () => mould.slab(skin("painted", "#33292a"), [shape.map(([x, y]): Flat => [x * 0.84, y * 0.84])], 0, 0.9, 0.3));
});

export const spinifex = (variant: number): Mould => model(`outback spinifex${variant % 3}`, (mould) => {
    const kind = variant % 3;
    mould.blob(skin("grass", "#8b8348"), 0, 0, 0, 12, 10, 7, 0.3, kind, 1.4, 14);
    for (let leaf = 0; leaf < 64; leaf++) {
        const [turn, up, long] = [leaf * 2.4 + kind, 0.18 + 1.2 * luck(kind, leaf), 15 + 8 * luck(kind + 1, leaf)];
        const [out, high] = [Math.cos(up) * long, Math.sin(up) * long * 0.9];
        mould.tube(clay(of(["#b3a45c", "#9a9450", "#c9b873", "#868747"], leaf)), [[Math.cos(turn) * out * 0.3, Math.sin(turn) * out * 0.26, high * 0.36], [Math.cos(turn) * out, Math.sin(turn) * out * 0.86, high]], (share) => 1.1 - 0.86 * share, 4);
    }
});
export const kangarooPaw = (variant: number): Mould => model(`outback kangarooPaw${variant % 3}`, (mould) => {
    for (let leaf = 0; leaf < 9; leaf++) blade(mould, skin("grass", of(["#6f8a45", "#5f7a3c", "#83994f"], leaf)), (luck(variant, leaf) - 0.5) * 8, (luck(variant + 2, leaf) - 0.5) * 6, -3, leaf * 0.7 + variant, 12 + 10 * luck(variant + 3, leaf), 18 + 9 * luck(variant + 5, leaf), 1.9);
    for (let stem = 0; stem < 3 + (variant % 2); stem++) {
        const [turn, high] = [stem * 2.1 + variant, 38 + 16 * luck(variant + 6, stem)];
        const [x, y] = [Math.cos(turn) * 10, Math.sin(turn) * 7];
        mould.tube(clay("#8f2f28"), curve([x * 0.2, y * 0.2, 0], [x * 0.4, y * 0.4, high * 0.7], [x, y, high], 7), 0.9, 6);
        for (let claw = 0; claw < 7; claw++) {
            const [side, up] = [claw % 2 ? 1 : -1, high - 9 + claw * 2.1];
            const base: Vec = [x - (high - up) * 0.06 * Math.cos(turn), y, up];
            mould.tube(clay(variant % 3 === 1 ? "#c9862c" : "#b53a2c"), curve(base, [base[0] + side * 4, y + 1, up + 1], [base[0] + side * 5.4, y + 2, up + 7], 5), (share) => 1.1 + 0.5 * Math.sin(share * 3), 6);
            mould.ball(clay(variant % 3 === 1 ? "#e8c24a" : "#8fa844"), base[0] + side * 5.6, y + 2, up + 7.6, 1.7, 1.6, 1.4);
        }
    }
});
export const desertPea = (variant: number): Mould => model(`outback desertPea${variant % 3}`, (mould) => {
    for (let leaf = 0; leaf < 30; leaf++) { const [turn, far] = [leaf * 2.4 + variant, 4 + 15 * luck(variant, leaf)]; mould.ball(skin("foliage", of(["#8ea07a", "#7b9068", "#a0ae88"], leaf)), Math.cos(turn) * far, Math.sin(turn) * far * 0.8, 1.6 + 1.6 * luck(variant + 1, leaf), 3.6, 2.4, 1.1); }
    for (let bloom = 0; bloom < 5 + variant; bloom++) {
        const [turn, far] = [bloom * 1.9 + variant * 0.7, 3 + 9 * luck(variant + 2, bloom)];
        mould.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far * 0.8, 6), spun((luck(variant + 4, bloom) - 0.5) * 1.2)), () => {
            mould.tube(gloss("#c92a26"), curve([0, 1, 1], [0, 0, 7], [0, 2, 11], 7), (share) => 0.6 + 3 * Math.sin(share * 2.9 + 0.1), 9);
            mould.tube(gloss("#d8362b"), curve([0, 1, 1], [0, 6, 1], [0, 8, -4], 7), (share) => 0.6 + 2.5 * Math.sin(share * 2.9 + 0.1), 9);
            mould.ball(pupil, 0, 3, 2.4, 2.5, 2.1, 2.3);
        });
    }
});
export const sprinkler = (): Mould => model("outback sprinkler", (mould) => {
    for (let foot = 0; foot < 3; foot++) mould.tube(dark, curve([0, 0, 7], [Math.cos(foot * 2.1) * 9, Math.sin(foot * 2.1) * 9, 6], [Math.cos(foot * 2.1) * 13, Math.sin(foot * 2.1) * 13, 0], 6), 1.7, 7);
    mould.lathe(brass, 0, 0, 4, eased([[0, 0], [5, 0], [4.4, 7], [2.6, 9], [2.6, 14], [0, 14]], [0, 1, 1.4, 1, 0.8, 0]), 16);
});
