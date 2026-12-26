import { clamp, mix } from "../Geometry.ts";
import { below, bone, egg, limb, sculpt } from "./Clay.ts";
import type { Diorama, Rect } from "./Diorama.ts";
import { hatted } from "./Folk.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Frame, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { black, blossoms, of, pane, ringOf, shine, softly, steel, water } from "./Outdoors.ts";
import { archway, brass, facade, graded, ink, iron, luck, pendant, whole } from "./Props.ts";

const oak: Skin = { kind: "wood", colour: "#ffffff", tint: 1 };
const legs: Skin = { ...oak, along: 2 };
const lack: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
const felt: Skin = { kind: "felt", colour: "#ffffff", tint: 2 };
const linen: Skin = { kind: "cloth", colour: "#ffffff", tint: 2 };
export const china: Skin = { kind: "enamel", colour: "#ebe2d2" };
const leafage = ["#5f9a4a", "#6fab52", "#4f8745"];
const bindings = ["#b5483f", "#3f6f94", "#d9a441", "#4f7f5a", "#7a5a8a", "#e0cfa8", "#8a4d3b", "#5c7487"];

const knob = (mould: Mould, x: number, y: number, z: number, reach = 1.2): void => mould.ball(brass, x, y, z, reach, reach, reach);
const book = (mould: Mould, colour: string, x: number, y: number, z: number, wide: number, deep: number, high: number, band = false): void => {
    mould.wear({ kind: "paper", colour });
    const corner = (across: number, back: number, up: number, outX: number, outY: number, outZ: number) => mould.corner(x + across * (wide / 2), y + back * deep, z + up * high, outX, outY, outZ);
    mould.weave(4, 2, (side, row) => corner(side < 2 ? -1 : 1, side % 3 ? 0 : -1, row, side < 2 ? -1 : 1, side % 3 ? 1.3 : 0, row * 0.2));
    const from = mould.corners;
    for (const [across, back] of [[-1, 0], [1, 0], [1, -1], [-1, -1]] as const) corner(across, back, 1, 0, 0.2, 1);
    mould.face(from, from + 1, from + 2);
    mould.face(from, from + 2, from + 3);
    if (band) for (const share of [0.18, 0.72]) pane(mould, { kind: "metal", colour: "#e0b64a" }, x, y + 0.12, z + high * share, wide * 0.94, 1);
};
const shelved = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number): void => {
    let along = 1;
    for (let place = 0; along < wide - 4; place++) {
        const chance = luck(seed, place);
        if (chance > 0.66 && along < wide - 18) {
            for (let lying = 0; lying < 3; lying++) mould.within(placed(moved(x - wide / 2 + along + 8, y, z + lying * 3.2), spun(-Math.PI / 2, 1)), () => book(mould, of(bindings, place + lying * 3 + seed), 1.5, -luck(seed, lying) * 2, -8 + lying * 0.7, 3, deep * 0.8, 15 - lying * 1.4));
            along += 18;
            continue;
        }
        const thick = 2.6 + 2.6 * luck(seed + 4, place);
        const tall = high * (0.6 + 0.34 * luck(seed + 7, place));
        const lean = chance < 0.36 ? 0.16 : 0;
        mould.within(placed(moved(x - wide / 2 + along + thick / 2 + lean * tall * 0.5, y - 1.4 * luck(seed + 2, place), z), spun(-lean, 1)), () => book(mould, of(bindings, Math.floor(luck(seed + 9, place) * 17) + place), -lean * tall * 0.5, 0, lean * 1.4, thick, deep * 0.8, tall, place % 3 === 0));
        along += thick + 0.3 + lean * tall * 0.9;
    }
};
const jarred = (mould: Mould, x: number, y: number, z: number, reach: number, high: number, seed: number, sides = 16): void => {
    const [tone, bits] = ([["#e9d6b4", ["#d8524a", "#f0c04a", "#5fa77a", "#5f8fc0", "#e588ab"]], ["#c98a3c", ["#b97a30", "#d89a4c"]], ["#a83f4a", ["#c9525c", "#8f3440"]], ["#d8c08a", ["#caa96a", "#e6d2a2"]], ["#8fae62", ["#7c9c50", "#a5c278"]]] as const)[seed % 5];
    mould.lathe({ kind: "glass", colour: tone }, x, y, z, eased([[0, 0], [reach, 0], [reach, high * 0.74], [reach * 0.74, high * 0.88], [0, high * 0.88]], [0, 1, reach * 0.5, 0.4, 0]), sides);
    for (let bit = 0; bit < 11; bit++) { const turn = 0.25 + ((bit * 0.62 + seed) % 1) * 2.6; mould.ball({ kind: "enamel", colour: of(bits, bit) }, x + Math.cos(turn) * reach * 0.86, y + Math.sin(turn) * reach * 0.86, z + high * (0.1 + 0.5 * ((bit * 0.37) % 1)), reach * 0.24, reach * 0.24, reach * 0.24); }
    mould.lathe({ kind: seed % 2 ? "metal" : "cloth", colour: seed % 2 ? "#c9ccd0" : of(["#e2574c", "#4f8597", "#e8c35a"], seed) }, x, y, z + high * 0.86, eased([[0, 0], [reach * 0.86, 0], [reach * 0.8, high * 0.13], [0, high * 0.15]], [0, 0.6, 0.8, 0]), sides);
};
const bottled = (mould: Mould, x: number, y: number, z: number, high: number, seed: number, sides = 14): void => {
    const kind = seed % 5;
    const [reach, neck, tone] = ([[0.17, 0.62, "#3f6b4a"], [0.21, 0.6, "#e6e0d2"], [0.16, 0.66, "#a8573a"], [0.3, 0.5, "#6a5a9a"], [0.19, 0.58, "#c98a3c"]] as const)[kind];
    const wide = reach * high;
    mould.lathe({ kind: "glass", colour: tone }, x, y, z, eased([[0, 0], [wide, 0], [wide, high * neck * 0.82], [high * 0.066, high * neck * 1.14], [high * 0.066, high * 0.94], [0, high * 0.94]], [0, 1, kind === 3 ? wide * 0.8 : 3, 2, 0.4, 0]), sides);
    mould.lathe({ kind: "paper", colour: of(["#f1e2bd", "#cfe0e6", "#f3cf72"], seed) }, x, y, z + high * 0.14, eased([[wide + 0.15, 0], [wide + 0.15, high * neck * 0.42]], 0), sides);
    mould.lathe({ kind: "clay", colour: of(["#d8a86a", "#c9473e", "#e8c35a"], seed) }, x, y, z + high * 0.92, eased([[0, 0], [high * 0.082, 0], [high * 0.074, high * 0.08], [0, high * 0.08]], 0.4), 10);
};
const crocks: readonly (readonly [readonly Flat[], readonly number[], string])[] = [
    [[[0, 0], [4, 0], [7.4, 6], [3, 13], [4.4, 17], [0, 15]], [0, 0.8, 3.4, 2, 0.6, 0], "#c2724c"],
    [[[0, 0], [3.4, 0], [3, 1.6], [7.6, 7], [7, 8], [0, 3.4]], [0, 0.6, 0.6, 4, 0.5, 0], "#e3c48f"],
    [[[0, 0], [5, 0], [6, 9], [5.4, 13], [4.4, 13], [0, 8]], [0, 1, 2, 0.6, 0.4, 0], "#4f8597"],
    [[[0, 0], [4, 0], [6.4, 5], [6, 11], [2, 15], [2.6, 21], [0, 19]], [0, 0.8, 3, 3, 2, 0.4, 0], "#8c5a7a"],
];
const potteried = (mould: Mould, x: number, y: number, z: number, size: number, seed: number, sides = 16): void => {
    const [points, round, tone] = crocks[seed % 4];
    mould.within(placed(moved(x, y, z), sized(size)), () => {
        mould.lathe({ kind: "enamel", colour: seed % 3 ? tone : of(["#7f9a6a", "#d9a441", "#b5524a"], seed) }, 0, 0, 0, eased(points, round), sides);
        if (seed % 4 === 3) for (let bloom = 0; bloom < 3; bloom++) { const lean = (bloom - 1) * 5; mould.tube({ kind: "clay", colour: "#6a9a48" }, [[0, 0, 18], [lean, 0, 30 + (bloom % 2) * 4]], 0.7, 5); mould.ball({ kind: "clay", colour: of(blossoms, bloom + seed) }, lean, 0, 31 + (bloom % 2) * 4, 3, 3, 2.6); }
    });
};
const tinned = (mould: Mould, x: number, y: number, z: number, high: number, seed: number): void => {
    const tone = of(["#c9473e", "#3f7a8a", "#e0a93f", "#5f8f56", "#e6dac0"], seed * 2);
    if (seed % 2) { mould.box({ kind: "paper", colour: tone }, x, y, z, high * 0.62, high * 0.4, high, 0.8); pane(mould, { kind: "paper", colour: "#f4ecdf" }, x, y + high * 0.2 + 0.1, z + high * 0.34, high * 0.44, high * 0.3); }
    else { mould.lathe(steel, x, y, z, eased([[0, 0], [high * 0.3, 0], [high * 0.3, high * 0.8], [0, high * 0.78]], 0.5), 16); mould.lathe({ kind: "paper", colour: tone }, x, y, z + high * 0.1, eased([[high * 0.31, 0], [high * 0.31, high * 0.58]], 0), 16); }
};
const goods = ["books", "jars", "bottles", "pottery", "tins", "mixed"] as const;
const stocked = (mould: Mould, kind: (typeof goods)[number], x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number, sides = 16): void => {
    if (kind === "books") return shelved(mould, x, y + deep * 0.36, z, wide, deep, high, seed);
    const count = Math.round(wide / (kind === "bottles" ? 9.4 : kind === "tins" ? 11 : 14.4));
    for (let place = 0; place < count; place++) {
        const [at, back] = [x + ((place + 0.5) / count - 0.5) * wide + (luck(seed + 1, place) - 0.5) * 2.4, y + (luck(seed + 2, place) - 0.5) * deep * 0.24];
        const [pick, tall] = [place * 2 + seed + (place % 3), high * (0.62 + 0.3 * luck(seed + 3, place))];
        const own = kind === "mixed" ? of(["jars", "pottery", "bottles", "tins"] as const, pick) : kind;
        if (own === "jars") jarred(mould, at, back, z, Math.min(5.6, tall * 0.32), tall, pick, sides);
        else if (own === "bottles") bottled(mould, at, back, z, tall * 1.06, pick, sides - 2);
        else if (own === "pottery") potteried(mould, at, back, z, tall / 21, pick, sides);
        else tinned(mould, at, back, z, tall * 0.9, pick);
    }
};

export const draped = (mould: Mould, skin: Skin, edge: (turn: number) => Flat, high: number, drop: number, folds: number, deep = 1.7): void =>
    mould.sheet(skin, folds * 7 + 1, 10, (across, down) => {
        const [x, y] = edge(across * whole);
        if (down < 0.23) return [x * (down / 0.23) * 0.985, y * (down / 0.23) * 0.985, high];
        const fall = (down - 0.23) / 0.77;
        const out = 1 + (Math.min(1, fall * 3) * 0.8 + deep * fall * (0.6 + Math.sin(across * whole * folds)) + 1.6 * fall) / Math.hypot(x, y);
        return [x * out, y * out, high - 1.2 * Math.min(1, fall * 6) - drop * fall];
    });
export const boxed = (wide: number, deep: number, soft = 5) => (turn: number): Flat => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const far = 1 / Math.max(Math.abs(cos) / (wide / 2), Math.abs(sin) / (deep / 2));
    const [x, y] = [cos * far, sin * far];
    const [overX, overY] = [Math.max(0, Math.abs(x) - wide / 2 + soft), Math.max(0, Math.abs(y) - deep / 2 + soft)];
    const pull = Math.hypot(overX, overY) > soft ? soft / Math.hypot(overX, overY) : 1;
    return [Math.sign(x) * (Math.abs(x) - overX + overX * pull), Math.sign(y) * (Math.abs(y) - overY + overY * pull)];
};
const footed = (mould: Mould, skin: Skin, reach: number, high: number, count = 3, thick = 1.9): void => { for (let foot = 0; foot < count; foot++) { const turn = (foot / count) * whole + Math.PI / 6; mould.tube(skin, curve([Math.cos(turn) * 1.4, Math.sin(turn) * 1.4, high], [Math.cos(turn) * reach * 0.5, Math.sin(turn) * reach * 0.5, high * 0.9], [Math.cos(turn) * reach, Math.sin(turn) * reach, thick * 0.7], 7), thick, 7); } };
export const table = (variant: 0 | 1 | 2 | 3 | 4): Mould =>
    model(`in table${variant}`, (mould) => {
        if (variant === 0) {
            for (let board = 0; board < 5; board++) mould.box({ ...oak, colour: of(["#ffffff", "#f0f0f0", "#fafafa"], board * 2) }, (luck(board, 3) - 0.5) * 1.4, board * 10.6 - 21.2, 21, 98, 10.3, 3.4, 1);
            for (const side of [-1, 1]) { mould.box({ ...oak, colour: "#d8d8d8" }, 0, side * 20, 15.4, 84, 3, 6, 0.8); mould.box({ ...oak, colour: "#d8d8d8" }, side * 41, 0, 5, 3.4, 40, 3.4, 0.8); for (const end of [-1, 1]) mould.box({ ...legs, colour: "#e6e6e6" }, side * 41, end * 20, 0, 6, 6, 21.4, 1.2); }
            mould.box({ ...oak, colour: "#d8d8d8" }, 0, 0, 5, 82, 4.4, 3.4, 0.8);
        } else if (variant === 1) {
            mould.lathe(oak, 0, 0, 21, eased([[0, 0], [28, 0], [31, 2], [30, 3.6], [0, 3.6]], [0, 1, 1, 1, 0]), 48);
            mould.lathe({ ...legs, colour: "#e6e6e6" }, 0, 0, 5, eased([[0, 0], [4, 0], [5.4, 4], [2.6, 9], [4, 14], [6, 16.4], [0, 16.4]], [0, 1.4, 2, 2, 2, 1, 0]), 18);
            footed(mould, { ...oak, colour: "#e6e6e6" }, 19, 8, 4, 2.4);
        } else if (variant === 2) {
            mould.lathe({ kind: "stone", colour: "#ffffff", tint: 2 }, 0, 0, 22, eased([[0, 0], [18, 0], [18, 2.6], [0, 2.6]], 1), 36);
            mould.tube(brass, ringOf(18, 23.2, 34), 0.9, 5);
            mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 6, eased([[0, 0], [2.4, 0], [1.5, 5], [2.4, 9], [1.4, 14], [6, 16.4], [0, 16.4]], [0, 0.8, 1, 1, 1, 0.6, 0]), 14);
            footed(mould, { kind: "enamel", colour: "#ffffff", tint: 1 }, 14, 8, 3, 1.5);
        } else {
            draped(mould, linen, variant === 3 ? boxed(100, 52) : (turn) => [Math.cos(turn) * 32, Math.sin(turn) * 32], 24.6, variant === 3 ? 11 : 22, variant === 3 ? 22 : 15);
            for (const side of [-1, 1]) for (const end of [-1, 1]) if (variant === 3) mould.box(legs, side * 43, end * 20, 0, 5.4, 5.4, 22, 1.2);
        }
    });

export const chair = (variant: number): Mould =>
    model(`in chair${variant % 5}`, (mould) => {
        const kind = variant % 5;
        if (kind === 0 || kind === 2) {
            for (const side of [-1, 1]) {
                mould.box(legs, side * 8, 8, 0, 3, 3, 14, 0.9);
                mould.tube(legs, [[side * 8, -8.4, 0], [side * 8, -8, 15], [side * 8.4, -11, 35]], 1.6, 7);
                for (const y of [4, -4]) mould.tube({ ...oak, colour: "#dcdcdc" }, [[side * 8, 8, 5], [side * 8, -8, 5]], 0.8, y > 0 ? 5 : 4);
            }
            mould.tube({ ...oak, colour: "#dcdcdc" }, [[-8, 8, 7], [8, 8, 7]], 0.9, 5);
            if (kind === 0) {
                mould.box(oak, 0, 0, 13, 20.4, 20, 2.8, 1.2);
                for (const [up, y] of [[20.6, -9], [26, -9.8], [31, -10.6]]) mould.sheet(oak, 7, 4, (across, down) => [(across - 0.5) * 16.6, y - 1.6 * Math.sin(across * Math.PI) + 0.6, up + 3.6 - down * 3.6 + 0.8 * Math.sin(across * Math.PI)]);
                for (const [up, y] of [[20.6, -9], [26, -9.8], [31, -10.6]]) mould.tube(oak, Array.from({ length: 7 }, (_, step): Vec => [(step / 6 - 0.5) * 16.6, y - 1.6 * Math.sin((step / 6) * Math.PI), up + 1.8 + 0.8 * Math.sin((step / 6) * Math.PI)]), 1.5, 6);
            } else {
                mould.box({ ...oak, colour: "#dcdcdc" }, 0, 0, 11.4, 20, 19.4, 2.6, 1);
                mould.box(felt, 0, 0.4, 13.4, 20.4, 20, 4.2, 2.1);
                mould.within(placed(moved(0, -9.6, 19), spun(0.13, 0)), () => { mould.box(oak, 0, 0, 0, 20, 2.6, 17.4, 1.2); mould.box(felt, 0, 1.4, 1.6, 16, 2.6, 13.6, 1.3); });
            }
        } else if (kind === 1) {
            mould.lathe(oak, 0, 0, 13, eased([[0, 0], [10, 0], [10.4, 1.4], [9.4, 2.8], [0, 1.8]], [0, 0.8, 0.8, 0.6, 0]), 28);
            for (const side of [-1, 1]) for (const end of [-1, 1]) mould.tube(legs, [[side * 6.6, end * 6.6, 13], [side * 9, end * 9, 0]], 1.2, 7);
            mould.tube(oak, ringOf(7.6, 6, 22), 0.8, 5);
            for (const [half, top, thick] of [[9, 36, 1.3], [5, 31, 1]] as const) mould.tube(oak, Array.from({ length: 17 }, (_, step): Vec => { const turn = (step / 16) * Math.PI; return [-Math.cos(turn) * half * (1 + 0.12 * Math.sin(turn)), -7.6 - 3.6 * Math.sin(turn) ** 0.8, 14 + (top - 14) * Math.sin(turn) ** 0.55]; }), thick, 7);
        } else if (kind === 3) {
            const shell: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
            for (const lift of [0, 1.3]) mould.sheet(lift ? shell : { ...shell, colour: "#d8d8d8" }, 13, 15, (across, down) => {
                const [side, bend] = [across * 2 - 1, down * 2.2];
                const wide = 10.6 * (1 - 0.2 * down) * (1 - 0.34 * Math.max(0, (down - 0.78) / 0.22) ** 2 - 0.2 * Math.max(0, (0.14 - down) / 0.14) ** 2);
                return [side * wide, (bend < 1 ? 10.4 - bend * 17 : -6.6 - (bend - 1) * 5.4) + (bend < 1 ? 0 : side * side * 2.6), 14 + lift * 0.7 + (bend < 1 ? 1.6 * Math.max(0, bend - 0.6) - 0.8 * (1 - bend) : 0.6 + (bend - 1) * 15.6) + side * side * (bend < 1 ? 2.4 : 0.6)];
            });
            for (const side of [-1, 1]) for (const end of [-1, 1]) mould.tube({ kind: "wood", colour: "#cfa474", along: 2 }, [[side * 5, end * 4, 13.6], [side * 9.4, end * 8.6, 0]], (share) => 1.5 - 0.5 * share, 7);
        } else {
            for (const side of [-1, 1]) { mould.tube(black, [[side * 8.6, 9, 0], [side * 8.6, -9.6, 33]], 1, 6); mould.tube(black, [[side * 8.6, -9, 0], [side * 8.6, 8.6, 14]], 1, 6); }
            for (let slat = 0; slat < 5; slat++) mould.box(oak, 0, 8 - slat * 4, 13.4, 19, 3.3, 1.6, 0.6);
            for (let slat = 0; slat < 3; slat++) mould.within(placed(moved(0, -5.8 - slat * 1.9, 22.6 + slat * 4), spun(0.5, 0)), () => mould.box(oak, 0, 0, 0, 19, 1.5, 3.2, 0.6));
        }
    });

export const stool = (variant: 0 | 1 | 2): Mould =>
    model(`in stool${variant}`, (mould) => {
        if (variant === 0) {
            mould.lathe(oak, 0, 0, 13, eased([[0, 0], [9, 0], [10, 1.6], [9.4, 3.2], [0, 2.6]], [0, 0.8, 1, 0.8, 0]), 28);
            for (let leg = 0; leg < 3; leg++) { const turn = (leg / 3) * whole + 0.5; mould.tube(legs, [[Math.cos(turn) * 5, Math.sin(turn) * 5, 13.4], [Math.cos(turn) * 9, Math.sin(turn) * 9, 0]], (share) => 1.4 + 0.5 * Math.sin(share * Math.PI), 8); }
            mould.tube({ ...oak, colour: "#dcdcdc" }, ringOf(6.6, 6, 3).map(([x, y, z]): Vec => [x, y, z]), 0.8, 5);
        } else if (variant === 1) {
            mould.lathe(steel, 0, 0, 0, eased([[0, 0], [9.4, 0], [8, 2], [1.8, 3], [1.6, 22], [5, 24], [0, 24]], [0, 0.8, 0.8, 1.4, 1, 0.6, 0]), 26);
            mould.tube(steel, ringOf(6.6, 9.4, 20), 0.8, 6);
            for (const turn of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) mould.tube(steel, [[Math.cos(turn) * 1.6, Math.sin(turn) * 1.6, 9.4], [Math.cos(turn) * 6.6, Math.sin(turn) * 6.6, 9.4]], 0.6, 5);
            mould.lathe(felt, 0, 0, 23.6, eased([[0, 0], [9.4, 0], [10, 3], [8, 5.4], [0, 5.8]], [0, 1, 2, 2, 0]), 28);
            mould.tube(steel, ringOf(9.8, 24.4, 26), 0.8, 6);
        } else {
            mould.lathe(felt, 0, 0, 0, eased([[0, 0], [12, 0], [14.4, 5], [13, 12], [0, 13.6]], [0, 2, 5, 4, 0]), 32);
            for (let seam = 0; seam < 8; seam++) mould.tube({ kind: "felt", colour: "#d2d2d2", tint: 2 }, Array.from({ length: 7 }, (_, step): Vec => { const lift = (step / 6) * 1.5; return [Math.cos((seam / 8) * whole) * 14 * Math.cos(lift * 0.98), Math.sin((seam / 8) * whole) * 14 * Math.cos(lift * 0.98), 6 + 7.6 * Math.sin(lift)]; }), 0.4, 4);
            mould.ball({ kind: "felt", colour: "#d2d2d2", tint: 2 }, 0, 0, 13.6, 1.8, 1.8, 0.9);
        }
    });

interface Shell {
    wide: number;
    deep: number;
    arm: number;
    back: number;
    wall?: number;
    roll?: number;
    bend?: number;
    rake?: number;
    crown?: number;
    rise?: Flat;
}
const upholster = (mould: Mould, { wide, deep, arm, back, wall = 3.6, roll = wall, bend = 9, rake = 0.16, crown = 0, rise = [5, -8] }: Shell): ((x: number, up: number) => Vec) => {
    const [half, front, rear] = [wide / 2 - wall, deep / 2 - wall, wall - deep / 2];
    const [side, turned] = [front - rear - bend, (bend * Math.PI) / 2];
    const long = 2 * (side + turned + half - bend);
    const placeOf = (at: number): readonly [x: number, y: number, outX: number, outY: number] => {
        if (at > long / 2) { const [x, y, outX, outY] = placeOf(long - at); return [-x, y, -outX, outY]; }
        const turn = clamp((at - side) / turned, 0, 1) * (Math.PI / 2);
        return [bend - half - Math.cos(turn) * bend + Math.max(0, at - side - turned), rear + bend - Math.sin(turn) * bend + Math.max(0, side - at), -Math.cos(turn), -Math.sin(turn)];
    };
    const leaning = ([x, y, outX, outY]: readonly [x: number, y: number, outX: number, outY: number], out: number, up: number, lean: number): Vec => { const far = out + lean * Math.max(0, up - 11); return [x + outX * far, y + outY * far, up]; };
    const columns = 2 * Math.round(long / 4) + 1;
    const rings = Array.from({ length: columns }, (_, column) => {
        const place = placeOf((column / (columns - 1)) * long);
        const risen = clamp((rise[0] - place[1]) / (rise[0] - rise[1]), 0, 1);
        const share = risen * risen * (3 - 2 * risen);
        const [high, reach] = [mix(arm, back, share) + crown * share * Math.cos((place[0] / half) * (Math.PI / 2)), mix(roll, wall, share)];
        const sink = Math.acos((2 * wall - reach) / reach);
        const under = high - reach * (1 + Math.sin(sink));
        const over = Array.from({ length: 12 }, (_, step): Flat => { const turn = Math.PI - (step / 11) * (Math.PI + sink * 0.86); return [reach - wall + Math.cos(turn) * reach, high - reach + Math.sin(turn) * reach]; });
        const girth: readonly Flat[] = [[-wall, 4], [-wall, (4 + high - reach) / 2], ...over, [wall + (reach - wall) * 0.2, under - (reach - wall) * 0.5], [wall, under - (reach - wall) * 1.6], [wall, (under + 5) / 2], [wall, 5.4], [wall - 1.2, 4]];
        const inside = girth.map(([, up], row): Flat => (row > 1 && row < 14 ? [reach - wall, high - reach] : [0, up]));
        return [girth, inside].map((line) => line.map(([out, up]) => leaning(place, out, up, rake * share + 0.03)));
    });
    const spots = rings.map(([girth]) => girth);
    const rows = spots[0].length;
    const outs = spots.map((_, column) => spots[column].map((_, row): Vec => {
        const [ahead, behind, over, under] = [spots[Math.min(columns - 1, column + 1)][row], spots[Math.max(0, column - 1)][row], spots[column][Math.min(rows - 1, row + 1)], spots[column][Math.max(0, row - 1)]];
        const [[ax, ay, az], [bx, by, bz]] = [[0, 1, 2].map((axis) => ahead[axis] - behind[axis]), [0, 1, 2].map((axis) => over[axis] - under[axis])];
        const out = [by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax];
        const far = Math.hypot(...out) || 1;
        return [out[0] / far, out[1] / far, out[2] / far];
    }));
    mould.wear(felt);
    mould.weave(columns, rows, (column, row) => mould.corner(...spots[column][row], ...outs[column][row]));
    for (const end of [0, columns - 1]) mould.weave(rows, 6, (row, ring) => {
        const [across, on] = [Math.cos((ring / 5) * (Math.PI / 2)), Math.sin((ring / 5) * (Math.PI / 2))];
        const [[x, y, z], [toX, , toZ], [outX, , outZ]] = [spots[end][row], rings[end][1][row], outs[end][row]];
        mould.corner(mix(toX, x, across), y + wall * on, mix(toZ, z, across), outX * across, on, outZ * across);
    });
    mould.box(felt, 0, 0.4, 4, (half - wall) * 2 + 3, deep - 3, 8.6, 2.6);
    return (x, up) => leaning(placeOf(long / 2 + x), -wall, up, rake + 0.03);
};
const padded = (mould: Mould, colour: string, [left, back, right, front]: Rect, z: number, high: number, inLeft = 3, inRight = inLeft): void => {
    const loop = softly([[left, back], [right, back], [right, front], [left, front]], [inLeft, inRight, 3.6, 3.6]);
    const [midX, midY] = [(left + right) / 2, (back + front) / 2];
    const ridges = eased([[0, 0], [11.2, 0], [12, high * 0.3], [12, high * 0.66], [10.4, high], [0, high * 1.14]], [0, 0.6, high * 0.3, high * 0.3, 1.4, 0]);
    mould.wear({ ...felt, colour });
    mould.weave(loop.length, ridges.length, (place, ring) => {
        const [[x, y], [nextX, nextY], [lastX, lastY], [reach, up, outward, upward]] = [loop[place], loop[(place + 1) % loop.length], loop[(place + loop.length - 1) % loop.length], ridges[ring]];
        const far = Math.hypot(nextX - lastX, nextY - lastY) || 1;
        mould.corner(midX + ((x - midX) * reach) / 12, midY + ((y - midY) * reach) / 12, z + up, ((nextY - lastY) / far) * outward, ((lastX - nextX) / far) * outward, upward);
    }, true);
    mould.tube({ ...felt, colour: "#c9c9c9" }, [...loop, loop[0]].map(([x, y]): Vec => [x, y, z + high * 0.74]), 0.5, 5);
};
const buttons = (mould: Mould, wide: number, rows: number, spotOf: (across: number, row: number) => Vec): void => { for (let row = 0; row < rows; row++) for (let across = 0; across < wide - (row % 2); across++) mould.ball({ kind: "felt", colour: "#bdbdbd", tint: 2 }, ...spotOf((across + 0.5 + (row % 2) * 0.5) / wide, row), 0.9, 0.7, 0.9); };
export const armchair = (variant: number): Mould =>
    model(`in armchair${variant % 3}`, (mould) => {
        if (variant % 3 === 2) {
            for (const side of [-1, 1]) {
                mould.tube(oak, Array.from({ length: 11 }, (_, step): Vec => { const turn = -0.62 + (step / 10) * 1.24; return [side * 12, Math.sin(turn) * 34, 34.6 - Math.cos(turn) * 34 + 0.8]; }), 1.5, 7);
                mould.tube(legs, [[side * 11.6, 10, 3], [side * 11.6, 10, 22]], 1.3, 6);
                mould.tube(legs, [[side * 11.6, -9, 3], [side * 11.6, -10, 14], [side * 11, -18, 44]], 1.4, 6);
                mould.box(oak, side * 11.8, 1, 21.6, 4, 24, 1.8, 0.8);
            }
            mould.box(oak, 0, 0.6, 12.4, 25, 22, 2.4, 1);
            mould.box(felt, 0, 1, 14.6, 21, 19, 2.6, 1.3);
            for (let rod = 0; rod < 6; rod++) mould.tube(oak, [[rod * 3.6 - 9, -9.6, 14], [rod * 3.6 - 9, -17.4, 42]], 0.7, 5);
            mould.within(placed(moved(0, -18.4, 42), spun(0.27, 0)), () => mould.box(oak, 0, 0, 0, 25, 2.4, 6.4, 1.1));
            return;
        }
        const wing = variant % 3 === 0;
        for (const side of [-1, 1]) for (const y of [11, -11]) mould.lathe({ kind: "wood", colour: "#7a5236" }, side * 13, y, 0, eased([[0, 0], [1.4, 0], [2.2, 5], [0, 5]], 0.5), 10);
        const back = upholster(mould, wing ? { wide: 37, deep: 33, arm: 23, back: 43, roll: 4.6, bend: 7.5, rise: [3.5, -7], crown: 3 } : { wide: 38, deep: 34, arm: 24, back: 33, wall: 4, bend: 12, rake: 0.2, rise: [9, -12], crown: 1.4 });
        padded(mould, "#f6f6f6", wing ? [-11.4, -9.4, 11.4, 15.8] : [-11.2, -8.8, 11.2, 16.2], 11.6, 6.6, wing ? 4 : 7.6);
        buttons(mould, 3, wing ? 3 : 2, (across, row) => back((across - 0.5) * 20, 23 + row * (wing ? 6.6 : 4.4)));
    });
export const sofa = (variant: number): Mould =>
    model(`in sofa${variant % 2}`, (mould) => {
        const kind = variant % 2;
        const feet = (spots: readonly Flat[]) => { for (const [x, y] of spots) mould.lathe({ kind: "wood", colour: "#7a5236" }, x, y, 0, eased([[0, 0], [1.4, 0], [2.4, 5], [0, 5]], 0.5), 10); };
        feet([[-40, 11], [40, 11], [-40, -11], [40, -11]]);
        const back = upholster(mould, kind ? { wide: 96, deep: 33, arm: 23, back: 29, roll: 4.8, bend: 8, rise: [4, -8], crown: 6 } : { wide: 95, deep: 33, arm: 22, back: 32, wall: 4, bend: 9, rise: [4, -10] });
        for (let pad = 0; pad < 3; pad++) padded(mould, of(["#f4f4f4", "#fbfbfb", "#efefef"], pad), [pad * 26.6 - 39.7, -9.4, pad * 26.6 - 13.5, 15.8], 11.6, 6.6, pad ? 2.4 : 4.6, pad === 2 ? 4.6 : 2.4);
        if (kind) buttons(mould, 9, 2, (across, row) => back((across - 0.5) * 76, 22.4 + row * 5.4));
        else for (let pad = 0; pad < 3; pad++) facade(mould, pad * 26.6 - 26.6, -10.4, 17.4, () => mould.within(spun(-0.21, 0), () => padded(mould, of(["#fbfbfb", "#efefef", "#f6f6f6"], pad), [-13.1, -15.6, 13.1, 0], 0, 5)));
        for (const [x, turn, tone] of [[-31, 0.24, "#f0c552"], [31, -0.3, "#e9dcc4"]] as const) mould.within(placed(moved(x, kind ? -4 : 1.4, 23.4), spun(turn), spun(0.32, 0)), () => mould.blob({ kind: "cloth", colour: tone }, 0, 0, 1, 8, 3.4, 7.4, 0.08, x, 1.2, 18));
    });
export const cushion = (variant: number): Mould =>
    model(`in cushion${variant % 3}`, (mould) => {
        if (variant % 3 === 2) { mould.lathe(felt, 0, 0, 0, eased([[0, 0], [11, 0], [13, 3.4], [11, 6.8], [0, 5.4]], [0, 2, 3, 2, 0]), 30); mould.ball({ kind: "felt", colour: "#cfcfcf", tint: 2 }, 0, 0, 5.8, 1.5, 1.5, 0.8); return; }
        const [wide, deep] = variant % 3 ? [30, 15] : [23, 23];
        for (const side of [0, 1]) mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1 }, 15, 15, (across, down) => { const [u, v] = [across * 2 - 1, down * 2 - 1]; const puff = ((1 - u ** 4) * (1 - v ** 4)) ** 0.5; const pinch = 1 - 0.08 * (1 - Math.abs(u * v)); return [(u * wide * pinch) / 2, (v * deep * pinch) / 2, 4 + (side ? 1 : -1) * 4 * puff]; });
        for (const x of [-1, 1]) for (const y of [-1, 1]) { mould.ball({ kind: "cloth", colour: "#ffffff", tint: 2 }, (x * wide) / 2, (y * deep) / 2, 3.6, 1); mould.lathe({ kind: "cloth", colour: "#ffffff", tint: 2 }, x * (wide / 2 + 0.6), y * (deep / 2 + 0.6), 0.2, eased([[0, 0], [1.3, 0], [0.4, 3], [0, 3]], 0.4), 7); }
        for (const shift of [-0.24, 0.24]) mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, Array.from({ length: 13 }, (_, step): Vec => { const v = (step / 12) * 2 - 1; return [shift * wide, (v * deep) / 2 * 0.95, 4.2 + 4 * ((1 - (shift * 2) ** 4) * (1 - v ** 4)) ** 0.5]; }), 0.7, 5);
    });

export const bookcase = (variant: number): Mould =>
    model(`in bookcase${variant % 5}`, (mould) => {
        const own = variant % 5;
        const [wide, deep, floor] = [74, 19, 27];
        mould.box({ ...oak, colour: "#bdbdbd" }, 0, 1, 0, wide - 2, 2, 114, 0.8);
        for (const side of [-1, 1]) mould.box({ ...legs }, side * (wide / 2 - 1.4), 9, 0, 3.4, deep, 116, 1);
        for (let row = 0; row < 4; row++) mould.box(oak, 0, 9, 3 + row * floor, wide - 3, deep - 1, 2.6, 0.9);
        mould.box(oak, 0, 9.4, 112, wide + 4, deep + 3, 4, 1.3);
        mould.box({ ...oak, colour: "#dcdcdc" }, 0, 17.6, 0, wide - 4, 2, 4, 0.7);
        const kinds = ([["books", "books", "books", "books"], ["jars", "tins", "jars", "bottles"], ["books", "mixed", "books", "books"], ["pottery", "mixed", "pottery", "jars"], ["tins", "bottles", "bottles", "tins"]] as const)[own];
        for (const [row, kind] of kinds.entries()) stocked(mould, kind, 0, 9, 5.7 + row * floor, wide - 8, deep - 5, floor - 6, own * 5 + row * 3 + 1, 11);
        if (own % 2 === 0) { mould.box({ kind: "paper", colour: "#c9956a" }, -18, 9, 116, 22, 14, 10, 1.4); mould.lathe({ kind: "enamel", colour: "#4f8597" }, 16, 9, 115.6, eased(crocks[0][0], crocks[0][1]), 16); }
    });

export const jar = (variant: number): Mould => model(`in sweet jar${variant % 5}`, (mould) => jarred(mould, 0, 0, 0, 7, 21, variant % 5, 24));
export const flask = (variant: number): Mould => model(`in flask${variant % 5}`, (mould) => bottled(mould, 0, 0, 0, 27, variant % 5, 22));
export const vase = (variant: number): Mould => model(`in vase${variant % 4}`, (mould) => potteried(mould, 0, 0, 0, 1.3, variant % 4, 26));
export const books = (variant: number): Mould =>
    model(`in books${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const lying = (tone: string, x: number, y: number, z: number, wide: number, deep: number, high: number, turn: number) => mould.within(placed(moved(x, y, z), spun(turn)), () => {
            mould.box({ kind: "paper", colour: "#efe5cf" }, 0.7, -0.6, 0.5, wide - 1.6, deep - 1.6, high - 1, 0.4);
            for (const up of [0, high - 0.9]) mould.box({ kind: "paper", colour: tone }, 0, 0, up, wide, deep, 0.9, 0.4);
            mould.box({ kind: "paper", colour: tone }, 0, deep / 2 - 0.5, 0, wide, 1.2, high, 0.5);
            for (const at of [-0.34, 0.34]) pane(mould, brass, at * wide, deep / 2 + 0.16, high * 0.16, 0.9, high * 0.68);
        });
        if (kind === 0 || kind === 4) for (let pile = 0; pile < (kind ? 7 : 4); pile++) lying(of(bindings, pile * 3 + kind), (luck(kind + 3, pile) - 0.5) * (kind ? 4 : 2), (luck(kind + 5, pile) - 0.5) * 2, pile * 4.4, 22 - pile * (kind ? 0.9 : 1.6), 16 - pile * (kind ? 0.6 : 1), 4.3, (luck(kind + 7, pile) - 0.5) * 0.7);
        else if (kind === 1) { shelved(mould, 0, 5, 0, 36, 12, 20, 21); mould.box(brass, 18, 0, 0, 2, 10, 11, 0.8); }
        else if (kind === 2) {
            for (const side of [-1, 1]) {
                mould.within(placed(moved(side * 8.4, 0, 0)), () => mould.box({ kind: "paper", colour: bindings[1] }, 0, 0, 0, 17.6, 23, 1, 0.4));
                mould.sheet({ kind: "paper", colour: "#f4ead4" }, 10, 4, (across, down) => [side * across * 16, (down - 0.5) * 21, 1.6 + 2.6 * Math.sin(Math.min(1, across * 1.3 + 0.06) * Math.PI) ** 0.7 * (1 - across * 0.4)], side);
                for (let line = 0; line < 6; line++) mould.box({ kind: "paper", colour: "#9b9080" }, side * 8.4, line * 3 - 7.6, 3.4 - (line % 2) * 0.02, line === 5 ? 6 : 10.4, 0.7, 0.5, 0.2);
            }
            mould.box({ kind: "cloth", colour: "#c9473e" }, 1.4, 11, 2.4, 1.6, 9, 0.5, 0.2);
        } else lying(bindings[3], 0, 0, 0, 23, 17, 4.6, 0.12);
    });

export const cupboard = (): Mould =>
    model("in cupboard", (mould) => {
        const [wide, deep] = [74, 24];
        const mid = deep / 2;
        const inner: Skin = { ...oak, colour: "#e2e2e2" };
        const leaf: Skin = { ...oak, colour: "#f2f2f2", along: 2 };
        for (const side of [-1, 1]) for (const y of [3, deep - 3]) mould.lathe(oak, side * (wide / 2 - 4), y, 0, eased([[0, 0], [1.4, 0], [2.4, 5], [0, 5]], 0.5), 10);
        mould.box(legs, 0, mid, 4, wide, deep, 34, 1.6);
        mould.box(oak, 0, mid + 0.6, 35.6, wide + 3.4, deep + 3, 3.2, 1.2);
        for (const side of [-1, 1]) { mould.box(leaf, side * 18, deep + 0.4, 7, 32, 2, 19, 0.9); mould.box({ ...inner, along: 2 }, side * 18, deep + 1.2, 10, 25, 1.4, 13, 0.8); knob(mould, side * 4.4, deep + 2.4, 17); mould.box(inner, side * 18, deep + 0.4, 28, 32, 2, 8, 0.8); knob(mould, side * 18, deep + 2.2, 32); }
        mould.box({ ...legs, colour: "#c6c6c6" }, 0, 1.4, 40, wide - 4, 2.4, 57, 0.8);
        for (const side of [-1, 1]) mould.box(legs, side * (wide / 2 - 3), 7, 40, 3, 13, 57, 1);
        for (const up of [57, 76]) mould.box(oak, 0, 7, up, wide - 6, 13, 2, 0.7);
        mould.box(oak, 0, 7.6, 96, wide + 1, 17, 4, 1.4);
        for (const [row, up] of [59, 78].entries()) for (let dish = 0; dish < 4; dish++) facade(mould, dish * 16 - 24, 4.4, up + 7.4, () => mould.within(spun(-0.12, 0), () => { mould.lathe(china, 0, 0, 0, eased([[0, 0], [4.4, 0], [7.4, 1.6], [7, 2.4], [0, 1.4]], [0, 1, 0.6, 0.5, 0]), 22); mould.tube({ kind: "enamel", colour: of(["#3f7fae", "#c9473e"], row) }, ringOf(5.8, 1.7, 20), 0.6, 4); }));
        for (let mug = 0; mug < 5; mug++) mould.lathe({ kind: "enamel", colour: of(["#e2574c", "#f0c552", "#5fa7a0", "#e9dcc4", "#7f9a5a"], mug) }, mug * 12 - 24, 15, 40, eased([[0, 0], [3, 0], [3.6, 6.4], [3, 6.4], [2.6, 2], [0, 2]], [0, 0.8, 0.5, 0.4, 0.8, 0]), 14);
    });

export const kitchen = (variant: 1 | 4): Mould =>
    model(`in kitchen${variant}`, (mould) => {
        if (variant === 4) {
            mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 12, 2, 40, 25, 72, 5);
            mould.box({ kind: "enamel", colour: "#d9d9d9", tint: 1 }, 0, 24.4, 24, 37, 1.4, 1.2, 0.5);
            for (const [z, high] of [[30, 15], [8, 11]] as const) mould.box(steel, -14.4, 26, z, 2.2, 2.2, high, 0.9);
            for (const [x, z, tone] of [[6, 60, "#e8c35a"], [11, 54, "#d8524a"], [3, 50, "#5fa77a"]] as const) mould.box({ kind: "paper", colour: tone }, x, 24.8, z, 5, 0.8, 5, 0.4);
            for (const side of [-1, 1]) mould.box(ink, side * 14, 18, 0, 5, 6, 3, 1);
            return;
        }
        mould.box({ kind: "painted", colour: "#c8c8c8", tint: 1 }, 0, 10, 0, 41, 18, 4, 0.8);
        mould.box({ kind: "painted", colour: "#e6e6e6", tint: 1 }, 0, 11, 3.4, 44, 22, 22.6, 1.2);
        mould.box({ kind: "enamel", colour: "#e6ddcd" }, 0, 11.4, 3.4, 43.4, 23, 25, 1.6);
        mould.box(ink, 0, 11.6, 27.4, 42, 22.6, 2.4, 1);
        mould.box(black, 0, 23, 6, 34, 1.8, 14, 1.4);
        pane(mould, shine(false, "#ffb35a", 0.4), 0, 24.05, 8.4, 25, 8.4);
        mould.tube(brass, [[-14, 23.4, 21.4], [-14, 25, 21.4], [14, 25, 21.4], [14, 23.4, 21.4]], 0.7, 5);
        for (let dial = 0; dial < 5; dial++) mould.within(placed(moved(dial * 7.6 - 15.2, 23.4, 25), spun(-Math.PI / 2, 0)), () => mould.lathe({ kind: "enamel", colour: "#c9473e" }, 0, 0, 0, eased([[0, 0], [2, 0], [1.6, 1.8], [0, 1.8]], 0.5), 12));
        for (const x of [-10.6, 10.6]) for (const y of [6.4, 17]) { mould.tube(black, ringOf(4, 30.2, 16).map(([atX, atY, atZ]): Vec => [atX + x, atY + y, atZ]), 0.7, 5); }
    });

const glowing = (lit: boolean): Skin => (lit ? { kind: "glow", colour: "#ffffff", tint: 2, glow: 0.22 } : { kind: "cloth", colour: "#ffffff", tint: 2 });
const flamed = (mould: Mould, x: number, y: number, z: number, size: number, lit: boolean): void => {
    mould.tube(ink, [[x, y, z - 0.6], [x + 0.2 * size, y, z + 0.7 * size]], 0.3 * size, 4);
    if (!lit) return;
    mould.lathe({ kind: "glow", colour: "#ffb43a", glow: 0.5 }, x, y, z + 0.5 * size, eased([[0, 0], [1.5 * size, 1.5 * size], [0.5 * size, 4.4 * size], [0, 5.6 * size]], [0, 1.2 * size, 1.6 * size, 0]), 10);
    mould.ball({ kind: "glow", colour: "#fff0b4", glow: 0.9 }, x, y + 0.6 * size, z + 1.7 * size, 0.7 * size, 0.7 * size, 1.1 * size);
};
export const candled = (mould: Mould, x: number, y: number, z: number, high: number, lit: boolean, size = 1): void => {
    mould.lathe({ kind: "clay", colour: "#efe3c8" }, x, y, z, eased([[0, 0], [1.7 * size, 0], [1.6 * size, high], [0, high - 0.6]], [0, 0.3, 0.5, 0]), 12);
    mould.blob({ kind: "clay", colour: "#efe3c8" }, x + 1.3 * size, y + 0.6 * size, z + high * 0.8, 0.7 * size, 0.6 * size, high * 0.2, 0.3, x, 2, 8);
    flamed(mould, x, y, z + high, 0.8 * size, lit);
};
export const lamp = (variant: 0 | 2 | 3 | 4 | 5 | 6, lit = true): Mould =>
    model(`in lamp${variant}${lit}`, (mould) => {
        const metal: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        if (variant === 0) {
            mould.lathe(metal, 0, 0, 0, eased([[0, 0], [8, 0], [7.4, 2.6], [0, 3]], [0, 1, 1.6, 0]), 28);
            for (const shift of [-1.1, 1.1]) { mould.tube(steel, [[shift, 0, 3], [-8 + shift, 0, 19]], 0.6, 5); mould.tube(steel, [[-8 + shift, 0, 19], [7 + shift, 0, 33]], 0.6, 5); }
            for (const [x, z] of [[0, 3.4], [-8, 19], [7, 33]]) mould.within(placed(moved(x, 0, z), spun(Math.PI / 2, 0)), () => mould.lathe(metal, 0, 0, -2, eased([[0, 0], [2.4, 0], [2.4, 4], [0, 4]], 0.8), 14));
            mould.within(placed(moved(9, 0, 33.6), spun(0.62, 1)), () => {
                mould.lathe(metal, 0, 0, -9, eased([[9, 0], [9.4, 0.6], [4, 9.4], [3, 13], [0, 13.4]], [0, 0.4, 3, 1, 0]), 28);
                mould.lathe(shine(lit, "#fff0c4", 0.7), 0, 0, -8.4, eased([[0, 0.4], [8.4, 0.6]], 0), 24);
            });
        } else if (variant === 2) {
            const up = 46;
            mould.lathe(metal, 0, 0, 0, eased([[0, 0], [9.6, 0], [8, 2.6], [1.6, 4], [1.3, 66], [0, 66]], [0, 1, 1.4, 1.4, 0.4, 0]), 26); mould.tube(brass, [[5, 3, 60], [5, 3, 46]], 0.3, 4); mould.ball(brass, 5, 3, 45, 0.9);
            mould.lathe(glowing(lit), 0, 0, 18 + up, eased([[13, 0], [8, 16]], 0), 34);
            for (const [z, reach] of [[18, 13], [34, 8]]) mould.tube({ kind: "cloth", colour: "#d6d6d6", tint: 2 }, ringOf(reach, z + up, 34), 0.7, 5);
            mould.lathe(shine(lit, "#fff0c4", 0.8), 0, 0, 33 + up, eased([[0, 0], [7.4, 0]], 0), 20);
        } else if (variant === 3) {
            mould.lathe(metal, 0, 0, 0, eased([[0, 0], [8, 0], [8, 4], [5, 6.4], [0, 6.4]], [0, 1, 1.4, 0.8, 0]), 24);
            mould.lathe(shine(lit, "#ffcf72", 0.55), 0, 0, 6, eased([[0, 0], [4.6, 0], [6.2, 6], [4.4, 12.6], [0, 12.6]], [0, 0.6, 4, 0.6, 0]), 22);
            mould.lathe(metal, 0, 0, 18, eased([[0, 0], [6, 0], [4.6, 3], [2.6, 4], [2.6, 6.4], [0, 7]], [0, 0.8, 1, 0.6, 0.8, 0]), 22);
            for (let wire = 0; wire < 6; wire++) { const turn = (wire / 6) * whole + 0.3; mould.tube(metal, curve([Math.cos(turn) * 5.6, Math.sin(turn) * 5.6, 5.6], [Math.cos(turn) * 9, Math.sin(turn) * 9, 12], [Math.cos(turn) * 5, Math.sin(turn) * 5, 19], 6), 0.5, 5); }
            mould.tube(steel, Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * Math.PI; return [Math.cos(turn) * 7, 0, 21 + Math.sin(turn) * 13]; }), 0.7, 6);
        } else if (variant === 4) {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [8, 0], [9, 2.4], [7.6, 2.4], [6.6, 1.4], [2.6, 1.4], [2.6, 5], [0, 5]], [0, 0.8, 0.6, 0.4, 0.4, 0.6, 0.6, 0]), 26);
            mould.within(placed(moved(9.6, 0, 3.4), spun(Math.PI / 2, 0)), () => mould.tube(brass, ringOf(2.8, 0, 14), 0.7, 5));
            candled(mould, 0, 0, 4, 13, lit, 1.15);
        } else if (variant === 5) {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [9, 0], [8, 2.6], [2.4, 4.4], [1.6, 12], [3, 15], [1.4, 18], [1.4, 30], [3.6, 32], [0, 33]], [0, 1, 1.4, 2, 2, 1.4, 1, 0.6, 0.6, 0]), 24);
            candled(mould, 0, 0, 32, 12, lit);
            for (const side of [-1, 1]) { mould.tube(brass, curve([side * 1.2, 0, 19], [side * 13, 0, 14], [side * 13, 0, 28], 10), 1, 7); mould.lathe(brass, side * 13, 0, 27, eased([[0, 0], [3.4, 1.6], [3, 2.6], [0, 1.8]], [0, 0.6, 0.4, 0]), 16); candled(mould, side * 13, 0, 28.4, 11 - side, lit); }
        } else {
            mould.lathe(steel, 0, 0, 0, eased([[0, 0], [6.4, 0], [3.4, 9], [0, 9]], [0, 0.8, 0.8, 0]), 24);
            mould.lathe({ kind: "glow", colour: "#ffffff", tint: 1, glow: lit ? 0.16 : 0 }, 0, 0, 9, eased([[0, 0], [3.4, 0], [5, 7], [2.4, 24], [0, 24]], [0, 0.4, 4, 0.4, 0]), 22);
            for (const [x, y, z, size] of [[1, 3.4, 13, 2.6], [-1.4, 3, 20, 1.9], [0.8, 2.4, 26, 1.4]] as const) mould.ball({ kind: "glow", colour: "#ffffff", tint: 2, glow: lit ? 0.4 : 0.02 }, x, y, z, size, size * 0.8, size * 1.2);
            mould.lathe(steel, 0, 0, 32.6, eased([[0, 0], [2.6, 0], [1.6, 5], [0, 5.4]], 0.6), 18);
        }
    });
export const hangingLamp = (variant: 0 | 3): Mould =>
    model(`in hangingLamp${variant}`, (mould) => {
        const metal: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        const top = variant === 0 ? 15 : 34;
        mould.tube(black, [[0, 0, top], [0, 0, top + 40]], 0.6, 5);
        if (variant === 0) {
            mould.lathe(metal, 0, 0, 2, eased([[15, 0], [15.6, 0.6], [11, 8], [3.4, 12], [3, 15], [0, 15.4]], [0, 0.4, 5, 2, 0.8, 0]), 36);
            mould.lathe(shine(true, "#fff0c4", 0.5), 0, 0, 2.4, eased([[0, 0.8], [14.4, 0.4]], 0), 28);
            mould.ball(shine(true, "#fff0c4", 0.9), 0, 0, 3, 4.4, 4.4, 3.6);
        } else {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [2, 1], [4, 6], [2, 11], [3, 17], [1.4, 24], [3, 30], [0, 34]], [0, 1, 3, 2, 2, 2, 1.4, 0]), 18);
            for (let arm = 0; arm < 8; arm++) mould.within(spun((arm / 8) * whole + 0.2), () => {
                const [far, up] = arm % 2 ? [21, 9] : [14, 18];
                mould.tube(brass, curve([2, 0, up - 1], [far * 0.8, 0, up - 9], [far, 0, up], 9), 0.9, 6);
                mould.lathe(brass, far, 0, up - 0.6, eased([[0, 0], [2.8, 1.2], [2.4, 2], [0, 1.4]], [0, 0.6, 0.4, 0]), 12);
                candled(mould, far, 0, up + 0.8, 6.4, true, 0.86);
                pendant(mould, { kind: "glass", colour: "#e6f0f0" }, [1.4, 0, 30], [far, 0, up + 0.6], 3, 0.6, 7);
                mould.lathe({ kind: "glass", colour: "#d6e8ec" }, far, 0, up - 5.4, eased([[0, 0], [1.2, 2.4], [0, 4.4]], [0, 0.4, 0]), 6);
            });
        }
    });
export const wallLamp = (): Mould =>
    model("in wallLamp", (mould) => {
        facade(mould, 0, 0, 8, () => mould.lathe(brass, 0, 0, 0, eased([[0, 0], [5, 0], [4, 2], [0, 2.4]], [0, 0.6, 1, 0]), 20));
        mould.tube(brass, curve([0, 2, 8], [0, 12, 3], [0, 11, 12], 9), 1, 7);
        mould.lathe(glowing(true), 0, 11, 11, eased([[8.4, 0], [5, 12]], 0), 26);
        for (const [z, reach] of [[11, 8.4], [23, 5]]) mould.tube({ kind: "cloth", colour: "#d6d6d6", tint: 2 }, ringOf(reach, z, 26).map(([x, y, up]): Vec => [x, y + 11, up]), 0.6, 5);
        mould.lathe(shine(true, "#fff0c4", 0.8), 0, 11, 22.4, eased([[0, 0], [4.6, 0]], 0), 16);
    });

const strips = (mould: Mould, tones: readonly string[], x: number, y: number, z: number, wide: number, high: number, glow = 0): void => {
    const shades = graded(tones, 9);
    mould.weave(2, 9, (side, row) => { mould.wear({ kind: glow ? "glow" : "paper", colour: shades[row], glow }); mould.corner(x + (side - 0.5) * wide, y, z + high * (1 - row / 8), 0, 1, 0); });
};
const crest = (wide: number, low: number, up: number, seed: number, waves = 1.6): Flat[] => [[wide / 2, 0], [-wide / 2, 0], ...Array.from({ length: 15 }, (_, step): Flat => { const share = step / 14; return [(share - 0.5) * wide, -low - up * (0.5 + 0.5 * Math.sin(share * waves * whole * 0.5 + seed) * 0.8 + 0.2 * Math.sin(share * 11 + seed * 2))]; })];

const viewed = (mould: Mould, view: number, y: number, z: number, wide: number, high: number, glow: number): void => {
    const layer = (tone: string, loop: readonly Flat[], out: number) => facade(mould, 0, y + out, z, () => mould.slab(glow ? { kind: "glow", colour: tone, glow: glow * 0.7 } : { kind: "paper", colour: tone }, [loop], 0, 1, 0.5));
    const disc = (tone: string, x: number, up: number, reach: number, power: number) => facade(mould, x, y + 0.2, z + up, () => mould.lathe({ kind: "glow", colour: tone, glow: power }, 0, 0, 0, eased([[0, 0], [reach, 0], [reach * 0.8, 0.8], [0, 1]], 0.4), 22));
    const [far, near] = [wide * 0.5, high];
    if (view === 0) {
        strips(mould, ["#7fb9dc", "#b9dcea", "#f3e9cf"], 0, y, z, wide, high, glow);
        disc("#fff1c0", far * 0.5, near * 0.78, wide * 0.08, 0.5);
        layer("#9ec3b0", crest(wide, high * 0.34, high * 0.16, 1), 0.2);
        layer("#86b276", crest(wide, high * 0.2, high * 0.14, 3.4), 0.7);
        layer("#6a9e58", crest(wide, high * 0.08, high * 0.12, 5.2), 1.2);
        for (const [x, up, size] of [[-far * 0.5, high * 0.2, 1], [-far * 0.28, high * 0.17, 0.8], [far * 0.42, high * 0.15, 1.1]] as const) { mould.box({ kind: "wood", colour: "#7a5636" }, x, y + 2, z + up, 0.9, 0.8, 3, 0.3); mould.ball({ kind: "foliage", colour: "#4f8a45" }, x, y + 2.4, z + up + 5 * size, 3.4 * size, 1, 3.8 * size); }
    } else if (view === 1) {
        strips(mould, ["#6fb3da", "#a9d6e8", "#dff0ea"], 0, y, z, wide, high, glow);
        layer("#3f8fb5", [[wide / 2, 0], [-wide / 2, 0], [-wide / 2, -high * 0.42], [wide / 2, -high * 0.42]], 0.2);
        layer("#5aa9c6", crest(wide, high * 0.2, 2, 2, 5), 0.7);
        layer("#e9d3a0", crest(wide, high * 0.05, high * 0.09, 4.4), 1.2);
        facade(mould, far * 0.24, y + 1.4, z + high * 0.38, () => { mould.slab({ kind: "paper", colour: "#b5483f" }, [[[-7, 0], [7, 0], [5, 3], [-5, 3]]], 0, 1, 0.4); mould.slab({ kind: "paper", colour: "#f6efe2" }, [[[0.6, -1], [0.6, -16], [8, -1]]], 0, 1, 0.4); mould.slab({ kind: "paper", colour: "#ecdcb8" }, [[[-0.6, -1], [-0.6, -13], [-6, -1]]], 0, 1, 0.4); });
    } else if (view === 4) {
        strips(mould, ["#182348", "#2c3f75", "#52689e"], 0, y, z, wide, high, glow * 0.5);
        facade(mould, far * 0.36, y + 0.3, z + high * 0.74, () => mould.slab({ kind: "glow", colour: "#ffefbf", glow: 0.55 }, [[...Array.from({ length: 13 }, (_, step): Flat => { const turn = -1.9 + (step / 12) * 3.8; return [Math.cos(turn) * wide * 0.12, Math.sin(turn) * wide * 0.12]; }), ...Array.from({ length: 11 }, (_, step): Flat => { const turn = 1.45 - (step / 10) * 2.9; return [Math.cos(turn) * wide * 0.1 - wide * 0.055, Math.sin(turn) * wide * 0.105]; })]], 0, 0.8, 0.3));
        for (let star = 0; star < 13; star++) mould.ball({ kind: "glow", colour: "#fff3d0", glow: 0.8 }, (luck(8, star) - 0.5) * wide * 1.24, y + 0.4, z + high * (0.42 + 0.7 * (luck(9, star * 1.3) - 0.2)), star % 3 ? 0.5 : 0.8, 0.3, star % 3 ? 0.5 : 0.8);
        layer("#22325c", crest(wide, high * 0.18, high * 0.16, 2.6), 0.6);
        layer("#192546", crest(wide, high * 0.06, high * 0.12, 5), 1.1);
    } else {
        strips(mould, ["#e89a6a", "#f2bd7c", "#f8dfa6"], 0, y, z, wide, high, glow);
        disc("#fff0c0", -far * 0.2, near * 0.46, wide * 0.13, 0.6);
        layer("#b57a72", crest(wide, high * 0.3, high * 0.14, 2), 0.3);
        layer("#7a5566", crest(wide, high * 0.14, high * 0.16, 4.4), 0.8);
        for (const [x, size] of [[-far * 0.6, 1], [far * 0.44, 1.3], [far * 0.68, 0.9]] as const) facade(mould, x, y + 1.4, z + high * 0.1, () => mould.slab({ kind: "paper", colour: "#4c3a50" }, [softly([[-1.6 * size, 0], [-3.4 * size, -9 * size], [0, -25 * size], [3.4 * size, -9 * size], [1.6 * size, 0]], [0, 4, 2, 4, 0])], 0, 1, 0.5));
    }
};
const framedBy = (mould: Mould, skin: Skin, z: number, wide: number, high: number, thick: number, out: number): void => {
    for (const side of [-1, 1]) { mould.box({ ...skin, along: 2 }, side * (wide / 2), out / 2, z - thick / 2, thick, out, high + thick, Math.min(1.4, thick * 0.36)); mould.box(skin, 0, out / 2, z + (side > 0 ? high : 0) - thick / 2, wide + thick, out, thick, Math.min(1.4, thick * 0.36)); }
};
export const picture = (variant: number): Mould =>
    model(`in picture${variant % 6}`, (mould) => {
        const kind = variant % 6;
        const [wide, high] = ([[60, 42], [50, 38], [34, 44], [34, 42], [42, 42], [62, 36]] as const)[kind];
        const paint = (tone: string): Skin => ({ kind: "paper", colour: tone });
        framedBy(mould, { ...oak }, 3, wide, high, 5, 4);
        for (const side of [-1, 1]) { mould.box(brass, side * (wide / 2 - 2.8), 3, 5, 1, 1.4, high - 4, 0.4); mould.box(brass, 0, 3, 3 + (side > 0 ? high - 3.2 : 2.4), wide - 5, 1.4, 1, 0.4); }
        if (kind < 2) viewed(mould, kind, 1, 3, wide - 2, high, 0);
        else if (kind === 5) viewed(mould, 5, 1, 3, wide - 2, high, 0);
        else if (kind === 2) facade(mould, 0, 1, 3, () => {
            mould.slab(paint("#5d6b58"), [[[-17, 0], [17, 0], [17, -44], [-17, -44]]], -0.6, 0.8, 0.2);
            mould.slab(paint("#7a4540"), [softly([[-14, 0], [-13, -11], [-5, -15], [5, -15], [13, -11], [14, 0]], [0, 5, 3, 3, 5, 0])], 0, 1.6, 0.8);
            for (let ruff = 0; ruff < 11; ruff++) mould.ball({ kind: "paper", colour: "#f2e9d8" }, (ruff - 5) * 1.7, -15.4 + 0.5 * (ruff % 2), 1.6, 1.6, 2.3, 1);
            mould.ball({ kind: "paper", colour: "#b98552" }, 0, -24.4, 1.4, 7.4, 8.4, 2.4);
            mould.ball({ kind: "paper", colour: "#e6cda2" }, 0, -21.4, 3, 4.2, 3.6, 1.8);
            mould.ball({ kind: "paper", colour: "#3a2d2a" }, 0, -23, 4.6, 1.7, 1.2, 0.9);
            for (const side of [-1, 1]) { mould.ball({ kind: "paper", colour: "#8a5c36" }, side * 7, -24, 1.6, 2.6, 6.4, 1.4); mould.ball({ kind: "paper", colour: "#3a2d2a" }, side * 2.9, -26.6, 3.4, 1, 1.1, 0.7); }
        }); else facade(mould, 0, 1, 3, () => {
            mould.slab(paint("#e6d3a8"), [[[-17, 0], [17, 0], [17, -42], [-17, -42]]], -0.6, 0.8, 0.2);
            mould.slab(paint("#c08a5e"), [[[-17, 0], [17, 0], [17, -8], [-17, -8]]], 0, 0.8, 0.3);
            mould.slab(paint("#4f7f9a"), [softly([[-4, -6], [-7, -13], [-3.4, -19], [3.4, -19], [7, -13], [4, -6]], [0, 4, 2, 2, 4, 0])], 0.4, 1.4, 0.7);
            for (let bloom = 0; bloom < 9; bloom++) { const [turn, far] = [bloom * 2.4, 3.4 * Math.sqrt(bloom)]; if (bloom % 2) mould.ball({ kind: "paper", colour: "#6a9a5a" }, Math.cos(turn) * far * 1.2, -27 + Math.sin(turn) * far, 0.8, 3.6, 2.4, 0.8); mould.ball({ kind: "paper", colour: of(blossoms, bloom) }, Math.cos(turn) * far, -27.4 + Math.sin(turn) * far * 0.9, 1.6, 3.4, 3.4, 1); mould.ball({ kind: "paper", colour: "#f7cf57" }, Math.cos(turn) * far, -27.4 + Math.sin(turn) * far * 0.9, 2.5, 1.2, 1.2, 0.6); }
        });
    });

const dialled = (mould: Mould, x: number, y: number, z: number, reach: number, minutes: number, rim: Skin = brass): void => facade(mould, x, y, z, () => {
    mould.lathe({ kind: "paper", colour: "#f4ead4" }, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 0.8], [0, 0.8]], 0.2), 34);
    mould.tube(rim, ringOf(reach, 0.8, 34), reach * 0.09 + 0.3, 7);
    for (let hour = 0; hour < 12; hour++) mould.within(placed(spun((hour / 12) * whole), moved(0, -reach * 0.8, 0.8)), () => mould.box(ink, 0, 0, 0, hour % 3 ? reach * 0.05 : reach * 0.09, hour % 3 ? reach * 0.12 : reach * 0.2, 0.4, 0.2));
    for (const [turn, far, thick] of [[((minutes / 720) % 1) * whole, 0.5, 0.11], [((minutes / 60) % 1) * whole, 0.74, 0.075]] as const) mould.within(spun(turn), () => mould.box(ink, 0, -reach * far * 0.42, 1, reach * thick, reach * far, 0.7, 0.3));
    mould.ball({ kind: "enamel", colour: "#c9473e" }, 0, 0, 1.6, reach * 0.1, reach * 0.1, 0.7);
});
export const clock = (variant: 0 | 2 | 3 | 4 | 5, minutes = 610): Mould =>
    model(`in clock${variant} ${minutes}`, (mould) => {
        if (variant === 0) {
            facade(mould, 0, 0, 16, () => mould.lathe(lack, 0, 0, 0, eased([[0, 0], [15, 0], [16, 2], [15, 4], [12.6, 4], [12.2, 1.4], [0, 1.4]], [0, 1, 1.4, 1, 0.6, 0.2, 0]), 40));
            dialled(mould, 0, 2, 16, 12.6, minutes);
        } else if (variant === 2) {
            mould.box(oak, 0, 5, 10, 21, 10, 21, 1);
            for (const side of [-1, 1]) mould.within(placed(moved(0, 6, 42.6), sized(side, 1, 1), spun(0.72, 1)), () => mould.box({ kind: "painted", colour: "#ffffff", tint: 2 }, 9.4, 0, -1.6, 20, 17, 3, 1.2));
            facade(mould, 0, 0, 30, () => mould.slab(oak, [[[-10, 0], [10, 0], [0, -10]]], 0, 9.6, 0.8));
            dialled(mould, 0, 10, 19, 7, minutes);
            mould.box({ kind: "clay", colour: "#4a2f2a" }, 0, 9.6, 30, 6, 1.6, 6.4, 0.8);
            mould.ball({ kind: "clay", colour: "#5f9bc0" }, 0, 13, 32.4, 2.4, 3.4, 2.2);
            mould.ball({ kind: "clay", colour: "#5f9bc0" }, 0, 15.6, 35, 1.8);
            mould.lathe({ kind: "clay", colour: "#f0a83f" }, 0, 16.6, 34.4, eased([[0, 0], [0.9, 0.4], [0, 1.4]], 0.2), 8);
            for (const [x, down] of [[-4, -8], [4, -3]] as const) { mould.tube(brass, [[x, 5, 10], [x, 5, down + 6]], 0.4, 4); mould.ball({ kind: "wood", colour: "#6b4a31" }, x, 5, down + 3, 1.7, 1.7, 3.4); }
            for (const side of [-1, 1]) for (let leaf = 0; leaf < 3; leaf++) mould.ball({ kind: "clay", colour: "#6a9a4e" }, side * (9 - leaf * 1.8), 11, 12 + leaf * 2.6, 2, 0.8, 1.3);
        } else if (variant === 3) {
            for (const side of [-1, 1]) { mould.tube(steel, [[side * 6, 4, 4], [side * 9, 4, 0]], 1.1, 6); mould.within(placed(moved(side * 6.6, 4, 21.6), spun(side * 0.6, 1)), () => mould.lathe(brass, 0, 0, 0, eased([[0, 0], [4.6, 0], [3.6, 3], [0, 4]], [0, 0.4, 1.8, 0]), 18)); }
            facade(mould, 0, 0, 12, () => mould.lathe(lack, 0, 0, 0, eased([[0, 0], [11, 0], [11.6, 2], [11, 8], [9, 8], [0, 6.6]], [0, 1, 1.4, 1, 0.4, 0]), 34));
            dialled(mould, 0, 6.8, 12, 9, minutes, steel);
            mould.tube(steel, Array.from({ length: 11 }, (_, step): Vec => { const turn = (step / 10) * Math.PI; return [Math.cos(turn) * 6.6, 4, 24 + Math.sin(turn) * 4.6]; }), 0.7, 5);
            mould.box(steel, 0, 4, 23, 1.4, 1.4, 4, 0.5);
        } else if (variant === 4) {
            mould.box(oak, 0, 6, 0, 36, 12, 4, 1.2);
            facade(mould, 0, 1, 3.4, () => mould.slab(oak, [softly([[-14, 0], [-13, -9], [-9, -20], [0, -24], [9, -20], [13, -9], [14, 0]], [0, 8, 6, 8, 6, 8, 0])], 0, 9.6, 1.6));
            dialled(mould, 0, 10.8, 14.6, 7.4, minutes);
        } else {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [9, 0], [10.4, 1.8], [9, 3.4], [0, 3]], [0, 1, 1.4, 0.8, 0]), 34);
            mould.within(placed(moved(0, 0, 3), spun(Math.PI / 2, 0)), () => dialled(mould, 0, 0, 0, 8.4, minutes));
            mould.lathe(brass, 0, -12.4, 0.6, eased([[0, 0], [1.6, 0], [1.6, 2.4], [0, 2.4]], 0.6), 12);
            mould.tube(brass, ringOf(3, 1.8, 16).map(([x, y, z]): Vec => [x, y - 15.6, z]), 0.6, 5);
            for (let link = 0; link < 12; link++) mould.within(placed(moved(6 + link * 2.7, -17.4 + 5 * Math.sin(link * 0.6), 1.2), spun(link % 2 ? 0.7 : -0.4)), () => mould.tube(brass, ringOf(1.5, 0, 8), 0.45, 4));
        }
    });

export const drape = (wide = 100, high = 120): Mould =>
    model(`in drape ${wide} ${high}`, (mould) => {
        const cloth: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        const folds = (span: number) => Math.max(3, Math.round(span / 9));
        const fall = (from: number, to: number): void => {
            const count = folds(Math.abs(to - from));
            mould.sheet(cloth, count * 6 + 1, 16, (across, down) => {
                const waist = 0.68 * Math.exp(-(((down - 0.56) / (down < 0.56 ? 0.42 : 0.2)) ** 2));
                const x = mix(from, to, across * (1 - waist));
                return [x, 5 + (2.6 + 0.6 * down) * Math.sin(across * count * whole + 1.2 * down + from) * (1 - waist * 0.5) + (waist > 0.2 ? 1.4 : 0), high - down * (high - 0.6) - waist * across * 7];
            }, to > from ? 1 : -1);
            mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, Array.from({ length: 9 }, (_, step): Vec => { const share = step / 8; return [mix(from, mix(from, to, 0.3608), share), 5 + 5.4 * Math.sin(share * Math.PI) + 1, high * 0.44 + 5 * share - 6 * Math.sin(share * Math.PI) * 0.6 - 3]; }), 1.6, 7);
        };
        const half = wide / 2;
        fall(-half, -2); fall(half, 2);
        mould.tube(brass, [[-half - 5, 5, high + 1], [half + 5, 5, high + 1]], 1.3, 8);
        for (const side of [-1, 1]) mould.ball(brass, side * (half + 6), 5, high + 1, 2.6);
        for (let ring = 0; ring <= folds(wide); ring++) mould.within(placed(moved(-half + 2 + (ring / folds(wide)) * (wide - 4), 5, high), spun(Math.PI / 2, 1)), () => mould.tube(brass, ringOf(2.2, 0, 12), 0.45, 4));
    });

export const windowView = (variant: 0 | 4): Mould =>
    model(`in windowView${variant}`, (mould) => {
        const [wide, high] = [62, 72];
        const frame: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
        viewed(mould, variant, 0.6, 6, wide - 2, high, 0.12);
        framedBy(mould, frame, 6, wide, high, 6, 5);
        mould.box({ ...frame, along: 2 }, 0, 3.4, 8, 2.6, 2.4, high - 4, 0.9);
        mould.box(frame, 0, 3.4, 5 + high * 0.6, wide - 4, 2.4, 2.6, 0.9);
        mould.box(frame, 0, 6, 0, wide + 16, 13, 3.6, 1.4);
        if (variant === 0) { mould.lathe({ kind: "clay", colour: "#c2724c" }, -18, 7.4, 3.6, eased([[0, 0], [4, 0], [5.4, 9], [0, 8]], [0, 0.6, 0.6, 0]), 16); for (let bloom = 0; bloom < 6; bloom++) { const x = -18 + (bloom - 2.5) * 2.4; mould.tube({ kind: "clay", colour: "#6a9a48" }, [[-18, 7.4, 11], [x, 7.4, 20 + (bloom % 2) * 4]], 0.6, 5); mould.ball({ kind: "clay", colour: of(["#e2504a", "#f08a8f"], bloom) }, x, 7.6, 21 + (bloom % 2) * 4, 2.8, 2.8, 2.4); } }
        else for (const [x, tone, up] of [[14, "#4f8597", 11], [20, "#d9a441", 8]] as const) mould.lathe({ kind: "glass", colour: tone }, x, 7, 3.6, eased([[0, 0], [2.6, 0], [2.6, up * 0.6], [1, up * 0.8], [1, up], [0, up]], [0, 0.4, 1.4, 0.6, 0.2, 0]), 14);
    });

export const rug = (variant: 0 | 1): Mould =>
    model(`in rug${variant}`, (mould) => {
        const [main, other]: [Skin, Skin] = [{ kind: "felt", colour: "#ffffff", tint: 1 }, { kind: "felt", colour: "#ffffff", tint: 2 }];
        const disc = (skin: Skin, reach: number, z: number) => mould.lathe(skin, 0, 0, z, eased([[0, 0], [reach, 0], [reach, 1], [0, 1]], 0.5), 48);
        if (variant === 0) for (const [step, reach] of [46, 39, 30, 23, 13].entries()) disc(step % 2 ? other : step === 2 ? { ...main, colour: "#dcdcdc" } : main, reach, step * 0.22);
        else {
            const [wide, deep] = [130, 80];
            const plate = (skin: Skin, w: number, d: number, z: number) => mould.box(skin, 0, 0, z, w, d, 1, 0.45);
            for (const side of [-1, 1]) for (let tuft = 0; tuft < deep / 4; tuft++) mould.tube({ kind: "cloth", colour: "#efe3c8" }, [[side * (wide / 2 - 0.4), tuft * 4 - deep / 2 + 2, 0.5], [side * (wide / 2 + 4.6), tuft * 4 - deep / 2 + 2 + (luck(tuft, side + 3) - 0.5) * 2, 0.4]], 0.7, 4);
            plate(main, wide, deep, 0);
            plate(other, wide - 8, deep - 8, 0.2);
            plate({ ...main, colour: "#c9c9c9" }, wide - 12, deep - 12, 0.4);
            plate(main, wide - 28, deep - 28, 0.6);
            for (let gem = 0; gem < 30; gem++) { const long = gem < 22; const place = long ? gem % 11 : gem - 22; const x = long ? (place - 5) * 10.8 : (place < 4 ? -1 : 1) * (wide / 2 - 10); const y = long ? (gem < 11 ? -1 : 1) * (deep / 2 - 10) : ((place % 4) - 1.5) * 12; mould.within(placed(moved(x, y, 0.9), spun(Math.PI / 4)), () => mould.box(other, 0, 0, 0, 3.6, 3.6, 0.8, 0.3)); }
            for (const [w, d, skin, z] of [[62, 36, other, 0.8], [52, 30, { ...main, colour: "#b9b9b9" }, 1], [32, 18, other, 1.2], [18, 10, main, 1.4]] as const) mould.slab(skin, [Array.from({ length: 24 }, (_, step): Flat => { const turn = (step / 24) * whole; const point = 1 / (Math.abs(Math.cos(turn)) + Math.abs(Math.sin(turn))) ** 0.8; return [(Math.cos(turn) * point * w) / 2, (Math.sin(turn) * point * d) / 2]; })], z, 1, 0.3);
            for (const x of [-1, 1]) for (const y of [-1, 1]) mould.slab(other, [[[x * (wide / 2 - 15), y * (deep / 2 - 15)], [x * (wide / 2 - 31), y * (deep / 2 - 15)], [x * (wide / 2 - 15), y * (deep / 2 - 27)]]], 0.8, 1, 0.3);
        }
    });

export const houseplant = (variant: number): Mould =>
    model(`in houseplant${variant % 7}`, (mould) => {
        const kind = variant % 7;
        const [reach, high] = ([[9, 14], [7.4, 13], [9.6, 16], [8, 12], [8.4, 9], [6.4, 9], [7, 10]] as const)[kind];
        const pot: Skin = { kind: kind % 2 ? "clay" : "enamel", colour: "#ffffff", tint: 1 };
        mould.lathe(pot, 0, 0, 0, eased(kind % 3 === 1 ? [[0, 0], [reach * 0.7, 0], [reach * 1.08, high * 0.5], [reach * 0.8, high], [reach * 0.62, high], [reach * 0.62, high - 2.4]] : [[0, 0], [reach * 0.74, 0], [reach * 0.92, high * 0.76], [reach * 1.08, high * 0.77], [reach * 1.1, high], [reach * 0.9, high], [reach * 0.88, high - 2.4]], kind % 3 === 1 ? [0, 1, reach * 0.5, 0.5, 0.4, 0] : [0, 0.8, 0.4, 0.5, 0.6, 0.4, 0]), 26);
        mould.lathe({ kind: "sand", colour: "#6b4a34" }, 0, 0, high - 3, eased([[0, 0.8], [reach * 0.9, 0]], 0), 20);
        const leafed = (tone: string, turn: number, out: number, from: number, up: number, long: number, wide: number, droop: number, split = 0) => mould.within(spun(turn), () => {
            mould.tube({ kind: "clay", colour: "#5f8f48" }, curve([0, 0, high - 2], [out * 0.2, 0, from + up * 0.7], [out, 0, from + up], 6), 0.7, 5);
            mould.sheet({ kind: "foliage", colour: tone }, 9, 9, (across, down) => {
                const side = across * 2 - 1;
                const span = wide * Math.sin(Math.min(1, down * 0.93 + 0.07) * Math.PI) ** 0.75 * (1 - 0.25 * down);
                const cut = split * Math.max(0, Math.abs(side) - 0.4) * Math.abs(Math.sin(down * 12.4));
                return [out + long * down - cut * 3, side * span, from + up - droop * long * down ** 1.8 + 1.4 - side * side * 1.6 + 0.5 * Math.cos(side * 9) * split];
            });
        });
        if (kind === 0) for (let leaf = 0; leaf < 11; leaf++) leafed(of(leafage, leaf), leaf * 2.4 + 0.4, 5 + 7 * luck(3, leaf), high, 12 + 17 * luck(4, leaf) + (leaf < 4 ? 6 : 0), 15 + 4 * luck(5, leaf), 8.4, 0.5, 1);
        else if (kind === 1) for (let sword = 0; sword < 9; sword++) { const [turn, tall] = [sword * 2.4, 26 + 16 * luck(7, sword)]; for (const [wide, tone] of [[2.9, "#b9b65a"], [2.1, "#5f8f4e"]] as const) mould.within(placed(moved(Math.cos(turn) * 3.4, Math.sin(turn) * 3.4, high - 3), spun(turn * 0.6)), () => mould.sheet({ kind: "foliage", colour: tone }, 5, 9, (across, down) => { const span = wide * (1 - down ** 3); return [(across - 0.5) * 2 * span + Math.sin(down * 2 + sword) * 1.6, (wide > 2.5 ? 0 : 0.3) + 0.8 * (1 - (across * 2 - 1) ** 2) + Math.sin(turn) * down * 4, down * tall]; })); }
        else if (kind === 2) {
            mould.tube({ kind: "wood", colour: "#8d6440", along: 2 }, [[0, 0, high - 3], [1.4, 0, high + 14], [-0.4, 0, high + 32]], (share) => 1.8 - 0.7 * share, 8);
            for (const [x, y, z, size, seed] of [[0, 0, 40, 14, 1], [-9, 3, 32, 9, 4], [10, 2, 35, 10, 7], [2, 5, 50, 10, 11]] as const) mould.blob({ kind: "foliage", colour: of(leafage, seed) }, x, y, high + z - 6, size, size * 0.86, size * 0.8, 0.42, seed, 2.6, 22);
        } else if (kind === 3) for (let frond = 0; frond < 15; frond++) { const [turn, far, up] = [frond * 2.4, 15 + 8 * luck(9, frond), 11 + 10 * luck(8, frond)]; mould.within(spun(turn), () => { const at = (share: number): Vec => [far * share, 0, high - 2 + up * Math.sin(share * 2.5) - 6 * share ** 3]; mould.sheet({ kind: "foliage", colour: of(leafage, frond) }, 5, 19, (across, down) => { const [x, , z] = at(down); const span = 3.6 * Math.sin(Math.min(1, down * 0.86 + 0.14) * Math.PI) ** 0.6 * (0.62 + 0.38 * Math.abs(Math.sin(down * 26))); return [x, (across - 0.5) * 2 * span, z - Math.abs(across - 0.5) * span * 0.6]; }); }); }
        else if (kind === 4) {
            const spiny: Skin = { kind: "clay", colour: "#6a9a5a" };
            for (const [x, y, size, tall, seed] of [[-2, -1, 5, 17, 1], [5, 2.4, 3, 9, 2], [-6, 3.4, 2.7, 7, 3]] as const) { mould.lathe({ ...spiny, colour: of(["#6a9a5a", "#7fae66", "#5a8a55"], seed) }, x, y, high - 3, eased([[0, 0], [size * 0.8, 0], [size, tall * 0.5], [size * 0.8, tall * 0.9], [0, tall]], [0, 0.6, tall * 0.3, size * 0.7, 0]), 18); for (let spine = 0; spine < 22; spine++) { const [turn, up] = [spine * 2.4, high - 1 + (spine / 22) * tall * 0.86]; mould.tube({ kind: "clay", colour: "#f2e9d0" }, [[x + Math.cos(turn) * size * 0.9, y + Math.sin(turn) * size * 0.9, up], [x + Math.cos(turn) * (size + 1.4), y + Math.sin(turn) * (size + 1.4), up + 0.6]], 0.26, 3); } mould.ball({ kind: "clay", colour: of(["#ee6a8d", "#f6c445", "#f08a4b"], seed) }, x, y, high - 2.6 + tall, 2, 2, 1.5); }
        } else if (kind === 5) for (let leaf = 0; leaf < 26; leaf++) { const [ring, turn] = [Math.floor(leaf / 9), leaf * 2.4]; mould.within(placed(moved(0, 0, high - 1.6 + ring * 1.6), spun(turn), spun(-0.24 - ring * 0.42, 1)), () => mould.ball({ kind: "clay", colour: of(["#8fb58a", "#7aa57a", "#a3c49a"], leaf) }, 6.4 - ring * 1.7, 0, 0, 5 - ring * 1.1, 2.5 - ring * 0.4, 1.4)); }
        else for (let vine = 0; vine < 8; vine++) { const [turn, far, down] = [vine * 2.4, 8 + 3 * luck(3, vine), 2 + 20 * luck(2, vine) * (vine % 3 ? 0.4 : 1)]; const spots = Array.from({ length: 8 }, (_, step): Vec => { const share = step / 7; return [Math.cos(turn) * far * Math.min(1, share * 2.2) * (1 + 0.1 * share), Math.sin(turn) * far * Math.min(1, share * 2.2), high + 2.4 * Math.sin(Math.min(1, share * 2.4) * Math.PI) - down * Math.max(0, share - 0.3) * 1.4]; }); mould.tube({ kind: "clay", colour: "#5f8f48" }, spots, 0.6, 4); for (const [place, [x, y, z]] of spots.entries()) if (place) mould.ball({ kind: "foliage", colour: of(leafage, place + vine) }, x + Math.cos(turn + 1.4) * 1.6 * (place % 2 ? 1 : -1), y + Math.sin(turn + 1.4) * 1.6 * (place % 2 ? 1 : -1), z + 0.6, 2.3, 2, 1.1); }
    });

const plated = (mould: Mould, reach: number, skin: Skin = china, rim = ""): void => {
    mould.lathe(skin, 0, 0, 0, eased([[0, 0], [reach * 0.56, 0], [reach, 2], [reach * 0.96, 2.9], [reach * 0.62, 1.3], [0, 1.1]], [0, 0.6, 0.5, 0.4, 1.4, 0]), 34);
    if (rim) mould.tube({ kind: "enamel", colour: rim }, ringOf(reach * 0.92, 2.5, 34), 0.5, 5);
};
const eared = (mould: Mould, skin: Skin, x: number, low: number, high: number, out: number, thick = 0.8): void => mould.tube(skin, Array.from({ length: 11 }, (_, step): Vec => { const turn = Math.PI / 2 - (step / 10) * Math.PI; return [x + Math.cos(turn) * out, 0, (low + high) / 2 + (Math.sin(turn) * (high - low)) / 2]; }), thick, 6);
export const cup = (variant: number): Mould =>
    model(`in cup${variant % 9}`, (mould) => {
        const kind = variant % 9;
        const skin: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        const tea = (reach: number, z: number, tone = "#8a5230") => mould.lathe({ kind: "glass", colour: tone }, 0, 0, z, eased([[0, 0], [reach, 0]], 0), 22);
        if (kind === 0) { mould.lathe(skin, 0, 0, 0, eased([[0, 0], [4.4, 0], [4.8, 9.4], [4.1, 9.4], [3.8, 6.6]], [0, 0.8, 0.4, 0.4, 0]), 26); tea(3.9, 7.6); eared(mould, skin, 4.4, 2, 8, 3); }
        else if (kind === 1) { plated(mould, 7.6, skin); mould.within(moved(0, 0, 1.4), () => { mould.lathe(skin, 0, 0, 0, eased([[0, 0], [2.4, 0], [2.2, 1], [5.2, 5.6], [4.6, 5.8], [3.8, 4]], [0, 0.4, 0.4, 3, 0.3, 0]), 26); tea(4, 4.6, "#a8642f"); eared(mould, skin, 4.4, 2.4, 5.4, 2, 0.6); }); mould.tube(steel, [[5.6, 3, 3], [-1, 6, 3.4]], 0.5, 5); }
        else if (kind === 2) { mould.lathe({ kind: "glass", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [3.6, 0], [4.6, 11], [0, 10.4]], [0, 0.6, 0.4, 0]), 24); mould.tube({ kind: "clay", colour: "#ffffff", tint: 2 }, [[-1, 0, 6], [2.2, 0, 14], [5, 0, 15.4]], 0.6, 6); facade(mould, 4.2, 1, 11, () => mould.lathe({ kind: "clay", colour: "#f2a33f" }, 0, 0, -0.4, eased([[0, 0], [2.6, 0], [2.6, 0.8], [0, 0.8]], 0.2), 18)); for (const [x, y] of [[-1.6, 1], [0.6, -1.4]]) mould.box({ kind: "glass", colour: "#dcf0f4" }, x, y, 9.4, 2.2, 2.2, 2, 0.6); }
        else if (kind === 3) { mould.lathe({ kind: "glass", colour: "#c9d8dc" }, 0, 0, 0, eased([[0, 0], [3.6, 0], [3.2, 0.7], [0.6, 1.4], [0.6, 8], [0, 8]], [0, 0.4, 0.4, 0.6, 0.6, 0]), 22); mould.lathe({ kind: "glass", colour: "#ffffff", tint: 1 }, 0, 0, 7.4, eased([[0, 0], [3, 1.6], [3.9, 5], [0, 5.2]], [0, 2, 0.3, 0]), 22); mould.lathe({ kind: "glass", colour: "#d9e6e8" }, 0, 0, 12.4, eased([[3.8, 0], [3.3, 4]], 0), 22); }
        else if (kind === 4) { mould.lathe({ kind: "glass", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [2.4, 0], [2, 3], [3, 7.4], [0, 7]], [0, 0.4, 2, 0.3, 0]), 20); mould.lathe({ kind: "metal", colour: "#d9a93f" }, 0, 0, 0, eased([[2.5, 0], [2.6, 1.6]], 0), 20); mould.tube({ kind: "metal", colour: "#d9a93f" }, ringOf(2.9, 6.8, 18), 0.3, 4); for (let mint = 0; mint < 3; mint++) mould.ball({ kind: "foliage", colour: of(leafage, mint) }, mint - 1, 0.4 * mint, 7.6, 1.5, 1, 0.7); }
        else if (kind === 5) { mould.lathe({ kind: "glass", colour: "#e8a93a" }, 0, 0, 0, eased([[0, 0], [5, 0], [5, 11], [0, 11]], [0, 0.8, 0.4, 0]), 12); eared(mould, { kind: "glass", colour: "#ecd9a8" }, 5, 1.6, 9.4, 3.4, 1); mould.blob({ kind: "cotton", colour: "#fbf3e0" }, 0, 0, 11.6, 5.2, 5, 2.4, 0.3, 3, 1.6, 20); }
        else if (kind === 6) { mould.lathe(skin, 0, 0, 0, eased([[0, 0], [5, 0], [8.6, 5], [7.6, 11], [4, 13.6], [0, 13.6]], [0, 0.8, 5, 4, 1, 0]), 30); mould.lathe(skin, 0, 0, 13.4, eased([[0, 0], [4.4, 0], [3, 2], [0, 2.6]], [0, 0.4, 1.4, 0]), 24); mould.ball({ kind: "enamel", colour: "#ffffff", tint: 2 }, 0, 0, 17, 1.4); mould.tube(skin, curve([-7, 0, 5], [-12, 0, 6], [-13.4, 0, 13], 8), (share) => 1.7 - 0.8 * share, 8); eared(mould, skin, 7, 4, 12, 5, 1); }
        else { mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [6, 0], [7, 6], [4.4, 13], [5.6, 18], [5, 18], [3.6, 13]], [0, 0.8, 4, 3, 0.4, 0.4, 0]), 26); eared(mould, skin, 4.8, 5, 16, 5, 1); mould.within(placed(moved(-4.6, 0, 16.4), spun(-0.5, 1)), () => mould.ball(skin, 0, 0, 0, 2.6, 2, 1.6)); }
    });

const greens = ["#6fab52", "#8cc063", "#5b9a45"];
const strewn = (mould: Mould, count: number, reach: number, seed: number, each: (x: number, y: number, place: number, turn: number) => void): void => { for (let place = 0; place < count; place++) { const [turn, far] = [place * 2.4 + seed, reach * Math.sqrt((place + 0.4) / count)]; each(Math.cos(turn) * far, Math.sin(turn) * far, place, turn); } };
export const dish = (variant: number): Mould =>
    model(`in dish${variant % 14}`, (mould) => {
        const kind = variant % 14;
        const rims = ["#3f7fae", "#c9473e", "#5f8f56", "#d9a441"];
        if (kind === 0) plated(mould, 13, { kind: "enamel", colour: "#ffffff", tint: 1 }, "#e9dcc4");
        else if (kind === 1) {
            plated(mould, 13, china, rims[1]);
            strewn(mould, 26, 7.4, 2, (x, y, place, turn) => mould.tube({ kind: "clay", colour: of(["#f0cf7a", "#e6c066", "#f5da90"], place) }, Array.from({ length: 9 }, (_, step): Vec => { const bend = turn + step * 0.55; return [x + Math.cos(bend) * 3, y + Math.sin(bend) * 2.8, 2.4 + 4 * (1 - Math.hypot(x, y) / 8) + 0.9 * Math.sin(step + place)]; }), 0.75, 5));
            mould.blob({ kind: "clay", colour: "#c23f2c" }, 0, 0, 7, 5, 4.6, 2, 0.4, 4, 2.4, 20);
            for (const [x, y] of [[-1.6, 1], [2, 0.2], [0, -1.8]] as const) mould.ball({ kind: "clay", colour: "#8a5232" }, x, y, 9, 1.9);
            for (const turn of [0.4, 2]) mould.within(placed(moved(0.4, 0.4, 10.8), spun(turn)), () => mould.ball({ kind: "foliage", colour: "#6fab52" }, 1.6, 0, 0, 1.8, 0.9, 0.4));
        } else if (kind === 2) {
            plated(mould, 12, china, rims[0]);
            mould.lathe({ kind: "clay", colour: "#d79a4e" }, 0, 0, 1.4, eased([[0, 0], [7, 0], [7.4, 2.4], [0, 2.4]], [0, 1, 1, 0]), 26);
            mould.blob({ kind: "clay", colour: "#7dbb55" }, 0, 0, 4.4, 8.2, 8, 1, 0.5, 5, 2.4, 24);
            mould.lathe({ kind: "clay", colour: "#7a4630" }, 0, 0, 4.6, eased([[0, 0], [7.4, 0], [7.4, 2.4], [0, 2.4]], 1), 26);
            mould.within(spun(0.4), () => mould.box({ kind: "clay", colour: "#f4b83c" }, 0, 0, 6.8, 12.4, 12.4, 0.8, 0.3));
            mould.lathe({ kind: "clay", colour: "#d9483c" }, 0, 0, 7.4, eased([[0, 0], [6.4, 0], [6.4, 1.2], [0, 1.2]], 0.5), 24);
            mould.lathe({ kind: "clay", colour: "#d79a4e" }, 0, 0, 8.4, eased([[0, 0], [7.4, 0], [7, 3], [4, 5.6], [0, 6]], [0, 0.6, 3, 3, 0]), 28);
            strewn(mould, 16, 5.6, 1, (x, y, place) => mould.within(placed(moved(x, y, 14.2 - (x * x + y * y) * 0.055), spun(place)), () => mould.ball({ kind: "clay", colour: "#f6e6bf" }, 0, 0, 0, 0.8, 0.5, 0.4)));
        } else if (kind === 3) {
            mould.lathe({ kind: "wood", colour: "#cfa474" }, 0, 0, 0, eased([[0, 0], [16, 0], [16, 1.6], [0, 1.6]], 0.6), 40);
            mould.lathe({ kind: "clay", colour: "#d99a4a" }, 0, 0, 1.4, eased([[0, 0], [13.4, 0], [14, 1.6], [12.6, 3], [11.6, 2], [0, 2]], [0, 0.8, 1, 0.8, 0.4, 0]), 40);
            mould.lathe({ kind: "clay", colour: "#f2c65a" }, 0, 0, 3, eased([[0, 0.8], [11.8, 0]], 0), 34);
            strewn(mould, 11, 10, 0.4, (x, y, place) => { if (place % 3 < 2) mould.lathe({ kind: "clay", colour: "#c8402f" }, x, y, 3.2, eased([[0, 0], [2.2, 0], [2, 0.9], [0, 0.8]], 0.3), 16); else mould.within(placed(moved(x, y, 4), spun(place)), () => mould.ball({ kind: "foliage", colour: "#5b9a45" }, 0, 0, 0, 2, 1.1, 0.4)); });
            for (let cut = 0; cut < 4; cut++) mould.within(spun(cut * 0.785 + 0.2), () => mould.box({ kind: "clay", colour: "#c98a3c" }, 0, 0, 3, 24, 0.5, 0.9, 0.2));
        } else if (kind === 4) {
            mould.box({ kind: "wood", colour: "#3f3230" }, 0, 0, 0, 34, 17, 2, 0.8);
            for (const [place, tone] of ["#ef8a5c", "#d8453c", "#f2c14a", "#ef8a5c"].entries()) { mould.blob({ kind: "cotton", colour: "#f4eee0" }, place * 7.4 - 11, -2, 4, 2.9, 5, 2.2, 0.16, place, 3, 14); mould.within(placed(moved(place * 7.4 - 11, -2, 5.6)), () => mould.sheet({ kind: "clay", colour: tone }, 7, 9, (across, down) => [(across - 0.5) * 6.4, (down - 0.5) * 12.4, 1.5 - (across - 0.5) ** 2 * 5 - (down - 0.5) ** 2 * 6])); }
            for (const x of [-10, -3, 4]) { mould.lathe({ kind: "clay", colour: "#2f4a3a" }, x, 5.6, 2, eased([[0, 0], [2.9, 0], [2.9, 3.6], [0, 3.6]], 0.4), 16); mould.lathe({ kind: "cotton", colour: "#f4eee0" }, x, 5.6, 5.2, eased([[0, 0.7], [2.5, 0.4]], 0), 14); mould.ball({ kind: "clay", colour: "#ef8a5c" }, x, 5.6, 5.8, 1, 1, 0.5); }
            mould.ball({ kind: "clay", colour: "#9cc25e" }, 12, 5.6, 3, 2, 1.8, 1.4);
        } else if (kind === 5) {
            plated(mould, 13, china, rims[3]);
            mould.within(placed(moved(-3, 0, 1.6), spun(0.3)), () => mould.blob({ kind: "clay", colour: "#fdf6e6" }, 0, 0, 0.6, 7, 5.8, 0.9, 0.34, 2, 2, 24));
            mould.ball({ kind: "enamel", colour: "#f4a92c" }, -3, 0, 2.4, 2.6, 2.6, 1.6);
            for (const y of [-4, 0, 4]) mould.sheet({ kind: "clay", colour: y ? "#c2523a" : "#d8705a" }, 4, 12, (across, down) => [6 + (across - 0.5) * 2.8, y * 0.8 + (down - 0.5) * 9, 2.6 + 0.8 * Math.sin(down * 14 + y)]);
        } else if (kind === 6) {
            mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [5, 0], [5, 1], [11.6, 7], [11, 7.6], [9.6, 5.6]], [0, 0.4, 0.4, 5, 0.5, 0]), 34);
            mould.lathe({ kind: "clay", colour: "#d9702f" }, 0, 0, 6, eased([[0, 0.2], [9.8, 0]], 0), 28);
            strewn(mould, 9, 7, 1, (x, y, place) => (place % 2 ? mould.box({ kind: "clay", colour: "#f0a83f" }, x, y, 5.6, 2.2, 2.2, 1.2, 0.5) : mould.ball({ kind: "foliage", colour: of(greens, place) }, x, y, 6.4, 1.3, 1, 0.5)));
            mould.tube(steel, [[3, -2, 6.6], [13, -8, 13]], 0.6, 5);
        } else if (kind === 7) {
            mould.lathe({ kind: "wood", colour: "#b98a5a" }, 0, 0, 0, eased([[0, 0], [6, 0], [12, 8], [11, 8.6], [8, 5]], [0, 0.6, 5, 0.6, 0]), 34);
            strewn(mould, 26, 9.4, 3, (x, y, place, turn) => mould.within(placed(moved(x, y, 7 + 3 * (1 - Math.hypot(x, y) / 10)), spun(turn), spun(0.4 * (luck(place, 3) - 0.5), 1)), () => (place % 5 === 4 ? mould.ball({ kind: "enamel", colour: "#d8453c" }, 0, 0, 1, 1.8) : place % 5 === 2 ? mould.lathe({ kind: "clay", colour: "#cfe0a0" }, 0, 0, 1, eased([[0, 0], [2, 0], [2, 0.6], [0, 0.6]], 0.2), 14) : mould.blob({ kind: "clay", colour: of(greens, place) }, 0, 0, 0.4, 4, 3, 0.8, 0.5, place, 2.4, 12))));
        } else if (kind === 8) {
            plated(mould, 11, china, rims[2]);
            for (const [low, tone] of [[1.4, "#e9b877"], [4.6, "#f6e8cc"], [5.8, "#e9b877"], [9, "#f6e8cc"]] as const) mould.within(moved(-6, 0, low), () => mould.slab({ kind: "cotton", colour: tone }, [[[0, -5], [14, 0], [0, 5]]], 0, tone === "#f6e8cc" ? 1.4 : 3.2, 0.5));
            mould.ball({ kind: "enamel", colour: "#d8343c" }, -3.6, 0, 12, 2.3);
            mould.tube({ kind: "clay", colour: "#6a9a48" }, [[-3.6, 0, 14], [-2.8, 0, 16.4]], 0.3, 4);
        } else if (kind === 9) {
            plated(mould, 13, china, rims[1]);
            mould.blob({ kind: "clay", colour: "#9a5232" }, -2, -1, 3.6, 8, 5.4, 2.6, 0.24, 6, 1.6, 24);
            for (let mark = 0; mark < 4; mark++) mould.within(placed(moved(-6.4 + mark * 2.9, -1, 6), spun(0.9)), () => mould.box({ kind: "clay", colour: "#5a3024" }, 0, 0, -0.5, 6.4, 0.7, 0.7, 0.3));
            for (let pea = 0; pea < 9; pea++) mould.ball({ kind: "clay", colour: "#7fb84f" }, 5 + (pea % 3) * 1.9, 3 + Math.floor(pea / 3) * 1.8 - 1, 2.6 + (pea % 4 === 1 ? 1.2 : 0), 1.2);
            mould.blob({ kind: "cotton", colour: "#f3e2ae" }, 5.6, -5, 3.4, 4, 3.4, 2.4, 0.3, 8, 2, 16);
        } else if (kind === 10) {
            mould.lathe({ kind: "clay", colour: "#d99a4a" }, 0, 0, 0, eased([[0, 0], [10, 0], [12.6, 5], [13.6, 6], [12, 7.4], [0, 6.4]], [0, 0.6, 0.6, 1, 1, 0]), 40);
            for (let crimp = 0; crimp < 22; crimp++) mould.ball({ kind: "clay", colour: "#e2a95a" }, Math.cos((crimp / 22) * whole) * 12.6, Math.sin((crimp / 22) * whole) * 12.6, 6.8, 1.9, 1.9, 1.2);
            mould.lathe({ kind: "clay", colour: "#b0353c" }, 0, 0, 6, eased([[0, 1.4], [11.4, 0]], 0), 30);
            for (const turn of [0, Math.PI / 2]) for (let strip = -2; strip < 3; strip++) mould.within(spun(turn + 0.3), () => mould.box({ kind: "clay", colour: "#e2a95a" }, 0, strip * 4.4, turn ? 7.4 : 6.9, 23 * Math.sqrt(1 - (strip * 0.36) ** 2), 2, 0.9, 0.4));
        } else if (kind === 11) {
            plated(mould, 13, china, rims[0]);
            strewn(mould, 9, 7.6, 0, (x, y, place, turn) => mould.within(placed(moved(x, y, place > 5 ? 3.4 : 2), spun(turn)), () => { mould.lathe({ kind: "clay", colour: "#dba55c" }, 0, 0, 0, eased([[0, 0], [4, 0], [3.8, 1.6], [0, 1.9]], [0, 0.6, 0.7, 0]), 18); for (let chip = 0; chip < 4; chip++) mould.ball({ kind: "clay", colour: "#5a3524" }, Math.cos(chip * 2.4) * 2.2 * (chip ? 1 : 0.2), Math.sin(chip * 2.4) * 2.2, 1.8, 0.7, 0.7, 0.5); }));
        } else {
            plated(mould, 16, { kind: "metal", colour: "#c9ccd0" });
            mould.blob({ kind: "clay", colour: "#c07a38" }, 0, 0, 7, 10, 7.4, 6, 0.1, 2, 1, 26);
            for (const side of [-1, 1]) { mould.within(placed(moved(6.4, side * 5.4, 6), spun(side * 0.5), spun(-0.3, 1)), () => { mould.ball({ kind: "clay", colour: "#b56c2e" }, 0, 0, 0, 5, 3, 3); mould.tube({ kind: "clay", colour: "#f4ead4" }, [[4, 0, 0], [8.4, 0, 0.6]], 0.9, 6); mould.ball({ kind: "clay", colour: "#f4ead4" }, 9, 0, 0.8, 1.4); }); mould.ball({ kind: "clay", colour: "#b56c2e" }, -3, side * 6.6, 6.4, 4, 2, 2.4); }
            strewn(mould, 12, 13, 1, (x, y, place) => { if (Math.hypot(x, y) > 8.6) mould.ball(place % 2 ? { kind: "clay", colour: "#7fb84f" } : { kind: "clay", colour: "#f0a83f" }, x, y, 3, 1.9, 1.7, 1.4); });
        }
    });

export const fruit = (variant: number): Mould =>
    model(`in fruit${variant % 8}`, (mould) => {
        const kind = variant % 8;
        const stalk = (x: number, y: number, z: number, long = 2.4) => mould.tube({ kind: "wood", colour: "#7a5636" }, [[x, y, z], [x + 0.7, y, z + long]], 0.45, 5);
        const leaf = (x: number, y: number, z: number, turn = 0.4) => mould.within(placed(moved(x, y, z), spun(turn), spun(-0.4, 1)), () => mould.ball({ kind: "foliage", colour: "#6fab52" }, 2.2, 0, 0, 2.4, 1.2, 0.4));
        if (kind === 0) { mould.lathe({ kind: "enamel", colour: "#d8453c" }, 0, 0, 0, eased([[0, 0.8], [2.6, 0], [6, 5.4], [3, 10.4], [0, 8.6]], [0, 1.4, 4, 2, 0]), 26); stalk(0, 0, 8.6, 3); leaf(0.6, 0, 11); }
        else if (kind === 1) { mould.ball({ kind: "clay", colour: "#ef9236" }, 0, 0, 5.4, 5.6, 5.6, 5.4); mould.ball({ kind: "clay", colour: "#8a9a4a" }, 0, 0, 10.6, 1, 1, 0.5); leaf(0.4, 0, 11); }
        else if (kind === 3) { mould.lathe({ kind: "clay", colour: "#b6c556" }, 0, 0, 0, eased([[0, 0.4], [3, 0], [5.6, 5], [2.4, 11], [2, 13.4], [0, 13.6]], [0, 1.4, 4, 4, 1.4, 0]), 24); stalk(0, 0, 13); }
        else if (kind === 4) { strewn(mould, 26, 6, 1, (x, y, place) => mould.ball({ kind: "enamel", colour: of(["#7a4a8f", "#8c5aa3", "#6a3f7f"], place) }, x * 1.2 - 1, y, 2.2 + (place < 12 ? 4 : place < 19 ? 2 : 0), 2.2)); stalk(0, 0, 8, 4); leaf(0, 0.6, 9); leaf(-1, 0.4, 9.4, 2.4); }
        else if (kind === 5) { mould.within(spun(0.4), () => { mould.ball({ kind: "clay", colour: "#f4d64e" }, 0, 0, 4, 5.6, 4, 4); for (const side of [-1, 1]) mould.ball({ kind: "clay", colour: "#eac93c" }, side * 5.6, 0, 4, 1.4, 1.2, 1.2); }); }
        else if (kind === 6) { mould.within(placed(moved(0, 0, 0.4), spun(-0.3)), () => facade(mould, 0, 2.4, 0, () => { const half = (reach: number): Flat[] => Array.from({ length: 19 }, (_, step): Flat => { const turn = (step / 18) * Math.PI; return [Math.cos(turn) * reach, -reach * 0.96 + Math.sin(turn) * reach]; }); mould.slab({ kind: "clay", colour: "#5f9a4a" }, [half(12)], -5, 5, 0.8); mould.within(moved(0, -0.9, 0), () => mould.slab({ kind: "clay", colour: "#e9efc9" }, [half(11)], -5.4, 5.8, 0.4)); mould.within(moved(0, -1.7, 0), () => mould.slab({ kind: "clay", colour: "#e2525a" }, [half(10)], -5.6, 6.3, 0.4)); for (let seed = 0; seed < 8; seed++) mould.ball(ink, (seed - 3.5) * 2.1, -9 + 4 * Math.sin((seed / 7) * Math.PI) * (seed % 2 ? 1 : 0.4), 0.8, 0.5, 0.9, 0.3); })); }
        else { mould.lathe({ kind: "enamel", colour: "#d8343c" }, 0, 0, 0, eased([[0, 0], [1, 0.4], [4.4, 6.4], [3, 9.4], [0, 9]], [0, 0.8, 3, 1.6, 0]), 22); for (let seed = 0; seed < 22; seed++) { const [turn, up] = [seed * 2.4, 1.6 + (seed / 22) * 6.4]; const reach = 1 + 3.3 * Math.sin((up / 9.6) * 1.9); mould.ball({ kind: "clay", colour: "#f7dc84" }, Math.cos(turn) * reach, Math.sin(turn) * reach, up, 0.35, 0.35, 0.5); } for (let green = 0; green < 6; green++) mould.within(placed(moved(0, 0, 9.4), spun(green * 1.047), spun(0.3, 1)), () => mould.ball({ kind: "clay", colour: "#6fab52" }, 2, 0, 0, 2.4, 1, 0.5)); }
    });
export const vegetable = (variant: number): Mould =>
    model(`in vegetable${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const tops = (x: number, z: number, count: number, tall: number) => { for (let blade = 0; blade < count; blade++) { const turn = blade * 2.4; mould.tube({ kind: "foliage", colour: of(greens, blade) }, [[x, 0, z], [x + tall * 0.7, Math.sin(turn) * 1.6, z + Math.cos(turn) * 1.4], [x + tall, Math.sin(turn) * 3.6, z + Math.cos(turn) * 2.6 + 1]], (share) => 0.6 + 0.9 * share, 6); } };
        if (kind === 0) { mould.within(placed(moved(-9, 0, 3), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "clay", colour: "#ef8430" }, 0, 0, 0, eased([[0, 0], [0.9, 1], [3.2, 15], [2.4, 17.6], [0, 17]], [0, 0.6, 4, 1.4, 0]), 18)); for (let ring = 0; ring < 5; ring++) mould.tube({ kind: "clay", colour: "#d96f22" }, ringOf(1.2 + ring * 0.42, 0, 8, -2.4, -0.7).map(([a, b]): Vec => [-5.4 + ring * 2.7, a, 3 - b]), 0.24, 3); tops(8, 3, 9, 9); }
        else if (kind === 1) { mould.lathe({ kind: "enamel", colour: "#d8453c" }, 0, 0, 0, eased([[0, 0.4], [3, 0], [5.8, 4], [3.4, 8.2], [0, 7.4]], [0, 1.4, 3, 2, 0]), 24); for (let green = 0; green < 5; green++) mould.within(placed(moved(0, 0, 7.8), spun(green * 1.257), spun(0.12, 1)), () => mould.ball({ kind: "clay", colour: "#5b9a45" }, 1.7, 0, 0, 2.2, 0.7, 0.4)); }
        else if (kind === 2) { mould.lathe({ kind: "clay", colour: "#a8c870" }, 0, 0, 0, eased([[0, 0], [2.6, 0], [2, 4], [3, 7], [0, 7]], [0, 0.6, 1.6, 0.6, 0]), 14); strewn(mould, 13, 4.6, 0, (x, y, place) => mould.blob({ kind: "foliage", colour: of(["#4f8a45", "#5f9a4a", "#457a3c"], place) }, x, y, 9 + 2.4 * (1 - Math.hypot(x, y) / 5), 2.9, 2.8, 2.5, 0.5, place, 3, 12)); }
        else { mould.within(placed(moved(-7, 0, 4), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "enamel", colour: "#5f3f73" }, 0, 0, 0, eased([[0, 0], [3.4, 0.8], [4.2, 5], [2.2, 14], [0, 14.6]], [0, 2.4, 4, 2, 0]), 22)); mould.ball({ kind: "clay", colour: "#6fab52" }, 7, 0, 4, 1.6, 2.4, 2.4); mould.tube({ kind: "clay", colour: "#6fab52" }, [[7.6, 0, 4], [11.6, 0, 5.4]], 0.8, 6); }
    });

const crust = ["#c8843c", "#b97230", "#d6974c"];
const loafed = (mould: Mould, kind: number, x: number, y: number, z: number, turn = 0, size = 1): void => mould.within(placed(moved(x, y, z), spun(turn), sized(size)), () => {
    const scored = (long: number, high: number, count: number) => { for (let cut = 0; cut < count; cut++) mould.within(placed(moved((cut - (count - 1) / 2) * (long / count) * 1.5, 0, high * (1.94 - 0.5 * Math.abs((cut / Math.max(1, count - 1)) * 2 - 1) ** 2)), spun(0.7)), () => mould.ball({ kind: "clay", colour: "#f0d6a4" }, 0, 0, 0, 0.9, 3.4, 0.5)); };
    if (kind === 0) { mould.ball({ kind: "clay", colour: crust[0] }, 0, 0, 5, 12, 7.4, 5.6); scored(12, 5.4, 4); }
    else if (kind === 1) { mould.tube({ kind: "clay", colour: crust[2] }, [[-20, 0, 2.6], [-8, 0.6, 3], [8, -0.4, 3], [20, 0, 2.6]], (share) => 3.4 * Math.sin(Math.min(0.96, 0.08 + share * 0.86) * Math.PI) ** 0.4, 12); for (let cut = -2; cut < 3; cut++) mould.within(placed(moved(cut * 6.6, 0, 6), spun(0.42)), () => mould.ball({ kind: "clay", colour: "#f0d6a4" }, 0, 0, 0, 3, 0.8, 0.5)); }
    else if (kind === 2) for (let strand = 0; strand < 3; strand++) mould.tube({ kind: "clay", colour: crust[strand] }, Array.from({ length: 25 }, (_, step): Vec => { const share = step / 24; const turned = share * 11 + strand * 2.094; const slim = Math.sin(Math.min(0.97, 0.06 + share * 0.9) * Math.PI) ** 0.6; return [(share - 0.5) * 34, Math.sin(turned) * 4.2 * slim, 4 + Math.sin(turned * 2) * 1.6 * slim]; }), (share) => 3.2 * Math.sin(Math.min(0.94, 0.12 + share * 0.8) * Math.PI) ** 0.5, 8);
    else if (kind === 3) { mould.blob({ kind: "clay", colour: crust[1] }, 0, 0, 5, 10, 10, 6, 0.08, 4, 1.4, 26); for (const way of [0.785, -0.785]) mould.within(placed(moved(0, 0, 10.6), spun(way)), () => mould.ball({ kind: "clay", colour: "#f0d6a4" }, 0, 0, 0, 7, 0.9, 0.7)); }
    else if (kind === 4) { mould.tube({ kind: "clay", colour: "#d29a4a" }, Array.from({ length: 13 }, (_, step): Vec => { const bend = -1.35 + (step / 12) * 2.7; return [Math.sin(bend) * 9, 8 - Math.cos(bend) * 9, 3]; }), (share) => 0.9 + 3.2 * Math.sin(share * Math.PI) ** 1.3, 10); for (let band = 1; band < 8; band++) { const bend = -1.35 + (band / 8) * 2.7; mould.within(placed(moved(Math.sin(bend) * 9, 8 - Math.cos(bend) * 9, 3), spun(bend)), () => mould.within(spun(Math.PI / 2, 1), () => mould.tube({ kind: "clay", colour: "#b4752e" }, ringOf(3.8 * Math.sin((band / 8) * Math.PI) ** 1.2 + 0.6, 0, 10), 0.5, 4))); } }
    else {
        const half = softly([[7.6, 0], [6.8, 4.4], [3.2, 8], [-1.6, 9], [-5.4, 7.4], [-6, 4.2], [-3.4, 1.6], [2.4, -2.4], [6.2, -5.2]], [0, 3, 3, 3, 2.4, 2.2, 3, 3, 0], false);
        const long = half.length - 1;
        const thick = (place: number) => 2.4 - 1.1 * (place / long) ** 0.8;
        const strands = [1, -1].map((side) => half.map(([atX, atY], place): Vec => [atX, atY * side, 2.4 + (side + 1.4) * 0.8 * Math.max(0, 1 - Math.abs(place / long - 0.78) * 5) + 15.7 * Math.max(0, place / long - 0.86)]));
        sculpt(mould, { kind: "clay", colour: "#a8632c" }, 0.9, strands.flatMap((strand) => strand.slice(1).map((spot, place) => bone(strand[place], spot, thick(place), thick(place + 1), 0.5))));
        mould.ball({ kind: "clay", colour: "#f0d6a4" }, 8.6, 0, 3.9, 0.8, 3.4, 0.9);
        for (let salt = 0; salt < 22; salt++) {
            const place = 2 + Math.floor((salt / 22) * (long - 3));
            const [atX, atY, up] = strands[salt % 2][place];
            mould.box({ kind: "clay", colour: "#f6efdf" }, atX + luck(salt, 1) - 0.5, atY + luck(salt, 2) - 0.5, up + thick(place) * 0.86, 0.8, 0.8, 0.7, 0.25);
        }
    }
});
export const loaf = (variant: number): Mould => model(`in loaf${variant % 6}`, (mould) => loafed(mould, variant % 6, 0, 0, 0));
export const woven = (mould: Mould, wide: number, deep: number, high: number, flare = 1.16): void => {
    mould.weave(44, 13, (side, row) => {
        if (!side && !row) mould.wear({ kind: "wood", colour: "#c99c5e" });
        const [turn, share] = [(side / 44) * whole, row / 12];
        const wave = 0.55 * Math.sin(side * (Math.PI / 2) + (row % 2) * Math.PI);
        const [reachX, reachY] = [(wide / 2) * mix(1, flare, share) + wave, (deep / 2) * mix(1, flare, share) + wave];
        mould.corner(Math.cos(turn) * reachX, Math.sin(turn) * reachY, share * high, Math.cos(turn) + 0.5 * Math.cos(side * (Math.PI / 2)) * -Math.sin(turn), Math.sin(turn) + 0.5 * Math.cos(side * (Math.PI / 2)) * Math.cos(turn), 0.5 * Math.cos(row * Math.PI) * 0.6);
    }, true);
    for (const shift of [0, 1]) mould.tube({ kind: "wood", colour: shift ? "#b98a4c" : "#d6ac70" }, Array.from({ length: 45 }, (_, step): Vec => { const turn = (step / 44) * whole; const twist = step * 0.9 + shift * Math.PI; return [Math.cos(turn) * ((wide / 2) * flare + 0.9 * Math.cos(twist)), Math.sin(turn) * ((deep / 2) * flare + 0.9 * Math.cos(twist)), high + 0.9 * Math.sin(twist)]; }), 0.95, 5);
    mould.within(sized(1, deep / wide, 1), () => mould.lathe({ kind: "wood", colour: "#6b4a2c" }, 0, 0, high * 0.42, eased([[0, 0], [(wide / 2) * mix(1, flare, 0.42), 0]], 0), 30));
};
export const basket = (variant: number): Mould =>
    model(`in basket${variant % 5}`, (mould) => {
        const kind = variant % 5;
        if (kind === 0) { woven(mould, 26, 22, 11); strewn(mould, 11, 9.4, 1, (x, y, place) => mould.ball({ kind: "enamel", colour: of(["#d8453c", "#e2803a", "#c9343c", "#e8c04a", "#8fb84a"], place) }, x, y, 11 + 3 * (1 - Math.hypot(x, y) / 10), 4, 4, 3.8)); }
        else if (kind === 1) { woven(mould, 34, 20, 9); for (const [form, x, y, z, turn] of [[1, -3, -4, 9, 1.2], [1, 3, -4, 10, 1.45], [0, -6, 3, 9, 0.4], [3, 8, 2, 8, 0], [4, 1, 5, 13, 0.2]] as const) loafed(mould, form, x, y, z, turn, form === 1 ? 0.8 : 0.74); }
        else if (kind === 2) {
            woven(mould, 34, 23, 15, 1.06);
            for (const side of [-1, 1]) mould.within(placed(moved(side, 0, 15.6), spun(side * -0.12, 1)), () => mould.box({ kind: "wood", colour: "#c08f52" }, side * 9, 0, 0, 17.4, 24, 1.8, 0.8));
            draped(mould, { kind: "cloth", colour: "#ffffff", tint: 1 }, boxed(17, 25, 3), 18.4, 6, 12, 1);
            mould.tube({ kind: "wood", colour: "#b98a4c" }, Array.from({ length: 15 }, (_, step): Vec => { const turn = (step / 14) * Math.PI; return [0, Math.cos(turn) * 13, 13 + Math.sin(turn) * 17]; }), 1.4, 7);
        } else if (kind === 3) { woven(mould, 24, 24, 20, 1.2); for (let roll = 0; roll < 4; roll++) mould.within(placed(moved((roll % 2) * 8 - 4, Math.floor(roll / 2) * 7 - 3.4, 10), spun((luck(3, roll) - 0.5) * 0.4, 1)), () => { const tone = of(["#e9dcc0", "#5f8fa6", "#c9614a", "#d9ab4c"], roll); mould.lathe({ kind: "cloth", colour: tone }, 0, 0, 0, eased([[0, 0], [3.4, 0], [3.4, 20 + roll * 2], [0, 20 + roll * 2]], [0, 0.4, 0.8, 0]), 16); }); }
        else woven(mould, 27, 27, 13, 1.3);
    });

export const pan = (variant: number): Mould =>
    model(`in pan${variant % 6}`, (mould) => {
        const kind = variant % 6;
        const enamel: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        if (kind === 0) { mould.lathe({ kind: "metal", colour: "#5a5f66" }, 0, 0, 0, eased([[0, 0], [9, 0], [11.4, 4], [10.6, 4.4], [8.4, 1.4], [0, 1.4]], [0, 1.4, 0.5, 0.4, 1, 0]), 34); mould.tube({ kind: "wood", colour: "#8d6440" }, [[11, 0, 3.6], [15, 0, 5], [27, 0, 5.8]], (share) => 1 + 0.5 * share, 8); }
        else if (kind === 1 || kind === 2) { const [reach, high] = kind === 1 ? [10, 11] : [8, 16]; mould.lathe(enamel, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, high], [reach + 0.8, high + 0.6], [reach - 0.6, high + 1], [reach - 1, high - 3]], [0, 1.4, 0.4, 0.4, 0.3, 0]), 34); if (kind === 1) { mould.lathe({ ...enamel, colour: "#ededed" }, 0, 0, high + 0.4, eased([[0, 0], [reach + 0.4, 0], [reach * 0.5, 2.6], [0, 3]], [0, 0.6, 4, 0]), 34); mould.lathe(ink, 0, 0, high + 3, eased([[0, 0], [1, 0], [2.2, 1.6], [0, 2.8]], [0, 0.4, 0.8, 0]), 14); } else mould.lathe({ kind: "clay", colour: "#d9702f" }, 0, 0, high - 2.4, eased([[0, 0.4], [reach - 0.9, 0]], 0), 26); for (const side of [-1, 1]) mould.within(placed(moved(side * reach, 0, high - 3), sized(side, 1, 1)), () => mould.tube(ink, [[0, -3.4, 0], [2.6, -3.4, 0.6], [2.6, 3.4, 0.6], [0, 3.4, 0]], 0.9, 6)); }
        else if (kind === 3) { mould.lathe(enamel, 0, 0, 0, eased([[0, 0], [9.6, 0], [9, 7], [4, 11], [0, 11]], [0, 1.4, 5, 3, 0]), 34); mould.lathe(enamel, 0, 0, 10.6, eased([[0, 0], [4, 0], [3, 1.6], [0, 2]], 0.6), 20); mould.ball(ink, 0, 0, 13.6, 1.5); mould.tube(enamel, curve([-8, 0, 4], [-13, 0, 5], [-15, 0, 11], 7), (share) => 2 - 0.9 * share, 8); mould.tube(steel, Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * Math.PI; return [Math.cos(turn) * 7.4, 0, 9 + Math.sin(turn) * 11]; }), 0.9, 6); mould.tube(ink, Array.from({ length: 7 }, (_, step): Vec => { const turn = 1 + (step / 6) * 1.14; return [Math.cos(turn) * 7.4, 0, 9 + Math.sin(turn) * 11]; }), 1.5, 7); }
        else if (kind === 4) { mould.lathe(enamel, 0, 0, 0, eased([[0, 0], [5, 0], [5.4, 1], [12, 9], [11.2, 9.6], [9, 6]], [0, 0.5, 0.6, 6, 0.6, 0]), 34); mould.lathe({ kind: "clay", colour: "#f2dfb0" }, 0, 0, 6.4, eased([[0, 0.6], [9.4, 0]], 0), 28); mould.tube({ kind: "wood", colour: "#b98a5a" }, [[2, 1, 6], [13, -6, 15]], (share) => 1.7 - 0.8 * share, 7); }
        else { mould.box({ kind: "wood", colour: "#c69a66" }, 0, 0, 0, 34, 22, 2, 0.9); mould.lathe({ kind: "wood", colour: "#8d6440" }, 13.4, -7, 1.6, eased([[0, 0], [1.6, 0], [0, 0.6]], 0), 12); }
    });
export const utensil = (variant: number): Mould =>
    model(`in utensil${variant % 7}`, (mould) => {
        const kind = variant % 7;
        const silver: Skin = { kind: "metal", colour: "#c3c8cc" };
        const wood: Skin = { kind: "wood", colour: "#c69a66" };
        const flat = (skin: Skin, loop: readonly Flat[]) => mould.slab(skin, [loop], 0, 0.9, 0.4);
        const handled = (from: number, to: number) => flat(silver, softly([[from, -0.8], [to - 3, -1.3], [to, -1.4], [to, 1.4], [to - 3, 1.3], [from, 0.8]], [0, 0, 1, 1, 0, 0]));
        if (kind === 0) { mould.ball(silver, -9, 0, 0.9, 3.4, 2.4, 0.9); mould.ball({ ...silver, colour: "#a3a9ae" }, -9, 0, 1.6, 2.6, 1.7, 0.5); handled(-6, 12); }
        else if (kind === 1) { for (let prong = -1.5; prong < 2; prong++) mould.tube(silver, [[-13, prong * 1.15, 0.6], [-7.4, prong * 1.15, 0.6]], 0.4, 5); flat(silver, softly([[-8, -2.2], [-5, -2], [-3, -0.8], [-3, 0.8], [-5, 2], [-8, 2.2]], [0, 1, 0, 0, 1, 0])); handled(-3.4, 12); }
        else if (kind === 2) { flat(silver, softly([[-13, 0], [-11, -2.1], [0, -1.9], [0, 1.4], [-12, 1.4]], [1, 2, 0, 0, 1])); mould.box({ kind: "wood", colour: "#6b4a31" }, 6.4, -0.1, 0, 13, 2.8, 1.8, 0.8); }
        else if (kind === 3) { mould.tube(wood, [[-20, 0, 2], [20, 0, 2]], 1.4, 8); mould.within(placed(moved(-13, 0, 3.4), spun(Math.PI / 2, 1)), () => mould.lathe({ ...wood, along: 2 }, 0, 0, 0, eased([[0, 0], [3.4, 0], [3.4, 26], [0, 26]], 1), 18)); }
        else if (kind === 4) { for (let wire = 0; wire < 6; wire++) mould.within(placed(moved(-4, 0, 3.6), spun((wire / 6) * Math.PI, 0)), () => mould.tube(silver, Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * whole; return [-6 - Math.cos(turn) * 7, 0, Math.sin(turn) * 3.6 * (0.7 - 0.3 * Math.cos(turn))]; }), 0.35, 4)); mould.tube(ink, [[-3, 0, 3.6], [13, 0, 1.6]], (share) => 1 + 0.4 * share, 8); }
        else if (kind === 5) { mould.lathe(silver, -11, 0, 0, eased([[0, 0], [2.4, 0.4], [4.8, 4], [4.2, 4], [0, 1.4]], [0, 1.6, 0.3, 0.3, 0]), 22); mould.tube(silver, [[-6.6, 0, 3.6], [2, 0, 7], [12, 0, 7]], 0.8, 6); }
        else { mould.ball(wood, -10, 0, 1.6, 4.4, 3, 1.4); mould.ball({ ...wood, colour: "#a87d4c" }, -10, 0, 2.5, 3.4, 2.1, 0.7); mould.tube(wood, [[-6.6, 0, 1.6], [14, 0, 1.6]], (share) => 0.9 + 0.5 * share, 7); }
    });

const membrane = (mould: Mould, x: number, z: number, reach: number, y: number): void => facade(mould, x, y, z, () => {
    mould.lathe(black, 0, 0, 0, eased([[reach * 0.8, 0], [reach, 0.4], [reach * 0.96, 1.4], [reach * 0.8, 1.4]], 0.4), 30);
    mould.lathe({ kind: "clay", colour: "#4c4a55" }, 0, 0, 0, eased([[0, -0.4], [reach * 0.34, -0.6], [reach * 0.68, 0.5], [reach * 0.84, 0.9]], [0, 0.4, 1, 0]), 28);
    mould.ball({ kind: "enamel", colour: "#6a6875" }, 0, 0, 0, reach * 0.3, reach * 0.3, reach * 0.16);
    for (let screw = 0; screw < 6; screw++) mould.ball(steel, Math.cos(screw * 1.047) * reach * 0.9, Math.sin(screw * 1.047) * reach * 0.9, 1.4, 0.6, 0.6, 0.4);
});
export const speaker = (variant: number): Mould =>
    model(`in speaker${variant % 2}`, (mould) => {
        const kind = variant % 2;
        const box = (x: number, z: number, wide: number, high: number, deep = 22) => { mould.box({ kind: "painted", colour: "#ffffff", tint: 1 }, x, 0, z, wide, deep, high, 2); mould.box({ kind: "cloth", colour: "#3a3742" }, x, deep / 2 - 0.4, z + 2.4, wide - 4.6, 1.4, high - 4.8, 0.7); for (const side of [-1, 1]) for (const up of [z + 1.6, z + high - 1.6]) mould.ball(steel, x + side * (wide / 2 - 1.4), deep / 2 - 1.2, up, 1.6, 1.6, 1.6); };
        if (kind === 0) { box(0, 0, 26, 40); membrane(mould, 0, 13.6, 9.4, 11.8); membrane(mould, 0, 30.6, 5, 11.8); }
        else { box(0, 0, 46, 40, 28); membrane(mould, 0, 20, 16, 14.8); box(0, 40, 42, 34, 25); for (const side of [-1, 1]) membrane(mould, side * 9.6, 57, 8.6, 13.4); box(0, 74, 38, 22, 22); facade(mould, 0, 11.8, 85, () => mould.slab({ kind: "clay", colour: "#2f2c36" }, [softly([[-14, -5.6], [14, -5.6], [10, 5.6], [-10, 5.6]], 2)], 0, 1.4, 0.6)); for (let fin = -2; fin < 3; fin++) mould.box({ kind: "clay", colour: "#55525f" }, fin * 4.6, 13, 80, 1, 1.4, 10, 0.4); }
    });

const theatrical = (mould: Mould): void => {
    const body: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
    mould.lathe(body, 0, 0, -13, eased([[0, 0], [6, 0], [8, 4], [8, 17], [9.4, 18], [9.4, 20], [7.6, 20], [7.4, 17]], [0, 2, 2, 0.4, 0.6, 0.5, 0.4, 0]), 28);
    for (let rib = 0; rib < 3; rib++) mould.tube({ ...body, colour: "#cfcfcf" }, ringOf(8.2, -7 + rib * 2.6, 26), 0.5, 5);
    mould.lathe(shine(true, "#fff3cf"), 0, 0, 4.4, eased([[0, 1.4], [7.5, 0]], 0), 24);
    for (let door = 0; door < 4; door++) mould.within(placed(spun((door * Math.PI) / 2), moved(8.6, 0, 6.6), spun(0.5, 1)), () => mould.slab({ kind: "enamel", colour: "#3a4350" }, [[[0, -5.6], [0, 5.6], [0.7, 7], [0.7, -7]]], 0, 0.1, 0.05));
    for (let door = 0; door < 4; door++) mould.within(placed(spun((door * Math.PI) / 2), moved(8.2, 0, 6.6), spun(-1.05, 1)), () => mould.box({ kind: "enamel", colour: "#3a4350" }, 5, 0, -0.4, 10, door % 2 ? 15 : 11, 0.9, 0.4));
};
export const spotlight = (variant: 0 | 1 | 2): Mould =>
    model(`in spotlight${variant}`, (mould) => {
        const yoke = (z: number, half: number) => mould.tube(black, [[-half, 0, z], [-half, 0, z + half * 1.1], [half, 0, z + half * 1.1], [half, 0, z]], 1, 6);
        if (variant === 0) { yoke(20, 11); mould.box(black, 0, 0, 31, 5, 5, 7, 1.2); mould.within(placed(moved(0, 0, 20), spun(Math.PI + 0.62, 0)), () => theatrical(mould)); }
        else if (variant === 1) { for (let leg = 0; leg < 3; leg++) mould.tube(black, [[0, 0, 26], [Math.cos(leg * 2.094 + 0.52) * 15, Math.sin(leg * 2.094 + 0.52) * 15, 0.6]], 1.2, 6); mould.tube(steel, [[0, 0, 20], [0, 0, 56]], 1.4, 7); mould.tube(black, [[-11, 0, 66], [-11, 0, 56], [11, 0, 56], [11, 0, 66]], 1, 6); mould.within(placed(moved(0, 0, 67), spun(-Math.PI / 2 - 0.3, 0)), () => theatrical(mould)); }
        else { mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, 22, 18, 8, 2.4); for (const side of [-1, 1]) mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, side * 9.6, 0, 7, 4, 9, 18, 1.8); mould.within(placed(moved(0, 0, 20), spun(-0.7, 0)), () => { mould.lathe({ kind: "enamel", colour: "#e2e2e2", tint: 1 }, 0, 0, -8, eased([[0, 0], [5.4, 0], [7.4, 4], [7.4, 15], [6, 16.4], [5.8, 14.4]], [0, 1.6, 2, 0.8, 0.4, 0]), 26); mould.lathe(shine(true, "#ffffff", 0.7), 0, 0, 6, eased([[0, 1.2], [5.9, 0]], 0), 22); }); mould.box(shine(true, "#6fd0ff", 0.5), 0, 9, 2.6, 9, 0.9, 3, 0.4); }
    });
export const truss = (): Mould =>
    model("in truss", (mould) => {
        const rails = [[-5, 0], [5, 0], [-5, 10], [5, 10]] as const;
        for (const [y, z] of rails) mould.tube(steel, [[0, y, z], [60, y, z]], 1.1, 6);
        for (let part = 0; part < 6; part++) { const [from, to] = [part * 10, part * 10 + 10]; const flip = part % 2; for (const y of [-5, 5]) mould.tube(steel, [[from, y, flip ? 10 : 0], [to, y, flip ? 0 : 10]], 0.6, 5); for (const z of [0, 10]) mould.tube(steel, [[from, flip ? 5 : -5, z], [to, flip ? -5 : 5, z]], 0.6, 5); }
        for (const x of [0.8, 59.2]) for (const [[y, z], [toY, toZ]] of [[rails[0], rails[1]], [rails[1], rails[3]], [rails[3], rails[2]], [rails[2], rails[0]]]) mould.tube(steel, [[x, y, z], [x, toY, toZ]], 0.9, 5);
    });

const ash: Skin = { kind: "wood", colour: "#c69a66" };
const tooled = (mould: Mould, kind: number): void => {
    const plate = (skin: Skin, loop: readonly Flat[], high = 1.6, z = 0) => mould.slab(skin, [loop], z, high, Math.min(0.6, high * 0.3));
    const grip: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
    if (kind === 2) { plate(steel, softly([[-1.6, -10], [1.6, -10], [2, 12], [-2, 12]], 0.6), 1.8); for (const [y, reach, way] of [[-13, 4.6, -1], [15, 3.8, 1]] as const) mould.slab(steel, [Array.from({ length: 19 }, (_, step): Flat => { const turn = (way < 0 ? -Math.PI / 2 : Math.PI / 2) + 0.44 + (step / 18) * (whole - 0.88); return [Math.cos(turn) * reach, y + Math.sin(turn) * reach]; }).concat([[1.5 * -way * (way < 0 ? 1 : 1), y], [-1.5 * -way, y]] as Flat[])], 0, 2.4, 0.6); }
    else if (kind === 3) { mould.tube(steel, [[0, -17, 1.8], [0, 4, 1.8]], 0.9, 7); mould.box(steel, 0, -17.6, 1.3, 2.6, 3, 0.9, 0.4); mould.within(placed(moved(0, 3, 2.4), spun(-Math.PI / 2, 0)), () => mould.lathe(grip, 0, 0, 0, eased([[0, 0], [1.4, 0], [2.7, 2.4], [2.3, 7], [2.8, 12], [0, 14]], [0, 0.4, 1, 3, 1.6, 0]), 8)); }
    else if (kind === 4) { for (const side of [-1, 1]) { mould.tube(grip, [[side * 0.6, -4, 1.6], [side * 4.4, 3, 1.6], [side * 3.4, 15, 1.6]], (share) => 1.1 + 0.5 * share, 7); plate(steel, softly([[side * 0.2, -14], [side * 1.6, -14], [side * 3, -8], [side * 2, -3], [side * -1, -3]], [0, 0.6, 1.4, 1, 0.6]), 2.4); } mould.ball({ ...steel, colour: "#8f979f" }, 0, -4.4, 2.6, 1.8, 1.8, 0.8); }
    else if (kind === 5) { mould.box({ kind: "cotton", colour: "#ffffff", tint: 2 }, 0, -15, 0.4, 8, 5, 2.6, 0.9); mould.box({ kind: "cotton", colour: "#d8b98a" }, 0, -11, 0.4, 8.2, 5.6, 2.6, 0.8); mould.box(steel, 0, -7, 0, 9, 4.6, 3.4, 0.6); plate(ash, softly([[-4, -5.4], [4, -5.4], [1.9, -1], [2.4, 10], [0, 14], [-2.4, 10], [-1.9, -1]], [0.6, 0.6, 2, 2, 2, 2, 2]), 2.4, 0.5); }
    else { plate(steel, softly([[0, -17], [5, -5], [2, -1], [-2, -1], [-5, -5]], [0.6, 3, 1, 1, 3]), 0.9, 1); mould.tube(steel, [[0, -3, 1.6], [0, 1, 4], [0, 4, 4]], 0.7, 6); mould.tube(ash, [[0, 3, 4], [0, 14, 4]], (share) => 1.5 + 0.5 * Math.sin(share * 3), 8); }
};
export const tool = (variant: 5 | 11): Mould => model(`in tool${variant}`, (mould) => tooled(mould, variant));

export const toolbox = (): Mould =>
    model("in toolbox", (mould) => {
        const metal: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        mould.box(metal, 0, 0, 0, 40, 18, 14, 1.8);
        mould.box({ ...metal, colour: "#d5d5d5" }, 0, 0, 4.4, 40.6, 18.6, 1.4, 0.6);
        for (const x of [-11, 11]) mould.box(steel, x, 9.2, 9, 4, 1.6, 6, 0.6);
        mould.box(black, 0, 0, 13.4, 36, 14, 0.8, 0.3);
        for (const side of [-1, 1]) mould.within(placed(moved(0, side * 9, 14), spun(side * 0.5, 0)), () => { mould.box(metal, 0, side * 2.4, 4, 38, 9, 3, 1); mould.box({ ...metal, colour: "#8f8f8f" }, 0, side * 2.4, 6.6, 35, 7, 0.7, 0.3); });
        for (const [kind, x, turn] of [[2, -9, 0.4], [3, 2, -0.3], [4, 11, 0.2]] as const) mould.within(placed(moved(x, 0, 15), spun(turn), spun(0.4, 0), sized(0.62)), () => tooled(mould, kind));
    });

export const gardenTool = (variant: 2 | 3): Mould =>
    model(`in gardenTool${variant}`, (mould) => {
        const shaft = (from: number, to: number) => mould.tube(ash, [[0, 0, from], [0, 0, to]], 1.3, 8);
        if (variant === 2) { facade(mould, 0, 1, 0, () => mould.slab(steel, [softly([[-6, -17], [6, -17], [6, -6], [0, 0], [-6, -6]], [1, 1, 3, 1, 3])], 0, 1.4, 0.5)); shaft(15, 52); mould.tube(ash, [[-4.6, 0, 58], [4.6, 0, 58]], 1.4, 7); for (const side of [-1, 1]) mould.tube(steel, [[0, 0, 51], [side * 4.6, 0, 58]], 0.9, 6); }
        else { mould.box(steel, 0, 0, 5, 24, 1.8, 1.8, 0.6); for (let tine = 0; tine < 9; tine++) mould.tube(steel, [[tine * 2.8 - 11.2, 0, 6], [tine * 2.8 - 11.2, 1.4, 0.4]], 0.6, 5); shaft(6, 66); }
    });
export const ladder = (variant: number, rungs = 7): Mould =>
    model(`in ladder${variant % 3} ${rungs}`, (mould) => {
        const [kind, tall] = [variant % 3, rungs * 10 + 6];
        const wood: Skin = kind === 1 ? { kind: "painted", colour: "#ffffff", tint: 1 } : ash;
        if (kind === 0) { for (const side of [-1, 1]) mould.box({ ...wood, along: 2 }, side * 9, 1.6, 0, 3, 3, tall, 1.2); for (let rung = 0; rung < rungs; rung++) mould.tube(wood, [[-9, 1.6, 9 + rung * 10], [9, 1.6, 9 + rung * 10]], 1.2, 7); }
        else if (kind === 1) {
            const lean = 0.24;
            for (const way of [-1, 1]) mould.within(placed(moved(0, 0, tall * 0.96), spun(way * lean, 0), moved(0, 0, -tall)), () => { for (const side of [-1, 1]) mould.box({ ...wood, along: 2 }, side * 9.4, 0, 0, 3, 2.6, tall, 1); if (way > 0) for (let step = 0; step < rungs - 1; step++) mould.within(placed(moved(0, 0, 10 + step * 10), spun(-lean, 0)), () => mould.box(wood, 0, 0, 0, 18, 6, 1.8, 0.7)); else for (const up of [16, tall * 0.6]) mould.box(wood, 0, 0, up, 18, 1.6, 2.4, 0.7); });
            mould.box(wood, 0, 0, tall * 0.94, 23, 9, 2.4, 1);
        } else { for (const side of [-1, 1]) mould.tube({ kind: "cloth", colour: "#d9bb84" }, [[side * 7, 2, tall], [side * 7.4, 2.6, tall * 0.5], [side * 6.8, 2, 0]], 0.9, 6); for (let rung = 0; rung < rungs; rung++) mould.tube(ash, [[-8.6, 2.2 + 0.4 * Math.sin(rung), 7 + rung * 10], [8.6, 2.2, 7 + rung * 10 + (luck(rung, 4) - 0.5)]], 1.3, 7); }
    });
export const pail = (variant: 0 | 2): Mould =>
    model(`in pail${variant}`, (mould) => {
        const bail = (reach: number, z: number, up: number) => mould.tube(steel, Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * Math.PI; return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.5, z + Math.sin(turn) * up]; }), 0.55, 5);
        const tub = (skin: Skin, low: number, top: number, high: number) => mould.lathe(skin, 0, 0, 0, eased([[0, 0], [low, 0], [top, high], [top + 0.7, high + 0.5], [top - 0.7, high + 0.9], [top - 1.1, high - 2.6]], [0, 0.8, 0.3, 0.4, 0.3, 0]), 28);
        if (variant === 0) { tub({ kind: "enamel", colour: "#ffffff", tint: 1 }, 7, 9.4, 16); mould.lathe(water, 0, 0, 13.4, eased([[0, 0], [8.4, 0]], 0), 24); bail(9.8, 15.4, 5); }
        else { const [low, top, high] = [7.4, 9.6, 15]; mould.weave(48, 2, (side, row) => { const turn = (side / 48) * whole; const reach = mix(low, top, row) + (side % 3 === 0 ? -0.5 : 0.2); mould.wear({ kind: "wood", colour: of(["#b98a55", "#c4965f", "#ab7d49"], Math.floor(side / 3)), along: 2 }); mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, row * high, Math.cos(turn), Math.sin(turn), -0.14); }, true); for (const share of [0.2, 0.78]) mould.tube(iron, ringOf(mix(low, top, share) + 0.3, share * high, 30), 0.8, 5); mould.lathe({ kind: "wood", colour: "#7a5433" }, 0, 0, 0, eased([[top, high], [top - 1.6, high], [top - 2, high - 4]], 0.4), 28); mould.lathe(water, 0, 0, high - 3.4, eased([[0, 0], [top - 1.8, 0]], 0), 24); bail(9.4, high - 1, 6); }
    });

const waisted = (wide: number, high: number, waist = 0.62): Flat[] =>
    Array.from({ length: 44 }, (_, step): Flat => {
        const turn = (step / 44) * whole;
        const up = (1 - Math.cos(turn)) / 2;
        const girth = Math.sin(up * Math.PI) ** 0.5 * mix(1, 0.78, up) * (1 - (1 - waist) * Math.exp(-(((up - 0.55) / 0.16) ** 2)));
        return [Math.sign(Math.sin(turn)) * girth * (wide / 2), -up * high];
    });
const stringed = (mould: Mould, kind: number): void => {
    const lacquer: Skin = { kind: "wood", colour: kind === 0 ? "#d09a55" : "#a55a2c", along: 2 };
    const [wide, high, neck, waist] = kind === 0 ? [21, 27, 30, 0.66] : [24, 40, 34, 0.58];
    const body = waisted(wide, high, waist);
    mould.slab({ ...lacquer, colour: "#8d5a30" }, [body], 0, 5, 0.9);
    mould.slab(lacquer, [body.map(([x, y]): Flat => [x * 0.93, -high / 2 + (y + high / 2) * 0.95])], 4.2, 1.2, 0.3);
    if (kind === 0) mould.lathe(ink, 0, -high * 0.6, 5.2, eased([[0, 0], [3.2, 0], [3.4, 0.4]], 0), 20);
    if (kind === 2) for (const side of [-1, 1]) mould.tube(ink, [[side * 4.4, -13, 5.3], [side * 5.8, -15, 5.4], [side * 4.4, -20, 5.4], [side * 5.8, -24, 5.3]], 0.45, 4);
    mould.box({ kind: "wood", colour: "#5a3a26" }, 0, -high * (kind === 0 ? 0.24 : 0.28), 5, 8, 1.6, 1.4, 0.4);
    const top = -high - neck;
    const front = 5.4;
    mould.box({ kind: "wood", colour: "#4d3323" }, 0, (-high * 0.72 + top) / 2, front - 1.6, 2.8, -high * 0.72 - top, 2.2, 0.7);
    for (let fret = 0; fret < 9; fret++) mould.box(steel, 0, top + 2 + fret * neck * 0.11, front + 0.4, 2.7, 0.4, 0.4, 0.1);
    mould.box({ kind: "wood", colour: "#6b4327" }, 0, top - 3, front - 1.8, 4.6, 7.4, 2, 0.8);
    for (const side of [-1, 1]) for (let peg = 0; peg < 3; peg++) mould.ball(kind === 2 ? ink : steel, side * 3, top - 1 - peg * 2.2, front - 0.8, 0.9);
    for (const x of [-0.9, -0.3, 0.3, 0.9]) mould.tube(brass, [[x * 1.6, -high * 0.26, front + 1], [x, top, front + 0.9]], 0.16, 3);
    if (kind === 2) mould.tube(steel, [[0, 0, 2.4], [0, 7, 2.4]], 0.5, 5);
};
export const instrument = (variant: 0 | 2 | 4 | 6 | 7): Mould =>
    model(`in instrument${variant}`, (mould) => {
        const gold: Skin = { kind: "metal", colour: "#dda83a" };
        if (variant < 4) {
            const up = variant === 2 ? 7 : 5;
            mould.within(placed(moved(0, 4, up), spun(-0.14, 0)), () => facade(mould, 0, 0, 0, () => stringed(mould, variant)));
            if (variant !== 2) { for (const side of [-1, 1]) mould.tube(black, [[0, 2, 24], [side * 7, 0, 1], [side * 7, 9, 0.8], [side * 5, 11, 6]], 0.8, 5); mould.tube(black, [[0, 2, 24], [0, -9, 0.8]], 0.8, 5); }
        } else if (variant === 4) {
            mould.lathe(black, 0, 0, 0, eased([[0, 0], [7, 0], [6, 1.4], [1.4, 2], [1.2, 9], [0, 9]], [0, 0.5, 0.6, 1, 0.4, 0]), 20);
            mould.lathe(gold, 0, 0, 3, eased([[7.4, 0], [6.6, 1], [2.4, 7], [1.5, 16], [1.5, 26], [0, 26]], [0, 0.5, 3, 2, 0.4, 0]), 24);
            mould.tube(gold, [[0, 0, 28], [0, 0, 38], [3, 0, 41], [6, 0, 38], [6, 0, 20], [3, 0, 17], [0, 0, 20]], 1.2, 8);
            for (let valve = 0; valve < 3; valve++) { mould.tube(steel, [[3, 1.4, 24 + valve * 3.6], [3, 6, 24 + valve * 3.6]], 1.3, 8); mould.ball(steel, 3, 6.8, 24 + valve * 3.6, 1.5, 0.7, 1.5); }
            mould.lathe(gold, 0, 0, 38, eased([[0.8, 0], [0.9, 4], [1.9, 6], [1.4, 6]], 0.3), 14);
        } else if (variant === 6) {
            for (const side of [-1, 1]) mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, side * 11, 0, 0, 7, 12, 25, 1.8);
            for (let fold = 0; fold < 9; fold++) mould.box({ kind: "cloth", colour: fold % 2 ? "#e9dcc2" : "#8d3a3a" }, fold * 1.8 - 7.2, 0, 1, 1.8, 11 - (fold % 2), 23 - (fold % 2), 0.7);
            for (let key = 0; key < 9; key++) mould.box({ kind: "enamel", colour: "#f4ecdc" }, 13.6, 6, 2.4 + key * 2.4, 2, 2.6, 2, 0.4);
            for (let dot = 0; dot < 12; dot++) mould.ball({ kind: "enamel", colour: "#f4ecdc" }, -12.4 + (dot % 3) * 1.9, 6.2, 5 + Math.floor(dot / 3) * 4.6, 0.7);
            mould.tube(brass, [[-14, 6.4, 23], [14, 6.4, 23]], 0.6, 5);
        } else {
            mould.lathe({ kind: "wood", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [7, 0], [6, 10], [9, 21], [9, 26], [0, 26]], [0, 0.8, 5, 4, 0.8, 0]), 28);
            mould.lathe({ kind: "paper", colour: "#f1e3c6" }, 0, 0, 25.6, eased([[0, 0.9], [8.8, 0.5], [9.3, -2]], 0.4), 28);
            for (let cord = 0; cord < 14; cord++) { const turn = (cord / 14) * whole; mould.tube({ kind: "cloth", colour: "#f1e3c6" }, [[Math.cos(turn) * 9.3, Math.sin(turn) * 9.3, 25], [Math.cos(turn + 0.22) * 7.6, Math.sin(turn + 0.22) * 7.6, 13]], 0.35, 4); }
            mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, ringOf(9.4, 23.4, 28), 0.9, 5);
        }
    });
const keyed = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number): void => {
    mould.box({ kind: "enamel", colour: "#f2ead9" }, x, y, z, wide, deep, 1.6, 0.5);
    const keys = Math.round(wide / 2.6);
    for (let key = 1; key < keys; key++) { mould.box({ kind: "clay", colour: "#a99f90" }, x - wide / 2 + (key * wide) / keys, y, z + 1.3, 0.28, deep - 0.6, 0.5, 0.1); if (![0, 3].includes(key % 7)) mould.box(ink, x - wide / 2 + (key * wide) / keys, y - deep * 0.16, z + 1.5, 1.5, deep * 0.62, 1.1, 0.4); }
};
export const piano = (variant: number): Mould =>
    model(`in piano${variant % 2}`, (mould) => {
        const lacquer: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        if (variant % 2) {
            const body = softly([[-36, 24], [36, 24], [36, 2], [31, -20], [17, -29], [8, -42], [-8, -56], [-30, -58], [-36, -50]], [2, 2, 10, 14, 14, 16, 14, 8, 6]);
            mould.slab(lacquer, [body], 19, 9, 1.4);
            mould.slab({ kind: "metal", colour: "#c99a45" }, [body.map(([x, y]): Flat => [x * 0.92, y * 0.92 - 1.4])], 27.4, 0.8, 0.2);
            for (let wire = 0; wire < 15; wire++) mould.tube(steel, [[-28 + wire * 3.6, 7, 28.6], [-29 + wire * 2.8, -48 + wire * 2.6, 28.6]], 0.22, 3);
            mould.within(placed(moved(-36, 0, 28), spun(-0.86, 1), moved(36, 0, 0)), () => mould.slab(lacquer, [body.map(([x, y]): Flat => [x, y > 4 ? 4 : y])], 0, 1.8, 0.7));
            mould.tube(lacquer, [[24, -12, 28], [6, -16, 62]], 0.8, 6);
            mould.box(lacquer, 0, 27, 17, 74, 12, 5, 1.6);
            keyed(mould, 0, 27.6, 21.4, 62, 8.4);
            for (const side of [-1, 1]) mould.box(lacquer, side * 34, 27, 19, 6, 12, 7, 1.6);
            mould.within(placed(moved(0, 14, 28), spun(-0.3, 0)), () => { mould.box(lacquer, 0, 0, 0, 32, 1.4, 13, 0.6); mould.box({ kind: "paper", colour: "#f5ecd6" }, -5.4, 1, 1, 10, 0.6, 11, 0.2); mould.box({ kind: "paper", colour: "#f5ecd6" }, 5.4, 1, 1, 10, 0.6, 11, 0.2); });
            for (const [x, y] of [[-29, 18], [29, 18], [-20, -44]]) { mould.lathe(lacquer, x, y, 2, eased([[1.6, 0], [2.4, 6], [4, 15], [4.4, 18]], [0, 1, 2, 0]), 14); mould.ball(brass, x, y, 1.6, 1.7); }
            return;
        }
        mould.box(lacquer, 0, 9, 0, 72, 17, 47, 1.6);
        mould.box(lacquer, 0, 9, 46, 76, 20, 3.4, 1.2);
        mould.box({ ...lacquer, colour: "#dcdcdc" }, 0, 17.4, 30, 64, 1.4, 14, 0.8);
        mould.box({ ...lacquer, colour: "#dcdcdc" }, 0, 17.4, 4, 62, 1.4, 14, 0.8);
        mould.box(lacquer, 0, 22, 20, 74, 14, 4.4, 1.4);
        keyed(mould, 0, 23.6, 23.8, 62, 8.4);
        for (const side of [-1, 1]) { mould.box(lacquer, side * 34.4, 22, 20, 5.4, 14, 8, 1.6); mould.lathe(lacquer, side * 33, 26, 0, eased([[0, 0], [2.6, 0], [1.6, 8], [3, 16], [2.6, 20]], [0, 0.6, 3, 2, 0]), 14); candled(mould, side * 23, 20, 36, 7, false, 0.8); }
        mould.box({ kind: "paper", colour: "#f5ecd6" }, -6, 19, 31, 11, 0.8, 13, 0.3);
        mould.box({ kind: "paper", colour: "#f5ecd6" }, 6, 19, 31, 11, 0.8, 13, 0.3);
        for (const x of [-3, 3]) mould.box(brass, x, 19, 0.8, 3, 5, 1, 0.4);
    });
export const drumKit = (): Mould =>
    model("in drumKit", (mould) => {
        const shell: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        const drum = (reach: number, high: number) => { mould.lathe(shell, 0, 0, 0, eased([[0, 0.6], [reach, 0], [reach, high], [reach - 0.4, high]], 0.3), 30); for (const z of [0.6, high - 0.6]) mould.tube(steel, ringOf(reach + 0.4, z, 30), 0.7, 5); for (let lug = 0; lug < 6; lug++) mould.box(steel, Math.cos(lug * 1.047 + 0.3) * (reach + 0.4), Math.sin(lug * 1.047 + 0.3) * (reach + 0.4), high * 0.2, 1.2, 1.2, high * 0.6, 0.4); mould.lathe({ kind: "paper", colour: "#f3ead6" }, 0, 0, high - 0.4, eased([[0, 0.4], [reach - 0.4, 0]], 0), 26); };
        const cymbal = (x: number, y: number, z: number, reach: number) => { mould.tube(steel, [[x, y, 1], [x, y, z]], 0.7, 6); for (let leg = 0; leg < 3; leg++) mould.tube(steel, [[x, y, 12], [x + Math.cos(leg * 2.094 + 1) * 8, y + Math.sin(leg * 2.094 + 1) * 8, 0.6]], 0.6, 5); mould.within(placed(moved(x, y, z), spun(0.16, 0), spun(x > 0 ? -0.14 : 0.14, 1)), () => mould.lathe({ kind: "metal", colour: "#d9ac45" }, 0, 0, 0, eased([[0, 1.9], [2.2, 1.4], [3, 0.7], [reach, 0], [reach, -0.4], [0, 0.6]], [0, 0.4, 0.8, 0.1, 0.1, 0]), 32)); };
        mould.within(placed(moved(0, 11, 15), spun(-Math.PI / 2, 0), moved(0, 0, -9)), () => drum(15, 18));
        facade(mould, 0, 20.4, 15, () => mould.slab({ kind: "paper", colour: "#ffffff", tint: 2 }, [Array.from({ length: 10 }, (_, side): Flat => [Math.sin((side / 5) * Math.PI) * (side % 2 ? 3.6 : 8), -Math.cos((side / 5) * Math.PI) * (side % 2 ? 3.6 : 8)])], 0, 0.7, 0.2));
        for (const side of [-1, 1]) mould.within(placed(moved(side * 8.6, 4, 32), spun(0.34, 0)), () => drum(7.4, 9));
        mould.within(moved(24, 2, 9), () => drum(9.4, 16));
        for (let leg = 0; leg < 3; leg++) mould.tube(steel, [[24 + Math.cos(leg * 2.094) * 9.6, 2 + Math.sin(leg * 2.094) * 9.6, 14], [24 + Math.cos(leg * 2.094) * 10.6, 2 + Math.sin(leg * 2.094) * 10.6, 0.4]], 0.7, 5);
        mould.within(moved(-23, -2, 20), () => drum(8.6, 6.4));
        for (let leg = 0; leg < 3; leg++) mould.tube(steel, [[-23, -2, 20], [-23 + Math.cos(leg * 2.094 + 0.5) * 8, -2 + Math.sin(leg * 2.094 + 0.5) * 8, 0.5]], 0.7, 5);
        cymbal(-31, 8, 50, 12);
        cymbal(31, -8, 56, 13);
        cymbal(-38, -8, 33, 8.6);
        mould.lathe(black, 0, -20, 0, eased([[0, 0], [7, 0], [1.4, 3], [1.4, 19], [0, 19]], [0, 0.8, 2, 0.4, 0]), 16);
        mould.lathe({ kind: "felt", colour: "#4a3a4a" }, 0, -20, 18.6, eased([[0, 0], [7.6, 0], [7.6, 4.4], [0, 4.4]], [0, 1.6, 1.8, 0]), 22);
        for (const [x, turn] of [[-21, 0.7], [-24, 0.4]] as const) mould.within(placed(moved(x, -2, 27.4), spun(turn)), () => mould.tube(ash, [[-8, 0, 0], [9, 0, 0.4]], (share) => 0.75 - 0.3 * share, 5));
    });
export const harp = (): Mould =>
    model("in harp", (mould) => {
        const gold: Skin = { kind: "metal", colour: "#d8a53c" };
        const neck = curve([-17, 0, 62], [2, 0, 60], [19, 0, 78], 14);
        mould.box(oak, 1, 0, 0, 34, 15, 4, 1.4);
        mould.tube(gold, [[17, 0, 3], [19, 0, 40], [19, 0, 80]], 2, 10);
        for (const z of [8, 72]) mould.ball(gold, 18.6, 0, z, 3.2, 3.2, 2);
        mould.tube(gold, neck, 2.3, 10);
        mould.tube(gold, Array.from({ length: 16 }, (_, step): Vec => { const turn = step * 0.44; const reach = 5.4 - step * 0.3; return [19 - 5.4 + Math.cos(turn) * reach, 0, 80 + Math.sin(turn) * reach]; }), (share) => 2 - share, 7);
        mould.tube({ ...oak, along: 2 }, [[14, 0, 4], [-3, 0, 32], [-17, 0, 62]], (share) => 6 - 2.8 * share, 12);
        for (let wire = 0; wire < 15; wire++) { const share = (wire + 1) / 16; const [x, , z] = neck[Math.min(13, Math.round(share * 13))]; mould.tube({ kind: "metal", colour: wire % 5 ? "#efe2c0" : "#d8574a" }, [[mix(-15, 12.6, share), 3, mix(60, 12, share) + 1], [x, 2, z]], 0.24, 3); }
    });

export const gramophone = (): Mould =>
    model("in gramophone", (mould) => {
        const horn: Skin = { kind: "metal", colour: "#d8a53c" };
        mould.box(oak, 0, 0, 0, 32, 30, 3, 1);
        mould.box(oak, 0, 0, 2.6, 28, 26, 10, 1.2);
        mould.box(oak, 0, 0, 12, 31, 29, 2.4, 0.9);
        mould.lathe({ kind: "enamel", colour: "#38333e" }, 0, 1, 14.2, eased([[0, 0], [11.6, 0], [11.6, 1], [0, 1]], 0.4), 34);
        for (const reach of [6, 8, 10]) mould.tube({ kind: "enamel", colour: "#59525f" }, ringOf(reach, 15.3, 30).map(([x, y, z]): Vec => [x, y + 1, z]), 0.2, 3);
        mould.lathe({ kind: "paper", colour: "#ffffff", tint: 1 }, 0, 1, 15.2, eased([[0, 0.3], [3.8, 0]], 0), 20);
        mould.tube(brass, [[14, 0, 7], [19, 0, 7], [19, 0, 2.6]], 0.8, 6);
        mould.ball(ink, 19, 0, 1.8, 1.4);
        mould.tube(horn, [[8, 4, 17], [10, -6, 18], [6, -15, 20], [0, -14, 30], [0, -9, 35]], (share) => 0.9 + 1.3 * share, 9);
        mould.within(placed(moved(0, -10, 34), spun(-0.86, 0)), () => { mould.weave(40, 9, (side, row) => { mould.wear(horn); const [turn, share] = [(side / 40) * whole, row / 8]; const reach = (2 + 15 * share ** 1.9) * (1 + 0.05 * share * Math.cos(turn * 10)); mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, share * 22, Math.cos(turn) * -0.7, Math.sin(turn) * -0.7, 0.7); }, true); });
    });

export const radio = (variant: 0 | 2): Mould =>
    model(`in radio${variant}`, (mould) => {
        const shell: Skin = { kind: variant === 0 ? "wood" : "enamel", colour: "#ffffff", tint: 1 };
        const dial = (x: number, up: number, reach: number) => facade(mould, x, 8, up, () => mould.lathe({ kind: "enamel", colour: "#f1e2bd" }, 0, 0, 0, eased([[0, 0], [reach, 0], [reach * 0.8, 1.6], [0, 1.9]], [0, 0.4, 0.5, 0]), 18));
        if (variant === 0) {
            facade(mould, 0, 0, 0, () => mould.slab(shell, [archway(30, 34)], 0, 15, 1.6));
            facade(mould, 0, 7.4, 13, () => mould.slab({ kind: "cloth", colour: "#d8c08e" }, [archway(20, 17)], 0, 8, 0.6));
            for (const x of [-5, 0, 5]) mould.box({ ...shell, along: 2 }, x, 15.6, 13, 1.6, 1.4, x ? 14 : 17, 0.6);
            facade(mould, 0, 14.6, 7.4, () => mould.slab({ kind: "glow", colour: "#ffd98a", glow: 0.3 }, [softly([[-7, 2.4], [7, 2.4], [7, -2.4], [-7, -2.4]], 1.4)], 0, 1, 0.3));
            for (const x of [-10.6, 10.6]) mould.within(moved(0, 6.8, 0), () => dial(x, 7, 2.2));
        } else {
            mould.box(shell, 0, 0, 0, 48, 14, 24, 3);
            for (const side of [-1, 1]) membrane(mould, side * 15, 10, 8, 7.4);
            mould.box(black, 0, 6.6, 3, 13, 2, 9, 0.8);
            for (const x of [-3, 3]) facade(mould, x, 7.8, 7.6, () => mould.tube({ kind: "enamel", colour: "#f1e2bd" }, ringOf(1.4, 0, 12), 0.5, 4));
            for (let key = 0; key < 5; key++) mould.box({ kind: "enamel", colour: key ? "#f1e2bd" : "#e2574a" }, key * 2.8 - 5.6, 6.6, 14, 2.2, 2, 2, 0.6);
            facade(mould, 0, 7, 20, () => mould.slab({ kind: "glow", colour: "#ffd98a", glow: 0.25 }, [softly([[-20, 1.6], [20, 1.6], [20, -1.6], [-20, -1.6]], 1)], 0, 0.7, 0.2));
            mould.tube(black, [[-18, 0, 23], [-17, 0, 31], [17, 0, 31], [18, 0, 23]], 1.4, 7);
        }
    });
export const television = (): Mould =>
    model("in television", (mould) => {
        const screen = (y: number, up: number, wide: number, high: number, x = 0) => mould.within(moved(x, y, up), () => mould.sheet({ kind: "glow", colour: "#8fcbe0", glow: 0.3 }, 13, 11, (across, down) => { const [side, rise] = [across * 2 - 1, down * 2 - 1]; const squeeze = 1 - 0.06 * (side * side + rise * rise); return [side * (wide / 2) * squeeze, 1.8 * (1 - 0.5 * (side * side + rise * rise)), -rise * (high / 2) * squeeze]; }));
        for (const side of [-1, 1]) mould.tube({ kind: "wood", colour: "#7a5636" }, [[side * 13, 0, 9], [side * 18, 0, 0.6]], 1.4, 7); mould.box({ kind: "wood", colour: "#ffffff", tint: 1 }, 0, 0, 8, 46, 24, 32, 3); mould.box({ kind: "enamel", colour: "#e9dcc4" }, -6, 11.6, 11, 30, 1.6, 26, 2); screen(12.4, 24, 26, 22, -6); mould.box({ kind: "cloth", colour: "#d8c08e" }, 16, 11.8, 11, 9, 1.4, 11, 0.6); for (const up of [28, 34]) facade(mould, 16, 12, up, () => mould.lathe(brass, 0, 0, 0, eased([[0, 0], [2.4, 0], [2, 1.8], [0, 2]], [0, 0.4, 0.5, 0]), 14)); for (const side of [-1, 1]) { mould.tube(steel, [[0, 0, 39], [side * 13, 0, 60]], 0.55, 5); mould.ball(steel, side * 13, 0, 60, 1.2); }
    });
export const decks = (): Mould =>
    model("in decks", (mould) => {
        const shell: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        mould.box(shell, 0, 0, 0, 104, 30, 34, 2);
        for (let light = 0; light < 9; light++) mould.box({ kind: "glow", colour: of(["#ff6fae", "#6fd0ff", "#ffd45a"], light), glow: 0.34 }, light * 11 - 44, 15, 6, 6, 1, 22, 0.5);
        mould.box(black, 0, 0, 33, 108, 34, 3.4, 1.2);
        for (const side of [-1, 1]) {
            mould.lathe(steel, side * 34, 1, 36, eased([[0, 0], [14, 0], [13.6, 1.6], [0, 1.6]], [0, 0.4, 0.6, 0]), 36);
            mould.lathe({ kind: "enamel", colour: "#33303a" }, side * 34, 1, 37.4, eased([[0, 0], [12.6, 0], [12.6, 0.7], [0, 0.7]], 0.3), 36);
            for (const reach of [6.4, 8.6, 10.8]) mould.tube({ kind: "enamel", colour: "#5a5563" }, ringOf(reach, 38.1, 30).map(([x, y, z]): Vec => [x + side * 34, y + 1, z]), 0.2, 3);
            mould.lathe({ kind: "paper", colour: "#ffffff", tint: 2 }, side * 34, 1, 38, eased([[0, 0.4], [4.2, 0]], 0), 20);
            mould.tube(steel, [[side * 34 + 15, -11, 39], [side * 34 + 14, 2, 40], [side * 34 + 8, 7, 39]], 0.7, 6);
        }
        mould.box(steel, 0, 0, 36, 30, 30, 1.6, 0.7);
        for (let knobAt = 0; knobAt < 12; knobAt++) mould.lathe({ kind: "enamel", colour: of(["#f1e2bd", "#e2574a", "#6fd0ff"], Math.floor(knobAt / 4)) }, (knobAt % 4) * 6 - 9, Math.floor(knobAt / 4) * 5 - 11, 37.4, eased([[0, 0], [1.5, 0], [1.3, 1.6], [0, 1.8]], 0.4), 12);
        for (let slide = 0; slide < 4; slide++) { mould.box(black, slide * 6 - 9, 9, 37.4, 1, 9, 0.4, 0.2); mould.box({ kind: "enamel", colour: "#f1e2bd" }, slide * 6 - 9, 7 + (slide % 3) * 2, 37.6, 3, 1.8, 1.4, 0.5); }
    });

export const globe = (): Mould =>
    model("in globe", (mould) => {
        mould.lathe(oak, 0, 0, 0, eased([[0, 0], [9, 0], [8, 2], [2, 4], [1.8, 8], [0, 8]], [0, 0.8, 1.4, 1.4, 0.4, 0]), 26);
        mould.tube(brass, Array.from({ length: 21 }, (_, step): Vec => { const turn = -1.75 + (step / 20) * Math.PI * 1.06; return [Math.cos(turn) * 14.4, 0, 22 + Math.sin(turn) * 14.4]; }), 1, 7);
        mould.within(placed(moved(0, 0, 22), spun(-0.4, 1)), () => {
            mould.ball({ kind: "enamel", colour: "#4f97bd" }, 0, 0, 0, 12.4);
            for (const side of [-1, 1]) mould.ball(brass, 0, 0, side * 13, 1.4);
            for (const [turn, up, wide, high, seed, tone] of [[1.9, 0.5, 0.52, 0.34, 1, "#7fae5a"], [1.7, -0.36, 0.3, 0.42, 4, "#8dba62"], [0.5, 0.46, 0.62, 0.36, 7, "#c9b062"], [0.86, -0.1, 0.34, 0.5, 9, "#d8a857"], [-0.7, 0.4, 0.8, 0.4, 12, "#7fae5a"], [-1.3, -0.46, 0.3, 0.2, 15, "#d8a857"], [3.6, 0.3, 0.5, 0.4, 18, "#8dba62"], [0, 1.32, 1.2, 0.16, 21, "#eef2ea"]] as const)
                mould.sheet({ kind: "clay", colour: tone }, 17, 5, (across, down) => { const swing = across * whole; const reach = down * (0.8 + 0.4 * lumps(Math.cos(swing) * 1.6 + seed, Math.sin(swing) * 1.6, 1.2)); const [long, lat] = [turn + Math.cos(swing) * wide * reach, up + Math.sin(swing) * high * reach]; const far = 12.75 - 0.3 * down ** 4; return [Math.cos(long) * Math.cos(lat) * far, Math.sin(long) * Math.cos(lat) * far, Math.sin(lat) * far]; });
        });
    });
export const suitcase = (variant: 0 | 1 | 2): Mould =>
    model(`in suitcase${variant}`, (mould) => {
        const hide: Skin = { kind: "felt", colour: "#ffffff", tint: 1 };
        const strap: Skin = { kind: "felt", colour: "#6b442a" };
        const [wide, deep, high] = ([[36, 12, 24], [28, 13, 18], [44, 24, 22]] as const)[variant];
        mould.box(hide, 0, 0, 0, wide, deep, high, 2.6);
        mould.box({ ...hide, colour: "#c9c9c9" }, 0, 0, high * 0.62, wide + 0.6, deep + 0.6, 1.2, 0.5);
        for (const side of [-1, 1]) { mould.box(strap, side * wide * 0.28, 0, -0.1, 3, deep + 1, high + 0.6, 0.9); mould.box(brass, side * wide * 0.28, deep / 2 + 0.6, high * 0.56, 4.4, 1, 4, 0.5); for (const up of [-0.3, high - 4.7]) mould.box(strap, side * (wide / 2 - 2), 0, up, 5, deep + 0.8, 5, 1.8); }
        mould.tube(strap, [[-5.4, 0, high], [-4.6, 0, high + 3.6], [4.6, 0, high + 3.6], [5.4, 0, high]], 1.1, 7);
        for (const [x, up, tone, turn] of [[-1, 6, "#f0c24b", 0.3], [3, 12, "#7fb6c9", -0.2]] as const) if (variant !== 1) facade(mould, x, deep / 2, up, () => mould.within(spun(turn), () => mould.slab({ kind: "paper", colour: tone }, [softly([[-3.4, 2.2], [3.4, 2.2], [3.4, -2.2], [-3.4, -2.2]], 0.9)], 0, 0.5, 0.2)));
    });
export const present = (variant: number): Mould =>
    model(`in present${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const [wide, deep, high] = ([[22, 22, 18], [30, 20, 9], [16, 16, 25], [24, 24, 13], [14, 14, 11]] as const)[kind];
        const [paper, band]: [Skin, Skin] = [{ kind: "paper", colour: "#ffffff", tint: 1 }, { kind: "enamel", colour: "#ffffff", tint: 2 }];
        if (kind === 3) { mould.lathe(paper, 0, 0, 0, eased([[0, 0], [12, 0], [12, 11], [0, 11]], [0, 0.6, 0.4, 0]), 34); mould.lathe({ ...paper, colour: "#e6e6e6" }, 0, 0, 9, eased([[0, 0], [13, 0], [13, 5], [0, 5]], [0, 0.4, 0.8, 0]), 34); }
        else { mould.box(paper, 0, 0, 0, wide, deep, high - 3, 0.9); mould.box({ ...paper, colour: "#e9e9e9" }, 0, 0, high - 5, wide + 1.8, deep + 1.8, 5, 0.9); if (kind % 2 === 0) for (let dot = 0; dot < 18; dot++) mould.ball(band, ((dot % 6) - 2.5) * (wide / 6.4), deep / 2, 2.4 + Math.floor(dot / 6) * (high / 3.6), 0.9, 0.5, 0.9); }
        for (const [w, d] of [[wide + 2.3, 4], [4, deep + 2.3]]) mould.box(band, 0, 0, -0.05, w, d, high + 0.5, 0.7);
        for (let loop = 0; loop < 6; loop++) mould.within(placed(moved(0, 0, high + 0.4), spun(loop * 1.047 + 0.3), spun(-0.5, 1)), () => mould.sheet(band, 11, 3, (across, down) => { const turn = across * whole; return [4.4 - 4.4 * Math.cos(turn), (down - 0.5) * 3.4, Math.sin(turn) * 1.9 * (across < 0.5 ? 1 : 0.7)]; }));
        mould.ball(band, 0, 0, high + 1.6, 1.8);
    });

export const mirror = (): Mould =>
    model("in mirror", (mould) => {
        const frame: Skin = { kind: "metal", colour: "#ffffff", tint: 1 };
        const glass = (loop: readonly Flat[], wide: number, high: number) => { mould.slab({ kind: "enamel", colour: "#a9cdd6" }, [loop], 0, 1, 0.3); for (const [x, thick] of [[-0.1, 0.12], [0.08, 0.05]]) mould.slab({ kind: "enamel", colour: "#c9e2e6" }, [[[x * wide - wide * thick, -high * 0.24], [x * wide + wide * thick, -high * 0.24], [x * wide + wide * (thick + 0.24), -high * 0.76], [x * wide - wide * (thick - 0.24), -high * 0.76]]], 0.4, 0.8, 0.2); };
        const rim = Array.from({ length: 45 }, (_, step): Vec => [Math.cos((step / 44) * whole) * 15, 2, 24 + Math.sin((step / 44) * whole) * 21]); facade(mould, 0, 0.6, 24, () => glass(Array.from({ length: 40 }, (_, step): Flat => [Math.cos((step / 40) * whole) * 15, Math.sin((step / 40) * whole) * 21]), 0, 0)); mould.tube(frame, rim, 2, 8); for (let bead = 0; bead < 26; bead++) mould.ball(frame, Math.cos((bead / 26) * whole) * 17, 2, 24 + Math.sin((bead / 26) * whole) * 23, 1.5); facade(mould, 0, 1, 46, () => mould.slab(frame, [softly([[-7, 1], [-4, -5], [0, -9], [4, -5], [7, 1]], [1, 2, 2, 2, 1])], 0, 2.4, 0.8));
    });
export const umbrella = (variant: 1 | 2): Mould =>
    model(`in umbrella${variant}`, (mould) => {
        const silk = (panel: number): Skin => ({ kind: "cloth", colour: variant === 1 && panel % 2 ? "#ffffff" : panel % 2 ? "#e9e9e9" : "#ffffff", tint: variant === 1 && panel % 2 ? 2 : 1 });
        const crook = (from: number) => mould.tube({ kind: "wood", colour: "#7a4a2c" }, [[0, 0, from + 9], [0, 0, from + 3], [1, 0, from + 0.6], [3.4, 0, from], [5.6, 0, from + 1.4], [6, 0, from + 3.6]], 1.1, 7);
        if (variant === 2) { mould.lathe(silk(0), 0, 0, 0, eased([[0, 0], [0.9, 0], [2, 6], [3.6, 26], [2, 31], [0, 32]], [0, 0.3, 2, 2, 1, 0]), 12); mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, ringOf(3.6, 22, 16), 0.7, 5); mould.tube(steel, [[0, 0, 30], [0, 0, 40]], 0.7, 6); mould.tube({ kind: "wood", colour: "#7a4a2c" }, [[0, 0, 38], [0, 0, 43], [1.4, 0, 46], [3.8, 0, 46.6], [5.8, 0, 45], [6, 0, 42.6]], 1.1, 7); return; }
        crook(0);
        mould.tube(steel, [[0, 0, 8], [0, 0, 46]], 0.7, 6);
        for (let panel = 0; panel < 8; panel++) mould.within(placed(moved(0, 0, 32), spun(panel * (Math.PI / 4))), () => { mould.sheet(silk(panel), 7, 9, (across, down) => { const [turn, share] = [(across - 0.5) * (Math.PI / 4), down * 1.32]; const sag = 1 - 0.07 * Math.cos((across - 0.5) * Math.PI) * down; const reach = 25 * Math.sin(share) * sag; return [Math.cos(turn) * reach, Math.sin(turn) * reach, 13.4 * Math.cos(share) + 1.4 * Math.abs(across - 0.5) * down]; }); mould.tube(steel, Array.from({ length: 6 }, (_, step): Vec => { const share = (step / 5) * 1.32; return [Math.cos(Math.PI / 8) * 24.4 * Math.sin(share), Math.sin(Math.PI / 8) * 24.4 * Math.sin(share), 13.4 * Math.cos(share) - 0.4]; }), 0.35, 4); });
        mould.lathe(steel, 0, 0, 44.6, eased([[0, 0], [1.2, 0], [0.5, 4], [0, 4.4]], 0.3), 10);
    });

const coat = (mould: Mould, skin: Skin, x: number, y: number, z: number, long: number, turn = 0): void => mould.within(placed(moved(x, y, z), spun(turn)), () => {
    mould.sheet(skin, 41, 13, (across, down) => {
        const [round, fall] = [across * whole, 1 - down];
        const fold = 1 + 0.09 * fall * Math.cos(round * 7 + 0.6);
        const wide = down > 0.94 ? 3 : down > 0.86 ? 8.4 : mix(7.6, 10.4, fall ** 1.6);
        return [Math.cos(round) * wide * fold, Math.sin(round) * wide * 0.5 * fold, -fall * long - (down > 0.94 ? 0 : 1.4)];
    });
    for (const side of [-1, 1]) mould.tube(skin, [[side * 7.6, 0.4, -3.4], [side * 11.4, 1.2, -long * 0.32], [side * 11.6, 2.2, -long * 0.66]], (share) => 3.1 - 0.5 * share, 9);
    mould.tube({ ...skin, colour: skin.tint ? "#d6d6d6" : "#3f5d74" }, ringOf(3.6, -1.4, 14, 0.5, whole + 0.5).map(([atX, atY, up]): Vec => [atX * 1.2, atY * 0.8, up]), 1.3, 7);
    for (let button = 0; button < 3; button++) mould.ball(brass, 0, 5.1 - button * 0.05, -long * (0.3 + button * 0.17), 0.8, 0.5, 0.8);
});
const shawl = (mould: Mould, colour: string, x: number, y: number, z: number): void => {
    for (const [side, long] of [[-1, 25], [1, 19]] as const) mould.sheet({ kind: "cloth", colour }, 7, 12, (across, down) => [x + side * 2.2 + (across - 0.5) * 5 + side * down * 1.4, y + 2.4 * Math.sin(Math.min(1, down * 5) * Math.PI * 0.5) + 0.5 * Math.sin(across * 6 + down * 5), z - down * long]);
};
export const coatStand = (variant: number): Mould =>
    model(`in coat stand${variant % 2}`, (mould) => {
        const [mine, slate]: readonly Skin[] = [{ ...linen }, { kind: "cloth", colour: "#4f6f8a" }];
        const hook = (x: number, y: number, z: number) => { mould.tube(brass, [[x, y, z], [x, y + 3.4, z - 0.6], [x, y + 4.4, z + 2.2]], 0.8, 6); knob(mould, x, y + 4.4, z + 2.8, 1.2); };
        if (variant % 2) {
            mould.box(oak, 0, 1.2, 50, 92, 2.4, 9, 1.1);
            mould.box(oak, 0, 4, 60, 96, 9, 2.4, 1);
            for (let place = 0; place < 5; place++) hook(place * 19 - 38, 2.4, 53);
            coat(mould, mine, -37, 9, 54, 42);
            coat(mould, slate, -14, 9, 54, 38, 0.06);
            shawl(mould, "#e0b04a", 19, 5.6, 56);
            mould.within(placed(moved(38, 8.4, 50), spun(-Math.PI / 2 + 0.25, 0)), () => hatted(mould, "straw", { kind: "felt", colour: "#e6cf9a" }, 1.2));
            mould.within(moved(-24, 4.6, 61), () => hatted(mould, "bowler", { kind: "felt", colour: "#5d4a44" }, 1.2));
            mould.box({ kind: "clay", colour: "#c98a5a" }, 12, 4.6, 62, 20, 9, 8, 1.6);
            return;
        }
        for (let foot = 0; foot < 4; foot++) mould.within(spun(foot * (Math.PI / 2) + 0.785), () => mould.tube(oak, curve([1, 0, 9], [9, 0, 7], [15, 0, 1.2], 8), 1.7, 7));
        mould.lathe(legs, 0, 0, 5, eased([[0, 0], [2.6, 0], [1.9, 8], [2.9, 13], [1.8, 18], [1.8, 52], [2.8, 57], [1.4, 63], [0, 64]], [0, 0.8, 2, 2, 2, 1, 1.4, 1, 0], 3), 14);
        for (let arm = 0; arm < 4; arm++) mould.within(spun(arm * (Math.PI / 2) + 0.785), () => { mould.tube(oak, curve([1, 0, 57], [9, 0, 55], [10.4, 0, 64], 9), 1.2, 7); mould.ball(oak, 10.4, 0, 64.4, 1.7); });
        coat(mould, mine, -9.4, 6.4, 58, 43, 0.5);
        coat(mould, slate, 9.6, 5, 58, 38, -0.5);
        mould.within(placed(moved(-6.6, -5.4, 64), spun(0.3, 1), spun(0.24, 0)), () => hatted(mould, "bowler", { kind: "felt", colour: "#5d4a44" }, 1.2));
        shawl(mould, "#e0b04a", 7.4, -6.4, 64);
        mould.tube(brass, ringOf(8.6, 15, 24), 0.7, 6);
    });
export const boots = (variant: 0 | 1): Mould =>
    model(`in boots${variant}`, (mould) => {
        const skin: Skin = { kind: variant === 1 ? "enamel" : "clay", colour: "#ffffff", tint: 1 };
        for (const side of [-1, 1]) mould.within(placed(moved(side * 6.4, side * 1.4, 0), spun(side * 0.12)), () => {
            const foot = [bone([0, -3, 3.4], [0, 6.4, 2.9], 3.5, 3.3, 2.4), egg(0, 7.8, 2.6, 3.4, 4.2, 2.6)];
            const sole = { skin: { kind: "clay", colour: variant === 1 ? "#4d4a48" : "#5b3d2c" } as const, lumps: [below(1.7)] };
            const high = variant === 1 ? 20 : 17;
            sculpt(mould, skin, 1, [...foot, ...limb([[0, -2.8, 4], [0, -2.8, high]], 3.8, 4.5, 2)], [sole, ...(variant === 1 ? [{ skin: { ...skin, colour: "#d8d8d8" }, lumps: [egg(0, -2.8, high + 3.8, 9, 9, 3.4, 0)] }] : [])]);
            mould.lathe({ kind: "felt", colour: variant === 1 ? "#6d655c" : "#6b4630" }, 0, -2.8, high + (variant === 1 ? 4.2 : 4), eased([[0, 0], [3.1, 0], [2.8, 0.7], [0, 0.5]], 0.2), 16);
            if (variant === 0) {
                mould.box({ kind: "clay", colour: "#5b3d2c" }, 0, -3.4, 0, 5.6, 5, 2.6, 0.8);
                for (const lean of [-1, 1]) mould.tube({ kind: "cloth", colour: "#f1dcae" }, curve([lean * 4.6, -3, high + 1], [lean * 3, 3.4, high - 3], [0, 2.4, 8], 8), 0.5, 5);
            }
        });
    });

type Laid = "boards" | "tiles" | "flags" | "cobbles" | "bricks" | "blocks" | "panels" | "stripes";
interface Laying {
    readonly tones?: readonly string[];
    readonly grout?: string;
    readonly size?: number;
    readonly seed?: number;
}
const flatly = (kind: "wood" | "painted" | "stone", wide: number, deep: number, thick: number, round: number): Mould => model(`in laid ${kind} ${wide.toFixed(1)} ${deep.toFixed(1)} ${thick} ${round}`, (mould) => mould.box({ kind, colour: "#ffffff", tint: 1 }, 0, 0, 0, wide, deep, thick, round));
const cobble = (shape: number): Mould => model(`in cobble${shape}`, (mould) => mould.sheet({ kind: "stone", colour: "#ffffff", tint: 1 }, 13, 5, (across, down) => { const turn = across * whole; const share = 1 - down; const grown = (0.94 + 0.12 * luck(shape * 3 + 1, (across % 1) * 4)) / (Math.abs(Math.cos(turn)) ** 3 + Math.abs(Math.sin(turn)) ** 3) ** (1 / 3); return [Math.cos(turn) * grown * share, Math.sin(turn) * grown * share, 3.4 * Math.sqrt(Math.max(0, 1 - share ** 3)) - 1]; }));
const spread = (toys: Diorama, kind: Laid, frame: Frame, wide: number, deep: number, { tones, grout, size, seed = 1 }: Laying): void => {
    const lay = (mould: Mould, x: number, y: number, tone: string, turn = 0, z = 0) => toys.copy(mould, placed(frame, moved(x, y, z), spun(turn)), tone);
    const bed = (tone: string) => toys.loose.within(frame, () => toys.loose.box({ kind: "clay", colour: grout ?? tone }, wide / 2, deep / 2, -3, wide, deep, 2.6, 0.8));
    const rowed = (stuff: "wood" | "stone", long: number, high: number, gap: number, thick: number, round: number, all: readonly string[]) => {
        const [rows, count] = [Math.max(1, Math.round(deep / high)), Math.max(1, Math.round(wide / long))];
        const [each, tall] = [wide / count, deep / rows];
        for (let row = 0; row < rows; row++) {
            const shift = stuff === "wood" ? 0.2 + 0.6 * luck(seed + 2, row * 1.7) : row % 2 ? 0.5 : 0;
            const cuts = shift ? [0, ...Array.from({ length: count }, (_, place) => (place + shift) * each), wide] : Array.from({ length: count + 1 }, (_, place) => place * each);
            for (let place = 0; place + 1 < cuts.length; place++) {
                const reach = Math.round((cuts[place + 1] - cuts[place]) * 5) / 5;
                if (reach > gap * 2) lay(flatly(stuff, reach - gap, tall - gap, thick, round), (cuts[place] + cuts[place + 1]) / 2, (row + 0.5) * tall, of(all, Math.floor(luck(seed + row * 0.7, place * 1.3) * all.length)));
            }
        }
    };
    const woods = tones ?? ["#b98a5a", "#ae7f4f", "#c39666", "#b48455"];
    const stones = tones ?? ["#b7ada0", "#aba196", "#c2b8aa", "#a59c93"];
    if (kind === "boards") { bed("#6d4c30"); rowed("wood", (size ?? 26) * 7, size ?? 26, 1.2, 2.6, 0.7, woods); }
    else if (kind === "bricks") { bed("#cbb9a2"); rowed("stone", (size ?? 12) * 2.1, size ?? 12, 1.7, 3, 0.8, tones ?? ["#b5654a", "#a95a42", "#c07255", "#ae6049"]); }
    else if (kind === "blocks") { bed("#7f766c"); rowed("stone", (size ?? 40) * 1.9, size ?? 40, 2, 4.4, 1.6, stones); }
    else if (kind === "tiles") {
        bed("#8d8378");
        const [columns, rows] = [Math.max(1, Math.round(wide / (size ?? 40))), Math.max(1, Math.round(deep / (size ?? 40)))];
        const [across, down] = [wide / columns, deep / rows];
        const all = tones ?? ["#d9b48c", "#cfa87e", "#e0bd98"];
        for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) lay(flatly("painted", across - 1.8, down - 1.8, 2.8, 0.9), (column + 0.5) * across, (row + 0.5) * down, of(all, Math.floor(luck(seed + row, column * 1.9) * all.length)));
    } else if (kind === "flags") {
        bed("#7f7a6c");
        const unit = size ?? 30;
        const [columns, rows] = [Math.max(1, Math.round(wide / unit)), Math.max(1, Math.round(deep / unit))];
        const [across, down] = [wide / columns, deep / rows];
        const taken = new Set<number>();
        for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
            if (taken.has(row * columns + column)) continue;
            const lot = luck(seed + row * 1.31, column * 1.77);
            const isFree = (right: number, below: number) => column + right <= columns && row + below <= rows && Array.from({ length: right * below }, (_, place) => (row + Math.floor(place / right)) * columns + column + (place % right)).every((spot) => !taken.has(spot));
            const [right, below] = ([[3, 2], [2, 2], [2, 3], [2, 1], [1, 2], [1, 1]] as const).filter((_, place) => lot > place * 0.17 - 0.04).reverse().concat([[1, 1]] as const).find(([a, b]) => isFree(a, b)) ?? [1, 1];
            for (let place = 0; place < right * below; place++) taken.add((row + Math.floor(place / right)) * columns + column + (place % right));
            lay(flatly("stone", across * right - 2.4, down * below - 2.4, 3.4, 1.5), (column + right / 2) * across, (row + below / 2) * down, of(stones, Math.floor(luck(seed + 5 + row, column * 2.1) * stones.length)), 0, (luck(seed + 7, row * 3 + column) - 0.5) * 0.8);
        }
    } else if (kind === "cobbles") {
        bed("#6f695f");
        const unit = size ?? 19;
        const [columns, rows] = [Math.max(1, Math.round(wide / unit)), Math.max(1, Math.round(deep / (unit * 0.86)))];
        const [across, down] = [wide / columns, deep / rows];
        for (let row = 0; row < rows; row++) for (let column = 0; column < columns + (row % 2 ? 1 : 0); column++) {
            const lot = luck(seed + row * 1.9, column * 2.7);
            const isCut = row % 2 && (!column || column === columns);
            const x = row % 2 ? (isCut ? (column ? wide - across * 0.25 : across * 0.25) : column * across) : (column + 0.5) * across;
            toys.copy(cobble(Math.floor(lot * 4)), placed(frame, moved(x, (row + 0.5) * down, 0), spun(isCut ? 0 : (lot - 0.5) * 0.5), sized(across * (isCut ? 0.3 : 0.54 + 0.06 * lot), down * 0.6, 1)), of(stones, Math.floor(luck(seed + 3 + row, column * 1.4) * stones.length)));
        }
    } else if (kind === "panels") {
        const [ground, deepTone] = [tones?.[0] ?? "#5f7f6a", tones?.[1] ?? "#55735f"];
        toys.loose.within(frame, () => {
            const count = Math.max(1, Math.round(wide / (size ?? 64)));
            const each = wide / count;
            toys.loose.box({ kind: "painted", colour: ground }, wide / 2, deep / 2, -3, wide, deep, 3, 0.8);
            for (let place = 0; place < count; place++) { const x = (place + 0.5) * each; toys.loose.box({ kind: "painted", colour: ground }, x, deep / 2 + 2, 0, each - 9, deep - 20, 2.6, 1.1); toys.loose.box({ kind: "painted", colour: deepTone }, x, deep / 2 + 2, 1.8, each - 17, deep - 28, 1.4, 0.6); toys.loose.box({ kind: "painted", colour: ground }, x, deep / 2 + 2, 2.6, each - 27, deep - 38, 1.8, 0.8); }
            toys.loose.box({ kind: "painted", colour: ground }, wide / 2, 3, 0, wide, 6, 6, 1.8);
            toys.loose.box({ kind: "painted", colour: ground }, wide / 2, deep - 4, 0, wide, 8, 4.6, 1.6);
        });
    } else {
        const all = tones ?? ["#d9c3a0", "#cfb68f"];
        const count = Math.max(1, Math.round(wide / (size ?? 22)));
        toys.loose.within(frame, () => { for (let place = 0; place < count; place++) toys.loose.box({ kind: "paper", colour: of(all, place) }, (place + 0.5) * (wide / count), deep / 2, -3, wide / count + 0.6, deep, 3 + (place % 2) * 0.16, 0.2); });
    }
};
export const paving = (toys: Diorama, kind: Laid, [left, top, right, bottom]: Rect, laying: Laying & { readonly z?: number } = {}): void => spread(toys, kind, moved(left, top, laying.z ?? 0), right - left, bottom - top, laying);
export const panelling = (toys: Diorama, kind: Laid, left: number, right: number, y: number, low: number, high: number, laying: Laying = {}): void => spread(toys, kind, placed(moved(left, y, high), spun(-Math.PI / 2, 0)), right - left, high - low, laying);
