import { bone, clay, egg, eyes, gloss, limb, pupil, sculpt } from "./Clay.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { whole } from "./Props.ts";

export const brassy: Skin = { kind: "metal", colour: "#e2ab62" };
const silver: Skin = { kind: "metal", colour: "#bcc6d0" };
const navy: Skin = { kind: "felt", colour: "#26365c" };

export const oblong = (left: number, high: number, right: number, low: number, soft: number, steps = 9): Flat[] =>
    ([[right - soft, high + soft, -1], [right - soft, low - soft, 0], [left + soft, low - soft, 1], [left + soft, high + soft, 2]] as const).flatMap(([x, y, corner]) =>
        Array.from({ length: steps + 1 }, (_, step): Flat => { const turn = ((corner + step / steps) * Math.PI) / 2; return [x + Math.cos(turn) * soft, y + Math.sin(turn) * soft]; }));

export const shadeLamp = (): Mould =>
    model("saloon lamp", (mould) => {
        mould.lathe(brassy, 0, 0, 0, eased([[0, 0], [11, 0], [11, 2], [3.4, 4.6], [1.6, 8], [1.6, 20], [0, 20]], [0, 0.6, 0.6, 2, 1, 0, 0]), 28);
        mould.lathe({ kind: "glow", colour: "#ffffff", tint: 1, glow: 0.24 }, 0, 0, 17, eased([[15, 0], [17, 0], [16.6, 2], [8.4, 16], [7, 16], [7, 15]], [0, 0.6, 1, 0.8, 0.6, 0]), 40);
        for (let fold = 0; fold < 20; fold++) mould.within(spun((fold / 20) * whole), () => mould.tube({ kind: "cloth", colour: "#ffffff", tint: 1 }, [[16.9, 0, 18.6], [8.5, 0, 33]], 0.5, 5));
        mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, ringOf(17.1, 18, 40), 0.9, 6);
        mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, ringOf(8.2, 33.2, 40), 0.7, 6);
        mould.ball({ kind: "glow", colour: "#ffedbe", glow: 0.7 }, 0, 0, 29, 5, 5, 5);
    });
export const shadeFringe = (mould: Mould, tone: string): void => {
    for (let strand = 0; strand < 30; strand++) mould.within(spun((strand / 30) * whole), () => mould.tube({ kind: "cotton", colour: tone }, [[17.2, 0, 17.6], [17.8, 0, 14.6], [17.6, 0, 11.8]], (share) => 0.6 + share * 0.5, 5));
};

export const teaGlass = (): Mould =>
    model("saloon tea", (mould) => {
        mould.lathe(silver, 0, 0, 0, eased([[0, 0], [8, 0], [8, 1.4], [6.8, 2.4], [7.2, 11], [6.4, 11]], 0.5), 36);
        for (let leaf = 0; leaf < 14; leaf++) mould.within(spun((leaf / 14) * whole), () => mould.ball(brassy, 7, 0, 6.6, 0.8, 1.1, 2.6));
        mould.lathe({ kind: "enamel", colour: "#b9d3d2" }, 0, 0, 9, eased([[6, 0], [6.5, 0.6], [6.8, 8], [6, 8], [5.8, 2]], 0.4), 36);
        mould.lathe({ kind: "enamel", colour: "#a8561c" }, 0, 0, 10, [[0, 4.4, 0, 1], [6, 4.4, 0, 1]], 36);
        mould.tube(silver, [[7, 0, 9.6], [11.4, 0, 9.4], [12, 0, 5.6], [10, 0, 3], [7, 0, 2.6]], 0.8, 8);
    });
export const lemonSlice = (mould: Mould): void => {
    mould.lathe({ kind: "clay", colour: "#efc23a" }, 0, 0, 0, eased([[0, 0], [4.2, 0], [4.2, 1.2], [0, 1.2]], 0.3), 28);
    mould.lathe({ kind: "clay", colour: "#f6e0a0" }, 0, 0, 1, eased([[0, 0], [3.5, 0], [0, 0.5]], 0), 28);
    for (let part = 0; part < 7; part++) mould.within(spun((part / 7) * whole), () => mould.ball({ kind: "enamel", colour: "#f2cf55" }, 2, 0, 1.4, 1.2, 0.8, 0.4));
};

export const railTicket = (): Mould =>
    model("saloon ticket", (mould) => {
        mould.slab({ kind: "paper", colour: "#ffffff", tint: 1 }, [oblong(-11, -6, 11, 6, 1, 3), Array.from({ length: 12 }, (_, step): Flat => [7.6 + Math.cos((step / 12) * whole) * 1.4, Math.sin((step / 12) * whole) * 1.4])], 0, 0.8, 0.2);
        mould.box({ kind: "paper", colour: "#ffffff", tint: 2 }, -1, -3.4, 0.8, 17, 2.6, 0.3, 0.1);
        for (const [y, wide] of [[0, 11], [2.4, 13], [4.2, 7]] as const) mould.box({ kind: "paper", colour: "#6b5a52" }, wide / 2 - 9.4, y, 0.8, wide, 0.7, 0.25, 0.1);
    });

export const conductorCap = (): Mould =>
    model("saloon cap", (mould) => {
        mould.lathe(navy, 0, 0, 0, eased([[0, 0], [11.4, 0], [11.4, 5], [15, 9.6], [14, 12.6], [0, 13.4]], [0, 0.4, 1.4, 2, 2, 0], 4), 44);
        mould.lathe({ kind: "felt", colour: "#b5413f" }, 0, 0, 0.6, eased([[11, 0], [11.9, 0.3], [11.9, 3.6], [11, 4]], 0.3), 44);
        mould.tube(brassy, ringOf(12, 4.6, 20, 0.3, Math.PI - 0.3), 0.6, 6);
        mould.slab({ kind: "enamel", colour: "#2b2a35" }, [[...ringOf(11, 0, 16, 0.35, Math.PI - 0.35).map(([x, y]): Flat => [x, y]), ...ringOf(17.6, 0, 16, 0.62, Math.PI - 0.62).reverse().map(([x, y]): Flat => [x, y])]], -0.4, 1.2, 0.4);
        mould.within(placed(moved(0, 13.2, 8), spun(-0.7, 0)), () => {
            mould.lathe(brassy, 0, 0, 0, eased([[0, 0], [2.6, 0], [2.6, 0.8], [0, 1.2]], 0.3), 20);
            for (const side of [-1, 1]) for (let feather = 0; feather < 3; feather++) mould.tube(brassy, [[side * 2, feather * 1.1 - 1, 0.6], [side * (6.4 - feather), feather * 1.1 - 1.9, 0.6]], 0.55, 5);
        });
    });
export const ticketPunch = (): Mould =>
    model("saloon punch", (mould) => {
        for (const side of [-1, 1]) {
            mould.tube(silver, [[-13, side * 5, 2.4], [-6, side * 4.4, 2.4], [0, side * 0.4, 2.4], [8, side * -1.8, 2.4]], 1.5, 8);
            mould.tube({ kind: "enamel", colour: "#a83a3a" }, [[-14, side * 5, 2.4], [-7, side * 4.5, 2.4]], 1.9, 8);
        }
        mould.lathe(brassy, 0, 0, 2, eased([[0, 0], [2, 0], [2, 2.6], [0, 3]], 0.4), 16);
        mould.box(silver, 9.4, 0, 0.6, 5, 5.6, 3.6, 1);
    });

export const travelBag = (): Mould =>
    model("saloon bag", (mould) => {
        const leather: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const strap: Skin = { kind: "clay", colour: "#6a3d28" };
        const ring = (wide: number, deep: number, soft: number) => oblong(-wide, -deep, wide, deep, soft, 6);
        mould.box({ kind: "cloth", colour: "#4a2f3a" }, 0, 0, 1, 32, 13, 9, 2);
        mould.slab(leather, [ring(19, 9, 5), ring(16, 6.2, 4)], 0, 17, 2);
        mould.slab(strap, [ring(19.6, 9.6, 5), ring(18, 8, 4)], 0, 2.4, 0.8);
        for (const x of [-11, 11]) mould.box(strap, x, 9.2, 0, 3.4, 1.6, 16.4, 0.6);
        for (const x of [-11, 11]) mould.box(brassy, x, 10, 9, 4.6, 1, 4, 0.5);
        mould.tube(strap, [[-7, 9.6, 14], [-6, 13, 11], [0, 14.4, 9.6], [6, 13, 11], [7, 9.6, 14]], 1.1, 8);
        mould.box(brassy, 0, 9.6, 12.6, 6, 1.2, 3.4, 0.5);
    });
export const dachshundHead = (): Mould =>
    model("saloon dachshund", (mould) => {
        const tan = clay("#c98a4e");
        sculpt(mould, clay("#5b3524"), 0.8, [egg(0, 0, 0, 6.2, 5.6, 5.8, 2), bone([3, 0, -1], [13.4, 0, -3.2], 4, 2.7, 2.4), ...limb([[-1, 0, -3], [-4, 0, -9], [-5, 0, -16]], 4.6, 5.4, 2)], [
            { skin: tan, lumps: [bone([6, 0, -4.4], [14, 0, -5.4], 3.4, 2.8, 0), egg(3.6, 3.4, 3, 1.5, 1.4, 1.3, 0), egg(3.6, -3.4, 3, 1.5, 1.4, 1.3, 0), egg(-1, 0, -13, 4, 3.6, 5, 0)] },
        ]);
        for (const side of [-1, 1]) sculpt(mould, clay("#46271c"), 0.8, [bone([-1.6, side * 5, 2.4], [-0.8, side * 7.6, -7.4], 2, 3.2, 1.6)]);
        eyes(mould, [0, 0, 0], [6.2, 5.6, 5.8], 0.62, 0.3, 1.25);
        mould.ball(pupil, 16, 0, -2.4, 1.6, 1.9, 1.5);
        mould.tube(gloss("#b5413f"), ringOf(5.4, 0, 40).map(([x, y]): Vec => [x - 3, y, -7 + x * 0.35]), 1, 8);
        mould.ball(brassy, 2.8, 0, -7.4, 1.4, 1.4, 1.6);
    });

export const hiltStation = (mould: Mould): void => {
    const lit: Skin = { kind: "glow", colour: "#ffcf80", glow: 0.42 };
    const snow: Skin = { kind: "clay", colour: "#b8c6e2" };
    const wood: Skin = { kind: "wood", colour: "#4a3040" };
    mould.box({ kind: "clay", colour: "#7a4a48" }, 0, -26, 0, 250, 52, 8, 3);
    mould.slab({ kind: "clay", colour: "#7a4a48" }, [[[-34, -50], [-34, -66], [0, -84], [34, -66], [34, -50]]], 0, 9, 2);
    for (const [x, wide, tilt] of [[-19, 44, -0.46], [19, 44, 0.46]] as const) mould.within(placed(moved(x, -77, 8), spun(tilt)), () => mould.box(snow, 0, 0, 0, wide, 6, 5, 2.4));
    for (const x of [-80, 80]) mould.box(snow, x, -54, 6, 98, 7, 8, 3);
    for (const x of [-104, -72, -40, 40, 72, 104]) { mould.box(wood, x, -25, 8, 22, 30, 2, 2); mould.box(lit, x, -25, 10, 17, 25, 1.4, 1.4); mould.box(wood, x, -25, 11, 1.6, 25, 1.2, 0.5); }
    mould.box(wood, 0, -19, 8, 24, 38, 2, 2);
    mould.box(lit, 0, -20, 10, 18, 33, 1.4, 1.4);
    mould.lathe({ kind: "glow", colour: "#ffe7b0", glow: 0.5 }, 0, -62, 8, eased([[0, 0], [8, 0], [0, 1.4]], 0), 24);
    mould.tube(wood, [[0, -62, 10], [0, -67, 10]], 0.8, 5);
    mould.tube(wood, [[0, -62, 10], [4, -60, 10]], 0.8, 5);
    mould.box(snow, 0, 3, 0, 420, 9, 14, 3);
    for (const x of [-190, -150, 150, 190]) { mould.tube(wood, [[x, 0, 8], [x, -44, 8]], 1.6, 6); mould.ball(lit, x, -48, 9, 6, 6.4, 5); mould.ball(snow, x, -54, 9, 7, 2.6, 5); }
};
export const nightFir = (mould: Mould, variant: number): void => {
    const [tiers, wide, tall] = ([[4, 17, 66], [5, 14, 84], [3, 19, 52]] as const)[variant % 3];
    mould.box({ kind: "wood", colour: "#4a3040" }, 0, -4, 0, 5, 12, 4, 1.4);
    mould.within(spun(Math.PI / 2, 0), () => {
        for (let tier = 0; tier < tiers; tier++) {
            const [foot, reach] = [6 + (tier * (tall - 24)) / tiers, wide * (1 - (tier / tiers) * 0.72)];
            mould.lathe({ kind: "foliage", colour: "#3f6f6a" }, 0, 0, foot, eased([[0, 0], [reach, 0], [reach * 0.35, 20], [0, 24]], [0, 1.6, 4, 1]), 18);
            mould.lathe({ kind: "clay", colour: "#aebfe0" }, (variant - 1) * 0.6, 0, foot + 9, eased([[0, 0], [reach * 0.7, 0], [reach * 0.3, 12], [0, 17]], [0, 1.6, 3, 1]), 18);
        }
    });
};
export const linePole = (mould: Mould): void => {
    const wood: Skin = { kind: "wood", colour: "#4d3a44" };
    mould.tube(wood, [[0, 6, 2], [0, -84, 2]], 1.7, 6);
    for (const [y, wide] of [[-78, 26], [-68, 20]] as const) { mould.box(wood, 0, y, 1, wide, 2.6, 3, 0.8); for (const x of [-0.42, 0.42]) mould.ball({ kind: "enamel", colour: "#c8d6e6" }, x * wide, y - 3, 3, 1.4, 2.2, 1.4); }
};
