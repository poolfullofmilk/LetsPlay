import { clay, gloss } from "./Clay.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { curve } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { cord, ringOf } from "./Outdoors.ts";
import { formed, whole } from "./Props.ts";
import { clamp } from "../Geometry.ts";

type Fruit = "melon" | "orange" | "apple" | "peach" | "lime" | "gold" | "bomb";
const upwards = (tilt: number, shape: (mould: Mould) => void) => (mould: Mould): void => mould.within(spun(Math.PI / 2 - tilt, 0), () => shape(mould));
const rounded = (mould: Mould, kind: Skin["kind"], reachOf: (turn: number, up: number) => number, toneOf: (turn: number, up: number) => Vec, glow = 0): void =>
    formed(mould, kind, 112, 46, (around, down) => {
        const [turn, up] = [around * whole, (0.5 - down) * Math.PI];
        const reach = 100 * reachOf(turn, up);
        return [Math.cos(turn) * Math.cos(up) * reach, Math.sin(turn) * Math.cos(up) * reach, Math.sin(up) * reach];
    }, (around, down) => toneOf(around * whole, (0.5 - down) * Math.PI), true, glow);
const mixing = (one: string, other: string) => {
    const [from, to] = [colourOf(one), colourOf(other)];
    return (share: number): Vec => blend(from, to, clamp(share, 0, 1));
};
const dimple = (up: number, deep: number) => 1 - deep * Math.exp(-(((Math.PI / 2 - Math.abs(up)) / 0.34) ** 2));
const stalk = (mould: Mould, from: number, tone = "#6b4a33"): void => mould.tube({ kind: "wood", colour: tone }, curve([0, 0, from], [0, 0, from + 24], [14, 0, from + 44], 6), (share) => 5 + 2 * share, 9);
const foil = (mould: Mould, from: number, turn: number, tone: string, long = 62): void => mould.within(placed(moved(0, 0, from), spun(turn), spun(-0.32, 1)), () => mould.sheet({ kind: "enamel", colour: tone }, 15, 7, (along, across) => [4 + along * long, (across - 0.5) * 34 * Math.sin(Math.PI * Math.min(1, along ** 0.8 + 0.04)), Math.abs(across - 0.5) * 12 - along * along * 20]));
const melonTone = mixing("#205c35", "#9ccb63");
const orangeTone = mixing("#ef8d22", "#f6a83a");
const appleTone = mixing("#c22c31", "#efb653");
const peachTone = mixing("#f5b071", "#dd5a55");
const limeTone = mixing("#64962c", "#93bd45");
export const fruits: { [kind in Fruit]: (mould: Mould) => void } = {
    melon: upwards(0.75, (mould) => {
        rounded(mould, "enamel", () => 0.995, (turn, up) => melonTone(smooth(-0.1, 0.5, Math.cos(turn * 9 + 1.5 * Math.sin(up * 7 + turn * 2) + 2.6 * lumps(turn * 2.1, up * 4, 5)) + 0.6 * lumps(turn * 5, up * 9, 2)) * (0.5 + 0.5 * Math.cos(up))));
        mould.lathe(clay("#8f8b4c"), 0, 0, 96, eased([[0, 0], [13, 0], [8, 5], [5, 13], [0, 14]], [0, 1, 2, 2, 0]), 16);
    }),
    orange: upwards(0.6, (mould) => {
        rounded(mould, "clay", (turn, up) => 0.992 - 0.02 * Math.max(0, lumps(turn * 11 * Math.cos(up), up * 11, 2)), (turn, up) => orangeTone(0.5 + lumps(turn * 2, up * 2, 3)));
        for (let point = 0; point < 5; point++) mould.within(placed(moved(0, 0, 97), spun(point * 1.257)), () => mould.ball(gloss("#4f8a3c"), 11, 0, 0, 14, 5.6, 3.4));
        mould.ball(clay("#8f8b4c"), 0, 0, 100, 5);
    }),
    apple: upwards(0.5, (mould) => {
        rounded(mould, "enamel", (turn, up) => dimple(up, 0.34) * (1 - 0.05 * Math.max(0, -Math.sin(up)) * (1 + Math.cos(turn * 5))), (turn, up) => appleTone(smooth(0.5, 1.35, up + 0.3 * Math.sin(turn * 3) + 0.4 * lumps(turn * 14, up, 1))));
        stalk(mould, 62);
        foil(mould, 84, 0.3, "#5da33f");
    }),
    peach: upwards(0.42, (mould) => {
        rounded(mould, "felt", (turn, up) => dimple(up, 0.24) * (1 - 0.09 * Math.exp(-(((turn - Math.PI * 0.62) / 0.13) ** 2)) * Math.cos(up)), (turn, up) => peachTone(smooth(-0.5, 0.9, Math.cos(turn - 2.7) + 0.5 * lumps(turn * 2, up * 2, 7))));
        stalk(mould, 70);
        foil(mould, 84, 2.9, "#74ad45", 58);
        foil(mould, 86, 0.1, "#5da33f", 66);
    }),
    lime: upwards(0.7, (mould) => {
        rounded(mould, "clay", (turn, up) => 0.93 + 0.07 * Math.abs(Math.sin(up)) ** 9 - 0.016 * Math.max(0, lumps(turn * 12 * Math.cos(up), up * 12, 4)), (turn, up) => limeTone(0.5 + lumps(turn * 2, up * 2, 3) + 0.5 * Math.abs(Math.sin(up)) ** 5));
        for (let point = 0; point < 5; point++) mould.within(placed(moved(0, 0, 97), spun(point * 1.257)), () => mould.ball(gloss("#3f7a35"), 9, 0, 0, 12, 5, 3.4));
    }),
    gold: upwards(0.5, (mould) => {
        rounded(mould, "metal", (turn, up) => dimple(up, 0.34) * (1 - 0.05 * Math.max(0, -Math.sin(up)) * (1 + Math.cos(turn * 5))), () => colourOf("#ffc53a"), 0.09);
        stalk(mould, 62, "#a8742a");
        foil(mould, 84, 0.3, "#ffe08a");
    }),
    bomb: upwards(0.62, (mould) => {
        mould.ball({ kind: "enamel", colour: "#25242d" }, 0, 0, 0, 91);
        for (const turn of [0.785, 2.356]) mould.within(placed(spun(0.62 - Math.PI / 2, 0), spun(turn)), () => mould.tube({ kind: "enamel", colour: "#f2a52c" }, Array.from({ length: 15 }, (_, step): Vec => [Math.sin((step / 14 - 0.5) * 1.1) * 90, 0, Math.cos((step / 14 - 0.5) * 1.1) * 90]), 6.6, 9));
        mould.within(spun(0.62 - Math.PI / 2, 0), () => mould.tube({ kind: "enamel", colour: "#f2a52c" }, ringOf(94, 0, 64), 6, 9));
        mould.lathe({ kind: "metal", colour: "#8d8c9a" }, 0, 0, 84, eased([[0, 0], [25, 0], [25, 22], [18, 26], [0, 26]], [0, 2, 5, 2, 0]), 26);
        cord(mould, curve([0, 0, 108], [0, 0, 140], [38, 0, 154], 8), 5.6, { kind: "cloth", colour: "#c39a5b" });
    }),
};
const bitten: { [kind in Exclude<Fruit, "bomb">]: readonly [skin: string, pith: string, flesh: string, heart: string] } = {
    melon: ["#2a6b3a", "#d5e4b0", "#e0454f", "#ec6a68"],
    orange: ["#ef8d22", "#f9e2b4", "#f6a02b", "#fbc25a"],
    apple: ["#c22c31", "#f3e3bd", "#f3e3bd", "#e4d09a"],
    peach: ["#e98a5c", "#f7bd62", "#f7bd62", "#d9574a"],
    lime: ["#79b233", "#e7f0c2", "#a9d05a", "#c9e384"],
    gold: ["#f6b72d", "#ffe9b0", "#ffce5a", "#ffe08a"],
};
export const halved = (kind: keyof typeof bitten) => (mould: Mould): void => {
    const [skin, pith, flesh, heart] = bitten[kind];
    const shell = kind === "peach" ? "felt" : "enamel";
    const juicy = { kind: "enamel", glow: 0.05 } as const;
    mould.within(spun(Math.PI / 2 - 0.8, 0), () => {
        mould.wear({ kind: shell, colour: skin });
        mould.weave(48, 13, (side, ring) => {
            const [turn, up] = [(side / 48) * whole, (-ring / 12) * (Math.PI / 2)];
            const [x, y, z] = [Math.cos(turn) * Math.cos(up), Math.sin(turn) * Math.cos(up), Math.sin(up)];
            mould.corner(x * 99, y * 99, z * 99, x, y, z);
        }, true);
        mould.lathe({ ...juicy, colour: pith }, 0, 0, 0, eased([[0, 1], [95, 1], [99, -1]], [0, 3, 0]), 48);
        if (kind === "orange" || kind === "lime" || kind === "gold") for (let wedge = 0; wedge < 9; wedge++) mould.within(spun((wedge / 9) * whole), () => {
            mould.slab({ ...juicy, colour: flesh }, [eased([[12, 0], [80, -26], [86, 0], [80, 26], [12, 0]], [0, 9, 8, 9, 0], 3).map(([x, y]): Flat => [x, y])], 0, 4.6, 3);
            mould.ball({ ...juicy, colour: heart }, 60, 0, 3.4, 13, 8, 2);
        });
        else mould.lathe({ ...juicy, colour: flesh }, 0, 0, 0, eased([[0, 3], [kind === "melon" ? 84 : 91, 3], [kind === "melon" ? 88 : 94, 0]], [0, 3, 0]), 48);
        if (kind === "melon") {
            mould.lathe({ ...juicy, colour: heart }, 0, 0, 0, eased([[0, 4], [46, 3.6], [58, 2.6]], [0, 4, 0]), 40);
            for (let seed = 0; seed < 17; seed++) {
                const [turn, reach] = seed < 11 ? [(seed * Math.PI) / 5.5 + 0.28, 62] : [(seed * Math.PI) / 3 + 0.5, 31];
                mould.within(placed(moved(Math.cos(turn) * reach, Math.sin(turn) * reach, 4), spun(turn)), () => mould.ball(gloss("#33242a"), 0, 0, 0, 8, 4.6, 2.6));
            }
        } else if (kind === "apple") for (let seed = 0; seed < 5; seed++) mould.within(spun(seed * 1.257 + 0.6), () => {
            mould.ball({ ...juicy, colour: heart }, 24, 0, 3, 19, 11, 1.8);
            mould.ball(gloss("#5a3a24"), 27, 0, 4.4, 10, 5.4, 3);
        });
        else if (kind === "peach") {
            mould.lathe({ ...juicy, colour: heart }, 0, 0, 0, eased([[0, 4], [40, 4], [50, 3]], [0, 3, 0]), 36);
            mould.blob({ kind: "wood", colour: "#7a4630" }, 0, 0, 6, 34, 27, 22, 0.24, 5, 4.2, 26);
        }
    });
};
