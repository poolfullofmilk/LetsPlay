import { gloss } from "./Clay.ts";
import { flatToy } from "./Front.ts";
import { blend, colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { awning, pane, softly, wheeled } from "./Outdoors.ts";
import { archway, bodied, facade, formed, lit, luck, plank, whole } from "./Props.ts";
import { masonry } from "./RaceLand.ts";
import type { Wanted } from "./Toys.ts";

const stone = (colour: string): Skin => ({ kind: "stone", colour });
const cream = gloss("#f3e8cf");

export const castleRuin = (): Mould =>
    model("sight castleRuin", (mould) => {
        const tones = ["#c3b8a2", "#b3a88f", "#cfc5af", "#a4997f", "#bdb097"];
        const round = (x: number, y: number, reach: number, highAt: (turn: number) => number, windows: readonly number[], seed: number) => {
            const long = reach * whole;
            masonry(mould, (along) => { const turn = along / reach; return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, turn + Math.PI / 2]; }, long, (along) => highAt(along / reach), { tones, thick: 9, seed, block: long / Math.round(long / 13.6), holes: windows.map((turn, at) => [turn * reach - 5, turn * reach + 5, 36 + at * 27, 58 + at * 27] as const) });
            mould.lathe({ kind: "clay", colour: "#4b443f" }, x, y, 0, [[reach - 5.5, 0, -1, 0], [reach - 5.5, 34, -1, 0]], 26);
        };
        round(-74, -14, 29, (turn) => 128 - 50 * Math.max(0, Math.cos(turn + 0.5)) - 14 * luck(3, Math.floor(turn * 3)), [1.3, 2.1], 1);
        round(84, -4, 19, (turn) => 66 - 30 * Math.max(0, Math.cos(turn - 0.4)) - 12 * luck(5, Math.floor(turn * 3)), [1.6], 9);
        masonry(mould, (along) => [along - 48, -10, 0], 116, (along) => 92 - along * 0.42 - 13 * luck(7, Math.floor(along / 15)), { tones, seed: 20, holes: [[16, 36, 18, 66], [54, 74, 18, 58]] });
        for (const [x, low, top] of [[-22, 18, 62], [16, 18, 54]] as const) for (const side of [-1, 1]) mould.box(stone("#d8cfba"), x + side * 9.4, -5, low, 3, 11, top - low - 8, 0.8);
        masonry(mould, (along) => [along - 104, 36 - 8 * Math.sin((along / 210) * Math.PI), 0.12 * Math.cos((along / 210) * Math.PI)], 212, (along) => (Math.floor(along / 14) % 2 ? 34 : 25) - 22 * Number(along > 146 && along < 178) - 9 * luck(11, Math.floor(along / 30)), { tones, seed: 40, holes: [[88, 116, 0, 27]] });
        for (let at = 0; at < 20; at++) {
            const [x, y] = [(luck(13, at) - 0.4) * 190, 22 + 44 * luck(14, at)];
            mould.within(placed(moved(x, y, -1), spun(at * 1.7), spun((luck(15, at) - 0.5) * 0.9, 0)), () => mould.box(stone(tones[at % 5]), 0, 0, 0, 9 + 5 * luck(16, at), 8, 7, 1.8));
        }
        for (let leaf = 0; leaf < 44; leaf++) {
            const [climb, side] = [luck(17, leaf) ** 1.7, luck(18, leaf)];
            const turn = 0.5 + side * 2.4;
            const [x, y] = leaf % 3 ? [-74 + Math.cos(turn) * 34, -14 + Math.sin(turn) * 34] : [30 + side * 34, -3];
            mould.blob({ kind: "foliage", colour: ["#8f3f2c", "#a8542f", "#6f7a3c", "#7d3a2c"][leaf % 4] }, x, y, 4 + climb * (leaf % 3 ? 84 : 40), 7 - climb * 3, 4.6, 7 - climb * 3, 0.5, leaf, 2.2, 10);
        }
    });

export const friesHut = (): Mould =>
    model("sight friesHut", (mould) => {
        for (const x of [-20, 20]) wheeled(mould, x, 15, 8, 6);
        mould.box(gloss("#f1e4c6"), 0, 0, 7, 72, 34, 38, 5);
        mould.box(gloss("#c23b34"), 0, 0, 7, 73, 35, 13, 4);
        mould.box({ kind: "clay", colour: "#3a2a26" }, 0, 16.4, 23, 50, 2, 16, 1.4);
        pane(mould, lit("#ffcf86", 0.5), 0, 17.8, 24, 46, 14);
        mould.box(plank, 0, 21, 20, 54, 9, 2.6, 1);
        for (const [at, x] of [-15, 2, 16].entries()) mould.lathe(gloss(["#e8b83c", "#c23b34", "#f3e8cf"][at]), x, 21, 22.6, eased([[0, 0], [2.4, 0], [2.6, 4], [1, 6], [1, 7.6], [0, 7.6]], 0.6), 10);
        mould.within(moved(0, 17, 0), () => awning(mould, 0, 0, 42, 58, 14, 6, 9, 1));
        mould.within(placed(moved(2, -2, 43), spun(0.1, 1)), () => {
            for (let stripe = 0; stripe < 12; stripe++) mould.within(spun((stripe / 12) * whole), () => mould.lathe(gloss(stripe % 2 ? "#f3e8cf" : "#c23b34"), 0, 0, 0, eased([[5, 0], [15, 30], [13.4, 30]], 0.5), 4, whole / 12));
            for (let chip = 0; chip < 24; chip++) {
                const [turn, out] = [chip * 2.4, 11 * Math.sqrt(luck(21, chip))];
                mould.within(placed(moved(Math.cos(turn) * out, Math.sin(turn) * out, 22), spun((luck(22, chip) - 0.5) * 0.7, 0), spun((luck(23, chip) - 0.5) * 0.7, 1)), () => mould.box({ kind: "clay", colour: ["#f0b938", "#e5a52c", "#f5c955"][chip % 3] }, 0, 0, 0, 4.4, 4.4, 21 + 9 * luck(24, chip), 1));
            }
            mould.blob({ kind: "cotton", colour: "#fbf1d6" }, 0, 1, 44, 9, 8, 6, 0.3, 3, 1.8, 16);
        });
        for (const side of [-1, 1]) mould.box(cream, side * 35.6, 15.6, 7, 3, 3, 38, 1);
    });

const hull = (long: number, half: number, grown = 1): Flat[] => softly([[1, 0], [0.62, 0.62], [0.16, 1], [-0.94, 0.94], [-1, 0.8], [-1, -0.8], [-0.94, -0.94], [0.16, -1], [0.62, -0.62]].map(([x, y]): Flat => [(x * long * grown) / 2, y * half * (0.4 + 0.6 * grown) * grown]), [2, 26, 30, 4, 4, 4, 4, 30, 26].map((round) => round * (long / 150)));
const shifted = (loop: readonly Flat[], x: number): Flat[] => loop.map(([atX, atY]) => [atX + x, atY]);
export const yacht = (variant: number): Mould =>
    model(`sight yacht${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const [long, half] = ([[190, 24], [136, 19], [128, 15]] as const)[kind];
        const own: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        const white = gloss("#f0ebe0");
        mould.slab(gloss("#b0413a"), [hull(long, half, 0.985)], -5, 7, 1);
        mould.slab({ kind: "sea", colour: "#4b6d8c" }, [hull(long, half, 1.05)], -0.4, 0.7, 0.3);
        mould.slab(own, [hull(long, half)], 1, 12, 2.4);
        mould.slab({ kind: "wood", colour: "#c89a63", along: 0 }, [hull(long, half, 0.93)], 12.4, 1.4, 0.5);
        for (const side of [-1, 1]) for (let port = 0; port < 6; port++) mould.box(lit("#ffd890", 0.7), long * (0.1 - port * 0.085), side * (half + 0.1), 6, 5, 1.2, 3, 0.5);
        if (kind < 2) {
            const decks = kind ? [[0.56, 0.72, -6, 11], [0.34, 0.56, -12, 9]] : [[0.62, 0.74, -8, 11], [0.44, 0.62, -14, 10], [0.24, 0.5, -20, 8]];
            let z = 13.6;
            for (const [share, broad, x, high] of decks) {
                const loop = shifted(hull(long * share, half * broad), x);
                mould.slab(lit("#ffd38a", 0.62), [loop], z, high - 2, 0.6);
                for (let bar = 0; bar < 7; bar++) mould.box(white, x + long * share * (bar / 7 - 0.42), 0, z, 1.6, half * broad * 2 + 1, high - 1, 0.5);
                mould.slab(white, [shifted(hull(long * share + 7, half * broad + 2.6), x - 1)], z + high - 3, 3.6, 1.4);
                z += high + 0.6;
            }
            mould.tube(white, [[-22, -8, z - 2], [-28, -6, z + 9], [-28, 6, z + 9], [-22, 8, z - 2]], 1.4, 7);
            mould.ball(white, -28, 0, z + 12, 3.4, 3.4, 2.8);
            mould.slab(lit("#6fd8e4", 0.36), [softly([[-long * 0.35, -6], [-long * 0.35, 6], [-long * 0.44, 6], [-long * 0.44, -6]], 2)], 13.6, 1.2, 0.4);
        } else {
            mould.slab(white, [shifted(hull(56, 9), -6)], 13.4, 7, 2.6);
            for (const side of [-1, 1]) for (const x of [-22, -10, 2]) mould.box(lit("#ffd890", 0.8), x, side * 9, 15.6, 7, 1, 3, 0.5);
            mould.post({ kind: "wood", colour: "#d3a56c" }, 14, 0, 13, 1.8, 128, 1, 1.2);
            mould.tube({ kind: "cloth", colour: "#e9dfc8" }, [[12, 0, 29], [-18, 0, 27], [-48, 0, 28]], (share) => 3.4 - 1.4 * share, 8);
            for (const x of [62, -60]) mould.tube(steelWire, [[14, 0, 138], [x, 0, 14]], 0.5, 4);
            for (let bulb = 1; bulb < 9; bulb++) for (const x of [62, -60]) mould.ball(lit("#ffdf9c", 0.95), 14 + ((x - 14) * bulb) / 9, 0, 138 - (124 * bulb) / 9, 1.6);
        }
    });
const steelWire: Skin = { kind: "metal", colour: "#c4c8cc" };

export const casino = (): Mould =>
    model("sight casino", (mould) => {
        const [wall, cream] = [stone("#c39f6c"), gloss("#d9c49a")];
        const [copper, gold] = [gloss("#4e9482"), { kind: "metal", colour: "#e6bb55" } as const];
        const arch = (x: number, y: number, z: number, wide: number, high: number, glow = 0.8) => {
            facade(mould, x, y, z, () => { mould.slab(cream, [archway(wide + 4.4, high + 2.6)], -1, 2.4, 0.8); mould.slab(lit("#ffb648", glow), [archway(wide, high)], 0, 2, 0.4); });
            mould.box(cream, x, y + 2, z, 0.9, 1, high - 2, 0.3);
            mould.box(cream, x, y + 2, z + high * 0.5, wide, 1, 1, 0.3);
        };
        mould.box(stone("#cdbb95"), 0, 6, -2, 236, 78, 7, 2);
        mould.box(wall, 0, 0, 4, 220, 54, 58, 1.6);
        for (const [z, over, high] of [[31, 3, 3], [60, 6, 4], [66, 3, 3]]) mould.box(cream, 0, 0, z, 220 + over, 54 + over, high, 1.2);
        mould.box(copper, 0, -2, 67, 212, 44, 15, 5);
        for (let at = 0; at < 9; at++) { mould.box(copper, (at - 4) * 24, 19, 67, 10, 8, 13, 3); mould.ball(lit("#ffd890", 0.7), (at - 4) * 24, 23.4, 74, 3, 1.2, 3.6); }
        for (const side of [-1, 1]) {
            for (const at of [41, 57, 73, 89]) { arch(side * at, 27, 8, 9.6, 21); arch(side * at, 27, 38, 8, 18, 0.66); }
            for (const at of [33, 49, 65, 81, 97, 107]) mould.box(cream, side * at, 27.4, 6, 3, 3, 55, 0.9);
            mould.box(wall, side * 74, -4, 60, 36, 36, 40, 1.6);
            for (const at of [-9, 9]) arch(side * 74 + at, 14, 68, 8, 20);
            mould.box(cream, side * 74, -4, 98, 42, 42, 4, 1.4);
            mould.lathe(copper, side * 74, -4, 102, eased([[19, 0], [18, 8], [11, 18], [5, 23], [4.4, 29], [0, 31]], [0, 4, 6, 2, 1, 0]), 30);
            mould.lathe(gold, side * 74, -4, 132, eased([[2.6, 0], [1.2, 3], [0.8, 13], [0, 14]], 0.5), 10);
            for (const [x, y] of [[-17, 13], [17, 13]]) mould.lathe(gold, side * 74 + x, y, 101, eased([[2.6, 0], [3.2, 5], [1, 9], [0, 13]], 1), 10);
        }
        mould.box(wall, 0, 10, 4, 56, 48, 76, 1.8);
        mould.box(cream, 0, 10, 78, 63, 55, 4.4, 1.6);
        for (const x of [-16, 0, 16]) { arch(x, 34, 6, 11.4, 24, 0.95); arch(x, 34, 42, 9, 18, 0.7); }
        facade(mould, 0, 33, 90, () => { mould.lathe(cream, 0, 0, -3, eased([[0, 0], [14, 0], [14, 6], [11, 6.6], [0, 6]], 0.8), 30); mould.lathe(lit("#fff0c8", 0.7), 0, 0, 2.4, [[0, 1.6, 0, 1], [10.6, 1.6, 0, 1], [10.6, 0, 1, 0]], 26); for (const [turn, long] of [[0.5, 7], [2.2, 9]]) mould.within(spun(turn), () => mould.box(gloss("#3a2f38"), 0, -long / 2, 4, 1.4, long, 0.8, 0.3)); });
        for (const side of [-1, 1]) mould.lathe(gold, side * 24, 30, 82, eased([[4, 0], [5, 6], [2, 11], [3, 15], [0, 19]], 1), 12);
        for (let rib = 0; rib < 9; rib++) mould.within(placed(moved(0, 36, 38), spun((rib / 8 - 0.5) * 2.6)), () => mould.box(gold, 0, 13, 0, 1.2, 26, 1.6, 0.5));
        mould.lathe(lit("#ffe2a4", 0.5), 0, 36, 37, [[0, 1, 0, 1], [25, 0, 0, 1], [25, -1.6, 1, 0]], 30);
        for (let stair = 0; stair < 3; stair++) mould.box(cream, 0, 40 + stair * 5, -1, 66 - stair * -7, 8, 6.5 - stair * 2, 1);
        mould.box({ kind: "cloth", colour: "#b3303a" }, 0, 46, 0, 14, 30, 6.9, 1);
    });

export const tunnelMouth = (): Mould =>
    model("sight tunnel", (mould) => {
        const [wide, high] = [66, 46];
        for (let ring = 0; ring < 15; ring++) facade(mould, 0, 0, 0, () => {
            const turn = Math.PI + (ring / 14) * Math.PI;
            mould.within(placed(moved(0, wide / 2 - high), spun(turn)), () => mould.slab(stone(["#d8ccb2", "#c4b69a"][ring % 2]), [[[wide / 2 - 0.5, -3.7], [wide / 2 + 12.5, -5], [wide / 2 + 12.5, 5], [wide / 2 - 0.5, 3.7]]], -8, 13, 1.4));
        });
        for (const side of [-1, 1]) for (let up = 0; up < 2; up++) mould.box(stone(["#c4b69a", "#d8ccb2"][up]), side * (wide / 2 + 6), 0, -2 + up * 9, 13, 12, 8.6, 1.4);
        facade(mould, 0, 0, 0, () => {
            mould.slab({ kind: "clay", colour: "#3a2c26" }, [archway(wide, high)], -7, 4, 0.4);
            mould.slab({ kind: "clay", colour: "#241d1f" }, [archway(wide * 0.46, high * 0.5)], -3, 1.4, 0.4);
            for (let lamp = 0; lamp < 4; lamp++) for (const side of [-1, 1]) { const near = 1 - lamp * 0.2; mould.box(lit("#ffa640", 0.95), side * wide * 0.3 * near, -high * (0.28 + 0.44 * near), -1.6, 7 * near, 2.6 * near, 1, 0.5); }
            mould.slab({ kind: "clay", colour: "#5a463a" }, [[[-wide / 2, 0], [-wide * 0.2, -9], [wide * 0.2, -9], [wide / 2, 0]]], -2.6, 1.6, 0.2);
        });
    });

export const pagoda = (): Mould =>
    model("sight pagoda", (mould) => {
        const cloth: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        for (const x of [-22, 22]) for (const y of [-22, 22]) mould.post(steelWire, x, y, 0, 1.4, 30, 0.5);
        for (let side = 0; side < 4; side++) mould.within(spun((side * whole) / 4), () => {
            mould.sheet(cloth, 5, 9, (across, down) => { const out = 24.6 * (1 - down) ** 1.5 + 0.4; return [(across - 0.5) * 2 * out, out, 29 + 33 * down ** 1.15]; });
            mould.box({ kind: "cloth", colour: "#ffffff", tint: 2 }, 0, 24.4, 24, 49, 1.2, 6, 0.5);
            mould.tube(cream, Array.from({ length: 8 }, (_, step): Vec => { const out = 24.6 * (1 - step / 7) ** 1.5 + 0.4; return [out, out, 29.4 + 33 * (step / 7) ** 1.15]; }), 0.8, 5);
        });
        mould.ball(lit("#ffe0a0", 0.9), 0, 0, 25, 4, 4, 3);
        mould.ball({ kind: "metal", colour: "#e6bb55" }, 0, 0, 63, 2.2);
    });

const strata = ["#a5472c", "#bf5f38", "#d48350", "#c26a40", "#e6b184", "#b4552f", "#dc9a68"].map(colourOf);
export const strataAt = (z: number, sway: number): Vec => strata[Math.floor((((z + sway) / 6.4) % 7) + 7) % 7];
export const redArch = (): Mould =>
    model("sight redArch", (mould) => {
        const bump = (one: number, other: number) => lumps(one, other, 3);
        bodied(mould, "stone", [30, 46], (share) => { const turn = Math.PI * (1.06 - share * 1.12); return [Math.cos(turn) * (62 + 6 * bump(share * 5, 1)), 6 * bump(share * 4, 7), Math.max(-6, Math.sin(turn) * 88 + 4 * bump(share * 9, 2))]; }, (share) => { const thick = 15 + 16 * Math.abs(share * 2 - 1) ** 1.6; return [thick * (1 + 0.5 * bump(share * 9, 4)), thick * (0.86 + 0.5 * bump(share * 11, 6))]; }, (share, turn) => {
            const z = Math.sin(Math.PI * (1.06 - share * 1.12)) * 88 + Math.sin(turn) * 14;
            return strataAt(z * 0.62, 3 * bump(share * 3, Math.cos(turn)));
        });
        for (const [x, y, wide, high, seed] of [[-72, 6, 30, 20, 1], [70, 8, 27, 16, 2], [-46, 20, 13, 9, 3], [96, 16, 12, 8, 4], [38, 18, 10, 7, 5]] as const) mould.blob(stone("#c46c42"), x, y, 3, wide, wide * 0.72, high, 0.6, seed, 1.7, 22);
    });

export const bootStation = (): Mould =>
    model("sight bootStation", (mould) => {
        const [teal, red, glass] = [gloss("#3fa49c"), gloss("#c8433a"), { kind: "glass", colour: "#3f6474" } as const];
        const star = (reach: number, low: number, high: number) => mould.slab(cream, [Array.from({ length: 10 }, (_, point): Flat => { const turn = (point / 10) * whole - Math.PI / 2; const out = point % 2 ? reach * 0.42 : reach; return [Math.cos(turn) * out, Math.sin(turn) * out]; })], low, high, 0.5);
        mould.box(stone("#c9b79a"), 6, 12, -3, 238, 104, 5, 3);
        mould.within(moved(-52, -4, 0), () => {
            mould.slab(cream, [softly([[-56, -24], [56, -24], [56, 20], [-56, 20]], [3, 3, 16, 16])], 0, 40, 2);
            for (const [z, skin] of [[1.6, teal], [31, red], [36, teal]] as const) mould.slab(skin, [softly([[-57, -25], [57, -25], [57, 21], [-57, 21]], [3, 3, 17, 17])], z, z < 3 ? 7 : 3.4, 1);
            for (const [x, wide] of [[-31, 34], [30, 38]] as const) { mould.box(cream, x, 21, 9, wide + 3, 2.4, 20, 1); mould.box(glass, x, 22.4, 10.6, wide, 1.4, 16.8, 0.6); mould.box(cream, x, 23.2, 10.6, 1.4, 1, 16.8, 0.4); mould.box(lit("#ffe2a0", 0.4), x + 7, 22.8, 12, 9, 1.4, 6, 0.6); }
            mould.box(red, -1, 21.8, 0, 17, 2.4, 29, 1);
            mould.box(glass, -1, 23, 8, 12, 1, 18, 0.6);
        });
        mould.slab(cream, [softly([[20, -26], [112, -26], [112, 34], [20, 34]], 14)], 48, 7, 3);
        mould.slab(teal, [softly([[19, -27], [113, -27], [113, 35], [19, 35]], 15)], 49.6, 3.6, 1.2);
        mould.within(moved(66, 4, 0), () => { mould.slab(red, [softly([[-38, -22], [38, -22], [38, 22], [-38, 22]], 10)], 54, 1.6, 0.6); mould.slab(cream, [softly([[-34, -18], [34, -18], [34, 18], [-34, 18]], 8)], 54.4, 1.8, 0.6); mould.within(moved(0, 0, 55.4), () => { for (let point = 0; point < 5; point++) mould.within(spun((point * whole) / 5), () => mould.slab(red, [[[-4.6, -5], [0, -16], [4.6, -5], [0, 1]]], 0, 1.8, 0.4)); }); });
        for (const x of [34, 98]) mould.post(cream, x, 14, 0, 3.4, 49, 1);
        mould.box(cream, 66, 14, 0, 82, 15, 4, 2);
        for (const x of [51, 81]) {
            mould.box(red, x, 14, 4, 13, 10, 25, 2.6);
            mould.box(cream, x, 19, 17, 9, 1.4, 9, 0.8);
            mould.ball(lit("#fff3d0", 0.5), x, 14, 33, 5.4);
            mould.tube(gloss("#33303a"), [[x + 7, 16, 22], [x + 14, 20, 14], [x + 11, 21, 6], [x + 7, 19, 15]], 1.2, 6);
        }
        const [leather, tan, gold] = [colourOf("#b0432f"), colourOf("#8a2f26"), colourOf("#eab84e")];
        mould.within(placed(moved(-60, -8, 39.6), sized(1.36), spun(0.12)), () => {
            mould.slab(gloss("#4a2c25"), [softly([[42, 0], [28, 9.6], [2, 9], [-20, 8.4], [-20, -8.4], [2, -9], [28, -9.6]], [5, 9, 6, 5, 5, 6, 9])], 0, 3, 1);
            mould.box(gloss("#4a2c25"), -13, 0, 0, 15, 15, 8, 1.8);
            const way: readonly (readonly [number, number, number, number])[] = [[40, 6, 3, 2.6], [28, 8.4, 8.4, 5], [12, 11.6, 9.4, 8.4], [-2, 17, 9.6, 11.4], [-9.4, 27, 9.4, 11.6], [-11, 40, 11.4, 12.6], [-11.6, 58, 14, 14.6], [-12, 70, 14.6, 15.4]];
            const along = (share: number, part: 0 | 1 | 2 | 3) => { const at = Math.min(way.length - 1.001, Math.max(0, share) * (way.length - 1)); const place = Math.floor(at); const rest = at - place; return way[place][part] + (way[place + 1][part] - way[place][part]) * rest * rest * (3 - 2 * rest); };
            bodied(mould, "enamel", [34, 40], (share) => [along(share, 0), 0, along(share, 1)], (share) => [along(share, 2), along(share, 3)], (share, turn) => (share > 0.93 || (share > 0.6 && share < 0.64) ? gold : share < 0.2 || (Math.abs(Math.cos(turn)) > 0.6 && share > 0.66 && Math.sin(share * 60) > 0.3) ? tan : leather));
            mould.lathe({ kind: "clay", colour: "#4a2620" }, -12, 0, 66, [[0, 3, 0, 1], [13.6, 3, 0, 1]], 26);
            for (const side of [-1, 1]) mould.within(placed(moved(-12, side * 14, 52), spun(side > 0 ? 0 : Math.PI), spun(-Math.PI / 2, 0)), () => mould.slab({ kind: "metal", colour: "#eab84e" }, [Array.from({ length: 10 }, (_, point): Flat => { const turn = (point / 10) * whole - Math.PI / 2; const reach = point % 2 ? 3.4 : 7.6; return [Math.cos(turn) * reach, Math.sin(turn) * reach]; })], -1, 2.6, 0.6));
        });
        mould.post(cream, 6, 34, 0, 2.2, 62, 0.8);
        facade(mould, 6, 35, 70, () => { mould.lathe(red, 0, 0, -2, eased([[0, 0], [14, 0], [14, 4], [0, 4]], 1), 32); star(11, 1.6, 1.6); });
    });

export const vulture = (beat: number): Wanted => flatToy(`sight vulture${beat}`, [130, 120], (mould) => {
    const plume = (tone: string): Skin => ({ kind: "felt", colour: tone });
    mould.ball(plume("#3b2f33"), 0, 0, 6, 17, 6.6, 6);
    mould.slab(plume("#2e2529"), [softly([[-14, -3], [-32, -8], [-34, 0], [-32, 8], [-14, 3]], 2)], 4, 3, 1);
    mould.ball({ kind: "cotton", colour: "#e9dcc6" }, 14, 0, 9, 5.4, 5.8, 4);
    mould.ball({ kind: "clay", colour: "#d9705f" }, 20, 0, 10, 4.6, 3.6, 3.6);
    mould.ball({ kind: "enamel", colour: "#e9c179" }, 25, 0, 9, 3.4, 1.6, 1.6);
    for (const side of [-1, 1]) mould.within(placed(moved(2, side * 4, 7), sized(1, side, 1), spun((beat - 1.5) * 0.13, 0)), () => {
        mould.slab(plume("#4a3b3e"), [softly([[9, 0], [13, 20], [7, 38], [-6, 38], [-13, 18], [-10, 0]], 4)], 0, 3, 1.2);
        mould.slab(plume("#6a5650"), [softly([[8, 2], [11, 19], [6, 32], [0, 30], [1, 4]], 3)], 2.2, 2, 0.8);
        for (let quill = 0; quill < 6; quill++) mould.within(placed(moved(8 - quill * 3, 36, 0.6), spun(0.34 - quill * 0.16)), () => mould.ball(plume("#2e2529"), 0, 7, 0, 1.7, 9.6, 1.2));
    });
});

const frost: Skin = { kind: "cotton", colour: "#e4ecf4" };
const icy = (colour: string): Skin => ({ kind: "glass", colour, glow: 0.05 });
const gabled = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, up: number, tile: Skin, wall: Skin): void => {
    const slope = Math.atan2(up, deep / 2);
    const long = deep / 2 / Math.cos(slope);
    mould.within(placed(moved(x, y, z), spun(Math.PI / 2), spun(-Math.PI / 2, 0)), () => mould.slab(wall, [[[-deep / 2, 0], [deep / 2, 0], [0, -up]]], -wide / 2, wide, 0.6));
    for (const side of [-1, 1]) mould.within(placed(moved(x, y, z + up), spun(-side * slope, 0)), () => {
        mould.box(tile, 0, side * (long / 2 + 2), -1.4, wide + 8, long + 7, 3.4, 1.2);
        mould.box(frost, 0, side * (long / 2 - 1), 1.2, wide + 4, long + 1, 4.6, 2);
        for (let lump = 0; lump < wide / 11; lump++) mould.ball(frost, (lump + 0.5) * 11 - wide / 2, side * (long - 2 + 3 * luck(lump, wide)), 2.8, 7, 5, 2.8);
    });
    mould.tube(frost, [[x - wide / 2 - 3, y, z + up + 2.6], [x, y, z + up + 3.4], [x + wide / 2 + 3, y, z + up + 2.6]], 3.6, 9);
};
export const belfry = [58, 8, 72] as const;
export const monastery = (): Mould =>
    model("sight monastery", (mould) => {
        const [wash, slate, warm] = [gloss("#e9dcc2"), gloss("#5a6f8c"), lit("#ffc266", 0.8)];
        const glowing = (x: number, y: number, z: number, wide: number, high: number) => facade(mould, x, y, z, () => { mould.slab(stone("#b9a98c"), [archway(wide + 4, high + 2.4)], -1, 2.2, 0.7); mould.slab(warm, [archway(wide, high)], 0, 2, 0.4); });
        masonry(mould, (along) => [along - 106, 40, 0], 212, () => 20, { tones: ["#a89e92", "#978d83", "#b7ad9f"], block: 13, course: 7, thick: 10, z: -6, seed: 4 });
        for (const x of [-104, -52, 0, 52, 104]) mould.box(stone("#a0958a"), x, 45, -8, 11, 12, 22, 2.4);
        mould.box(frost, 0, 0, 6, 210, 78, 9, 3);
        mould.box(wash, -20, -8, 12, 76, 44, 40, 1.4);
        gabled(mould, -20, -8, 51, 76, 44, 26, slate, wash);
        for (const x of [-44, -20, 4]) glowing(x, 14, 20, 9, 22);
        mould.box(wash, -80, 4, 12, 46, 34, 24, 1.4);
        gabled(mould, -80, 4, 35, 46, 34, 17, slate, wash);
        for (const x of [-94, -80, -66]) glowing(x, 21, 14, 8, 14);
        mould.box(wash, 88, 8, 12, 30, 30, 22, 1.4);
        gabled(mould, 88, 8, 33, 30, 30, 14, slate, wash);
        glowing(88, 23, 14, 9, 14);
        const [x, y, z] = belfry;
        mould.box(wash, x, y, 12, 32, 30, z - 12, 1.6);
        mould.box(stone("#c9bb9f"), x, y, z - 3, 37, 35, 4, 1.4);
        glowing(x, y + 15, 26, 8, 17);
        mould.box({ kind: "clay", colour: "#3a3540" }, x, y - 6, z, 23, 10, 26, 0.6);
        for (const [far, deep] of [[-13, -12], [13, -12], [-13, 12], [13, 12]]) mould.box(wash, x + far, y + deep, z, 6, 6, 27, 1);
        facade(mould, x, y + 14.6, z, () => mould.slab(wash, [[[16, -16], [16, -29], [-16, -29], [-16, -16], [-10, -16], ...Array.from({ length: 9 }, (_, step): Flat => { const turn = Math.PI + (step / 8) * Math.PI; return [Math.cos(turn) * 10, -16 + Math.sin(turn) * 9]; }), [10, -16]]], -2, 3.4, 0.6));
        mould.box(stone("#c9bb9f"), x, y, z + 27, 38, 36, 4, 1.4);
        mould.lathe(slate, x, y, z + 31, eased([[15, 0], [18.4, 7], [14, 18], [5, 27], [2.4, 34], [0, 37]], [0, 5, 7, 5, 1, 0], 5), 34);
        mould.lathe(frost, x, y - 1, z + 41, eased([[17.6, 0], [14.6, 9], [6, 18], [3, 23], [0, 25]], [1, 5, 5, 1, 0], 4), 30);
        mould.lathe({ kind: "metal", colour: "#e6bb55" }, x, y, z + 64, eased([[0, 0], [2.2, 0], [1.2, 5], [3.2, 9], [0, 14]], 0.6), 12);
    });
export const bellToy = (step: number): Wanted => flatToy(`sight bell${step}`, [40, 40], (mould) => mould.within(placed(moved(0, -9, 0), spun((step - 3) * 0.17)), () => {
    mould.box({ kind: "wood", colour: "#7a5a3c" }, 0, 0, -2, 14, 3.4, 4, 1);
    mould.within(placed(moved(0, 18, 0), spun(Math.PI / 2, 0)), () => mould.lathe({ kind: "metal", colour: "#e8b84a" }, 0, 0, 0, eased([[0, 1], [8.6, 0], [8, 3], [5.6, 8], [4.6, 13], [1.6, 16], [0, 16.4]], [0, 0.6, 2, 3, 3, 1, 0], 4), 26));
    mould.ball({ kind: "metal", colour: "#8a6a34" }, 0, 19, 0, 2.6);
}));

export const frozenFall = (): Mould =>
    model("sight frozenFall", (mould) => {
        const tones = ["#a9d8ec", "#c9e9f4", "#8fc6e2", "#e0f3f8"];
        for (const [x, y, z, wide, high, seed] of [[-62, -8, 22, 24, 34, 1], [62, -8, 20, 25, 32, 2], [-50, -14, 62, 20, 26, 3], [52, -14, 60, 21, 27, 4], [0, -24, 44, 50, 52, 5]] as const) mould.blob(stone("#7f8a99"), x, y, z, wide, wide * 0.62, high, 0.42, seed, 1.7, 30);
        for (let column = 0; column < 19; column++) {
            const x = (column - 9) * 5.4;
            const [reach, drop] = [4 + 4.4 * luck(3, column), luck(7, column)];
            const foot = column % 4 === 1 ? 20 + 26 * drop : 0;
            mould.tube(icy(tones[column % 4]), [[x * 0.86, -12, 91], [x * 0.92, -1, 84], [x + 2 * drop, 5 + 3 * drop, 58], [x + 2 * drop, 8 + 4 * drop, 30 + foot * 0.6], [x + 2.4 * drop, 10 + 5 * drop, foot - 2]], (share) => (share < 0.12 ? 0.7 : 1) * reach * (1.05 + 0.18 * Math.sin(share * 14 + column) - (foot ? 0.86 : 0.1) * share), 9);
        }
        for (const [x, y, z, wide, deep, high, seed] of [[0, -24, 89, 54, 17, 12, 6], [-26, -18, 91, 24, 13, 8, 2], [24, -16, 91, 28, 12, 8, 9], [-63, -10, 51, 17, 12, 8, 3], [64, -10, 47, 18, 12, 8, 5]] as const) mould.blob(frost, x, y, z, wide, deep, high, 0.34, seed, 2, 34);
        const [snow, deep] = [colourOf("#e2ebf4"), colourOf("#7fbbd8")];
        const crackAt = (across: number, down: number) => { const along = down * 6.4 + 0.9 * lumps(across * 2.4, down * 5, 2) + 1.1 * (across - 0.5) ** 2; return Math.exp(-(((along - Math.floor(along) - 0.5) / 0.1) ** 2)) * Math.min(1, 5 * Math.min(across, 1 - across)); };
        formed(mould, "cotton", 22, 104, (across, down) => {
            const out = 2 * across - 1;
            return [(17 * Math.sin(down * 3.4 + 0.5) - 6) * (1 - down) + out * (12 + 34 * down ** 1.4), -128 + 112 * down, 132 - 37 * down + 5 * (1 - out * out) - 18 * out ** 6 + 2.4 * lumps(across * 4, down * 9, 5) - 4 * crackAt(across, down)];
        }, (across, down) => blend(snow, deep, crackAt(across, down)), false);
        for (let drop = 0; drop < 16; drop++) mould.ball(frost, (drop - 7.5) * 6.5, -8 + 2 * luck(8, drop), 91 - 3 * luck(9, drop) - 0.05 * Math.abs(drop - 7.5) ** 2, 5 + 2 * luck(10, drop), 5, 4 + 3 * luck(11, drop));
        for (let mound = 0; mound < 11; mound++) mould.blob(mound % 3 ? frost : icy("#b9e0ef"), (mound - 5) * 13, 14 + 5 * luck(5, mound), 0, 11, 8, 6 + 5 * luck(6, mound), 0.2, mound, 1.6, 20);
    });

export const viaduct = (variant: number): Mould =>
    model(`sight viaduct${variant % 3}`, (mould) => {
        const [wall, dressed] = [stone(["#a99f94", "#a2988e", "#b0a699"][variant % 3]), stone("#c4baab")];
        const arch = Array.from({ length: 15 }, (_, step): Flat => { const turn = Math.PI + (step / 14) * Math.PI; return [Math.cos(turn) * 19, -17 + Math.sin(turn) * 19]; });
        facade(mould, 0, 0, 0, () => {
            mould.slab(wall, [[[30.4, 0], [30.4, -47], [-30.4, -47], [-30.4, 0], [-19, 0], ...arch, [19, 0]]], -6, 10, 0.8);
            mould.slab({ kind: "clay", colour: "#4a4a5c" }, [[[-22, 0], [22, 0], [22, -36], [-22, -36]]], -12, 3, 0.2);
            for (let ring = 0; ring < 11; ring++) { const turn = Math.PI + ((ring + 0.5) / 11) * Math.PI; mould.within(placed(moved(Math.cos(turn) * 21.6, -17 + Math.sin(turn) * 21.6), spun(turn)), () => mould.box(dressed, 0, 0, 2, 6, 6.2, 4, 0.8)); }
        });
        for (const side of [-1, 1]) for (let up = 0; up < 3; up++) mould.box(dressed, side * 25, 5, up * 6, 11.6, 3.4, 5.6, 0.9);
        mould.box(frost, 0, 7, 44, 61, 5, 4, 1.8);
        for (let drop = 0; drop < 4; drop++) mould.lathe(icy("#cfeaf5"), -12 + drop * 8 + 3 * luck(variant, drop), 5, 26 - 4 * Math.abs(drop - 1.5), eased([[0, 0], [1.9, 9 + 5 * luck(variant + 2, drop)], [0, 10 + 5 * luck(variant + 2, drop)]], 0), 7);
    });
export const guardStone = (variant: number): Mould =>
    model(`sight guardStone${variant % 3}`, (mould) => {
        mould.box(stone(["#a89f98", "#968e8a", "#b5aca2"][variant % 3]), 0, 0, -2, 21, 11, 13, 2.6);
        mould.box({ kind: "enamel", colour: "#c4423a" }, 0, 0, 4, 21.6, 11.6, 3.6, 1);
        mould.blob(frost, variant - 1, 0, 11, 11, 6.4, 4.4, 0.14, variant, 1.6, 18);
    });

const choc = (colour = "#5d3322"): Skin => ({ kind: "enamel", colour });
export const steamer = (): Mould =>
    model("sight steamer", (mould) => {
        const [biscuit, icing, pink] = [{ kind: "clay", colour: "#d59a57" }, { kind: "clay", colour: "#f6e8d8" }, { kind: "enamel", colour: "#e8829c" }] as const satisfies readonly Skin[];
        mould.slab(choc("#8a4a2c"), [hull(172, 31)], -6, 17, 3);
        mould.slab(icing, [hull(172, 31, 1.02)], 9, 4, 1.8);
        mould.slab(biscuit, [hull(172, 31, 0.92)], 12, 2.6, 0.8);
        for (const [z, share, broad, tone] of [[14, 0.62, 0.78, pink], [32, 0.44, 0.64, { kind: "enamel", colour: "#8fd0c4" }]] as const) {
            const loop = shifted(hull(172 * share, 31 * broad), -10);
            mould.slab(tone, [loop], z, 15, 2);
            for (let pane = 0; pane < 7; pane++) mould.lathe(lit("#ffe2a0", 0.6), -10 + 172 * share * (pane / 7 - 0.42), 31 * broad * 0.93, z + 8, eased([[0, -3.6], [3.4, -3.6], [3.4, 3.6], [0, 3.6]], 1), 12);
            mould.slab(biscuit, [shifted(hull(172 * share + 14, 31 * broad + 5), -10)], z + 15, 3, 1.2);
            for (let dot = 0; dot < 22; dot++) { const turn = (dot / 22) * whole; mould.ball(icing, -10 + Math.cos(turn) * (172 * share + 10) * 0.47, Math.sin(turn) * (31 * broad + 3) * 0.92, z + 18.4, 2.6, 2.6, 2); }
        }
        for (const x of [-34, -6]) {
            mould.post(icing, x, 0, 50, 6.4, 40, 1.6);
            for (let band = 0; band < 3; band++) mould.lathe({ kind: "enamel", colour: "#d8455a" }, x, 0, 56 + band * 11, eased([[6, 0], [7, 0.6], [7, 5], [6, 5.6]], 0.5), 20);
            mould.lathe(choc(), x, 0, 88, eased([[0, 0], [8, 0], [8.4, 4], [5, 4.4], [0, 3]], 0.8), 20);
        }
        mould.ball({ kind: "enamel", colour: "#d62f45", glow: 0.06 }, 26, 0, 52, 6);
        for (const side of [-1, 1]) mould.within(moved(-14, side * 34, 14), () => facade(mould, 0, 0, 0, () => mould.slab(icing, [Array.from({ length: 21 }, (_, step): Flat => { const turn = Math.PI + (step / 20) * Math.PI; return [Math.cos(turn) * 27, Math.sin(turn) * 25]; })], -3, 6, 1.4)));
        mould.tube(biscuit, [[80, 0, 12], [95, 0, 19]], 2, 7);
        for (const side of [-1, 1]) for (let bead = 0; bead < 9; bead++) mould.ball([pink, { kind: "enamel", colour: "#8fd0c4" }, { kind: "enamel", colour: "#f0b95a" }][bead % 3] as Skin, 62 - bead * 16, side * 28 * Math.min(1, 0.5 + bead * 0.18), 15.4, 2.6);
    });
export const mintWheel = (step: number): Wanted => flatToy(`sight mintWheel${step}`, [66, 66], (mould) => mould.within(spun((step / 6) * (whole / 8)), () => {
    mould.lathe({ kind: "enamel", colour: "#f6ede2" }, 0, 0, 0, eased([[0, 0], [23, 0], [23, 7], [0, 7.6]], 2), 40);
    for (let swirl = 0; swirl < 8; swirl++) mould.within(spun((swirl / 8) * whole), () => {
        mould.sheet({ kind: "enamel", colour: "#d8455a" }, 7, 4, (along, across) => { const [reach, turn] = [3 + along * 19, along * 0.7 + (across - 0.5) * 0.4]; return [Math.cos(turn) * reach, Math.sin(turn) * reach, 8.2]; });
        mould.box({ kind: "clay", colour: "#d59a57" }, 25, 0, -2, 9, 4, 11, 1.2);
    });
    mould.ball({ kind: "enamel", colour: "#f0b95a" }, 0, 0, 8, 4, 4, 3);
}));
export const fondue = (): Mould =>
    model("sight fondue", (mould) => {
        const [dish, brown] = [{ kind: "enamel", colour: "#f3e2d2" } as const, choc("#6e3c26")];
        mould.lathe(dish, 0, 0, 0, eased([[0, 0], [52, 0], [58, 12], [54, 13], [48, 5], [0, 5]], [0, 3, 2, 1, 2, 0], 4), 48);
        mould.lathe(brown, 0, 0, 5, [[0, 4, 0, 1], [53, 4, 0, 1]], 44);
        mould.post(dish, 0, 0, 6, 7, 96, 1);
        for (const [z, reach, from] of [[34, 36, 25], [62, 25, 24], [86, 14, 20]] as const) {
            mould.lathe(dish, 0, 0, z, eased([[0, 0], [7, 0], [reach, 8], [reach - 1, 11], [0, 8]], [0, 3, 1.4, 1, 0], 4), 40);
            mould.lathe(brown, 0, 0, z, eased([[0, 12], [reach - 3, 12], [reach + 2, 10.4], [reach + 4, 4], [reach + 5, 9 - from - 6]], [0, 4, 4, 5, 0], 5), 48);
        }
        mould.lathe(brown, 0, 0, 96, eased([[13, 0], [9, 6], [4, 10], [0, 12]], [0, 4, 4, 0], 4), 30);
        for (let splash = 0; splash < 16; splash++) { const turn = splash * 0.39; mould.ball(choc("#8a5233"), Math.cos(turn) * 42, Math.sin(turn) * 42, 9.4, 4, 3, 1.6); }
    });
