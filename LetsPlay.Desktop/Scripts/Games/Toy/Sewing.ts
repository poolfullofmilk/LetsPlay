import { alpha, colours } from "../Theme.ts";
import type { Lump } from "./Clay.ts";
import { block, bone, both, clay, egg, gloss, limb, mixed, sculpt, sides, where } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { splined } from "./Front.ts";
import { basket } from "./Indoors.ts";
import { model } from "./Models.ts";
import type { Flat, Frame, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { cord, of, ringOf, softly } from "./Outdoors.ts";
import { luck, whole } from "./Props.ts";
import { brassy } from "./Saloon.ts";
import { lean } from "./Stage.ts";
import type { Wanted } from "./Toys.ts";
import { drawToy, isKept, keepToys, stillOf } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;
const japan = gloss("#2c313d");
export const nickel: Skin = { kind: "metal", colour: "#c4cbd4" };
const wool: Skin = { kind: "cotton", colour: "#ffffff", tint: 1 };
const towards = spun(-Math.PI / 2, 0);
const circle = (reach: number, x: number, y: number, count: number): Flat[] => Array.from({ length: count }, (_, step): Flat => [x + Math.cos((step / count) * whole) * reach, y + Math.sin((step / count) * whole) * reach]);

export const sewingMachine = (mould: Mould): void => {
    mould.box({ kind: "wood", colour: "#8f5230" }, 0, 0, 0, 304, 124, 24, 8);
    for (const z of [2, 17]) mould.box({ kind: "wood", colour: "#ad6c3f" }, 0, 0, z, 310, 130, 5, 2.4);
    mould.box(japan, -4, 0, 22, 284, 104, 12, 5);
    sculpt(mould, japan, 4.4, [
        egg(98, 0, 36, 46, 40, 22, 12),
        ...limb([[98, 0, 40], [97, 0, 96], [88, 0, 142], [62, 0, 172], [16, 0, 182], [-50, 0, 180], [-104, 0, 176]], 29, 21, 10),
        block(-110, 0, 146, 42, 46, 104, 15, 9),
        bone([100, 0, 168], [130, 0, 168], 19, 17, 8),
    ]);
    mould.box(nickel, -132, 0, 106, 3, 32, 76, 1.4);
    mould.box(nickel, -108, 4, 33.4, 62, 66, 2, 0.9);
    mould.post(nickel, -114, 0, 62, 4.8, 40, 1);
    mould.post(nickel, -103, 3, 40, 3.2, 62, 1);
    mould.box(nickel, -108, 9, 38, 18, 28, 3.6, 1.6);
    mould.tube(nickel, [[-114, 0, 66], [-114, 0, 35]], 1.4, 6);
    mould.within(placed(moved(-108, 22, 156), towards), () => mould.lathe(nickel, 0, 0, 0, eased([[0, 0], [11, 0], [11, 2.4], [6.4, 4], [6.4, 9], [2.8, 12], [0, 12]], 0.8), 28));
    mould.within(placed(moved(97, 26, 110), towards), () => { mould.lathe(brassy, 0, 0, 0, eased([[0, 0], [16, 0], [16, 3], [12, 5], [0, 4.4]], 1), 34); mould.ball(gloss("#b8443c"), 0, 0, 4.4, 8, 8, 2.4); });
    mould.box(nickel, 97, 28, 52, 9, 5, 36, 2);
    mould.ball(japan, 97, 33, 74, 6, 6, 6);
    for (const [x, high] of [[26, 46], [-34, 14]] as const) mould.post(nickel, x, 0, 198, 2, high, 0.8);
    mould.tube({ kind: "cotton", colour: "#e2574c" }, [[26, 11, 226], [-4, 8, 218], [-34, 3, 211], [-76, 12, 203], [-104, 32, 168], [-112, 34, 150], [-118, 30, 128], [-114, 8, 74], [-114, 2, 40]], 1.3, 5);
};
export const balanceWheel = (): Mould =>
    model("sewing wheel", (mould) => mould.within(spun(Math.PI / 2, 1), () => {
        mould.lathe(japan, 0, 0, -8, eased([[33, 1], [40, 0], [45, 4], [45, 12], [40, 16], [33, 15], [33, 1]], [0, 2, 3, 3, 2, 1, 0]), 52);
        mould.lathe(nickel, 0, 0, -3, eased([[44.6, 0], [46.4, 3], [44.6, 6]], 1), 52);
        mould.lathe(japan, 0, 0, -9, eased([[0, 0], [13, 0], [13, 18], [0, 18]], 2), 26);
        for (let spoke = 0; spoke < 5; spoke++) mould.within(spun((spoke / 5) * whole), () => mould.tube(japan, [[9, 0, 0], [22, 2, 2], [37, 0, 0]], 3.6, 8));
        mould.box(nickel, 15, 0, 9, 48, 10, 4.4, 2);
        mould.lathe({ kind: "wood", colour: "#b8502f" }, 33, 0, 13, eased([[0, 0], [4, 0], [7.6, 7], [7, 20], [4, 26], [0, 27]], [0, 1, 4, 4, 2, 0]), 20);
        mould.lathe(nickel, 0, 0, 12, eased([[0, 0], [8, 0], [7, 3], [0, 4]], 1), 22);
    }));

export const spool = (variant: number): Mould =>
    model(`sewing spool${variant % 3}`, (mould) => {
        const [reach, high, waist] = of([[14, 36, 1], [11, 46, 0.86], [18, 28, 1.06]] as const, variant);
        const wood: Skin = { kind: "wood", colour: "#d0a06a", along: 2 };
        mould.lathe(wood, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 3], [reach * 0.72, 6], [0, 6]], [0, 1.2, 1.2, 1, 0]), 32);
        mould.lathe(wood, 0, 0, high - 6, eased([[0, 0], [reach * 0.72, 0], [reach, 3], [reach, 6], [reach * 0.3, 6], [reach * 0.26, 3], [0, 3]], [0, 1, 1.2, 1.2, 0.5, 0.3, 0]), 32);
        const rows = Math.round((high - 9) / 2.4);
        mould.lathe(wool, 0, 0, 4.5, eased(Array.from({ length: rows * 2 + 1 }, (_, step): Flat => [reach * waist * 0.8 + 1.4 * Math.sin((step / rows / 2) * Math.PI) - (step % 2 ? 0 : 0.9), step * 1.2]), 0.5, 1), 32);
    });
export const yarnBall = (variant: number): Mould =>
    model(`sewing yarn${variant % 3}`, (mould) => {
        mould.ball({ ...wool, colour: "#8d8584" }, 0, 0, 26, 24.4);
        for (let bundle = 0; bundle < 8; bundle++)
            mould.within(placed(moved(0, 0, 26), spun(bundle * 2.4 + variant, 2), spun(0.5 + bundle * 0.83 + variant * 0.4, 0)), () => {
                for (let strand = -3; strand <= 3; strand++) mould.tube(wool, ringOf(Math.sqrt(610 - (strand * 3.3) ** 2) + bundle * 0.3, strand * 3.3, 26), 2, 5);
            });
    });
const knitStitch = (): Mould =>
    model("sewing stitch", (mould) => { for (const side of sides) mould.within(placed(moved(side * 2.3, 0, 0), spun(side * 0.55)), () => mould.ball(wool, 0, 0, 1.2, 2, 4.8, 1.9)); });

export const shears = (): Mould =>
    model("sewing shears", (mould) => {
        const grip = gloss("#c4473c");
        for (const side of sides) mould.within(placed(moved(0, 0, side > 0 ? 6.4 : 1.4), sized(1, side, 1), spun(0.13)), () => {
            mould.slab(nickel, [softly([[-18, -10], [12, -15], [82, -12], [136, -1], [133, 2.4], [60, 4], [-12, 10]], [3, 8, 20, 1, 1, 8, 3])], 0, 4.6, 1.8);
            mould.tube(grip, [[-10, -1, 3], [-32, 8, 4], [-52, 15, 4.6], [-62, 17, 5]], (share) => 8 - share * 2.4, 10);
            mould.tube(grip, Array.from({ length: 37 }, (_, step): Vec => { const turn = (step / 36) * whole; return [-92 + Math.cos(turn) * (side > 0 ? 36 : 30), 29 + Math.sin(turn) * (side > 0 ? 20 : 17), 5.4]; }), 5.6, 10);
        });
        mould.lathe(brassy, 0, 0, 0, eased([[0, 0], [8.4, 0], [8.4, 11.6], [5.6, 14], [0, 14]], 1), 26);
        mould.box(japan, 0, 0, 13.4, 12, 2, 1, 0.4);
    });
export const pinCushion = (hasBerry = true): Mould =>
    model(`sewing cushion${hasBerry ? "" : " alone"}`, (mould) => {
        const spot = (turn: number, rise: number, out = 0): Vec => {
            const seam = (1 - Math.abs(Math.sin(turn * 4))) ** 3;
            const reach = (37 + out) * Math.sin(rise) ** 0.72 * (1 - 0.15 * seam);
            return [Math.cos(turn) * reach, Math.sin(turn) * reach, 21 + (20 + out) * Math.cos(rise) * (1 - 0.07 * seam) - 7 * Math.exp(-((rise / 0.34) ** 2))];
        };
        mould.sheet({ kind: "felt", colour: "#d6473a" }, 129, 25, (across, down) => spot(across * whole, 0.001 + down * 3.1), -1);
        const leaf: Skin = { kind: "felt", colour: "#5d9150" };
        for (let blade = 0; blade < 6; blade++) mould.within(placed(moved(0, 0, 36), spun((blade / 6) * whole + 0.2), spun(-0.16 + 0.2 * (blade % 2), 1)), () => mould.ball(leaf, 12, 0, 0, 11, 4.6, 1.5));
        mould.tube(leaf, [[0, 0, 35], [2, 1, 44], [7, 2, 49]], 2, 7);
        for (let pin = 0; pin < 13; pin++) {
            const [turn, rise] = [pin * 2.4 + 0.5, 0.62 + 0.62 * luck(pin, 3)];
            const [from, to] = [spot(turn, rise), spot(turn + 0.2 * (luck(pin, 5) - 0.5), rise * 0.9, 13 + 8 * luck(pin, 4))];
            mould.tube(nickel, [from, to], 0.75, 5);
            mould.ball(gloss(of(["#f2bd48", "#4f9fd2", "#efe0c2", "#6cb573", "#e98bb0"], pin)), ...to, 3.3);
        }
        if (!hasBerry) return;
        mould.tube(leaf, [[33, 10, 26], [45, 18, 20], [50, 27, 8], [56, 33, 9]], 1.5, 6);
        mould.within(placed(moved(64, 40, 10), spun(0.6), spun(Math.PI / 2, 1)), () => {
            mould.lathe({ kind: "felt", colour: "#e0584a" }, 0, 0, -8, eased([[0, 0], [9, 0], [10, 6], [5, 17], [0, 21]], [0, 4, 6, 6, 0]), 22);
            for (let blade = 0; blade < 5; blade++) mould.within(spun((blade / 5) * whole), () => mould.ball(leaf, 6, 0, -8, 5.4, 2.6, 1.4));
        });
    });
export const thimble = (): Mould =>
    model("sewing thimble", (mould) => {
        mould.lathe(nickel, 0, 0, 0, eased([[8.4, 0], [10, 0], [10, 2.4], [8.9, 3.4], [7.4, 15], [4.6, 18.4], [0, 19]], [0, 0.6, 0.6, 0.6, 2, 2, 0]), 30);
        for (let dent = 0; dent < 44; dent++) { const [turn, up] = [dent * 2.4, 4.6 + dent * 0.21]; const reach = 8.9 - (up - 3.4) * 0.13; mould.ball({ kind: "metal", colour: "#6f7884" }, Math.cos(turn) * reach, Math.sin(turn) * reach, up, 0.6, 0.6, 0.6); }
    });

const buttonHigh = 8;
export const sewingButton = (design: number, isSewn = false, rounds = 72): Mould =>
    model(`sewing button${design % 4} ${isSewn} ${rounds}`, (mould) => {
        const kind = design % 4;
        const holes = (kind === 1 && !isSewn ? [0, Math.PI] : [0, 1, 2, 3].map((hole) => (hole * Math.PI) / 2)).map((turn): Flat => [Math.cos(turn) * 8.8, Math.sin(turn) * 8.8]);
        const tone = (tint: 1 | 2): Skin => ({ kind: "enamel", colour: "#ffffff", tint });
        const inner = [20, 21, 17, 23][kind];
        mould.slab(tone(kind === 3 ? 2 : 1), [circle(inner, 0, 0, rounds / 1.5), ...holes.map(([x, y]) => circle(4.3, x, y, rounds / 4.5))], 0.6, kind === 2 ? 6.4 : 4.4, 0.8);
        const rim: readonly Flat[] = kind === 1 ? [[inner - 1, 0], [inner - 0.6, 4.4], [25, 7.6], [30, 6.4], [31.8, 3.4], [30, 0]] : kind === 2 ? [[inner - 1, 0], [inner - 0.6, 5.4], [20, 4], [23, 4], [25, 7.4], [30.4, 7.4], [31.8, 3.6], [30, 0]] : [[inner - 1, 0], [inner - 0.6, 5], [24, buttonHigh], [29, buttonHigh], [31.8, 4], [30, 0]];
        mould.lathe(tone(1), 0, 0, 0, eased(rim, rim.map((_, place) => (place && place < rim.length - 1 ? 2.2 : 0)), rounds > 40 ? 4 : 2), rounds);
        if (!isSewn) return;
        const yarn: Skin = { kind: "cotton", colour: "#e6d6b4" };
        for (const [from, to] of [[0, 2], [1, 3]]) mould.tube(yarn, [[holes[from][0], holes[from][1], 2], [holes[from][0] * 0.6, holes[from][1] * 0.6, 7], [holes[to][0] * 0.6, holes[to][1] * 0.6, 7], [holes[to][0], holes[to][1], 2]], 2.6, 7);
        for (let stitch = 0; stitch < 8; stitch++) mould.within(spun(stitch * 0.785), () => mould.tube(yarn, [[24, 0, 7.6], [29, 0, 9.4], [34, 0, 6], [41, 0, 2], [48, 0, 0.6]], 2.9, 8));
    });

const ribbed = (mould: Mould, skin: Skin, [x, y, z]: Vec, wide: number, deep: number, high: number, rows: number): void =>
    mould.within(placed(moved(x, y, z), sized(1, deep / wide, 1)), () => mould.lathe(skin, 0, 0, 0, eased(Array.from({ length: rows * 2 + 1 }, (_, step): Flat => { const rise = (step / rows / 2 - 0.5) * Math.PI; return [Math.max(0, wide * Math.cos(rise) + (step % 2 ? 0.8 : -0.8)) * (step % (rows * 2) ? 1 : 0), high * Math.sin(rise)]; }), 1.4, 2), 40));
const eared = (mould: Mould, fur: Skin): void => { ribbed(mould, fur, [0, 0, 28], 9.4, 5.6, 33, 9); mould.ball({ kind: "cotton", colour: "#dc9a8e" }, 0, 4.6, 29, 5, 2.4, 23); };
export const rabbitEar = (): Mould => model("sewing ear", (mould) => mould.within(placed(moved(0, 0, 7), spun(Math.PI / 2, 0), spun(Math.PI, 1), spun(Math.PI, 2)), () => eared(mould, rabbitFur)));
const rabbitFur: Skin = { kind: "cotton", colour: "#cdbcae" };
export const woolRabbit = (): Mould =>
    model("sewing rabbit", (mould) => {
        const fur = rabbitFur;
        const [pale, red]: Skin[] = ["#e4d2b4", "#cf5148"].map((colour) => ({ kind: "cotton", colour }));
        ribbed(mould, fur, [0, 0, 35], 31, 27, 37, 9);
        ribbed(mould, pale, [0, 11, 32], 20, 18, 26, 7);
        ribbed(mould, fur, [0, 4, 89], 28, 25, 25, 7);
        ribbed(mould, pale, [0, 23, 82], 13, 9, 9, 4);
        mould.within(placed(moved(11, 0, 108), spun(0.2, 1)), () => eared(mould, fur));
        mould.blob({ kind: "cotton", colour: "#eee0c4" }, -12, 0, 113, 6.4, 5, 5, 0.7, 3, 3, 16);
        mould.tube(red, [[-10, 3, 114], [-13, 6, 122], [-19, 5, 124], [-22, 8, 117]], 1.1, 5);
        for (const side of sides) {
            mould.tube(fur, Array.from({ length: 25 }, (_, step): Vec => { const share = step / 24; return [side * (24 + 12 * Math.sin(share * 2.6)), 6 + 20 * share, 56 - 32 * share]; }), (share) => 7.4 + 0.7 * Math.sin(share * 50), 12);
            mould.tube(fur, Array.from({ length: 25 }, (_, step): Vec => [side * (14 + step * 0.42), 12 + step * 1.3, 10]), (share) => 10 + 0.8 * Math.sin(share * 40), 14);
            mould.ball(pale, side * 24.4, 46, 11, 7.6, 3, 8);
        }
        mould.within(placed(moved(0, 3, 64), spun(0.1, 0)), () => mould.tube(red, ringOf(21, 0, 60), (share) => 6 + 0.7 * Math.sin(share * 130), 12));
        mould.tube(red, Array.from({ length: 19 }, (_, step): Vec => [13 + step * 0.4, 25 + Math.sin(step / 6) * 3, 62 - step * 1.6]), (share) => 5.4 + 0.6 * Math.sin(share * 44), 10);
        for (const [x, reach, skin] of [[-11, 5.6, gloss("#4f86ad")], [11, 4.2, gloss("#2b2328")]] as const) mould.within(placed(moved(x, 27, 93), spun(-1.35, 0)), () => { mould.lathe(skin, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 1.6], [reach * 0.6, 2.2], [0, 2]], 0.6), 22); if (x < 0) for (const hole of sides) mould.ball(gloss("#26364a"), hole * 1.7, 0, 1.8, 0.9, 0.9, 0.7); });
        mould.ball(clay("#d5756c"), 0, 32, 85.4, 3.6, 2.4, 2.6);
        for (const side of sides) mould.tube(clay("#5c4438"), [[0, 32.4, 82], [side * 2.6, 32.4, 78.6], [side * 6, 31, 79.6]], 0.75, 5);
    });

const [ginger, stripe, cream]: Skin[] = ["#dc8b45", "#b3602c", "#f1d8b2"].map((colour) => ({ kind: "felt", colour }));
const banded = (bands: readonly number[], widest: number): Lump => where((x, y) => {
    const [turn, far] = [Math.atan2(y - 12, x - 10), Math.hypot(x - 10, y - 12)];
    return (Math.min(...bands.map((band) => Math.abs(turn - band))) - widest * Math.min(1, Math.max(0, (far - 26) / 60))) * far;
});
const nappingCat = (): Mould =>
    model("sewing cat", (mould) => {
        sculpt(mould, ginger, 4.6, [
            ...limb([[-58, -24, 42], [-18, -52, 50], [40, -46, 53], [82, -6, 50], [76, 38, 42]], 47, 45, 14),
            egg(8, 4, 34, 76, 52, 36, 14),
            egg(64, 44, 36, 47, 38, 36, 12),
            ...limb([[74, 80, 14], [34, 92, 12], [12, 90, 11]], 15, 12, 8),
            ...limb([[-62, 44, 20], [-40, 84, 13], [-18, 88, 12]], 17, 13, 8),
            ...limb([[114, 30, 26], [118, 74, 18], [84, 108, 15], [30, 118, 14]], 17, 14.5, 8),
        ], [
            { skin: cream, lumps: [egg(10, 91, 11, 15, 16, 15, 0), egg(-16, 89, 11, 15, 16, 15, 0)] },
            { skin: stripe, lumps: [banded([-2.75, -2.3, -1.85, -1.4, -0.95, -0.5, -0.05], 0.13)] },
            { skin: stripe, lumps: [egg(108, 92, 16, 8, 26, 22, 0, spun(0.8)), egg(70, 113, 15, 7, 24, 22, 0, spun(0.2)), egg(28, 118, 14, 15, 26, 24, 0)] },
        ]);
        mould.within(placed(moved(-76, 48, 52), spun(0.16), spun(0.42, 0), sized(1.24)), () => {
            sculpt(mould, ginger, 3.4, [
                egg(0, 0, 0, 43, 35, 34, 8),
                ...both((side) => [egg(side * 20, 13, -10, 20, 17, 15, 8), bone([side * 25, -5, 20], [side * 33, -7, 46], 13, 3.4, 5)]),
                egg(0, 31, -13, 16, 10, 10, 6),
            ], [
                { skin: cream, lumps: [...both((side) => [egg(side * 9, 38, -14, 13, 14, 11, 2)]), egg(0, 34, -24, 14, 14, 10, 2)] },
                { skin: { kind: "felt", colour: "#e3a08c" }, lumps: both((side) => [egg(side * 31, 3, 33, 6.4, 9, 13, 0)]) },
                { skin: stripe, lumps: [egg(0, 8, 34, 3.6, 28, 20, 0), ...both((side) => [egg(side * 11, 8, 32, 3.2, 24, 16, 0, spun(side * 0.16, 1)), egg(side * 44, 8, -1, 15, 16, 3.2, 0), egg(side * 42, 8, -12, 14, 16, 3, 0)])] },
            ]);
            mould.ball(clay("#d6726a"), 0, 41, -7.6, 5.4, 3, 3.6);
            const line = clay("#5a3322");
            for (const side of sides) {
                mould.tube(line, Array.from({ length: 11 }, (_, step): Vec => { const bend = step / 5 - 1; const [x, z] = [side * (18 + bend * 9.4), 1 + 5 * bend * bend]; return [x, 35.6 * Math.sqrt(1 - (x / 43) ** 2 - (z / 34) ** 2) + 2.4, z]; }), 1.7, 7);
                mould.tube(line, [[0, 42.6, -11], [side * 3, 42.4, -16], [side * 9, 39.6, -16.4]], 1.1, 6);
                for (const up of [-9, -15, -21]) mould.tube(clay("#f3e2c4"), [[side * 15, 38, up], [side * 34, 38, up - (up + 12) * 0.3], [side * 52, 32, up + 1 - (up + 14) * 0.6]], (share) => 0.9 - 0.5 * share, 5);
            }
        });
    });
const nappingTail = (isTip: boolean): Mould =>
    model(`sewing tail ${isTip}`, (mould) => {
        const spots: Vec[] = isTip ? [[0, 0, 13], [-24, -3, 13], [-46, -11, 13], [-60, -24, 12]] : [[0, 0, 14], [-30, 2, 13.4], [-58, 0, 13]];
        const bands = isTip ? [[-2, 14], [-34, 5.4]] : [[-1, 15], [-31, 6], [-60, 15]];
        sculpt(mould, ginger, 3.6, limb(spots, isTip ? 13 : 14.5, isTip ? 8 : 13, 6), [{ skin: stripe, lumps: bands.map(([x, wide]) => egg(x, 0, 13, wide, 26, 24, 0)) }, ...(isTip ? [{ skin: cream, lumps: [egg(-62, -26, 12, 20, 22, 22, 0)] }] : [])]);
    });

export const gildMachine = (print: Print, x: number, y: number): void => {
    const bloom = (atX: number, atY: number, reach: number, petals: number, tone: string) => {
        print.fillStyle = tone;
        for (let petal = 0; petal < petals; petal++) { const turn = (petal / petals) * whole; print.beginPath(); print.ellipse(atX + Math.cos(turn) * reach, atY + Math.sin(turn) * reach, reach * 0.8, reach * 0.52, turn, 0, whole); print.fill(); }
        print.fillStyle = "#f3d489";
        print.beginPath();
        print.arc(atX, atY, reach * 0.5, 0, whole);
        print.fill();
    };
    const sprig = (atX: number, atY: number, long: number, way: number, curl: number) => {
        print.beginPath();
        print.moveTo(atX, atY);
        print.bezierCurveTo(atX + way * long * 0.4, atY - curl, atX + way * long * 0.7, atY + curl, atX + way * long, atY);
        print.stroke();
        print.fillStyle = "#e3b45a";
        for (let leaf = 1; leaf < 6; leaf++) { const share = leaf / 6; print.beginPath(); print.ellipse(atX + way * long * share, atY + (leaf % 2 ? -4.6 : 4.6) + curl * 0.5 * Math.sin(share * whole) * -1, 5, 2, way * (leaf % 2 ? -0.7 : 0.7), 0, whole); print.fill(); }
    };
    Object.assign(print, { strokeStyle: "#e3b45a", lineWidth: 1.7, lineCap: "round" });
    for (const row of [-124, -101]) { print.beginPath(); print.moveTo(x - 82, y + row); print.lineTo(x + 58, y + row); print.stroke(); }
    bloom(x - 12, y - 112, 5.6, 6, "#d9604f");
    for (const way of [-1, 1]) { sprig(x - 12 + way * 11, y - 112, 52, way, 6); bloom(x - 12 + way * 68, y - 112, 3.4, 5, "#e3b45a"); }
    print.beginPath();
    print.roundRect(x - 137, y - 54, 266, 68, 9);
    print.stroke();
    for (const [atX, way] of [[-38, -1], [-16, 1]] as const) sprig(x + atX + 14, y + 2, 46, way, 5);
    bloom(x - 13, y + 2, 5, 6, "#d9604f");
    bloom(x + 108, y - 30, 4.4, 5, "#e3b45a");
};

export const curved = (spots: readonly Flat[], steps = 14): Flat[] => splined(spots.map(([x, y]): Vec => [x, y, 0]), steps).map(([x, y]) => [x, y]);
export const tapeMeasure = (toys: Diorama, print: Print, bends: readonly Flat[]): void => {
    const spots = curved(bends);
    toys.lane({ kind: "cloth", colour: "#e6bf4f" }, spots, [[-11.5, 0], [-11, 1.4], [11, 1.4], [11.5, 0]], 0.4);
    const [endX, endY] = spots[spots.length - 1];
    toys.loose.box(brassy, endX + 3, endY, 0, 9, 25, 3, 1);
    let far = 0;
    for (let place = 1; place < spots.length; place++) {
        const [from, to] = [spots[place - 1], spots[place]];
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const [wayX, wayY] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
        for (let mark = Math.ceil(far / 7); mark * 7 < far + long; mark++) {
            const [x, y, tall] = [from[0] + wayX * (mark * 7 - far), from[1] + wayY * (mark * 7 - far) - 1.4, mark % 10 ? (mark % 5 ? 6 : 10) : 21];
            Object.assign(print, { strokeStyle: mark % 10 ? "#6b4a2a" : "#b8443c", lineWidth: mark % 5 ? 1.2 : 1.8 });
            print.beginPath();
            print.moveTo(x + wayY * -10.4 * -1, y - wayX * 10.4);
            print.lineTo(x + wayY * (10.4 - tall), y - wayX * (10.4 - tall));
            print.stroke();
        }
        far += long;
    }
};

export const patches = ["#b8504a", "#d9a648", "#5f8f8a", "#dcc298", "#7a5a86", "#88a05c", "#c97f54", "#4f6f96", "#d98a94", "#a8654a"];
export const quilt = (toys: Diorama, print: Print, [left, high]: Flat): void => {
    const [turn, size] = [-0.13, 66];
    const at = (across: number, down: number): Flat => [left + (Math.cos(turn) * across - Math.sin(turn) * down) * size, high + (Math.sin(turn) * across + Math.cos(turn) * down) * size];
    const patch = (column: number, row: number, tone: number) => toys.loose.sheet({ kind: "cloth", colour: of(patches, tone) }, 11, 11, (across, down) => {
        const [x, y] = at(column + across, row + down);
        return [x, y, 3 + 8 * Math.sqrt(Math.max(0, Math.sin(across * Math.PI) * Math.sin(down * Math.PI))) + 2.4 * Math.sin(x / 47) * Math.cos(y / 39)];
    });
    for (let row = 0; row < 5; row++) for (let column = 0; column < 6; column++) {
        if (!column && row > 2) continue;
        const tone = column * 3 + row * 4;
        patch(column, row, tone);
        print.save();
        print.translate(...at(column, row));
        print.rotate(turn);
        print.beginPath();
        print.rect(4, row ? -5 : 3, size - 8, size - (row ? 7 : 14));
        print.clip();
        const mark = mixed(of(patches, tone), (column + row) % 2 ? "#f6e6c6" : "#3a2a30", 0.42);
        Object.assign(print, { fillStyle: mark, strokeStyle: mark, lineWidth: 5 });
        const kind = (column + row * 2) % 5;
        if (kind === 0) for (let dot = 0; dot < 25; dot++) { print.beginPath(); print.arc(8 + (dot % 5) * 13 + (Math.floor(dot / 5) % 2) * 6, 3 + Math.floor(dot / 5) * 13, 2.6, 0, whole); print.fill(); }
        else if (kind === 1) for (let line = 0; line < 6; line++) print.fillRect(6 + line * 11, -6, 4, size + 6);
        else if (kind === 2) { print.globalAlpha = 0.5; for (let line = 0; line < 4; line++) { print.fillRect(4 + line * 16, -6, 8, size + 6); print.fillRect(0, -1 + line * 16, size, 8); } }
        else if (kind === 3) for (const [x, y] of [[17, 13], [47, 20], [27, 42], [54, 49]]) for (let petal = 0; petal < 5; petal++) { print.beginPath(); print.arc(x + Math.cos(petal * 1.257) * 4, y + Math.sin(petal * 1.257) * 4, 2.8, 0, whole); print.fill(); }
        print.restore();
    }
    for (const [from, to] of [[[0, 0], [6, 0]], [[0, 0], [0, 3]]] as const) toys.loose.tube({ kind: "cloth", colour: "#8a3f4a" }, Array.from({ length: 30 }, (_, step): Vec => { const [x, y] = at(from[0] + (to[0] - from[0]) * (step / 29), from[1] + (to[1] - from[1]) * (step / 29)); return [x, y, 5 + 2.4 * Math.sin(x / 47) * Math.cos(y / 39)]; }), 5, 8);
};

export const woolBasket = (toys: Diorama, [x, y]: Flat): void => {
    toys.put(basket(4), x, y, { size: 8.2 });
    for (const [aside, down, up, size, variant, tint] of [[-58, -40, 42, 1.7, 0, "#4f86ad"], [22, -54, 46, 1.76, 1, "#6d9a5c"], [80, -10, 40, 1.6, 2, "#d9774f"], [-86, 22, 34, 1.5, 2, "#d3a64a"], [-8, 14, 62, 1.8, 0, "#cf6d92"], [60, 44, 40, 1.5, 1, "#8a72b4"]] as const) toys.put(yarnBall(variant), x + aside, y + down, { size, z: up, tint, turn: variant * 2 + aside });
    for (const [from, to, tone] of [[[x + 8, y + 18, 92], [x + 150, y - 60, 176], "#c08a4c"], [[x - 20, y + 8, 100], [x + 96, y - 96, 190], "#d3a263"]] as readonly (readonly [from: Vec, to: Vec, tone: string])[]) { toys.loose.tube({ kind: "wood", colour: tone }, [from, to], 4.4, 9); toys.loose.ball({ kind: "enamel", colour: "#c4473c" }, ...to, 8.4); }
    const path: readonly Flat[] = [[y + 58, 112], [y + 92, 108], [y + 116, 92], [y + 125, 66], [y + 118, 40], [y + 112, 14], [y + 128, 3], [y + 146, 2]];
    const reaches = path.slice(1).map((spot, place) => Math.hypot(spot[0] - path[place][0], spot[1] - path[place][1]));
    const [columns, rows] = [12, 30];
    for (let row = 0; row < rows; row++) {
        let [place, far] = [0, (row / (rows - 0.99)) * reaches.reduce((sum, reach) => sum + reach, 0)];
        while (far > reaches[place]) far -= reaches[place++];
        const [from, to, share] = [path[place], path[place + 1], far / reaches[place]];
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const [alongY, alongZ] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
        for (let column = 0; column < columns; column++) {
            const wide = 9.6 + 0.5 * Math.sin(row * 0.6);
            const frame: Frame = [1.02, 0, 0, x - 66 + (column - columns / 2) * wide + 3 * Math.sin(row / 4), 0, alongY * 1.12, -alongZ, from[0] + (to[0] - from[0]) * share, 0, alongZ * 1.12, alongY, from[1] + (to[1] - from[1]) * share];
            toys.copy(knitStitch(), frame, of(["#d3a64a", "#d3a64a", "#d3a64a", "#4f8f8a", "#4f8f8a", "#e2cfa6", "#4f8f8a", "#4f8f8a"], row));
        }
    }
    toys.put(yarnBall(1), x + 146, y + 112, { size: 1.02, z: 0, tint: "#4f8f8a" });
    cord(toys.loose, curved([[60, 116], [92, 146], [122, 138], [136, 126]].map(([aside, down]): Flat => [x + aside, y + down]), 9).map(([atX, atY]): Vec => [atX, atY, 2]), 3, { kind: "cotton", colour: "#4f8f8a" });
};

export const spoolRack = (toys: Diorama, [x, y]: Flat): void => {
    toys.loose.box({ kind: "wood", colour: "#b98652" }, x, y, 0, 260, 88, 9, 4);
    const threads = ["#d95f50", "#e0ad48", "#4f86ad", "#7fae6a", "#8a72b4", "#e08fa8", "#4f9a92", "#c97f4a", "#d8c49a", "#a84f62"];
    for (let peg = 0; peg < 10; peg++) {
        const [atX, atY] = [x - 104 + (peg % 5) * 51 + 5 * luck(peg, 1), y - 22 + Math.floor(peg / 5) * 42];
        toys.loose.post({ kind: "wood", colour: "#d9ab72" }, atX, atY, 8, 3.4, 26, 1.4);
        if (peg !== 3 && peg !== 7) toys.put(spool(peg * 2 + (peg > 4 ? 1 : 0)), atX, atY, { size: 1.18, z: 9, tint: of(threads, peg * 3), turn: peg });
    }
};
export const buttonTin = (toys: Diorama, [x, y]: Flat): void => {
    const { loose } = toys;
    loose.within(placed(moved(x, y), sized(1, lean, lean)), () => {
        loose.lathe({ kind: "enamel", colour: "#3f6f96" }, 0, 0, 0, eased([[0, 0], [50, 0], [52, 3], [52, 38], [49, 40], [47, 38], [47, 20], [0, 20]], [0, 2, 2, 1.4, 1, 1, 0, 0]), 72);
        for (const z of [9, 31]) loose.lathe(brassy, 0, 0, z, eased([[51.6, 0], [53, 1.6], [51.6, 3.2]], 0.8), 72);
    });
    for (let each = 0; each < 46; each++) {
        const [turn, far] = [each * 2.4, 39 * Math.sqrt((each + 0.5) / 46)];
        toys.copy(sewingButton(each, false, 27), placed(moved(x + Math.cos(turn) * far, y + Math.sin(turn) * far * lean, 24 + 9 * (1 - (far / 40) ** 2) + (each % 3)), sized(0.26 + 0.07 * luck(each, 1)), sized(1, lean, lean), spun(luck(each, 2) - 0.5, 0), spun(luck(each, 3) - 0.5, 1)), of([...patches, "#e9dcc0", "#3f4a5c"], each * 5), of(patches, each * 3));
    }
    loose.within(placed(moved(x + 58, y - 48, 27), sized(1, lean, lean), spun(0.5), spun(-0.95, 0)), () => { loose.lathe({ kind: "enamel", colour: "#4a7ba3" }, 0, 0, -5, eased([[0, 0], [54, 0], [55, 2], [55, 9], [52, 11], [0, 11]], [0, 1, 1, 2, 2, 0]), 72); loose.lathe(brassy, 0, 0, 5.4, eased([[34, 0], [36, 1.6], [34, 2.4]], 0.6), 60); });
};
export const doily = (toys: Diorama, print: Print, [x, y]: Flat): void => {
    toys.loose.slab({ kind: "cloth", colour: "#a8505c" }, [Array.from({ length: 144 }, (_, step): Flat => { const turn = (step / 144) * whole; const reach = 104 + 7 * Math.abs(Math.sin(turn * 9)); return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.86]; })], 0, 2.4, 1);
    Object.assign(print, { strokeStyle: "#e2b7a4", lineWidth: 2.4 });
    print.setLineDash([7, 6]);
    print.beginPath();
    print.ellipse(x, y - 2, 98, 84, 0, 0, whole);
    print.stroke();
    print.setLineDash([]);
};
export const drawNap = (context: Paint, x: number, y: number, now: number): void => {
    const breath = 1 + 0.013 * Math.sin(now / 900);
    context.save();
    context.translate(x, y + 70);
    context.scale(breath, breath);
    drawToy(context, "sewing cat", 0, -70, [350, 280], (toys) => toys.put(nappingCat(), 0, 0, { z: 0 }), { steady: true });
    context.restore();
    context.save();
    context.translate(x + 30, y + 118 * lean);
    for (const [isTip, turn, reach] of [[false, 0.1 * Math.sin(now / 1100), 0], [true, 0.3 * Math.sin(now / 1100 - 0.9) + 0.1 * Math.sin(now / 470), -58]] as const) {
        context.translate(reach, 0);
        context.rotate(turn);
        drawToy(context, `sewing tail ${isTip}`, 0, 0, [190, 90], (toys) => toys.put(nappingTail(isTip), 0, 0, { z: 0 }), { steady: true });
    }
    context.restore();
};

const [ways, long] = [6, 1330];
const yarns = [["#d8c49c", "#f6e9cb"], ["#6ea4c6", "#c4e4f2"], ["#e4404f", "#ff9fa6"], ["#cf4d8e", "#ffb6d6"], ["#25a078", "#8fe3c0"]] as const;
const cordTo = (way: number): Mould =>
    model(`sewing cord ${way}`, (mould) => {
        for (let strand = 0; strand < 3; strand++) mould.tube({ kind: "cotton", colour: "#ffffff", tint: strand ? 1 : 2 }, Array.from({ length: long / 3.5 + 1 }, (_, step): Vec => { const [x, turn] = [step * 3.5 - long / 2, (step * 3.5) / 5.4 + (strand / 3) * whole]; return [x, Math.cos(turn) * 3.2, 5 + Math.sin(turn) * 3.2]; }), strand ? 3.7 : 3.4, 7);
        const [across, down] = [Math.cos((way / ways) * Math.PI), Math.sin((way / ways) * Math.PI)];
        const bytes = new Int8Array(mould.floats.buffer);
        for (let at = 12; at < mould.corners * 24; at += 24) [bytes[at], bytes[at + 1]] = [bytes[at] * across - bytes[at + 1] * down, bytes[at] * down + bytes[at + 1] * across];
    });
const cordKey = (yarn: number, way: number) => `sewing cord ${yarn} ${way}`;
const cords = yarns.flatMap(([tint, other], yarn) => Array.from({ length: ways }, (_, way): Wanted => ({ key: cordKey(yarn, way), box: [long, 18, 3], floats: true, build: (toys) => toys.copy(cordTo(way), sized(1, lean, lean), tint, other) })));
export const drawCord = (context: Paint, from: Flat, to: Flat, yarn: number): boolean => {
    let turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
    let way = Math.round((turn / Math.PI) * ways);
    let start = from;
    if (way < 0 || way >= ways) [turn, way, start] = [turn - Math.sign(way + 0.5) * Math.PI, way < 0 ? way + ways : way - ways, to];
    const key = cordKey(yarn, way);
    let still = stillOf(context, key);
    if (!still || !isKept(still)) {
        if (!keepToys(context, cords, 1, true)) return false;
        still = stillOf(context, key);
        if (!still) return true;
    }
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    context.save();
    context.lineCap = "round";
    for (const [wide, dark] of [[15, 0.1], [9, 0.16]] as const) { context.strokeStyle = alpha(colours.chrome, dark); context.lineWidth = wide; context.beginPath(); context.moveTo(from[0] + 4, from[1] + 6); context.lineTo(to[0] + 4, to[1] + 6); context.stroke(); }
    context.translate(...start);
    context.rotate(turn);
    context.drawImage(still.sheet, still.left + 2, still.top, (still.wide * far) / long, still.tall, 0, -9, far, 18);
    context.restore();
    return true;
};
