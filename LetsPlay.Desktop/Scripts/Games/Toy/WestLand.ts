import { sides } from "./Clay.ts";
import { toned } from "./Front.ts";
import { model, roofed } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { awning, ringOf, sash, softly } from "./Outdoors.ts";
import { archway, brass, facade, ink, iron, luck, whole } from "./Props.ts";

const cream: Skin = { kind: "painted", colour: "#dfcba2" };
const beam: Skin = { kind: "wood", colour: "#7a543a" };
const upright: Skin = { ...beam, along: 2 };
const gilt: Skin = { kind: "enamel", colour: "#eeb845" };
const dusk: Skin = { kind: "glass", colour: "#4b5670" };
const lit = (glow: number): Skin => ({ kind: "glow", colour: "#ffba38", glow: glow * 0.42 });

const bowl: Flat[] = Array.from({ length: 13 }, (_, step) => [0.5 + 0.48 * Math.sin((step / 12) * whole), 0.5 - 0.5 * Math.cos((step / 12) * whole)]);
const strokes: Record<string, readonly (readonly Flat[])[]> = {
    A: [[[0, 1], [0.5, 0]], [[0.5, 0], [1, 1]], [[0.2, 0.66], [0.8, 0.66]]],
    B: [[[0.05, 0.5], [0.66, 0.5], [0.95, 0.75], [0.66, 1], [0.05, 1], [0.05, 0], [0.6, 0], [0.86, 0.25], [0.6, 0.5]]],
    E: [[[0.92, 0], [0.05, 0], [0.05, 1], [0.92, 1]], [[0.05, 0.5], [0.74, 0.5]]],
    F: [[[0.92, 0], [0.05, 0], [0.05, 1]], [[0.05, 0.48], [0.74, 0.48]]],
    H: [[[0.05, 0], [0.05, 1]], [[0.95, 0], [0.95, 1]], [[0.05, 0.5], [0.95, 0.5]]],
    I: [[[0.5, 0], [0.5, 1]]],
    K: [[[0.05, 0], [0.05, 1]], [[0.92, 0], [0.05, 0.6]], [[0.36, 0.4], [0.95, 1]]],
    L: [[[0.1, 0], [0.1, 1], [0.92, 1]]],
    N: [[[0.05, 1], [0.05, 0]], [[0.05, 0], [0.95, 1]], [[0.95, 1], [0.95, 0]]],
    O: [bowl],
    R: [[[0.05, 1], [0.05, 0], [0.64, 0], [0.92, 0.26], [0.64, 0.52], [0.05, 0.52]], [[0.5, 0.52], [0.95, 1]]],
    S: [[[0.93, 0.16], [0.7, 0], [0.3, 0], [0.06, 0.2], [0.24, 0.44], [0.78, 0.56], [0.95, 0.8], [0.7, 1], [0.3, 1], [0.05, 0.84]]],
    T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
    C: [[[0.94, 0.2], [0.72, 0.02], [0.32, 0.02], [0.06, 0.26], [0.06, 0.74], [0.32, 0.98], [0.72, 0.98], [0.94, 0.8]]],
    D: [[[0.05, 0], [0.05, 1], [0.58, 1], [0.95, 0.72], [0.95, 0.28], [0.58, 0], [0.05, 0]]],
    G: [[[0.93, 0.2], [0.72, 0.02], [0.32, 0.02], [0.06, 0.26], [0.06, 0.74], [0.32, 0.98], [0.74, 0.98], [0.95, 0.8], [0.95, 0.56], [0.6, 0.56]]],
    J: [[[0.8, 0], [0.8, 0.74], [0.6, 0.98], [0.3, 0.98], [0.1, 0.78]]],
    M: [[[0, 1], [0.08, 0], [0.5, 0.62], [0.92, 0], [1, 1]]],
    P: [[[0.05, 1], [0.05, 0], [0.64, 0], [0.92, 0.27], [0.64, 0.54], [0.05, 0.54]]],
    Q: [bowl, [[0.6, 0.7], [0.98, 1.06]]],
    U: [[[0.05, 0], [0.05, 0.7], [0.3, 0.98], [0.7, 0.98], [0.95, 0.7], [0.95, 0]]],
    V: [[[0, 0], [0.5, 1], [1, 0]]],
    W: [[[-0.06, 0], [0.2, 1], [0.5, 0.34], [0.8, 1], [1.06, 0]]],
    X: [[[0.04, 0], [0.96, 1]], [[0.96, 0], [0.04, 1]]],
    Y: [[[0.02, 0], [0.5, 0.5], [0.98, 0]], [[0.5, 0.5], [0.5, 1]]],
    Z: [[[0.06, 0], [0.94, 0], [0.06, 1], [0.94, 1]]],
};
const bent = (line: readonly Vec[]): Vec[] =>
    line.flatMap((spot, place): Vec[] => {
        const [before, after] = [line[place - 1], line[place + 1]];
        if (!before || !after) return [spot];
        const [[x, y, z], backX, backY, onX, onY] = [spot, before[0] - spot[0], before[1] - spot[1], after[0] - spot[0], after[1] - spot[1]];
        const [back, on] = [Math.hypot(backX, backY), Math.hypot(onX, onY)];
        if ((backX * onX + backY * onY) / (back * on) > -0.26) return [spot];
        const cut = Math.min(back, on) * 0.48;
        return [0, 0.25, 0.5, 0.75, 1].map((share): Vec => {
            const [into, out] = [(cut / back) * (1 - share) ** 2, (cut / on) * share ** 2];
            return [x + backX * into + onX * out, y + backY * into + onY * out, z];
        });
    });
export const lettered = (mould: Mould, skin: Skin, word: string, x: number, y: number, high: number, thick = high * 0.1): void =>
    [...word].forEach((letter, place) => strokes[letter]?.forEach((line) => mould.tube(skin, bent(line.map(([across, down]): Vec => [x + (place - (word.length - 1) / 2) * high * 0.98 + (across - 0.5) * high * 0.64, y + (down - 0.5) * high, 0])), thick, 7)));

const clad = (mould: Mould, colour: string, wide: number, low: number, high: number, seed: number, each = 7, kind: Kind = "painted"): void => {
    const rows = Math.round((high - low) / each);
    const tall = (high - low) / rows;
    for (let row = 0; row < rows; row++) {
        const cut = (0.2 + 0.6 * luck(seed, row)) * wide;
        for (const [from, to] of row % 3 === 1 ? [[0, cut], [cut, wide]] : [[0, wide]]) mould.box({ kind, colour: toned(colour, luck(seed + 1, row + from) > 0.5 ? "#f6e3bd" : "#3a2430", 0.2 * luck(seed + 2, row + to)) }, (from + to - wide) / 2, 0, low + row * tall, to - from - 0.5, 2.6, tall - 0.5, 0.9);
    }
};
const onSides = (mould: Mould, wide: number, deep: number, shape: (side: 1 | -1) => void): void => {
    for (const side of sides) mould.within(placed(moved((side * wide) / 2, -deep / 2), spun((-side * Math.PI) / 2)), () => shape(side));
};
const hall = (mould: Mould, colour: string, wide: number, deep: number, high: number, seed: number, each = 7, kind: Kind = "painted"): void => {
    mould.box({ kind: "painted", colour: toned(colour, "#2a1a20", 0.6) }, 0, -deep / 2 - 0.6, -2, wide - 1, deep, high + 2, 0.6);
    clad(mould, colour, wide, 0, high, seed, each, kind);
    onSides(mould, wide, deep, (side) => clad(mould, colour, deep, 0, high, seed + 5 + side, each, kind));
};
const quoin = (mould: Mould, wide: number, high: number): void => {
    for (const side of sides) mould.box(cream, (side * wide) / 2, 0, -1, 4.6, 4.6, high + 1, 1);
};
const deck = (mould: Mould, wide: number, deep: number, z: number, thick: number, seed: number): void => {
    const count = Math.round(wide / 7.4);
    mould.box(beam, 0, deep / 2 - 0.6, z - thick, wide - 3, deep - 2, thick - 1.4, 1);
    for (let board = 0; board < count; board++) mould.box({ kind: "wood", colour: ["#a87a4e", "#b88b5b", "#976a43"][Math.floor(2.99 * luck(seed, board))], along: 1 }, ((board + 0.5) / count - 0.5) * wide, deep / 2 + 1.6 * luck(seed, board + 40), z - 2.4, wide / count - 0.6, deep, 2.4, 0.7);
};
const cornice = (mould: Mould, x: number, z: number, wide: number, skin = cream, out = 6): void => {
    mould.box(skin, x, 1.6, z - 1, wide + 3, out, 4, 1);
    mould.box(skin, x, 2.6, z + 2.6, wide + 7, out + 4, 2.6, 1);
    const count = Math.max(2, Math.round(wide / 11));
    for (let bracket = 0; bracket < count; bracket++) mould.box(skin, x + ((bracket + 0.5) / count - 0.5) * wide, 2.6, z - 6, 2.6, 4.6, 6, 0.9);
};
const turned = (mould: Mould, x: number, y: number, z: number, high: number, skin = cream, reach = 2.3): void => mould.lathe({ ...skin, along: 2 }, x, y, z, eased([[0, 0], [reach * 1.3, 0], [reach * 1.3, high * 0.16], [reach * 0.8, high * 0.2], [reach, high * 0.5], [reach * 0.72, high * 0.82], [reach * 1.3, high * 0.88], [reach * 1.3, high], [0, high]], 0.6), 12);
const hurricane = (mould: Mould, x: number, y: number, z: number, size = 1): void => mould.within(placed(moved(x, y, z), sized(size)), () => {
    const black: Skin = { kind: "enamel", colour: "#38333a" };
    mould.tube(black, ringOf(2.4, 0, 12).map(([out, up]): Vec => [out, 0, 11.6 + up]), 0.4, 5);
    mould.lathe(black, 0, 0, 6.6, eased([[0, 0], [3.6, 0], [1.6, 2.6], [0, 3]], 0.4), 12);
    mould.lathe({ kind: "glow", colour: "#ffb23e", glow: 0.85 }, 0, 0, 0, eased([[0, 0], [2, 0], [2.8, 3], [2.1, 6.8], [0, 6.8]], 0.7), 12);
    mould.lathe(black, 0, 0, -1.6, eased([[0, 0], [3, 0], [3, 1.8], [0, 1.8]], 0.5), 12);
});
const starred = (mould: Mould, reach: number): void => {
    mould.slab(brass, [Array.from({ length: 10 }, (_, tip): Flat => { const [turn, far] = [(tip / 10) * whole, tip % 2 ? reach * 0.47 : reach]; return [Math.sin(turn) * far, -Math.cos(turn) * far]; })], 0, reach * 0.26, reach * 0.12);
    for (let tip = 0; tip < 5; tip++) mould.ball(brass, Math.sin((tip / 5) * whole) * reach, -Math.cos((tip / 5) * whole) * reach, reach * 0.14, reach * 0.15);
};
const guest = (mould: Mould, x: number, z: number, size: number): void => facade(mould, x, 2.6, z, () => mould.within(sized(size, 1, 1), () => mould.slab({ kind: "clay", colour: "#9a4d1f" }, [softly([[-9, 0], [-8, -8], [-3, -10], [-3.4, -13], [-4, -17], [-7.6, -17.4], [-7.4, -19], [-3.6, -19], [-3, -23], [3, -23], [3.6, -19], [7.4, -19], [7.6, -17.4], [4, -17], [3.4, -13], [3, -10], [8, -8], [9, 0]], 1)], 0, 0.5, 0.2)));
const closed = (loop: readonly Flat[], z: number): Vec[] => [...loop, loop[0]].map(([x, y]): Vec => [x, y, z]);

export const westSaloon = (): Mould =>
    model("west saloon", (mould) => {
        const [red, teal]: [string, Skin] = ["#984636", { kind: "painted", colour: "#2c5f5d" }];
        hall(mould, red, 156, 96, 124, 1);
        mould.within(moved(0, -50), () => roofed(mould, 148, 88, 120, 24, { kind: "painted", colour: "#64505a" }));
        clad(mould, red, 156, 124, 145, 7);
        clad(mould, red, 100, 145, 165, 9);
        quoin(mould, 156, 144);
        for (const side of sides) {
            cornice(mould, side * 65, 145, 27);
            mould.box(cream, side * 50, 0.4, 145, 4, 4, 21, 1);
            mould.lathe(gilt, side * 76, 2, 150, eased([[0, 0], [2.4, 0], [1.2, 2.4], [3.4, 6], [0, 12]], [0, 0.6, 0.8, 2, 0]), 14);
        }
        cornice(mould, 0, 165, 100);
        facade(mould, 0, 3, 135, () => {
            const board = softly([[-56, -14], [56, -14], [63, 0], [56, 14], [-56, 14], [-63, 0]], 4);
            mould.slab(teal, [board], 0, 3, 1);
            mould.tube(gilt, closed(board.map(([x, y]): Flat => [x * 0.955, y * 0.86]), 3), 0.8, 6);
            mould.within(moved(0, 0, 3.4), () => lettered(mould, gilt, "SALOON", 0, 0, 15.6, 1.9));
        });
        mould.lathe(gilt, 0, 2, 170, eased([[0, 0], [3, 0], [1.6, 3], [4.6, 8], [0, 17]], [0, 0.6, 1, 3, 0]), 16);

        deck(mould, 164, 38, 8, 9, 3);
        deck(mould, 164, 38, 61, 6, 5);
        for (const step of [0, 1]) mould.box({ ...beam, colour: "#94683f" }, 0, 41 + step * 5, -1, 46, 7, 6 - step * 3, 1);
        for (const [at, x] of [-79, -28, 28, 79].entries()) {
            turned(mould, x, 34, 8, 47);
            for (const way of sides) if (at + way > -1 && at + way < 4) mould.tube(cream, [[x, 34, 44], [x + way * 3.4, 34, 50], [x + way * 10, 34, 54]], 1.1, 6);
            mould.box(cream, x, 34, 61, 4.6, 4.6, 18, 1);
            mould.ball(cream, x, 34, 81, 2.8);
        }
        for (const [z, thick] of [[64.6, 0.9], [75.6, 1.5]]) mould.tube(cream, [[-79, 34, z], [79, 34, z]], thick, 7);
        for (let bar = 0; bar < 31; bar++) mould.lathe(cream, bar * 5.06 - 75.9, 34, 64.6, eased([[0, 0], [0.8, 0], [1.3, 4], [0.7, 8], [0.9, 11], [0, 11]], 0.6), 7);
        for (const y of [34, 12]) for (const side of sides) for (const z of [64.6, 75.6]) if (y < 20) mould.tube(cream, [[side * 79, 2, z], [side * 79, 34, z]], z > 70 ? 1.5 : 0.9, 7);

        mould.box(cream, 0, 1.2, 8, 40, 3.4, 48, 1);
        mould.box(lit(0.34), 0, 2, 8, 32, 2.6, 44, 0.8);
        mould.box({ kind: "painted", colour: "#8a4a2c" }, 0, 2.8, 8, 32, 2, 14, 0.6);
        for (let glass = 0; glass < 5; glass++) mould.box({ kind: "enamel", colour: ["#4e7a56", "#a3532e", "#d8b25a"][glass % 3] }, glass * 5 - 10, 3.4, 40, 2.2, 1.4, 5 + 2 * luck(glass, 3), 0.6);
        mould.box({ kind: "painted", colour: "#8a4a2c" }, 0, 3.4, 38.6, 30, 1.6, 1.6, 0.4);
        for (const side of sides) {
            sash(mould, lit(0.44), side * 49, 1.4, 17, 37, 32, cream, 2);
            for (const way of sides) facade(mould, side * 49 + way * 18.5, 3, 49, () => mould.slab({ kind: "cloth", colour: "#a2352d" }, [[[0, 0], [-way * 13, 0], [-way * 9, 7], [-way * 3.4, 15], [-way * 1.6, 24], [0, 26]]], 0, 1.4, 0.6));
            mould.box(teal, side * 49, 1.6, 8.4, 39, 2.6, 6.4, 0.8);
            sash(mould, lit(side < 0 ? 0.44 : 0.3), side * 48, 1.4, 74, 25, 34, cream, 2);
            for (const way of sides) {
                mould.box(teal, side * 48 + way * 19, 2.2, 73, 9.6, 2.2, 36, 0.8);
                for (let slat = 0; slat < 7; slat++) mould.box({ ...teal, colour: "#3b7a76" }, side * 48 + way * 19, 3.3, 76 + slat * 4.5, 7, 1.2, 2.6, 0.5);
            }
            hurricane(mould, side * 24, 30, 38, 1.15);
        }
        for (const [x, z, size] of [[-56, 17, 1], [-40, 17, 0.86], [44, 17, 1.04]]) guest(mould, x, z, size);
        mould.box(cream, 0, 1.2, 61, 30, 3, 46, 1);
        for (const side of sides) {
            mould.box(teal, side * 6.6, 2, 62, 12.4, 2.6, 42, 0.8);
            mould.box(lit(0.4), side * 6.6, 3, 80, 8, 1.6, 20, 0.6);
        }
        onSides(mould, 156, 96, () => {
            for (const z of [18, 78]) for (const x of [-24, 22]) sash(mould, z > 50 && x > 0 ? dusk : lit(0.36), x, 1.4, z, 20, 30, cream, 2);
        });
    });

export const westSheriff = (): Mould =>
    model("west sheriff", (mould) => {
        const blue = "#66808f";
        hall(mould, blue, 106, 78, 62, 11);
        mould.within(moved(0, -42), () => roofed(mould, 100, 70, 58, 20, { kind: "painted", colour: "#6b4f4c" }));
        clad(mould, blue, 106, 62, 84, 13);
        clad(mould, blue, 54, 84, 101, 14);
        quoin(mould, 106, 83);
        for (const side of sides) {
            cornice(mould, side * 41, 84, 23);
            mould.box(cream, side * 27, 0.4, 84, 4, 4, 18, 1);
        }
        cornice(mould, 0, 101, 54);
        facade(mould, 0, 2, 91, () => starred(mould, 8.6));
        facade(mould, 0, 2, 73, () => {
            mould.box({ kind: "painted", colour: "#33454f" }, 0, 0, 0, 82, 15, 2, 0.8);
            mould.within(moved(0, 0, 2.4), () => lettered(mould, cream, "SHERIFF", 0, 0, 9.6, 1.2));
        });
        deck(mould, 110, 32, 7, 8, 15);
        for (let board = 0; board < 15; board++) mould.within(placed(moved((board - 7) * 7.6, 0, 61), spun(-0.3, 0)), () => mould.box({ kind: "wood", colour: ["#8d6446", "#9f7553", "#7d573d"][Math.floor(2.99 * luck(16, board))], along: 1 }, 0, 17 + luck(17, board), 0, 7.2, 36, 2, 0.8));
        for (const x of [-51, 10, 51]) turned(mould, x, 28, 7, 45, upright, 2.2);
        mould.tube(beam, [[-55, 28, 51.4], [55, 28, 51.4]], 1.8, 8);
        mould.box(cream, -18, 1, 7, 25, 3, 46, 1);
        mould.box({ kind: "painted", colour: "#7b4a35" }, -18, 1.8, 7, 20, 2.8, 42, 0.8);
        mould.box(lit(0.42), -18, 2.8, 28, 13, 1.6, 15, 0.8);
        mould.ball(brass, -11, 4, 26, 1.3);
        sash(mould, lit(0.42), 28, 1.4, 18, 31, 25, cream, 1);
        for (let bar = 0; bar < 6; bar++) mould.tube(iron, [[28 + (bar - 2.5) * 5.2, 3.6, 16], [28 + (bar - 2.5) * 5.2, 3.6, 45]], 0.9, 6);
        for (const [x, z, lean] of [[-41, 30, 0.08], [-38, 14, -0.12]]) facade(mould, x, 1.6, z, () => mould.within(spun(lean), () => {
            mould.box({ kind: "paper", colour: "#e3cf9f" }, 0, 0, 0, 11, 14, 0.8, 0.3);
            mould.lathe({ kind: "clay", colour: "#6d4b38" }, 0, 0.4, 0.8, eased([[0, 0], [2.7, 0], [0, 0.8]], 0.3), 12);
            mould.box(ink, 0, -2.2, 0.8, 7.4, 1.2, 0.9, 0.3);
            mould.box(ink, 0, -5.4, 0.8, 8.6, 1.1, 0.4, 0.2);
            mould.box(ink, 0, 5, 0.8, 6.4, 1, 0.4, 0.2);
        }));
        hurricane(mould, -36, 25, 37);
        onSides(mould, 106, 78, () => sash(mould, dusk, 6, 1.4, 20, 20, 22, cream, 2));
    });

const barberPole = (mould: Mould, x: number, y: number, z: number, high: number): void => {
    mould.lathe({ kind: "enamel", colour: "#e9dfca" }, x, y, z, eased([[0, 0], [3.6, 0], [3.6, high], [0, high]], 0.4), 18);
    for (const [colour, from] of [["#c0392f", 0], ["#33589a", Math.PI]] as const) mould.tube({ kind: "enamel", colour }, Array.from({ length: 41 }, (_, step): Vec => { const turn = from + (step / 40) * whole * (high / 15); return [x + Math.cos(turn) * 2.7, y + Math.sin(turn) * 2.7, z + 1.4 + (step / 40) * (high - 2.8)]; }), 1.5, 6);
    for (const [at, way] of [[z + high, 1], [z, -1]]) {
        mould.ball(gilt, x, y, at + way * 3.4, 4.2);
        mould.lathe(gilt, x, y, at - 1, eased([[0, 0], [4.8, 0], [4.8, 2], [0, 2]], 0.6), 16);
    }
};
export const westBarber = (): Mould =>
    model("west barber", (mould) => {
        const ochre = "#cf9f4c";
        hall(mould, ochre, 80, 66, 112, 21, 6.4);
        const crown: Flat[] = [[-41, 0], [41, 0], [41, -9], ...Array.from({ length: 13 }, (_, step): Flat => [Math.cos((step / 12) * Math.PI) * 29, -11 - Math.sin((step / 12) * Math.PI) * 17]), [-41, -9]];
        facade(mould, 0, -0.6, 111, () => {
            mould.slab({ kind: "painted", colour: ochre }, [crown], -1, 3, 0.8);
            mould.tube(cream, crown.slice(1).map(([x, y]): Vec => [x, y, 2]), 1.9, 7);
            mould.within(moved(0, -13, 2), () => { mould.lathe(cream, 0, 0, 0, eased([[0, 0], [9, 0], [9, 2], [0, 2.6]], 0.8), 24); mould.lathe(ink, 0, 0, 2, eased([[5.6, 0], [7, 0], [7, 0.8], [5.6, 0.8]], 0.3), 24); mould.box(ink, 0, -2, 2.4, 1.2, 5, 0.8, 0.3); mould.box(ink, 1.8, 0, 2.4, 4, 1.2, 0.8, 0.3); });
        });
        quoin(mould, 80, 120);
        cornice(mould, 0, 111, 80);
        cornice(mould, 0, 55, 80, cream, 4);
        for (const side of sides) {
            sash(mould, lit(side > 0 ? 0.44 : 0.36), side * 20, 1.4, 68, 19, 30, cream, 2);
            mould.box(cream, side * 20, 2.4, 100, 24, 4, 2.6, 0.8);
        }
        sash(mould, lit(0.46), -12, 1.4, 15, 42, 28, cream, 1);
        guest(mould, -20, 15, 1);
        awning(mould, -8, 1.6, 51, 60, 21, 11, 8, 2, 1.4);
        mould.box(cream, 26, 1, 6, 21, 3, 42, 1);
        mould.box({ kind: "painted", colour: "#a4392f" }, 26, 1.8, 6, 16.6, 2.8, 38, 0.8);
        mould.box(lit(0.44), 26, 2.8, 23, 11, 1.6, 17, 0.8);
        deck(mould, 86, 28, 6, 7, 22);
        mould.box(iron, 38, 5, 40, 3, 10, 2, 0.6);
        barberPole(mould, 39, 10, 14, 26);
        onSides(mould, 80, 66, () => sash(mould, lit(0.36), 0, 1.4, 68, 19, 28, cream, 2));
    });

export const westBank = (): Mould =>
    model("west bank", (mould) => {
        const brick = "#8f4c3b";
        const stone: Skin = { kind: "stone", colour: "#c9b48f" };
        hall(mould, brick, 112, 84, 92, 31, 5.2, "stone");
        for (const side of sides) for (let block = 0; block < 10; block++) mould.box(stone, side * (56 - (block % 2 ? 4.6 : 3)), 0.6, block * 9.2, block % 2 ? 11 : 7.6, 4, 8.6, 1);
        mould.box(stone, 0, 1.2, 74, 114, 6, 15, 1);
        cornice(mould, 0, 92, 112, stone, 8);
        clad(mould, brick, 112, 97, 108, 33, 5.2, "stone");
        mould.box(stone, 0, 1, 107, 116, 6, 3.6, 1.2);
        facade(mould, 0, 1.6, 108, () => {
            mould.slab(stone, [softly([[-30, 3], [30, 3], [26, -10], [14, -20], [-14, -20], [-26, -10]], [1, 1, 6, 9, 9, 6])], -1, 4, 1);
            mould.lathe(gilt, 0, -8, 2.6, eased([[0, 0], [8, 0], [8, 2], [6, 2.4], [5.4, 1.6], [0, 1.6]], 0.5), 26);
            mould.box(gilt, 0, -8, 4, 2, 7.6, 1.6, 0.6);
        });
        facade(mould, 0, 4.4, 81.5, () => lettered(mould, { kind: "enamel", colour: "#4b3128" }, "BANK", 0, 0, 9.4, 1.25));
        for (const step of [0, 1]) mould.box(stone, 0, 9 - step * 5, step * 3.4 - 1, 58 - step * 7, 26 - step * 9, 4, 1.2);
        for (const side of sides) {
            mould.lathe(stone, side * 17, 9, 6, eased([[0, 0], [5.4, 0], [5.4, 3.4], [3.8, 5], [3.2, 56], [5, 59], [5.6, 62], [0, 62]], [0, 0.8, 0.8, 1, 1, 1, 0.8, 0]), 18);
            facade(mould, side * 37, 1.2, 14, () => {
                mould.slab(stone, [archway(25, 52)], -1, 3, 1);
                mould.slab(lit(0.4), [archway(18, 48)], 0.6, 2.4, 0.6);
                for (const x of [-5, 0, 5]) mould.tube(iron, [[x, -1, 4], [x, -46 + Math.abs(x) * 0.7, 4]], 0.8, 6);
                for (const y of [-14, -30]) mould.tube(iron, [[-9, y, 4], [9, y, 4]], 0.7, 6);
            });
            mould.box(stone, side * 37, 3, 11, 30, 6, 3.4, 1);
        }
        mould.box(stone, 0, 8, 67, 46, 16, 7, 1.4);
        facade(mould, 0, 1.4, 6, () => {
            mould.slab({ kind: "painted", colour: "#2f5a49" }, [archway(24, 56)], 0, 2.4, 0.8);
            mould.slab(lit(0.42), [archway(18, 13).map(([x, y]): Flat => [x, y - 40])], 1.6, 1.8, 0.4);
            mould.box(ink, 0, -19, 2, 1, 37, 0.8, 0.2);
            for (const side of sides) { mould.box({ kind: "painted", colour: "#3f7360" }, side * 6, -18, 1.8, 8, 30, 1.4, 0.7); mould.ball(brass, side * 2.6, -19, 4, 1.3); }
        });
        onSides(mould, 112, 84, () => { for (const x of [-20, 20]) facade(mould, x, 1.2, 14, () => { mould.slab(stone, [archway(22, 48)], -1, 3, 1); mould.slab(dusk, [archway(16, 44)], 0.6, 2.4, 0.6); }); });
    });

const gambrel = (x: number, half: number, high: number, peak: number): number => (Math.abs(x) > half * 0.68 ? high + (peak * 0.62 * (half - Math.abs(x))) / (half * 0.32) : high + peak * (1 - (0.38 * Math.abs(x)) / (half * 0.68)));
export const westStable = (): Mould =>
    model("west stable", (mould) => {
        const [half, deep, high, peak] = [66, 112, 60, 62];
        const wood = (seed: number): Skin => ({ kind: "wood", colour: toned("#8f5638", seed > 0.5 ? "#c98f5c" : "#4a2a24", 0.34 * Math.abs(seed - 0.5) * 2), along: 2 });
        const outline: Flat[] = [-1, -0.68, 0, 0.68, 1].map((share): Flat => [share * half, -gambrel(share * half, half, high, peak)]);
        mould.within(placed(moved(0, 0), spun(-Math.PI / 2, 0)), () => mould.slab({ kind: "wood", colour: "#4d2e26" }, [[[half, 2], [-half, 2], ...outline]], -deep, deep - 1, 1));
        for (let board = 0; board < 18; board++) {
            const x = (board - 8.5) * 7.33;
            const top = gambrel(Math.abs(x) + 3.4, half, high, peak);
            const from = Math.abs(x) < 31 ? 60 : 0;
            mould.box(wood(luck(41, board)), x, 0, from, 6.9, 2.8, top - from, 1);
        }
        onSides(mould, half * 2, deep, () => { for (let board = 0; board < 15; board++) mould.box(wood(luck(43, board)), (board - 7) * 7.4, 0, 0, 7, 2.6, high, 1); });
        for (const side of sides) for (const [x, z, toX, toZ, rows] of [[half + 5, high - 5, half * 0.68, high + peak * 0.62 + 2, 5], [half * 0.68 + 1.6, high + peak * 0.62 + 1.4, -1, high + peak + 3, 6]] as const) {
            const [tilt, far] = [Math.atan2(toZ - z, x - toX), Math.hypot(toZ - z, x - toX)];
            mould.within(placed(moved(side * toX, -deep / 2 + 3, toZ), sized(side, 1, 1), spun(tilt, 1)), () => { for (let row = 0; row < rows; row++) mould.within(placed(moved((row + 0.5) * (far / rows), 0, 0.8), spun(0.08, 1)), () => mould.box({ kind: "painted", colour: ["#5d6a72", "#6b7880", "#566169"][row % 3], along: 1 }, 0, 0, 0, far / rows + 1.6, deep + 16, 2.6, 0.9)); });
        }
        mould.box(lit(0.2), 0, -3, 0, 62, 3, 60, 1);
        mould.box({ kind: "clay", colour: "#5a3423" }, 0, -1.4, 0, 60, 2, 20, 1);
        for (const [x, z, reach] of [[-21, 5, 11], [-6, 4, 9], [18, 6, 12], [8, 3, 8]]) mould.blob({ kind: "clay", colour: x % 2 ? "#d8a94c" : "#c5933e" }, x, 0, z, reach, 5, reach * 0.8, 0.34, x, 2.4, 20);
        for (let straw = 0; straw < 34; straw++) { const [x, turn] = [(luck(straw, 1) - 0.5) * 58, luck(straw, 2) * 3]; mould.tube({ kind: "clay", colour: ["#e6c268", "#c5933e", "#f0d080"][straw % 3] }, [[x, 3 + 4 * luck(straw, 3), 1 + 12 * luck(straw, 4)], [x + Math.cos(turn) * 7, 5 + 5 * luck(straw, 5), 2 + 12 * luck(straw, 4) + Math.sin(turn) * 5]], 0.6, 4); }
        hurricane(mould, 15, 2, 40, 1.4);
        mould.box(cream, 0, 2, 58, 70, 4, 4, 1);
        mould.tube(iron, [[-66, 4.6, 63], [66, 4.6, 63]], 1.3, 7);
        for (const side of sides) {
            for (let board = 0; board < 5; board++) mould.box(wood(luck(45 + side, board) * 0.7 + 0.3), side * 48 + (board - 2) * 6.6, 4, 2, 6.2, 2.4, 58, 0.9);
            for (const z of [3, 29, 55]) mould.box(cream, side * 48, 5.6, z, 33, 1.8, 4, 0.8);
            for (const [z, way] of [[31, 1], [31, -1]]) mould.within(placed(moved(side * 48, 5.8, z), spun(way * 0.94, 1)), () => mould.box(cream, 0, 0, -19, 3.4, 1.4, 38, 0.6));
            mould.box(cream, side * 65, 1, -1, 4, 4.4, high + 1, 1);
            mould.box(iron, side * 48, 5.4, 58, 3, 2, 8, 0.7);
        }
        mould.box({ kind: "clay", colour: "#4b2b22" }, 0, 1, 74, 27, 2.4, 25, 0.8);
        for (const [x, z, w, h] of [[-15, 72, 3.4, 29], [15, 72, 3.4, 29], [0, 71, 34, 3.4], [0, 98, 34, 3.4]]) mould.box(cream, x, 2.4, z, w, 3, h, 0.9);
        mould.box({ kind: "clay", colour: "#d8a94c" }, 1, 5, 75, 20, 12, 13, 2.4);
        for (const x of [-5, 7]) mould.box({ kind: "cloth", colour: "#8d6a3d" }, x, 5.4, 74.8, 1.4, 12.6, 13.6, 0.5);
        mould.box({ ...beam, along: 1 }, 0, 12, 108, 5, 34, 5, 1.2);
        mould.tube({ kind: "cloth", colour: "#d6bd8c" }, [[0, 25, 107], [0, 25, 97]], 0.8, 6);
        mould.tube(iron, [[0, 25, 97], [2.4, 25, 93], [0, 25, 90], [-2.4, 25, 92]], 0.8, 6);
        facade(mould, 0, 3, 66, () => mould.tube(iron, Array.from({ length: 15 }, (_, step): Vec => { const turn = -0.9 + (step / 14) * 4.94; return [Math.cos(turn) * 5.4, -Math.sin(turn) * 5.4 - 1, 1]; }), 1.6, 8));
    });

export const outhouse = (): Mould =>
    model("west outhouse", (mould) => {
        const wood = (seed: number): Skin => ({ kind: "wood", colour: toned("#9a7250", seed > 0.5 ? "#c9a070" : "#5c4030", 0.4 * Math.abs(seed - 0.5) * 2), along: 2 });
        mould.box({ kind: "clay", colour: "#33222a" }, 0, -19, -2, 36, 35, 66, 1);
        for (const side of sides) mould.box(wood(luck(51, side + 2)), side * 16.4, 0, -1, 6.6, 3, 70, 1);
        for (let board = 0; board < 5; board++) mould.box(wood(luck(52, board)), (board - 2) * 6.6, 0, 60, 6.2, 3, 10, 0.9);
        mould.within(placed(moved(-12.6, 1.4, 0), spun(0.1)), () => {
            for (let board = 0; board < 4; board++) mould.box(wood(0.3 + 0.7 * luck(53, board)), 3.4 + board * 6.2, 0, 12, 5.9, 2.4, 47, 0.8);
            for (const z of [17, 51]) mould.box(beam, 12.6, 1.6, z, 24, 1.6, 4, 0.7);
            facade(mould, 12.6, 1.6, 41, () => mould.slab({ kind: "glow", colour: "#ffb23e", glow: 0.5 }, [[...Array.from({ length: 11 }, (_, step): Flat => { const turn = -1.2 + (step / 10) * 2.4; return [-1 + Math.cos(turn) * -6, Math.sin(turn) * 6]; }), ...Array.from({ length: 9 }, (_, step): Flat => { const turn = 1 - (step / 8) * 2; return [1.6 + Math.cos(turn) * -5.4, Math.sin(turn) * 5.6]; })]], 0, 1, 0.3));
            mould.tube(iron, [[22, 2, 31], [22, 5, 31], [22, 5, 36], [22, 2, 36]], 0.8, 6);
        });
        onSides(mould, 38, 36, () => { for (let board = 0; board < 5; board++) mould.box(wood(luck(54, board)), (board - 2) * 7.2, 0, 0, 6.8, 2.6, 66, 1); });
        for (let board = 0; board < 6; board++) mould.within(placed(moved((board - 2.5) * 8.2, 7, 74), spun(0.16, 0)), () => mould.box({ kind: "wood", colour: ["#6f5140", "#82614c", "#5f4537"][board % 3], along: 1 }, 0, -25, 0, 7.8, 52, 2.4, 0.9));
        for (const side of sides) {
            mould.box({ kind: "clay", colour: "#7a4630" }, side * 4.4, -1, 1, 5, 6, 10, 2);
            mould.box({ kind: "clay", colour: "#7a4630" }, side * 4.8, 3, 0, 5.2, 11, 4.4, 2);
        }
    });

export const openBarrel = (): Mould =>
    model("west barrel", (mould) => {
        mould.lathe({ kind: "wood", colour: "#9a663c", along: 2 }, 0, 0, 0, eased([[0, 0], [6, 0], [7.6, 9], [6.2, 18], [5.4, 18], [6, 11], [0, 11]], [0, 0.8, 7, 0.4, 0.4, 2, 0], 5), 26);
        for (const [z, reach] of [[3.4, 7], [14.6, 7]]) mould.lathe({ kind: "metal", colour: "#6a6058" }, 0, 0, z, eased([[reach - 0.6, -1.2], [reach + 0.4, 0], [reach - 0.6, 1.2]], 0.5), 26);
    });
