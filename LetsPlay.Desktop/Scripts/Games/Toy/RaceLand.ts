import { sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Crowd, Look } from "./Folk.ts";
import { guest, tribune } from "./Folk.ts";
import { model } from "./Models.ts";
import type { Mould, Skin } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { softly, wheeled } from "./Outdoors.ts";
import { iron, luck, plank, timber } from "./Props.ts";

const coat: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
const trim: Skin = { kind: "enamel", colour: "#ffffff", tint: 2 };
const cream: Skin = { kind: "enamel", colour: "#f1e6cd" };
const steel: Skin = { kind: "metal", colour: "#b9bfc6" };
const dark: Skin = { kind: "clay", colour: "#2f2d35" };
const rubber: Skin = { kind: "clay", colour: "#3a383f" };

const driver = (mould: Mould, x: number, z: number): void => {
    mould.ball(dark, x + 5, 0, z - 8, 13, 9, 3);
    mould.ball({ kind: "cloth", colour: "#e8dcc2" }, x, 0, z - 6, 5, 8, 5);
    mould.ball(trim, x, 0, z + 3, 7, 6.6, 7);
    mould.ball({ kind: "glass", colour: "#27303c" }, x + 3, 0, z + 2.6, 4.6, 5.4, 3.2);
};
export const racer = (variant: number): Mould =>
    model(`race car${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const lengthwise = (x: number, z: number, shape: () => void) => mould.within(placed(moved(x, 0, z), spun(Math.PI / 2, 1)), shape);
        if (kind === 0) {
            lengthwise(-60, 17, () => {
                mould.lathe(coat, 0, 0, 0, eased([[0, 0], [6, 3], [13, 26], [15.4, 54], [13.6, 84], [8.4, 110], [0, 121]], [0, 6, 10, 14, 14, 10, 0]), 26);
                mould.lathe(trim, 0, 0, 96, eased([[11.6, 0], [12.2, 1], [10.8, 8], [10, 9]], 0.6), 26);
                for (const side of sides) mould.within(moved(-5, side * 13, 14), () => mould.lathe(steel, 0, 0, 0, eased([[0, 0], [2.4, 0], [2.4, 62], [0, 62]], 0.6), 10));
            });
            mould.ball(cream, 24, 0, 30.4, 9, 7.6, 1.6);
            for (const x of [6, 13]) for (const side of sides) mould.post(steel, x, side * 4, 28, 1.8, 8, 0.6, 2.8);
            driver(mould, -14, 35);
            for (const [x, wide] of [[38, 24], [-38, 26]]) mould.tube(iron, [[x, -wide, 12], [x, wide, 12]], 1.6, 6);
            for (const side of sides) { wheeled(mould, 38, side * 25, 12, 9, cream); wheeled(mould, -38, side * 27, 14.6, 13, cream); }
        } else if (kind === 1) {
            mould.slab(coat, [softly([[66, 4], [34, 7], [18, 10], [10, 21], [-24, 20], [-46, 8], [-60, 6], [-60, -6], [-46, -8], [-24, -20], [10, -21], [18, -10], [34, -7], [66, -4]], 4)], 6, 13, 5);
            mould.ball(coat, -30, 0, 20, 30, 7.6, 12);
            mould.box(dark, -12, 0, 27, 4, 7, 6, 2);
            mould.box(trim, 60, 0, 3, 13, 56, 3.4, 1.4);
            mould.box(trim, -58, 0, 32, 13, 44, 3.4, 1.4);
            for (const side of sides) { mould.box(coat, 60, side * 28, 3, 15, 2.4, 9, 1); mould.box(coat, -58, side * 22, 20, 17, 2.4, 18, 1); wheeled(mould, 38, side * 26, 12.4, 11, steel); wheeled(mould, -42, side * 27, 14, 14, steel); }
            driver(mould, 3, 23);
            mould.ball(cream, 34, 0, 18.4, 8, 5, 1.6);
        } else {
            mould.slab(coat, [softly([[62, 11], [50, 21], [-46, 22], [-62, 14], [-62, -14], [-46, -22], [50, -21], [62, -11]], 9)], 6, 15, 7);
            for (const [x, wide] of [[38, 20], [-38, 21]]) for (const side of sides) { mould.ball(coat, x, side * 17, 18, wide, 7.4, 9); wheeled(mould, x, side * 20, 11.6, 6, steel); }
            mould.ball(coat, -34, 0, 22, 26, 5, 12);
            mould.slab(trim, [softly([[60, 5], [-4, 6], [-4, -6], [60, -5]], 1.6)], 20, 1.8, 0.8);
            mould.box(trim, -48, 0, 20.4, 22, 11, 1.4, 0.7);
            for (const side of sides) { mould.ball({ kind: "glow", colour: "#fff0c4", glow: 0.3 }, 57, side * 14, 16, 4, 4.4, 4); mould.ball(cream, 14, side * 21.6, 14, 7, 1.4, 6); }
            mould.sheet({ kind: "glass", colour: "#9fc4d4" }, 9, 3, (across, down) => { const turn = (across - 0.5) * 2.4; return [2 + Math.cos(turn) * 9, Math.sin(turn) * 13, 20 + down * 9]; });
            driver(mould, -10, 29);
        }
    });

const tyreRing = (mould: Mould, x: number, y: number, z: number, skin: Skin, reach = 12.5): void =>
    mould.lathe(skin, x, y, z, eased([[reach * 0.46, 1.4], [reach * 0.56, 0], [reach * 0.88, 0], [reach, 1.8], [reach, 6], [reach * 0.88, 7.8], [reach * 0.56, 7.8], [reach * 0.46, 6.4]], [0, 0.6, 1.2, 1.4, 1.4, 1.2, 0.6, 0]), 24);
const stacks: readonly (readonly (readonly [x: number, y: number, high: number, painted: number])[])[] = [
    [[0, 0, 2, 1]], [[0, 0, 3, 2]], [[0, 0, 2, 0]], [[0, 0, 1, 9]], [[0, 0, 3, 1]],
];
export const tyreStack = (variant: number): Mould =>
    model(`race tyres${variant % stacks.length}`, (mould) => {
        for (const [x, y, high, painted] of stacks[variant % stacks.length]) for (let up = 0; up < high; up++) tyreRing(mould, x + Math.sin(up * 4 + variant), y + 0.7 * Math.cos(up * 3), up * 7.7, up === painted ? { ...coat, kind: "clay" } : rubber);
        if (variant % stacks.length === 3) mould.within(placed(moved(3, 5, 9.6), spun(-1.1, 0)), () => tyreRing(mould, 0, 0, 0, { ...coat, kind: "clay" }));
    });
export const drum = (variant: number): Mould =>
    model(`race drum${variant % 3}`, (mould) => {
        const shape = () => {
            mould.lathe(coat, 0, 0, 0, eased([[0, 0], [10, 0], [10, 9], [10.8, 9.8], [10.8, 10.6], [10, 11.4], [10, 20], [10.8, 20.8], [10.8, 21.6], [10, 22.4], [10, 31], [9, 31], [8.6, 29.8], [0, 29.8]], 0.7), 26);
            mould.lathe(trim, 0, 0, 11.6, eased([[10, 0], [10.5, 0.4], [10.5, 7.6], [10, 8]], 0.3), 26);
            mould.post(steel, 4, 0, 29.4, 2, 1.8, 0.6);
        };
        if (variant % 3 === 2) mould.within(placed(moved(0, 0, 10.4), spun(-Math.PI / 2, 0), moved(0, 0, -15)), shape);
        else shape();
    });

export const masonry = (mould: Mould, spotAt: (along: number) => readonly [x: number, y: number, turn: number], long: number, highAt: (along: number) => number, { tones, block = 14, course = 9, thick = 10, z = 0, holes = [], seed = 0 }: { tones: readonly string[]; block?: number; course?: number; thick?: number; z?: number; holes?: readonly (readonly [from: number, to: number, low: number, top: number])[]; seed?: number }): void => {
    for (let row = 0, isLeft = true; isLeft; row++) {
        isLeft = false;
        const up = row * course;
        for (let along = row % 2 ? block : block / 2; along < long; along += block) {
            if (up + course * 0.6 > highAt(along)) continue;
            isLeft = true;
            if (holes.some(([from, to, low, top]) => along > from && along < to && up >= low && up < top - (Math.abs(along - (from + to) / 2) / (to - from)) * 1.6 * course)) continue;
            const [x, y, turn] = spotAt(along);
            mould.within(placed(moved(x, y, z + up), spun(turn)), () => mould.box({ kind: "stone", colour: tones[Math.floor(luck(row * 7 + seed, along) * (tones.length - 0.01))] }, 0, 0, 0, block * 0.97, thick * (0.94 + 0.1 * luck(along, row)), course * 0.97, 1.5));
        }
    }
};

interface Pits {
    count: number;
    bay?: number;
    deep?: number;
    high?: number;
    wall: Skin;
    floor: Skin;
    beam?: Skin;
    colours: readonly string[];
    glow?: number;
    roof: (mould: Mould, wide: number, deep: number, high: number) => void;
}
export const pitRow = (toys: Diorama, x: number, y: number, { count, bay = 54, deep = 46, high = 40, wall, floor, beam = timber, colours, glow = 0.5, roof }: Pits): void =>
    toys.upright(x, y, 0, () => {
        const { loose } = toys;
        const wide = count * bay;
        loose.box(floor, 0, 4, -8, wide + 22, deep * 2 + 26, 8.6, 1.4);
        loose.box(wall, 0, -deep, 0, wide + 6, 5, high, 1);
        for (let side = 0; side <= count; side++) loose.box(wall, side * bay - wide / 2, -deep / 2, 0, 5, deep, high, 1);
        for (let each = 0; each < count; each++) {
            const at = (each + 0.5) * bay - wide / 2;
            loose.box({ kind: "clay", colour: "#3a3136" }, at, -deep + 5, 0, bay - 5, 4, high - 4, 0.4);
            loose.box({ kind: "glow", colour: "#ffd492", glow }, at, -deep / 2, high - 5, bay * 0.6, 4, 2, 0.8);
            loose.box({ kind: "enamel", colour: colours[each % colours.length] }, at, 1, high - 9, bay - 4, 4, 11, 1.4);
            loose.box(cream, at, 2, high - 5.2, bay - 4, 4, 2.6, 0.8);
            loose.box({ kind: "enamel", colour: colours[(each + 2) % colours.length] }, at + (each % 2 ? -15 : 15), -deep + 12, 0, 15, 9, 15, 1.4);
            for (let up = 0; up < 2 + (each % 2); up++) tyreRing(loose, at + (each % 2 ? 13 : -14), -deep + 17, up * 6.4, rubber, 9.6);
        }
        for (let side = 0; side <= count; side++) loose.box(beam, side * bay - wide / 2, 0, 0, 6, 6, high, 1.4);
        roof(loose, wide, deep, high);
    });

export const toolChest = (): Mould =>
    model("race toolChest", (mould) => {
        for (const x of [-9, 9]) mould.ball(rubber, x, 5, 1.6, 2, 2, 2);
        mould.box(coat, 0, 0, 3, 25, 13, 21, 1.8);
        for (let drawer = 0; drawer < 4; drawer++) { mould.box({ ...coat, colour: "#dcdcdc" }, 0, 6.6, 4.6 + drawer * 4.6, 22, 1.2, 3.8, 0.5); mould.box(steel, 0, 7.4, 6.2 + drawer * 4.6, 12, 1, 1, 0.4); }
        mould.box(dark, 0, 0, 24, 26, 14, 1.6, 0.6);
        mould.tube(steel, [[-6, 2, 26], [6, -2, 26.4]], 1, 5);
        mould.lathe(trim, 7, 1, 25.4, eased([[0, 0], [2.4, 0], [2.4, 5], [1, 7], [0, 7]], 0.6), 10);
    });
const heldTyre = (): Mould => model("race heldTyre", (mould) => mould.within(spun(-Math.PI / 2 + 0.2, 0), () => tyreRing(mould, 0, 0, -4, rubber, 10.5)));
const poses: readonly Look[] = [
    { arms: "carry", legs: "walk", head: "cap", skin: "#f0c29c", hair: "#5a3a2a" },
    { arms: "reach", legs: "floor", head: "hard", skin: "#b8794c", hair: "#33292b" },
    { arms: "hips", legs: "stand", head: "cap", build: 2, skin: "#e8b48a", hair: "#8f6a42", beard: "moustache" },
    { arms: "wave", legs: "stand", head: "ponytail", skin: "#cf9364", hair: "#a55f3d" },
];
export const crew = (toys: Diorama, x: number, y: number, turn: number, pose: number, tone: string): void => {
    const size = 0.78;
    guest(toys, { shirt: tone, trousers: "#d9cdb4", hat: tone, up: 0.3, ...poses[pose % 4] }, x, y, { size, turn });
    if (pose % 4 === 0) toys.put(heldTyre(), x - Math.sin(turn) * 11 * size, y + Math.cos(turn) * 11 * size * toys.squash, { size, turn, z: toys.heightAt(x, y) + 15 * size * toys.squash });
};

export const strollers: Crowd = { size: 0.76, legs: ["stand"], arms: ["rest", "rest", "cheer"], wears: ["trousers", "dress"], builds: [1, 1, 2] };

export const leanTo = (mould: Mould, kind: Skin["kind"], tones: readonly string[], wide: number, deep: number, low: number, up: number, { rows = 5, broad = 17, over = 6, seed = 0, even = false }): void => {
    const [run, slope] = [deep + over * 2, Math.atan2(up, deep)];
    const long = run / Math.cos(slope);
    mould.within(placed(moved(0, over, low), spun(-slope, 0)), () => {
        mould.box({ kind: "wood", colour: "#6d4f38" }, 0, -long / 2, -1, wide + over * 2, long, 3, 0.8);
        for (let row = 0; row < rows; row++) {
            const shift = row % 2 ? 0 : broad / 2;
            for (let x = -wide / 2 - over + shift; x < wide / 2 + over - 1; x += broad) {
                const span = Math.min(broad, wide / 2 + over - x);
                mould.within(placed(moved(x + span / 2, (-(row + 0.5) * long) / rows, 2 + row * 0.12), spun(-0.07, 0)), () => mould.box({ kind, colour: tones[even ? Math.round((x + wide) / broad) % tones.length : Math.floor(luck(row + seed, x) * (tones.length - 0.01))] }, 0, 0, 0, span - 0.7, long / rows + 3, 3, 1.1));
            }
        }
    });
};
export const litStand = (toys: Diorama, x: number, y: number, wide: number, style: Crowd & { step?: Skin }): void => {
    const rows = 4;
    tribune(toys, x, y, wide, rows, { size: 0.72, gap: 13.4, deep: 12.6, rise: 7.4, full: 0.92, wears: ["trousers"], builds: [1, 1, 2], ...style });
    for (const side of sides) toys.loose.box(plank, x + side * (wide / 2 + 5), y - rows * 6.3, 0, 3, rows * 12.6 + 4, rows * 7.4 + 9, 1);
};
