import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { blend, colourOf, froth, smooth } from "./Isle.ts";
import { curve, litBy, model, roofed, walled, windowed } from "./Models.ts";
import type { Build } from "./Toys.ts";

const dark: Skin = { kind: "clay", colour: "#2b2430" };
const gold: Skin = { kind: "metal", colour: "#f0c04a" };
const timber: Skin = { kind: "wood", colour: "#a06a3c" };
const canvas: Skin = { kind: "cloth", colour: "#fff3dc" };

const front = (mould: Mould, x: number, y: number, z: number, shape: () => void): void => mould.within(placed(moved(x, y, z), spun(Math.PI / 2, 0)), shape);
const arch = (wide: number, high: number): Flat[] => [[-wide / 2, 0], [wide / 2, 0], ...Array.from({ length: 11 }, (_, step): Flat => [(Math.cos((step / 10) * Math.PI) * wide) / 2, high - wide / 2 + (Math.sin((step / 10) * Math.PI) * wide) / 2])];
const door = (mould: Mould, x: number, y: number, wide: number, high: number, colour: string): void =>
    front(mould, x, y, 0, () => {
        mould.slab({ kind: "stone", colour: "#b5a78f" }, [arch(wide + 6, high + 3)], -2, 3, 0.9);
        mould.slab({ kind: "wood", colour, along: 1 }, [arch(wide, high)], -3, 3, 0.8);
        for (const up of [0.25, 0.62]) mould.box({ kind: "metal", colour: "#4b4540" }, 0, high * up, -3.7, wide - 1, 1.6, 1, 0.3);
    });
const cone = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number, high: number): void => mould.lathe(skin, x, y, z, eased([[0, 0], [reach, 0], [reach * 0.93, reach * 0.14], [reach * 0.4, high * 0.52], [reach * 0.08, high], [0, high + 1]], [0, 0.8, 2, 8, 1, 0], 4));
const waving = (mould: Mould, skin: Skin, x: number, y: number, z: number, wide: number, high: number): void => mould.sheet(skin, 14, 5, (across, down) => [x + across * wide, y + Math.sin(across * 6.5) * 2.4 * across, z - down * high * (1 - across * 0.25) - across * 1.6]);

const tower = (mould: Mould, wall: Skin, x: number, y: number, reach: number, high: number, roof: string | null, seed: number): void => {
    mould.lathe(wall, x, y, -4, eased([[0, 0], [reach * 1.2, 0], [reach, high * 0.24], [reach * 0.95, high - 8], [reach * 1.22, high - 2], [reach * 1.22, high + 4], [0, high + 4]], [0, 1, 6, 3, 1, 0.8, 0]));
    for (let tooth = 0; tooth < 9; tooth++) {
        const turn = (tooth / 9) * Math.PI * 2 + seed;
        mould.within(placed(moved(x + Math.cos(turn) * reach * 1.08, y + Math.sin(turn) * reach * 1.08, high - 1), spun(turn)), () => mould.box(wall, 0, 0, 0, 4.4, reach * 0.44, 6.6, 1));
    }
    if (roof) {
        cone(mould, { kind: "painted", colour: roof }, x, y, high + 1, reach * 1.12, reach * 2.5);
        mould.ball(gold, x, y, high + 3 + reach * 2.5, 1.9);
    }
    mould.box(dark, x, y + reach * 0.96, high * 0.52, 3.6, 2, 9, 1);
    for (let brick = 0; brick < 5; brick++) {
        const turn = 0.5 + ((lumps(seed + brick * 2.7, 1.5, 0.5) + 0.5) * 2.2);
        const up = 6 + (lumps(seed, brick * 3.1, 0.5) + 0.5) * (high - 22);
        mould.within(placed(moved(x + Math.cos(turn) * reach * 0.985, y + Math.sin(turn) * reach * 0.985, up), spun(turn)), () => mould.box({ ...wall, colour: brick % 2 ? "#bfae92" : "#e6dac3" }, 0, 0, 0, 1.6, 6, 3.4, 0.7));
    }
};

export const castle = (): Mould =>
    model("castle", (mould) => {
        const wall: Skin = { kind: "stone", colour: "#d9cbb1" };
        for (const [x, y, wide, deep, high] of [[0, -30, 92, 11, 31], [-45, 0, 11, 58, 28], [45, 0, 11, 58, 28], [0, 30, 92, 11, 27]]) {
            mould.box(wall, x, y, -4, wide, deep, high + 4, 1.4);
            const long = Math.max(wide, deep);
            for (let tooth = 0; tooth < Math.floor(long / 11); tooth++) {
                const along = -long / 2 + 8 + tooth * 11;
                mould.box(wall, wide > deep ? along : x, wide > deep ? y : along, high - 0.6, wide > deep ? 6.2 : 9, wide > deep ? 9 : 6.2, 6, 1);
            }
        }
        mould.box({ kind: "sand", colour: "#d9bd8c" }, 0, 0, -3, 82, 52, 4, 1);
        mould.box(wall, 8, -10, 0, 40, 30, 60, 1.6);
        for (let tooth = 0; tooth < 5; tooth++) for (const side of [-1, 1]) mould.box(wall, 8 - 17 + tooth * 8.5, -10 + side * 13.4, 59, 5, 4.4, 5.6, 0.9);
        mould.within(placed(moved(8, -10, 61), spun(Math.PI / 4)), () => mould.lathe({ kind: "painted", colour: "#2f6fb4" }, 0, 0, 0, eased([[0, 0], [23, 0], [21.6, 3], [1.6, 30], [0, 31]], [0, 1, 3, 1, 0]), 4));
        mould.post(timber, 8, -10, 88, 1.1, 24, 0.5);
        for (const x of [-2, 18]) front(mould, x, 5.4, 36, () => mould.slab(dark, [arch(6, 12)], -0.6, 2, 0.4));
        front(mould, 8, 5.6, 14, () => {
            mould.slab({ kind: "cloth", colour: "#e0364a" }, [[[-7, 0], [0, -5], [7, 0], [7, 17], [-7, 17]]], -1, 1.4, 0.4);
            mould.slab({ kind: "enamel", colour: "#ffd76a" }, [Array.from({ length: 10 }, (_, side): Flat => [Math.sin((side / 5) * Math.PI) * (side % 2 ? 2 : 4.4), 8 + Math.cos((side / 5) * Math.PI) * (side % 2 ? 2 : 4.4)])], -2, 1.4, 0.5);
        });
        tower(mould, wall, -45, -30, 12.4, 50, "#c8432c", 1);
        tower(mould, wall, 45, -30, 12.4, 44, "#c8432c", 2);
        tower(mould, wall, -45, 30, 14, 40, "#d1502f", 3);
        tower(mould, wall, 45, 30, 14, 37, null, 4);
        mould.box(wall, 0, 34, -4, 32, 14, 40, 1.6);
        for (let tooth = 0; tooth < 4; tooth++) mould.box(wall, -12 + tooth * 8, 39, 35, 5, 4.4, 5.6, 0.9);
        door(mould, 0, 41.4, 17, 22, "#8a5a34");
        for (const side of [-1, 1]) {
            mould.post(timber, side * 13, 44, 0, 0.9, 15, 0.4);
            mould.ball({ kind: "glow", colour: "#ffb648", glow: 0.7 }, side * 13, 44, 17, 2.3, 2.3, 3.2);
        }
    });

export const mill = (): Mould =>
    model("mill", (mould) => {
        mould.lathe({ kind: "stone", colour: "#b8ab97" }, 0, 0, -4, eased([[0, 0], [21, 0], [19.6, 9], [0, 9]], 1.4));
        mould.lathe({ kind: "clay", colour: "#fbf0da" }, 0, 0, 4, eased([[0, 0], [18.6, 0], [12.6, 50], [0, 50]], 1.4));
        for (const up of [17, 41]) mould.lathe({ kind: "painted", colour: "#a5532f" }, 0, 0, up, eased([[17.6 - up * 0.115, -1.4], [18.6 - up * 0.115, 0], [17.6 - up * 0.115, 1.4]], 0.8));
        mould.lathe({ kind: "painted", colour: "#c4502f" }, 0, 0, 53, eased([[0, 0], [15.6, 0], [15, 4], [9, 13], [1.6, 19], [0, 19.4]], [0, 1, 3, 7, 1, 0], 5));
        mould.ball(gold, 0, 0, 73.6, 2);
        door(mould, 0, 18.6, 9.6, 15, "#3f7fae");
        windowed(mould, 0, 14.4, 27, 6, 7.4, false);
        front(mould, 0, 13, 55, () => mould.post(timber, 0, 0, -9, 3, 11, 1));
        for (const [x, tone] of [[-19, "#d9b36a"], [-26, "#cfa557"]] as const) mould.blob({ kind: "cloth", colour: tone }, x, 13, 5, 5, 4.4, 7, 0.24, x, 1.4, 14);
    });
export const sails = (mould: Mould): void => {
    for (let arm = 0; arm < 4; arm++)
        mould.within(spun((arm * Math.PI) / 2 + 0.2), () => {
            mould.tube(timber, [[0, 0, 0], [0, -40, 0]], 1.5, 7);
            mould.sheet(canvas, 5, 12, (across, down) => [1 + across * 10, -9 - down * 30, 1 + Math.sin(across * Math.PI) * 1.6]);
            for (let bar = 0; bar < 6; bar++) mould.tube({ kind: "wood", colour: "#8a5a34" }, [[-1.6, -9 - bar * 6, 1.6], [12, -9 - bar * 6, 1.6]], 0.75, 5);
            mould.tube({ kind: "wood", colour: "#8a5a34" }, [[11.6, -8.4, 1.6], [11.6, -39.6, 1.6]], 0.75, 5);
        });
    mould.ball({ kind: "enamel", colour: "#d8432f" }, 0, 0, 3, 4.4, 4.4, 3.4);
};

export const lighthouse = (): Mould =>
    model("lighthouse", (mould) => {
        const bands = 6;
        const reachAt = (up: number) => 17 - 6.4 * (up / 92);
        mould.lathe({ kind: "stone", colour: "#a99d8c" }, 0, 0, -6, eased([[0, 0], [23, 0], [20.6, 11], [0, 11]], 1.6));
        for (let band = 0; band < bands; band++) {
            const [low, high] = [4 + (band * 88) / bands, 4 + ((band + 1) * 88) / bands];
            mould.lathe({ kind: "painted", colour: band % 2 ? "#fff7ea" : "#e23a35" }, 0, 0, 0, eased([[reachAt(low) - 1, low], [reachAt(low), low], [reachAt(high), high], [reachAt(high) - 1, high]], 0.7));
        }
        mould.lathe({ kind: "painted", colour: "#3d4654" }, 0, 0, 91, eased([[0, 0], [17, 0], [17, 3.4], [0, 3.4]], 1));
        for (let post = 0; post < 12; post++) {
            const turn = (post / 12) * Math.PI * 2;
            mould.tube({ kind: "painted", colour: "#3d4654" }, [[Math.cos(turn) * 15.6, Math.sin(turn) * 15.6, 94], [Math.cos(turn) * 15.6, Math.sin(turn) * 15.6, 101]], 0.7, 5);
        }
        mould.tube({ kind: "painted", colour: "#3d4654" }, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * Math.PI * 2) * 15.6, Math.sin((step / 24) * Math.PI * 2) * 15.6, 101]), 0.9, 6);
        mould.lathe({ kind: "glow", colour: "#ffe9a6", glow: 0.85 }, 0, 0, 94, eased([[0, 0], [7.6, 0], [7.6, 15], [0, 15]], 1));
        for (let bar = 0; bar < 6; bar++) {
            const turn = (bar / 6) * Math.PI * 2 + 0.3;
            mould.tube({ kind: "painted", colour: "#3d4654" }, [[Math.cos(turn) * 8, Math.sin(turn) * 8, 94], [Math.cos(turn) * 8, Math.sin(turn) * 8, 109]], 0.8, 5);
        }
        mould.lathe({ kind: "painted", colour: "#e23a35" }, 0, 0, 109, eased([[0, 0], [11.4, 0], [10, 4], [4, 9], [1.4, 13], [0, 13.4]], [0, 1, 3, 3, 1, 0], 4));
        mould.ball(gold, 0, 0, 124, 2.2);
        door(mould, 0, 17.4, 9.6, 16, "#3f7fae");
        for (const up of [32, 62]) front(mould, 0, reachAt(up) - 0.4, up, () => {
            mould.slab({ kind: "painted", colour: "#fff7ea" }, [arch(8.4, 11)], -1.4, 2, 0.6);
            mould.slab({ kind: "glass", colour: "#45627c" }, [arch(5.4, 9)], -2, 2, 0.4);
        });
    });

export const skull = (): Mould =>
    model("skull", (mould) => {
        const bone: Skin = { kind: "stone", colour: "#e9dfc6" };
        const rock: Skin = { kind: "stone", colour: "#a99c86" };
        mould.blob(rock, -4, -14, 4, 64, 34, 26, 0.42, 3, 1.6, 40);
        mould.blob(rock, -44, -6, 12, 22, 18, 26, 0.46, 9, 1.6, 26);
        mould.box(dark, 0, 0, -2, 56, 22, 52, 5);
        for (const side of [-1, 1]) mould.blob(bone, side * 33, 4, 22, 9.6, 12, 32, 0.2, side + 21, 1.5, 24);
        mould.within(moved(0, 0, 34), () => {
            mould.blob(bone, 0, -6, 52, 50, 38, 42, 0.13, 1, 1.5, 48);
            mould.blob(bone, 0, 4, 24, 36, 30, 19, 0.12, 5, 1.5, 40);
            for (const side of [-1, 1]) {
                mould.blob(bone, side * 30, 13, 34, 13, 12, 10, 0.14, side + 4, 1.4, 26);
                mould.blob(dark, side * 18, 24, 48, 13.4, 9, 13, 0.12, side + 8, 1.4, 28);
                mould.ball({ kind: "glow", colour: "#7dffc4", glow: 0.75 }, side * 18, 32.4, 47, 3.2, 2, 3.2);
                mould.tube(bone, curve([side * 5, 32, 57], [side * 19, 37, 66], [side * 33, 23, 57]), 3.6, 9);
                mould.blob(dark, side * 4.4, 33, 31, 4, 4, 7, 0.1, side + 12, 1.4, 14);
            }
            for (let tooth = 0; tooth < 7; tooth++) {
                const back = Math.abs(tooth - 3) ** 1.6 * 0.9;
                if (tooth !== 5) mould.box({ kind: "clay", colour: tooth === 2 ? "#f0c04a" : "#f8f0da" }, -20 + tooth * 6.7, 33 - back, 9 + ((tooth * 3) % 4) * 0.7, 5.9, 5, 12, 1.8);
            }
            mould.tube({ kind: "clay", colour: "#9a8c74" }, [[12, 12, 86], [17, 20, 78], [13, 25, 71], [19, 29, 65]], 0.9, 5);
            for (const [x, y, z, reach] of [[-28, 4, 78, 10], [-14, -8, 92, 9], [-38, 8, 64, 7], [31, -6, 76, 8]]) mould.blob({ kind: "foliage", colour: "#6fae4a" }, x, y, z, reach, reach * 0.8, reach * 0.5, 0.5, x, 2.2, 18);
        });
    });

export const volcano = (wide = 72, high = 112): Mould =>
    model(`volcano${wide}`, (mould) => {
        const [foot, rock, rim] = ["#84b04c", "#7b645c", "#4a3a40"].map(colourOf);
        const [sides, rings] = [72, 22];
        const reachAt = (share: number) => 26 + wide * (1 - share) ** 1.8;
        const spot = (side: number, ring: number): Vec => {
            const share = Math.min(1, ring / (rings - 4));
            const inner = Math.max(0, ring - (rings - 4)) / 3;
            const turn = (side / sides) * Math.PI * 2;
            const ridge = 1 + 0.2 * (lumps(Math.cos(turn) * 3.1, Math.sin(turn) * 3.1, 2.5) + 0.5 * Math.sin(turn * 9) * (1 - share) * 0.4) * (1 - share * 0.4);
            const reach = inner ? 27 - 8 * inner : reachAt(share) * ridge;
            return [Math.cos(turn) * reach, Math.sin(turn) * reach, share * high - 16 * share ** 6 + 5 * lumps(Math.cos(turn) * 2.4, Math.sin(turn) * 2.4, 6.5) * share - inner * 19];
        };
        mould.wear({ kind: "stone", colour: "#ffffff" });
        mould.weave(sides, rings, (side, ring) => {
            const [here, east, west, up, down] = [spot(side, ring), spot(side + 0.5, ring), spot(side - 0.5, ring), spot(side, Math.min(rings - 1, ring + 0.5)), spot(side, Math.max(0, ring - 0.5))];
            const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], up[0] - down[0], up[1] - down[1], up[2] - down[2]];
            const share = ring / (rings - 4);
            mould.dye(blend(blend(foot, rock, smooth(0.04, 0.3, share + 0.2 * lumps(side * 0.5, ring * 0.6, 0.5))), rim, smooth(0.55, 1, share)));
            mould.corner(...here, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
        }, true);
        const flow = (colour: string, glow: number, up: number, share: number) => {
            for (const [turn, long, thick] of [[1.66, 0.95, 11.5], [2.34, 0.46, 7.4], [1.04, 0.3, 6]])
                mould.sheet({ kind: "clay", colour, glow }, 7, 36, (across, down) => {
                    const height = 1 - down * long;
                    const reach = reachAt(height);
                    const half = thick * share * (0.5 + 0.55 * down + (1.3 - share) * 1.4 * lumps(down * (9 - share * 4) + turn * 7, share * 2, 1.5)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (down - 0.88) / 0.12) ** 2));
                    const swing = turn + 0.16 * Math.sin(down * 7 + turn * 3) * down + ((across * 2 - 1) * half) / reach;
                    const ridge = 1 + 0.2 * (lumps(Math.cos(swing) * 3.1, Math.sin(swing) * 3.1, 2.5) + 0.2 * Math.sin(swing * 9) * (1 - height)) * (1 - height * 0.4);
                    return [Math.cos(swing) * reach * ridge, Math.sin(swing) * reach * ridge, height * high - 16 * height ** 6 + up * (1 - 0.7 * (across * 2 - 1) ** 2)];
                }, -1);
        };
        flow("#a5260a", 0, 3.4, 1.2);
        flow("#ff5f14", 0.12, 5, 0.84);
        flow("#ffc640", 0.24, 6, 0.4);
        mould.lathe({ kind: "clay", colour: "#ff8a14", glow: 0.2 }, 0, 0, high - 35, eased([[0, 1.4], [9, 1], [22, 0]], 2), 28);
        for (let crag = 0; crag < 15; crag++) {
            const turn = (crag / 15) * Math.PI * 2 + 0.24;
            if (Math.abs(turn - 1.62) < 0.3) continue;
            mould.blob({ kind: "stone", colour: crag % 3 ? "#4f4047" : "#65535a" }, Math.cos(turn) * 26.6, Math.sin(turn) * 26.6, high - 18, 7.4, 6.6, 7 + 3.4 * lumps(crag * 1.7, 0.5, 2.5), 0.5, crag * 2.3, 1.5, 14);
        }
    });

export const well = (): Mould =>
    model("well", (mould) => {
        mould.lathe({ kind: "stone", colour: "#c2b7a4" }, 0, 0, -1, eased([[0, 0], [15, 0], [15, 11], [10.4, 11], [10.4, 5], [0, 5]], [0, 1, 1.6, 1, 0, 0]));
        mould.lathe({ kind: "water", colour: "#3fb4dc" }, 0, 0, 5, eased([[0, 1], [10.6, 1]], 0), 20);
        for (const side of [-1, 1]) mould.box(timber, side * 13, 0, 0, 3, 3, 31, 0.8);
        roofed(mould, 27, 18, 27, 12, { kind: "painted", colour: "#3f7fc4" }, 4, 3);
        mould.tube(timber, [[-13, 0, 24], [13, 0, 24]], 1.6, 8);
        mould.tube(canvas, [[2, 0, 24], [2, 0, 14]], 0.6, 5);
        mould.lathe(timber, 2, 0, 9, eased([[0, 0], [3, 0], [3.8, 6], [0, 6]], 0.6), 12);
    });

export const stall = (variant: number): Mould =>
    model(`stall ${variant}`, (mould) => {
        const colours = [["#e23d3d", "#fff3dc"], ["#2f86d0", "#fff3dc"], ["#f0a020", "#fff8e6"]][variant % 3];
        mould.box(timber, 0, 4, 0, 38, 14, 11, 1);
        for (const [x, y, high] of [[-18, 9, 25], [18, 9, 25], [-18, -9, 31], [18, -9, 31]]) mould.box({ kind: "wood", colour: "#7f5330" }, x, y, 0, 2.6, 2.6, high, 0.6);
        for (let strip = 0; strip < 7; strip++)
            mould.sheet({ kind: "cloth", colour: colours[strip % 2] }, 4, 12, (across, down) => [-22 + (strip + across) * 6.3, -12 + down * 27, 32.5 - down * 8 - Math.max(0, down - 0.8) * 26 + Math.sin(down * Math.PI) * 1.6]);
        const goods = [["#e8452f", "#f6a21c", "#8fc93a"], ["#8ecbe6", "#c8d6de", "#f0a58a"], ["#f4cf5a", "#c98b4a", "#e8b06a"]][variant % 3];
        for (let ware = 0; ware < 9; ware++) mould.ball({ kind: "enamel", colour: goods[Math.floor(ware / 3)] }, -14 + (ware % 9) * 3.5, 6 + (ware % 2) * 3, 12.6, 2.5, 2.5, variant === 1 ? 1.4 : 2.4);
    });

export const barrel = (): Mould =>
    model("barrel", (mould) => {
        mould.lathe({ kind: "wood", colour: "#a8703f", along: 2 }, 0, 0, 0, eased([[0, 0], [5.6, 0], [7, 8], [5.6, 16], [0, 15]], [0, 0.8, 7, 0.8, 0], 5), 20);
        for (const [up, reach] of [[3, 6.5], [13, 6.5]]) mould.lathe({ kind: "metal", colour: "#6a6058" }, 0, 0, up, eased([[reach - 0.6, -1.2], [reach + 0.4, 0], [reach - 0.6, 1.2]], 0.5), 20);
    });
export const crate = (): Mould =>
    model("crate", (mould) => {
        mould.box({ kind: "wood", colour: "#d3a062" }, 0, 0, 0, 14, 14, 13, 0.9);
        for (const side of [-1, 1]) for (const up of [0, 10.6]) mould.box({ kind: "wood", colour: "#a8703f" }, 0, side * 6.8, up, 15, 1.6, 2.8, 0.5);
        for (const side of [-1, 1]) mould.box({ kind: "wood", colour: "#a8703f" }, side * 6.4, 6.9, 0, 2.6, 1.6, 13.4, 0.5);
        mould.within(placed(moved(0, 7, 6.6), spun(0.72, 1)), () => mould.box({ kind: "wood", colour: "#a8703f" }, 0, 0, -1.2, 16, 1.4, 2.4, 0.5));
    });

export const sheep = (variant: number, grazes = Number(variant % 3 === 1)): Mould =>
    model(`sheep ${variant} ${grazes}`, (mould) => {
        for (const [x, y] of [[-6, -3.4], [-6, 3.4], [5, -3.4], [5, 3.4]]) if (variant % 3 !== 2) mould.tube({ kind: "clay", colour: "#3a3238" }, [[x, y, 0], [x, y, 7]], 1.5, 7);
        const low = variant % 3 === 2 ? 6 : 11;
        mould.blob({ kind: "cotton", colour: "#fff8ec" }, 0, 0, low, 11, 7.8, 7.6, 0.4, variant * 3 + 1, 3.4, 30);
        const [headX, headZ] = [12 + grazes, low + 5 - low * grazes];
        mould.blob({ kind: "clay", colour: "#3a3238" }, headX, 1, headZ, 4.6, 3.4, 4, 0.1, 2, 1.2, 16);
        mould.blob({ kind: "cotton", colour: "#fff8ec" }, headX - 2, 0, headZ + 3.6, 3.6, 3.2, 2.4, 0.4, 5, 3, 14);
        for (const side of [-1, 1]) mould.ball({ kind: "clay", colour: "#3a3238" }, headX - 2, side * 4, headZ + 1.4, 1.2, 2.4, 1);
    });

export const scarecrow = (): Mould =>
    model("scarecrow", (mould) => {
        mould.post(timber, 0, 0, 0, 1.5, 40, 0.6);
        mould.tube(timber, [[-17, 0, 26], [17, 0, 27]], 1.4, 7);
        mould.lathe({ kind: "cloth", colour: "#d8452f" }, 0, 0, 13, eased([[0, 0], [7.6, 0], [5.6, 14], [0, 16]], 2), 16);
        for (const side of [-1, 1]) {
            mould.tube({ kind: "cloth", colour: "#d8452f" }, [[side * 4, 0, 26], [side * 13, 0, 26.4]], 3, 9);
            for (let straw = 0; straw < 4; straw++) mould.tube({ kind: "cloth", colour: "#f0cf6a" }, [[side * 13, 0, 26.4], [side * 18, straw - 1.5, 25 + (straw % 2) * 3]], 0.8, 5);
        }
        mould.ball({ kind: "cloth", colour: "#f2dba6" }, 0, 0, 35, 5.6);
        for (const x of [-2, 2]) mould.ball(dark, x, 5, 36, 0.9);
        mould.lathe({ kind: "felt", colour: "#8a5a2f" }, 0, 0, 38.4, eased([[0, 0], [9.4, 0], [9, 1.6], [4.6, 2.4], [3, 9], [0, 9.6]], [0, 0.6, 0.6, 1, 2, 0]), 20);
    });

export const wheat = (variant: number): Mould =>
    model(`wheat ${variant}`, (mould) => {
        for (let stalk = 0; stalk < 6; stalk++) {
            const [x, y] = [(lumps(stalk * 3.1, variant, 0.5)) * 12, (lumps(stalk * 2.3, variant, 4.5)) * 7];
            const [bendX, high] = [(lumps(stalk * 1.7, variant, 8.5)) * 7, 12 + 5 * (lumps(stalk, variant * 3, 2.5) + 0.5)];
            mould.tube({ kind: "clay", colour: "#d9b24a" }, [[x, y, -1], [x + bendX * 0.4, y, high * 0.6], [x + bendX, y, high]], 0.75, 4);
            mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, x + bendX, y, high + 1.4, 1.7, 1.7, 3.8);
        }
    });
export const cabbage = (variant: number): Mould =>
    model(`cabbage ${variant}`, (mould) => {
        mould.blob({ kind: "foliage", colour: "#ffffff", tint: 1 }, 0, 0, 3.4, 5.4, 5.2, 4.4, 0.34, variant * 3.3, 2.6, 16);
        for (let leaf = 0; leaf < 5; leaf++) mould.within(spun((leaf / 5) * Math.PI * 2 + variant), () => mould.ball({ kind: "foliage", colour: "#cfe0b0", tint: 1 }, 5, 0, 1.6, 3.8, 3.2, 1.3));
    });
export const pumpkin = (variant: number): Mould =>
    model(`pumpkin ${variant}`, (mould) => {
        for (let rib = 0; rib < 8; rib++) mould.within(spun((rib / 8) * Math.PI * 2), () => mould.ball({ kind: "clay", colour: rib % 2 ? "#f08a1e" : "#e87a14" }, 2.8, 0, 3.6 + variant * 0.3, 3.4, 2.5, 4 + variant * 0.4));
        mould.tube({ kind: "wood", colour: "#6d8a3a" }, [[0, 0, 7], [1.4, 0, 10.4 + variant * 0.5]], 1, 6);
        mould.ball({ kind: "foliage", colour: "#6aa23c" }, -5.6, 3, 1.4, 4, 3, 1);
    });

export const galleon = (mould: Mould, stripe: string, banner: string): void => {
    const [stern, bow] = [-72, 74];
    const breadth = (along: number) => 23 * Math.min(1, 0.72 + 1.2 * along) * (1 - Math.max(0, along - 0.52) ** 2 * 4.2);
    const sheer = (along: number) => 19 + 17 * (1 - along) ** 3 + 13 * along ** 4;
    const spot = (along: number, girth: number): Vec => {
        const side = girth * 2 - 1;
        const round = Math.abs(side);
        const share = round < 0.4 ? 0.62 * (round / 0.4) : 0.62 + 0.38 * Math.min(1, (round - 0.4) / 0.34);
        return [stern + (bow - stern) * along + 7 * along ** 3 * round, Math.sign(side) * Math.max(0.6, breadth(along)) * share, round < 0.4 ? -9 : -9 + (sheer(along) + 9) * ((round - 0.4) / 0.6)];
    };
    mould.sheet({ kind: "wood", colour: "#94582f" }, 40, 31, spot, -1);
    mould.sheet({ kind: "wood", colour: "#d8a665" }, 30, 6, (along, across) => [stern + 2 + (bow - stern - 4) * along, (across * 2 - 1) * Math.max(0.5, breadth(along) - 1.6), sheer(along) - 5]);
    mould.weave(9, 2, (column, row) => mould.corner(stern, Math.sign(column - 4) * 23 * 0.72 * Math.min(1, Math.abs(column - 4) / 3), row ? 36 : -9, -1, 0, 0));
    for (const side of [-1, 1]) {
        for (const [up, thick, skin] of [[1, 1.7, gold], [0.72, 1.3, { kind: "painted", colour: "#f2d9a0" }], [0.4, 1, { kind: "wood", colour: "#6b3d20" }]] as const) mould.tube(skin, Array.from({ length: 25 }, (_, step): Vec => {
            const [x, y, z] = spot(step / 24, 0.5 + side * (0.2 + 0.3 * up));
            return [x, y + side * 0.7, z];
        }), thick, 7);
        for (let gun = 0; gun < 5; gun++) {
            const along = 0.24 + gun * 0.125;
            const [x, y, z] = spot(along, 0.5 + side * 0.368);
            mould.box({ kind: "metal", colour: "#e0b04a" }, x, y + side * 0.4, z - 4.4, 8.4, 2, 8.4, 0.8);
            mould.box(dark, x, y + side * 0.9, z - 3, 5.6, 2.2, 5.6, 0.5);
            mould.tube({ kind: "metal", colour: "#565058" }, [[x, y - side * 1, z], [x, y + side * 6, z + 0.4]], 1.9, 8);
        }
    }
    mould.box({ kind: "wood", colour: "#a5642f" }, -57, 0, 26, 28, 31, 17, 2);
    mould.box({ kind: "painted", colour: "#e6c07a" }, -57, 0, 42, 31, 34, 3, 1);
    for (const x of [-66, -57, -48]) mould.box({ kind: "glow", colour: "#ffd27a", glow: 0.4 }, x, 16, 30, 5, 1.4, 7.4, 0.5);
    for (let rail = 0; rail < 7; rail++) for (const side of [-1, 1]) mould.post(gold, -71 + rail * 4.6, side * 15.4, 45, 0.8, 5, 0.3);
    for (const side of [-1, 1]) mould.tube(gold, [[-72, side * 15.4, 50.4], [-42.6, side * 15.4, 50.4]], 1, 6);
    mould.lathe({ kind: "glow", colour: "#ffcf6a", glow: 0.7 }, -73, 0, 47, eased([[0, 0], [2.6, 0], [3.8, 7], [0, 8]], 0.6), 10);
    mould.box(timber, 44, 0, 23, 22, 20, 8, 1.4);
    mould.tube({ kind: "wood", colour: "#7a4a28" }, [[66, 0, 30], [106, 0, 45]], (share) => 2.6 - 1.2 * share, 9);
    mould.ball(gold, 82, 0, 27, 3.4, 3, 4.6);
    const stripes = [stripe, "#fff3dc"];
    const sail = (x: number, low: number, high: number, wide: number, grown: number) => {
        for (let strip = 0; strip < 7; strip++)
            mould.sheet({ kind: "cloth", colour: stripes[strip % 2] }, 5, 12, (across, down) => {
                const out = (strip + across) / 7 - 0.5;
                const belly = Math.sin(down * Math.PI * 0.92 + 0.1) * (1 - out * out * 2.2);
                return [x + out * wide * (1 + grown * down) + belly * 6, 6 + belly * 13 + out * 5, high - (high - low) * down + Math.abs(out) ** 2 * 7 * down];
            });
        mould.tube({ kind: "wood", colour: "#7a4a28" }, [[x - wide / 2 - 3, 3.4, high + 1], [x + wide / 2 + 3, 8.4, high + 1]], 1.5, 7);
    };
    for (const [x, high] of [[-42, 104], [-4, 128], [36, 108]]) {
        mould.post({ kind: "wood", colour: "#8a5630" }, x, 0, 12, 2.6, high - 12, 0.8, 1.5);
        mould.lathe({ kind: "wood", colour: "#7a4a28" }, x, 0, high - 14, eased([[0, 0], [4.6, 0], [5.6, 5], [4.8, 5], [0, 2]], 0.6), 14);
        for (const side of [-1, 1]) for (const out of [-13, 12]) mould.tube({ kind: "cloth", colour: "#5f4632" }, [[x, 0, high - 14], [x + out, side * 19, 22]], 0.55, 4);
    }
    sail(-42, 50, 84, 36, 0.16);
    sail(-4, 38, 76, 46, 0.12);
    sail(-3, 82, 106, 35, 0.14);
    sail(36, 44, 82, 37, 0.14);
    mould.sheet({ kind: "cloth", colour: "#fff3dc" }, 10, 10, (across, down) => [41 + 62 * across * down, 3 * Math.sin(across * Math.PI) * down, 92 - 50 * down + 3 * across * down]);
    waving(mould, { kind: "cloth", colour: banner }, -3, 0, 140, 27, 15);
    mould.ball({ kind: "clay", colour: "#fff8ea" }, 8, 2.6, 132, 3.6, 1.6, 3.4);
    mould.post({ kind: "wood", colour: "#8a5630" }, -4, 0, 126, 1.1, 16, 0.4);
    waving(mould, { kind: "cloth", colour: stripe }, -41, 0, 111, 17, 8);
};

export const wake = (mould: Mould, long: number, wide: number, seed = long): void => {
    const ring = Array.from({ length: 48 }, (_, side): Flat => {
        const turn = (side / 48) * Math.PI * 2;
        const swell = 1 + 0.3 * lumps(Math.cos(turn) * 1.7 + seed * 3.1, Math.sin(turn) * 1.7, 2.5);
        return [Math.cos(turn) * long * swell, Math.sin(turn) * wide * swell];
    });
    froth(mould, ring, 0, 1.4, (_, x, y) => 1 + 4.6 * Math.max(0, lumps(x * 0.075 + seed, y * 0.075, 4.5) + 0.3), true);
};

export const arm = (variant: number) => (mould: Mould): void => {
    const [high, bend, curl, thick] = ([[46, -1, 13, 8], [64, 1, 16, 9.4], [36, 1, 11, 7]] as const)[variant];
    const stem = curve([0, 0, -3], [bend * -14, 0, high * 0.5], [bend * 4, 0, high], 14);
    const roll = Array.from({ length: 24 }, (_, step): Vec => {
        const share = step / 23;
        const [turn, reach] = [Math.PI - share * 7.6, curl * (1 - 0.72 * share)];
        return [bend * (4 + curl + Math.cos(turn) * reach - (curl - reach) * 0.1), share * 3, high + Math.sin(turn) * reach];
    });
    const spine = [...stem, ...roll.slice(1)];
    const reachAt = (share: number) => thick * (1 - share) ** 0.62 + 1.9;
    mould.tube({ kind: "enamel", colour: "#b8478c" }, spine, reachAt, 16);
    for (let cup = 5; cup < 34; cup += 2) {
        const [x, y, z] = spine[cup];
        const [before, after] = [spine[cup - 1], spine[cup + 1]];
        const long = Math.hypot(after[0] - before[0], after[2] - before[2]) || 1;
        const reach = reachAt(cup / (spine.length - 1));
        const [inX, inZ] = [((after[2] - before[2]) / long) * bend, (-(after[0] - before[0]) / long) * bend];
        mould.ball({ kind: "enamel", colour: "#ffc9e0" }, x + inX * reach * 0.55, y + reach * 0.74, z + inZ * reach * 0.55, reach * 0.36, reach * 0.32, reach * 0.36);
    }
    mould.within(moved(bend * -2, 1), () => wake(mould, thick + 7, thick + 5));
};

export const serpentHead = (mould: Mould): void => {
    const skin: Skin = { kind: "enamel", colour: "#3fae62" };
    mould.tube(skin, curve([-14, 0, -8], [-4, 0, 34], [10, 2, 46], 16), (share) => 9.6 - 2.6 * share, 16);
    mould.tube({ kind: "enamel", colour: "#f4e28a" }, curve([-9.4, 4.6, -8], [2, 5, 28], [12, 5.4, 40], 16), (share) => 5.4 - 1.6 * share, 12);
    mould.blob(skin, 16, 2, 50, 15, 10, 9.6, 0.1, 2, 1.3, 26);
    mould.blob(skin, 27, 3, 47, 9, 8, 6.4, 0.1, 4, 1.3, 20);
    for (const side of [-1, 1]) {
        mould.ball({ kind: "enamel", colour: "#fffbe8" }, 17, 2 + side * 7.6, 55.6, 3.8);
        mould.ball(dark, 18.4, 2 + side * 9.8 + 0.6, 56, 2);
        mould.tube({ kind: "enamel", colour: "#f2b63a" }, [[8, 2 + side * 5, 57], [3, 2 + side * 7, 67]], (share) => 2.4 - 1.6 * share, 8);
        mould.ball(dark, 34, 3 + side * 3, 50, 1);
    }
    for (let fin = 0; fin < 5; fin++) mould.ball({ kind: "enamel", colour: "#f2894a" }, -13 + fin * 3.4 - 5 * Math.sin(fin * 0.8), 0, 8 + fin * 10, 5.4, 1.6, 5.4);
    mould.within(moved(-12, 0), () => wake(mould, 15, 8));
};
export const hump = (mould: Mould, reach: number): void => {
    mould.tube({ kind: "enamel", colour: "#3fae62" }, Array.from({ length: 17 }, (_, step): Vec => [Math.cos((0.06 + step * 0.055) * Math.PI) * reach, 0, Math.sin((0.06 + step * 0.055) * Math.PI) * (reach + 5) - 10]), (share) => 3 + 6 * Math.sin(share * Math.PI), 14);
    for (let fin = 1; fin < 5; fin++) mould.ball({ kind: "enamel", colour: "#f2894a" }, Math.cos((fin / 5) * Math.PI) * (reach + 8), 0, Math.sin((fin / 5) * Math.PI) * (reach + 13) - 10, 4.4, 1.6, 4.4);
    wake(mould, reach + 7, 7);
};

export const gull = (mould: Mould, lift: number, coat = "#ffffff", tip = "#4c5563"): void => {
    mould.blob({ kind: "clay", colour: coat }, 0, 0, 0, 7, 3, 3, 0.1, 1, 1.2, 16);
    mould.ball({ kind: "clay", colour: coat }, 6.4, 0, 1.8, 2.6);
    mould.tube({ kind: "enamel", colour: "#f5a524" }, [[8.4, 0, 1.6], [11, 0, 1.1]], (share) => 1.1 - 0.7 * share, 6);
    for (const side of [-1, 1])
        for (const [from, to, colour] of [[0, 0.72, coat], [0.7, 1, tip]] as const) mould.sheet({ kind: "clay", colour }, 7, 9, (across, down) => {
            const out = from + (to - from) * down;
            return [3 - across * (6.4 - 3.4 * out) - out * out * 4.4, side * (1 + out * 17), 1 + lift * Math.sin(out * 1.9) * 9 - out * out * 4 * Math.max(0, lift)];
        });
};

const cabin = (mould: Mould, wide: number, deep: number, high: number, peak: number, walls: Skin, roof: Skin): void => {
    walled(mould, wide, deep, high, peak, walls);
    roofed(mould, wide, deep, high, peak, roof);
};
export const hut = (variant: number): Mould =>
    model(`hut ${variant}`, (mould) => {
        for (const [x, y] of [[-17, -12], [17, -12], [-17, 12], [17, 12]]) mould.post({ kind: "wood", colour: "#7f5330" }, x, y, -6, 2.2, 14, 0.6);
        mould.box({ kind: "wood", colour: "#c08a50" }, 0, 3, 6, 44, 38, 3, 1);
        mould.within(moved(0, -2, 8), () => cabin(mould, 34, 26, 19, 17, { kind: "wood", colour: ["#d8a665", "#c98f52"][variant % 2], along: 2 }, { kind: "sand", colour: ["#e3c06a", "#c9a24e"][variant % 2] }));
        mould.within(moved(0, 11, 8), () => door(mould, 4, 0, 9, 14, "#6b3d20"));
        front(mould, -8, 11.4, 16, () => mould.slab(dark, [arch(7, 8)], -0.6, 2, 0.4));
        for (let step = 0; step < 3; step++) mould.box(timber, 4, 24 + step * 4, 5 - step * 2.4, 12, 4, 2, 0.6);
    });
export const chestToy = (mould: Mould, open: number): void => {
    mould.box({ kind: "wood", colour: "#a8622f" }, 0, 0, 0, 30, 19, 13, 1.6);
    mould.within(placed(moved(-15, -9.4, 13), spun(open * 1.7, 0), moved(0, 9.4, 0), [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0]), () => {
        const dome = (reach: number, low: number): Flat[] => Array.from({ length: 15 }, (_, step): Flat => [Math.cos((step / 14) * Math.PI) * reach, Math.sin((step / 14) * Math.PI) * reach + low]);
        mould.slab({ kind: "wood", colour: "#b56c36" }, [dome(9.6, 0)], 0, 30, 1);
        for (const x of [2.4, 13.4, 24.4]) mould.slab(gold, [dome(10.3, -0.3)], x, 3.2, 0.5);
        mould.slab({ kind: "cloth", colour: "#8f2f3c" }, [[[-7.4, -0.7], [7.4, -0.7], [7.4, 1], [-7.4, 1]]], 2, 26, 0.4);
    });
    for (const x of [-11, 11]) mould.box(gold, x, 0, 0, 3.2, 20.2, 13.4, 0.5);
    mould.box(gold, 0, 9.6, 8, 6.4, 2.4, 8, 0.9);
    if (open > 0.2) for (let coin = 0; coin < 14; coin++) mould.ball(gold, (lumps(coin * 3.3, 1, 0.5)) * 23, (lumps(coin * 2.1, 5, 0.5)) * 13, 13 + (lumps(coin, 3, 0.5) + 0.5) * 4, 3.2, 3.2, 1.6);
};

const fronds = (mould: Mould, [topX, topY, topZ]: Vec, leaves: number, long: number, lift: number, droop: number, wide: number, seed: number): void => {
    for (let leaf = 0; leaf < leaves; leaf++) {
        const turn = (leaf / leaves) * Math.PI * 2 + seed;
        const [aheadX, aheadY, light] = [Math.cos(turn), Math.sin(turn), leaf % 2 ? 214 : 250];
        const far = long * (1 + 0.34 * lumps(leaf * 3.1, seed, 0.5));
        for (const side of [1, -1])
            mould.sheet({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.94})`, tint: 1 }, 17, 4, (along, out) => {
                const half = wide * Math.sin(Math.min(1, along * 1.12 + 0.06) * Math.PI) ** 0.62 * (0.78 + 0.22 * Math.abs(Math.cos(along * 24))) * out * side;
                return [topX + aheadX * along * far - aheadY * half, topY + aheadY * along * far + aheadX * half, topZ + Math.sin(along * Math.PI * 0.62) * lift * (leaf % 2 ? 0.6 : 1) - along * along * droop - Math.abs(half) * 0.42];
            }, side);
    }
};
const stem = (mould: Mould, spine: readonly Vec[], thick: number): void => {
    mould.tube({ kind: "wood", colour: "#b98a58", along: 2 }, [...spine], (share) => thick * (1 - 0.4 * share) + 0.65 * Math.abs(Math.sin(share * 26)) + (share < 0.1 ? 2 : 0), 10);
    const [x, y, z] = spine[spine.length - 1];
    for (let nut = 0; nut < 3; nut++) mould.ball({ kind: "enamel", colour: "#7a4a2a" }, x + Math.cos(nut * 2.1 + 0.6) * thick, y + Math.sin(nut * 2.1 + 0.6) * thick, z - 3, 0.7 * thick);
};
export const covePalm = (variant: number): Mould =>
    model(`cove palm ${variant}`, (mould) => {
        if (variant === 0) {
            stem(mould, curve([0, 0, -2], [-20, 2, 30], [-27, 0, 70], 16), 4.4);
            fronds(mould, [-27, 0, 71], 8, 27, 13, 30, 7.4, 0.3);
        } else if (variant === 1) {
            stem(mould, curve([0, 0, -2], [11, 2, 22], [7, 0, 48], 14), 5);
            fronds(mould, [7, 0, 50], 10, 33, 15, 23, 8.8, 0.9);
        } else if (variant === 2) {
            stem(mould, curve([-2, 0, -2], [-12, 0, 26], [-19, 0, 55], 14), 4);
            fronds(mould, [-19, 0, 56], 7, 25, 12, 22, 7, 0.1);
            stem(mould, curve([3, 2, -2], [13, 4, 14], [20, 6, 32], 12), 3.6);
            fronds(mould, [20, 6, 33], 7, 22, 11, 19, 6.6, 1.4);
        } else if (variant === 3) {
            stem(mould, curve([0, 0, -2], [0, 0, 8], [2, 0, 17], 10), 7);
            fronds(mould, [2, 0, 17], 9, 25, 22, 14, 10, 0.5);
            fronds(mould, [2, 0, 19], 6, 18, 32, 4, 8, 1.1);
        } else {
            fronds(mould, [0, 0, 2], 6, 34, 58, 38, 12, 0.4);
            fronds(mould, [0, 0, 6], 4, 22, 66, 12, 10, 1.2);
            for (let fruit = 0; fruit < 5; fruit++) mould.tube({ kind: "enamel", colour: "#f6d23c" }, curve([4, 7, 24], [6 + fruit * 1.4 - 3, 13, 22 - fruit], [5 + fruit * 1.4 - 3, 12, 16 - fruit], 6), 1.5, 6);
        }
    });

export const torch = (): Mould =>
    model("cove torch", (mould) => {
        litBy(mould, true, 0, 5, 42, 210);
        mould.post({ kind: "wood", colour: "#b98a52" }, 0, 0, -3, 1.9, 36, 0.5);
        for (const up of [7, 15, 23]) mould.lathe({ kind: "cloth", colour: "#e6cf9c" }, 0, 0, up, eased([[1.4, -1], [2.8, 0], [1.4, 1]], 0.6), 10);
        mould.lathe({ kind: "wood", colour: "#7f5330" }, 0, 0, 30, eased([[0, 0], [2.4, 0], [5.8, 8], [4.6, 8], [0, 5]], 0.8), 12);
        mould.blob({ kind: "glow", colour: "#ffa53a", glow: 0.4 }, 0, 0, 42, 3.6, 3.4, 6.4, 0.2, 2, 1.6, 14);
    });
export const hookLamp = (): Mould =>
    model("cove hook lamp", (mould) => {
        litBy(mould, true, 10, 6, 25, 200);
        mould.tube(timber, curve([0, 0, -3], [-3, 0, 30], [10, 0, 38], 12), (share) => 2.7 - 1.2 * share, 8);
        mould.tube(dark, [[10, 0, 37], [10, 0, 32]], 0.6, 5);
        mould.lathe({ kind: "metal", colour: "#5c5148" }, 10, 0, 19, eased([[0, 0], [4, 0], [4, 2], [0, 2]], 0.6), 12);
        mould.lathe({ kind: "glow", colour: "#ffd98a", glow: 0.7 }, 10, 0, 21, eased([[0, 0], [2.8, 0], [3.4, 4], [2.8, 8], [0, 8]], 1.2), 12);
        mould.lathe({ kind: "metal", colour: "#5c5148" }, 10, 0, 29, eased([[0, 0], [4.6, 0], [1.4, 3.6], [0, 4]], 0.7), 12);
    });

const wedge = (from: number, to: number, inner: number, outer: number): Flat[] => [
    ...Array.from({ length: 6 }, (_, step): Flat => [Math.cos(from + ((to - from) * step) / 5) * outer, Math.sin(from + ((to - from) * step) / 5) * outer]),
    ...Array.from({ length: 4 }, (_, step): Flat => [Math.cos(to - ((to - from) * step) / 3) * inner, Math.sin(to - ((to - from) * step) / 3) * inner]),
];
type StoneKind = "paved" | "field" | "log" | "mill" | "shell" | "tiki";
export const coveStone = (kind: StoneKind, variant: number): Mould =>
    model(`cove stone ${kind} ${variant}`, (mould) => {
        const chance = (place: number) => lumps(place * 2.7, variant * 3.3, 6.5) + 0.5;
        const [rim, topping] = { paved: ["#a5937a", "#fff6e4"], field: ["#8f7a58", "#f7e8c0"], log: [["#7a5233", "#8a6340", "#6b4a30"][variant], "#f3cf98"], mill: ["#8d8478", "#f1ece2"], shell: ["#e2c28e", "#fff3d8"], tiki: [["#7d6a62", "#8a6f5c", "#74686a"][variant], "#f3d6aa"] }[kind];
        if (kind === "log") {
            mould.lathe({ kind: "wood", colour: rim, along: 2 }, 0, 0, 0, eased([[29, -4], [29.4, 4.4], [26.4, 7], [25, 5.6]], [0, 2, 1.4, 0]), 40);
            for (let knot = 0; knot < 9; knot++) mould.blob({ kind: "wood", colour: rim }, Math.cos(knot * 0.7 + variant) * 28.4, Math.sin(knot * 0.7 + variant) * 28.4, 0, 3 + 2 * chance(knot), 3 + 2 * chance(knot + 9), 6, 0.3, knot, 1.6, 12);
            for (const [ring, from, to] of [[0, 0, 6.6], [1, 6.2, 12.4], [2, 12, 18.6], [3, 18.2, 25.6]]) mould.lathe({ kind: "painted", colour: ring % 2 ? "#dfb67c" : topping, tint: 1 }, 1.4 - ring * 0.4, 0.8 - ring * 0.2, 0, eased([[to, 3], [to, 6.6], [from, 7], [from, 3]], [0, 0.9, 0.9, 0]), 36);
            return;
        }
        if (kind === "mill" || kind === "paved" || kind === "field") {
            mould.lathe({ kind: "stone", colour: rim }, 0, 0, 0, eased([[29.6, -4], [29.4, 2.6], [26, 4.4], [0, 4.4]], [0, 2, 1, 0]), 40);
            const parts = kind === "mill" ? 8 : kind === "field" ? 5 : 6 + (variant % 2);
            for (let part = 0; part < parts; part++) {
                const [from, to] = [part, part + 1].map((at) => ((at + (kind === "mill" ? 0 : 0.5 * (chance(at % parts) - 0.5))) / parts) * Math.PI * 2);
                const light = 0.88 + 0.12 * chance(part + 20);
                mould.slab({ kind: "stone", colour: `rgb(${colourOf(topping).map((part) => part * light * 255)})`, tint: 1 }, [wedge(from + 0.05, to - 0.05, kind === "mill" ? 7.6 : 11.6, 27.6)], 2, 4.6 + (kind === "mill" ? 0.3 : 0.9 * chance(part)), 1.5);
            }
            if (kind !== "mill") return mould.lathe({ kind: "stone", colour: topping, tint: 1 }, 0, 0, 0, eased([[10.4, 3], [10.4, 7.2], [0, 7.6]], [0, 1.4, 0]), kind === "field" ? 7 : 26);
            mould.lathe({ kind: "metal", colour: "#8a7f74" }, 0, 0, 0, eased([[7.4, 3], [7.4, 7.4], [4.4, 7.4], [4.2, 3]], [0, 0.8, 0.8, 0]), 24);
            return mould.lathe(dark, 0, 0, 0, eased([[4.6, 4.6], [0, 4.6]], 0), 16);
        }
        mould.lathe({ kind: kind === "shell" ? "sand" : "stone", colour: rim }, 0, 0, 0, eased([[29.6, -4], [29.4, 3.4], [25, 5.4], [0, 5.4]], [0, 3, 1.4, 0]), 44);
        mould.lathe({ kind: "stone", colour: topping, tint: 1 }, 0, 0, 0, eased([[22.8, 3], [22.6, 7.2], [19.8, 7.2], [18.8, 6.6], [0, 6.9]], [0, 1.6, 0.6, 1, 0]), 44);
        for (let place = 0; place < (kind === "shell" ? 11 : 14); place++) {
            const turn = (place / (kind === "shell" ? 11 : 14)) * Math.PI * 2 + (kind === "shell" ? 0.3 * chance(place) : 0);
            mould.within(placed(moved(Math.cos(turn) * 26, Math.sin(turn) * 26, 4.8), spun(turn)), () => {
                if (kind === "tiki") mould.slab({ kind: "painted", colour: place % 2 ? "#ffd27a" : "#2f9a8c" }, [[[-3, -3.4], [3.2, 0], [-3, 3.4]]], 0, 1.6, 0.6);
                else if (place % 3) mould.ball({ kind: "stone", colour: ["#cfc3b0", "#e9a98c", "#b9b0a4"][(place + variant) % 3] }, 0, 0, 0, 2.6 + chance(place), 3 + chance(place + 4), 1.8);
                else for (let rib = -2; rib <= 2; rib++) mould.within(spun(rib * 0.36), () => mould.ball({ kind: "enamel", colour: place % 2 ? "#ffc2a8" : "#fff3e0" }, 2, 0, 0.6, 3.4, 1.1, 1.4));
            });
        }
    });
export const coveBoot = (): Mould =>
    model("cove boot", (mould) => {
        mould.tube({ kind: "clay", colour: "#ffffff", tint: 1 }, curve([-2, 0, 15], [-2.4, 0, 6], [6.4, 0, 2.6], 12), (share) => 3.7 - 0.6 * Math.sin(share * Math.PI), 12);
        mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, 7, 0, 2.8, 4, 3.4, 2.9);
        mould.box({ kind: "clay", colour: "#4a3a33" }, 2.6, 0, -0.8, 15, 6, 1.8, 0.8);
        mould.lathe({ kind: "cloth", colour: "#f0e2c8" }, -2, 0, 13.6, eased([[3, 0], [4.6, 0], [4.6, 2.4], [3, 2.4]], 0.8), 14);
    });

export const flame = (variant: number): Build => (toys) => toys.facing(0, 0, 2, () => {
    for (const [colour, wide, high, up] of [["#ff6a10", 6.8, 14, 1], ["#ffb01e", 4.6, 9.4, 3], ["#ffec8a", 2.4, 5, 5]] as const) toys.loose.blob({ kind: "clay", colour, glow: 0.16 }, (variant - 1) * 1.1, -high * 0.8, up, wide, high, 3, 0.24, variant * 4 + up, 1.6, 16);
});
