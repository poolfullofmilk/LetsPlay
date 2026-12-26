import { seeded } from "../Random.ts";
import { bone, both, clay, egg, eyes, gloss, pupil, sculpt, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf, shine, softly } from "./Outdoors.ts";
import { brass, formed, luck, whole } from "./Props.ts";

const own: Skin = { kind: "metal", colour: "#ffffff", tint: 1 };
const shown = (name: string, shape: (mould: Mould) => void): Mould => model(`strong ${name}`, (mould) => mould.within(spun(-Math.PI / 2, 0), () => shape(mould)));

export const goldBar = (): Mould =>
    shown("goldBar", (mould) => {
        mould.slab(own, [softly([[-25, 0], [25, 0], [19.5, -24], [-19.5, -24]], 3.4)], -50, 100, 3.4);
        mould.lathe(own, 0, -11.4, 49.2, eased([[0, 0], [7.4, 0], [7.2, 1.8], [5.4, 1.8], [5.2, 0.8], [0, 0.8]], [0, 0.6, 0.6, 0.3, 0.3, 0]), 22);
    });
const goldTones = ["#ffc040", "#f7b236", "#ffcb58"];
export const stacked = (toys: Diorama, x: number, y: number, z: number, rows: readonly number[], size: number, seed: number): void => {
    for (const [level, count] of rows.entries()) for (let bar = 0; bar < count; bar++) {
        const at = seed + level * 7 + bar;
        toys.copy(goldBar(), placed(moved(x + (bar - (count - 1) / 2) * 54 * size + (luck(at, 1) - 0.5) * 2, y + (luck(at, 2) - 0.5) * 12, z + level * 24.6 * size), spun((luck(at, 3) - 0.5) * 0.06), sized(size)), goldTones[at % 3]);
    }
};
export const cog = (mould: Mould): void => {
    const teeth = Array.from({ length: 10 }, (_, tooth) => [[-0.15, 53], [-0.11, 64], [0.11, 64], [0.15, 53]].map(([off, far]): Flat => [Math.cos(tooth * (whole / 10) + off) * far, Math.sin(tooth * (whole / 10) + off) * far])).flat();
    mould.slab({ kind: "metal", colour: "#c07a45" }, [softly(teeth, 3.4), ringOf(12, 0, 24).slice(1).map(([x, y]): Flat => [x, y])], 0, 20, 4);
    mould.lathe({ kind: "metal", colour: "#8f5a35" }, 0, 0, 18, eased([[42, 0], [42, 5], [30, 5], [30, 0]], [0, 2, 2, 0]), 44);
    mould.lathe(brass, 0, 0, 10, eased([[0, 0], [15, 0], [15, 16], [0, 18]], [0, 1, 4, 0]), 26);
};

export const strapHinge = (mould: Mould, skin: Skin): void => {
    for (const side of [-1, 1]) {
        mould.slab(skin, [softly([[side * 6, -31], [side * 62, -31], [side * 62, 31], [side * 6, 31]], [2, 9, 9, 2])], 6, 14, 4);
        for (const y of [-19, 19]) for (const x of [28, 49]) mould.ball(brass, side * x, y, 20, 4.4, 4.4, 3);
    }
    for (const y of [-30, 0, 30]) mould.within(placed(moved(0, y, 24), spun(Math.PI / 2, 0)), () => mould.lathe(skin, 0, 0, -14, eased([[0, 0], [y ? 16 : 18, 0], [y ? 16 : 18, 28], [0, 28]], [0, 4, 4, 0]), 26));
};
export const leaned = (mould: Mould, from: Vec, to: Vec, half: number, rungs: number): void => {
    const ash: Skin = { kind: "wood", colour: "#a8743f" };
    const rail = (side: number, share: number): Vec => [from[0] + (to[0] - from[0]) * share + side * half * (1 - share * 0.15), from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * share];
    for (const side of [-1, 1]) mould.tube(ash, [rail(side, 0), rail(side, 0.5), rail(side, 1)], half * 0.16, 10);
    for (let rung = 1; rung <= rungs; rung++) mould.tube(ash, [rail(-1, rung / (rungs + 1)), rail(1, rung / (rungs + 1))], half * 0.105, 8);
};
export const rubble = (mould: Mould, x: number, y: number, tones: readonly string[], seed: number): void => {
    const random = seeded(seed);
    mould.blob({ kind: "clay", colour: "#75553b" }, x, y - 6, 0, 104, 58, 26, 0.3, 4, 2, 40);
    for (let piece = 0; piece < 26; piece++) {
        const [turn, far] = [random() * whole, Math.sqrt(random())];
        const [px, py, reach] = [x + Math.cos(turn) * far * 128, y + 4 + Math.sin(turn) * far * 58, 7 + random() * 12 * (1.4 - far)];
        const z = 22 * Math.max(0, 1 - far * 1.1);
        if (piece % 3) mould.blob({ kind: "stone", colour: tones[piece % tones.length] }, px, py, z + reach * 0.4, reach * 1.2, reach, reach * 0.8, 0.34, piece, 1.8, 14);
        else mould.within(placed(moved(px, py, z), spun(random() * 3), spun(random() * 0.5, 0)), () => mould.box({ kind: "clay", colour: ["#9a523b", "#87442f"][piece % 2] }, 0, 0, 0, 30, 15, 12, 2.6));
    }
};

export type Edge = (row: number) => number;
export const bent = (x: number, y: number, wide: number, high: number, side: number, rough = 0): Edge => (row) => {
    const share = (row - y) / high;
    return Math.abs(share) < 1 ? x + side * (wide * Math.sqrt(1 - share * share) + rough * lumps(row / 9, side * 4, 3)) : x;
};
export const coursed = (mould: Mould, tones: readonly string[], top: number, bottom: number, left: Edge, right: Edge, seed: number): void => {
    const rows = Array.from({ length: 7 }, (_, step) => top + 2.5 + ((bottom - top - 5) * step) / 6);
    const [from, to] = [Math.max(...rows.map(left)), Math.min(...rows.map(right))];
    if (to - from < 7) return;
    const count = Math.max(1, Math.round((to - from) / 138 + luck(seed, 9) * 0.5 - 0.25));
    const joints = Array.from({ length: count - 1 }, (_, joint) => from + ((to - from) * (joint + 1 + (luck(seed, joint) - 0.5) * 0.4)) / count);
    for (let stone = 0; stone < count; stone++) {
        const side = (edge: Edge | undefined, joint: number, inset: number): Flat[] => (edge ? rows : [rows[0], rows[6]]).map((row): Flat => [(edge ? edge(row) : joints[joint]) + inset, row]);
        const outline = [...side(stone ? undefined : left, stone - 1, 2.5).reverse(), ...side(stone < count - 1 ? undefined : right, stone, -2.5)];
        mould.slab({ kind: "stone", colour: tones[(seed + stone * 2) % tones.length] }, [softly(outline, 7)], -40, 40 + luck(seed + stone, 3) * 7, 7);
    }
};
export const burrow = (mould: Mould, { x, y, wide, high }: { x: number; y: number; wide: number; high: number }, edgeOf: (side: number, grown: number) => Edge): void => {
    for (let row = y - high + 4, course = 0; row < y + high; row += 17, course++) for (const side of [-1, 1]) {
        const edge = edgeOf(side, 14)(row);
        mould.box({ kind: "clay", colour: ["#8f4a35", "#a0563d", "#7f412f"][(course + side + 3) % 3] }, edge - side * luck(course, side + 5) * 19, row, -74, 38, 14.6, 30 + luck(course, side) * 8, 2.6);
    }
    const [near, deep] = [colourOf("#7d5638"), colourOf("#130c09")];
    formed(mould, "clay", 44, 20, (around, share) => {
        const turn = around * whole;
        const reach = share > 0.94 ? 0 : (1 - share * 0.6) * (1 + 0.3 * lumps(Math.cos(turn) * 2.4, Math.sin(turn) * 2.4, share * 7));
        return [x - share ** 1.6 * 64 + Math.cos(turn) * (wide + 24) * reach, y - share * 6 + Math.sin(turn) * (high + 24) * reach, -60 - share * 430];
    }, (_, share) => blend(near, deep, smooth(0.3, 0.88, share)));
    const wood: Skin = { kind: "wood", colour: "#94683f" };
    for (const side of [-1, 1]) mould.within(placed(moved(x + side * 66, y + 18, -96), spun(side * 0.05)), () => mould.box({ ...wood, along: 1 }, 0, 0, -8, 15, 190, 16, 4));
    mould.within(placed(moved(x, y - 74, -96), spun(0.03)), () => mould.box({ ...wood, along: 0 }, 0, 0, -9, 168, 17, 19, 4));
};
export const caveHelmet = (): Mould =>
    model("strong caveHelmet", (mould) => {
        const shell: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        mould.lathe(shell, 0, 0, 0, eased([[0, 0], [21, 0], [22.4, 1.6], [17.6, 3.6], [16.6, 9], [11, 16.4], [0, 18.6]], [0, 0.8, 0.8, 2, 5, 6, 0]), 44);
        for (const aside of [-5, 0, 5]) mould.tube(shell, Array.from({ length: 11 }, (_, step): Vec => [Math.cos(0.35 + step * 0.244) * 15.6, aside, 4 + Math.sin(0.35 + step * 0.244) * (15.2 - Math.abs(aside) * 0.16)]), 1.2, 6);
        mould.tube({ kind: "clay", colour: "#4a3b35" }, ringOf(17.6, 5.4, 34), 1.1, 6);
        mould.within(placed(moved(15.6, 0, 9.4), spun(Math.PI / 2 - 0.12, 1)), () => {
            mould.lathe({ kind: "enamel", colour: "#3a4348" }, 0, 0, -1, eased([[0, 0], [5, 0], [7, 6], [6, 7], [5.6, 5.6], [0, 5.6]], [0, 1, 0.8, 0.4, 0.3, 0]), 26);
            mould.lathe(shine(true, "#ffe9b0", 0.3), 0, 0, 4.8, [[5.6, 0, 0, 1], [0, 1, 0, 1]], 24);
        });
    });

const grids = [[2, 2], [3, 2], [1, 1], [2, 1]] as const;
export const lockers = (variant: number): Mould =>
    shown(`lockers${variant % 4}`, (mould) => {
        const [columns, rows] = grids[variant % 4];
        const [wide, high] = [246 / columns, 124 / rows];
        for (let place = 0; place < columns * rows; place++) {
            const [x, y] = [((place % columns) + 0.5) * wide - 123, (Math.floor(place / columns) + 0.5) * high - 62];
            mould.box({ kind: "painted", colour: "#ffffff", tint: 1 }, x, y, -9, wide - 5, high - 5, 11 + luck(place, variant) * 1.4, 4);
            mould.slab({ kind: "painted", colour: "#ffffff", tint: 1 }, [softly([[x - wide / 2 + 9, y - high / 2 + 9], [x + wide / 2 - 9, y - high / 2 + 9], [x + wide / 2 - 9, y + high / 2 - 9], [x - wide / 2 + 9, y + high / 2 - 9]], 5)], 0, 5, 2.4);
            for (const side of rows > 1 ? [0] : [-1, 1]) mould.box({ kind: "metal", colour: "#8f9a9d" }, x - wide / 2 + 3, y + side * high * 0.28, 0, 6, rows > 1 ? 18 : 24, 6, 2.6);
            mould.box({ kind: "paper", colour: "#c9b07c" }, x - (rows > 1 ? 0.12 : 0) * wide, y - high * (rows > 1 ? 0.16 : 0.27), 4, rows > 1 ? 24 : 40, rows > 1 ? 9 : 14, 2, 1);
            const [lockX, lockY] = rows > 1 ? [x + wide * 0.24, y + high * 0.12] : [x + (columns > 1 ? wide * 0.22 : 0), y + high * 0.12];
            const reach = rows > 1 ? 7 : columns > 1 ? 10 : 20;
            mould.lathe(brass, lockX, lockY, 3, eased([[0, 0], [reach, 0], [reach, 4], [reach * 0.7, 6], [0, 6]], [0, 0.8, 1.6, 1, 0]), 28);
            if (columns > 1) mould.box({ kind: "clay", colour: "#2c2622" }, lockX, lockY, 8.6, 2.2, reach * 0.9, 1, 0.4);
            else for (let spoke = 0; spoke < 3; spoke++) {
                const turn = spoke * (whole / 3) + 0.4;
                mould.tube(brass, [[lockX, lockY, 12], [lockX + Math.cos(turn) * 30, lockY + Math.sin(turn) * 30, 13]], 3, 9);
                mould.ball(brass, lockX + Math.cos(turn) * 31, lockY + Math.sin(turn) * 31, 13, 5, 5, 5);
            }
        }
    });

const cream = clay("#dcc6a0");
const brown = clay("#9a5a32");
export const hound = (): Mould =>
    model("strong hound", (mould) =>
        sculpt(mould, cream, 1.5, [
            egg(-22, 0, 24, 25, 24, 23, 6), bone([-16, 0, 30], [12, 0, 60], 24, 19, 6), egg(13, 0, 50, 15, 17, 19, 6), bone([12, 0, 60], [19, 0, 76], 16, 14, 6),
            ...both((side) => [egg(-10, side * 17, 18, 21, 11, 18, 5), egg(8, side * 20, 6, 13, 7.6, 6.4, 3), bone([17, side * 10, 46], [25, side * 11, 9], 8.6, 7.6, 4), egg(29, side * 11, 6, 11, 8.4, 6.6, 3)]),
        ], [{ skin: brown, lumps: [egg(-20, 0, 52, 28, 27, 24, 0), egg(-34, 0, 26, 16, 26, 20, 0), ...both((side) => [egg(-14, side * 26, 26, 14, 9, 13, 0)])] }]),
    );
export const houndHead = (): Mould =>
    model("strong houndHead", (mould) => {
        sculpt(mould, cream, 1.3, [egg(0, 0, 0, 19, 18.5, 17.5, 4), egg(17, 0, -6, 14, 12, 10, 5), ...both((side) => [egg(15, side * 6.4, -12, 9.4, 6.4, 8, 3)]), egg(12, 0, -17, 10, 7, 4.4, 2)], [
            { skin: brown, lumps: both((side) => [egg(-3, side * 14, 4, 18, 11, 17, 0)]) },
            { skin: clay("#8c4038"), lumps: [egg(22, 0, -17.6, 12, 7, 3, 0)] },
        ]);
        for (const side of sides) mould.within(placed(moved(-3, side * 17, 5), spun(side * -0.28, 0), spun(0.12, 1)), () => sculpt(mould, clay("#7c4427"), 1.3, [egg(0, 0, -13, 8.6, 4, 16, 3), egg(0, side * -1, -1, 6, 4, 6, 3)]));
        eyes(mould, [0, 0, 0], [18.6, 17.8, 17], 0.5, 0.2, 3.1);
        mould.blob(pupil, 30, 0, -1.6, 4.4, 5.6, 4, 0, 0, 1, 16);
        mould.within(placed(moved(-1, 0, 12.6), spun(0.1, 1)), () => {
            const cloth: Skin = { kind: "felt", colour: "#2c4a78" };
            mould.lathe(cloth, 0, 0, 0, eased([[0, 0], [16.4, 0], [16.4, 8], [25, 15], [23.6, 20], [0, 22]], [0, 0.6, 3, 4, 3, 0]), 44);
            mould.tube(brass, ringOf(16.8, 5.6, 40), 0.9, 6);
            mould.ball(gloss("#23262c"), 14.4, 0, 1.4, 14, 14.6, 2.2);
            mould.within(placed(moved(20.4, 0, 12), spun(Math.PI / 2 - 0.6, 1)), () => mould.lathe(brass, 0, 0, -1, eased([[0, 0], [5, 0], [4.4, 2], [0, 2.8]], [0, 0.6, 1, 0]), 8));
        });
    });
export const wurst = (mould: Mould, spots: readonly Vec[]): void => {
    for (let link = 1; link < spots.length; link++) {
        const [from, to] = [spots[link - 1], spots[link]];
        const part = (share: number): Vec => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * share];
        mould.tube(gloss("#a8482f"), [part(0.2), part(0.5), part(0.8)], 5.6, 12);
        mould.ball(clay("#c9a06a"), ...to, 2.2);
    }
};
export const houndTail = (mould: Mould, wag: number): void => mould.tube(brown, [[-40, 0, 14], [-54, wag * 6, 15], [-66, wag * 18, 24], [-72, wag * 30, 38]], (share) => 6.4 - 2.6 * share, 10);
