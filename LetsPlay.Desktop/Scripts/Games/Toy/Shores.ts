import type { Random } from "../Contract.ts";
import { mix } from "../Geometry.ts";
import { between, seeded } from "../Random.ts";
import { campfire } from "./DesertLand.ts";
import { mesa } from "./Isle.ts";
import { barrel, chestToy, crate } from "./IsleModels.ts";
import { bush, curve, flower, house, lampPost, model, palm, pine, rock, roofed, tuft, walled, windowed } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { bollard, coil, dinghy, facing, perched, pot, rope, type Shoreline } from "./Obstacles.ts";
import { cream, first, of, ringOf, second } from "./Outdoors.ts";
import { archway, blade, brass, doorway, facade, ink, iron, luck, pendant, plank, timber, whole } from "./Props.ts";
import { beachBall, bucket, chair, dog, hut, parasol, towel } from "./Seaside.ts";

const slate: Skin = { kind: "painted", colour: "#46555f" };
const dark: Skin = { kind: "clay", colour: "#4c3d3a" };
const belt = (mould: Mould, reach: number): void => {
    for (let part = 0; part < 8; part++) mould.tube({ kind: "enamel", colour: part % 2 ? "#dd4b45" : "#f4ecdf" }, ringOf(reach, reach * 0.3, 4, (part / 8) * whole, ((part + 1) / 8) * whole), reach * 0.34, 10);
};
const board = (mould: Mould, tone: string, stripe: string, long: number, wide: number): void => {
    const loop = (grown: number): Flat[] => Array.from({ length: 40 }, (_, step): Flat => { const turn = (step / 40) * whole; const along = Math.sin(turn); return [Math.cos(turn) * wide * (along > 0 ? 1 : 1 - 0.1 * along * along) * grown, along * long * grown]; });
    mould.slab({ kind: "enamel", colour: tone }, [loop(1)], -1.6, 3.6, 1.5);
    mould.slab({ kind: "enamel", colour: stripe }, [[[-wide * 0.16, -long * 0.94], [wide * 0.16, -long * 0.94], [wide * 0.2, long * 0.92], [-wide * 0.2, long * 0.92]]], 1.4, 1.2, 0.4);
    mould.slab({ kind: "enamel", colour: stripe }, [Array.from({ length: 24 }, (_, step): Flat => [Math.cos((step / 24) * whole) * wide * 0.52, -long * 0.42 + Math.sin((step / 24) * whole) * wide * 0.52])], 1.2, 1.2, 0.4);
};
const flagOn = (mould: Mould, x: number, y: number, z: number, long: number, high: number, skin: Skin): void => mould.sheet(skin, 10, 5, (across, down) => [x + across * long, y + 2.4 * Math.sin(across * 6.4), z - down * high * (1 - across * 0.24) - across * 3]);

export const surfboard = (variant: number): Mould =>
    model(`surfboard${variant % 3}`, (mould) => mould.within(placed(moved(0, 0, 34), spun([0.12, -0.1, 0.06][variant % 3], 1), spun(-Math.PI / 2 + 0.16, 0)), () => board(mould, ["#e6a93c", "#4d9fb8", "#f4ecdf"][variant % 3], ["#f4ecdf", "#f0c35a", "#d8524a"][variant % 3], 42, 12)));
export const marram = (variant: number): Mould =>
    model(`marram${variant % 4}`, (mould) => {
        for (let leaf = 0; leaf < 19; leaf++) blade(mould, { kind: "grass", colour: of(["#a8b06c", "#94a25c", "#bfc07e", "#869655"], leaf) }, (luck(variant, leaf) - 0.5) * 15, (luck(variant + 4, leaf) - 0.5) * 9, -3, (luck(variant, leaf + 30) - 0.4) * 2.2 + (leaf % 6 ? 0 : 2.6), 8 + 14 * luck(variant, leaf + 9), 20 + 20 * luck(variant, leaf + 17), 1.5);
        if (variant % 2) for (let ear = 0; ear < 3; ear++) mould.tube({ kind: "clay", colour: "#d9c48e" }, curve([ear * 4 - 4, 0, 8], [ear * 5 - 3, 0, 36], [ear * 7 + 2, 0, 45 + ear * 3], 6), (share) => 0.6 + 1.5 * Math.max(0, share - 0.6) * (1.4 - share) * 6, 6);
    });
export const thrift = (variant: number): Mould =>
    model(`thrift${variant % 3}`, (mould) => {
        mould.blob({ kind: "foliage", colour: "#7f9a5a" }, 0, 0, 2, 12, 9.4, 5, 0.4, variant, 2, 18);
        for (let bloom = 0; bloom < 9 + (variant % 3) * 2; bloom++) {
            const far = 10.4 * Math.sqrt((bloom + 0.3) / (9 + (variant % 3) * 2));
            const [turn, high] = [bloom * 2.4 + variant, 17 - far * 0.5 + 4 * luck(variant, bloom + 20)];
            const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far * 0.8];
            mould.tube({ kind: "clay", colour: "#7f9a5a" }, [[x * 0.6, y * 0.6, 3], [x, y, high]], 0.5, 4);
            mould.ball({ kind: "clay", colour: of(["#e88fb0", "#d96f9c", "#f2b3c8"], bloom) }, x, y, high, 3, 3, 2.3);
        }
    });
export const drift = (variant: number): Mould =>
    model(`drift${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const bark: Skin = { kind: "wood", colour: of(["#b5a58f", "#a4937c", "#c0b19a"], kind), along: 0 };
        mould.tube(bark, curve([-38, 4, 4], [-4, -8 + kind * 3, 9], [36, 6, 4], 12), (share) => 6.4 - share * 3.6, 12);
        for (const [x, y, outX, outY, up] of kind === 1 ? [[-10, -1, -22, 17, 13], [8, 0, 21, -18, 12]] : [[4, -2, 18, 14, 17], [-18, 1, -33, -13, 9]]) mould.tube(bark, [[x, y, 7], [mix(x, outX, 0.6), mix(y, outY, 0.6), up], [outX, outY, up - 2]], (share) => 3.4 - share * 2.2, 8);
    });
export const anchor = (): Mould =>
    model("beachAnchor", (mould) => mould.within(placed(moved(0, 0, 10), spun(0.36), spun(-0.34, 1)), () => {
        const black: Skin = { kind: "metal", colour: "#4c535c" };
        mould.tube(black, [[0, 0, -8], [0, 0, 56]], 3.4, 10);
        mould.tube(black, [[-30, 0, 14], [-20, 0, -2], [0, 0, -10], [20, 0, -2], [30, 0, 14]], (share) => 4.4 - 2 * Math.abs(share - 0.5), 10);
        for (const side of [-1, 1]) mould.within(placed(moved(side * 30, 0, 15), spun(side * 0.6, 1)), () => mould.lathe(black, 0, 0, -6, eased([[0, 0], [7, 0], [0, 15]], [0, 1, 0.6]), 12));
        mould.tube({ kind: "wood", colour: "#8a6a4c" }, [[0, -22, 47], [0, 22, 47]], 3.2, 10);
        mould.within(placed(moved(0, 0, 63), spun(Math.PI / 2, 0)), () => mould.tube(black, ringOf(7, 0, 20), 1.8, 8));
    }));
export const chest = (): Mould => model("beachChest", (mould) => chestToy(mould, 1.1));
const bench = (): Mould =>
    model("shoreBench", (mould) => {
        for (const x of [-21, 21]) { mould.tube(iron, [[x, 6, 0], [x, 5, 13], [x, -6, 14], [x, -10, 31]], 1.7, 8); mould.tube(iron, [[x, -9, 0], [x, -6, 14]], 1.7, 8); }
        for (const y of [-4, 1, 6]) mould.box({ kind: "wood", colour: "#c99a62" }, 0, y, 14, 52, 4.4, 2.6, 1);
        for (const z of [20, 26]) mould.box({ kind: "wood", colour: "#c99a62" }, 0, -8.4 - (z - 20) * 0.2, z, 52, 2.6, 4.6, 1);
    });

export const kiosk = (variant: number): Mould =>
    model(`kiosk${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const front = 21;
        mould.box({ kind: "wood", colour: "#b8956a", along: 1 }, 0, 3, -1, 86, 58, 5, 1.2);
        mould.box(first, 0, -19, 4, 74, 4, 53, 1);
        for (const side of [-1, 1]) mould.box(first, side * 35, 0, 4, 4, 41, 53, 1);
        mould.box(dark, 0, -15.6, 5, 67, 3, 50, 0.6);
        for (let slat = 0; slat < 9; slat++) mould.box(slat % 2 ? cream : first, (slat - 4) * 8.1, front - 2, 4, 7.6, 3, 21, 0.9);
        mould.box({ kind: "wood", colour: "#d9b27c" }, 0, front - 5, 25, 78, 14, 3, 1.2);
        for (const z of [33, 44]) mould.box(plank, 0, -11, z, 62, 6, 1.8, 0.6);
        for (let jar = 0; jar < 16; jar++) mould.lathe({ kind: "enamel", colour: of(["#e2574c", "#f2b445", "#6fb07a", "#5aa3c8", "#e78fb0"], jar * 3 + kind) }, (jar % 8) * 7.8 - 27.3, -10.6, jar < 8 ? 35 : 46, eased([[0, 0], [2.7, 0], [2.7, 5.4], [1.4, 7], [0, 7]], 0.6), 12);
        mould.box(second, 0, -1, 56, 80, 47, 4.6, 1.8);
        for (let strip = 0; strip < 9; strip++) mould.sheet(strip % 2 ? { kind: "cloth", colour: "#f4ecdf" } : { kind: "cloth", colour: "#ffffff", tint: 2 }, 6, 12, (across, down) => {
            const hem = Math.max(0, (down - 0.8) / 0.2);
            return [(strip + across) * 9.2 - 41.4, front - 1 + Math.min(1, down / 0.8) * 15, 60 - Math.min(1, down / 0.8) * 8 - 1.4 * Math.sin(Math.min(1, down / 0.8) * Math.PI) - hem * (3 + 3.4 * Math.sin(across * Math.PI))];
        });
        for (let ware = 0; ware < 7; ware++) mould.within(moved(ware * 10 - 30, front - 4 + (ware % 2) * 2, 28), () => {
            if (kind === 0) { mould.lathe({ kind: "wood", colour: "#dfa35c" }, 0, 0, 0, eased([[0, 0], [0.8, 0], [3, 8], [0, 8]], 0.3), 12); mould.ball({ kind: "clay", colour: of(["#f29db4", "#f6ead2", "#9fd6b8"], ware) }, 0, 0, 10, 3.6); }
            else if (kind === 1) { if (ware % 2) return mould.ball({ kind: "clay", colour: "#f4d03f" }, 0, 0, 3, 4.4, 3.4, 3.2); mould.lathe({ kind: "enamel", colour: "#f7dc6a" }, 0, 0, 0, eased([[0, 0], [2.8, 0], [3.6, 9], [0, 9]], 0.5), 14); mould.tube({ kind: "enamel", colour: "#d8524a" }, [[0, 0, 4], [2, 0, 15]], 0.7, 5); }
            else if (kind === 2) mould.ball({ kind: "enamel", colour: of(["#e2574c", "#4fa3d1", "#f2b445", "#6fb07a"], ware) }, 0, 0, 4, 4.6);
            else if (kind === 3) mould.within(spun(ware * 0.4 - 1), () => { mould.ball({ kind: "enamel", colour: of(["#8fb8cc", "#e98f6b", "#a9c4ce"], ware) }, 0, 0, 2, 6, 2.6, 2); mould.ball({ kind: "enamel", colour: "#7ba3b8" }, -7, 0, 2, 2, 3, 1); });
            else mould.tube({ kind: "clay", colour: of(["#c98a4c", "#f29db4", "#7a4b32"], ware) }, ringOf(3.2, 2.4 + (ware % 2) * 1.4, 12), 1.9, 8);
        });
        for (let tray = 0; tray < 3; tray++) mould.within(placed(moved(tray * 24 - 24, front + 12, 4), spun(0.5, 0)), () => {
            mould.box({ kind: "wood", colour: of(["#c99a62", "#b98a54", "#d3a872"], tray) }, 0, 0, 0, 22, 17, 4, 1);
            mould.box({ kind: "clay", colour: kind === 3 ? "#dfeef2" : "#7a5638" }, 0, 0, 2.6, 19, 14, 2, 0.8);
            for (let ware = 0; ware < 8; ware++) mould.within(moved((ware % 4) * 4.8 - 7.2, Math.floor(ware / 4) * 6.6 - 3.3, 5), () => {
                if (kind === 1) mould.ball({ kind: "clay", colour: of(["#f4d03f", "#f0a33c", "#9ccb52"], tray) }, 0, 0, 1.4, 2.9, 2.7, 2.7);
                else if (kind === 2) mould.ball({ kind: "enamel", colour: of(["#e2574c", "#4fa3d1", "#f2b445", "#6fb07a"], ware + tray) }, 0, 0, 1.6, 2.8);
                else if (kind === 3) { mould.ball({ kind: "enamel", colour: of(["#7ba3b8", "#e98f6b", "#a9c4ce"], tray) }, 0, 0, 0.6, 1.7, 4.4, 1.6); mould.ball({ kind: "enamel", colour: "#5f8aa0" }, 0, -4.6, 0.6, 2.2, 1.3, 0.8); }
                else if (kind === 4) mould.tube({ kind: "clay", colour: of(["#f29db4", "#c98a4c", "#7a4b32"], ware + tray) }, ringOf(1.8, 1.4, 10), 1.2, 7);
                else { mould.lathe({ kind: "painted", colour: ware % 2 ? "#f4ecdf" : "#d8524a" }, 0, 0, -1, eased([[0, 0], [1.6, 0], [2.4, 3], [0, 3]], 0.3), 10); mould.ball({ kind: "clay", colour: of(["#f29db4", "#f6ead2", "#9fd6b8"], ware + tray) }, 0, 0, 3, 2.2); }
            });
        });
        mould.within(moved(0, -3, 60), () => {
            if (kind === 0) {
                mould.lathe({ kind: "wood", colour: "#dba058" }, 0, 0, 0, eased([[0, 0], [4, 0], [14, 26], [13, 28], [0, 28]], [0, 1.4, 1.4, 1, 0]), 32);
                for (let turn = 0; turn < 10; turn++) mould.tube({ kind: "wood", colour: "#b97f3e" }, [[Math.cos(turn * 0.628) * 4.4, Math.sin(turn * 0.628) * 4.4, 1], [Math.cos(turn * 0.628 + 0.7) * 13.8, Math.sin(turn * 0.628 + 0.7) * 13.8, 26]], 0.7, 5);
                for (const [x, y, z, reach, tone] of [[-8, 1, 34, 12, "#f29db4"], [8, 3, 34, 12, "#f6ead2"], [0, 0, 48, 12.6, "#9fd6b8"]] as const) { mould.blob({ kind: "clay", colour: tone }, x, y, z, reach, reach, reach * 0.94, 0.1, x, 1.4, 28); }
                mould.ball({ kind: "enamel", colour: "#d8392f" }, 0, 0, 62, 4);
                mould.tube({ kind: "clay", colour: "#5d7a3c" }, [[0, 0, 65], [4, 0, 72]], 0.7, 5);
            } else if (kind === 1) {
                mould.lathe({ kind: "enamel", colour: "#f7dc6a" }, 0, 0, 0, eased([[0, 0], [12, 0], [16, 36], [0, 36]], [0, 2, 2, 0]), 34);
                mould.lathe({ kind: "glass", colour: "#d9f1f0" }, 0, 0, 34, eased([[0, 0], [16.4, 0], [17.4, 9], [15.4, 9], [15, 1.4], [0, 1.4]], 0.6), 34);
                mould.tube({ kind: "enamel", colour: "#d8524a" }, [[-2, 0, 30], [6, 0, 62], [15, 0, 65]], 2.4, 9);
                facade(mould, -14, 5, 45, () => {
                    for (const [reach, tone, z] of [[13, "#f4c430", 0], [11.4, "#fbf3cf", 0.6]] as const) mould.lathe({ kind: "clay", colour: tone }, 0, 0, z - 2, eased([[0, 0], [reach, 0], [reach, 4], [0, 4]], 0.8), 30);
                    for (let slice = 0; slice < 8; slice++) mould.within(placed(spun(slice * 0.785 + 0.3)), () => mould.slab({ kind: "enamel", colour: "#f6d64a" }, [[[1.4, 0], [9.6, -2.8], [10.2, 0], [9.6, 2.8]]], 2, 1.4, 0.5));
                });
            } else if (kind === 2) {
                for (const [turn, tone, stripe] of [[0.5, "#4d9fb8", "#f4ecdf"], [-0.5, "#e6a93c", "#d8524a"]] as const) facade(mould, 0, turn * 6, 31, () => mould.within(spun(turn), () => board(mould, tone, stripe, 38, 10)));
                facade(mould, 0, 8, 26, () => mould.within(sized(0.8), () => belt(mould, 12)));
            } else if (kind === 3) {
                mould.within(placed(moved(0, 0, 22), spun(-0.12, 1)), () => {
                    mould.blob({ kind: "enamel", colour: "#f08c5a" }, 0, 0, 0, 31, 9, 17, 0.02, 2, 1, 36);
                    mould.ball({ kind: "enamel", colour: "#f8e6c4" }, 4, 1.6, -5, 25, 8.4, 11);
                    facade(mould, -28, 0, 0, () => mould.slab({ kind: "enamel", colour: "#d8653a" }, [[[4, 0], [-20, -17], [-14, 0], [-20, 17]]], -2.4, 5, 2));
                    facade(mould, 0, 0, 14, () => mould.slab({ kind: "enamel", colour: "#d8653a" }, [[[-15, 2], [-10, -12], [10, -8], [17, 3]]], -2, 4, 1.6));
                    mould.ball({ kind: "enamel", colour: "#ffffff" }, 18, 7, 4, 5, 3, 5);
                    mould.ball(ink, 19.4, 9.4, 4.4, 2.6, 1.6, 2.6);
                    for (let scale = 0; scale < 7; scale++) mould.within(placed(moved(-14 + scale * 4, 8.2 - Math.abs(scale - 3) * 0.3, 4 - (scale % 2) * 7), spun(Math.PI / 2, 0)), () => mould.tube({ kind: "enamel", colour: "#d8653a" }, ringOf(3.4, 0, 6, -1.2, 1.2), 0.7, 5));
                    mould.tube(ink, [[25, 7.4, -4], [21, 8.6, -7], [16, 8.8, -7]], 0.8, 5);
                });
                for (const x of [-12, 12]) mould.tube(iron, [[x, 0, -2], [x, 0, 12]], 1.6, 7);
            } else {
                facade(mould, 0, 0, 25, () => {
                    mould.tube({ kind: "clay", colour: "#c98a4c" }, ringOf(17, 0, 36), 9, 16);
                    mould.tube({ kind: "enamel", colour: "#f08fb0" }, ringOf(17, 3.4, 36).map(([x, y, z], step): Vec => [x * (1 + 0.03 * Math.sin(step * 1.9)), y * (1 + 0.03 * Math.sin(step * 1.9)), z]), (share) => 8 + 0.8 * Math.sin(share * 44), 16);
                    for (let crumb = 0; crumb < 26; crumb++) { const [turn, far] = [crumb * 2.4, 17 + (luck(crumb, 3) - 0.5) * 11]; mould.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far, 11.4 - Math.abs(far - 17) * 0.24), spun(crumb * 1.7)), () => mould.tube({ kind: "enamel", colour: of(["#fff3dc", "#5aa3c8", "#f2c744", "#6fb07a"], crumb) }, [[-2, 0, 0], [2, 0, 0]], 0.9, 6)); }
                });
                mould.box(iron, 0, 0, -2, 8, 5, 6, 1);
            }
        });
        mould.within(placed(moved(kind % 2 ? -50 : 50, 26, 0), spun(kind % 2 ? 0.3 : -0.3)), () => {
            for (const side of [-1, 1]) mould.within(placed(moved(0, side * 4, 0), spun(side * 0.2, 0)), () => { mould.box(timber, 0, 0, 0, 17, 1.8, 25, 0.8); mould.box({ kind: "clay", colour: "#3d4a48" }, 0, side * 0.8, 3, 13.4, 1.4, 18, 0.5); });
            for (const [z, wide] of [[17, 8], [13, 10], [9, 6]]) mould.box({ kind: "clay", colour: z === 17 ? "#f2c744" : "#f4ecdf" }, 0, 5.2 + (20 - z) * 0.2, z, wide, 0.8, 1.6, 0.3);
        });
    });
const balloons = (): Mould =>
    model("shoreBalloons", (mould) => {
        mould.box({ kind: "painted", colour: "#3f7cb5" }, 0, 0, 0, 20, 14, 18, 2);
        mould.box(cream, 0, 0, 17, 23, 17, 3, 1.2);
        for (const x of [-9, 9]) mould.within(placed(moved(x, 8, 5), spun(Math.PI / 2, 0)), () => mould.lathe(iron, 0, 0, -1, eased([[0, 0], [5, 0], [5, 2.4], [0, 2.4]], 0.8), 18));
        for (let each = 0; each < 11; each++) {
            const [turn, far] = [each * 2.4, 6.4 * Math.sqrt(each)];
            const [x, y, z] = [Math.cos(turn) * far, Math.sin(turn) * far * 0.7, 92 + 15 * luck(each, 4) - far * 0.9];
            mould.tube({ kind: "clay", colour: "#efe6d4" }, curve([0, 0, 19], [x * 0.3, y * 0.3, 50], [x, y, z - 12], 8), 0.45, 4);
            mould.ball({ kind: "enamel", colour: of(["#d8524a", "#f0b43c", "#4d9fb8", "#6fb07a", "#e78fb0", "#8f6fb8"], each) }, x, y, z, 10.4, 10.4, 12.4);
            mould.lathe({ kind: "enamel", colour: of(["#d8524a", "#f0b43c", "#4d9fb8", "#6fb07a", "#e78fb0", "#8f6fb8"], each) }, x, y, z - 14.4, eased([[0, 0], [2.4, 0], [0, 4]], 0.4), 8);
        }
    });

export const quayHouse = (variant: number): Mould =>
    model(`quayHouse${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const [wide, deep, high, peak] = [[46, 42, 56, 24], [62, 44, 38, 26], [40, 40, 68, 22], [54, 44, 50, 28]][kind];
        const front = deep / 2;
        mould.box({ kind: "stone", colour: "#a9a496" }, 0, 0, -2, wide + 5, deep + 5, 7, 1.6);
        walled(mould, wide, deep, high, peak, { kind: "painted", colour: "#ffffff", tint: 1 });
        roofed(mould, wide, deep, high, peak, second, 6, 4);
        for (const side of [-1, 1]) mould.tube(cream, [[side * (wide / 2 + 4), front + 4, high - 3], [0, front + 4, high + peak + 2]], 1.8, 8);
        const doorX = [11, -17, 0, 14][kind];
        doorway(mould, doorX, front, 1, 13, 23, cream, { kind: "painted", colour: ["#3f6f8f", "#b8503f", "#4b7a5a", "#8f5a3a"][kind] });
        mould.box({ kind: "stone", colour: "#c6bfae" }, doorX, front + 6, -1, 20, 8, 3, 1);
        const rows = kind === 1 ? [10] : kind === 2 ? [32, 52] : [32];
        for (const z of rows) for (const x of [-1, 1]) windowed(mould, x * wide * 0.25, front, z, 9, 11.4, (kind + z) % 4 === 0);
        if (kind !== 2) windowed(mould, [-11, 15, 0, -13][kind], front, 9, 12, 13, kind === 0);
        facade(mould, 0, front, high + peak * 0.34, () => { mould.lathe(cream, 0, 0, -2, eased([[0, 0], [6, 0], [6, 3.4], [0, 3.4]], 0.8), 24); mould.lathe({ kind: "glass", colour: "#4b6f8f" }, 0, 0, 0, eased([[0, 0], [4.2, 0], [4.2, 2.6], [0, 2.6]], 0.4), 24); });
        for (const x of kind === 2 ? [-10, 10] : [-wide * 0.25]) for (let plant = 0; plant < 4; plant++) mould.blob({ kind: "foliage", colour: of(["#6f9a52", "#e0607a", "#86ad5c", "#f0b43c"], plant + kind) }, x - 4.5 + plant * 3, front + 4, rows[0] - 1.4, 2.6, 2.4, 2.6, 0.5, plant, 2, 10);
        if (kind === 1) facade(mould, 15, front + 3, 33, () => { mould.box({ kind: "painted", colour: "#46555f" }, 0, 0, -1, 25, 12, 2.4, 1.4); mould.ball({ kind: "enamel", colour: "#f4ecdf" }, 1.6, 0, 2, 6.4, 3, 1.4); mould.slab({ kind: "enamel", colour: "#f4ecdf" }, [[[-4, 0], [-9, -3.6], [-7.6, 0], [-9, 3.6]]], 1, 1.4, 0.5); });
        if (kind === 2) { mould.box(timber, 0, front + 9, high + 1, 4.4, 24, 4.4, 1); mould.tube(rope, [[0, front + 18, high], [0, front + 18, 26]], 0.8, 5); mould.within(moved(0, front + 18, 13), () => { mould.box({ kind: "wood", colour: "#d3a062" }, 0, 0, 0, 12, 12, 11, 1); mould.tube(rope, [[-6.6, 0, 0], [0, 0, 14], [6.6, 0, 0]], 0.8, 5); }); }
        mould.box({ kind: "clay", colour: "#a86450" }, wide * (kind % 2 ? 0.26 : -0.26), -6, high + 4, 9, 9, peak + 8, 1);
        mould.box({ kind: "stone", colour: "#cfc7b8" }, wide * (kind % 2 ? 0.26 : -0.26), -6, high + peak + 11, 11, 11, 3, 1);
    });
export const crane = (): Mould =>
    model("quayCrane", (mould) => {
        const beam: Skin = { kind: "wood", colour: "#9a7248", along: 2 };
        mould.lathe({ kind: "stone", colour: "#a9a496" }, 0, 0, -2, eased([[0, 0], [27, 0], [25, 10], [0, 10]], 2), 36);
        mould.box(beam, 0, 0, 8, 12, 12, 78, 2);
        for (const [x, y] of [[-15, 0], [15, 0], [0, -15], [0, 15]]) mould.tube(beam, [[x, y, 8], [x * 0.24, y * 0.24, 38]], 2.8, 8);
        mould.tube(beam, [[0, 0, 40], [36, 8, 82], [70, 15, 122]], 4.8, 10);
        mould.tube(beam, [[0, 0, 80], [35, 8, 86]], 3.4, 8);
        mould.tube(rope, [[-4, 0, 86], [70, 15, 124]], 1.3, 6);
        mould.within(placed(moved(-15, 9, 40), spun(Math.PI / 2, 0)), () => {
            mould.tube(timber, ringOf(16, 0, 26), 2.2, 8);
            for (let spoke = 0; spoke < 6; spoke++) mould.tube(timber, [[0, 0, 0], [Math.cos(spoke * 1.047) * 16, Math.sin(spoke * 1.047) * 16, 0]], 1.4, 6);
            mould.lathe({ kind: "cloth", colour: "#cdb586" }, 0, 0, -14, eased([[0, 0], [6.4, 0], [6.4, 12], [0, 12]], 1), 18);
        });
        mould.within(placed(moved(70, 15, 122), spun(Math.PI / 2, 0)), () => mould.lathe(iron, 0, 0, -3, eased([[0, 0], [7, 0], [5, 3], [7, 6], [0, 6]], 0.8), 20));
        mould.tube(rope, [[75, 15, 122], [75, 15, 72]], 1, 6);
        mould.lathe(iron, 75, 15, 66, eased([[0, 0], [3, 0], [3, 7], [0, 8]], 0.8), 12);
        mould.within(placed(moved(75, 15, 30), spun(0.4)), () => {
            mould.box({ kind: "wood", colour: "#d3a062" }, 0, 0, 0, 27, 27, 21, 1.4);
            for (const side of [-1, 1]) for (const z of [0, 16]) { mould.box({ kind: "wood", colour: "#a8703f" }, 0, side * 13, z, 29, 2.4, 5, 0.8); mould.box({ kind: "wood", colour: "#a8703f" }, side * 13, 0, z, 2.4, 29, 5, 0.8); }
            for (const [x, y] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) mould.tube(rope, [[x, y, -1], [x, y, 21], [0, 0, 38]], 1, 6);
        });
        flagOn(mould, 0, 0, 104, 24, 13, { kind: "cloth", colour: "#d8524a" });
        mould.tube(iron, [[0, 0, 84], [0, 0, 106]], 1.1, 6);
    });
export const netRack = (): Mould =>
    model("quayNets", (mould) => {
        for (const x of [-34, 34]) { mould.tube(timber, [[x, -9, -2], [x * 0.97, 0, 50]], 2.4, 8); mould.tube(timber, [[x, 9, -2], [x * 0.97, 0, 50]], 2.4, 8); }
        mould.tube(plank, [[-40, 0, 49], [40, 0, 49]], 2.2, 8);
        const at = (across: number, down: number): Vec => [-31 + across * 62, 2 + 10 * down + 2 * Math.sin(across * 9 + down * 4), 49 - down * (38 + 6 * Math.sin(across * 5)) + 0.6];
        const web: Skin = { kind: "cloth", colour: "#4f8f86" };
        for (let line = 0; line < 15; line++) mould.tube(web, Array.from({ length: 9 }, (_, step) => at(line / 14, step / 8)), 0.55, 4);
        for (let line = 1; line < 9; line++) mould.tube(web, Array.from({ length: 13 }, (_, step) => at(step / 12, line / 8)), 0.55, 4);
        for (let float = 0; float < 8; float++) mould.ball({ kind: "enamel", colour: of(["#e6a93c", "#d8524a", "#f4ecdf"], float) }, ...at(float / 7, 1), 3.6);
        for (const [x, tone] of [[-22, "#d8524a"], [4, "#f4ecdf"], [24, "#e6a93c"]] as const) { mould.tube(rope, [[x, -1, 49], [x, -3, 38]], 0.7, 5); mould.ball({ kind: "enamel", colour: tone }, x, -3, 33, 5.4, 5.4, 6.4); }
    });
export const fishBox = (variant: number): Mould =>
    model(`fishBox${variant % 4}`, (mould) => {
        const paint: Skin = { kind: "enamel", colour: of(["#3f7cb5", "#e6893c", "#4b9467", "#d8524a"], variant) };
        mould.box(paint, 0, 0, 0, 27, 19, 3, 1);
        for (const side of [-1, 1]) { mould.box(paint, 0, side * 9, 1, 28, 2.6, 11, 1); mould.box(paint, side * 13, 0, 1, 2.6, 19, 11, 1); }
        for (let cube = 0; cube < 18; cube++) mould.ball({ kind: "enamel", colour: cube % 3 ? "#e4f2f5" : "#c8e2ea" }, (luck(cube, 1) - 0.5) * 21, (luck(cube, 2) - 0.5) * 13, 7 + 2 * luck(cube, 3), 2.6);
        for (let fish = 0; fish < 4; fish++) mould.within(placed(moved(fish * 5.6 - 8.4, (fish % 2) * 2 - 1, 10.4), spun(0.3 * (luck(variant, fish) - 0.5) + Math.PI / 2)), () => {
            mould.ball({ kind: "enamel", colour: of(["#8fb3c4", "#e9a07a", "#b9cbd2"], fish + variant) }, 0, 0, 0, 7, 2.4, 1.8);
            mould.ball({ kind: "enamel", colour: "#6f97aa" }, -7.6, 0, 0, 2, 3, 0.8);
            mould.ball(ink, 5, 0.6, 1.6, 0.7);
        });
    });
const cat = (): Mould =>
    model("quayCat", (mould) => {
        const [coat, pale]: Skin[] = [{ kind: "clay", colour: "#e09a4e" }, { kind: "clay", colour: "#f6ead6" }];
        mould.blob(coat, 0, 0, 9, 9, 8, 10, 0.04, 3, 1.2, 26);
        mould.ball(pale, 2, 5, 9, 5, 4, 7);
        mould.ball(coat, 3, 3, 23, 8, 7.4, 7);
        mould.ball(pale, 5, 8, 20.6, 3.6, 2.8, 2.6);
        mould.ball({ kind: "enamel", colour: "#d8707c" }, 5.6, 10.6, 21.6, 1);
        for (const side of [-1, 1]) {
            mould.lathe(coat, 3 + side * 4.6, 2.4, 27, eased([[0, 0], [3.2, 0], [0.4, 7], [0, 7]], [0, 0.6, 0.3, 0]), 10);
            mould.ball({ kind: "enamel", colour: "#2c2a26" }, 4 + side * 3.4, 9, 24, 1.2, 1, 1.6);
            mould.ball(pale, side * 4 + 2, 8, 1.4, 3, 4, 2);
        }
        for (let stripe = 0; stripe < 3; stripe++) mould.tube({ kind: "clay", colour: "#b8702e" }, [[-8 + stripe, -2, 7 + stripe * 5], [-4 + stripe, 6 - stripe, 9 + stripe * 5]], 0.9, 5);
        mould.tube(coat, curve([-7, 0, 3], [-20, 6, 2], [-14, 14, 4], 10), (share) => 2.8 - share, 9);
    });

export const boathouse = (): Mould =>
    model("shoreBoathouse", (mould) => {
        const [wide, deep, high, peak] = [96, 78, 46, 38];
        const front = deep / 2;
        mould.box({ kind: "stone", colour: "#a9a496" }, 0, 0, -3, wide + 6, deep + 6, 8, 2);
        walled(mould, wide, deep, high, peak, { kind: "painted", colour: "#b8483c" });
        for (let slat = 0; slat < 13; slat++) { const x = (slat - 6) * 7.6; mould.box({ kind: "painted", colour: "#a03c32" }, x, front + 0.4, 2, 0.9, 1, high + peak * (1 - Math.abs(x) / (wide / 2)) - 4, 0.3); }
        roofed(mould, wide, deep, high, peak, slate, 7, 6);
        for (const side of [-1, 1]) { mould.tube(cream, [[side * (wide / 2 + 5), front + 6, high - 4], [0, front + 6, high + peak + 2]], 2.4, 8); mould.box(cream, side * (wide / 2 - 1), front + 0.4, 2, 4, 3, high - 2, 1); }
        mould.box(cream, 0, front + 1, 45, 66, 3, 4, 1);
        mould.box(dark, 0, front + 0.6, 2, 56, 2, 43, 0.6);
        mould.within(placed(moved(0, front - 26, 12), spun(Math.PI / 2), sized(0.52)), () => { for (const [grown, tone] of [[1, "#3f7cb5"], [0.9, "#c69a66"]] as const) mould.within(sized(grown), () => mould.lathe({ kind: "painted", colour: tone }, 0, 0, -10, eased([[0, 0], [18, 0], [38, 34], [0, 34]], [0, 8, 1, 0]), 30)); });
        for (const side of [-1, 1]) mould.within(placed(moved(side * 29, front + 2, 2), spun(side > 0 ? -0.6 : 0.6), moved(side * 14, 0, 0)), () => {
            mould.box({ kind: "painted", colour: "#a03c32" }, 0, 0, 0, 27, 3, 41, 1);
            for (const z of [0, 37]) mould.box(cream, 0, 1.6, z, 27, 2, 4, 0.7);
            for (const x of [-12, 12]) mould.box(cream, x, 1.6, 0, 4, 2, 41, 0.7);
            mould.tube(cream, [[-11, 2, 3], [11, 2, 38]], 1.6, 6);
            mould.tube(cream, [[11, 2, 3], [-11, 2, 38]], 1.6, 6);
        });
        facade(mould, 0, front + 3, 62, () => belt(mould, 9));
        mould.lathe({ kind: "glow", colour: "#ffd98c", glow: 0.5 }, 40, front + 6, 30, eased([[0, 0], [3, 0], [3, 6], [0, 8]], 0.6), 12);
        mould.tube(iron, [[40, front, 42], [40, front + 6, 42], [40, front + 6, 37]], 0.8, 5);
        mould.box(cream, 0, 0, high + peak + 2, 13, 13, 11, 1);
        mould.lathe(slate, 0, 0, high + peak + 12, eased([[0, 0], [11, 0], [0, 13]], [0, 1, 0.6]), 4, 0.785);
        mould.tube(iron, [[0, 0, high + peak + 24], [0, 0, high + peak + 40]], 0.9, 5);
        facade(mould, 0, 0, high + peak + 35, () => mould.slab(brass, [[[-13, 0], [2, -1.6], [2, -5], [12, 0], [2, 5], [2, 1.6]]], -1, 2, 0.6));
    });
const trestled = (): Mould =>
    model("shoreTrestles", (mould) => {
        for (const x of [-38, 38]) { mould.box(timber, x, 0, 20, 7, 62, 5, 1.2); for (const y of [-26, 26]) for (const side of [-1, 1]) mould.tube(timber, [[x + side * 10, y * 1.1, -1], [x, y, 21]], 2.2, 7); }
        for (let step = 0; step < 6; step++) mould.tube(plank, [[-8, 46 - step * 1.4, 6 + step * 8], [10, 46 - step * 1.4, 6 + step * 8]], 1.4, 6);
        for (const x of [-9, 11]) mould.tube(plank, [[x, 50, -1], [x, 36, 52]], 1.8, 7);
    });
const paints = (): Mould =>
    model("shorePaints", (mould) => {
        mould.box({ kind: "cloth", colour: "#e4dccb" }, 2, 3, -0.6, 62, 32, 1.6, 0.6);
        for (const [x, y, tone] of [[-18, -4, "#3f7cb5"], [-4, 4, "#d8524a"], [12, -3, "#e6a93c"], [25, 7, "#f4ecdf"]] as const) {
            mould.lathe({ kind: "metal", colour: "#aeb4b8" }, x, y, 0, eased([[0, 0], [6, 0], [6, 11], [0, 11]], 0.8), 20);
            mould.lathe({ kind: "enamel", colour: tone }, x, y, 10, eased([[0, 0], [5.4, 0], [5.4, 1.6], [0, 1.6]], 0.5), 20);
            mould.tube({ kind: "enamel", colour: tone }, [[x + 5, y + 4, 10], [x + 6, y + 4.6, 5]], 1.2, 6);
            mould.ball({ kind: "enamel", colour: tone }, x + 9, y + 9, 0.8, 4, 3, 0.8);
        }
        mould.within(placed(moved(12, -3, 13), spun(0.6), spun(0.12, 1)), () => { mould.tube({ kind: "wood", colour: "#c69a66" }, [[-13, 0, 0], [0, 0, 0]], 1.4, 7); mould.box({ kind: "metal", colour: "#9aa1a6" }, 3, 0, -1.6, 6, 4, 3.2, 0.6); mould.box({ kind: "enamel", colour: "#e6a93c" }, 8, 0, -1.8, 6, 4.4, 3.4, 1); });
    });
const oars = (): Mould =>
    model("shoreOars", (mould) => {
        for (const x of [-26, 26]) { mould.box(timber, x, 0, -2, 5, 5, 46, 1); mould.box(timber, x, 2, 0, 5, 18, 4, 1); }
        for (const z of [14, 38]) mould.box(plank, 0, 1, z, 60, 4, 5, 1);
        for (const [place, tone] of ["#d8524a", "#3f7cb5", "#e6a93c", "#6fb07a"].entries()) mould.within(placed(moved(place * 12 - 18, 7, 0), spun(-0.13, 0), spun((luck(place, 4) - 0.5) * 0.1, 1)), () => {
            mould.tube(plank, [[0, 0, 0], [0, 0, 62]], 1.7, 8);
            facade(mould, 0, 0, 72, () => { mould.slab({ kind: "painted", colour: tone }, [[[-3, 14], [3, 14], [5.4, -8], [3.4, -13], [-3.4, -13], [-5.4, -8]]], -1, 2.2, 0.8); mould.box(cream, 0, -4, 1, 10, 3.4, 0.9, 0.4); });
        });
    });
export const timbers = (): Mould =>
    model("shoreTimbers", (mould) => {
        for (const x of [-34, 30]) mould.box(timber, x, 0, 0, 6, 42, 5, 1);
        for (let layer = 0; layer < 4; layer++) {
            for (let slat = 0; slat < 5 - (layer === 3 ? 2 : 0); slat++) mould.box({ kind: "wood", colour: of(["#d9b27c", "#c99a62", "#e2c08e", "#bd8e58"], layer * 3 + slat), along: 0 }, (luck(layer, slat) - 0.5) * 11, slat * 8.4 - 16.8, 5 + layer * 6.4, 88 + 12 * luck(layer, slat + 9), 7.6, 4.6, 1);
            if (layer < 3) for (const x of [-30, 28]) mould.box(timber, x, 0, 9.6 + layer * 6.4, 4, 40, 1.8, 0.4);
        }
        mould.within(placed(moved(20, 16, 30), spun(0.3)), () => { mould.box({ kind: "metal", colour: "#b6bdc2" }, 6, 0, 0, 26, 1, 7, 0.4); mould.box({ kind: "painted", colour: "#d8524a" }, -11, 0, 0, 11, 2.6, 9, 1.4); });
    });
const sailLine = (): Mould =>
    model("shoreSail", (mould) => {
        for (const x of [-52, 52]) { mould.tube(timber, [[x, 0, -3], [x * 1.02, 0, 74]], 2.7, 8); mould.tube(rope, [[x * 1.02, 0, 72], [x * 1.4, 6, 0]], 0.8, 5); }
        pendant(mould, rope, [-53, 0, 72], [53, 0, 72], 7, 0.9);
        const top = (x: number) => 72 - 7 * Math.cos((x / 106) * Math.PI);
        for (let strip = 0; strip < 6; strip++) mould.sheet({ kind: "cloth", colour: strip % 2 ? "#f4ecdf" : "#d8685a" }, 5, 12, (across, down) => { const x = -42 + (strip + across) * 13; return [x + 3 * down * Math.sin(strip), 7 * Math.sin(down * 2.6 + strip * 0.6) * down, top(x) - down * (55 - 20 * ((strip + across) / 6))]; });
        for (let peg = 0; peg < 7; peg++) mould.box({ kind: "wood", colour: "#e2c08e" }, -42 + peg * 13, 1, top(-42 + peg * 13) - 3, 2.4, 2.6, 6, 0.6);
    });

const kite = (): Mould =>
    model("shoreKite", (mould) => {
        const spine: Vec[] = curve([-60, 34, 1], [-40, 12, 44], [6, -2, 66], 14);
        mould.tube({ kind: "clay", colour: "#efe6d4" }, spine, 0.5, 4);
        mould.tube(timber, [[-60, 34, -4], [-61, 35, 12]], 2, 7);
        mould.within(placed(moved(10, -4, 74), spun(0.5, 1), spun(-0.96, 0)), () => {
            for (const [tone, corners] of [["#d8524a", [[0, -30], [20, -6], [0, -6]]], ["#f0b43c", [[0, -30], [-20, -6], [0, -6]]], ["#4d9fb8", [[20, -6], [0, 32], [0, -6]]], ["#6fb07a", [[-20, -6], [0, 32], [0, -6]]]] as const) mould.slab({ kind: "cloth", colour: tone }, [corners.map(([x, y]): Flat => [x, y])], -0.8, 1.8, 0.6);
            mould.tube(plank, [[0, -30, 1.4], [0, 32, 1.4]], 1, 6);
            mould.tube(plank, [[-20, -6, 1.4], [20, -6, 1.4]], 1, 6);
            const tail = Array.from({ length: 24 }, (_, step): Vec => [9 * Math.sin(step * 0.6), 32 + step * 2.4, -step * 0.9]);
            mould.tube(rope, tail, 0.6, 5);
            for (let bow = 0; bow < 5; bow++) { const [x, y, z] = tail[4 + bow * 4]; for (const side of [-1, 1]) mould.ball({ kind: "cloth", colour: of(["#d8524a", "#f0b43c", "#4d9fb8"], bow) }, x + side * 4, y, z, 4, 2.4, 1.2); }
        });
    });
export const windsock = (): Mould =>
    model("shoreSock", (mould) => {
        mould.tube(cream, [[0, 0, -4], [0, 0, 82]], 1.9, 8);
        mould.tube(iron, [[0, 0, 82], [7, 0, 82]], 1, 6);
        for (let part = 0; part < 5; part++) mould.tube({ kind: "cloth", colour: part % 2 ? "#f4ecdf" : "#e0653f" }, Array.from({ length: 4 }, (_, step): Vec => { const share = (part + step / 3) / 5; return [7 + share * 46, 3 * Math.sin(share * 5), 82 - 11 * share ** 1.6]; }), (share) => 8 - (part + share) * 0.9, 16);
    });
const fishHut = (): Mould =>
    model("shoreFishHut", (mould) => {
        const [wide, deep, high, peak] = [56, 42, 34, 24];
        for (const x of [-24, 0, 24]) for (const y of [-17, 19]) mould.tube(timber, [[x, y, -6], [x, y, 8]], 2.8, 8);
        mould.box({ kind: "wood", colour: "#b8956a", along: 1 }, 0, 6, 6, 70, 60, 4, 1.2);
        mould.within(moved(0, -3, 10), () => {
            walled(mould, wide, deep, high, peak, { kind: "wood", colour: "#7f98a0", along: 0 });
            for (let slat = 1; slat < 6; slat++) mould.box({ kind: "wood", colour: "#6c868f" }, 0, deep / 2 + 0.3, slat * 6, wide, 1, 1, 0.3);
            roofed(mould, wide, deep, high, peak, { kind: "painted", colour: "#b8564a" }, 6, 6);
            doorway(mould, 9, deep / 2, 0, 14, 25, cream, { kind: "painted", colour: "#d9a13c" });
            windowed(mould, -14, deep / 2, 12, 12, 12, true);
        });
        for (const [x, z, tone] of [[-27, 34, "#e6a93c"], [-23, 27, "#d8524a"], [-28, 22, "#f4ecdf"], [24, 32, "#4b9467"], [28, 25, "#e6a93c"]] as const) { mould.tube(rope, [[x * 0.94, 19, z + 10], [x, 21, z]], 0.7, 5); mould.ball({ kind: "enamel", colour: tone }, x, 22, z - 3, 4, 4, 5.4); }
        mould.box({ kind: "clay", colour: "#7a7f80" }, 18, -8, 46, 7, 7, 24, 1);
        mould.lathe({ kind: "clay", colour: "#5f6466" }, 18, -8, 70, eased([[0, 0], [6, 0], [0, 6]], [0, 0.8, 0.6]), 14);
        for (let step = 0; step < 3; step++) mould.box({ kind: "wood", colour: "#c9a878" }, 9, 39 + step * 6, 5 - step * 3, 22, 7, 2.6, 0.9);
        mould.tube(plank, [[-32, 34, 9], [-25, 20, 60]], 1.2, 6);
        mould.tube({ kind: "clay", colour: "#efe6d4" }, [[-25, 20, 60], [-37, 34, 26], [-36, 36, 12]], 0.4, 4);
    });
export const guardTower = (): Mould =>
    model("shoreGuard", (mould) => {
        const [wide, deep, floor] = [46, 38, 38];
        for (const x of [-1, 1]) for (const y of [-1, 1]) mould.tube(cream, [[x * 27, y * 22, -4], [x * 20, y * 16, floor]], 2.6, 8);
        for (const side of [-1, 1]) mould.tube(cream, [[side * 25.6, 21, 5], [side * -22, 18, 28]], 1.7, 7);
        mould.box({ kind: "wood", colour: "#c9a878", along: 1 }, 0, 4, floor, 62, 56, 4, 1.4);
        mould.within(moved(0, -4, floor + 4), () => {
            mould.box({ kind: "painted", colour: "#d8524a" }, 0, 0, 0, wide, deep, 14, 1.2);
            for (const [x, y] of [[-21, -17], [21, -17], [-21, 17], [21, 17]]) mould.box(cream, x, y, 13, 4, 4, 20, 1);
            mould.box(dark, 0, 0, 13, wide - 5, deep - 8, 19, 1);
            mould.box({ kind: "glass", colour: "#5c93ae" }, 0, deep / 2 - 3, 15, wide - 8, 2, 16, 0.8);
            mould.box(cream, 0, deep / 2 - 1.6, 14, 2.4, 2, 18, 0.6);
            for (let row = 0; row < 7; row++) mould.box(row % 2 ? cream : { kind: "painted", colour: "#d8524a" }, 0, -26 + row * 8.6, 33 - Math.abs(row - 2.6) * 0.5, 62, 8.2, 3.6, 1.2);
            facade(mould, -13, deep / 2 + 1, 7, () => mould.within(sized(0.7), () => belt(mould, 8)));
        });
        for (const [fromX, toX] of [[-29, -6], [18, 29]]) { mould.tube(cream, [[fromX, 30, floor + 16], [toX, 30, floor + 16]], 1.5, 7); for (const x of [fromX, toX]) mould.tube(cream, [[x, 30, floor + 3], [x, 30, floor + 16]], 1.5, 7); }
        for (let step = 0; step < 6; step++) mould.box({ kind: "wood", colour: "#c9a878" }, 6, 36 + step * 6, floor - 5 - step * 6.4, 22, 6.4, 2.6, 0.9);
        for (const x of [-6, 18]) mould.tube(cream, [[x, 32, floor + 1], [x, 70, -2]], 2, 7);
        mould.tube(cream, [[28, -22, floor + 30], [28, -22, floor + 74]], 1.4, 7);
        for (const [z, tone] of [[74, "#d8524a"], [65, "#f0b43c"]] as const) flagOn(mould, 28, -22, floor + z, 25, 9.4, { kind: "cloth", colour: tone });
    });

const tent = (): Mould =>
    model("shoreTent", (mould) => {
        for (const y of [-34, 34]) for (const side of [-1, 1]) mould.tube(timber, [[side * 34, y, -3], [side * -4, y * 0.98, 52]], 2.2, 8);
        mould.tube(plank, [[0, -40, 48], [0, 40, 48]], 2.2, 8);
        for (const side of [-1, 1]) for (let strip = 0; strip < 4; strip++) mould.sheet({ kind: "cloth", colour: strip % 2 ? "#cfc2a6" : "#ece2cc" }, 6, 12, (across, down) => [side * (down * 41 - 2 * Math.sin(down * Math.PI)), -35 + (strip + across) * 17.5, 50 - down * 47 - 5 * Math.sin(down * Math.PI) * (1 - 0.6 * Math.sin((strip + across) * 1.6)) + (down > 0.94 ? 1.4 * Math.sin((strip + across) * 9) : 0)]);
        for (const [down, y] of [[0.4, 8], [0.62, -12]]) mould.within(placed(moved(down * 41 + 1.6, y, 50 - down * 47 - 2), spun(0.86, 1)), () => mould.box({ kind: "cloth", colour: "#c9694f" }, 0, 0, 0, 13, 12, 1.4, 0.5));
        mould.box({ kind: "cloth", colour: "#5d8aa0" }, 0, 12, 0, 34, 54, 3, 1.2);
        mould.box({ kind: "cloth", colour: "#d9b25a" }, 0, 26, 2, 34, 9, 1.4, 0.5);
        for (const side of [-1, 1]) for (const y of [-34, 0, 34]) mould.lathe(timber, side * 45, y, -3, eased([[0, 0], [1.7, 0], [1.4, 10], [0, 10]], 0.4), 8);
    });
const lookout = (): Mould =>
    model("shoreLookout", (mould) => {
        mould.tube({ kind: "wood", colour: "#94694a", along: 2 }, [[0, 0, -6], [1, 0, 70], [3, 0, 138]], (share) => 5.4 - share * 2.2, 14);
        mould.lathe({ kind: "wood", colour: "#a8703f", along: 2 }, 2.4, 0, 88, eased([[0, 0], [12, 0], [15, 17], [12.6, 17], [10, 3], [0, 3]], 0.8), 22);
        for (const z of [92, 101]) mould.lathe(iron, 2.4, 0, z, eased([[12.6, 0], [14.6, 0], [15, 2.4], [13, 2.4]], 0.5), 22);
        for (let rung = 0; rung < 10; rung++) mould.tube(plank, [[-8, 5, 6 + rung * 8.4], [9, 5, 6 + rung * 8.4]], 1.2, 6);
        for (const x of [-8, 9]) mould.tube(rope, [[x, 5, 0], [x, 5, 90]], 0.8, 5);
        for (const [x, y] of [[-40, 16], [38, 20], [4, -36]]) mould.tube(rope, [[2, 0, 84], [x, y, 0]], 0.8, 5);
        flagOn(mould, 3, 0, 137, 40, 22, { kind: "cloth", colour: "#d8524a" });
        for (let stone = 0; stone < 8; stone++) mould.blob({ kind: "stone", colour: of(["#8f8c93", "#7b7880", "#a29fa5"], stone) }, Math.cos(stone * 0.785) * 11, Math.sin(stone * 0.785) * 10, 3, 6.6, 5.6, 5, 0.3, stone, 1.3, 14);
    });

type Cliff = readonly [x: number, y: number, wide: number, deep: number, up: number];
const cliffs = ({ toys, across }: Shoreline, stone: string, grass: string, rubble: readonly string[], all: readonly Cliff[]): void => {
    for (const [place, [x, y, wide, deep, up]] of all.entries()) {
        mesa(toys, across(x), y, wide, deep, up, stone, grass, place * 1.7 + up);
        for (let blades = 0; blades < 11; blades++) {
            const [turn, far] = [blades * 2.4 + place, 0.9 * Math.sqrt((blades + 0.6) / 11)];
            toys.put(tuft(), across(x + Math.cos(turn) * wide * far * 0.92), y + Math.sin(turn) * deep * far * 0.9, { z: up, size: 0.9 + 0.8 * luck(place, blades), turn: blades, tint: of(["#8bab58", "#7a9a4e", "#a3b96a"], blades) });
        }
        for (let boulder = 0; boulder < 7; boulder++) {
            const turn = -0.5 + boulder * 0.36 + 0.24 * luck(place, boulder + 20);
            toys.put(rock(boulder + place), across(x + Math.cos(turn) * (wide * 1.12 + 16 * luck(place, boulder + 40))), y + Math.sin(turn) * (deep * 1.14 + 12 * luck(place, boulder + 60)), { z: -1, size: 0.4 + 0.9 * luck(place, boulder + 30) ** 2, turn: boulder * 1.9, tint: of(rubble, boulder + place) });
        }
    }
};
const bloom = ({ toys, across }: Shoreline, spots: readonly Flat[], tints: readonly string[]): void => {
    for (const [place, [x, y]] of spots.entries()) toys.put(flower(place), across(x), y, { size: 1 + 0.5 * luck(place, 8), turn: place, tint: of(tints, place) });
};
const headland = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    cliffs(line, "#b09f84", "#9aba63", ["#b9ab93", "#a3967f", "#c8bba3"], [[44, 152, 116, 80, 72], [108, 312, 78, 56, 44], [30, 436, 118, 82, 104], [18, 694, 96, 70, 58], [98, 806, 94, 66, 92], [26, 1066, 124, 82, 54]]);
    toys.put(house(1), across(38), 140, { z: 72, size: 1.6, turn: turned * 0.12, tint: "#f4ecdf", other: "#c8543f" });
    for (const [place, [x, y, size]] of [[-6, 402, 1.5], [22, 392, 1.8], [8, 668, 1.3], [72, 780, 1.2]].entries()) toys.put(pine(place + 1), across(x), y, { size, turn: place, tint: of(["#5f9a55", "#4f8850", "#72a85e"], place) });
    for (const [place, [x, y, size]] of [[104, 124, 1], [122, 296, 1.1], [84, 452, 0.9], [44, 1046, 1.3], [96, 1056, 0.9], [130, 794, 0.9]].entries()) toys.put(bush(place), across(x), y, { size, turn: place, tint: of(["#7fae58", "#6b9b50", "#93b964"], place) });
    bloom(line, [[84, 178], [98, 186], [76, 192], [96, 330], [84, 322], [52, 470], [66, 462], [38, 712], [52, 704], [116, 828], [64, 1072], [78, 1062], [20, 1068]], ["#f4ecdf", "#f2c744", "#e88fb0", "#f4ecdf", "#e0607a"]);
    const [fallX, fallY] = [94, 516];
    toys.loose.sheet({ kind: "sea", colour: "#6cc6d8" }, 7, 14, (side, down) => [across(26 + down * 66 + 9 * Math.sin(down * 6) + (side - 0.5) * (9 + down * 17)), 430 + down * 74 + 7 * Math.cos(down * 6), 105.4]);
    const fall = (at: number, down: number, out: number): Vec => [across(fallX + at * (15 + 5 * down)), fallY - 11 + out + Math.sin(Math.min(1, down * 1.5) * (Math.PI / 2)) * 27 + 2 * Math.sin(at * 7), 106 * (1 - down ** 1.8) + 6];
    toys.loose.sheet({ kind: "sea", colour: "#a9dfe8" }, 21, 18, (side, down) => fall(side * 2 - 1, down, 0));
    for (let strand = 0; strand < 17; strand++) {
        const [at, from, to] = [strand / 8 - 1 + 0.07 * luck(strand, 2), 0.5 * luck(strand, 5) ** 2, 0.55 + 0.45 * luck(strand, 7)];
        toys.loose.tube({ kind: "cotton", colour: strand % 3 ? "#f4fbfb" : "#d5f0f4" }, Array.from({ length: 11 }, (_, step) => fall(at, mix(from, to, step / 10), 1.4)), (share) => 0.3 + (1 + 1.3 * luck(strand, 9)) * Math.sin(Math.min(1, share * 1.3 + 0.1) * Math.PI * 0.62), 6);
    }
    const film = (colour: string): Skin => ({ kind: "sea", colour });
    toys.swell(across(112), 578, 72, 37, [[0, 8, film("#3aa7b4")], [0.4, 8, film("#4fb8be")], [0.76, 8, film("#8fd6cc")], [0.9, 8, film("#d3eedd")], [0.93, 8.2, { kind: "paper", colour: "#bfa97f" }], [1.02, 9.6, { kind: "paper", colour: "#cbb88f" }], [1.3, -4, { kind: "sand", colour: "#e2d6b2" }]], 0.1);
    for (let puff = 0; puff < 19; puff++) toys.loose.ball({ kind: "cotton", colour: "#f4fbfb" }, across(fallX - 22 + 44 * luck(puff, 1)), 552 + 11 * luck(puff, 2), 8 + 7 * luck(puff, 3), 3 + 4 * luck(puff, 4));
    for (let stone = 0; stone < 12; stone++) { const turn = stone * 0.54 - 0.7; toys.put(rock(stone), across(112 + Math.cos(turn) * 78), 580 + Math.sin(turn) * 42, { z: 5, size: 0.44 + 0.4 * luck(stone, 6), turn: stone, tint: of(["#b9ab93", "#a3967f", "#c8bba3"], stone) }); }
    for (const [place, [x, y]] of [[62, 596], [172, 566], [176, 592], [74, 610]].entries()) toys.put(tuft(), across(x), y, { z: 0, size: 1.9, turn: place, tint: "#7f9f4e" });
    toys.upright(across(106), 380, 0, () => {
        const { loose } = toys;
        for (const x of [-10, 10]) loose.tube(plank, [[x, 14, -2], [x, -6, 66]], 2, 7);
        for (let rung = 0; rung < 7; rung++) loose.tube(timber, [[-11, 12 - rung * 2.6, 5 + rung * 8.6], [11, 12 - rung * 2.6, 5 + rung * 8.6]], 1.5, 6);
    });
    toys.upright(across(106), 886, 2, () => {
        const { loose } = toys;
        facade(loose, 0, 0, 0, () => loose.slab({ kind: "clay", colour: "#2f2729" }, [archway(58, 62)], -20, 22, 3));
        for (let stone = 0; stone < 15; stone++) {
            const share = stone / 14;
            const [x, z] = share < 0.25 ? [-33, share * 180] : share > 0.75 ? [33, (1 - share) * 180] : [-Math.cos((share - 0.25) * whole) * 33, 45 + Math.sin((share - 0.25) * whole) * 27];
            loose.blob({ kind: "stone", colour: of(["#b9ab93", "#a3967f", "#c8bba3"], stone) }, x, 4, z, 9.6, 7, 9, 0.34, stone, 1.3, 16);
        }
        for (const [x, tone] of [[-46, "#ffc861"], [47, "#ffb84a"]] as const) { loose.tube(timber, [[x, 12, -4], [x, 12, 32]], 2, 7); loose.lathe({ kind: "glow", colour: tone, glow: 0.7 }, x, 12, 31, eased([[0, 0], [4.6, 0], [4.6, 9], [0, 12]], 0.8), 14); }
        loose.box({ kind: "wood", colour: "#c69a66" }, 12, 8, 0, 18, 12, 15, 1.2);
        loose.box({ kind: "wood", colour: "#a8703f" }, -11, 10, 0, 14, 11, 10, 1.2);
    });
    toys.light([across(106), 900, 22], 90, "#ffc070", 0.7);
    toys.put(dinghy(3), across(186), 958, { z: 2, size: 0.76, turn: turned * 0.24 });
    toys.put(barrel(), across(176), 900, { z: 2, size: 1.5 });
    toys.put(barrel(), across(198), 910, { z: 2, size: 1.4 });
    toys.put(perched(0), across(96), 460, { z: 104, size: 1.2, turn: turned > 0 ? 0.2 : 2.9 });
    toys.put(drift(0), across(296), 300, { z: 1, size: 1.2, turn: turned * 0.7 });
    toys.put(drift(1), across(270), 738, { z: 1, size: 0.9, turn: turned * -0.4 });
};
const camp = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    cliffs(line, "#7d7780", "#949f7c", ["#8f8a93", "#77727c", "#a5a0a8"], [[42, 146, 112, 76, 86], [116, 278, 70, 52, 42], [16, 420, 96, 70, 62], [26, 822, 104, 74, 94], [118, 936, 74, 54, 46], [30, 1052, 108, 66, 70]]);
    toys.put(tent(), across(66), 604, { z: 1, size: 1.36, turn: turned * 0.16 });
    toys.put(campfire(), across(178), 684, { z: 1, size: 1.02 });
    facing(line, lookout(), 160, 552, 0, 1.18);
    toys.put(chest(), across(222), 612, { z: 1, size: 1.2, turn: turned * -0.3 });
    toys.put(crate(), across(26), 688, { z: 0, size: 1.9, turn: 0.3 });
    toys.put(crate(), across(56), 700, { z: 0, size: 1.4, turn: -0.4 });
    toys.put(barrel(), across(94), 706, { z: 0, size: 1.7 });
    toys.put(barrel(), across(124), 742, { z: 7, size: 1.5, leaning: 1.4, turn: 0.4 });
    toys.put(drift(1), across(110), 728, { z: 0, size: 0.8, turn: 0.4 });
    facing(line, anchor(), 292, 330, 0, 1.3);
    toys.put(drift(2), across(286), 716, { z: 1, size: 1.2, turn: turned * 0.5 });
    toys.put(drift(0), across(262), 172, { z: 1, size: 1, turn: turned * -0.6 });
    for (const [place, [x, y, size]] of [[8, 398, 1.7], [34, 128, 1.9], [64, 806, 1.8]].entries()) toys.put(palm(place), across(x), y, { size, turn: place * 2.1, tint: of(["#7f9a55", "#8fa65c", "#6f8a50"], place) });
    for (const [place, [x, y]] of [[88, 156], [128, 286], [40, 440], [6, 1048], [122, 940]].entries()) toys.put(bush(place), across(x), y, { size: 0.9, turn: place, tint: of(["#7f9063", "#8f9f6c"], place) });
    toys.put(perched(2), across(96), 830, { z: 94, size: 1.2, turn: turned > 0 ? 0 : 3 });
    toys.loose.tube(rope, Array.from({ length: 34 }, (_, step): Vec => { const turn = step * 0.36 - 1.4; const far = step < 6 ? 20 : 20 - (step - 6) * 0.42; return step < 6 ? [across(286 + step * 7), 302 + step * 8.6, 44 * (1 - step / 5) ** 1.6 + 6] : [across(341 + Math.cos(turn) * far), 340 + Math.sin(turn) * far * 0.8, 6 + step * 0.1]; }), 1.8, 8);
    const [bow, ring]: readonly (readonly Flat[])[] = [[[14, -19], [4, -27], [-9, -25], [-15, -15], [-8, -5], [6, 3], [14, 13], [7, 25], [-6, 27], [-15, 19]], [[0, -27], [11, -21], [16, -7], [16, 8], [10, 22], [0, 27], [-11, 21], [-16, 7], [-16, -8], [-10, -22], [0, -27]]];
    for (const [place, spots] of [bow, ring, bow].entries()) {
        let ahead = 0;
        for (let index = 1; index < spots.length; index++) {
            const [[fromX, fromY], [toX, toY]] = [spots[index - 1], spots[index]];
            const long = Math.hypot(toX - fromX, toY - fromY);
            for (; ahead < long; ahead += 7.6) toys.put(rock(index + place), across(292) + (place - 1) * 44 + mix(fromX, toX, ahead / long), 906 + place * 3 + mix(fromY, toY, ahead / long), { z: 3, size: 0.42 + 0.12 * luck(index, ahead), turn: index + ahead, tint: of(["#5b565e", "#6b656e", "#4e4a52"], index) });
            ahead -= long;
        }
    }
};

const boardwalk = ({ toys: { loose }, across }: Shoreline, random: Random): void => {
    for (let place = 0; place * 15 < 1130; place++) loose.box({ kind: "wood", colour: ["#b28d66", "#a27e59", "#bd9a72"][(place * 7) % 3], along: 1 }, across(178 + between(random, -3, 3)), -20 + place * 15, between(random, 0.5, 2), between(random, 41, 48), 13.4, 4, 1.4);
};
const sprout = ({ toys, across }: Shoreline, x: number, y: number, random: Random): void => {
    for (let place = 0; place < 7; place++) toys.put(tuft(), across(x + between(random, -88, -58) + (place % 2) * between(random, 126, 146)), y + between(random, -62, 26), { z: 0, size: between(random, 1.3, 2.4), turn: random() * 6, tint: ["#7d9a4a", "#93a956", "#6c8a45"][place % 3] });
};
const cabins = (line: Shoreline): void => {
    const { toys, across, turned, beach } = line;
    const random = seeded(53);
    const isRosy = beach === "castles";
    boardwalk(line, random);
    const walls = isRosy ? ["#5fb0b4", "#e6a93c", "#d8809f", "#5a78b0", "#d8604a"] : ["#d8524a", "#4d83bb", "#5a9c68", "#dfa63c", "#d8809f"];
    const roofs = ["#f2eadb", "#d8c9ae", "#8a5b45", "#46667f", "#e8dcc6"];
    for (const [place, [x, y]] of [[92, 196], [106, 372], [88, 552], [104, 728], [90, 912]].entries()) {
        toys.put(hut(isRosy ? place + 2 : place), across(x), y, { z: 1, size: 1.46, turn: turned * between(random, -0.16, 0.1), tint: walls[place], other: roofs[isRosy ? (place + 3) % 5 : place] });
        sprout(line, x, y, random);
    }
    if (isRosy) {
        for (const [place, [x, y]] of [[250, 196], [272, 206], [246, 640]].entries()) toys.put(surfboard(place), across(x), y, { z: 0, size: 1.15, turn: turned * (0.2 - place * 0.2) });
        toys.put(towel(2), across(262), 446, { z: 3.4, size: 1.15, turn: turned * -0.26, tint: "#5fb0b4", other: "#f2eadb" });
        toys.put(bucket(1), across(312), 470, { z: 3, size: 1.1, turn: 0.7, tint: "#d8524a", other: "#e6a93c" });
        toys.put(parasol(2), across(300), 806, { z: 3, size: 1.1, turn: 0.6, tint: "#d8809f", leaning: turned * 0.2 });
        toys.put(chair(), across(262), 836, { z: 3, size: 0.95, turn: turned * -0.4, tint: "#5fb0b4" });
        toys.put(chair(), across(330), 846, { z: 3, size: 0.95, turn: turned * -0.1, tint: "#e6a93c" });
        return;
    }
    toys.put(towel(0), across(238), 150, { z: 3.4, size: 1.15, turn: turned * 0.3, tint: "#d8524a", other: "#f2eadb" });
    toys.put(parasol(0), across(300), 144, { z: 3, size: 1.05, turn: 0.2, tint: "#3f7cb5", leaning: turned * -0.24 });
    toys.put(chair(), across(326), 172, { z: 3, size: 0.95, turn: turned * -0.7, tint: "#e6a93c" });
    toys.put(towel(1), across(238), 972, { z: 3.4, size: 1.2, turn: turned * -0.2, tint: "#4d83bb", other: "#f2eadb" });
    toys.put(dog(), across(244), 968, { z: 5, size: 0.95, turn: turned > 0 ? 0.3 : 2.7 });
    toys.put(parasol(1), across(322), 1016, { z: 3, size: 1.12, turn: 0.5, tint: "#d8524a", leaning: turned * 0.2 });
    toys.put(beachBall(), across(214), 250, { z: 3, size: 1.1, turn: 0.7 });
    toys.put(bucket(0), across(224), 700, { z: 3, size: 1.1, turn: 0.4, tint: "#e6a93c", other: "#d8524a" });
};
const market = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    const random = seeded(61);
    boardwalk(line, random);
    for (const [place, [x, y, wall, roof]] of ([[82, 184, "#e88fa5", "#d8524a"], [92, 364, "#f2cf63", "#4b9467"], [78, 566, "#5fb0b4", "#e6a93c"], [94, 742, "#7fa8d0", "#3f6fa3"], [80, 944, "#c9a0d8", "#e0607a"]] as const).entries()) {
        toys.put(kiosk(place), across(x), y, { z: 1, size: 1.3, turn: turned * between(random, -0.12, 0.12), tint: wall, other: roof });
        sprout(line, x, y - 20, random);
    }
    const posts: readonly Flat[] = [[214, 112], [146, 262], [220, 402], [150, 640], [216, 800], [148, 850], [218, 1024]];
    for (const [x, y] of posts) toys.put(lampPost(true, 60), across(x), y, { z: 3, size: 1.1 });
    for (let place = 0; place + 1 < posts.length; place++) {
        const [[fromX, fromY], [toX, toY]] = [posts[place], posts[place + 1]];
        const long = Math.hypot(toX - fromX, toY - fromY);
        const at = (share: number): Vec => [across(mix(fromX, toX, share)), mix(fromY, toY, share), 58 - long * 0.1 * Math.sin(share * Math.PI)];
        toys.loose.tube(ink, Array.from({ length: 13 }, (_, step) => at(step / 12)), 0.9, 5);
        const count = Math.round(long / 17);
        for (let bulb = 1; bulb < count; bulb++) { const [x, y, z] = at(bulb / count); toys.loose.ball({ kind: "glow", colour: of(["#ffd35a", "#ff8a6a", "#8fe0a8", "#7fd0e8"], bulb + place), glow: 0.5 }, x, y, z - 4, 3.4, 3.4, 4.2); }
    }
    toys.put(balloons(), across(172), 500, { z: 3, size: 1.25 });
    toys.put(bench(), across(186), 664, { z: 3, size: 1.15, turn: turned * -0.1 });
    toys.put(bench(), across(186), 286, { z: 3, size: 1.1, turn: turned * 0.08 });
    toys.put(parasol(0), across(296), 176, { z: 2, size: 1.1, turn: 0.4, tint: "#e6a93c", leaning: turned * -0.2 });
    toys.put(towel(1), across(270), 214, { z: 3, size: 1.1, turn: turned * 0.24, tint: "#d8809f", other: "#f2eadb" });
    toys.put(chair(), across(300), 776, { z: 2, size: 1, turn: turned * -0.6, tint: "#4d83bb" });
    toys.put(chair(), across(262), 792, { z: 2, size: 1, turn: turned * -0.3, tint: "#d8524a" });
    toys.put(surfboard(1), across(254), 566, { z: 0, size: 1.2, turn: turned * 0.2 });
    toys.put(beachBall(), across(318), 926, { z: 2, size: 1.1, turn: 0.3 });
};

const hills: { [beach: string]: readonly (readonly [x: number, y: number, wide: number, deep: number, high: number])[] } = {
    groynes: [[24, 150, 170, 118, 34], [128, 300, 104, 78, 17], [6, 420, 150, 108, 38], [124, 590, 100, 72, 15], [18, 722, 160, 118, 36], [122, 884, 108, 82, 18], [30, 1034, 170, 100, 34]],
    pools: [[40, 120, 180, 104, 30], [116, 262, 110, 74, 18], [-4, 470, 150, 120, 40], [130, 640, 104, 76, 16], [10, 800, 170, 110, 38], [128, 940, 104, 76, 16], [40, 1060, 170, 96, 32]],
};
export const hillAt = (beach: string, x: number, y: number): number =>
    (hills[beach] ?? []).reduce((most, [atX, atY, wide, deep, high]) => {
        const far = Math.hypot((x - atX) / wide, (y - atY) / deep) * (1 + 0.16 * Math.sin(2.6 * Math.atan2(y - atY, x - atX) + atY));
        return far < 1 ? Math.max(most, high * (0.5 + 0.5 * Math.cos(far * Math.PI)) * (1 + 0.24 * lumps(x / 50, y / 40, 3))) : most;
    }, 0);
const grown = ({ toys, across, turned }: Shoreline, seed: number): void => {
    for (let clump = 0; clump < 96; clump++) {
        const [x, y] = [-30 + 226 * luck(seed, clump) ** 1.2, 90 + 960 * luck(seed + 3, clump)];
        if (lumps(x / 60, y / 74, seed) < -0.06) continue;
        toys.put(marram(clump), across(x), y, { size: 0.9 + 0.8 * luck(seed, clump + 200), turn: (turned > 0 ? 0 : Math.PI) + (luck(seed, clump + 100) - 0.5) });
    }
};
const slats = ({ toys, across }: Shoreline, points: readonly Flat[], seed: number): void => {
    const { loose } = toys;
    const tops: Vec[] = [];
    let place = 0;
    for (let index = 1; index < points.length; index++) {
        const [[fromX, fromY], [toX, toY]] = [points[index - 1], points[index]];
        const long = Math.hypot(toX - fromX, toY - fromY);
        for (let at = 0; at < long; at += 8.4, place++) {
            const [x, y] = [across(mix(fromX, toX, at / long)), mix(fromY, toY, at / long)];
            const z = toys.heightAt(x, y);
            if (place % 3 === 0) tops.push([x, y + 1.6, z]);
            if (luck(seed, place) > 0.93) continue;
            loose.within(placed(moved(x, y, z), spun((luck(seed, place + 50) - 0.5) * 0.26, 1), spun((luck(seed, place + 90) - 0.5) * 0.24, 0)), () => loose.box({ kind: "wood", colour: of(["#c4a47c", "#b08f68", "#d1b48c", "#a3845f"], Math.floor(luck(seed, place + 130) * 4)) }, 0, 0, -5, 5, 2.4, 31 + 9 * luck(seed, place + 170), 1));
        }
    }
    for (const up of [9, 23]) loose.tube(iron, tops.map(([x, y, z]): Vec => [x, y, z + up]), 0.9, 5);
};
const walkway = ({ toys, across }: Shoreline, y: number, to: number): void => {
    for (let place = 0, x = -10; x < to; x += 11.4, place++) {
        const [atX, atY] = [across(x), y + 9 * Math.sin(x / 46)];
        toys.loose.within(placed(moved(atX, atY, toys.heightAt(atX, atY) + 2), spun((luck(place, 3) - 0.5) * 0.14)), () => toys.loose.box({ kind: "wood", colour: of(["#c9a878", "#b8956a", "#d3b385"], place), along: 1 }, 0, 0, -1, 10, 44 + 6 * luck(place, 7), 3.4, 1.1));
    }
};
const fishers = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    grown(line, 3);
    walkway(line, 508, 236);
    slats(line, [[-20, 330], [44, 346], [116, 340], [186, 372], [222, 414]], 2);
    slats(line, [[128, 578], [178, 596], [218, 634]], 5);
    slats(line, [[-20, 880], [52, 868], [120, 886], [184, 878], [226, 906]], 8);
    toys.put(fishHut(), across(80), 254, { size: 1.36, turn: turned * 0.1 });
    facing(line, kite(), 142, 660, line.toys.heightAt(line.across(142), 660), 1.24);
    toys.put(dinghy(2), across(104), 824, { size: 0.86, turn: turned * 0.24 });
    toys.put(netRack(), across(96), 958, { size: 1.24, turn: turned * -0.12 });
    facing(line, windsock(), 232, 432, 0, 1.2);
    toys.put(pot(0), across(166), 948, { z: 1, size: 1, turn: 0.3 });
    toys.put(pot(1), across(158), 976, { z: 1, size: 1, turn: -0.3 });
    toys.put(coil(0), across(222), 830, { z: 1, size: 0.9 });
    toys.put(barrel(), across(144), 270, { size: 1.6 });
    toys.put(drift(2), across(302), 640, { z: 1, size: 1.1, turn: turned * -0.5 });
    toys.put(surfboard(0), across(270), 214, { z: 0, size: 1.15, turn: turned * 0.2 });
    toys.put(perched(1), across(126), 818, { z: hillAt(line.beach, 126, 818) + 27, size: 1.1, turn: turned > 0 ? 0 : Math.PI });
};
const guarded = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    grown(line, 7);
    walkway(line, 330, 232);
    slats(line, [[-20, 216], [56, 204], [128, 226], [190, 218], [222, 246]], 3);
    slats(line, [[140, 412], [186, 424], [220, 452]], 6);
    slats(line, [[-20, 906], [48, 926], [126, 914], [192, 936], [228, 972]], 9);
    toys.put(guardTower(), across(128), 566, { z: 1, size: 1.42, turn: turned * 0.12 });
    for (let clump = 0; clump < 17; clump++) {
        const [x, y] = [34 + 150 * luck(clump, 2), 130 + clump * 53 + 24 * luck(clump, 5)];
        if (y < 470 || y > 660 || x < 60) toys.put(thrift(clump), across(x), y, { size: 1.1 + 0.6 * luck(clump, 9), turn: clump });
    }
    toys.put(towel(0), across(262), 800, { z: 3, size: 1.2, turn: turned * 0.22, tint: "#5a9c68", other: "#f2eadb" });
    toys.put(parasol(1), across(310), 786, { z: 2, size: 1.1, turn: 0.3, tint: "#5fb0b4", leaning: turned * -0.2 });
    toys.put(bucket(0), across(224), 838, { z: 2, size: 1.1, turn: 0.4, tint: "#d8809f", other: "#e6a93c" });
    toys.put(surfboard(2), across(222), 610, { z: 0, size: 1.2, turn: turned * -0.1 });
    toys.put(chair(), across(286), 196, { z: 2, size: 1, turn: turned * -0.5, tint: "#e6a93c" });
    toys.put(drift(0), across(292), 456, { z: 1, size: 1, turn: turned * 0.4 });
    toys.put(palm(1), across(36), 800, { size: 1.9, turn: 1, tint: "#7dbb57" });
    toys.put(palm(2), across(66), 838, { size: 1.5, turn: 3, tint: "#6fb354" });
};

const quayTop = 25;
const paved = ({ toys, across }: Shoreline, random: Random): void => {
    const { loose } = toys;
    loose.box({ kind: "stone", colour: "#827e72" }, across(66), 540, -10, 262, 1300, quayTop + 4, 5);
    for (let row = 0, y = -60; y < 1130; row++) {
        const deep = between(random, 22, 29);
        for (let x = -66 - 16 * (row % 2); x < 176; ) {
            const long = Math.min(between(random, 26, 46), 180 - x);
            loose.box({ kind: "stone", colour: pickTone(["#b3ac9b", "#a59e8d", "#bfb8a7", "#9b9586", "#ada28c"], random) }, across(x + long / 2), y + deep / 2, quayTop - 7, long - 2, deep - 2, 7 + between(random, 0, 1.6), 2.2);
            x += long;
        }
        y += deep;
    }
    for (let y = -40; y < 1130; ) { const long = between(random, 46, 74); loose.box({ kind: "stone", colour: pickTone(["#cfc8b7", "#c4bdab", "#d8d1c1"], random) }, across(190), y + long / 2, quayTop - 8, 26, long - 2, 11, 3); y += long; }
};
const pickTone = (tones: readonly string[], random: Random): string => tones[Math.floor(random() * tones.length)];
const harbour = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    const random = seeded(71);
    paved(line, random);
    toys.rises.push((x) => (across(x) < 203 ? quayTop + 1 : 0));
    for (const [place, [x, y, wall, roof, size]] of ([[30, 176, "#d9a13c", "#a8503f", 1.36], [44, 348, "#c8604f", "#46555f", 1.3], [26, 728, "#5f93a8", "#8a4b3c", 1.4], [40, 938, "#e8dcc6", "#4b7a6a", 1.34]] as const).entries()) toys.put(quayHouse(place), across(x), y, { size, turn: turned * [0.05, -0.04, 0.03, -0.06][place], tint: wall, other: roof });
    facing(line, crane(), 76, 560, line.toys.heightAt(line.across(76), 560), 1.26);
    for (const y of [150, 330, 512, 690, 880, 1030]) toys.put(bollard(), across(188), y, { size: 1.15 });
    for (const [from, to] of [[330, 512], [690, 880]]) pendant(toys.loose, rope, [across(188), from, quayTop + 13], [across(188), to, quayTop + 13], 11, 2.2, 18);
    for (const [y, sag] of [[238, 0], [600, 1], [786, 0], [960, 1]]) toys.loose.within(placed(moved(across(206), y, 13 + sag), spun(Math.PI / 2, 1)), () => toys.loose.tube({ kind: "clay", colour: "#3f4246" }, ringOf(11, 0, 24), 4.4, 10));
    for (let step = 0; step < 4; step++) toys.loose.box({ kind: "stone", colour: of(["#b9b2a1", "#a9a291", "#c4bdab"], step) }, across(212 + step * 13), 420, -6, 15, 66, quayTop - step * 6.4, 2.4);
    toys.put(lampPost(true, 60), across(156), 330, { size: 1.1 });
    toys.put(lampPost(true, 60), across(146), 806, { size: 1.1 });
    toys.put(crate(), across(118), 226, { size: 1.9, turn: 0.2 });
    toys.put(crate(), across(148), 220, { size: 1.6, turn: -0.3 });
    toys.put(crate(), across(126), 224, { z: quayTop + 21, size: 1.4, turn: 0.5 });
    toys.put(barrel(), across(116), 420, { size: 1.7 });
    toys.put(barrel(), across(140), 432, { size: 1.6 });
    toys.put(pot(0), across(134), 660, { size: 1.1, turn: 0.2 });
    toys.put(pot(1), across(128), 684, { size: 1.1, turn: -0.2 });
    toys.put(pot(0), across(130), 672, { z: quayTop + 20, size: 1, turn: 0.4 });
    toys.put(netRack(), across(116), 1016, { size: 1.05, turn: turned * 0.1 });
    facing(line, cat(), 150, 218, quayTop + 18, 1.1);
    for (const [place, [x, y, z]] of [[70, 800, 0], [72, 802, 13], [96, 786, 0], [152, 470, 0], [150, 472, 13], [118, 118, 0]].entries()) toys.put(fishBox(place), across(x), y, { z: quayTop + 1 + z, size: 1.24, turn: turned * (luck(place, 3) - 0.5) * 0.5 });
    for (let clump = 0; clump < 34; clump++) { const [x, y] = [luck(clump, 1) * 176, 60 + luck(clump, 2) * 1000]; if (lumps(x / 40, y / 60, 5) > 0.02) toys.put(tuft(), across(x), y, { z: quayTop - 1, size: 0.8 + 0.6 * luck(clump, 3), turn: clump, tint: of(["#7f9a4e", "#93a956", "#6c8a45"], clump) }); }
    toys.put(coil(1), across(160), 926, { size: 0.95 });
    toys.put(bench(), across(112), 850, { size: 1.05, turn: turned * -0.06 });
    toys.put(perched(0), across(188), 1030, { z: quayTop + 20, size: 1.15, turn: turned > 0 ? 0 : 3 });
    toys.put(dinghy(1), across(296), 610, { z: 0, size: 0.8, turn: turned * 0.9 });
    facing(line, anchor(), 294, 250, 0, 1.15);
};
const yard = (line: Shoreline): void => {
    const { toys, across, turned } = line;
    const random = seeded(83);
    const { loose } = toys;
    for (let place = 0, y = -30; y < 1120; place++, y += 17) {
        const joint = between(random, 20, 150);
        for (const [from, to] of [[-60, joint - 1], [joint + 1, 206 + between(random, -7, 5)]]) loose.box({ kind: "wood", colour: of(["#b28d66", "#a27e59", "#bd9a72", "#a98660"], place * 7 + (from > 0 ? 1 : 0)), along: 0 }, across((from + to) / 2), y, 1, to - from, 15.6, 6 + between(random, 0, 1.4), 1.4);
    }
    for (let y = -20; y < 1120; y += between(random, 78, 112)) loose.lathe({ kind: "wood", colour: "#8a6a4c", along: 2 }, across(206), y, -4, eased([[0, 0], [6.6, 0], [6, 24], [0, 26]], [0, 1, 2, 0]), 14);
    toys.rises.push((x) => (across(x) < 206 ? 7.6 : 0));
    toys.put(boathouse(), across(66), 236, { size: 1.42, turn: turned * 0.05 });
    for (const y of [318, 352]) loose.tube(iron, [[across(40), y, 12], [across(206), y, 12], [across(262), y, 9.6], [across(330), y, 8.6]], 2.4, 8);
    for (let sleeper = 0; sleeper < 9; sleeper++) loose.box({ kind: "wood", colour: sleeper % 2 ? "#8a6a4c" : "#7a5c42" }, across(48 + sleeper * 34), 335, sleeper < 5 ? 6.4 : 3.4, 11, 56, 5, 1.2);
    loose.box({ kind: "wood", colour: "#8a6a4c" }, across(334), 335, 2, 9, 62, 14, 2);
    toys.put(trestled(), across(94), 508, { size: 1.05, turn: turned * 0.06 });
    toys.put(dinghy(4), across(94), 508, { z: 28, size: 1.06, turn: turned * 0.06 + (turned > 0 ? 0 : Math.PI) });
    toys.put(paints(), across(136), 584, { size: 1.12, turn: turned * 0.16 });
    toys.put(oars(), across(46), 652, { size: 1.3, turn: turned * 0.05 });
    toys.put(timbers(), across(88), 752, { size: 1.2, turn: turned * -0.1 });
    toys.put(sailLine(), across(90), 936, { size: 1.2, turn: turned * 0.08 });
    toys.put(barrel(), across(172), 676, { size: 1.7 });
    toys.put(barrel(), across(150), 690, { size: 1.6 });
    toys.put(crate(), across(128), 676, { size: 1.6, turn: 0.3 });
    toys.put(coil(1), across(170), 838, { size: 1 });
    facing(line, cat(), 94, 742, 41, 1.1);
    toys.put(lampPost(true, 60), across(172), 414, { size: 1.1 });
    toys.put(lampPost(true, 60), across(176), 1000, { size: 1.1 });
    toys.put(dinghy(3), across(292), 560, { z: 0, size: 0.8, turn: turned * -0.9 });
    facing(line, anchor(), 280, 812, 0, 1.1);
    toys.put(drift(1), across(292), 176, { z: 1, size: 1, turn: turned * 0.3 });
};

const shores: { [beach: string]: (line: Shoreline) => void } = { flats: cabins, castles: cabins, boulders: headland, wreck: camp, pier: market, groynes: fishers, pools: guarded, harbour, boats: yard };
export const layShore = (line: Shoreline): void => shores[line.beach](line);
