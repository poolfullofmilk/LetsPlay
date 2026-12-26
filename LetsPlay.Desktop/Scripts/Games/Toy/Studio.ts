import { clay, cut, egg, gloss, sculpt, sides } from "./Clay.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { brass, facade, formed, luck, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";

const steel: Skin = { kind: "metal", colour: "#9aa3a8" };
const black = clay("#2c2d34");
const hull: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
const dim: Skin = { kind: "clay", colour: "#ccd4d1", tint: 1 };
const pane = gloss("#243646");

const hoop = (mould: Mould, skin: Skin, [x, y, z]: Vec, reach: number, thick: number, steps = 44): void =>
    mould.tube(skin, Array.from({ length: steps + 1 }, (_, step): Vec => [x + Math.cos((step / steps) * whole) * reach, y + Math.sin((step / steps) * whole) * reach, z]), thick, 8);

export const tvCamera = (): Mould =>
    model("studio camera", (mould) => {
        const [low, high] = [118, 104];
        const middle = low + high / 2;
        mould.lathe(clay("#46585e"), 0, 0, 10, eased([[0, 0], [82, 0], [90, 9], [84, 22], [48, 33], [28, 44], [0, 44]], [0, 5, 8, 10, 12, 5, 0]), 48);
        for (const turn of [0.5, 2.6, 4.7]) mould.within(placed(spun(turn), moved(72, 0, 11)), () => { mould.ball(black, 0, 0, 0, 12, 6, 12); mould.box(steel, -3, 0, 7, 20, 17, 7, 3); });
        mould.lathe(steel, 0, 0, 50, eased([[0, 0], [20, 0], [20, 34], [14, 38], [14, 54], [0, 54]], [0, 0, 4, 3, 0, 0]), 28);
        hoop(mould, steel, [0, 0, 76], 55, 4.4);
        for (let spoke = 0; spoke < 3; spoke++) mould.tube(steel, [[0, 0, 76], [Math.cos(spoke * 2.094) * 55, Math.sin(spoke * 2.094) * 55, 76]], 3, 7);
        mould.box(black, 0, 0, 100, 86, 56, 20, 8);
        mould.box(hull, 0, 0, low, 184, 88, high, 15);
        for (const side of sides) facade(mould, 0, side * 44, middle, () => {
            mould.box(dim, -8, 0, -3, 142, 78, 6, 3);
            for (let slot = 0; slot < 8; slot++) mould.box(black, -8 + slot * 8.4, 2, 2, 3.8, 52, 1.7, 0.8);
            mould.lathe(gloss("#d9a13c"), -50, -2, 2, eased([[0, 4], [15, 4], [19, 0]], [0, 2, 0]), 26);
            mould.lathe(gloss("#c4513f"), -50, -2, 5, eased([[0, 3], [8, 3], [10, 0]], [0, 1.4, 0]), 20);
            for (const [x, y] of [[-73, -33], [57, -33], [-73, 33], [57, 33]]) mould.ball(steel, x, y, 3, 2.8, 2.8, 1.8);
        }, side > 0 ? 0 : Math.PI);
        mould.box(hull, -26, 0, low + high - 4, 104, 62, 50, 12);
        mould.box(black, -86, 0, low + high + 2, 32, 56, 40, 8);
        mould.box({ kind: "glow", colour: "#b9e3e6", glow: 0.34 }, -101.6, 0, low + high + 8, 1.6, 42, 28, 0.6);
        mould.tube(steel, curve([40, 0, low + high - 2], [66, 0, low + high + 34], [86, 0, low + high - 2], 10), 4, 9);
        mould.ball(gloss("#8f2f29"), 24, 0, low + high + 51, 9, 9, 10);
        mould.box(black, -92, 0, low + 10, 8, 74, high - 24, 3);
        for (const [y, z, tone] of [[-22, 62, "#d9a13c"], [0, 62, "#c4513f"], [22, 62, "#8fb0a8"], [-22, 40, "#d8d2c2"], [0, 40, "#d8d2c2"], [22, 40, "#d9a13c"]] as const) mould.ball(gloss(tone), -96, y, low + z - 6, 4, 6, 6);
        for (const side of sides) {
            mould.tube(steel, curve([-60, side * 40, low + 8], [-110, side * 48, low + 2], [-158, side * 54, low + 26], 9), 4, 8);
            mould.tube(black, [[-132, side * 51, low + 12], [-162, side * 54.6, low + 29]], 7, 10);
        }
        mould.within(placed(moved(91, 0, middle), spun(Math.PI / 2, 1)), () => {
            mould.lathe(steel, 0, 0, 0, eased([[0, 0], [49, 0], [49, 9], [43, 15], [0, 15]], [0, 2, 5, 4, 0]), 40);
            for (const [lens, [long, reach]] of ([[56, 17], [34, 15], [22, 13], [42, 16]] as const).entries()) {
                const turn = lens * (Math.PI / 2) + 0.5;
                const [x, y] = [Math.cos(turn) * 25, Math.sin(turn) * 25];
                mould.lathe(black, x, y, 13, eased([[reach - 3, 0], [reach - 3, long * 0.5], [reach, long * 0.58], [reach, long], [reach - 3, long], [reach - 4, long - 5]], [0, 2, 2, 1.4, 1.4, 0]), 26);
                mould.lathe(steel, x, y, 13 + long * 0.32, eased([[reach - 3, 0], [reach - 0.6, 1], [reach - 0.6, 5], [reach - 3, 6]], 0.6), 26);
                mould.ball(pane, x, y, 13 + long - 6, reach - 3.4, reach - 3.4, 4);
            }
            mould.ball(steel, 0, 0, 15, 6, 6, 4);
        });
    });

export const headset = (): Mould =>
    model("studio headset", (mould) => {
        mould.tube(black, Array.from({ length: 13 }, (_, step): Vec => [Math.cos((step / 12) * Math.PI) * 7.9, -0.4, Math.sin((step / 12) * Math.PI) * 8.2 + 0.2]), 0.8, 7);
        for (const side of sides) mould.within(placed(moved(side * 7.3, 0, 0), spun(side * (Math.PI / 2), 1)), () => { mould.lathe(black, 0, 0, -0.6, eased([[0, 0], [3.4, 0], [3.7, 1.4], [2.8, 2.8], [0, 2.8]], [0, 0.8, 1, 0.8, 0]), 18); mould.ball(steel, 0, 0, 2.2, 1.5, 1.5, 0.9); });
        mould.tube(black, curve([-7.4, 1, -1.6], [-6.4, 7.4, -5], [-2.4, 8, -4.4], 7), 0.42, 5);
        mould.ball(black, -2.2, 8, -4.3, 1.1, 0.9, 0.9);
    });

export const ballChair = (): Mould =>
    model("studio ball chair", (mould) => {
        const [reach, open, up] = [62, 2.12, 82];
        mould.lathe(steel, 0, 0, 0, eased([[0, 0], [36, 0], [36, 3], [12, 8], [7, 14], [7, 26], [0, 26]], [0, 1, 3, 6, 4, 0, 0]), 32);
        mould.within(placed(moved(0, 0, up), spun(-Math.PI / 2 + 0.2, 0)), () => {
            const shell = (far: number, turned: 1 | -1) => Array.from({ length: 17 }, (_, step) => { const turn = turned > 0 ? (step / 16) * open : (1 - step / 16) * open; return [far * Math.sin(turn), -far * Math.cos(turn), Math.sin(turn) * turned, -Math.cos(turn) * turned] as const; });
            mould.lathe(gloss("#ece3d2"), 0, 0, 0, shell(reach, 1), 52);
            mould.lathe({ kind: "felt", colour: "#ffffff", tint: 1 }, 0, 0, 0, shell(reach - 6, -1), 52);
            hoop(mould, gloss("#ece3d2"), [0, 0, -(reach - 3) * Math.cos(open)], (reach - 3) * Math.sin(open), 3.6, 52);
        });
        const plush: Skin = { kind: "felt", colour: "#ffffff", tint: 1 };
        mould.blob(plush, 0, 6, up - 36, 45, 34, 15, 0.05, 2, 1.6, 30);
        mould.within(placed(moved(0, -26, up + 2), spun(-0.24, 0)), () => mould.blob(plush, 0, 0, 0, 42, 14, 32, 0.05, 5, 1.6, 30));
    });

const cloth: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
const ribbon: Skin = { kind: "enamel", colour: "#ffffff", tint: 2 };
const wheel: Vec = [-76, 48, 21];
const veilAt = (across: number, down: number): Vec => {
    const turn = across * whole;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const far = 1 / (Math.abs(cos / 113) ** 5 + Math.abs(sin / 48) ** 5) ** 0.2;
    const share = Math.min(1, down / 0.62);
    const [x, y] = [cos * far * share, sin * far * share];
    const cabin = 1 - smooth(0.6, 1.16, ((Math.abs(x - 16) / 60) ** 4 + (Math.abs(y) / 42) ** 4) ** 0.25);
    const top = 55 + 41 * cabin + 10 * Math.exp(-((x + 92) ** 2 + (Math.abs(y) - 25) ** 2) / 170) + 1.3 * Math.sin(x * 0.17 + y * 0.09) * (1 - cabin) - 9 * smooth(0.84, 1, share) ** 2;
    if (down <= 0.62) return [x, y, top];
    const fall = (down - 0.62) / 0.38;
    const fold = Math.sin(turn * 27 + 1.5 * Math.sin(turn * 7)) + 0.4 * Math.sin(turn * 61);
    const out = 1 + (1.4 * Math.sin(Math.min(1, fall * 4) * 1.57) + 4.6 * fall + 3.2 * fall ** 0.7 * fold) / far;
    const lifted = Math.exp(-(((turn - Math.atan2(wheel[1], wheel[0]) + 0.05) / 0.2) ** 4));
    return [x * out, y * out - 5 * lifted * fall, top + (1 + 1.5 * fold - top + 41 * lifted) * fall];
};
export const veiledCar = (): Mould =>
    model("studio veiled car", (mould) => {
        mould.sheet(cloth, 271, 26, veilAt);
        mould.ball(gloss("#c4412f"), wheel[0] - 2, wheel[1] - 16, 26, 38, 18, 28);
        mould.within(placed(moved(...wheel), spun(-Math.PI / 2, 0)), () => {
            mould.lathe(clay("#2e2c33"), 0, 0, -12, eased([[0, 0], [17, 0], [22, 4], [22, 14], [17, 18], [0, 18]], [0, 2, 4, 4, 3, 0]), 36);
            mould.lathe(gloss("#efe4cf"), 0, 0, 4.6, eased([[10, 0], [11, 1.8], [16, 1.8], [17, 0]], 0.7), 34);
            mould.lathe(steel, 0, 0, 3, eased([[0, 5.4], [6, 4.6], [10, 1.8], [10.4, 0]], [0, 2, 2, 0]), 28);
        });
        mould.within(moved(16, 0, 98), () => {
            for (const side of sides) {
                mould.within(placed(spun(side * -0.5, 1), moved(0, 0, 12)), () => mould.within(sized(0.62, 0.5, 1), () => mould.tube(ribbon, Array.from({ length: 25 }, (_, step): Vec => [Math.sin((step / 24) * whole) * 17, 0, 9 - Math.cos((step / 24) * whole) * 20]), 7, 9)));
                mould.tube(ribbon, curve([side * 3, 14, 3], [side * 20, 40, 6], [side * 26, 52, -28], 9), (share) => 4.6 - share * 1.4, 8);
            }
            mould.ball(ribbon, 0, 2, 6, 9, 9, 8);
        });
    });

export const vanity = (): Mould =>
    model("studio vanity", (mould) => {
        const table = clay("#a4745a");
        mould.box(table, 0, 0, 52, 128, 44, 7, 3);
        for (const side of sides) { mould.box(clay("#8f624b"), side * 46, 0, 0, 32, 40, 53, 4); for (const up of [8, 23, 38]) { mould.box(clay("#a4745a"), side * 46, 20.4, up, 26, 2.4, 12, 1); mould.ball(brass, side * 46, 22.6, up + 6, 2, 2, 2); } }
        facade(mould, 0, -14, 59, () => {
            mould.box(clay("#e6d8bd"), 0, -47, -3, 122, 88, 7, 6);
            mould.box(gloss("#56808b"), 0, -47, 3.4, 96, 64, 1.8, 2);
            for (const [x, y, wide, turn] of [[-20, -52, 13, 0.5], [-3, -50, 4.4, 0.5]] as const) mould.within(placed(moved(x, y, 5), spun(turn)), () => mould.box(gloss("#7fa6ae"), 0, 0, 0, wide, 56, 0.5, 0.2));
            for (let bulb = 0; bulb < 7; bulb++) for (const y of [-85, -9]) mould.ball({ kind: "glow", colour: "#ffcf78", glow: 0.26 }, (bulb - 3) * 17.6, y, 6, 4.6, 4.6, 4.4);
            for (const side of sides) for (const y of [-66, -47, -28]) mould.ball({ kind: "glow", colour: "#ffcf78", glow: 0.26 }, side * 54.4, y, 6, 4.6, 4.6, 4.4);
        });
        for (const [x, y, reach, high, tone] of [[-48, 8, 6, 9, "#d98a98"], [-34, 2, 4, 14, "#7fa9a4"], [-24, 12, 5, 6, "#e2b45a"], [-10, 4, 3, 12, "#b5525e"], [22, 10, 7, 5, "#ecd9c4"], [54, 12, 5, 10, "#7fa9a4"]] as const) { mould.lathe(gloss(tone), x, y, 59, eased([[0, 0], [reach, 0], [reach, high], [reach * 0.5, high + 1.6], [0, high + 1.6]], [0, 1, 1.4, 0.8, 0]), 16); }
        mould.lathe(clay("#ecd9c4"), 40, 4, 59, eased([[0, 0], [9, 0], [4, 5], [3.6, 12], [0, 12]], [0, 1, 2, 1, 0]), 18);
        mould.ball(clay("#ecd9c4"), 40, 4, 79, 8.4, 8, 9.6);
        sculpt(mould, clay("#c9682e"), 1.7, [egg(40, 2, 83, 11, 10, 10), egg(30, 2, 74, 4.6, 6, 9), egg(50, 2, 74, 4.6, 6, 9), cut(egg(40, 13, 76, 7, 7, 8))]);
    });

export const curlers = (): Mould =>
    model("studio curlers", (mould) => {
        for (const [row, [out, up, count]] of ([[1.2, 8.4, 3], [5.6, 6, 6], [7.6, 1.4, 7]] as const).entries())
            for (let place = 0; place < count; place++) {
                const turn = Math.PI + 0.36 + ((place + 0.5) / count) * (whole - 2.6 + row * 0.2) - 1.04;
                mould.within(placed(moved(Math.cos(turn) * out, -Math.abs(Math.sin(turn)) * out * 0.9 + (row ? 0.6 : 0), up), spun(turn), spun(row ? 0.5 - row * 0.24 : 0, 1)), () => { mould.tube(clay(["#e58fa6", "#7fc0c4", "#edb35c"][(place + row) % 3]), [[0, -2.1, 0], [0, 2.1, 0]], 1.8, 9); mould.tube(clay("#6b4a38"), [[0, -1.2, 0], [0, 1.2, 0]], 2.05, 9); });
            }
    });

export const starburst = (variant: number): Mould =>
    model(`studio star${variant % 3}`, (mould) => {
        const rays = [16, 12, 20][variant % 3];
        facade(mould, 0, 0, 0, () => {
            for (let ray = 0; ray < rays; ray++) {
                const long = [[50, 24, 36, 24], [46, 28], [44, 20, 32, 20, 38]][variant % 3][ray % [4, 2, 5][variant % 3]];
                mould.within(spun((ray / rays) * whole), () => { mould.tube(brass, [[0, 0, 6], [0, -long, 5]], (share) => 2.2 - 1.5 * share, 7); mould.ball(brass, 0, -long, 5, long > 30 ? 3 : 2, long > 30 ? 3 : 2, 2.4); });
            }
            mould.lathe(brass, 0, 0, 0, eased([[0, 14], [7, 12], [11, 5], [11, 0]], [0, 4, 3, 0]), 24);
            mould.ball(gloss(["#c4513f", "#efe4cf", "#2f7f7c"][variant % 3]), 0, 0, 12, 5.4, 5.4, 3.6);
        });
    });

export const swept = (mould: Mould, skin: Skin, [wall, top, foot]: Vec, inner: readonly Flat[], folds: number, deep: number): void => {
    const innerAt = (row: number): number => {
        const next = Math.max(1, inner.findIndex(([, at]) => at >= row));
        const [from, to] = [inner[(next < 1 ? inner.length : next) - 1], inner[next < 1 ? inner.length - 1 : next]];
        const share = to[1] === from[1] ? 0 : Math.min(1, Math.max(0, (row - from[1]) / (to[1] - from[1])));
        return from[0] + (to[0] - from[0]) * share * share * (3 - 2 * share);
    };
    const widest = Math.abs(inner[0][0] - wall);
    mould.sheet(skin, folds * 9 + 1, 26, (across, down) => {
        const row = top + (foot - top) * down;
        const edge = innerAt(row);
        const tight = Math.abs(edge - wall) / widest;
        const wave = across * folds * whole + 0.7 * Math.sin(across * 7 + 1) + 0.5 * Math.sin(down * 3 + across * 4);
        return [wall + (edge - wall) * (across + 0.012 * Math.sin(wave * 1.0 + 1.3)), row + 5 * down * Math.sin(wave + 0.8), deep * (1.35 - 0.5 * tight) * (Math.sin(wave) + 0.22 * Math.sin(wave * 2 + 0.6)) + deep * 1.6];
    }, inner[0][0] > wall ? 1 : -1);
};

const walnut = clay("#5d4335");
const oldGold: Skin = { kind: "metal", colour: "#8d7446" };
const signGold: Skin = { kind: "metal", colour: "#a5813c" };
const plate = (mould: Mould, skin: Skin, [left, top, right, low]: readonly [number, number, number, number], soft: number, z: number, high: number, bend: number): void => mould.slab(skin, [oblong(left, top, right, low, soft)], z, high, bend, bend > 4 ? 4 : 3, false);

export const giantScreen = (): Mould =>
    model("studio screen", (mould) => facade(mould, 0, 0, 0, () => {
        plate(mould, walnut, [-436, -402, 436, 0], 46, -70, 66, 12);
        mould.slab(oldGold, [oblong(-414, -397, 414, -6, 36), oblong(-404, -387, 404, -16, 28)], -5, 8, 2);
        mould.slab(clay("#34353e"), [oblong(-400, -388, 400, -16, 26), oblong(-382, -372, 382, -32, 14)], -5, 13, 5);
        mould.sheet(clay("#262e42"), 3, 227, (across, down) => [780 * (across - 0.5), 352 * down - 378, -2 + 0.7 * Math.sin(down * 58 * whole)]);
    }));

export const bulbSign = (): Mould =>
    model("studio sign", (mould) => facade(mould, 0, 0, 0, () => {
        for (const side of sides) mould.tube(steel, [[side * 360, -114, -16], [side * 360, -288, -16]], 4.6, 10);
        plate(mould, signGold, [-480, -118, 480, 0], 28, -30, 28, 5);
        plate(mould, clay("#26242b"), [-474, -112, 474, -6], 23, -3, 4, 1);
        for (let bulb = 0; bulb < 25; bulb++) for (const y of [-103, -15]) mould.lathe(clay("#4a3d2c"), (bulb * 920) / 24 - 460, y, 1, eased([[3, 0], [6.4, 0], [6, 1.8], [4, 1.4]], [0, 0.6, 0.6, 0]), 14);
    }));

export const quizDesk = (): Mould =>
    model("studio desk", (mould) => facade(mould, 0, 0, 0, () => {
        plate(mould, walnut, [-598, -176, 598, 0], 26, -120, 112, 9);
        plate(mould, clay("#79583f"), [-610, -186, 610, -168], 9, -128, 134, 6);
        plate(mould, signGold, [-596, -167, 596, -163], 2, -14, 8, 1);
        for (let pad = 0; pad < 4; pad++) {
            const left = pad * 292 - 568;
            mould.slab(oldGold, [oblong(left - 11, -167, left + 271, -7, 24), oblong(left - 7, -163, left + 267, -9, 20)], -8.4, 4.4, 1.2);
            plate(mould, clay("#33282a"), [left - 8, -164, left + 268, -8], 21, -8.6, 1.8, 0.4);
        }
    }));

export const quizCarafe = (): Mould =>
    model("studio carafe", (mould) => {
        mould.lathe({ kind: "glass", colour: "#a9c9cc" }, 0, 0, 0, eased([[0, 0], [15, 0], [17, 12], [8, 26], [7, 38], [10, 42], [0, 42]], [0, 3, 6, 5, 2, 1, 0]), 24);
        mould.lathe({ kind: "glass", colour: "#c6dcdc" }, 32, 6, 0, eased([[0, 0], [8, 0], [9, 19], [0, 19]], 1), 18);
        for (let card = 0; card < 5; card++) mould.within(placed(moved(-44, 4, card * 1.7), spun(0.2 - card * 0.09)), () => mould.box({ kind: "paper", colour: card % 2 ? "#d9c8a4" : "#e6d8ba" }, 0, 0, 0, 36, 26, 1.6, 0.5));
    });

export const boomTower = (): Mould =>
    model("studio tower", (mould) => {
        for (const sideX of sides) for (const sideY of sides) { mould.tube(steel, [[sideX * 46, sideY * 30, 9], [sideX * 38, sideY * 26, 176]], 3.6, 8); mould.ball(black, sideX * 46, sideY * 30, 9, 9, 5, 9); }
        for (const up of [54, 116]) for (const side of sides) mould.tube(steel, [[-43, side * 28, up], [43, side * 28, up]], 2.6, 7);
        mould.tube(steel, [[-44, 28, 54], [42, 28, 116]], 2.2, 7);
        mould.box(walnut, 0, 0, 176, 104, 76, 8, 3);
        mould.lathe(steel, -30, 6, 184, eased([[0, 0], [12, 0], [5, 6], [4, 92], [0, 92]], [0, 2, 3, 1, 0]), 16);
    });
export const layBoomArm = (mould: Mould): void => {
    mould.tube(steel, [[58, 39, 0], [0, 0, 0], [-165, -120, 0]], 5, 10);
    mould.tube(steel, [[-152, -110.4, 0], [-330, -240, 0]], 3.4, 9);
    mould.box(black, 66, 44, -14, 40, 30, 28, 6);
    mould.tube(black, [[0, 0, 5], [0, 26, 7], [18, 34, 7]], 3, 7);
    mould.lathe(steel, 0, 0, -8, eased([[0, 0], [11, 0], [11, 16], [0, 16]], 3), 20);
    mould.tube(black, curve([-300, -196, 4], [-330, -168, 6], [-330, -232, 5], 9), 1.6, 6);
    mould.within(placed(moved(-330, -228, 2), spun(0.5)), () => { mould.box(steel, 0, 10, -5, 9, 14, 10, 3); mould.box(black, 0, 36, -10, 20, 46, 20, 9); for (const up of [22, 30, 38, 46]) mould.box(steel, 0, up, 8.6, 15, 3, 2, 0.8); });
};

export const tiedCurtain = (mould: Mould, [cloth, rope]: readonly [Skin, Skin], [wall, top, foot]: Vec, inner: readonly Flat[], folds: number, tie: number): void => {
    swept(mould, cloth, [wall, top, foot], inner, folds, 12);
    const [way, at] = [Math.sign(inner[0][0] - wall), inner[3][0]];
    mould.tube(rope, curve([wall - way * 6, tie - 6, 26], [(wall + at) / 2, tie + 22, 60], [at + way * 5, tie - 4, 30], 14), 6.4, 9);
    mould.tube(rope, [[at + way * 4, tie, 36], [at + way * 9, tie + 34, 40]], 3.4, 7);
    mould.ball(rope, at + way * 9, tie + 38, 41, 8, 8, 8);
    mould.tube(rope, [[at + way * 9, tie + 42, 41], [at + way * 10, tie + 84, 41]], (share) => 6 + 6 * share, 11);
};

export const glitterWall = (mould: Mould, [left, top, wide, high]: readonly [number, number, number, number], [middle, side]: readonly [string, string]): void => {
    const [deep, bright] = [colourOf(middle), colourOf(side)];
    const strands = Array.from({ length: 111 }, (_, strand) => 0.75 + 0.5 * luck(strand, 3));
    formed(mould, "metal", 441, 7, (across, down) => [left + wide * across, top + high * down, (1.2 + 4.8 * Math.min(1, Math.abs(across - 0.5) * 4.6)) * Math.sin(across * 110 * whole + 0.9 * Math.sin(down * 6 + across * 60))], (across, down) => blend(deep, bright, Math.min(1, Math.abs(across - 0.5) * 3.4) ** 2 * strands[Math.round(across * 110)] * (1 - 0.3 * down)), false);
};

export const turntable = (): Mould =>
    model("studio turntable", (mould) => {
        mould.lathe(clay("#7d5b44"), 0, 0, 0, eased([[0, 0], [152, 0], [152, 9], [0, 9]], [0, 1, 4, 0]), 80);
        mould.lathe(gloss("#b08238"), 0, 0, 3.6, eased([[151, 0], [154.6, 0], [154.6, 4.6], [151, 4.6]], [0, 2, 2, 0]), 120);
    });
