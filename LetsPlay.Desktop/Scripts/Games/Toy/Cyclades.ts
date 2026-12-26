import { clay, gloss, mixed, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { person } from "./Folk.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, softly } from "./Outdoors.ts";
import { archway, blade, facade, formed, luck, whole } from "./Props.ts";
import { scooter } from "./ToyShelf.ts";

export const lime: Skin = { kind: "clay", colour: "#d3c6aa" };
const chalk: Skin = { kind: "clay", colour: "#e6dcc6" };
export const aegean: Skin = { kind: "painted", colour: "#2d6fa6" };
const bark: Skin = { kind: "wood", colour: "#8d6a48" };
const soot = clay("#4a4038");

export const tavernaChair = (): Mould => model("cyclades chair", (mould) => {
    const paint: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
    for (const side of sides) {
        mould.tube(paint, [[side * 8.6, 8, 0], [side * 8.6, 8, 10.4]], 1.6, 6);
        mould.tube(paint, [[side * 8.6, -8, 0], [side * 8.6, -8.4, 13], [side * 9, -10.6, 28]], 1.6, 6);
        mould.tube(paint, [[side * 8.6, 8, 4], [side * 8.6, -8, 4]], 0.9, 5);
    }
    for (const up of [16.4, 21.2, 26]) mould.tube(paint, [[-8.8, -8.2 - (up - 12) * 0.14, up], [0, -9.8 - (up - 12) * 0.14, up + 1], [8.8, -8.2 - (up - 12) * 0.14, up]], 1.5, 6);
    mould.tube(paint, [[-8.6, 8, 5], [8.6, 8, 5]], 0.9, 5);
    mould.box({ kind: "cotton", colour: "#cba765" }, 0, 0, 8.4, 19, 18, 2.8, 1.3);
    for (const way of sides) mould.tube(clay("#a98548"), [[-7.6, way * 7.4, 11.1], [7.6, way * -7.4, 11.1]], 0.6, 5);
});

export const tavernaTable = (tone: string, over: string, glow = 0): Mould => model(`cyclades table ${tone} ${over} ${glow}`, (mould) => {
    mould.post(bark, 0, 0, 0, 2.4, 16);
    mould.lathe(bark, 0, 0, 0, eased([[0, 0], [12, 0], [9, 2.4], [0, 3]], [0, 0.8, 1, 0]), 16);
    const [cloth, hem] = [colourOf(tone), colourOf(mixed(tone, "#f2e3c2", 0.55))];
    formed(mould, "cloth", 72, 9, (across, down) => {
        const [turn, fall] = [across * whole, Math.max(0, down - 0.5) * 2];
        const reach = fall ? 31 + fall * (1.6 + 1.9 * Math.sin(turn * 9)) : down * 62;
        return [Math.cos(turn) * reach, Math.sin(turn) * reach, 17.4 - 0.5 * Math.min(1, fall * 4) - fall * 8.6];
    }, (_, down) => (down > 0.85 ? hem : cloth), true, glow);
    mould.within(spun(0.42), () => mould.box({ kind: "cloth", colour: over, glow }, 0, 0, 17, 38, 38, 1.2, 0.5));
});

const pale = colourOf("#c6d8dd");
export const tumblers = ["#e8a51f", "#d6478f", "#4f9f3c", "#dc4a26", "#2f8fbc"] as const;
export const tumbler = (mould: Mould, kind: number, lean = 0): void => {
    const tone = colourOf(tumblers[kind]);
    const dark = blend(tone, [0.25, 0.08, 0.1], 0.16);
    const level = (x: number): number => 23 + x * lean;
    const round = (what: "enamel" | "glass", rings: readonly (readonly [reach: number, up: number, tone: Vec])[]) => formed(mould, what, 24, rings.length, (across, down) => {
        const place = Math.min(rings.length - 1.001, down * (rings.length - 1));
        const [[from, low], [to, high]] = [rings[Math.floor(place)], rings[Math.floor(place) + 1]];
        const [reach, up] = [from + (to - from) * (place % 1), low + (high - low) * (place % 1)];
        const x = Math.cos(across * whole) * reach;
        return [x, Math.sin(across * whole) * reach, up + (level(x) - 23) * Math.max(0, 1 - Math.abs(up - 23) / 6)];
    }, (_, down) => rings[Math.round(down * (rings.length - 1))][2]);
    round("enamel", [[0, 23, blend(tone, [1, 0.95, 0.85], 0.35)], [7.8, 23, tone], [7.5, 16, tone], [7, 3, dark], [7, 2.4, pale], [6.6, 0, pale], [0, 0, pale]]);
    round("glass", [[7.2, 24, blend(tone, pale, 0.6)], [7.5, 34, pale], [8.4, 34, pale], [7.9, 23, pale]]);
    for (const [x, y, turn] of [[-3, 2, 0.4], [3, 1, 1.1]] as const) mould.within(placed(moved(x, y, 29), spun(turn), spun(0.5, 1)), () => mould.box({ kind: "glass", colour: "#cfe0e6" }, 0, 0, 0, 5, 5, 5, 1));
    mould.tube(clay(of(["#d8463a", "#e8dcc0", "#e8dcc0", "#3f7fae", "#e8b93a"], kind)), [[2, 0, 24], [6.4 + lean * 2, 0, 44]], 1.2, 7);
    if (kind === 0 || kind === 3) mould.within(placed(moved(-7.6, 3, 34), spun(0.4), spun(-Math.PI / 2, 0)), () => { mould.lathe(clay(kind ? "#e98a2c" : "#e8c433"), 0, 0, -1, eased([[0, 0], [6.6, 0], [6.6, 2], [0, 2]], [0, 0.6, 0.6, 0]), 18); mould.lathe(clay(kind ? "#f3b45c" : "#efdc7c"), 0, 0, -1.2, eased([[0, 0], [5.2, 0], [5.2, 2.6], [0, 2.6]], [0, 0.4, 0.4, 0]), 16); });
    if (kind === 1) mould.within(placed(moved(-4, 3, 28), spun(-0.34, 1)), () => { mould.tube(bark, [[0, 0, 0], [0, 0, 17]], 0.7, 5); formed(mould, "paper", 24, 3, (across, down) => { const turn = across * whole; return [Math.cos(turn) * down * 9, Math.sin(turn) * down * 9, 18 - down * 5 + 0.7 * down * Math.cos(turn * 8)]; }, (across) => colourOf(Math.floor(across * 8) % 2 ? "#efcf5a" : "#e4722f")); });
    if (kind === 2) for (let leaf = 0; leaf < 4; leaf++) mould.within(placed(moved(-3, 2, 33), spun(leaf * 1.5 + 0.4), spun(-0.6, 1)), () => mould.ball(clay(leaf % 2 ? "#4f8f3c" : "#6fae4c"), 5, 0, 0, 5, 2.8, 0.9));
    if (kind === 4) for (const [x, z] of [[-6, 35], [-2.6, 37.4]] as const) mould.ball(gloss("#b8283a"), x, 4, z, 2.6);
};

const melon = (mould: Mould, x: number, y: number, z: number, seed: number): void => {
    const reach = 11;
    const [deep, light] = [colourOf("#2c6a3a"), colourOf("#94c25c")];
    mould.within(placed(moved(x, y, z), spun(seed * 1.9), spun(1.2 + luck(seed, 1) * 0.5, 0)), () => formed(mould, "enamel", 36, 12, (across, down) => {
        const [turn, up] = [across * whole, (0.5 - down) * Math.PI];
        return [Math.cos(turn) * Math.cos(up) * reach, Math.sin(turn) * Math.cos(up) * reach, Math.sin(up) * reach * 1.12];
    }, (across, down) => blend(deep, light, across * 36 % 4 < 1.5 && down > 0.08 && down < 0.92 ? 0.9 : 0.12)));
};
const melonTower = (): Mould => model("cyclades melons", (mould) => {
    for (const side of sides) {
        for (const z of [2, 9]) { mould.box(bark, 0, side * 20, z, 46, 2.2, 5, 0.8); mould.box(bark, side * 22, 0, z, 2.2, 40, 5, 0.8); }
        for (const y of sides) mould.box(bark, side * 21, y * 19, 0, 3.4, 3.4, 16, 0.8);
    }
    mould.box(bark, 0, 0, 0, 44, 40, 2.4, 0.8);
    for (const [z, spots] of [[13, [[-11, -10], [11, -10], [-11, 10], [11, 10]]], [30, [[0, -13], [13, 0], [0, 12], [-13, 0]]], [46, [[-9, -7], [9, -7], [0, 9]]], [62, [[-8, 0], [8, 2]]]] as const) for (const [at, [x, y]] of spots.entries()) melon(mould, x, y, z, z + at * 3);
    mould.within(placed(moved(0, 3, 77), spun(-0.7, 0)), () => {
        mould.lathe(gloss("#3b7a40"), 0, 0, 0, eased([[0, -10], [7, -8.4], [11, -1], [11, 0], [10, 0.6], [0, 0.6]], [0, 4, 3, 0.6, 0.4, 0]), 30);
        mould.lathe(clay("#e4dcae"), 0, 0, 0.5, eased([[0, 0], [10.2, 0], [10, 0.8], [0, 0.8]], 0.3), 28);
        mould.lathe(clay("#cf3a38"), 0, 0, 0.8, eased([[0, 0], [9, 0], [8.8, 0.9], [0, 0.9]], 0.3), 28);
        for (let seed = 0; seed < 13; seed++) mould.ball(soot, Math.cos(seed * 2.4) * (2.4 + seed * 0.42), Math.sin(seed * 2.4) * (2.4 + seed * 0.42), 1.8, 0.8, 0.5, 0.5);
    });
    for (const way of sides) mould.tube(clay("#d8b878"), [[-22, way * 16, 8], [-19, way * 14, 34], [-9, way * 9, 64], [9, way * -9, 64], [19, way * -14, 34], [22, way * -16, 8]], 0.9, 6);
});
export const melonMoped = (toys: Diorama, x: number, y: number, size: number, turn: number, tint: string): void => {
    toys.put(scooter(), x, y, { size, turn, tint });
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    toys.put(melonTower(), x - cos * 40 * size, y - sin * 40 * size, { size: size * 1.12, turn, z: toys.heightAt(x, y) + 56 * size * toys.squash });
};

const lobes = (turn: number): number => 0.56 + 0.44 * Math.abs(Math.cos(turn * 2.5)) ** 0.8;
export const figTree = (): Mould => model("cyclades fig", (mould) => {
    const trunk = clay("#a39a88");
    mould.tube(trunk, curve([0, 0, -4], [9, 3, 60], [-2, 0, 124], 9), (share) => 10 - 4 * share, 12);
    for (const [x, y, z] of [[-40, 6, 138], [36, -12, 146], [10, 30, 134], [-8, -34, 150]] as const) mould.tube(trunk, curve([0, 0, 104], [x * 0.3, y * 0.3, 126], [x, y, z], 6), (share) => 5.6 - 3 * share, 8);
    const clumps = [[-36, 8, 142, 30], [32, 10, 140, 30], [0, 34, 134, 28], [-20, -30, 152, 29], [26, -28, 156, 28], [0, 0, 168, 34], [-48, -14, 134, 20], [50, -8, 134, 20], [-26, 34, 128, 20], [30, 36, 126, 19]] as const;
    for (const [at, [x, y, z, reach]] of clumps.entries()) mould.blob({ kind: "foliage", colour: of(["#3f6b34", "#4a7a3a", "#38602f"], at) }, x, y, z, reach, reach * 0.94, reach * 0.7, 0.3, at * 3.7, 2, 20);
    const tones = ["#5b8f45", "#6fa04e", "#4d8040", "#83ad57"].map(colourOf);
    for (let leaf = 0; leaf < 150; leaf++) {
        const [x, y, z, reach] = clumps[leaf % clumps.length];
        const [turn, up, wide, tone] = [luck(3, leaf) * whole, 0.1 + luck(5, leaf) * 1.4, 9 + 6 * luck(7, leaf), tones[Math.floor(luck(11, leaf) * 3.99)]];
        mould.within(placed(moved(x + Math.cos(turn) * Math.cos(up) * reach, y + Math.sin(turn) * Math.cos(up) * reach * 0.94, z + Math.sin(up) * reach * 0.76), spun(turn), spun(0.9 - up * 0.7, 1)), () =>
            formed(mould, "felt", 20, 3, (across, down) => { const far = down * wide * lobes(across * whole); return [Math.cos(across * whole) * far, Math.sin(across * whole) * far, 1.6 - 0.02 * far * far]; }, (_, down) => blend(tone, [0.86, 0.9, 0.6], down < 0.2 ? 0.4 : 0)));
    }
    for (let fig = 0; fig < 16; fig++) { const [x, y, z, reach] = clumps[(fig * 3) % clumps.length]; const turn = luck(13, fig) * whole; mould.ball(clay("#6b4470"), x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, z + 6, 3.6, 3.6, 4.2); }
});

const bracts = ["#c0327e", "#d44c96", "#a92a70", "#dd6aa8", "#b83a94"];
export const bougainvillea = (variant: number): Mould => model(`cyclades bougainvillea${variant % 3}`, (mould) => {
    const clumps = ([[[0, 0, 26, 26], [-22, 6, 18, 20], [22, 4, 20, 20], [4, 18, 12, 20], [-8, -14, 38, 20]], [[-14, 0, 30, 24], [12, 6, 20, 24], [-26, 12, 12, 17], [30, 0, 12, 17], [6, -10, 40, 18]], [[0, 0, 18, 24], [20, 8, 12, 18], [-20, 8, 13, 18]]] as const)[variant % 3];
    for (const [at, [x, y, z, reach]] of clumps.entries()) {
        mould.blob({ kind: "foliage", colour: of(["#5b8240", "#4b7238"], at) }, x + 3, y + 2, z - 5, reach * 1.04, reach, reach * 0.8, 0.34, at * 2.9 + variant, 2, 18);
        mould.blob({ kind: "foliage", colour: of(bracts, at + variant) }, x - 1, y - 2, z + 2, reach, reach * 0.92, reach * 0.8, 0.44, at * 5.3 + variant, 2.4, 20);
    }
    for (let bract = 0; bract < 90; bract++) {
        const [x, y, z, reach] = clumps[bract % clumps.length];
        const [turn, up] = [luck(17 + variant, bract) * whole, luck(19, bract) * 1.5 - 0.1];
        mould.within(placed(moved(x + Math.cos(turn) * Math.cos(up) * reach, y + Math.sin(turn) * Math.cos(up) * reach * 0.94, z + 2 + Math.sin(up) * reach * 0.84), spun(turn), spun(1.2 - up, 1)), () =>
            formed(mould, "felt", 12, 2, (across, down) => { const far = down * 4.8 * (0.5 + 0.5 * Math.abs(Math.cos(across * whole * 1.5))); return [Math.cos(across * whole) * far, Math.sin(across * whole) * far, 1 + down]; }, () => colourOf(bract % 11 === 5 ? "#6d9a48" : of(bracts, bract))));
    }
});

const pads: readonly (readonly [x: number, y: number, z: number, size: number, turn: number, lean: number])[] = [[0, 0, 12, 13, 0.2, 0], [-13, 2, 27, 11, 0.5, -0.5], [12, -1, 29, 12, -0.4, 0.5], [-3, -4, 34, 10, 1, 0.1], [-22, 4, 41, 9, 0.2, -0.7], [18, 2, 47, 9, 0.6, 0.3], [2, -2, 50, 8, -0.3, 0.2], [27, 0, 38, 8, 0.1, 1.1]];
export const pricklyPear = (variant: number): Mould => model(`cyclades pear${variant % 2}`, (mould) => {
    for (const [at, [x, y, z, size, turn, tip]] of pads.slice(0, variant % 2 ? 5 : 8).entries()) mould.within(placed(moved(variant % 2 ? -x : x, y, z), spun(turn), spun(variant % 2 ? -tip : tip, 1)), () => {
        mould.ball(clay(of(["#6f9a58", "#7ea865", "#638d50"], at)), 0, 0, 0, size * 0.8, size * 0.3, size * 1.1);
        if (at) for (let pear = 0; pear < 4; pear++) { const up = 0.5 + pear * 0.7; mould.ball(clay(pear % 3 ? "#d2573c" : "#e2a13c"), Math.cos(up) * size * 0.8, 0, Math.sin(up) * size * 1.1 + 1.6, 1.9, 1.9, 2.8); }
    });
});
export const agave = (): Mould => model("cyclades agave", (mould) => {
    for (let leaf = 0; leaf < 17; leaf++) blade(mould, clay(of(["#7fa58c", "#6d957c", "#92b59a"], leaf)), 0, 0, 0, leaf * 2.4, 27 - leaf * 0.9, 12 + leaf * 1.7, 7);
});

export const oilTin = (variant: number): Mould => model(`cyclades tin${variant % 4}`, (mould) => {
    const [tone, label, leaf, flower] = ([["#c29a34", "#2d6fa6", "#5f8a3f", ""], ["#3b7c9a", "#dcc99c", "#6a9445", "#cf3f35"], ["#b2443a", "#e2bd58", "#54803a", "#dd6aa0"], ["#7d9a52", "#e2d3ac", "#7f9c6a", "#8f6fc0"]] as const)[variant % 4];
    mould.box(gloss(tone), 0, 0, 0, 18, 15, 20, 1.8);
    mould.box(clay(label), 0, 7.6, 4.4, 11.4, 0.9, 11, 0.4);
    mould.ball(clay(tone), 0, 8.2, 10, 3.4, 0.6, 3.4);
    mould.blob({ kind: "foliage", colour: leaf }, 0, 0, 28, 13, 12, 10.6, 0.24, variant * 3.1, 1.8, 18);
    if (flower) for (let head = 0; head < 13; head++) { const [turn, up] = [head * 2.4, 0.3 + luck(23, head)]; mould.ball(clay(flower), Math.cos(turn) * Math.cos(up) * 12.6, Math.sin(turn) * Math.cos(up) * 11.8, 29 + Math.sin(up) * 10.4, 2.6, 2.6, 2.2); }
});

export const glowing = (isLit: boolean): Skin => (isLit ? { kind: "glow", colour: "#ff9d2c", glow: 0.27 } : { kind: "glass", colour: "#a9bcc0" });
export const wallLantern = (isLit: boolean): Mould => model(`cyclades lantern ${isLit}`, (mould) => {
    mould.lathe(aegean, 0, 0, 0, eased([[0, 0], [6.6, 0], [6.6, 2], [5, 3], [0, 3]], [0, 0.6, 0.6, 0.4, 0]), 22);
    mould.lathe(glowing(isLit), 0, 0, 3, eased([[0, 0], [4.6, 0], [6.6, 6.4], [4.4, 13], [0, 13.4]], [0, 1, 4, 3, 0], 4), 24);
    mould.lathe(aegean, 0, 0, 15.6, eased([[0, 0], [4, 0], [3.4, 1.8], [0, 2.2]], [0, 0.6, 0.6, 0]), 18);
    for (const side of sides) mould.tube(aegean, [[side * 6.2, 0, 2], [side * 7.8, 0, 9], [side * 3.6, 0, 16.6], [0, 0, 21]], 0.7, 5);
});

export const litPane = (isLit: boolean): Skin => (isLit ? { kind: "glow", colour: "#f2ac34", glow: 0.4 } : clay("#35566e"));
export const tableCandle = (): Mould => model("cyclades candle", (mould) => {
    mould.lathe({ kind: "glow", colour: "#ff9a24", glow: 0.27 }, 0, 0, 0, eased([[0, 0], [5, 0], [7.4, 6], [6.4, 13], [4.4, 11], [0, 10]], [0, 1, 4, 0.8, 2, 0], 4), 26);
    mould.lathe({ kind: "glow", colour: "#ffd873", glow: 0.5 }, 0, 0, 9, eased([[0, 0], [2.6, 0], [2.8, 4], [0, 11]], [0, 0.6, 2, 0], 4), 14);
});

export const cubeHouse = (variant: number, isLit: boolean): Mould => model(`cyclades cube${variant % 5} ${isLit}`, (mould) => {
    const [wide, deep, high] = ([[36, 28, 22], [27, 26, 33], [46, 25, 20], [25, 24, 17], [32, 26, 27]] as const)[variant % 5];
    const front = deep / 2;
    mould.box(chalk, 0, 0, -26, wide, deep, high + 26, 2.4);
    mould.box(clay("#c6b898"), 0, 0, high - 0.8, wide - 6, deep - 6, 1.3, 0.5);
    const door = variant % 2 ? -wide * 0.22 : wide * 0.24;
    mould.box(aegean, door, front, 0, 7, 1.6, 12.4, 0.7);
    for (const [x, z] of ([[[-9, 10]], [[6, 8], [-5, 21], [6, 21]], [[-14, 9], [0, 9]], [[5, 7]], [[9, 16], [-6, 16]]] as const)[variant % 5]) { mould.box(aegean, x, front, z - 1, 7, 1.2, 8, 0.5); mould.box(litPane(isLit), x, front + 0.7, z, 4.4, 0.8, 5.6, 0.3); }
    if (variant % 5 === 1) mould.lathe({ kind: "painted", colour: "#2f74b0" }, 0, 0, high, eased([[0, 0], [11, 0], [11, 3], [9.6, 9], [5, 13], [0, 14.4]], [0, 0.6, 0.6, 5, 4, 0], 4), 28);
    if (variant % 5 === 2) for (let step = 0; step < 6; step++) mould.box(chalk, wide / 2 - 3 - step * 4, front + 3, -8, 4.4, 6, 9 + step * 4, 0.6);
    if (variant % 5 === 0) { mould.box(chalk, -wide / 4, -3, high, 7, 7, 8, 1.4); mould.box(soot, -wide / 4, -3, high + 7.4, 4, 4, 1.2, 0.4); }
    if (variant % 5 === 4) mould.box(chalk, 6, -5, high, 17, 14, 11, 2);
});

export const blueChapel = (isLit: boolean): Mould => model(`cyclades chapel ${isLit}`, (mould) => {
    mould.box(chalk, 0, 0, -24, 50, 30, 44, 2.4);
    mould.tube(chalk, [[-25, 0, 18], [25, 0, 18]], 14, 30);
    mould.box(chalk, 27, 0, -24, 14, 20, 40, 5);
    mould.lathe(chalk, 4, 0, 16, eased([[0, 0], [13, 0], [13, 19], [0, 19]], [0, 0, 0.8, 0]), 30);
    for (let slit = 0; slit < 7; slit++) { const turn = 0.2 + slit * 0.46; mould.box(litPane(isLit), 4 + Math.cos(turn) * 12.6, Math.sin(turn) * 12.6, 26, 2.4, 2.4, 6, 0.5); }
    mould.lathe({ kind: "painted", colour: "#2f74b0" }, 4, 0, 34, eased([[0, 0], [14.6, 0], [14.4, 2.6], [12.8, 9.6], [7, 16.4], [0, 18.6]], [0, 0.6, 0.8, 6, 6, 0], 5), 34);
    mould.box(chalk, 4, 0, 52, 1.4, 1.4, 9, 0.4);
    mould.box(chalk, 4, 0, 57, 6, 1.4, 1.4, 0.4);
    facade(mould, -17, 13, 20, () => mould.slab(chalk, [softly([[-10, 0], [10, 0], [10, -20], [5, -27], [0, -30], [-5, -27], [-10, -20]], 2, true), archway(9, 17).map(([x, y]): Flat => [x, y - 3])], 0, 5, 0.9));
    mould.lathe({ kind: "metal", colour: "#d8a548" }, -17, 15.4, 25, eased([[0, 0], [3.8, 0], [2.4, 3.4], [1.6, 6], [0, 6.4]], [0, 0.4, 1, 1, 0]), 16);
    facade(mould, 8, 15, 0, () => { mould.slab(aegean, [archway(10, 16)], 0, 1.6, 0.5); });
    mould.lathe(clay("#35566e"), 8, 15.8, 19, [[0, 0, 0, 1], [0.1, 0, 0, 1]], 5);
});

export const reedRoof = (mould: Mould, wide: number, long: number, seed: number): void => {
    const canes = Math.round(long / 4.6);
    const tones = ["#c9a35c", "#b8924e", "#d6b46e", "#a98344", "#c79c50"].map(colourOf);
    formed(mould, "wood", 6, canes * 4 + 1, (across, down) => {
        const cane = Math.min(canes - 1, Math.floor(down * canes));
        const over = across < 0.5 ? -4 * luck(seed, cane * 1.3) : 9 * luck(seed + 1, cane * 1.7);
        return [(across - 0.5) * wide + over * Math.abs(across * 2 - 1), (down - 0.5) * long, 2.6 * Math.abs(Math.sin(down * canes * Math.PI)) - 9 * across + 1.4 * lumps(across * 3, down * 9, seed)];
    }, (_, down) => tones[Math.floor(luck(seed + 2, Math.min(canes - 1, Math.floor(down * canes)) * 1.9) * 4.99)], false, 0, 1);
    for (const [at, share] of [0.12, 0.5, 0.86].entries()) mould.tube({ kind: "wood", colour: at % 2 ? "#a97f45" : "#93703f", along: 2 }, [[(share - 0.5) * wide, -long / 2 - 5, 4 - 9 * share], [(share - 0.5) * wide + 1.6, 0, 4.4 - 9 * share], [(share - 0.5) * wide, long / 2 + 6, 4 - 9 * share]], 2.7, 8);
};

export const bouzouki = (): Mould => model("cyclades bouzouki", (mould) => {
    mould.ball({ kind: "wood", colour: "#8a4a28" }, 0, 0, 0, 8.4, 6.4, 5.4);
    mould.lathe({ kind: "wood", colour: "#d19a58" }, 0, 0, 2.4, eased([[0, 0], [8, 0], [7.6, 1.4], [0, 1.4]], [0, 0.6, 0.4, 0]), 24);
    mould.lathe(soot, 1, 0, 3.7, [[0, 0.2, 0, 1], [2.4, 0.2, 0, 1]], 14);
    mould.box({ kind: "wood", colour: "#5a3826" }, 20, 0, 1.6, 28, 2.4, 2, 0.6);
    mould.box({ kind: "wood", colour: "#8a4a28" }, 37, 0, 1, 7, 4, 2, 0.8);
    for (const y of [-0.7, 0.7]) mould.tube({ kind: "metal", colour: "#d8d2c0" }, [[-5, y, 4.2], [34, y, 4]], 0.24, 4);
});
export const squeezeBox = (mould: Mould, open: number): void => {
    const half = 5 + open * 5;
    for (const side of sides) {
        mould.box(gloss("#a8303c"), side * (half + 3), 0, -8, 6, 8, 16, 1.4);
        mould.box(clay("#e8dcc0"), side * (half + 3), 4.3, -6, 3.4, 0.9, 12, 0.3);
    }
    for (let fold = 0; fold < 9; fold++) mould.box(clay(fold % 2 ? "#3f3440" : "#d9cbb0"), (fold / 8 - 0.5) * 2 * half, 0, -7, half / 4.4, fold % 2 ? 6 : 7.4, 14, 0.5);
};

const longSeat = (): Mould => model("cyclades seat", (mould) => {
    const paint: Skin = { ...aegean, along: 1 };
    for (const y of [-6, 0, 6]) mould.box(paint, 0, y, 13, 84, 5.2, 2.6, 1);
    for (const up of [21, 27]) mould.within(placed(moved(0, -11 - (up - 21) * 0.2, up), spun(0.2, 0)), () => mould.box(paint, 0, 0, 0, 84, 2.2, 4.6, 0.9));
    for (const side of sides) { mould.box(lime, side * 33, -1, 0, 8, 18, 13, 1.6); mould.tube(paint, [[side * 36, -9, 12], [side * 36, -13, 33]], 1.7, 6); }
});
export const threeFriends = (toys: Diorama, x: number, y: number, size: number): void => {
    toys.put(longSeat(), x, y, { size });
    const same = { legs: "sit", head: "flat", hat: "#3e4f63", hair: "#c5beb4" } as const;
    for (const [at, look] of ([
        { ...same, skin: "#e0ab7c", shirt: "#d8cbb0", trousers: "#5a5048", beard: "moustache", hands: [[[7, 3, 10], [2.6, 10, 13]], [[7, 3, 10], [2.2, 10.4, 11]]], up: 0.42 },
        { ...same, build: 2, skin: "#cf9364", shirt: "#7f94a6", trousers: "#4c5663", beard: "full", arms: "lap", up: 0.46 },
        { ...same, skin: "#ecb98f", shirt: "#9c5a4a", trousers: "#6a5a4a", beard: "moustache", glasses: true, asleep: true, arms: "lap", up: 0.3 },
    ] as const).entries()) toys.put(person(look), x + (at - 1) * 24 * size, y - 2, { size, turn: [0.24, -0.1, 0.16][at], z: toys.heightAt(x, y) + 15 * size * toys.squash });
    toys.copy(model("cyclades cane", (mould) => { mould.tube(bark, [[0, 9, 0], [0, 6, 17], [0.4, 5, 24], [2.6, 4.4, 26], [5, 4.6, 24]], 1, 6); }), placed(moved(x - 24 * size, y + 4, toys.heightAt(x, y)), sized(size, size * toys.squash, size * toys.squash)));
};

export const islandFerry = (isLit: boolean): Mould => model(`cyclades ferry ${isLit}`, (mould) => {
    const hull: readonly Flat[] = softly([[-46, -10], [30, -10], [50, 0], [30, 10], [-46, 10]], [3, 14, 2, 14, 3], true);
    mould.slab({ kind: "painted", colour: "#2d5f96" }, [hull], -4, 9, 1.4);
    mould.slab(clay("#d6cdb8"), [hull.map(([x, y]): Flat => [x * 0.985, y * 0.94])], 4, 4, 1);
    for (const [x, long, wide, z, high] of [[-8, 62, 15, 8, 6], [-10, 50, 13, 14, 5], [14, 13, 14, 14, 9]] as const) {
        mould.box(clay("#ddd4c0"), x, 0, z, long, wide, high, 1.2);
        for (let port = 0; port < long / 5 - 1; port++) mould.box(litPane(isLit), x - long / 2 + 4 + port * 5, wide / 2, z + 1.8, 2.6, 0.8, 2, 0.3);
    }
    mould.lathe(clay("#d8a02f"), -22, 0, 19, eased([[0, 0], [4.4, 0], [3.8, 9], [0, 9]], [0, 0, 1, 0]), 18);
    mould.lathe({ kind: "painted", colour: "#2d5f96" }, -22, 0, 25, eased([[4.2, 0], [4.1, 2.4]], 0), 18);
    mould.post(clay("#d6cdb8"), 16, 0, 22, 0.7, 12, 0.4);
    for (const x of [-36, -30, 2]) mould.ball(clay("#d8733a"), x, 8, 13, 2.6, 1.6, 1.6);
});
