import { clay, sides } from "./Clay.ts";
import { hairs, shirts, skins } from "./Folk.ts";
import { curve, model } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { black, cream, first, gloss, hulled, lampsOn, of, pane, ringOf, second, shine, softly, steel, tyre, underOf, wheeled } from "./Outdoors.ts";
import { brass, ink, luck, whole } from "./Props.ts";

const glassOf = (lit: boolean): Skin => (lit ? { kind: "glow", colour: "#ffd488", glow: 0.34 } : { kind: "glass", colour: "#4b6f8f" });
const luggage = [[-34, -6, 27, 21, 10, "#a8623f"], [-6, 4, 22, 25, 11, "#4f8597"], [18, -4, 19, 20, 9, "#c9a24c"]] as const;

const windowed = (mould: Mould, glass: Skin, spots: readonly number[], half: number, up: number, wide: number, high: number, seed: number): void => {
    for (const side of sides) spots.forEach((x, place) => {
        mould.box(glass, x, side * half, up, wide, 1.8, high, 0.9);
        const chance = luck(seed + side, place);
        if (chance < 0.42) return;
        const [head, y] = [up + high * 0.52 + chance * 1.6, side * (half + 0.7)];
        mould.ball(clay(of(shirts, Math.floor(chance * 97))), x, y, up + 1.6, Math.min(6.4, wide * 0.42), 1, 4.4);
        mould.ball(clay(of(hairs, Math.floor(chance * 131))), x, y, head + 1.5, 4.5, 1.1, 4.2);
        mould.ball(clay(of(skins, Math.floor(chance * 71))), x + 0.6, y, head - 0.6, 3.7, 1.5, 3.7);
    });
    for (const side of sides) mould.box(second, (spots[0] + spots[spots.length - 1]) / 2, side * half, up - 2, Math.abs(spots[spots.length - 1] - spots[0]) + wide + 4, 4, 2.4, 1);
};
const grilled = (mould: Mould, x: number, up: number, wide: number, high: number): void => {
    mould.box(steel, x, 0, up, 3, wide, high, 1.4);
    for (let bar = 0; bar < 5; bar++) mould.box(ink, x + 1.4, (bar - 2) * (wide / 6), up + 2, 1, 1.3, high - 4, 0.4);
};

const buses = [
    (mould: Mould, lit: boolean): void => {
        const glass = glassOf(lit);
        hulled(mould, gloss, [...underOf([48, -46], 12, 7), ...softly([[-86, -7], [-86, -91], [79, -91], [85, -50], [86, -7]], [0, 11, 11, 3, 0])], 27, 7);
        hulled(mould, second, softly([[-86.6, -46], [-86.6, -51], [85.4, -51], [86.6, -46]], 1), 27.7, 1.4);
        windowed(mould, glass, [-40, -17, 6, 29], 27, 26, 19, 16, 3);
        windowed(mould, glass, [-68, -45, -22, 1, 24, 47], 27, 58, 19, 16, 8);
        for (const side of sides) {
            mould.box(glass, 60, side * 27, 27, 25, 1.8, 16, 0.9);
            for (const x of [-73.4, -62.6]) mould.box(glass, x, side * 27, 10, 9.4, 1.8, 33, 0.9);
            mould.box(second, -4, side * 27.2, 13, 34, 1.4, 9, 0.7);
            mould.box(glass, 84.8, side * 11.4, 27, 2.6, 21, 17, 0.9);
            mould.within(placed(moved(83.3, side * 11.4, 58), spun(-0.146, 1)), () => mould.box(glass, 0, 0, 0, 2.6, 21, 16, 0.9));
        }
        mould.box(shine(lit, "#fff0c8"), 85.6, 0, 46, 2, 27, 5, 0.8);
        for (const x of [-60, -24, 12, 48]) mould.box(gloss, x, 0, 90, 3.4, 45, 2, 1);
        grilled(mould, 86, 10, 17, 14);
        return lampsOn(mould, 86.4, -85.4, 18, 17, lit);
    },
    (mould: Mould, lit: boolean): void => {
        const glass = glassOf(lit);
        hulled(mould, gloss, [...underOf([52, -44], 12, 7), ...softly([[-78, -7], [-79, -67], [34, -67], [45, -38], [72, -35], [79, -26], [79, -7]], [0, 11, 11, 3, 9, 4, 0])], 26, 7);
        for (const up of [23, 32]) hulled(mould, black, softly([[-79.4, -up], [-79.4, -up - 2.6], [42, -up - 2.6], [42, -up]], 0.6), 26.6, 1);
        windowed(mould, glass, [-67, -49, -31, -13, 5], 26, 41, 14, 15, 5);
        for (const side of sides) {
            for (const x of [21.4, 30.6]) mould.box(glass, x, side * 26, x < 25 ? 14 : 14, 8.4, 1.8, 42, 0.9);
            mould.box(black, 82, side * 13, 9, 3, 26, 6, 1.4);
            for (const y of [15, 21]) mould.ball(shine(lit, y > 16 ? "#e2463c" : "#ffb52e", 0.32), 35, side * y, 63.6, 2.4, 2.6, 2.6);
        }
        mould.within(placed(moved(45.4, 0, 39), spun(-0.36, 1)), () => { for (const side of sides) mould.box(glass, 0, side * 10.8, 0, 2.6, 20, 20, 0.9); });
        mould.box(cream, 34, 0, 65.6, 3, 27, 6, 1.2);
        mould.within(placed(moved(12, 27.4, 34), spun(-Math.PI / 2, 0)), () => { mould.lathe(cream, 0, 0, 0, eased([[0, 0], [6.4, 0], [6.4, 1.4], [0, 1.4]], 0.4), 8); mould.lathe({ kind: "enamel", colour: "#d23c34" }, 0, 0, 1, eased([[0, 0], [5.4, 0], [5.4, 1.2], [0, 1.2]], 0.4), 8); });
        for (const x of [-58, -34, -10, 14]) mould.box(gloss, x, 0, 66, 3, 40, 1.8, 0.9);
        grilled(mould, 78.6, 13, 20, 14);
        return lampsOn(mould, 79.4, -78.4, 17, 20, lit);
    },
    (mould: Mould, lit: boolean): void => {
        const glass = glassOf(lit);
        hulled(mould, gloss, [...underOf([46, -44], 12, 7), ...softly([[-74, -7], [-79, -34], [79, -34], [79, -7]], [0, 9, 9, 0])], 26.4, 7);
        hulled(mould, second, softly([[-78, -33], [-68, -67], [60, -67], [78, -33]], [0, 17, 17, 0]), 25.4, 9);
        windowed(mould, glass, [-48, -29, -10, 9, 28], 25, 37, 16.4, 16, 11);
        for (const side of sides) {
            for (const [x, turn] of [[47.6, 1], [-65.4, -1]] as const) mould.box(glass, x, side * 24.8, 37, 13, 1.8, turn > 0 ? 15 : 13, 3);
            mould.within(placed(moved(76, side * 11, 37), spun(-0.487, 1)), () => mould.box(glass, 0, 0, 0, 3, 20, 18.4, 1.2));
            mould.tube(steel, [[-52, side * 16, 66], [-52, side * 16, 71], [32, side * 16, 71], [32, side * 16, 66]], 1, 6);
        }
        for (const [x, y, wide, deep, high, colour] of luggage) {
            mould.box({ kind: "painted", colour }, x - 2, y, 67, wide, deep, high, 2.4);
            for (const share of [-0.26, 0.26]) mould.box(clay("#5a3c2a"), x - 2 + wide * share, y, 66.8, 2.2, deep + 0.7, high + 0.6, 0.7);
        }
        mould.lathe(brass, 80, 0, 22, eased([[0, 0], [3, 0], [3, 3], [0, 4]], 1), 12);
        return lampsOn(mould, 78.4, -77.4, 17, 20, lit);
    },
];
export const bus = (variant: number, lit = false): Mould =>
    model(`wheels bus ${variant % 3} ${lit}`, (mould) => {
        const [front, back] = ([[48, -46], [52, -44], [46, -44]] as const)[variant % 3];
        for (const x of [front, back]) for (const side of sides) wheeled(mould, x, side * 22, 12, 9);
        const long = [88, 81, 80][variant % 3];
        for (const x of [long, -long + 1]) mould.box(variant % 3 === 1 ? black : steel, x, 0, 7, 4, 51, 5.4, 2);
        buses[variant % 3](mould, lit);
    });

export const cab = (variant: number): Mould =>
    model(`wheels cab ${variant % 2}`, (mould) => {
        const glass = glassOf(false);
        const wheels = [33, -33] as const;
        for (const x of wheels) for (const side of sides) wheeled(mould, x, side * 19.6, 11, 8);
        hulled(mould, gloss, [...underOf(wheels, 11, 6), ...softly([[-54, -6], [-57, -20], [-54, -35], [23, -35], [50, -32], [56, -25], [56, -6]], [0, 5, 7, 4, 8, 3, 0])], 23, 7);
        hulled(mould, glass, softly([[-51, -32], [-45, -59], [6, -59], [23, -33]], [0, 9, 5, 0]), 19.6, 4);
        hulled(mould, gloss, softly([[-50, -55], [-44, -64], [5, -64], [11.4, -55]], [0, 8, 5, 0]), 20.4, 4);
        for (const side of sides) {
            for (const [x, up, toX, toUp, thick] of [[22, 34, 7.4, 57, 1.8], [-16, 34, -16, 58, 2], [-50, 34, -45.6, 56, 2.6]] as const) mould.tube(gloss, [[x, side * 19.6, up], [toX, side * 19, toUp]], thick, 8);
            for (const x of [-8, -20]) mould.box(steel, x, side * 23, 28, 5, 1.4, 1.6, 0.6);
            if (variant % 2) for (let place = 0; place < 16; place++) pane(mould, place % 2 ? ink : cream, 14 - Math.floor(place / 2) * 4, side * 23.2, 18 + (place % 2 === Math.floor(place / 2) % 2 ? 0 : 4), 4, 4);
        }
        mould.box(ink, 0, 0, 63, 8, 21, 2, 0.8);
        mould.box(shine(true, "#ffb52e", 0.36), 0, 0, 64.4, 6, 19, 6, 2);
        grilled(mould, 56.6, 11, 17, 17);
        for (const [x, back] of [[59, 0], [-57, 1]] as const) mould.box(steel, x - back, 0, 7.4, 4.4, 47, 5, 2);
        lampsOn(mould, 56.6, -55.6, 15.6, 22, true);
    });

export const tram = (): Mould =>
    model("wheels tram", (mould) => {
        const glass = glassOf(true);
        for (const x of [-18, 18]) for (const side of sides) wheeled(mould, x, side * 18, 9, 6);
        mould.box(black, 0, 0, 7, 74, 35, 9, 2);
        hulled(mould, gloss, softly([[-59, -10], [-67, -20], [-65, -39], [65, -39], [67, -20], [59, -10]], [6, 8, 2, 2, 8, 6]), 24, 7);
        hulled(mould, second, softly([[-67, -31], [-66.6, -34.6], [66.6, -34.6], [67, -31]], 0.8), 24.6, 1.4);
        hulled(mould, second, softly([[-62, -37], [-61, -66], [61, -66], [62, -37]], [0, 4, 4, 0]), 22.6, 6);
        hulled(mould, gloss, softly([[-68, -64], [-62, -72], [62, -72], [68, -64]], [1.4, 8, 8, 1.4]), 25, 4);
        hulled(mould, second, softly([[-44, -70], [-41, -77], [41, -77], [44, -70]], [0, 4, 4, 0]), 11, 3);
        windowed(mould, glass, [-29, -9.7, 9.7, 29], 22.6, 42, 16, 19, 21);
        for (const end of sides) {
            for (const side of sides) for (const x of [46.4, 55]) mould.box(glass, end * x, side * 22.6, 25, 7, 3.4, 36, 1);
            for (const y of [-14, 0, 14]) mould.box(glass, end * 61.8, y, 42, 2.4, y ? 10.4 : 13, 19, 1);
            mould.box(black, end * 67.4, 0, 12, 4, 33, 5, 2);
            mould.within(placed(moved(end * 66, 0, 25), spun((end * Math.PI) / 2, 1)), () => {
                mould.lathe(brass, 0, 0, 0, eased([[0, 0], [5, 0], [5.4, 3], [3.6, 3.6]], 0.8), 18);
                mould.ball({ kind: "glow", colour: "#fff0c4", glow: 0.95 }, 0, 0, 2.4, 3.9, 3.9, 2);
            });
            mould.box(shine(true, "#fff0c8"), end * 62.6, 0, 62.4, 3, 22, 5.6, 1);
            mould.tube(black, [[-4, end * 8, 77], [-20, end * 7, 87], [-2, end * 7, 98]], 1, 6);
        }
        mould.tube(black, curve([-2, -17, 96], [-2, 0, 101], [-2, 17, 96], 8), 1.1, 6);
    });

const spoked = (mould: Mould, x: number, y: number, reach: number, rim: Skin, thick: number, spokes: number, spoke: Skin, thin: number): void =>
    mould.within(placed(moved(x, y, reach), spun(Math.PI / 2, 0)), () => {
        mould.tube(rim, ringOf(reach - thick, 0, 28), thick, 8);
        for (let place = 0; place < spokes; place++) {
            const turn = (place / spokes) * whole;
            mould.tube(spoke, [[0, 0, 0], [Math.cos(turn) * (reach - thick), Math.sin(turn) * (reach - thick), 0]], thin, 5);
        }
    });

export const bicycle = (variant: number): Mould =>
    model(`wheels bicycle ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const reach = kind === 2 ? 9.6 : 13;
        const [back, front] = kind === 2 ? [-14, 14.6] : [-19.6, 20.4];
        const [crank, seat, head, neck]: readonly Vec[] = kind === 2 ? [[-1.6, 0, 9.4], [-6, 0, 20], [9, 0, 24.6], [10.4, 0, 19.6]] : [[-2.6, 0, 11.6], [-8, 0, 28.4], [11.6, 0, 32], [13.6, 0, 25.6]];
        const leather: Skin = clay("#7a4a34");
        for (const x of [back, front]) {
            spoked(mould, x, 0, reach, tyre, 1.35, 12, steel, 0.3);
            mould.within(placed(moved(x, 0, reach), spun(Math.PI / 2, 0)), () => { mould.tube(steel, ringOf(reach - 3, 0, 26), 0.55, 6); mould.lathe(steel, 0, 0, -2, eased([[0, 0], [1.6, 0], [1.6, 4], [0, 4]], 0.5), 10); });
        }
        const pipe = (spots: readonly Vec[], thick = 1.2) => mould.tube(gloss, spots, thick, 8);
        pipe([crank, seat]);
        pipe([head, neck]);
        pipe(kind === 1 ? [crank, neck] : curve(neck, [neck[0] - 3, 0, neck[2] - 9], crank, 7), 1.4);
        if (kind === 1) pipe([[seat[0] + 0.6, 0, seat[2] - 2], [head[0] + 0.6, 0, head[2] - 2.6]]);
        if (kind === 0) pipe(curve([neck[0] - 0.4, 0, neck[2] + 1.6], [neck[0] - 5, 0, neck[2] - 5.4], [-5, 0, 18.4], 7));
        for (const side of sides) {
            pipe([[seat[0] + 1, side * 0.8, seat[2] - 3.4], [back, side * 2.4, reach]], 0.75);
            pipe([[crank[0], side * 1, crank[2]], [back, side * 2.4, reach]], 0.75);
            pipe([neck, [neck[0] + 1.4, side * 2.4, neck[2] - 4], [front, side * 2.4, reach]], 0.85);
            const pedal: Vec = [crank[0] + side * 4, side * 2.6, crank[2] - side * 3.4];
            mould.tube(steel, [[crank[0], side * 2.4, crank[2]], pedal], 0.7, 6);
            mould.box(ink, pedal[0], side * 5, pedal[2] - 0.8, 5, 4, 1.6, 0.6);
            const bar: readonly Vec[] = kind === 1 ? [[head[0] + 0.4, 0, head[2] + 1.6], [head[0] + 1.6, side * 6.4, head[2] + 2], [head[0] + 6, side * 7, head[2] + 0.6], [head[0] + 6.4, side * 7, head[2] - 3.4], [head[0] + 2.4, side * 7, head[2] - 4.4]] : [[head[0] - 0.6, 0, head[2] + 2], [head[0] - 0.4, side * 5, head[2] + 4.6], [head[0] - 3, side * 8.4, head[2] + 4.4], [head[0] - 7.4, side * 9.4, head[2] + 3.6]];
            mould.tube(steel, bar, 0.75, 7);
            mould.tube(leather, bar.slice(-2), 1.2, 7);
            if (kind === 2) {
                mould.tube(steel, [[back, side * 2.4, reach], [back - 1, side * 7.4, 6], [back - 1, side * 8, 3.4]], 0.7, 6);
                mould.within(placed(moved(back - 1, side * 8.6, 3.2), spun(Math.PI / 2, 0)), () => mould.lathe(tyre, 0, 0, -1, eased([[0, 0], [3.2, 0], [3.2, 2], [0, 2]], 0.8), 14));
                for (const turn of [0.4, 0, -0.4]) mould.tube(second, [bar[3], [bar[3][0] - 3, bar[3][1] + side * (1.6 + turn), bar[3][2] - 1.6], [bar[3][0] - 4.4 + turn * 3, bar[3][1] + side * (2.4 + turn * 3), bar[3][2] - 5.4]], 0.45, 5);
            }
        }
        mould.tube(steel, [seat, [seat[0] - 0.8, 0, seat[2] + 3.4]], 0.8, 7);
        mould.within(placed(moved(seat[0] - 1.6, 0, seat[2] + 4.2), spun(kind === 1 ? 0.03 : 0, 1)), () => { mould.blob(leather, -1.6, 0, 0, 3.4, kind === 1 ? 2.4 : 3.4, 1.5, 0, 0, 1, 14); mould.blob(leather, 2.4, 0, 0.1, 3.8, 1.5, 1.1, 0, 0, 1, 12); });
        mould.within(placed(moved(crank[0], 1.7, crank[2]), spun(-Math.PI / 2, 0)), () => mould.lathe(steel, 0, 0, 0, eased([[0, 0], [3.8, 0], [3.8, 0.8], [0, 0.8]], 0.3), 18));
        if (kind !== 1) for (const [x, from, to] of [[front, 0.9, 2.5], [back, 0.9, 3]] as const) mould.tube(gloss, Array.from({ length: 13 }, (_, step): Vec => { const turn = from + (step / 12) * (to - from); return [x + Math.cos(turn) * (reach + 1.1), 0, reach + Math.sin(turn) * (reach + 1.1)]; }), 1.55, 8);
        if (kind === 0) {
            const wicker: Skin = { kind: "wood", colour: "#c08b52" };
            mould.lathe(wicker, 20.4, 0, 27.4, eased([[0, 0], [5.6, 0], [7.4, 9.4], [6.4, 9.6], [5, 1.4], [0, 1.4]], [0, 1, 0.5, 0.5, 0.6, 0]), 20);
            for (const up of [2.4, 5, 7.6, 9.6]) mould.within(moved(20.4, 0, 27.4 + up), () => mould.tube(clay(up > 9 ? "#a8743f" : "#d6a368"), ringOf(5.75 + up * 0.18, 0, 20), up > 9 ? 0.8 : 0.5, 5));
            mould.box(steel, back - 1, 0, 28, 15, 6, 1.2, 0.5);
            for (const side of sides) mould.tube(steel, [[back - 4, side * 2.6, 28], [back, side * 2.6, reach]], 0.5, 5);
        }
        if (kind === 2) {
            mould.tube(cream, [[back + 2, -2, 14], [back, -2.4, 46]], 0.45, 5);
            mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 9, 5, (across, down) => [back - across * 12, -2.4 + Math.sin(across * 5) * 1.1, 45.4 - 4 + (down - 0.5) * 8 * (1 - across * 0.94)]);
        } else mould.tube(steel, [[-6, 1, 11], [-9.4, 7, 0.6]], 0.7, 6);
    });

export const wagonBed = 26;
export const wagon = (): Mould =>
    model("wheels wagon", (mould) => {
        const board = (tone: string, along: 0 | 1 | 2 = 0): Skin => ({ kind: "wood", colour: tone, along });
        for (const [x, reach] of [[31, 13], [-31, 16.4]] as const) for (const side of sides) {
            spoked(mould, x, side * 26, reach, second, 1.8, 9, second, 1);
            mould.within(placed(moved(x, side * 26, reach), spun(-Math.PI / 2, 0)), () => mould.lathe(brass, 0, 0, -3, eased([[0, 0], [3, 0], [3, 6], [0, 6]], 1), 12));
        }
        for (const [x, up] of [[31, 13], [-31, 16.4]] as const) mould.box(board("#7d5636", 1), x, 0, up - 2, 5, 50, 5, 1.4);
        mould.box(board("#8d6440"), 0, 0, 18, 78, 9, 5, 1.6);
        for (let plank = 0; plank < 5; plank++) mould.box(board(of(["#b98a5a", "#c1935f", "#b18150"], plank)), 0, (plank - 2) * 8.6, 22, 96, 8.2, 4, 0.9);
        for (const side of sides) {
            for (const up of [28, 36]) mould.box(first, 0, side * 21.6, up, 98, 2.6, 5.6, 1);
            for (const x of [-46, -15, 15, 46]) mould.box(board("#8d6440", 2), x, side * 23, 21, 3.4, 2.8, 22, 1);
            mould.tube(board("#94683f"), [[36, side * 9, 17], [62, side * 1.4, 14]], 1.6, 7);
        }
        mould.box(first, -48, 0, 27, 2.6, 42, 14.6, 1);
        mould.tube(board("#94683f"), [[58, 0, 14], [92, 0, 12]], 1.9, 8);
        mould.tube(board("#8d6440"), [[88, -13, 12.4], [88, 13, 12.4]], 1.5, 7);
    });
