import { clamp } from "../Geometry.ts";
import { bubbleAt } from "../Toon.ts";
import { gloss } from "./Clay.ts";
import { flatToy, standing } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { ink, luck, whole } from "./Props.ts";
import type { Swimmer } from "./SeaLand.ts";
import { limb, seaGrass, skinAt, swim } from "./SeaLand.ts";
import type { Wanted } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
const white: Vec = [1, 1, 1];
const scaled = (size: number, loop: readonly Flat[]): Flat[] => loop.map(([x, y]) => [x * size, y * size]);
const backed = (back: string, side: string, belly: string, line: number): ((x: number, y: number, up: number) => Vec) => {
    const [top, middle, low] = [back, side, belly].map(colourOf);
    return (_x, _y, up) => blend(blend(top, middle, smooth(-0.95, -0.25, up)), low, smooth(line, line + 0.3, up));
};

export const roundSize = 64;
const oval: Swimmer["shape"] = Array.from({ length: 11 }, (_, step) => {
    const turn = (step / 10) * Math.PI;
    const high = Math.max(0, Math.sin(turn)) ** 0.86 * 0.88 * roundSize;
    return [-Math.cos(turn) * 1.12 * roundSize, -high, high * (1 + 0.04 * Math.cos(turn))];
});
const rounds = new Map<string, Swimmer>();
export const roundFish = (body: string, fin: string, stripe?: string): Swimmer => {
    const key = `round fish ${body} ${stripe}`;
    const had = rounds.get(key);
    if (had) return had;
    const [plain, deep] = [colourOf(body), colourOf(fin)];
    const made: Swimmer = {
        key,
        shape: oval,
        thick: roundSize * 0.7,
        tone: (x, y, up) => {
            const tone = blend(blend(plain, deep, 0.62 * smooth(-0.1, -0.95, up)), white, 0.5 * smooth(0.34, 0.86, up));
            return stripe ? blend(tone, colourOf(stripe), Math.max(...[-34, -6, 22].map((at) => smooth(8, 4.6, Math.abs(x - at + Math.abs(y) * 0.16)))) * smooth(0.98, 0.8, Math.abs(up))) : tone;
        },
        fins: [
            [fin, scaled(roundSize, [[0.52, -0.6], [0.3, -1.04], [-0.02, -1.27], [-0.42, -1.2], [-0.66, -0.86], [-0.74, -0.42]])],
            [fin, scaled(roundSize, [[0.12, 0.62], [-0.04, 1.02], [-0.26, 1.2], [-0.52, 1.1], [-0.62, 0.42]])],
        ],
        tail: [fin, -0.98 * roundSize, 0, scaled(roundSize, [[0.16, -0.16], [-0.24, -0.38], [-0.56, -0.7], [-0.8, -0.6], [-0.6, 0], [-0.8, 0.6], [-0.56, 0.7], [-0.24, 0.38], [0.16, 0.16]])],
        arm: [fin, -0.3 * roundSize, 0.4 * roundSize, scaled(roundSize, [[0.12, -0.12], [-0.24, -0.06], [-0.52, 0.16], [-0.5, 0.36], [-0.2, 0.38], [0.08, 0.18]])],
        eye: [0.74 * roundSize, -0.2 * roundSize, 0.2 * roundSize],
        more: (mould) => mould.tube({ kind: "clay", colour: `rgb(${blend(deep, [0.12, 0.08, 0.18], 0.55).map((part) => Math.round(part * 255)).join(", ")})` }, [[1.02, 0.2], [0.95, 0.29], [0.86, 0.32], [0.76, 0.29]].map(([x, y]): Vec => [x * roundSize, y * roundSize, skinAt(oval, roundSize * 0.7, x * roundSize, y * roundSize)]), 1.9, 6),
    };
    rounds.set(key, made);
    return made;
};

const fryBeats = 8;
const fryOf = (gold: boolean, facing: number, beat: number): Wanted =>
    flatToy(`sea fry ${gold} ${facing} ${beat}`, [58, 40], (mould) => mould.within(sized(facing * (gold ? 1.3 : 1), gold ? 1.3 : 1, 1), () => {
        const swing = Math.sin((beat / fryBeats) * whole);
        const [body, tail, belly] = gold ? ["#ffd23e", "#f0a020", "#fff3b8"] : ["#ffa94c", "#ec6a3c", "#ffe8bf"];
        for (const lobe of [-1, 1]) mould.within(placed(moved(-15.4 + Math.abs(swing), lobe * 3.8 + swing * 1.6), spun(lobe * -0.62)), () => mould.ball(gloss(tail), 0, 0, 0, 6.6 - Math.abs(swing), 3.6, 1.8));
        mould.ball(gloss(tail), -2, -7, 0, 5.4, 3.2, 1.6);
        mould.ball(gloss(body), 0, 0, 0, 13, 8, 6.4);
        mould.ball(gloss(belly), 1, 3.4, 1.6, 9.4, 4, 4.6);
        mould.ball(gloss("#ffffff"), 7.4, -1.8, 4.2, 2.9, 2.9, 1.6);
        mould.ball(ink, 8.2, -1.7, 5.4, 1.7, 1.7, 0.9);
    }));
export const fryToys = (): Wanted[] => [false, true].flatMap((gold) => [1, -1].flatMap((facing) => Array.from({ length: fryBeats }, (_, beat) => fryOf(gold, facing, beat))));
export const drawFryToy = (context: Paint, x: number, y: number, { gold, side, beat, size }: { gold: boolean; side: number; beat: number; size: number }): boolean => limb(context, fryOf(gold, side < 0 ? -1 : 1, ((Math.floor(beat) % fryBeats) + fryBeats) % fryBeats), x, y, { wide: size, tall: size });

const sharkShape: Swimmer["shape"] = [[-120, -5, 7], [-92, -13, 13], [-50, -25, 25], [0, -34, 32], [40, -35, 32], [78, -28, 28], [106, -15, 22], [122, -4, 13], [130, 1, 7]];
const sharkTone = backed("#55697d", "#8197a8", "#f0f4f2", 0.16);
export const shark: Swimmer = {
    key: "sea shark",
    shape: sharkShape,
    thick: 29,
    tone: (x, y, up) => blend(sharkTone(x, y, up), colourOf("#5f7488"), smooth(-70, -108, x)),
    fins: [["#5f7488", [[28, -24], [2, -54], [-22, -80], [-32, -76], [-28, -50], [-32, -22]]], ["#5f7488", [[-66, -12], [-84, -28], [-92, -26], [-90, -8]]], ["#8197a8", [[-62, 14], [-78, 30], [-88, 28], [-86, 8]]]],
    tail: ["#5f7488", -112, 0, [[12, -5], [-10, -14], [-34, -44], [-54, -50], [-46, -22], [-30, 0], [-40, 24], [-44, 38], [-26, 34], [-8, 14], [12, 6]]],
    arm: ["#6d8395", 30, 18, [[10, -6], [-14, 2], [-32, 26], [-50, 48], [-34, 48], [-6, 26], [12, 8]]],
    eye: [84, -9, 7],
    more: (mould) => {
        const at = (x: number, y: number, out = 0): Vec => [x, y, skinAt(sharkShape, 29, x, y) + out];
        for (const gill of [32, 43, 54]) mould.tube({ kind: "clay", colour: "#43566a" }, [at(gill, -11), at(gill - 5, 0), at(gill, 9)], 1.5, 5);
        mould.tube({ kind: "clay", colour: "#3c4b5e" }, [at(70, -19, 1), at(82, -18, 2), at(95, -13, 1)], 2.6, 6);
        mould.within(placed(moved(...at(92, 15.4)), spun(-0.63, 0), spun(-0.06)), () => mould.ball({ kind: "clay", colour: "#8c2f3a" }, 0, 0, 0, 18, 6.6, 1.8));
        for (let tooth = 0; tooth < 5; tooth++) mould.within(placed(moved(...at(76 + tooth * 7, 11.6 - tooth * 0.4, 0.4)), spun(-Math.PI / 2, 0)), () => mould.lathe(gloss("#ffffff"), 0, 0, -6.4, eased([[0, 0], [2.9, 6], [0, 7]], 0.4), 8));
        mould.tube({ kind: "clay", colour: "#3c4b5e" }, [at(70, 9), at(84, 11), at(100, 10.4), at(116, 6)], 1.2, 5);
    },
};

const whaleShape: Swimmer["shape"] = [[-240, -13, 20], [-196, -52, 42], [-120, -92, 72], [-20, -114, 95], [90, -116, 101], [196, -94, 94], [262, -58, 74], [300, -20, 42], [312, 4, 14]];
export const whale: Swimmer = {
    key: "sea whale",
    shape: whaleShape,
    thick: 92,
    tone: (x, y, up) => {
        const [back, side, belly, groove] = ["#365a78", "#4f86ab", "#eef3ee", "#b9ccd2"].map(colourOf);
        const lip = smooth(-0.02, 0.05, up - 0.18 - 0.2 * smooth(170, -40, x)) * smooth(-130, -60, x);
        const skin = blend(blend(back, side, smooth(-0.9, 0, up)), colourOf("#8fb9cf"), 0.42 * smooth(0.1, 0.36, lumps(x / 76, y / 40, 4)) * smooth(-0.1, -0.5, up));
        return blend(blend(skin, blend(belly, groove, smooth(0.35, 0.8, Math.sin(up * 34 + x * 0.004)) * smooth(250, 200, x)), lip), colourOf("#3f6c8e"), smooth(-130, -224, x));
    },
    tail: ["#3f6c8e", -232, 4, [[26, -14], [-34, -22], [-92, -66], [-150, -86], [-136, -44], [-112, -6], [-138, 30], [-148, 56], [-90, 44], [-34, 28], [28, 26]]],
    arm: ["#3f6c8e", 62, 62, [[-16, 2], [26, -6], [14, 26], [-30, 66], [-96, 96], [-90, 72], [-58, 36]]],
    eye: [176, 2, 12],
    more: (mould) => {
        const at = (x: number, y: number): Vec => [x, y, skinAt(whaleShape, 92, x, y)];
        mould.tube({ kind: "clay", colour: "#274660" }, [at(302, 14), at(270, 26), at(230, 30), at(190, 24)], (share) => 3 - share * 1.4, 7);
        for (const [x, y, reach] of [[214, -58, 7], [196, -68, 5], [226, -44, 4], [-60, -52, 8], [-44, -40, 5]]) mould.within(moved(...at(x, y)), () => mould.lathe({ kind: "clay", colour: "#e3e6da" }, 0, 0, -1, eased([[0, 0], [reach, 0], [reach * 0.6, reach * 0.7], [0, reach * 0.5]], 1), 10));
    },
};

const jellyBeats = 24;
const bell = flatToy("sea jelly bell", [92, 78], (mould) => mould.within(placed(moved(0, 0), spun(Math.PI / 2, 0)), () => {
    mould.lathe(gloss("#e770b9"), 0, 0, 0, eased([[0, 31], [15, 29], [27, 17], [32, 0], [29, -10], [22, -5], [0, 4]], [0, 8, 9, 7, 3, 2, 0], 5), 40);
    for (let edge = 0; edge < 14; edge++) mould.ball(gloss(edge % 2 ? "#ffb6dc" : "#f590c9"), Math.cos((edge / 14) * whole) * 27.5, Math.sin((edge / 14) * whole) * 27.5, -8, 6.4, 6.4, 5);
    for (const [x, z, reach] of [[-9, 21, 6.6], [9, 23, 4.6], [0, 14, 3.4], [-19, 9, 3.6], [19, 10, 4]]) mould.within(placed(moved(x, -Math.sqrt(Math.max(0, 30 ** 2 - x * x - z * z)) * 0.98, z)), () => mould.ball(gloss("#ffd0e9"), 0, 0, 0, reach, 1.6, reach * 0.8));
    for (const side of [-1, 1]) {
        mould.ball(gloss("#ffffff"), side * 10, -28.6, 1, 6, 3.4, 6);
        mould.ball(ink, side * 10 + 1, -31.6, 0.4, 3.4, 1.8, 3.6);
    }
}));
const armsOf = (beat: number): Wanted => flatToy(`sea jelly arms ${beat}`, [86, 96, -34], (mould) => {
    for (let arm = -3; arm <= 3; arm++) mould.tube(gloss(arm % 2 ? "#ffb3d9" : "#e07ac0"), Array.from({ length: 10 }, (_, step): Vec => [arm * 7.4 + Math.sin((beat / jellyBeats) * whole + step * 0.62 + arm) * step * 1.1, 6 + step * (6 + (arm % 2 ? 0.8 : 0)), -Math.abs(arm) * 2]), (share) => 3 - share * 1.7, 7);
});
export const jellyToys = (): Wanted[] => [bell, ...Array.from({ length: jellyBeats }, (_, beat) => armsOf(beat))];
export const drawJellyToy = (context: Paint, x: number, y: number, beat: number, now: number): boolean =>
    [limb(context, armsOf(Math.floor((now / 1634) * jellyBeats + x * 0.01) % jellyBeats), x, y), limb(context, bell, x, y, { wide: 1 + beat * 0.09, tall: 1 - beat * 0.11 })].every(Boolean);

const spiked = (mould: Mould, count: number, reach: number, long: number): void => {
    for (let spike = 0; spike < count; spike++) {
        const up = 1 - (spike + 0.5) / count;
        const [out, turn] = [Math.sqrt(1 - up * up), spike * 2.39996];
        mould.within(placed(moved(Math.cos(turn) * out * reach, Math.sin(turn) * out * reach, up * reach * 0.86), spun(turn), spun(Math.acos(up), 1)), () => mould.lathe(gloss("#e0a736"), 0, 0, -3, eased([[0, 0], [reach * 0.062, 0], [0, long]], 0.4), 8));
    }
};
export const puffer: Swimmer = {
    key: "sea puffer",
    shape: Array.from({ length: 11 }, (_, step) => { const turn = (step / 10) * Math.PI; const high = Math.sin(turn) ** 0.94 * roundSize; return [-Math.cos(turn) * roundSize, -high, high]; }),
    thick: roundSize * 0.86,
    tone: (x, y, up) => blend(blend(blend(colourOf("#e8a92f"), colourOf("#f8cc58"), smooth(-0.9, 0, up)), colourOf("#c98a26"), 0.7 * smooth(0.2, 0.27, lumps(x / 17, y / 17, 2)) * smooth(0.05, -0.3, up)), colourOf("#fff4d6"), smooth(0.1, 0.42, up)),
    tail: ["#e6a63a", -0.94 * roundSize, 0, scaled(roundSize, [[0.12, -0.12], [-0.2, -0.26], [-0.46, -0.36], [-0.5, 0], [-0.46, 0.36], [-0.2, 0.26], [0.12, 0.12]])],
    arm: ["#e6a63a", -0.36 * roundSize, 0.22 * roundSize, scaled(roundSize, [[0.1, -0.12], [-0.2, -0.16], [-0.42, 0.04], [-0.34, 0.24], [0.02, 0.18]])],
    more: (mould) => {
        spiked(mould, 58, roundSize * 0.99, roundSize * 0.3);
        for (const side of [0.12, 0.66]) {
            const z = Math.sqrt(1 - side ** 2 - 0.27 ** 2) * roundSize * 0.86;
            mould.ball(gloss("#ffffff"), side * roundSize, -0.27 * roundSize, z, 0.21 * roundSize, 0.21 * roundSize, 9);
            mould.ball(ink, side * roundSize + 2.4, -0.25 * roundSize, z + 5, 0.115 * roundSize, 0.115 * roundSize, 5.4);
            mould.ball(gloss("#ffffff"), side * roundSize - 1, -0.32 * roundSize, z + 9.6, 2.4, 2.4, 1.2);
        }
        mould.within(moved(0.4 * roundSize, 0.18 * roundSize, Math.sqrt(1 - 0.4 ** 2 - 0.18 ** 2) * roundSize * 0.86), () => { mould.ball(gloss("#f0938a"), 0, 0, 0, 10, 8, 5); mould.ball(ink, 0, 0.4, 3.4, 5.4, 3.6, 2.6); });
    },
};

const crumbOf = (variant: number): Wanted => flatToy(`sea crumb ${variant}`, [34, 34], (mould) => {
    mould.blob({ kind: "clay", colour: "#c98a42" }, 0, 0, 0, 10.4, 8.4, 7, 0.4, variant * 3.1 + 1, 1.7, 20);
    mould.blob({ kind: "clay", colour: "#f6d79a" }, -1, -1, 3.4, 7.4, 5.8, 5, 0.4, variant * 2.3 + 4, 1.9, 18);
});
export const crumbToys = (): Wanted[] => [0, 1, 2].map(crumbOf);
export const drawCrumbToy = (context: Paint, x: number, y: number, index: number, turn: number): boolean => limb(context, crumbOf(index % 3), x, y, { turn });

export const drawBubble = (context: Paint, x: number, y: number, reach: number, strength = 1): void => {
    context.globalAlpha = strength;
    bubbleAt(context, x, y, reach / 14);
    context.globalAlpha = 1;
};

const turtle: Swimmer = {
    key: "sea turtle",
    shape: [[-58, -4, 8], [-44, -20, 14], [-14, -34, 18], [16, -34, 18], [42, -20, 15], [56, -4, 9]],
    thick: 40,
    tone: (x, y, up) => {
        const net = Math.min(Math.abs(((x + 64 + (Math.round(y / 14) % 2) * 11) % 22) - 11), 11);
        return blend(blend(colourOf("#6f8f4a"), colourOf("#b8a75c"), smooth(4, 1.4, net) * 0.7), colourOf("#f0e2b4"), smooth(0.32, 0.46, up));
    },
    tail: ["#8db36c", -46, 10, [[10, -6], [-16, -2], [-34, 14], [-30, 24], [-10, 16], [10, 8]]],
    arm: ["#8db36c", 28, 10, [[12, -8], [-8, 2], [-26, 34], [-44, 62], [-30, 66], [-4, 38], [16, 10]]],
    more: (mould) => {
        mould.tube(gloss("#8db36c"), [[46, 2, 0], [60, -2, 4], [74, -6, 5]], (share) => 9 + share * 4, 14);
        mould.ball(gloss("#a5c983"), 78, -7, 4, 14, 11, 11);
        mould.ball(ink, 84, -9, 14, 2.8, 2.8, 1.6);
        mould.tube({ kind: "clay", colour: "#5d7d43" }, [[90, -2, 9], [84, -0.4, 13], [76, 0, 14]], 0.9, 5);
    },
};
const seaCow: Swimmer = {
    key: "sea cow",
    shape: [[-104, -8, 10], [-78, -24, 26], [-30, -44, 44], [24, -42, 44], [58, -27, 32], [80, -24, 26], [100, -14, 24], [110, 0, 16]],
    thick: 42,
    tone: backed("#8d8078", "#ada098", "#d9cbbd", 0.5),
    tail: ["#988a82", -98, 1, [[12, -10], [-20, -22], [-50, -24], [-68, 0], [-50, 24], [-20, 22], [12, 10]]],
    arm: ["#988a82", 36, 30, [[12, -8], [-10, 0], [-26, 24], [-22, 40], [-4, 34], [14, 10]]],
    eye: [82, -9, 4.4, "#5a4a46"],
    more: (mould) => {
        mould.ball(gloss("#c9bab0"), 104, 6, 6, 14, 13, 17);
        for (const [x, y] of [[106, 2], [112, 6], [104, 10], [110, 12]]) mould.ball(ink, x, y, 19 - Math.abs(x - 106) * 0.6, 1.2, 1.2, 1);
        for (const [x, y, reach] of [[-20, -34, 13], [8, -37, 8]]) mould.ball({ kind: "foliage", colour: "#8aa56a" }, x, y, 18, reach, 5, 12);
    },
};
const penguin: Swimmer = {
    key: "sea penguin",
    shape: [[-54, -4, 5], [-34, -17, 15], [0, -22, 22], [30, -17, 18], [50, -14, 13], [64, -7, 7]],
    thick: 20,
    tone: (x, y, up) => blend(blend(colourOf("#2f3d58"), colourOf("#465a7c"), smooth(-0.9, 0, up)), colourOf("#fbf8ee"), smooth(0.1, 0.24, up + 0.2 * smooth(30, 60, x))),
    tail: ["#f0943c", -48, 4, [[8, -5], [-10, -7], [-26, -9], [-24, 0], [-28, 9], [-10, 7], [8, 5]]],
    arm: ["#33425f", 14, 2, [[8, -6], [-14, 0], [-38, 20], [-34, 28], [-8, 16], [10, 6]]],
    eye: [48, -5, 3.4],
    more: (mould) => { mould.tube(gloss("#f0943c"), [[62, 0, 3], [72, 1, 3], [80, 3, 2]], (share) => 4.4 - share * 3, 9); mould.ball(gloss("#f6c04a"), 40, 5, 13, 7, 5, 4); },
};
const sunfish: Swimmer = {
    key: "sea sunfish",
    shape: [[-58, -44, 44], [-46, -56, 56], [-14, -66, 66], [22, -58, 58], [50, -36, 38], [68, -12, 14], [74, -2, 6]],
    thick: 24,
    tone: backed("#8d9aa6", "#bcc8cc", "#eef0e6", 0.4),
    fins: [["#93a0ac", [[4, -58], [-14, -104], [-34, -140], [-48, -138], [-50, -98], [-46, -50]]], ["#93a0ac", [[4, 58], [-14, 104], [-34, 140], [-48, 138], [-50, 98], [-46, 50]]]],
    tail: ["#a3b0ba", -54, 0, [[8, -46], [-14, -50], [-26, -30], [-20, -10], [-28, 10], [-20, 30], [-12, 50], [8, 46]]],
    arm: ["#a3b0ba", 14, 6, [[8, -8], [-14, -12], [-30, 0], [-14, 12], [8, 8]]],
    eye: [48, -10, 7.4],
    more: (mould) => mould.ball(gloss("#e8a79a"), 73, 3, 1, 5, 7, 7),
};
const mantaBody = flatToy("sea manta", [250, 190], (mould) => {
    const wing = (skin: Skin, z: number, share: number) => mould.within(placed(moved(0, 0, z), sized(share, share, 1)), () => mould.slab(skin, [[[-70, 0], [-58, -13], [-26, -22], [14, -62], [44, -84], [40, -50], [52, -16], [58, 0], [52, 16], [40, 50], [44, 84], [14, 62], [-26, 22], [-58, 13]]], -7, 14, 7));
    wing(gloss("#4c6b8c"), 0, 1);
    mould.ball(gloss("#5c80a4"), -6, 0, 4, 56, 24, 14);
    for (const side of [-1, 1]) {
        mould.tube(gloss("#4c6b8c"), [[-56, side * 13, 0], [-74, side * 15, 2], [-86, side * 9, 4]], (share) => 6 - share * 2.6, 8);
        mould.within(placed(moved(-20, side * 26, 9), spun(side * 0.6)), () => mould.ball(gloss("#dfeaf2"), 0, 0, 0, 17, 7, 3));
        mould.ball(ink, -52, side * 14, 7, 3, 3, 2);
    }
    for (const gill of [-6, 2, 10]) mould.tube({ kind: "clay", colour: "#3a5673" }, [[-20 + gill, -9, 17], [-18 + gill, 0, 19], [-20 + gill, 9, 17]], 1.2, 5);
    mould.tube(gloss("#4c6b8c"), [[52, 0, 0], [84, 2, 0], [118, -3, 0]], (share) => 4 - share * 3, 8);
});
const diver = flatToy("sea submarine", [250, 170, 12], (mould) => {
    const [yellow, orange, steel] = [gloss("#f7c437"), gloss("#ee7f38"), { kind: "metal", colour: "#9aa3ad" } as Skin];
    mould.ball(yellow, 0, 0, 0, 82, 42, 42);
    mould.within(placed(moved(-10, -36, 0), spun(Math.PI / 2, 0)), () => { mould.lathe(yellow, 0, 0, -6, eased([[0, 0], [30, 0], [26, 26], [0, 28]], [0, 3, 6, 0]), 28); mould.lathe(orange, 0, 0, 20, eased([[0, 0], [27, 0], [27, 5], [0, 7]], 1.8), 28); mould.tube(steel, [[8, 0, 22], [8, 0, 44], [-8, 0, 46]], 3, 8); });
    for (const [x, reach] of [[-50, 17], [-8, 14], [30, 14]]) mould.within(placed(moved(x, -2, Math.sqrt(1 - (x / 82) ** 2) * 42 - 3), spun(Math.atan2(x / 82 ** 2, Math.sqrt(1 - (x / 82) ** 2) / 42), 1)), () => { mould.lathe(orange, 0, 0, 0, eased([[0, 0], [reach, 0], [reach * 0.86, 6], [reach * 0.6, 5], [0, 3]], 1.4), 26); mould.ball({ kind: "glow", colour: "#fff0b0", glow: 0.4 }, 0, 0, 2.6, reach * 0.62, reach * 0.62, 3); });
    mould.within(placed(moved(70, 0, 0), spun(Math.PI / 2, 1)), () => mould.lathe(orange, 0, 0, 0, eased([[0, 0], [28, 0], [16, 24], [0, 26]], [0, 3, 4, 0]), 26));
    for (const side of [-1, 1]) mould.within(placed(moved(82, side * 20), spun(side * 0.16)), () => mould.box(orange, 0, 0, -3, 34, 26, 6, 3));
    mould.tube(steel, [[-60, 34, 12], [0, 50, 16], [56, 34, 12]], 4, 8);
    mould.ball(steel, -74, 24, 14, 12, 11, 11);
    mould.ball({ kind: "glow", colour: "#fff6cf", glow: 0.7 }, -83, 25, 16, 7, 8, 8);
});
const screw = flatToy("sea submarine screw", [22, 86], (mould) => { mould.ball(gloss("#ee7f38"), 0, 0, 0, 6, 8, 8); for (const side of [-1, 1]) mould.ball({ kind: "metal", colour: "#d9b45a" }, 0, side * 20, 0, 4.4, 19, 7); });

export type Guest = "turtle" | "manta" | "seaCow" | "whale" | "penguins" | "submarine" | "sunfish";
const hazed = colourOf("#74acdf");
const farWhale: Swimmer = { ...whale, key: "sea far whale", tone: (x, y, up) => blend(whale.tone(x, y, up), hazed, 0.4), tail: ["#5487b0", -232, 4, whale.tail![3]], arm: ["#5487b0", 62, 62, whale.arm![3]] };
const slow: { [guest in Guest]?: readonly [look: Swimmer, size: number, pace: number] } = { turtle: [turtle, 1.05, 620], seaCow: [seaCow, 1.25, 900], whale: [farWhale, 0.62, 1300], sunfish: [sunfish, 0.8, 820] };
export const drawGuest = (context: Paint, guest: Guest, now: number): boolean => {
    const along = ((now / (guest === "penguins" ? 15 : 34) + 900) % 3400) - 600;
    const [x, y] = [2100 - along, 330 + Math.sin(now / 2600) * 34];
    context.globalAlpha = 0.82;
    let isDrawn = true;
    if (guest === "manta") isDrawn = limb(context, mantaBody, x, y - 30, { turn: Math.sin(now / 2600) * 0.08 - 0.05, tall: 0.62 + 0.24 * Math.sin(now / 760), wide: 1.12 });
    else if (guest === "submarine") {
        isDrawn = [limb(context, screw, x + 108, y, { tall: Math.cos(now / 70) }), limb(context, diver, x, y)].every(Boolean);
    } else if (guest === "penguins") {
        for (let bird = 0; bird < 4; bird++) {
            const [atX, dip] = [x + bird * 118 + 30 * luck(bird, 3), now / 900 + bird * 0.9];
            const atY = y - 20 + Math.sin(dip) * 66 + (bird % 2) * 62;
            for (let trail = 1; trail < 6; trail++) drawBubble(context, atX + 56 + trail * 17, y - 20 + Math.sin(dip - trail * 0.24) * 66 + (bird % 2) * 62 - trail * 3, 5.4 - trail * 0.7, 0.6);
            context.globalAlpha = 0.9;
            isDrawn = swim(context, penguin, atX, atY, { side: -1, turn: -Math.cos(dip) * 0.42, beat: now / 170 + bird, size: 0.86 - (bird % 2) * 0.16 }) && isDrawn;
        }
    } else {
        const [look, size, pace] = slow[guest]!;
        isDrawn = swim(context, look, x, y, { side: -1, turn: Math.sin(now / 2600) * 0.07, beat: now / pace, size });
    }
    context.globalAlpha = 1;
    return isDrawn;
};

const pieces = 3;
export type Weed = "leaf" | "ribbon" | "whip";
const shadesOf = (tint: string): Vec[] => [colourOf(tint), blend(colourOf(tint), [0.1, 0.24, 0.2], 0.34)];
const skin = (tone: Vec): Skin => ({ kind: "foliage", colour: `rgb(${tone.map((part) => Math.round(clamp(part, 0, 1) * 255)).join(", ")})` });
const bladeLong = 336;
const bladeOf = (variant: number, tint: string): Wanted => flatToy(`sea blade ${variant} ${tint}`, [110, bladeLong + 24, bladeLong / 2 - 6], (mould) => {
    const [plain, deep] = shadesOf(tint);
    const middle = (up: number): number => 44 * (luck(variant, 2) - 0.5) * up * up + 5 * Math.sin(up * 7 + variant);
    mould.sheet(skin(blend(plain, deep, [0, 0.9, 0.3, 0.6][variant])), 7, 44, (across, down) => {
        const up = 1 - down;
        return [middle(up) + (across - 0.5) * 18 * (0.88 + 0.12 * Math.sin(up * 23 + variant)) * Math.sqrt(Math.min(1, down * 3 + 0.01)), 6 - up * bladeLong, 7 * Math.abs(across - 0.5) + 6 * Math.sin(up * 13 + variant * 2)];
    });
    mould.tube(skin(blend(plain, white, 0.3)), Array.from({ length: 16 }, (_, step): Vec => [middle(step / 17), 6 - (step / 17) * bladeLong, 1.4 + 6 * Math.sin((step / 17) * 13 + variant * 2)]), (share) => 1.7 - share, 5);
});
const pieceOf = (variant: number, tint: string, look: Weed): Wanted => flatToy(`sea kelp piece ${variant} ${tint} ${look}`, [190, 220, 60], (mould) => {
    const [plain, deep] = shadesOf(tint);
    const isTip = variant === pieces;
    if (look === "whip") {
        const lit: Skin = { kind: "enamel", colour: `rgb(${blend(plain, white, 0.62).map((part) => Math.round(part * 255)).join(", ")})`, glow: 0.2 };
        const armed = (spots: readonly Vec[], thick: number, count: number): void => {
            mould.tube(skin(deep), spots, (share) => thick * (1 - share * (spots[0][0] || isTip ? 0.4 : 0)), 9);
            for (let bud = 0; bud < count; bud++) {
                const at = ((bud + 0.5) / count) * (spots.length - 1);
                const [from, to] = [spots[Math.floor(at)], spots[Math.floor(at) + 1]];
                const side = bud % 3;
                mould.ball(lit, from[0] + (to[0] - from[0]) * (at % 1) + (side - 1) * thick * 0.86, from[1] + (to[1] - from[1]) * (at % 1), from[2] + thick * (side === 1 ? 0.96 : 0.5), 2.5, 2.5, 2.1);
            }
        };
        armed([[0, 6, 0], [0, -44, 0], [0, isTip ? -72 : -96, 0]], 5.4, 17);
        for (const [branch, [up, side]] of [[-8, 1], [-26, -1], [-52, 1], [-66, -1]].entries()) armed(Array.from({ length: 6 }, (_, step): Vec => { const share = step / 5; return [side * (3 + 36 * share ** 0.6 * (1 - 0.18 * luck(variant, branch))), up - (54 + 16 * luck(variant + 1, branch)) * share ** 1.7, 3 + branch]; }), 3.9, 14);
        return;
    }
    mould.tube(skin(blend(plain, white, 0.24)), [[0, 6, 0], [2, -44, 0], [0, -96, 0]], 4.6, 8);
    for (const [leaf, [up, side]] of [[2, 1], [-20, -1], [-42, 1], [-62, -1], [-84, 1]].entries()) mould.within(placed(moved(0, up, 2 + leaf), spun(side * (0.62 + 0.3 * luck(variant, leaf)))), () => {
        const long = 74 + 18 * luck(variant, leaf + 5);
        mould.sheet(skin(leaf % 2 ? plain : deep), 6, 16, (across, down) => [(across - 0.5) * (15 + 2.4 * Math.sin(down * 21 + leaf)) * Math.sin(Math.min(1, down * 1.06 + 0.07) * Math.PI) ** 0.5 + side * 26 * down * down, -down * long + 10 * down ** 3, 4 * Math.sin(down * 8 + leaf + across * 2) + 4 * Math.abs(across - 0.5)]);
        mould.ball({ kind: "clay", colour: "#dcd07c" }, 0, -3, 3, 3.6, 5, 3.6);
    });
});
const tuftOf = (variant: number, tint: string): Wanted => ({ key: `sea tuft ${variant} ${tint}`, box: [168, 156, 58], floats: true, build: standing((toys) => { toys.put(seaGrass(variant), 0, 0, { tint, size: 1.6 }); for (let stone = 0; stone < 4; stone++) toys.loose.blob({ kind: "stone", colour: stone % 2 ? "#a99c8c" : "#8d8478" }, stone * 13 - 21 + variant * 1.5, 9 - (stone % 2) * 5, 1, 11 - (stone % 3) * 2, 8, 6 + (stone % 2) * 2, 0.4, stone + variant * 3, 1.5, 12); }) });
export const tuftToys = (tint: string): Wanted[] => [0, 1, 2, 3].map((variant) => tuftOf(variant, tint));
export const drawTuft = (context: Paint, tint: string, px: number, low: number, size: number, now: number): boolean => limb(context, tuftOf(Math.round(px) % 4, tint), px, low, { wide: (size / 1.6) * (px % 2 ? 1 : -1), tall: size / 1.6, sway: (size / 1.6) * (0.05 - 0.17 * Math.sin(now / 1500 + px * 0.006)) });
export const bushOf = (seed: number, half: number, tint: string, high = bladeLong): Wanted => ({ key: `sea bush ${seed} ${half} ${tint} ${high}`, box: [200, high + 24, high / 2 - 6], floats: true, build: (toys) => {
    for (let blade = half; blade < 7; blade += 2) toys.loose.within(placed(moved((blade - 3) * 9, 3 * half, blade), spun(0.04 * (blade - 3)), sized(blade % 2 ? 1 : -1, (high * (0.5 + 0.5 * luck(seed + 2, blade))) / bladeLong, 1)), () => bladeOf((blade * 3 + seed) % (pieces + 1), tint).build(toys));
} });
export const weedToys = (tint: string, look: Weed = "leaf"): Wanted[] => (look === "ribbon" ? [0, 1, 2, 3].map((part) => bushOf(part >> 1, part % 2, tint)) : Array.from({ length: pieces + (look === "leaf" ? 0 : 1) }, (_, variant) => pieceOf(variant, tint, look)));
export const drawWeed = (context: Paint, tint: string, px: number, low: number, high: number, now: number, look: Weed = "leaf"): boolean => {
    if (look === "ribbon") return [0, 1].map((half) => limb(context, bushOf(Math.round(px) % 2, half, tint), px, low, { wide: Math.round(px) % 3 ? 1 : -1, tall: high / bladeLong, sway: 0.08 * Math.sin(now / 1700 + px + half * 1.4) })).every(Boolean);
    const at = (up: number): Flat => { const share = up / high; return [px + Math.sin(now / 1700 + px + share * 2.6) * 42 * share ** 1.4, low - up]; };
    let isDrawn = true;
    const size = 1.1 + (px % 7) * 0.06;
    for (let up = 0, piece = 0; up < high; up += 88 * size, piece++) {
        const [from, to] = [at(up), at(up + 88 * size)];
        const thin = size * (look === "leaf" ? 1 - 0.32 * (up / high) : 1);
        const variant = look !== "leaf" && up + 88 * size >= high ? pieces : (piece + Math.round(px)) % pieces;
        isDrawn = limb(context, pieceOf(variant, tint, look), ...from, { turn: Math.atan2(to[0] - from[0], from[1] - to[1]), wide: thin * ((piece + Math.round(px)) % 2 ? -1 : 1), tall: size }) && isDrawn;
    }
    return isDrawn;
};
