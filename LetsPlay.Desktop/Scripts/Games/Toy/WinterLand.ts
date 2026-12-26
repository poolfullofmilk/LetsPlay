import type { Point, Random } from "../Contract.ts";
import { clamp, mix } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between } from "../Random.ts";
import { arrow } from "./DesertLand.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, closed, curbDown, dashes, drop, layBorder, layGround, layRing, markSpot, of, soft } from "./GolfCourse.ts";
import { curve, lampPost, model, pine, rock, skirt } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { brass, formed, graded, ink, iron, layWater, luck, plank, timber, whole } from "./Props.ts";

const snow: Skin = { kind: "cotton", colour: "#edf2f7" };
const shaded: Skin = { kind: "cotton", colour: "#cfdceb" };
const ruby: Skin = { kind: "enamel", colour: "#cf3b41" };
const firs = ["#3f7d5a", "#4f8a5c", "#357064", "#5b9467"] as const;
const wools = ["#d2453f", "#3f7fb3", "#e3a63a", "#4b9467", "#8a68b8"] as const;
const bulbs = ["#ff6a55", "#ffd35a", "#6fd17c", "#63b5f2", "#f08ad0"] as const;
const granites = ["#8f98a3", "#a3a9b0", "#7f8a97"] as const;

const capped = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number): void => mould.blob(snow, x, y, z, wide, deep, high, 0.2, seed, 1.7, 26);
const icicle = (mould: Mould, x: number, y: number, z: number, long: number, thick: number): void => mould.tube({ kind: "glass", colour: "#cfe6f2" }, [[x, y, z], [x, y, z - long * 0.5], [x, y, z - long]], (share) => thick * (1 - share * 0.86), 7);
const bobble = (mould: Mould, x: number, y: number, z: number, reach: number): void => {
    mould.lathe({ kind: "felt", colour: "#3f7fb3" }, x, y, z, eased([[0, 0], [reach, 0], [reach * 0.86, reach * 0.8], [reach * 0.4, reach * 1.35], [0, reach * 1.45]], [0, 1, 4, 3, 0], 4), 26);
    mould.lathe({ kind: "felt", colour: "#f1ece2" }, x, y, z - 1, eased([[reach - 1, 0], [reach + 1.6, 0], [reach + 1.6, reach * 0.36], [reach - 1, reach * 0.4]], 1.4), 26);
    mould.blob({ kind: "cotton", colour: "#f4f0e8" }, x, y, z + reach * 1.56, reach * 0.36, reach * 0.36, reach * 0.34, 0.3, 2, 2.4, 14);
};
const scarfed = (mould: Mould, z: number, reach: number, tone: string, side: number): void => {
    const wool: Skin = { kind: "felt", colour: tone };
    mould.tube(wool, Array.from({ length: 21 }, (_, step): Vec => [Math.cos((step / 20) * whole) * reach, Math.sin((step / 20) * whole) * reach * 0.96, z]), 3.2, 9);
    mould.tube(wool, curve([side * reach * 0.5, reach * 0.86, z], [side * reach * 0.62, reach * 1.25, z - 6], [side * reach * 0.72, reach * 1.2, z - 17], 7), (share) => 3 + share * 0.8, 8);
};

export const snowMan = (variant: number): Mould =>
    model(`winterMan${variant % 4}`, (mould) => {
        const kind = variant % 4;
        for (const [z, reach, seed] of [[11, 19, 1], [33, 14.4, 2], [52, 10.6, 3]]) mould.blob(snow, 0, 0, z, reach, reach * 0.98, reach * 0.92, 0.05, seed + kind, 1.4, 34);
        capped(mould, 0, 3, 0, 27, 22, 5, kind);
        for (const side of [-1, 1]) {
            mould.ball(ink, side * 3.6, 9.4, 55, 1.6, 1.1, 1.8);
            const lift = kind === 2 && side > 0 ? 26 : 11 - 5 * luck(kind, side + 4);
            mould.tube(timber, curve([side * 12, 0, 36], [side * 21, 1, 38], [side * 29, 1, 34 + lift], 6), (share) => 1.7 - share * 0.6, 6);
            for (const finger of [-1, 1]) mould.tube(timber, [[side * 27, 1, 32 + lift * 0.86], [side * 32, 1 + finger * 2, 35 + lift + finger * 2.6]], 0.8, 5);
        }
        mould.within(placed(moved(0, 9.6, 51.6), spun(-Math.PI / 2, 0)), () => mould.lathe({ kind: "clay", colour: "#ec8a34" }, 0, 0, 0, eased([[2.6, 0], [2.2, 3], [0, 13]], 0.5), 12));
        for (let dot = 0; dot < 5; dot++) mould.ball(ink, (dot - 2) * 2.1, 9.6 - Math.abs(dot - 2) * 0.4, 47.6 + Math.abs(dot - 2) * 0.8, 0.75);
        for (const z of [28, 35]) mould.ball(ink, 0, z === 28 ? 14 : 13.8, z, 1.6, 1.1, 1.6);
        scarfed(mould, 43.4, 10.6, of(wools, kind + 1), kind % 2 ? 1 : -1);
        if (kind === 0) {
            mould.lathe(ink, 0, 0, 59, eased([[0, 0], [15, 0], [15, 2], [9.4, 2.6], [9.8, 18], [0, 18.4]], [0, 1, 1, 1, 1.4, 0]), 30);
            mould.lathe({ kind: "felt", colour: "#cf3b41" }, 0, 0, 61.4, eased([[9.4, 0], [10.4, 0], [10.4, 4.6], [9.4, 4.6]], 0.5), 30);
            capped(mould, 1, 0, 77.6, 8, 8, 2.4, 2);
        } else if (kind === 1) {
            mould.within(placed(moved(0, 0, 60), spun(0.14, 1)), () => bobble(mould, 0, 0, 0, 10));
            mould.tube(timber, [[31, 4, -2], [33, 1, 58]], 1.6, 7);
            for (let twig = 0; twig < 9; twig++) mould.tube({ kind: "wood", colour: "#c79a55" }, [[33, 1, 58], [33 + (twig - 4) * 2, 1 + ((twig * 5) % 7) - 3, 78 + (twig % 3) * 2]], 1, 5);
        } else if (kind === 2) mould.within(placed(moved(0, 0, 60), spun(-0.2, 1)), () => {
            mould.lathe({ kind: "metal", colour: "#aeb6bd" }, 0, 0, 0, eased([[12.4, 0], [12.8, 1.4], [9, 17], [0, 17.4]], [0.6, 0.6, 1.4, 0]), 28);
            mould.tube(iron, Array.from({ length: 9 }, (_, step): Vec => [Math.cos((step / 8) * Math.PI) * 11.4, 6 * Math.sin((step / 8) * Math.PI), 3 - 4 * Math.sin((step / 8) * Math.PI)]), 0.8, 5);
        });
        else {
            mould.tube({ kind: "felt", colour: "#8a68b8" }, Array.from({ length: 11 }, (_, step): Vec => [Math.cos((step / 10) * Math.PI) * 11, 0, 53 + Math.sin((step / 10) * Math.PI) * 11]), 1.3, 7);
            for (const side of [-1, 1]) mould.ball({ kind: "felt", colour: "#8a68b8" }, side * 11, 0, 53, 4, 5, 5);
            mould.tube(timber, [[-31, 7, -1], [-24, 1, 38]], 1.4, 7);
            mould.box({ kind: "wood", colour: "#b98652" }, -31.6, 8, -2, 14, 6, 13, 2.4);
        }
    });

export const penguin = (variant: number): Mould =>
    model(`winterPenguin${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const [coal, belly, beak]: Skin[] = [{ kind: "enamel", colour: "#33404f" }, { kind: "clay", colour: "#f1ede4" }, { kind: "enamel", colour: "#efa03a" }];
        const body = () => {
            mould.blob(coal, 0, 0, 18, 13.4, 12.4, 18.4, 0.04, 1, 1.2, 30);
            mould.ball(belly, 0, 3.6, 16.4, 10.4, 10, 14.6);
            mould.ball(coal, 0, 0, 38, 9.6, 9, 9);
            for (const side of [-1, 1]) {
                mould.ball(belly, side * 3.4, 4.8, 38, 4.4, 4.8, 5);
                mould.ball(ink, side * 3.4, 9.2, 39, 1.4, 1, 1.7);
                mould.within(placed(moved(side * 12.4, 0, 26), spun(side * (kind === 1 ? -1.9 : -0.36), 1)), () => mould.ball(coal, 0, 0, -8, 2.8, 6, 11));
                mould.ball(beak, side * 5, 7, 0.6, 5.4, 7, 2);
            }
            mould.within(placed(moved(0, 8.6, 36), spun(-Math.PI / 2, 0)), () => mould.lathe(beak, 0, 0, 0, eased([[3, 0], [2.4, 3], [0, 7.6]], 0.8), 12));
        };
        if (kind === 3) mould.within(placed(moved(0, 0, 12), spun(1.2, 0), spun(0.2, 1), moved(0, 0, -18)), body);
        else body();
        if (kind === 0) scarfed(mould, 29, 10.4, "#d2453f", 1);
        if (kind === 1) bobble(mould, 0, -0.6, 44, 8);
        if (kind === 2) {
            mould.tube({ kind: "felt", colour: "#e3a63a" }, Array.from({ length: 11 }, (_, step): Vec => [Math.cos((step / 10) * Math.PI) * 10, 0, 39 + Math.sin((step / 10) * Math.PI) * 9.6]), 1.2, 7);
            for (const side of [-1, 1]) mould.ball({ kind: "felt", colour: "#e3a63a" }, side * 10, 0, 38, 3, 4, 4);
        }
    });

export const cabin = (isWreathed = true): Mould =>
    model(`winterCabin ${isWreathed}`, (mould) => {
        const [half, front, high, peak, over] = [66, 44, 54, 70, 17];
        const top = high + peak;
        const fall = (peak + 4) / (half + 8);
        const [tilt, long] = [Math.atan(fall), Math.hypot(half + over, (half + over) * fall)];
        const bark = (row: number): Skin => ({ kind: "wood", colour: ["#a8703f", "#94603a", "#b57d4a"][row % 3] });
        const [cream, dark]: Skin[] = [{ kind: "painted", colour: "#efe6d6" }, { kind: "wood", colour: "#7c5033" }];
        const ahead = (x: number, y: number, z: number, shape: () => void) => mould.within(placed(moved(x, y, z), spun(Math.PI / 2, 0)), shape);
        const logEnd = (x: number, y: number, z: number, reach: number) => ahead(x, y, z, () => {
            mould.lathe({ kind: "clay", colour: "#dcb27c" }, 0, 0, -1, eased([[0, 0], [reach, 0], [reach * 0.94, 1.4], [0, 1.6]], 0.5), 14);
            mould.lathe({ kind: "clay", colour: "#c0935c" }, 0, 0, 0.2, eased([[reach * 0.42, 0], [reach * 0.56, 0], [reach * 0.56, 1], [reach * 0.42, 1]], 0.2), 12);
        });
        mould.blob(shaded, 4, 14, -4, 120, 76, 9, 0.16, 3, 1.7, 64);
        mould.box({ kind: "stone", colour: "#8c8a8a" }, 0, 0, 0, half * 2 + 6, front * 2 + 6, 11, 3);
        mould.box(dark, 0, 0, 8, half * 2 - 4, front * 2 - 6, high, 2);
        mould.within(placed(moved(0, front - 4, 0), spun(-Math.PI / 2, 0)), () => mould.slab(dark, [[[-half, -high + 4], [half, -high + 4], [0, -top]]], -front * 2 + 10, front * 2 - 10, 1));
        for (let row = 0; row < 12; row++) {
            const z = 15 + row * 9;
            const reach = z < high ? half + 9 : (top - z) / fall - 3;
            if (reach < 8) break;
            mould.tube(bark(row), [[-reach, front - 3, z], [0, front - 3, z], [reach, front - 3, z]], 5.1, 12);
            if (z < high) for (const side of [-1, 1]) {
                mould.tube({ ...bark(row + 1), along: 1 }, [[side * half, -front, z + 4.4], [side * half, 0, z + 4.4], [side * half, front + 6, z + 4.4]], 5.1, 12);
                logEnd(side * half, front + 7, z + 4.4, 4.4);
            }
        }
        for (const side of [-1, 1]) mould.within(placed(moved(0, 0, top + 4), sized(side, 1, 1), spun(tilt, 1)), () => {
            for (let board = 0; board < 7; board++) mould.box({ kind: "wood", colour: ["#80553a", "#906242", "#754c33"][board % 3], along: 0 }, long / 2, (board - 3) * 14, -5, long + (board % 3) * 2, 13.6, 5, 1.2);
            mould.box({ kind: "wood", colour: "#9c6840" }, long / 2 + 1, front + 7, -10, long + 5, 5, 11, 1.8);
        });
        formed(mould, "cotton", 44, 72, (across, down) => {
            const [aside, x] = [Math.abs(across * 2 - 1), (down * 2 - 1) * (half + over + 6)];
            const edge = ((1 - aside ** 9) * (1 - Math.abs(down * 2 - 1) ** 15)) ** 0.6;
            return [x, (across - 0.5) * (front * 2 + 21) + 5 * lumps(down * 13, 1.5, 7) * aside ** 6 * Math.sign(across - 0.5), top + 7 - fall * (Math.hypot(x, 12) - 12) + (17 + 9 * lumps(across * 6, down * 8, 6)) * edge - 6 * (1 - edge)];
        }, (across, down) => {
            const tone = 0.91 + 0.07 * lumps(across * 6, down * 8, 2) - 0.04 * Math.abs(down * 2 - 1);
            return [tone - 0.035, tone, Math.min(1, tone + 0.035)];
        }, false);
        for (let drip = 0; drip < 19; drip++) {
            const x = (drip - 9) * 8.6 + 3 * luck(drip, 8);
            if (Math.abs(x) > 9 && luck(drip, 5) > 0.3) icicle(mould, x, front + 9, top + 5 - Math.abs(x) * fall, 6 + 10 * luck(drip, 2), 1.9);
        }
        ahead(0, front + 2, high + 16, () => {
            mould.lathe(cream, 0, 0, 0, eased([[0, 0], [14, 0], [14, 3], [10.6, 4], [0, 4]], [0, 1, 1.2, 0.6, 0]), 32);
            mould.lathe({ kind: "glow", colour: "#ffd07a", glow: 0.5 }, 0, 0, 2.6, eased([[0, 0], [10.6, 0], [10.6, 2], [0, 2]], 0.4), 32);
            for (const turn of [0, Math.PI / 2]) mould.within(spun(turn), () => mould.box(cream, 0, 0, 3, 21, 2, 2.6, 0.7));
        });
        const windowAt = (x: number) => {
            mould.box(cream, x, front + 3, 20, 27, 4, 27, 1.6);
            mould.box({ kind: "glow", colour: "#ffd07a", glow: 0.5 }, x, front + 4.4, 23, 21, 3, 21, 1.2);
            for (const [wideBar, highBar] of [[2, 21], [21, 2]]) mould.box(cream, x, front + 5.4, highBar === 2 ? 32.5 : 23, wideBar, 3, highBar, 0.7);
            for (const side of [-1, 1]) if (Math.abs(x + side * 18) < half - 2 && Math.abs(x + side * 18) > 22) mould.box({ kind: "painted", colour: "#3f8060" }, x + side * 18, front + 4, 20, 8.6, 3.4, 27, 1.2);
            capped(mould, x, front + 7, 19.4, 16, 5, 4, x);
        };
        windowAt(-39);
        windowAt(39);
        mould.box(cream, 0, front + 3, 8, 34, 4, 45, 1.6);
        mould.box({ kind: "painted", colour: "#c23d3c" }, 0, front + 4.4, 8, 27, 3.4, 41, 1.2);
        for (const x of [-7, 0, 7]) mould.box({ kind: "painted", colour: "#a33130" }, x, front + 6, 10, 1, 1.2, 37, 0.4);
        mould.ball(brass, 9.4, front + 7.4, 25, 2);
        if (isWreathed) ahead(0, front + 7.4, 36, () => {
            for (let leaf = 0; leaf < 20; leaf++) mould.within(placed(spun((leaf / 20) * whole), moved(7.6, 0), spun(0.5)), () => mould.ball({ kind: "foliage", colour: leaf % 2 ? "#3f7d5a" : "#5b9467" }, 0, 0, 0, 2, 4.4, 1.8));
            for (let berry = 0; berry < 6; berry++) mould.ball(ruby, Math.cos(berry * 1.05) * 7.6, Math.sin(berry * 1.05) * 7.6, 2, 1.3);
            for (const side of [-1, 1]) mould.ball(ruby, side * 3.4, -7.4, 2, 3.2, 2.2, 1.2);
        });
        for (const [y, z, across] of [[front + 13, 5, 46], [front + 22, 1, 56]]) mould.box(plank, 0, y, z, across, 13, 5, 1.4);
        for (const x of [-21, 21]) {
            mould.box(ink, x, front + 6, 44, 3, 6, 2, 0.6);
            mould.box(ink, x, front + 9, 41, 7, 7, 2, 0.8);
            mould.box({ kind: "glow", colour: "#ffd98c", glow: 0.7 }, x, front + 9, 31, 5.6, 5.6, 10, 1.4);
        }
        const [shed, eave] = [-half - 34, 44];
        for (const x of [shed - 24, shed + 26]) mould.post({ kind: "wood", colour: "#8b5b38" }, x, front - 12, 0, 3, eave - (x < shed ? 13 : 0), 0.8);
        mould.box(dark, shed, -18, 0, 52, 36, 30, 1.4);
        for (let log = 0; log < 17; log++) {
            const [row, column] = log < 7 ? [0, log] : log < 13 ? [1, log - 6.5] : [2, log - 12];
            const [x, z] = [shed - 21 + column * 7.2, 4.4 + row * 6.6];
            mould.tube({ ...timber, along: 1 }, [[x, -4, z], [x, 8, z], [x, front - 16, z]], 3.6, 10);
            logEnd(x, front - 15, z, 3.2);
        }
        mould.within(placed(moved(shed + 34, 0, eave + 4), sized(-1, 1, 1), spun(0.34, 1)), () => {
            mould.box({ kind: "wood", colour: "#80553a", along: 0 }, 34, 4, -4, 74, 70, 5, 1.4);
            mould.blob(snow, 34, 4, 3, 41, 39, 9, 0.12, 5, 1.5, 38);
        });
        for (const [x, lean] of [[half + 15, 0.12], [half + 24, 0.2]] as const) mould.within(placed(moved(x, front + 2, 0), spun(lean, 1), spun(0.12, 0)), () => {
            mould.box({ kind: "enamel", colour: "#e3a63a" }, 0, 0, 0, 5.4, 2, 70, 0.9);
            mould.tube({ kind: "enamel", colour: "#e3a63a" }, [[0, 0, 68], [0, 1, 74], [0, 4, 78]], 2.4, 7);
            mould.box(ink, 0, 1.4, 30, 6, 3, 9, 1);
        });
        const [chimneyX, chimneyY] = [35, -10];
        mould.box({ kind: "stone", colour: "#8f98a3" }, chimneyX, chimneyY, high + 20, 27, 24, peak + 14, 2.4);
        for (let row = 0; row < 7; row++) for (let column = 0; column < 3; column++) mould.blob({ kind: "stone", colour: of(["#a3a9b0", "#8c96a1", "#b3aca4", "#97938f"], row * 2 + column) }, chimneyX + (column - 1) * 9 + (row % 2 ? 2.4 : -1.6), chimneyY + 11.6, high + 36 + row * 7.6, 5.4, 3.2, 4.2, 0.24, row * 3 + column, 1.4, 12);
        mould.box({ kind: "stone", colour: "#7f8a97" }, chimneyX, chimneyY, top + 30, 33, 30, 6, 2);
        for (const side of [-1, 1]) capped(mould, chimneyX + side * 11, chimneyY + 1, top + 37, 7, 13, 4.4, side);
        mould.box(ink, chimneyX, chimneyY, top + 34, 13, 13, 3, 1);
    });
const cabinFoot = 78;
const cabinScale = 1.12;
export const chimneyTop = (mark: Course["mark"]): Point => markSpot(mark, cabinFoot, cabinScale, [35, -10, 164], -drop);
const bauble = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const [side, z] = [x > 960 ? 1 : -1, -drop];
    toys.swell(x, y + 26, 150, 84, [[0, z + 4, snow], [0.55, z + 9, snow], [0.8, z + 7, snow], [1, z - 2, snow]], 0.14);
    const one = (skin: Skin, band: Skin, reach: number, dots: string) => {
        loose.ball(skin, 0, 0, 0, reach);
        const shape = (from: number, to: number, tone: Skin) => loose.lathe(tone, 0, 0, 0, Array.from({ length: 9 }, (_, step): readonly [number, number, number, number] => {
            const turn = mix(from, to, step / 8);
            return [Math.cos(turn) * (reach + 0.5), Math.sin(turn) * (reach + 0.5), Math.cos(turn), Math.sin(turn)];
        }), 72);
        shape(-0.2, 0.2, band);
        for (const [from, to] of [[-0.33, -0.27], [0.27, 0.33], [0.72, 0.76]]) shape(from, to, brass);
        for (let star = 0; star < 12; star++) {
            const turn = (star / 12) * whole;
            loose.within(placed(spun(turn), spun(-0.02, 1), moved(reach + 0.4, 0, 0), spun(Math.PI / 2, 1)), () => {
                for (let ray = 0; ray < 3; ray++) loose.within(spun((ray / 3) * Math.PI), () => loose.box({ kind: "enamel", colour: dots }, 0, 0, 0, reach * 0.24, reach * 0.034, 1.4, 0.5));
                loose.ball({ kind: "enamel", colour: dots }, 0, 0, 1, reach * 0.04, reach * 0.04, 1.2);
            });
            for (const up of [0.5, 0.98]) loose.within(placed(spun(turn + (up > 0.6 ? 0.26 : 0)), spun(-up, 1), moved(reach, 0, 0)), () => loose.ball({ kind: "enamel", colour: dots }, 0, 0, 0, 1.2, reach * (up > 0.6 ? 0.026 : 0.04), reach * (up > 0.6 ? 0.026 : 0.04)));
        }
        loose.lathe(brass, 0, 0, reach - 5, eased([[0, 0], [reach * 0.25, 0], [reach * 0.27, 4], [reach * 0.25, reach * 0.2], [reach * 0.14, reach * 0.26], [0, reach * 0.27]], [0, 1, 1, 2, 2, 0]), 36);
        for (let notch = 0; notch < 14; notch++) loose.ball(brass, Math.cos((notch / 14) * whole) * reach * 0.265, Math.sin((notch / 14) * whole) * reach * 0.265, reach - 4, reach * 0.045);
        loose.tube(brass, Array.from({ length: 17 }, (_, step): Vec => [Math.cos((step / 16) * whole) * reach * 0.12, 0, reach * 1.36 + Math.sin((step / 16) * whole) * reach * 0.13]), reach * 0.03, 9);
    };
    loose.within(placed(moved(x + side * 34, y - 4, z + 62), sized(1, 0.86, 0.9), spun(-side * 0.72, 1), spun(0.62, 0), spun(0.4)), () => one(ruby, { kind: "enamel", colour: "#f3ead8" }, 82, "#f6efe0"));
    loose.within(placed(moved(x - side * 74, y + 50, z + 28), sized(1, 0.86, 0.9), spun(side * 0.9, 1), spun(0.4, 0)), () => one({ kind: "enamel", colour: "#2f7f9c" }, { kind: "enamel", colour: "#d8e8ec" }, 37, "#e8c868"));
    for (const [fromX, fromY, turn, long] of [[x - side * 38, y - 58, side > 0 ? 3.5 : -0.4, 96], [x - side * 42, y - 48, side > 0 ? 2.9 : 0.2, 84]]) {
        const at = (share: number): Vec => [fromX + Math.cos(turn) * long * share, fromY + Math.sin(turn) * long * share * 0.8, z + 20 - share * 8];
        loose.tube(timber, [at(-0.2), at(0.4), at(0.92)], (share) => 3.4 - share * 1.8, 8);
        for (let needle = 0; needle < 58; needle++) {
            const share = needle / 58;
            const [spot, way] = [at(share), turn + (needle % 2 ? 0.8 : -0.8) * (1 - share * 0.3) + 0.4 * (luck(needle, 4) - 0.5)];
            loose.tube({ kind: "foliage", colour: of(firs, needle) }, [spot, [spot[0] + Math.cos(way) * 21, spot[1] + Math.sin(way) * 16, spot[2] + 5 + 9 * luck(needle, 2)]], (along) => 2.1 - along * 1.3, 5);
        }
    }
    for (const [dx, dy, dz, reach] of [[-84, -52, 30, 30], [-116, -30, 22, 22]]) loose.blob(snow, x + side * dx * 0.9, y + dy, z + dz - 8, reach, reach * 0.6, 7, 0.24, dx, 1.8, 24);
};

export const igloo = (): Mould =>
    model("winterIgloo", (mould) => {
        mould.blob(snow, 0, 6, -2, 62, 48, 8, 0.12, 5, 1.6, 50);
        const reach = 44;
        mould.ball(shaded, 0, 0, 0, reach - 2.4, reach - 2.4, reach - 3);
        for (let row = 0; row < 6; row++) {
            const [low, top] = [(row / 6) * 1.42, ((row + 1) / 6) * 1.42];
            const middle = (low + top) / 2;
            const count = Math.max(4, Math.round((Math.cos(middle) * reach * whole) / 19));
            for (let block = 0; block < count; block++) {
                const turn = ((block + (row % 2) * 0.5) / count) * whole;
                if (row < 2 && Math.abs(turn - Math.PI / 2) < 0.34) continue;
                mould.within(placed(spun(turn), spun(-middle, 1), moved(reach - 3.4, 0, 0)), () => mould.box({ kind: "cotton", colour: ["#eaf1f7", "#dfe9f3", "#f2f6fa"][(block * 2 + row) % 3] }, 0, 0, -((top - low) * reach) / 2 + 0.6, 7, (Math.cos(middle) * reach * whole) / count - 1.6, (top - low) * reach - 1.3, 2.4));
            }
        }
        mould.ball(snow, 0, 0, reach - 3, 11, 11, 5);
        for (let arch = 0; arch < 2; arch++) for (let block = 0; block < 7; block++) {
            const turn = (block / 6) * Math.PI;
            mould.within(placed(moved(0, 38 + arch * 11, 6), spun(-turn + Math.PI / 2, 1), moved(0, 0, 17)), () => mould.box({ kind: "cotton", colour: (block + arch) % 2 ? "#e4edf5" : "#f2f6fa" }, 0, 0, -3, 9.6, 10.6, 8, 2.2));
        }
        mould.within(placed(moved(0, 53, 0), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "clay", colour: "#3d5570" }, [Array.from({ length: 15 }, (_, step): Flat => [Math.cos((step / 14) * Math.PI) * 14, Math.sin((step / 14) * Math.PI) * 20])], 0, 12, 1));
        mould.tube(timber, [[27, -14, 30], [30, -16, 74]], 1.5, 7);
        mould.sheet({ kind: "cloth", colour: "#cf3b41" }, 9, 5, (across, down) => [30 + across * 24, -16 + 2 * Math.sin(across * 5), 73 - down * 14 * (1 - across * 0.86) - across * 5]);
    });

export const partyFir = (): Mould =>
    model("winterFir", (mould) => {
        mould.post({ kind: "wood", colour: "#7b5236" }, 0, 0, -2, 7, 20, 1, 5);
        for (let tier = 0; tier < 6; tier++) {
            const share = tier / 5;
            const [low, reach] = [12 + share * 66, mix(43, 12, share ** 0.9)];
            skirt(mould, { kind: "foliage", colour: tier % 2 ? "#3f7d5a" : "#4b8a62" }, low, low + 34 - share * 6, reach, 2, 14 - tier, tier * 3 + 1);
            for (let light = 0; light < 9 - tier; light++) {
                const turn = (light / (9 - tier)) * whole + tier * 0.7;
                mould.ball({ kind: "glow", colour: of(bulbs, light + tier * 2), glow: 0.5 }, Math.cos(turn) * reach * 0.92, Math.sin(turn) * reach * 0.92, low + 1, 3.4);
            }
        }
        mould.tube(brass, Array.from({ length: 90 }, (_, step): Vec => {
            const share = step / 89;
            const reach = mix(39, 8, share ** 0.92);
            return [Math.cos(share * whole * 4.4) * reach, Math.sin(share * whole * 4.4) * reach, 21 + share * 72 + 1.6 * Math.sin(step * 0.9)];
        }), 1.5, 6);
        for (let ball = 0; ball < 15; ball++) {
            const share = (ball + 0.5) / 15;
            mould.ball({ kind: "enamel", colour: of(["#cf3b41", "#e3b04a", "#3f7fb3"], ball) }, Math.cos(ball * 2.4) * mix(37, 9, share), Math.sin(ball * 2.4) * mix(37, 9, share), 18 + share * 70, 4.4);
        }
        mould.within(placed(moved(0, 0, 112), spun(0.4 - Math.PI / 2, 0)), () => mould.slab({ kind: "glow", colour: "#ffd45e", glow: 0.36 }, [Array.from({ length: 10 }, (_, point): Flat => { const turn = (point / 10) * whole - Math.PI / 2; const reach = point % 2 ? 6 : 14; return [Math.cos(turn) * reach, Math.sin(turn) * reach]; })], -2.6, 5.2, 2));
        for (const [x, y, size, tone, band] of [[-34, 24, 19, 0, 2], [-12, 35, 14, 1, 0], [14, 36, 17, 3, 0], [36, 20, 14, 4, 2]]) gift(mould, x, y, 0, size, size * 0.8, of(wools, tone), of(wools, band));
        capped(mould, 0, 8, -2, 58, 44, 6, 9);
    });
const gift = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, tone: string, band: string): void => {
    mould.within(placed(moved(x, y, z), spun((x * 0.37) % 0.5)), () => {
        mould.box({ kind: "paper", colour: tone }, 0, 0, 0, wide, wide * 0.92, high, 1.4);
        mould.box({ kind: "paper", colour: tone }, 0, 0, high * 0.76, wide + 2, wide * 0.92 + 2, high * 0.27, 1);
        mould.box({ kind: "enamel", colour: band }, 0, 0, -0.4, wide * 0.2, wide * 0.92 + 3, high * 1.05 + 0.8, 0.6);
        mould.box({ kind: "enamel", colour: band }, 0, 0, -0.4, wide + 3, wide * 0.19, high * 1.05 + 0.8, 0.6);
        for (const side of [-1, 1]) mould.within(placed(moved(0, 0, high * 1.05 + 1), spun(side * 0.5), spun(side * 0.5, 1)), () => mould.tube({ kind: "enamel", colour: band }, Array.from({ length: 9 }, (_, step): Vec => [side * (wide * 0.2 - Math.cos((step / 8) * whole) * wide * 0.2), 0, Math.sin((step / 8) * whole) * wide * 0.13 + 1]), wide * 0.06, 7));
        mould.ball({ kind: "enamel", colour: band }, 0, 0, high * 1.05 + 1.6, wide * 0.1);
    });
};

export const deer = (variant: number): Mould =>
    model(`winterDeer${variant % 2}`, (mould) => {
        const [coat, pale]: Skin[] = [{ kind: "clay", colour: "#a8714a" }, { kind: "clay", colour: "#ead7bd" }];
        for (const [x, y] of [[-13, -5], [-12, 6], [11, -5], [12, 6]]) {
            mould.tube(coat, [[x, y, 26], [x + 1, y, 12], [x, y, 1]], (share) => 3.8 - share * 1.6, 9);
            mould.lathe(ink, x, y, -1, eased([[0, 0], [2.8, 0], [2.4, 4], [0, 4]], 0.7), 12);
        }
        mould.blob(coat, 0, 0, 30, 20, 11, 11, 0.05, 3, 1.3, 30);
        mould.ball(pale, -18, 0, 34, 4.4, 4, 5);
        mould.tube(coat, curve([13, 0, 34], [22, 0, 44], [22, 1, 54], 7), (share) => 7 - share * 2, 12);
        mould.ball(coat, 25, 2, 58, 9, 7.4, 7.4);
        mould.ball(pale, 32, 3, 55, 6.4, 5.4, 5);
        mould.ball(variant % 2 ? ink : { kind: "glow", colour: "#ff5a48", glow: 0.3 }, 38, 3.6, 56.6, variant % 2 ? 2 : 3);
        for (const side of [-1, 1]) {
            mould.ball(ink, 28, 2 + side * 6.4, 61, 1.5);
            mould.within(placed(moved(20, 2 + side * 8, 64), spun(side * 0.6)), () => mould.ball(coat, 0, side * 3, 0, 2.6, 6, 3.4));
            const horn = (x: number, y: number, z: number): Vec => [21 + x, 2 + side * y, 64 + z];
            mould.tube(plank, [horn(0, 3, 0), horn(-3, 8, 9), horn(1, 13, 18), horn(3, 13, 25)], 1.6, 7);
            mould.tube(plank, [horn(-3, 8, 9), horn(-8, 11, 17)], 1.3, 6);
            mould.tube(plank, [horn(0, 11.6, 15), horn(8, 15, 18)], 1.2, 6);
        }
        mould.within(moved(21, 1, 0), () => scarfed(mould, 47, 7.6, variant % 2 ? "#3f7fb3" : "#d2453f", 1));
        for (const [x, y] of [[-6, -4], [2, 3], [-10, 3], [6, -5]]) mould.ball(pale, x, y, 40.4 - Math.abs(y) * 0.3, 1.8, 1.8, 1);
        capped(mould, 0, 0, -1, 25, 14, 3.4, 4);
    });

export const fox = (): Mould =>
    model("winterFox", (mould) => {
        const [coat, pale]: Skin[] = [{ kind: "clay", colour: "#de7f3f" }, { kind: "clay", colour: "#f4e8d8" }];
        capped(mould, 0, 0, -2, 31, 25, 5, 3);
        mould.tube(coat, Array.from({ length: 22 }, (_, step): Vec => { const turn = 0.5 + (step / 21) * 4.4; return [Math.cos(turn) * 13, Math.sin(turn) * 10.4, 8 + 2 * Math.sin((step / 21) * Math.PI)]; }), (share) => 5 + 5.4 * Math.sin(Math.min(1, share * 1.5 + 0.14) * Math.PI * 0.62), 16);
        mould.tube(coat, Array.from({ length: 12 }, (_, step): Vec => { const turn = 4.6 + (step / 11) * 2.7; return [Math.cos(turn) * 19, Math.sin(turn) * 15, 6]; }), (share) => 3 + 4 * Math.sin(share * 2.4), 12);
        mould.ball(pale, Math.cos(7.42) * 19.5, Math.sin(7.42) * 15, 5.6, 6, 5, 4.6);
        mould.ball(coat, 13, 10, 13, 9.4, 8.6, 8);
        mould.ball(pale, 16.6, 15, 10.6, 5.4, 5.6, 4.4);
        mould.ball(ink, 18.6, 20, 11.4, 1.6);
        for (const side of [-1, 1]) {
            mould.within(placed(moved(13 + side * 6, 7, 19), spun(side * 0.3, 1)), () => mould.lathe(coat, 0, 0, 0, eased([[4.4, 0], [3, 5], [0, 10]], 0.8), 12));
            mould.tube(ink, [[13 + side * 4.4 - 1.6, 17.4, 14], [13 + side * 4.4, 18, 13.2], [13 + side * 4.4 + 1.6, 17.4, 14]], 0.6, 5);
        }
    });

export const sledge = (variant: number): Mould =>
    model(`winterSledge${variant % 2}`, (mould) => {
        for (const side of [-1, 1]) {
            mould.tube(variant % 2 ? timber : ruby, [[-30, side * 13, 2], [0, side * 13, 1], [26, side * 13, 2], [36, side * 13, 9], [35, side * 13, 18], [28, side * 13, 19]], 2.2, 9);
            for (const x of [-22, 0, 20]) mould.post(timber, x, side * 13, 2, 1.7, 13, 0.6);
        }
        for (let board = 0; board < 5; board++) mould.box({ kind: "wood", colour: board % 2 ? "#b98652" : "#cda06a" }, -2, board * 7 - 14, 14, 62 - Math.abs(board - 2) * 4, 6.2, 2.8, 1);
        mould.tube({ kind: "cloth", colour: "#e9d9b4" }, curve([32, -12, 15], [54, 4, 2], [44, 18, 1], 8), 0.9, 5);
        if (variant % 2) {
            gift(mould, -13, 0, 16.6, 21, 18, "#d2453f", "#f0d27a");
            gift(mould, 9, 3, 16.6, 15, 12, "#4b9467", "#f3ead8");
            gift(mould, -11, 0, 36, 12, 9, "#3f7fb3", "#f3ead8");
        } else {
            mould.within(moved(-8, 0, 17), () => {
                for (let band = 0; band < 5; band++) mould.box({ kind: "felt", colour: band % 2 ? "#f1ece2" : "#d2453f" }, band * 7 - 14, 0, 0, 7.4, 30, 5.6 + (band % 2), 2);
                bobble(mould, 24, 3, 1, 9);
            });
        }
        capped(mould, -2, 2, -2, 42, 24, 4, variant);
    });

export const woodpile = (variant: number): Mould =>
    model(`winterWood${variant % 2}`, (mould) => {
        const rows = variant % 2 ? [4, 3, 2] : [5, 4];
        let place = 0;
        for (const [row, count] of rows.entries()) for (let log = 0; log < count; log++) mould.within(placed(moved((log - (count - 1) / 2) * 12.6, (place % 3) - 1, 6 + row * 10.6), spun(Math.PI / 2, 0)), () => {
            mould.lathe({ kind: "wood", colour: ["#80563a", "#6f4a32", "#8f6242"][place++ % 3], along: 2 }, 0, 0, -16, eased([[0, 0], [6.2, 0], [6.2, 32], [0, 32]], 0.8), 16);
            mould.lathe({ kind: "clay", colour: "#dcb27c" }, 0, 0, -16.8, eased([[0, 0], [5.2, 0], [5, 1], [0, 1.2]], 0.4), 16);
            mould.lathe({ kind: "clay", colour: "#c0935c" }, 0, 0, -17.1, eased([[2, 0], [2.7, 0], [2.7, 1], [2, 1]], 0.2), 14);
        });
        capped(mould, 0, -3, rows.length * 10.6 + 2, rows.at(-1)! * 6.4 + 6, 14, 5, variant);
        mould.within(placed(moved(41, 9, 0)), () => {
            mould.lathe({ kind: "wood", colour: "#8f6242", along: 2 }, 0, 0, -2, eased([[0, 0], [13, 0], [11.6, 17], [0, 17]], [0, 1, 1.4, 0]), 22);
            mould.lathe({ kind: "clay", colour: "#dcb27c" }, 0, 0, 14.6, eased([[0, 0], [10.6, 0], [10.4, 1], [0, 1.2]], 0.4), 22);
            mould.within(placed(moved(2, 0, 18), spun(-0.7, 1)), () => {
                mould.tube(timber, [[0, 0, 0], [0, 0, 34]], 1.7, 8);
                mould.within(placed(moved(0, 0, 1), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "metal", colour: "#aab3bb" }, [[[-12, -5], [-12, 7], [-2, 3], [6, 3], [6, -3], [-2, -3]]], -1.8, 3.6, 1.2));
            });
        });
        capped(mould, 2, 6, -2, 52, 22, 5, variant + 4);
    });

export const fingerpost = (variant: number): Mould =>
    model(`winterSigns${variant % 2}`, (mould) => {
        mould.tube({ kind: "wood", colour: "#8f6242", along: 2 }, [[0, 0, -4], [0.6, 0, 40], [0, 0, 76]], 3.4, 11);
        for (const [z, side, tone, turn] of [[60, 1, "#d2453f", 0.16], [45, -1, "#e9ddc6", -0.1], [30, 1, "#4b9467", -0.2]].slice(0, 3 - (variant % 2)) as [number, number, string, number][]) arrow(mould, z, side, tone, tone === "#e9ddc6" ? "#4c5a6b" : "#f3ead8", turn);
        capped(mould, 0, 0, 77, 6.4, 6, 4, 2);
        for (const [z, side] of [[66.6, 1], [51.6, -1]]) capped(mould, side * 5, 4.6, z, 15, 3.4, 2.4, z);
        capped(mould, 0, 2, -2, 17, 13, 5, 6);
    });

export const skis = (variant: number): Mould =>
    model(`winterSkis${variant % 2}`, (mould) => {
        const tone = variant % 2 ? "#3f7fb3" : "#e3a63a";
        for (const [x, lean] of [[-7, -0.2], [7, 0.16]]) mould.within(placed(moved(x, 0, -4), spun(lean, 1), spun(0.1, 0)), () => {
            mould.box({ kind: "enamel", colour: tone }, 0, 0, 0, 8, 2.6, 76, 1);
            for (const z of [18, 26, 60]) mould.box({ kind: "enamel", colour: "#f3ead8" }, 0, 0.4, z, 8.2, 2.6, 3.4, 0.6);
            mould.tube({ kind: "enamel", colour: tone }, [[0, 0, 74], [0, 1.4, 82], [0, 6, 88]], (share) => 3.8 - share * 1.4, 8);
            mould.box(ink, 0, 2.6, 36, 8.4, 4.4, 13, 1.6);
        });
        for (const [x, lean] of [[-20, 0.12], [21, -0.14]]) mould.within(placed(moved(x, 3, -3), spun(lean, 1)), () => {
            mould.tube({ kind: "metal", colour: "#aeb6bd" }, [[0, 0, 0], [0, 0, 58]], 1.1, 6);
            mould.tube({ kind: "enamel", colour: tone }, [[0, 0, 56], [0, 0, 67]], 2, 8);
            mould.lathe(ink, 0, 0, 9, eased([[0, 0], [5.6, 0.6], [5.6, 1.6], [0, 1.4]], 0.4), 16);
        });
        capped(mould, 0, 3, -2, 29, 15, 6, variant);
    });

export const snowFort = (variant: number): Mould =>
    model(`winterFort${variant % 2}`, (mould) => {
        for (let row = 0; row < 3; row++) for (let block = 0; block < 6 - row; block++) {
            const turn = Math.PI * (0.14 + ((block + row * 0.5) / 5) * 0.72);
            mould.within(placed(moved(Math.cos(turn) * 34, Math.sin(turn) * 20 - 14, row * 11.4 - 2), spun(turn - Math.PI / 2)), () => mould.box({ kind: "cotton", colour: ["#e6eef6", "#f1f5f9", "#dbe6f1"][(block + row) % 3] }, 0, 0, 0, 17, 13, 11.6, 3));
        }
        for (const [x, y, z] of [[-9, 17, 4], [1, 19, 4], [10, 16, 4], [-4, 18, 11], [6, 17.6, 11], [1, 18, 17.6]]) mould.ball(snow, x + (variant % 2 ? 24 : -22), y + 6, z, 5.4);
        mould.tube(timber, [[0, -8, 20], [0, -9, 62]], 1.4, 7);
        mould.sheet({ kind: "cloth", colour: variant % 2 ? "#3f7fb3" : "#d2453f" }, 9, 5, (across, down) => [across * 25, -9 + 2 * Math.sin(across * 5), 61 - down * 15 - across * 3 + 3 * Math.sin(across * 4)]);
        capped(mould, 0, 4, -3, 50, 28, 5, variant);
    });

export const feeder = (): Mould =>
    model("winterFeeder", (mould) => {
        mould.post({ kind: "wood", colour: "#8f6242" }, 0, 0, -3, 2.6, 46, 0.8);
        mould.box(plank, 0, 0, 42, 32, 24, 3, 1);
        for (const [x, y] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) mould.post(timber, x, y, 44, 1.2, 17, 0.4);
        for (const side of [-1, 1]) mould.within(placed(moved(0, 0, 72), spun(side * 0.62, 1)), () => {
            mould.box({ kind: "painted", colour: "#c23d3c" }, side * 11, 0, -2, 25, 31, 3, 1);
            mould.blob(snow, side * 11, 0, 2.4, 13, 16, 4, 0.14, side + 3, 1.6, 22);
        });
        for (let seed = 0; seed < 14; seed++) mould.ball({ kind: "clay", colour: seed % 2 ? "#d9b26a" : "#6f4a32" }, (luck(seed, 1) - 0.5) * 20, (luck(seed, 2) - 0.5) * 14, 46, 1.3);
        robin(mould, 10, 9, 45, 0.7);
        robin(mould, -4, 3, 75, 2.6);
        capped(mould, 0, 2, -2, 18, 14, 5, 2);
    });
const robin = (mould: Mould, x: number, y: number, z: number, turn: number): void =>
    mould.within(placed(moved(x, y, z), spun(turn)), () => {
        mould.ball({ kind: "clay", colour: "#7d6450" }, 0, 0, 5, 6.4, 4.8, 4.8);
        mould.ball({ kind: "clay", colour: "#e0693c" }, 2.8, 0, 5, 4.4, 4, 4.4);
        mould.ball({ kind: "clay", colour: "#7d6450" }, 3.4, 0, 9.4, 3.8);
        mould.tube({ kind: "clay", colour: "#6a5342" }, [[-5, 0, 5], [-11, 0, 7]], (share) => 2 - share, 7);
        mould.tube({ kind: "enamel", colour: "#e3a63a" }, [[6.6, 0, 9.4], [9, 0, 9]], 0.8, 5);
        for (const side of [-1, 1]) mould.ball(ink, 5.4, side * 2.6, 10.4, 0.8);
    });

export const crystals = (variant: number): Mould =>
    model(`winterIce${variant % 3}`, (mould) => {
        for (let spike = 0; spike < 6; spike++) {
            const turn = spike * 1.1 + variant;
            const [reach, high] = spike ? [4.4 + 2.4 * luck(variant, spike), 20 + 16 * luck(variant, spike + 5)] : [7.4, 48];
            mould.within(placed(moved(spike ? Math.cos(turn) * 10 : 0, spike ? Math.sin(turn) * 7 : 0, -3), spun(spike ? Math.cos(turn) * 0.42 : 0.05, 1), spun(spike ? -Math.sin(turn) * 0.42 : 0, 0)), () => mould.lathe({ kind: "glass", colour: spike % 2 ? "#a8d5ea" : "#8cc3e0", glow: 0.06 }, 0, 0, 0, eased([[0, 0], [reach * 0.8, 0], [reach, high * 0.72], [0, high]], [0, 0.5, 0.8, 0], 2), 6));
        }
        capped(mould, 0, 5, -1, 23, 14, 6, variant);
    });

export const sculpted = (variant: number): Mould =>
    model(`winterRock${variant % 3}`, (mould) => {
        const [wide, high] = [[31, 25], [25, 34], [36, 20]][variant % 3];
        mould.blob({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, high * 0.34, wide, wide * 0.7, high, 0.5, variant * 6.1, 1.2, 34);
        mould.blob({ kind: "stone", colour: "#e6e6e6", tint: 1 }, wide * 0.8, 8, 5, wide * 0.42, wide * 0.36, high * 0.44, 0.5, variant * 3.7, 1.3, 20);
        mould.blob(snow, -1, -3, high * 1.02, wide * 0.82, wide * 0.56, high * 0.32, 0.3, variant * 2.3, 1.5, 30);
        mould.blob(snow, wide * 0.8, 6, high * 0.42, wide * 0.36, wide * 0.3, 4.4, 0.24, variant + 1, 1.5, 18);
        capped(mould, 2, 5, -2, wide * 1.4, wide * 0.94, 6, variant + 2);
    });

const things: readonly Thing[] = [
    ["pines", (toys, x, y, z, random, place) => {
        const group = [[[0, 0, 1.9], [30, 9, 1.2]], [[-14, -5, 1.6], [17, 3, 2.15], [-32, 10, 0.95]], [[4, 0, 2.3]], [[-17, 2, 1.95], [15, -7, 1.45], [28, 11, 1.02]]][place % 4];
        for (const [tree, [across, down, size]] of group.entries()) toys.put(pine((place + tree) % 4, true), x + across, y + down, { z: z - 1, size: size * between(random, 0.92, 1.08), turn: random() * 6, tint: of(firs, place + tree), leaning: between(random, -0.05, 0.05) });
        toys.loose.blob(snow, x + 3, y + 7, z, 33, 17, 5, 0.2, place, 1.7, 26);
    }],
    ["grove", (toys, x, y, z, random, place) => {
        for (const [tree, [across, down, size]] of [[-31, -13, 1.36], [6, -19, 1.74], [36, -8, 1.2], [-15, 9, 1.02], [22, 13, 0.8]].entries()) toys.put(pine((place + tree * 3) % 4, true), x + (place % 2 ? -across : across), y + down, { z: z - 1, size: size * between(random, 0.92, 1.1), turn: random() * 6, tint: of(firs, place * 2 + tree), leaning: between(random, -0.05, 0.05) });
        toys.loose.blob(snow, x, y + 2, z, 50, 27, 6, 0.24, place, 1.7, 34);
    }],
    ["snowman", (toys, x, y, z, random, place) => {
        toys.put(snowMan(place), x, y, { z, size: between(random, 1.12, 1.28), turn: between(random, -0.35, 0.35) });
        if (place % 3 === 1) toys.put(snowMan(place + 2), x + 42, y + 9, { z, size: 0.7, turn: -0.3 });
    }],
    ["penguins", (toys, x, y, z, random, place) => {
        for (const [bird, [across, down, size]] of [[0, 0, 1.12], [29, 7, 0.86], [-27, 10, 0.72]].slice(0, 2 + (place % 2)).entries()) toys.put(penguin(place + bird), x + across, y + down, { z, size: size * between(random, 0.94, 1.06), turn: between(random, -0.7, 0.7) });
    }],
    ["wood", (toys, x, y, z, random, place) => toys.put(woodpile(place), x, y, { z, size: between(random, 0.98, 1.12), turn: between(random, -0.2, 0.2) })],
    ["sledge", (toys, x, y, z, random, place) => toys.put(sledge(place), x, y, { z, size: between(random, 1.05, 1.2), turn: place % 2 ? between(random, 2.7, 3.3) : between(random, -0.35, 0.25) })],
    ["rock", (toys, x, y, z, random, place) => toys.put(sculpted(place), x, y, { z, size: between(random, 0.94, 1.14), turn: between(random, -0.6, 0.6), tint: of(granites, place) })],
    ["signs", (toys, x, y, z, random, place) => toys.put(fingerpost(place), x, y, { z, size: between(random, 1.05, 1.2), turn: between(random, -0.24, 0.24) })],
    ["skis", (toys, x, y, z, random, place) => toys.put(skis(place), x, y, { z, size: between(random, 0.94, 1.06), turn: between(random, -0.3, 0.3) })],
    ["fort", (toys, x, y, z, random, place) => toys.put(snowFort(place), x, y, { z, size: between(random, 1.05, 1.18), turn: between(random, -0.3, 0.3) })],
    ["lantern", (toys, x, y, z, random, place) => {
        toys.put(lampPost(true, 46), x, y, { z, size: between(random, 1.35, 1.5) });
        toys.loose.blob(snow, x, y - 1, z + 96, 10, 9, 5, 0.16, place, 1.6, 18);
        toys.loose.blob(snow, x, y + 3, z, 20, 13, 6, 0.2, place + 2, 1.6, 20);
        toys.light([x, y + 6, z + 76], 120, "#ffc067", 0.5);
    }],
    ["deer", (toys, x, y, z, random, place) => toys.put(deer(place), x, y, { z, size: between(random, 0.98, 1.12), turn: place % 2 ? 0.3 : 2.8 })],
    ["feeder", (toys, x, y, z, random) => toys.put(feeder(), x, y, { z, size: between(random, 0.98, 1.1), turn: between(random, -0.4, 0.4) })],
    ["crystals", (toys, x, y, z, random, place) => toys.put(crystals(place), x, y, { z, size: between(random, 0.98, 1.2), turn: random() * 6 })],
    ["fox", (toys, x, y, z, random, place) => toys.put(fox(), x, y, { z, size: between(random, 1.05, 1.2), turn: place % 2 ? 0.4 : -0.6 })],
];

const coat: Coat = {
    felt: ["#469d83", "#53aa8f"],
    curb: { kind: "wood", colour: "#94633f" },
    deco: (toys, line, random) => {
        for (const [place, piece] of dashes(line, (at) => [[7, 5, 19, 4, 9, 30][at % 6], [150, 64, 210, 34, 112, 86, 24][(at * 3) % 7]]).entries()) {
            const spots = piece.flatMap(([x, y], at, all): Vec[] => {
                const [nextX, nextY] = all[Math.min(at + 1, all.length - 1)];
                const parts = Math.max(1, Math.round(Math.hypot(nextX - x, nextY - y) / 9));
                return Array.from({ length: parts }, (_, part): Vec => [mix(x, nextX, part / parts), mix(y, nextY, part / parts) + curbDown + 0.4, 8.6]);
            });
            toys.loose.tube(snow, spots.map(([x, y, z], at): Vec => [x + 3 * lumps(at * 0.31, place, 5), y + 3 * lumps(at * 0.27, place, 9), z]), (share) => (8.2 + 4.4 * lumps(share * spots.length * 0.15, place, 3)) * Math.min(1, 0.6 + 3 * Math.sin(share * Math.PI)), 12);
            if (place % 3 === 1) toys.loose.ball(snow, spots[0][0] + between(random, -5, 5), spots[0][1] + between(random, 4, 8), 5, 5, 4.4, 3.6);
        }
    },
    pond: ["#bde4ee", "#69b8d6", "#3a88b4"],
    bank: { kind: "cotton", colour: "#e6eef6" },
    pebbles: (toys, x, y, random, place) => {
        const size = between(random, 0.44, 0.62);
        toys.put(rock(place % 4), x, y, { z: -4, size, turn: random() * 6, tint: of(granites, place) });
        toys.loose.blob(snow, x, y - 2, 9 * size + 1, 14 * size, 10 * size, 5 * size, 0.24, place, 1.6, 14);
    },
    floats: (toys, one, other, place) => {
        const floe = (x: number, y: number, reach: number) => toys.loose.blob({ kind: "cotton", colour: "#eaf2f8" }, x, y, -9, reach, reach * 0.72, 4.4, 0.3, x, 1.3, 26);
        floe(other[0] - 4, other[1] + 4, 21);
        toys.put(penguin(place), other[0] - 4, other[1] + 4, { z: -6, size: 0.56, turn: 0.3 });
        floe(one[0], one[1], 13);
        floe(one[0] + 25, one[1] + 13, 7);
    },
    sand: ["#e0cba0", "#cbb07f"],
    ice: ["#93cbe0", "#c2e3ee"],
    chevron: { kind: "felt", colour: "#d5efe6" },
    tee: ({ loose }, x, y) => {
        loose.box({ kind: "cotton", colour: "#f1ede4" }, x, y + 1, -0.8, 78, 78, 4, 2);
        loose.box({ kind: "felt", colour: "#c8403f" }, x, y + 1, -0.6, 66, 66, 4.8, 1.6);
        for (let ray = 0; ray < 6; ray++) loose.within(placed(moved(x, y + 1, 4.2), spun((ray / 6) * whole)), () => {
            loose.tube({ kind: "felt", colour: "#f3ead8" }, [[20, 0, 0], [30, 0, 0]], 1.5, 6);
            for (const side of [-1, 1]) loose.tube({ kind: "felt", colour: "#f3ead8" }, [[24, 0, 0], [29, side * 5, 0]], 1.3, 6);
        });
    },
    bumper: (mould, radius) => {
        mould.lathe({ kind: "stone", colour: "#97a1ab" }, 0, 0, -1, eased([[0, 0], [radius * 0.86, 0], [radius, 6], [radius, 15], [radius * 0.74, 22], [0, 23]], [0, 3, 4, 5, 3, 0], 4), 56);
        mould.lathe({ kind: "enamel", colour: "#e4e9ec" }, 0, 0, 4.6, eased([[radius - 1, 0], [radius + 0.4, 0.6], [radius + 0.4, 5], [radius - 1, 5.6]], 0.6), 56);
        mould.lathe(ruby, 0, 0, 20, eased([[0, 0], [radius * 0.6, 0], [radius * 0.56, 3.4], [0, 4.4]], [0, 0.8, 1.6, 0]), 44);
        mould.tube(ruby, [[-radius * 0.34, 0, 23], [-radius * 0.32, 0, 32], [-radius * 0.12, 0, 35], [radius * 0.3, 0, 35], [radius * 0.5, 0, 34]], radius * 0.11, 12);
        mould.ball(brass, -radius * 0.34, 0, 25, radius * 0.15, radius * 0.15, 2.4);
    },
    band: { kind: "enamel", colour: "#f3ead8" },
};

const rink = (toys: Diorama, { farAt, reachAt }: Ground, lake: Lake, random: Random): void => {
    const { loose } = toys;
    const { x, y, wide, high } = lake;
    const level = -drop - 5;
    layWater(toys, reachAt, lake, ["#7fbdd8", "#94cbe0", "#aed8e8", "#cfe6f0"], level, "ice", 1.02);
    const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const scratch: Skin = { kind: "cotton", colour: "#e6f2f7" };
    for (let loop = 0; loop < 3; loop++) {
        const [middleX, middleY] = at(loop * 2.1 + 0.6, 0.36);
        loose.tube(scratch, Array.from({ length: 26 }, (_, step): Vec => { const turn = (step / 25) * whole * 0.86 + loop; return [middleX + Math.cos(turn) * (26 + loop * 9), middleY + Math.sin(turn) * (15 + loop * 6), level + 0.4]; }), 0.9, 5);
    }
    for (const [from, share] of [[0.5, 0.96], [2.7, 0.92], [4.3, 0.97]]) {
        let [spotX, spotY] = at(from, share);
        const crack: Vec[] = [];
        for (let step = 0; step < 6; step++) {
            crack.push([spotX, spotY, level + 0.3]);
            spotX += (x - spotX) * 0.16 + between(random, -9, 9);
            spotY += (y - spotY) * 0.16 + between(random, -7, 7);
        }
        loose.tube(scratch, crack, (along) => 1.3 - along, 5);
    }
    const size = clamp(wide / 150, 0.66, 1.1);
    const [holeX, holeY] = at(3.5, 0.4);
    loose.lathe({ kind: "water", colour: "#2f6f94" }, holeX, holeY, level - 0.6, eased([[0, 0], [15 * size, 0], [15 * size, 1.4], [0, 1.4]], 0.4), 28);
    loose.lathe(snow, holeX, holeY, level, eased([[14 * size, 0], [16 * size, 3.4], [21 * size, 1.6], [23 * size, 0]], 1.2), 28);
    toys.put(penguin(1), holeX + 34 * size, holeY + 3, { z: level + 8, size: 0.92 * size, turn: 1.1 });
    toys.put(model("winterStool", (mould) => { for (const [atX, atY] of [[-7, -5], [7, -5], [0, 7]]) mould.post(timber, atX, atY, 0, 1.6, 10, 0.5); mould.lathe(plank, 0, 0, 9, eased([[0, 0], [11, 0], [11, 3], [0, 3.4]], 1), 22); }), holeX + 34 * size, holeY + 2, { z: level, size: 0.92 * size });
    loose.tube(timber, [[holeX + 25 * size, holeY + 6, level + 27 * size], [holeX + 2, holeY, level + 44 * size]], 1.1, 6);
    loose.tube(scratch, [[holeX + 2, holeY, level + 44 * size], [holeX, holeY + 1, level + 2]], 0.4, 4);
    toys.put(penguin(0), ...at(0.4, 0.46), { z: level, size: 1.02 * size, turn: -0.5 });
    toys.put(penguin(3), ...at(1.5, 0.62), { z: level - 1, size: 0.9 * size, turn: 1.3 });
    toys.put(penguin(2), ...at(5.4, 0.5), { z: level, size: 0.8 * size, turn: 0.4 });
    for (let turn = 0.1, place = 0; turn < whole; turn += random() < 0.3 ? between(random, 0.4, 0.62) : between(random, 0.16, 0.3), place++) {
        const [bankX, bankY] = at(turn, between(random, 1.03, 1.12));
        if (farAt(bankX, bankY) < 54) continue;
        loose.blob(snow, bankX, bankY, level + 2, between(random, 16, 29), between(random, 11, 17), between(random, 8, 13), 0.24, place, 1.5, 24);
        if (place % 4 === 1) toys.put(rock(place % 4), bankX, bankY + 5, { z: level + 4, size: 0.62, turn: place, tint: of(granites, place) });
    }
};

const drifts = graded(["#a9c1de", "#c0d3e8", "#d6e3f0", "#e8f0f6"], 16).map((colour): Skin => ({ kind: "cotton", colour }));
export const winterLand: Land = {
    coat,
    sign: [{ kind: "wood", colour: "#94633f" }, "#243447"],
    basin: 12,
    relief: (x, y, seed) => 34 * lumps(x / 230, y / 140, seed) + 9 * lumps(x / 84, y / 50, seed + 4),
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        const { farAt, dipAt, heightAt, lake } = ground;
        const { loose } = toys;
        layGround(toys, (x, y) => drifts[Math.round(clamp(0.5 + lumps(x / 230, y / 130, 4) * 1.2 + lumps(x / 60, y / 40, 8) * 0.4 - 0.2 * soft(1.7 - farAt(x, y) / 60), 0, 1) * 15)], heightAt, 10);
        layRing(toys, ground, course, [38, 4, 3], { kind: "wood", colour: "#6f4a32" }, -drop - 8, drop, 2);
        for (const [row, z] of [-30, -17].entries()) for (const loop of ground.outline(38, 4, 3).flat()) for (const [place, piece] of dashes(closed(loop), (at) => [3, [118, 84, 146, 96][(at + row * 2) % 4]]).entries()) {
            const [first, last] = [piece[0], piece.at(-1)!];
            if (Math.max(...piece.map(([, y]) => y)) < 300) continue;
            const isDown = Math.abs(last[1] - first[1]) > Math.abs(last[0] - first[0]);
            loose.tube({ kind: "wood", colour: of(["#8f6242", "#7d5439", "#9c6c48"], place + row), along: isDown ? 1 : 0 }, piece.map(([x, y]): Vec => [x, y, z]), 7.4, 12);
        }
        layRing(toys, ground, course, [43, 9, 5], snow, -13, 14, 7);
        layRing(toys, ground, course, [36, 6, 8], snow, -4, 8, 4);
        for (const loop of ground.outline(48, 9, 5).flat()) along(closed(loop), () => between(random, 15, 62), (x, y, turn) => {
            if (Math.cos(turn) < -0.7) icicle(loose, x, y - 4, -9, between(random, 9, 21), between(random, 1.8, 2.8));
        });
        for (const loop of ground.outline(22, 0, 3).flat()) {
            const wire: Vec[] = [];
            along(closed(loop), () => 9, (x, y, turn, place) => {
                const aside = 3.4 * Math.sin(place * 0.7) + 2 * Math.sin(place * 0.31);
                wire.push([x - Math.sin(turn) * aside, y + Math.cos(turn) * aside, 5.4]);
                if (place % 4 !== 1 || course.pipes.some(({ from, to }) => Math.abs((to.x - from.x) * (from.y - y) - (from.x - x) * (to.y - from.y)) / Math.hypot(to.x - from.x, to.y - from.y) < 46)) return;
                loose.lathe({ kind: "clay", colour: "#2f5a48" }, x, y, 5, eased([[0, 0], [2.4, 0], [2.2, 3], [0, 3]], 0.6), 10);
                loose.ball({ kind: "glow", colour: of(bulbs, place / 4 + 0.75 | 0), glow: 0.5 }, x, y + 1.6, 10, 4.2, 4.6, 5);
            });
            loose.tube({ kind: "clay", colour: "#2f5a48" }, wire, 1.1, 5);
        }
        layBorder(course, ground, random, [1, 46, 78, 150], (x, y, _turn, place) => {
            const kind = (place * 3 + Math.floor(place / 5)) % 7;
            if (kind === 0 || kind === 4) {
                for (let leaf = 0; leaf < 5; leaf++) loose.within(placed(moved(x, y, 3), spun(leaf * 1.26 + place)), () => loose.ball({ kind: "enamel", colour: leaf % 2 ? "#3a7a52" : "#4b9467" }, 6.4, 0, 0, 6, 3.2, 1.4));
                for (let berry = 0; berry < 3; berry++) loose.ball(ruby, x + Math.cos(berry * 2.1) * 2.4, y + Math.sin(berry * 2.1) * 2.4, 5.4, 2.4);
            } else if (kind === 1) toys.put(pine(place % 4, true), x, y + 4, { z: 1, size: between(random, 0.44, 0.58), turn: place, tint: of(firs, place) });
            else if (kind === 2) {
                loose.lathe({ kind: "wood", colour: "#7d5439" }, x, y, 1, eased([[0, 0], [5.4, 1], [5, 7], [2, 11], [0, 11.6]], 2), 14);
                for (let scale = 0; scale < 16; scale++) loose.ball({ kind: "wood", colour: "#94633f" }, x + Math.cos(scale * 2.4) * (5.4 - scale * 0.24), y + Math.sin(scale * 2.4) * (5.4 - scale * 0.24), 3 + scale * 0.56, 1.8, 1.8, 1.3);
            } else if (kind === 3) for (const [across, down, z] of [[-5, 1, 5], [5, 2, 5], [0, 0, 12]]) loose.ball(snow, x + across, y + down, z, 5);
            else if (kind === 5) robin(loose, x, y, 3, between(random, 0.4, 2.4));
            else for (const [across, tone] of [[-4.4, 0], [4.6, 2]] as const) {
                loose.ball({ kind: "enamel", colour: of(["#cf3b41", "#3f7fb3", "#e3b04a"], place + tone) }, x + across, y + across * 0.3, 7, 5);
                loose.lathe(brass, x + across, y + across * 0.3, 11, eased([[0, 0], [1.8, 0], [1.8, 2], [0, 2.4]], 0.4), 10);
            }
        }, 34);
        if (lake) rink(toys, ground, lake, random);
        const trodden: Skin = { kind: "cotton", colour: "#b3c7df" };
        const { mark } = course;
        const goal = lake ? { x: lake.x, y: lake.y } : { x: 960, y: 1060 };
        const steps = Math.floor(Math.hypot(goal.x - mark.x, goal.y - mark.y) / 15);
        for (let step = 0; step < steps; step++) {
            const share = step / steps;
            const [x, y] = [mix(mark.x + 6, goal.x, share) + 26 * Math.sin(share * 9), mix(mark.y + 138 * mark.size, goal.y, share) + 16 * Math.sin(share * 7 + 1)];
            if (farAt(x, y) < 62) break;
            if (dipAt(x, y) > 0) break;
            const turn = Math.atan2(goal.y - mark.y, goal.x - mark.x);
            const aside = step % 2 ? 6 : -6;
            loose.within(placed(moved(x - Math.sin(turn) * aside, y + Math.cos(turn) * aside, heightAt(x, y) + 0.2), spun(turn)), () => loose.ball(trodden, 0, 0, 0, 6.4, 3.6, 0.9));
        }
        for (const [from, bend, seed] of [[-30, 40, 1], [1950, -56, 6]]) {
            const spots = Array.from({ length: 60 }, (_, step): Flat => [from + (from < 0 ? 1 : -1) * step * 9, 300 + seed * 90 + bend * Math.sin(step / 13) + step * 1.4]).filter(([x, y]) => farAt(x, y) > 74 && dipAt(x, y) <= 0 && Math.hypot(x - mark.x, y - mark.y) > 170 * mark.size);
            if (spots.length > 12) for (const side of [-9, 9]) loose.tube(trodden, spots.map(([x, y]): Vec => [x, y + side, heightAt(x, y + side) - 0.6]), 2.2, 6);
        }
        for (let clump = 0; clump < 70; clump++) {
            const [x, y] = [between(random, -10, 1930), between(random, 80, 1080)];
            if (farAt(x, y) > 66 && dipAt(x, y) <= 0) loose.blob(snow, x, y, heightAt(x, y) - 1, between(random, 5, 17), between(random, 4, 10), between(random, 3, 6), 0.24, clump, 1.6, 14);
        }
    },
    landmark: (toys, { x, y, size }) => {
        toys.put(cabin(), x, y + cabinFoot * size, { z: -drop, size: cabinScale * size });
        toys.top = Math.max(toys.top, 210 * size);
        for (const side of [-40, 40]) toys.light([x + side * size, y + 142 * size, -4], 130 * size, "#ffb45c", 0.8);
    },
    corner: bauble,
    singles: [(toys, x, y, z) => toys.put(partyFir(), x, y + 4, { z, size: 1.12 }), (toys, x, y, z) => {
        toys.put(igloo(), x, y - 4, { z, size: 1.06, turn: x > 960 ? 0.24 : -0.24 });
        toys.put(penguin(0), x + (x > 960 ? -58 : 58), y + 26, { z, size: 0.94, turn: 0.2 });
    }],
    things,
};
