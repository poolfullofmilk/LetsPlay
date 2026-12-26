import { clay, gloss, mixed, pupil, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { flatToy, standing } from "./Front.ts";
import { colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const insetOf = (loop: readonly Flat[]): ((x: number, y: number) => number) => {
    const soft = 9;
    const edges = loop.map(([ax, ay], corner) => {
        const [bx, by] = loop[(corner + 1) % loop.length];
        const long = Math.hypot(bx - ax, by - ay);
        return [ax, ay, (bx - ax) / long, (by - ay) / long] as const;
    });
    return (x, y) => -Math.log(edges.reduce((sum, [ax, ay, wayX, wayY]) => sum + Math.exp((wayY * (x - ax) - wayX * (y - ay)) / soft), 0)) * soft;
};

interface Field {
    loop: readonly Flat[];
    kind: Kind;
    high: number;
    step: Flat;
    toneAt: (x: number, y: number, inset: number) => string;
    upAt?: (x: number, y: number, inset: number) => number;
    rim?: number;
}
export const layField = ({ loose }: Diorama, { loop, kind, high, step: [wide, deep], toneAt, upAt, rim = 9 }: Field): void => {
    const [xs, ys] = [loop.map(([x]) => x), loop.map(([, y]) => y)];
    const [left, top] = [Math.min(...xs) - 8, Math.min(...ys) - 8];
    const [columns, rows] = [Math.ceil((Math.max(...xs) + 8 - left) / wide) + 1, Math.ceil((Math.max(...ys) + 8 - top) / deep) + 1];
    const inset = insetOf(loop);
    const ins = new Float32Array(columns * rows);
    const ups = ins.map((_, at) => {
        const [x, y] = [left + (at % columns) * wide, top + Math.floor(at / columns) * deep];
        const far = inset(x, y) + 5 * lumps(x / 40, y / 40, 3);
        ins[at] = far;
        return -7 + (high + 7) * smooth(-5, rim, far) + (upAt && far > 0 ? upAt(x, y, far) * smooth(2, 14, far) : 0);
    });
    const up = (column: number, row: number) => ups[Math.min(rows - 1, Math.max(0, row)) * columns + Math.min(columns - 1, Math.max(0, column))];
    loose.wear({ kind, colour: "#ffffff" });
    loose.weave(columns, rows, (column, row) => {
        const [x, y] = [left + column * wide, top + row * deep];
        loose.dye(colourOf(toneAt(x, y, ins[row * columns + column])));
        loose.corner(x, y, up(column, row), (up(column - 1, row) - up(column + 1, row)) * deep, (up(column, row - 1) - up(column, row + 1)) * wide, 2 * wide * deep);
    });
};

export const maize = (variant: number): Mould =>
    model(`farm maize ${variant % 5}`, (mould) => {
        const kind = variant % 5;
        for (let stalk = 0; stalk < 4; stalk++) {
            const [x, y] = [stalk * 14.4 - 21.6 + 5 * luck(stalk, kind), 5 * luck(kind, stalk + 5) - 2.5];
            const high = 27 + 9 * luck(stalk, kind + 3);
            mould.tube(clay("#86a04a"), [[x, y, -1], [x + 0.6, y, high * 0.6], [x + 1.4, y, high]], (share) => 1.6 - 0.8 * share, 5);
            for (let leaf = 0; leaf < 5; leaf++) {
                const [turn, up, long] = [leaf * 2.5 + stalk + kind, high * (0.24 + 0.16 * leaf), 12 + 4 * luck(leaf, stalk + kind)];
                mould.sheet({ kind: "clay", colour: ["#6f9e3e", "#8bb84c", "#5b8a36"][(leaf + stalk) % 3], tint: 1 }, 3, 6, (across, along) => {
                    const [out, aside] = [along * long, (across - 0.5) * 5 * Math.sin(Math.min(1, 0.16 + along * 0.84) * Math.PI) ** 0.8];
                    return [x + Math.cos(turn) * out - Math.sin(turn) * aside, y + Math.sin(turn) * out + Math.cos(turn) * aside, up + 8 * along - 15 * along * along + Math.abs(across - 0.5) * 2.4];
                }, -1);
            }
            mould.ball(clay("#f3cb4e"), x + 2, y + 1.6, high * 0.62, 1.8, 1.8, 3.8);
            for (const way of [-1, 0, 1]) mould.tube(clay("#e0bd72"), [[x + 1.4, y, high - 1], [x + 1.4 + way * 2.6, y, high + 7 - Math.abs(way) * 1.6]], 0.7, 4);
        }
    });

export const appleTree = (variant: number): Mould =>
    model(`farm apple ${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const bark: Skin = { kind: "stone", colour: "#7d5a40" };
        mould.tube(bark, [[0, 0, -2], [1, 0, 10], [0, 0, 24]], (share) => 5 - 1.6 * share + 2 * (1 - share) ** 6, 9);
        const clumps: Vec[] = [[0, 0, 40]];
        for (let clump = 0; clump < 6; clump++) clumps.push([Math.cos(clump * 1.05 + kind) * 15, Math.sin(clump * 1.05 + kind) * 14, 31 + 7 * luck(clump, kind)]);
        for (const [clump, [x, y, z]] of clumps.entries()) mould.blob({ kind: "foliage", colour: ["#ffffff", "#e9efdc", "#f6f8ea"][clump % 3], tint: 1 }, x, y, z, clump ? 13 : 17, clump ? 13 : 17, clump ? 11.5 : 15, 0.3, kind * 7 + clump, 1.7, 18);
        for (let fruit = 0; fruit < 15; fruit++) {
            const [turn, lean] = [fruit * 2.4 + kind, 0.25 + 0.75 * luck(fruit, kind + 2)];
            mould.ball(gloss(fruit % 4 ? "#d8392f" : "#e8a33a"), Math.cos(turn) * 27 * lean, Math.sin(turn) * 26 * lean, 30 + 25 * Math.sqrt(Math.max(0, 1 - lean * lean)), 2.7);
        }
        for (let fallen = 0; fallen < 3; fallen++) mould.ball(gloss("#d8392f"), Math.cos(fallen * 2 + kind) * 26, Math.sin(fallen * 2 + kind) * 22, 2, 2.6);
    });

export const layRails = (toys: Diorama, left: number, right: number, y: number): void => {
    const { loose } = toys;
    toys.lane({ kind: "sand", colour: "#8d8478" }, [[left, y], [(left + right) / 2, y], [right, y]], [[-31, -2], [-25, 2.6], [25, 2.6], [31, -2]]);
    for (let stone = 0; stone < (right - left) / 7; stone++) loose.blob({ kind: "stone", colour: ["#a39a8c", "#7d766d", "#b5ab9a"][stone % 3] }, left + luck(stone, 4) * (right - left), y - 25 + 50 * luck(stone, 7), 2.6, 2.6 + 1.6 * luck(stone, 9), 2.4, 1.8, 0.2, stone, 1.4, 6);
    for (let at = left; at < right; at += 17) loose.box({ kind: "wood", colour: ["#7b5a42", "#6b4d38", "#886650"][Math.abs(Math.round(at / 17)) % 3], along: 1 }, at, y + luck(at, 1), 1.6, 8.4, 41, 3.4, 0.8);
    for (const side of sides) loose.box({ kind: "metal", colour: "#aab4bd" }, (left + right) / 2, y + side * 11.6, 5, right - left, 3, 3.6, 0.8);
};

export const telegraphPole = (): Mould =>
    model("farm telegraph pole", (mould) => {
        const wood: Skin = { kind: "wood", colour: "#7d5c44", along: 2 };
        mould.tube(wood, [[0, 0, -3], [0, 0, 92]], (share) => 2.7 - 0.7 * share, 8);
        for (const z of [84, 74]) {
            mould.box(wood, 0, 1.6, z, 34, 3, 3.4, 0.8);
            for (const x of [-14, -7, 7, 14]) mould.lathe(gloss("#8fc4c0"), x, 1.6, z + 3, eased([[0, 0], [1.6, 0], [1.4, 3], [0, 3.6]], 0.5), 8);
        }
    });

export const driveIn = { wide: 300, high: 150 } as const;
export const layScreen = (toys: Diorama, x: number, y: number, up: number, night: boolean): void => {
    const { loose } = toys;
    const [wide, high] = [driveIn.wide, driveIn.high];
    const wood: Skin = { kind: "wood", colour: "#8a6448" };
    for (const at of [-128, -44, 44, 128]) {
        loose.tube(wood, [[x + at, y + 20, 0], [x + at, y + 4, up * 0.72]], 4.4, 8);
        loose.tube(wood, [[x + at, y - 46, 0], [x + at, y - 8, up]], 3.6, 8);
    }
    for (const at of [-86, 0, 86]) for (const way of sides) loose.tube(wood, [[x + at - way * 40, y + 18, 6], [x + at + way * 40, y + 6, up * 0.56]], 2, 6);
    toys.facing(x, y, up, () => {
        loose.box({ kind: "painted", colour: "#a8463c" }, 0, 0, -9, wide + 26, high + 26, 8, 6);
        loose.box({ kind: "painted", colour: "#f0dfb8" }, 0, 0, -2, wide + 10, high + 10, 3, 4);
        loose.box({ kind: "painted", colour: night ? "#5d6a8c" : "#f4efe2" }, 0, 0, 0, wide, high, 2, 3);
        for (let bulb = 0; bulb < 62; bulb++) {
            const [long, tall] = [wide + 19, high + 19];
            const share = (bulb / 62) * 2 * (long + tall);
            const [atX, atY] = share < long ? [share, 0] : share < long + tall ? [long, share - long] : share < 2 * long + tall ? [2 * long + tall - share, tall] : [0, 2 * (long + tall) - share];
            loose.ball(night ? { kind: "glow", colour: bulb % 2 ? "#ffd98a" : "#ffb25c", glow: 1 } : gloss("#fff1cf"), atX - long / 2, atY - tall / 2, 1.4, 2.7);
        }
    });
};
const reel = (mould: Mould, colour: string, loop: readonly Flat[], z = 1): void => mould.slab({ kind: "painted", colour }, [loop], z, 1.4, 0.5);
const oval = (x: number, y: number, wide: number, high: number, from = 0, to = whole): Flat[] => Array.from({ length: 30 }, (_, step) => [x + Math.cos(from + ((to - from) * step) / 29) * wide, y + Math.sin(from + ((to - from) * step) / 29) * high] as const);
const boxed = (left: number, top: number, right: number, bottom: number): Flat[] => [[left, top], [right, top], [right, bottom], [left, bottom]];
export const films = 3;
export const filmToy = (scene: number): Wanted => flatToy(`farm film ${scene}`, [driveIn.wide + 6, driveIn.high + 6, 6], (mould) => {
    const [halfWide, halfHigh] = [driveIn.wide / 2 - 1, driveIn.high / 2 - 1];
    const [paper, soft, grey, ink] = [["#c9cfc2", "#94a19d", "#6d7c7d", "#2b363f"], ["#dccbb0", "#b59f80", "#8a7060", "#3b2f30"], ["#cdd6e0", "#95a5b9", "#667a94", "#223049"]][scene];
    mould.box({ kind: "painted", colour: soft }, 0, 0, -1, halfWide * 2, halfHigh * 2, 1.6, 3);
    if (scene === 0) {
        reel(mould, paper, oval(74, -30, 24, 24));
        reel(mould, grey, [...oval(-90, 96, 120, 62, Math.PI * 1.16, Math.PI * 1.9), [12, halfHigh], [-halfWide, halfHigh]]);
        reel(mould, ink, [[-halfWide, 46], [-60, 38], [30, 47], [halfWide, 40], [halfWide, halfHigh], [-halfWide, halfHigh]], 2);
        reel(mould, paper, [[-32, -20], [-8, -20], [22, 44], [-62, 44]], 2.4);
        reel(mould, ink, oval(-20, -26, 46, 10), 3.4);
        reel(mould, grey, oval(-20, -34, 20, 15, Math.PI, whole), 3);
        for (const lamp of [-2, -1, 0, 1, 2]) mould.ball({ kind: "painted", colour: paper }, -20 + lamp * 16, -25 + Math.abs(lamp), 5.6, 2.4);
        reel(mould, ink, oval(-20, 16, 13, 6.4), 4.2);
        reel(mould, ink, oval(-5, 11, 6, 4.6), 4.2);
        for (const leg of [-10, -5, 4, 9]) mould.tube({ kind: "painted", colour: ink }, [[-20 + leg, 18, 5], [-20 + leg * 1.3, 29, 5]], 1.5, 6);
    }
    if (scene === 1) {
        reel(mould, paper, Array.from({ length: 40 }, (_, step): Flat => { const turn = (step / 40) * whole; return [4.2 * 16 * Math.sin(turn) ** 3 * 0.98, -4 - 3.7 * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn))]; }));
        for (const side of sides) {
            reel(mould, ink, [...oval(side * 36, 76, 30, 42, Math.PI, whole)], 2);
            reel(mould, side < 0 ? grey : ink, oval(side * 25, 14, 20, 22), 2.6);
            reel(mould, side < 0 ? ink : grey, side < 0 ? [...oval(-27, 6, 26, 17, Math.PI, whole), [2, 8], [-58, 8]] : [...oval(27, 2, 21, 14, Math.PI, whole), ...oval(42, 14, 8, 24, 0, Math.PI)], 3.4);
        }
        reel(mould, ink, oval(0, 16, 6, 5), 2.4);
    }
    if (scene === 2) {
        reel(mould, ink, boxed(-halfWide, -halfHigh, halfWide, halfHigh));
        for (let star = 0; star < 26; star++) mould.ball({ kind: "painted", colour: paper }, (luck(star, 3) - 0.5) * 280, (luck(star, 8) - 0.5) * 130, 2, 0.9 + luck(star, 1));
        reel(mould, soft, oval(88, 78, 92, 56, Math.PI, whole), 2.4);
        for (const [x, y, size] of [[60, 48, 11], [98, 40, 7], [118, 62, 12]] as const) reel(mould, grey, oval(x, y, size, size * 0.6), 3.2);
        mould.within(placed(moved(-34, 2, 3), spun(-0.7)), () => {
            reel(mould, paper, [...oval(0, -20, 15, 32, Math.PI, whole), [15, 26], [-15, 26]]);
            for (const side of sides) reel(mould, grey, [[side * 14, 6], [side * 29, 32], [side * 14, 26]]);
            reel(mould, ink, oval(0, -12, 6.4, 6.4), 2.4);
            reel(mould, soft, [[-9, 28], [9, 28], [0, 56]], 0.6);
        });
    }
});

export const freightLong = 66;
export const freightToy = (part: number, isNight: boolean): Wanted => ({ key: `farm freight ${part} ${isNight}`, box: [116, 86, 16, 6], build: ({ loose }) => {
    const paint = (colour: string): Skin => ({ kind: "enamel", colour });
    const iron: Skin = { kind: "painted", colour: "#3b434f" };
    const lain = (x: number, z: number, shape: () => void): void => loose.within(placed(moved(x, 0, z), spun(Math.PI / 2, 1)), shape);
    for (const x of part ? [-20, -10, 10, 20] : [-22, -9, 4, 20]) for (const side of sides) loose.within(placed(moved(x, side * 12, part || x > 10 ? 5 : 7.4), spun((-side * Math.PI) / 2, 0)), () => loose.post(paint("#4a5361"), 0, 0, -2, part || x > 10 ? 5 : 7.4, 3.6, 1));
    loose.box(iron, 0, 0, 7, freightLong - 6, 22, 4, 1.4);
    loose.box(iron, 32, 0, 8, 9, 4, 3, 1);
    if (part === 0) {
        lain(-8, 24, () => {
            loose.lathe(paint("#3f4a5c"), 0, 0, 0, eased([[0, 0], [11.4, 0], [11.4, 37], [9, 40], [0, 40]], [0, 1, 2, 2, 0]), 28);
            for (const band of [9, 20, 31]) loose.lathe(paint("#d9ac4a"), 0, 0, band, eased([[11, 0], [12.2, 0], [12.2, 1.8], [11, 1.8]], 0.5), 28);
        });
        loose.lathe(iron, 24, 0, 33, eased([[0, 0], [4, 0], [3.4, 10], [7, 17], [5, 19], [0, 19]], [0, 0.6, 2, 1.2, 1, 0]), 20);
        loose.lathe(paint("#d9ac4a"), 9, 0, 34, eased([[0, 0], [5, 0], [4, 5], [0, 7]], [0, 0.6, 2, 0]), 18);
        loose.box(paint("#b8402f"), -20, 0, 10, 24, 29, 26, 2.4);
        loose.box(iron, -20, 0, 36, 30, 35, 4, 2);
        for (const side of sides) loose.box({ kind: "glow", colour: "#ffd98a", glow: isNight ? 0.9 : 0.15 }, -20, side * 14.4, 21, 12, 1.6, 10, 1.2);
        loose.box(paint("#b8402f"), 34, 0, 3, 8, 27, 7, 1.6);
        lain(33, 27, () => loose.ball({ kind: "glow", colour: "#fff0b8", glow: isNight ? 1.3 : 0.4 }, 0, 0, 1, 4, 4, 3));
        return;
    }
    if (part === 1) {
        loose.box({ kind: "wood", colour: "#8a5f42", along: 1 }, 0, 0, 10, freightLong - 8, 28, 13, 1.6);
        for (const x of [-24, -8, 8, 24]) for (const side of sides) loose.box(iron, x, side * 14, 9, 3, 2, 15, 0.8);
        for (let ear = 0; ear < 60; ear++) loose.ball(clay(["#f3cb4e", "#e8b63a", "#f7da78"][ear % 3]), (luck(ear, 3) - 0.5) * 50, (luck(ear, 6) - 0.5) * 21, 22 + 7 * luck(ear, 9), 4.4, 3, 2.6);
    } else if (part === 2) {
        lain(-27, 23, () => {
            loose.lathe(paint("#c9ced3"), 0, 0, 0, eased([[0, -2], [8, -1], [13, 4], [13, 50], [8, 55], [0, 56]], [0, 4, 4, 4, 4, 0]), 28);
            for (const band of [13, 40]) loose.lathe(paint("#b8402f"), 0, 0, band, eased([[12.6, 0], [13.8, 0], [13.8, 3], [12.6, 3]], 0.5), 28);
        });
        loose.lathe(iron, 0, 0, 34, eased([[0, 0], [6, 0], [6, 5], [0, 6]], [0, 0.6, 1.4, 0]), 18);
    } else {
        const tone = part === 3 ? "#4f7f6a" : "#b8402f";
        for (let board = 0; board < 9; board++) loose.box(paint(board % 2 ? tone : mixed(tone, "#ffffff", 0.08)), (board - 4) * 6.4, 0, 10, 6.3, 27, 24, 0.8);
        loose.box(paint(part === 3 ? "#6d7780" : "#59636f"), 0, 0, 34, freightLong - 4, 32, 4, 2);
        loose.box(paint("#e6d9bb"), 0, 14, 12, 15, 2, 19, 1);
        if (part === 4) {
            loose.box(paint(tone), -4, 0, 37, 22, 22, 10, 2);
            loose.box(paint("#59636f"), -4, 0, 46, 28, 27, 3, 1.4);
            for (const x of [-22, 22]) loose.box({ kind: "glow", colour: "#ffd98a", glow: isNight ? 0.9 : 0.15 }, x, 14, 19, 8, 1.6, 8, 1);
        }
    }
} });

const saucerPhases = 3;
const hull = ({ loose }: Diorama, phase: number): void => {
    const steel: Skin = { kind: "metal", colour: "#c9d3de" };
    loose.lathe(steel, 0, 0, 0, eased([[0, -13], [17, -13], [30, -8], [64, 1], [67, 4.4], [63, 8], [40, 14], [27, 18], [0, 18]], [0, 1, 4, 3, 2, 3, 6, 1, 0]), 72);
    for (const [reach, z] of [[52, 11.6], [36, 15.6]] as const) loose.tube({ kind: "metal", colour: "#8794a6" }, ringOf(reach, z, 64), 0.9, 6);
    for (let seam = 0; seam < 14; seam++) loose.tube({ kind: "metal", colour: "#8794a6" }, [[Math.cos(seam * 0.449) * 37, Math.sin(seam * 0.449) * 37, 15.4], [Math.cos(seam * 0.449) * 62, Math.sin(seam * 0.449) * 62, 8.6]], 0.6, 5);
    for (let lamp = 0; lamp < 15; lamp++) {
        const [turn, isLit] = [(lamp / 15) * whole + 0.2, (lamp + phase) % saucerPhases === 0];
        loose.lathe({ kind: "metal", colour: "#6d7a8d" }, Math.cos(turn) * 58, Math.sin(turn) * 58, 8.4, eased([[0, 0], [5.6, 0], [4.8, 2], [0, 2.4]], 0.8), 14);
        loose.ball(isLit ? { kind: "glow", colour: "#fff0b8", glow: 1.2 } : gloss("#e9704a"), Math.cos(turn) * 58, Math.sin(turn) * 58, 10.8, 4);
    }
    loose.tube({ kind: "enamel", colour: "#5f8fd6" }, ringOf(27, 18.4, 48), 2.6, 9);
    loose.lathe({ kind: "felt", colour: "#3a4663" }, 0, 0, 17, eased([[0, 1.6], [25, 1.6], [25, 0]], 0.4), 40);
    const skin = clay("#8fcf5a");
    loose.blob(skin, 0, 0, 23, 9, 7.6, 9, 0, 0, 1, 20);
    loose.ball(skin, 0, 1, 37, 14.4, 11.4, 11);
    for (const side of sides) {
        loose.within(placed(moved(side * 5.6, 10.6, 37.6), spun(side * -0.4)), () => {
            loose.ball(pupil, 0, 0, 0, 3.7, 2.1, 5);
            loose.ball({ kind: "enamel", colour: "#ffffff" }, -1.2, 1.7, 2, 1.1);
        });
        loose.tube(skin, [[side * 6, 0, 45], [side * 10, 0, 53], [side * 13, 0, 56]], 1.1, 6);
        loose.ball(clay("#f2c84b"), side * 13.4, 0, 56.6, 2.7);
        loose.tube(skin, [[side * 7, 3, 26], [side * 14, 8, 27], [side * 15, 13, 22]], 2.2, 8);
    }
    loose.tube(clay("#4a7a34"), [[-3.6, 11.6, 32.6], [0, 12.4, 31.4], [3.6, 11.6, 32.6]], 0.7, 5);
    for (const side of sides) loose.ball(gloss(side < 0 ? "#d8463c" : "#f2c84b"), side * 15, 15, 21, 2.6);
};
export const saucers: readonly Wanted[] = Array.from({ length: saucerPhases }, (_, phase): Wanted => ({ key: `farm saucer ${phase}`, box: [170, 130, 34], floats: true, build: standing((toys) => hull(toys, phase), 0.36) }));
export const saucerToy = (now: number): Wanted => saucers[Math.floor(now / 150) % saucerPhases];
