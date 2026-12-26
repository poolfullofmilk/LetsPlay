import { seeded } from "../Random.ts";
import { clay, gloss } from "./Clay.ts";
import { model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf } from "./Outdoors.ts";
import { brass, luck, whole } from "./Props.ts";

const skin = (kind: Kind, colour: string, tint?: 1 | 2): Skin => ({ kind, colour, tint });
const steel = gloss("#39443f");
const cream = skin("cloth", "#e6d5b2");
const red = skin("cloth", "#b8402f");
const paint = gloss("#a83d2c");

const lobes = [1.12, 0.66, 0.5, 0.74, 1, 0.68, 0.46, 0.6, 0.76, 0.44, 0.34];
const leafLoop = (kind: number, reach: number): Flat[] =>
    kind % 3
        ? Array.from({ length: 12 }, (_, at): Flat => [Math.cos((at / 12) * whole) * reach * 1.1, Math.sin((at / 12) * whole) * reach * (kind % 3 > 1 ? 0.76 : 0.5) * (1 - 0.3 * Math.cos((at / 12) * whole))])
        : Array.from({ length: 20 }, (_, at): Flat => [Math.cos((at / 20) * whole) * reach * lobes[at > 10 ? 20 - at : at], Math.sin((at / 20) * whole) * reach * lobes[at > 10 ? 20 - at : at]]);
export const autumnLeaf = (kind: number): Mould => model(`park leaf${kind % 3}`, (mould) => {
    mould.slab(skin("clay", "#ffffff", 1), [leafLoop(kind, 7)], 0.2, 1, 0.5);
    mould.tube(skin("clay", "#c4c4c4", 1), [[4, 0, 1.4], [-6, 0, 1.4], [-11, 1.4, 0.8]], 0.5, 5);
});
export const leafHeap = (variant: number): Mould => model(`park heap${variant % 3}`, (mould) => {
    mould.blob(skin("foliage", "#8f4c25"), 0, 0, 1, 27, 23, 15, 0.3, variant * 3, 1.8, 26);
    for (let at = 0; at < 110; at++) {
        const [share, turn] = [Math.sqrt((at + 0.5) / 110), at * 2.39996 + variant];
        const far = share * (1.06 + 0.24 * luck(variant, at));
        mould.within(placed(moved(Math.cos(turn) * 27 * far, Math.sin(turn) * 23 * far, 1.4 + 15 * Math.sqrt(Math.max(0, 1 - far * far))), spun(turn), spun(share * 0.9, 1), spun(at)), () => mould.slab(clay(of(["#b9602c", "#cf8a34", "#a34a28", "#d8a63f", "#8f8a3a"], at * 7)), [leafLoop(at, 6)], 0, 0.9, 0.4));
    }
});

export const crownHigh = 52;
export const crownReach = 50;
export const roundCrown = (variant: number): Mould => model(`park crown${variant}`, (mould) => {
    const kind = variant % 3;
    const random = seeded(variant * 9 + 5);
    const tone = (light: number, tint: 1 | 2 = 1): Skin => skin("foliage", `rgb(${light}, ${light}, ${light})`, tint);
    mould.tube(skin("wood", "#6f5138"), [[0, 0, -3], [1, 0, 14], [0, 0, 36]], (share) => 6.6 - 2.6 * share + 4 * (1 - share) ** 6, 10);
    mould.ball(tone(104), 0, 0, crownHigh, 41);
    const boughs = [21, 29, 24][kind];
    for (let at = 0; at < boughs; at++) {
        const [up, turn] = [1 - (1.68 * (at + 0.5)) / boughs, at * 2.39996 + variant];
        const out = Math.sqrt(1 - up * up);
        const way: Vec = [Math.cos(turn) * out, Math.sin(turn) * out, up];
        const reach = [18, 15, 16.6][kind] * (0.84 + 0.3 * luck(variant, at));
        const [x, y, z] = way.map((part) => part * (crownReach + 0.6 - reach));
        const [light, tint] = [146 + 66 * luck(variant + 4, at), luck(variant + 9, at) > 0.68 ? 2 : 1] as const;
        mould.blob(tone(light, tint), x, y, crownHigh + z, reach, reach, reach * 0.94, 0.4, at * 3.1 + variant * 7, 2.8, 20);
        for (let leaf = 0; leaf < 15; leaf++) {
            const [aX, aY, aZ] = way.map((part) => part * 0.9 + random() * 2 - 1);
            const far = Math.hypot(aX, aY, aZ) || 1;
            const [atX, atY, atZ] = [x + (aX / far) * reach, y + (aY / far) * reach, z + (aZ / far) * reach];
            if (Math.hypot(atX, atY, atZ) > crownReach + 0.4) continue;
            mould.within(placed(moved(atX, atY, crownHigh + atZ), spun(Math.atan2(aY, aX)), spun(Math.acos(aZ / far) - 0.35, 1), spun(leaf * 1.7)), () => {
                mould.wear(tone(Math.min(255, light + 24 + 30 * random()), leaf % 6 ? tint : 2));
                const loop = leafLoop(kind, 5.2 - 0.6 * kind);
                mould.weave(loop.length, 2, (corner, row) => void (row ? mould.corner(loop[corner][0], loop[corner][1], 0, 0, 0, 1) : mould.corner(0, 0, 1.5, 0, 0, 1)), true);
            });
        }
    }
});

export const parkPillar = (): Mould => model("park pillar", (mould) => {
    const stone = skin("stone", "#ffffff", 1);
    mould.box(stone, 0, 0, -2, 25, 25, 9, 1.6);
    mould.box(stone, 0, 0, 6, 20, 20, 48, 1.4);
    mould.box(stone, 0, 0, 53, 27, 27, 6, 1.8);
    mould.lathe(stone, 0, 0, 59, eased([[0, 0], [7, 0], [4, 4], [10, 11], [9, 18], [0, 22]], [0, 1, 1.4, 4, 4, 0]), 20);
});
export const compassRose = (): Mould => model("park compass", (mould) => {
    mould.lathe(skin("stone", "#a0937c"), 0, 0, 0, eased([[0, 0], [60, 0], [60, 2.4], [0, 2.4]], [0, 0.6, 0.8, 0]), 72);
    for (let ray = 0; ray < 16; ray++) {
        const [turn, reach] = [((ray >> 1) / 8) * whole, ray & 2 ? 31 : 55];
        const side = turn + (ray & 1 ? 1 : -1) * (Math.PI / 8);
        mould.slab(skin("stone", ray & 1 ? "#d2c5a8" : "#85745d"), [[[0, 0], [Math.cos(turn) * reach, Math.sin(turn) * reach], [Math.cos(side) * 14, Math.sin(side) * 14]]], 1.8, 1.4 + (ray & 2 ? 0 : 0.4), 0.3);
    }
    mould.lathe(brass, 0, 0, 2.6, eased([[0, 0], [11, 0], [10, 1.6], [6, 1.8], [5, 3], [0, 3.4]], [0, 0.6, 0.6, 0.6, 1, 0]), 32);
});
export const advertColumn = (): Mould => model("park column", (mould) => {
    const green = gloss("#3d5c49");
    mould.lathe(green, 0, 0, -1, eased([[0, 0], [23, 0], [22, 9], [18, 12], [18, 80], [21, 83], [24, 88], [24, 93], [18, 96], [16, 104], [9, 113], [3, 118], [2, 124], [0, 128]], [0, 1.4, 2, 1, 1, 1, 1, 1, 2, 5, 5, 2, 1, 0]), 36);
    for (const z of [13, 79]) mould.tube(brass, ringOf(18.6, z, 30), 0.9, 6);
    for (let leaf = 0; leaf < 12; leaf++) mould.ball(brass, Math.cos(leaf * 0.5236) * 23, Math.sin(leaf * 0.5236) * 23, 96, 2.2, 2.2, 3);
    const bill = (from: number, broad: number, low: number, high: number, tone: string, out: number): void => mould.sheet(skin("paper", tone), 9, 2, (across, down) => [Math.cos(from + across * broad) * (18 + out), Math.sin(from + across * broad) * (18 + out), high + (low - high) * down], -1);
    for (const [at, [sheet, mark, sign]] of ([["#d58a35", "#7c3527", "#f0dfb2"], ["#e8d9b3", "#3f7480", "#b8402f"], ["#38596a", "#e2b24a", "#e8d9b3"], ["#b8402f", "#eed9a4", "#33424a"], ["#d9c074", "#5f7d4a", "#8f3b2b"]] as const).entries()) {
        const from = -0.42 + at * 0.82;
        bill(from, 0.7, 20, 74, sheet, 0.5);
        bill(from + 0.13, 0.44, 40, 66, mark, 0.9);
        bill(from + 0.24, 0.22, 47, 60, sign, 1.3);
        for (const z of [27, 33]) bill(from + 0.1, z > 30 ? 0.5 : 0.36, z, z + 3, mark, 0.9);
    }
});

export const carouselRoof = (): Mould => model("park carouselRoof", (mould) => {
    for (let strip = 0; strip < 16; strip++) mould.within(spun((strip / 16) * whole), () => {
        const cloth = strip % 2 ? cream : red;
        mould.lathe(cloth, 0, 0, 0, eased([[89, -1], [89, 1], [54, 17], [22, 36], [8, 46], [0, 48]], [0, 0.8, 9, 9, 3, 0]), 6, whole / 16);
        for (let tongue = 0; tongue < 2; tongue++) mould.within(placed(spun(((tongue + 0.5) / 32) * whole), moved(88.6, 0, -1), spun(0.1, 1)), () => mould.ball(tongue ? cloth : strip % 2 ? red : cream, 0, 0, 0, 1.6, 8.4, 8.6));
        mould.ball(brass, 90, 0, 1, 2.4);
        mould.within(placed(spun(whole / 32), moved(72, 0, 9.6), spun(0.42, 1)), () => mould.lathe(brass, 0, 0, 0, eased([[0, 0], [5.6, 0], [4.6, 1.8], [0, 1.4]], [0, 0.6, 0.8, 0]), 16));
    });
    mould.tube(brass, ringOf(89.4, 1, 60), 1.3, 6);
    mould.ball(brass, 0, 0, 51, 5);
});
export const carouselFloor = (): Mould => model("park carouselFloor", (mould) => {
    mould.lathe(paint, 0, 0, -3, eased([[0, 0], [88, 0], [88, 6], [85, 7], [85, 11], [0, 11]], [0, 1, 1, 0.6, 1, 0]), 72);
    for (let board = 0; board < 48; board++) mould.within(spun((board / 48) * whole), () => mould.slab(skin("wood", of(["#b98a58", "#a87a4a", "#c49663"], board * 5)), [[[42, -2.6], [84, -5.3], [84, 5.3], [42, 2.6]]], 7, 4.6, 0.5));
    for (let bulb = 0; bulb < 40; bulb++) mould.ball(brass, Math.cos((bulb / 40) * whole) * 88.4, Math.sin((bulb / 40) * whole) * 88.4, 2, 1.8);
});

export const spokedWheel = (mould: Mould, x: number, y: number, reach: number, tone: Skin = paint, spokes = 8): void => mould.within(placed(moved(x, y, reach), spun(Math.PI / 2, 0)), () => {
    mould.tube(tone, ringOf(reach - 1.2, 0, 22), 1.3, 6);
    for (let spoke = 0; spoke < spokes; spoke++) mould.tube(tone, [[0, 0, 0], [Math.cos((spoke / spokes) * whole) * (reach - 1), Math.sin((spoke / spokes) * whole) * (reach - 1), 0]], 0.7, 4);
    mould.ball(brass, 0, 0, 0, 2.2);
});
export const roaster = (): Mould => model("park roaster", (mould) => {
    const black = gloss("#3a4246");
    for (const side of [-1, 1]) for (const [x, reach] of [[-20, 12], [6, 8], [24, 8]]) spokedWheel(mould, x, side * 15, reach);
    mould.box(paint, 3, 0, 11, 68, 26, 5, 1.4);
    const barrel = (from: number, long: number, reach: number, tone: Skin): void => mould.within(placed(moved(from, 0, 29), spun(Math.PI / 2, 1)), () => mould.lathe(tone, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, long], [0, long + 1]], [0, 1, 1.4, 0]), 28));
    barrel(-12, 46, 13, black);
    for (const x of [-10, 6, 22, 31]) barrel(x, 2.2, 13.8, brass);
    mould.lathe(black, 26, 0, 38, eased([[0, 0], [5, 0], [4.4, 16], [9, 25], [7.4, 27], [0, 22]], [0, 0.6, 1, 1, 1, 0]), 20);
    mould.lathe(brass, 8, 0, 40, eased([[0, 0], [5, 0], [5, 5], [0, 9]], [0, 1, 3, 0]), 18);
    mould.box(paint, -26, 0, 14, 17, 27, 18, 1.6);
    for (const side of [-1, 1]) for (const x of [-33, -19]) mould.tube(brass, [[x, side * 12, 30], [x, side * 12, 58]], 1.1, 6);
    mould.within(placed(moved(-26, 0, 50), sized(1, 1, 0.8), spun(Math.PI / 2, 1), spun(-Math.PI / 2)), () => mould.lathe(paint, 0, 0, -14, eased([[0, 0], [17, 0], [17, 28], [0, 28]], [0, 1, 1, 0]), 20, Math.PI));
    mould.within(placed(moved(-4, 15, 36), spun(0.34, 0)), () => {
        mould.box(brass, 0, 4, 0, 40, 18, 3, 1.2);
        for (let nut = 0; nut < 34; nut++) mould.blob(clay(nut % 4 ? of(["#6d3a20", "#7f4726", "#5c3020"], nut) : "#e2c283"), -17 + (nut % 9) * 4.2, -2 + Math.floor(nut / 9) * 4, 4 + luck(nut, 1), 2.4, 2.1, 1.9, 0.2, nut, 2, 8);
    });
});
export const puppetTheatre = (): Mould => model("park theatre", (mould) => {
    const gold = gloss("#d9a63c");
    mould.box(skin("painted", "#33586a"), 0, -13, 36, 60, 3, 50, 1);
    mould.box(skin("wood", "#6f4a30"), 0, 1, 34, 60, 28, 5, 1);
    for (const [x, wide, high] of [[-15, 22, 17], [13, 26, 12]]) mould.ball(skin("painted", "#4f7a52"), x, -10.4, 40, wide / 2, 1.2, high);
    for (let strip = 0; strip < 9; strip++) mould.box(strip % 2 ? cream : red, -28 + strip * 7, 15, 0, 7.6, 3.4, 44, 1.2);
    for (const side of [-1, 1]) {
        for (let strip = 0; strip < 4; strip++) mould.box(strip % 2 ? cream : red, side * 31, -11 + strip * 7.6, 0, 3.4, 8.2, 88, 1.2);
        mould.box(red, side * 28, 15.6, 42, 8, 4, 46, 1.6);
        for (let fold = 0; fold < 3; fold++) mould.tube(skin("cloth", "#c9953a"), [[side * (24 - fold * 4), 12, 86], [side * (24.6 - fold * 2.6), 12, 64], [side * (26 - fold), 12, 52]], 2.4 - 0.3 * fold, 7);
    }
    mould.box(gold, 0, 17, 42, 68, 9, 4, 1.4);
    mould.box(red, 0, 0, 87, 70, 36, 5, 1.6);
    mould.within(placed(moved(0, 17, 88), spun(-Math.PI / 2, 0)), () => {
        mould.slab(red, [[[34, 0], [34, -7], [22, -10], [14, -21], [0, -26], [-14, -21], [-22, -10], [-34, -7], [-34, 0]]], -2, 4.4, 1.4);
        mould.lathe(gold, 0, -11, 2, eased([[0, 0], [7.4, 0], [7, 2.2], [0, 2.8]], [0, 0.6, 1, 0]), 20);
        for (let ray = 0; ray < 12; ray++) mould.tube(gold, [[Math.cos(ray * 0.5236) * 8.4, Math.sin(ray * 0.5236) * 8.4 - 11, 3], [Math.cos(ray * 0.5236) * 11.6, Math.sin(ray * 0.5236) * 11.6 - 11, 3]], 0.8, 5);
        for (const x of [-3, 3]) mould.ball(steel, x, -12.4, 4.8, 0.9);
    });
    for (let tongue = 0; tongue < 8; tongue++) mould.ball(tongue % 2 ? gold : cream, -28 + tongue * 8, 18.6, 87, 4.4, 1.4, 5);
});
export const pram = (): Mould => model("park pram", (mould) => {
    for (const x of [-9, 10]) for (const side of [-1, 1]) spokedWheel(mould, x, side * 7, 6, steel, 6);
    mould.lathe(skin("enamel", "#ffffff", 1), 1, 0, 10, eased([[0, 0], [9, 0], [15, 12], [13.4, 12], [0, 9]], [0, 4, 1, 1, 0]), 26);
    mould.ball(cream, 6, 0, 21, 8, 7.6, 3.4);
    mould.within(placed(moved(-4, 0, 21), spun(-0.5, 1)), () => mould.lathe(skin("cloth", "#ffffff", 1), 0, 0, 0, eased([[13, -2], [12.4, 4], [8, 10], [0, 12.6]], [0, 3, 4, 0]), 26));
    mould.ball(clay("#ecb98f"), 1, 0, 23, 3.6);
    mould.tube(brass, [[-10, -7, 18], [-24, -7, 27], [-24, 7, 27], [-10, 7, 18]], 1, 6);
});
export const newspaper = (): Mould => model("park newspaper", (mould) => {
    for (const side of [-1, 1]) {
        mould.sheet(skin("paper", "#d9d2bf"), 5, 3, (across, down) => [side * across * 11, 10.6 - across * 2.4, 20 - down * 14]);
        for (let line = 0; line < 4; line++) mould.box(skin("paper", "#8a857a"), side * 5.4, 9.2, 17 - line * 2.7, line ? 7 : 8, 0.6, line ? 0.8 : 1.7, 0.2);
    }
});
