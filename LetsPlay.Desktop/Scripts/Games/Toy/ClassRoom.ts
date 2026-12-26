import { block, clay, cut, egg, eye, gloss, mixed, sculpt, sides, where } from "./Clay.ts";
import { flowing } from "./FieldCamp.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf, softly } from "./Outdoors.ts";
import { facade, formed, luck, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";
import { lettered } from "./WestLand.ts";

const ivory = clay("#d9c8a2");
const shade = clay("#8d7a58");
const steel: Skin = { kind: "metal", colour: "#9aa4ad" };
const paper = (colour: string): Skin => ({ kind: "paper", colour });
const knobbed = (thick: number, knob: number) => (share: number) => thick + knob * Math.abs(2 * share - 1) ** 5;
const shaft = (mould: Mould, spots: readonly Vec[], thick: number, knob: number) => mould.tube(ivory, spots.length > 2 ? flowing(spots, 5) : [0, 0.1, 0.2, 0.4, 0.6, 0.8, 0.9, 1].map((share): Vec => [0, 1, 2].map((axis) => spots[0][axis] + (spots[1][axis] - spots[0][axis]) * share) as unknown as Vec), knobbed(thick, knob), 10);

const striped = (mould: Mould, spotOf: (across: number, down: number) => Vec, long: number, bands: number, [one, other]: readonly [string, string]) =>
    formed(mould, "felt", 9, long, spotOf, (_, down) => colourOf(Math.floor(down * bands) % 2 ? one : other), false);

export const schoolBones = (): Mould =>
    model("class bones", (mould) => {
        const [cap, wool] = ["#3f5f9a", ["#c4453a", "#e0b65a"]] as const;
        mould.lathe(gloss("#2f3538"), 0, -5, 0, eased([[0, 0], [15, 0], [15, 1.1], [4, 1.5], [0, 1.5]], [0, 0.4, 0.6, 2, 0]), 36);
        mould.tube(steel, [[0, -5, 3], [0, -5, 40], [0, -4, 80]], 0.9, 8);
        sculpt(mould, ivory, 0.8, [
            egg(0, -0.6, 90.4, 8, 9, 8.2, 2), egg(0, 3.4, 84.4, 5.4, 5.4, 5.2, 3), block(0, 4.4, 78.6, 8.8, 8, 3.8, 1.6, 1.4), ...sides.map((side) => egg(side * 5, 4.6, 84, 2, 2.6, 1.8, 1.6)),
            ...sides.map((side) => cut(egg(side * 3.2, 9.4, 88.2, 2.5, 3.2, 2.8, 0.6))), cut(egg(0, 9.6, 84.4, 1.1, 2, 1.7, 0.4)),
        ], [{ skin: shade, lumps: [...sides.map((side) => egg(side * 3.2, 7.4, 88.2, 2.3, 1.8, 2.6, 0)), egg(0, 8, 84.4, 1, 1.4, 1.5, 0)] }]);
        for (let tooth = 0; tooth < 7; tooth++) for (const [z, out] of [[81.4, 8.6], [79.8, 8.2]] as const) mould.box(gloss("#efe4c8"), (tooth - 3) * 1.12, out - ((tooth - 3) / 3) ** 2 * 1.3, z - 0.7, 1, 1.1, 1.4, 0.4);
        for (let step = 0; step < 11; step++) { const z = 43 + step * 3; mould.ball(ivory, 0, -2.6 + 1.2 * Math.sin(step * 0.5), z, 1.9, 1.7, 1.25); mould.ball(shade, 0, -2.6 + 1.2 * Math.sin(step * 0.5), z + 1.5, 1.4, 1.3, 0.5); mould.ball(ivory, 0, -4.6, z - 0.4, 0.7, 1.6, 0.8); }
        for (let rib = 0; rib < 9; rib++) {
            const [wide, deep, z, reach] = [[5.4, 7.6, 9, 9.8, 10.2, 10.2, 9.8, 9, 7.6][rib], 5.4 + 1.2 * Math.sin((rib / 8) * Math.PI), 70 - rib * 2.7, [0.9, 0.93, 0.93, 0.93, 0.92, 0.9, 0.86, 0.72, 0.56][rib]];
            for (const side of sides) mould.tube(rib % 2 ? ivory : clay("#cfbd95"), Array.from({ length: 13 }, (_, step): Vec => { const turn = -Math.PI / 2 + (step / 12) * reach * Math.PI; return [side * Math.max(0.8, wide * Math.cos(turn)), -1.4 + deep * Math.sin(turn), z - 5.4 * (step / 12) + 1.4 * Math.sin((step / 12) * Math.PI)]; }), (share) => 0.95 - 0.2 * share, 7);
        }
        mould.box(ivory, 0, 4.9, 53.6, 3, 1.5, 13.4, 0.7);
        for (const side of sides) {
            shaft(mould, [[side * 1.2, 4.6, 68.6], [side * 6, 4.4, 70.8], [side * 11, 0.8, 71]], 0.8, 0.5);
            mould.blob(ivory, side * 7.4, -4.4, 65, 3.6, 0.9, 5.4, 0.06, 3, 1, 16);
            mould.ball(ivory, side * 11.4, 0, 70, 2.2);
            mould.within(placed(moved(side * 5, -0.6, 41), spun(side * 0.42, 1), spun(side * 0.3)), () => { mould.blob(ivory, 0, 0, 0, 4.8, 1.7, 6, 0.08, 2, 1, 20); mould.ball(shade, side * 0.4, 1.2, -0.6, 2.2, 0.8, 2.6); });
            mould.tube(ivory, Array.from({ length: 15 }, (_, step): Vec => [side * (3 + 2.6 * Math.cos((step / 14) * whole)), 1.4, 35.4 + 2.9 * Math.sin((step / 14) * whole)]), 0.8, 7);
            shaft(mould, [[side * 6.4, 0, 37.4], [side * 5.4, 1, 20.6]], 1.2, 1.3);
            mould.ball(ivory, side * 5.3, 2.6, 19.8, 1.5, 0.8, 1.6);
            shaft(mould, [[side * 5, 1, 18.8], [side * 4.8, 0, 3.4]], 1, 0.9);
            shaft(mould, [[side * 6.9, 0.4, 18.2], [side * 6.4, 0, 3.6]], 0.5, 0.3);
            mould.blob(ivory, side * 5.4, 1.4, 2.6, 2.3, 3.6, 2.4, 0.06, 4, 1, 16);
            for (let toe = 0; toe < 5; toe++) mould.tube(ivory, [[side * (4.4 + toe * 0.7), 3.2, 2.4], [side * (4 + toe * 1.15), 6.6, 2.4], [side * (3.9 + toe * 1.3), 9 - toe * 0.7, 2]], (share) => 0.75 - 0.2 * share, 6);
        }
        mould.blob(ivory, 0, -2.4, 40, 2.6, 1.6, 4.4, 0.06, 2, 1, 14);
        const handOf = (x: number, y: number, z: number, turn: number, folded: number) => mould.within(placed(moved(x, y, z), spun(turn, 1)), () => {
            mould.blob(ivory, 0, 0, 1.8, 1.9, 0.9, 2, 0.05, 2, 1, 12);
            for (let finger = 0; finger < 4; finger++) mould.tube(ivory, [[(finger - 1.5) * 1, 0, 3], [(finger - 1.5) * 1.35, 0.3 + folded, 5.4 - folded], [(finger - 1.5) * 1.5, 0.4 + folded * 2.2, 7.8 - folded * 2.6 - 0.5 * Math.abs(finger - 1.6)]], 0.48, 6);
            mould.tube(ivory, [[-1.5, 0, 1.4], [-3, 0.6, 3], [-3.4, 1, 4.8]], 0.5, 6);
        });
        shaft(mould, [[-11.4, 0, 69.4], [-20.4, 2.6, 62]], 1.1, 0.9);
        shaft(mould, [[-20.4, 2.6, 62], [-26, 5, 73.4]], 0.8, 0.7);
        shaft(mould, [[-21.4, 3.4, 62], [-27.2, 5.4, 73]], 0.55, 0.4);
        handOf(-27, 5.6, 74, -0.5, 0.9);
        mould.tube({ kind: "painted", colour: "#a5623a" }, [[-22.4, 8, 72.4], [-30, 7.4, 79.4], [-36.5, 6.8, 85.6]], (share) => 0.75 - 0.3 * share, 8);
        mould.ball(clay("#d8c79c"), -36.8, 6.8, 85.9, 0.9);
        shaft(mould, [[11.4, 0, 69.4], [19.4, -1.6, 58.4]], 1.1, 0.9);
        shaft(mould, [[19.4, -1.6, 58.4], [11.4, 3.4, 47.4]], 0.8, 0.7);
        shaft(mould, [[20.2, -0.8, 57.4], [12.4, 4, 46.6]], 0.55, 0.4);
        handOf(10.6, 3.8, 46.8, 3.7, 1);
        mould.within(placed(moved(0.4, -0.8, 94), spun(-0.16, 1), spun(-0.12, 0)), () => {
            formed(mould, "felt", 48, 12, (across, down) => { const [turn, up] = [across * whole, (1 - down) * 1.5]; return [Math.cos(turn) * Math.cos(up) * 9.4, Math.sin(turn) * Math.cos(up) * 10.2, Math.sin(up) * 7.2]; }, (across) => colourOf(Math.floor(across * 8) % 2 ? cap : mixed(cap, "#e8dcc0", 0.72)), true);
            mould.sheet({ kind: "felt", colour: mixed(cap, "#10131c", 0.25) }, 17, 7, (across, down) => { const turn = Math.PI * (0.16 + 0.68 * across); const reach = 9.2 + 7 * down * Math.sin(across * Math.PI) ** 0.5; return [Math.cos(turn) * reach, Math.sin(turn) * reach * 1.06, 0.6 - down * 2 + 0.6 * Math.sin(across * Math.PI)]; });
            mould.ball({ kind: "felt", colour: cap }, 0, 0, 7.2, 1.3);
            mould.ball({ kind: "metal", colour: "#dcae4c" }, 0, 10, 3.4, 1.7, 0.8, 1.7);
        });
        striped(mould, (across, down) => { const [turn, round] = [down * whole, across * whole]; const reach = 5 + 2.3 * Math.cos(round) + 0.3 * Math.sin(turn * 5); return [Math.cos(turn) * reach, 0.6 + Math.sin(turn) * reach, 74.4 + 2.5 * Math.sin(round) - 1.2 * Math.sin(turn)]; }, 49, 14, wool);
        for (const [x, lean, long] of [[-2.6, -2.4, 25], [3, 3.2, 17]] as const) {
            striped(mould, (across, down) => [x + lean * down + (across - 0.5) * (4 + 1.2 * down), 6.6 + 1.4 * Math.sin(down * 2.4) + 0.5 * Math.cos((across - 0.5) * 3), 74 - down * long], 33, long / 3.2, wool);
            for (let thread = 0; thread < 6; thread++) mould.tube({ kind: "felt", colour: wool[1] }, [[x + lean + (thread - 2.5) * 0.92, 7.6, 74 - long + 0.4], [x + lean + (thread - 2.5) * 1.02, 8, 71.4 - long]], 0.4, 5);
        }
    });

const strides = [[0.8, -0.8, -0.5, 0.6], [0.1, 0.3, 0.4, -0.3], [-0.8, 0.8, 0.6, -0.6], [-0.1, -0.4, -0.4, 0.4]] as const;
export const hamster = (pose: number): Mould =>
    model(`class hamster ${pose}`, (mould) => {
        const [coat, belly, skin] = [clay("#d08a45"), clay("#efdcb8"), clay("#dd8f83")];
        const sits = pose > 3;
        const tip = placed(moved(-4, 0, 9), spun(sits ? -0.9 : 0, 1), moved(4, 0, -9));
        mould.within(tip, () => {
            sculpt(mould, coat, 0.9, [egg(-4, 0, 11, 13, 9.4, 9.6, 4), egg(9, 0, 13, 8.6, 7.8, 7.6, 4), ...sides.map((side) => egg(10.6, side * 4.6, 11, 4.4, 3.6, 3.8, 2)), ...sides.map((side) => egg(5.6, side * 5, 20, 2.4, 1.2, 2.9, 1))], [{ skin: belly, lumps: [where((x, y, z) => z - 9.4 + 0.12 * x - 0.03 * y * y), ...[egg(13.6, 0, 11, 5.4, 6.4, 3.8, 0)]] }]);
            for (const side of sides) { eye(mould, 14.4, side * 5, 15.4, 1.6, side * 0.8); mould.ball(skin, 6.4, side * 5.5, 20, 1.2, 0.8, 1.8); for (const up of [-0.2, 0.25]) mould.tube(belly, [[17, side * 2.6, 11.4], [20, side * 7.4, 11.4 + up * 9]], 0.16, 4); }
            mould.ball(skin, 18.3, 0, 13, 1.1, 1.4, 1);
            mould.ball(skin, -17.4, 0, 10.6, 2, 1.1, 1.1);
        });
        const swing = strides[pose % 4];
        if (sits) {
            for (const side of sides) { mould.tube(coat, [[2, side * 5, 16], [9, side * 3.4, 15.4], [11, side * 1.4, 17]], 1.5, 8); mould.ball(skin, 11.2, side * 1.2, 17.2, 1.4); mould.ball(skin, 1, side * 6, 1.4, 4, 2, 1.4); }
            mould.ball(clay("#c9a860"), 12.6, 0, 18, 1.6, 2.4, 2.8);
        } else for (const [place, [x, side]] of ([[9, -1], [9, 1], [-9, -1], [-9, 1]] as const).entries()) { const way = swing[place]; mould.tube(coat, [[x, side * 5, 8], [x + way * 4, side * 6, 4], [x + way * 8, side * 6, 1.6 + 1.6 * Math.abs(way)]], (share) => 2.6 - share, 8); mould.ball(skin, x + way * 9, side * 6, 1.2 + 1.6 * Math.abs(way), 2.4, 1.6, 1.1); }
    });

export const runWheel = (mould: Mould, reach: number): void => {
    const tone = "#4f97b8";
    const hoop = (far: number, z: number, thick: number, colour: string) => mould.tube(gloss(colour), ringOf(far, z, 48), thick, 10);
    hoop(reach * 0.87, -14, 2.2, mixed(tone, "#1a2430", 0.35));
    for (let spoke = 0; spoke < 6; spoke++) mould.tube(steel, [[Math.cos((spoke / 6) * whole) * 5, Math.sin((spoke / 6) * whole) * 5, -15], [Math.cos((spoke / 6) * whole) * reach * 0.86, Math.sin((spoke / 6) * whole) * reach * 0.86, -14]], 1.2, 6);
    for (let rung = 0; rung < 20; rung++) mould.tube(steel, [[Math.cos((rung / 20) * whole) * reach * 0.87, Math.sin((rung / 20) * whole) * reach * 0.87, -14], [Math.cos((rung / 20) * whole) * reach, Math.sin((rung / 20) * whole) * reach, 8]], 1.3, 6);
    hoop(reach, 8, 3.2, tone);
    mould.ball(gloss("#d8a83f"), 0, 0, -13, 6, 6, 4);
};

export const pasteVolcano = (): Mould =>
    model("class volcano", (mould) => {
        const reachAt = (turn: number, up: number) => (13 + 37 * (1 - up) ** 1.5) * (1 + 0.1 * Math.sin(turn * 5 + 1) * (1 - up) + 0.16 * lumps(Math.cos(turn) * 2.4, Math.sin(turn) * 2.4, up * 3));
        const spotAt = (turn: number, up: number, out = 0): Vec => { const reach = reachAt(turn, up) + out; return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.86, 5 + up * 76]; };
        mould.box({ kind: "painted", colour: "#a3733f" }, 0, 0, 0, 116, 96, 5, 2);
        formed(mould, "clay", 64, 26, (across, down) => {
            const [turn, up] = [across * whole, down / 0.86];
            return up <= 1 ? spotAt(turn, up) : [Math.cos(turn) * reachAt(turn, 1) * (1 - 5 * (down - 0.86)), Math.sin(turn) * reachAt(turn, 1) * 0.86 * (1 - 5 * (down - 0.86)), 81 - (down - 0.86) * 90];
        }, (across, down) => {
            const up = down / 0.86 + 0.09 * Math.sin(across * whole * 6) + 0.12 * lumps(across * 17, down * 6, 3);
            return up > 1.02 ? colourOf("#7a2a1c") : blend(blend(colourOf("#5f8a43"), colourOf("#8a6242"), smooth(0.16, 0.3, up)), colourOf("#6b4a3a"), smooth(0.6, 0.95, up));
        });
        for (const [turn, low, thick] of [[1.62, 0.14, 6.6], [2.5, 0.4, 5.2], [0.7, 0.26, 5.6], [3.6, 0.3, 5], [5, 0.4, 5], [1.16, 0.62, 4.6]] as const) {
            mould.tube(gloss("#d9452b"), Array.from({ length: 12 }, (_, step): Vec => spotAt(turn + 0.07 * Math.sin(step), 0.99 - (step / 11) * (0.99 - low), -1.2)), (share) => thick * (0.9 + 0.25 * share), 10);
            mould.ball(gloss("#e25a2c"), ...spotAt(turn + 0.07 * Math.sin(11), low, 0), thick * 1.34, thick * 1.2, thick * 1.1);
        }
        mould.blob(gloss("#e2572b"), 0, 0, 80, 19, 16.4, 6.4, 0.12, 5, 1.6, 28);
        mould.ball(gloss("#f4a040"), 0, 0, 84, 11, 9, 3.4);
        for (const [x, y, high] of [[-44, 28, 17], [46, 20, 14], [36, 38, 11]] as const) { mould.lathe(clay("#4f7f3c"), x, y, 5, eased([[0, 0], [high * 0.42, 0], [high * 0.3, high * 0.5], [0, high * 1.3]], [0, 1, 2, 1]), 14); }
        mould.within(placed(moved(-20, 45, 5), spun(-0.2, 0)), () => facade(mould, 0, 0, 0, () => { mould.slab(paper("#e3cf9f"), [oblong(-17, -17, 17, 0, 2)], 0, 1.6, 0.6); mould.slab(gloss("#3f6fae"), [Array.from({ length: 16 }, (_, step): Flat => [Math.cos((step / 16) * whole) * (step % 2 ? 7 : 5.8), -9 + Math.sin((step / 16) * whole) * (step % 2 ? 7 : 5.8)])], 1.4, 1.4, 0.5); lettered(mould, gloss("#f3e3b8"), "I", 0, -9, 6, 1); }));
    });

export const paperPlane = (): Mould =>
    model("class paper plane", (mould) => {
        const white = (tone = "#e6dcc6") => mould.wear(paper(tone));
        for (const side of sides) {
            white(side > 0 ? "#efe6d2" : "#d3c8ae");
            mould.sheet(paper(side > 0 ? "#e9dfca" : "#cfc4aa"), 7, 9, (across, down) => [44 - down * 88, side * across * 34 * down, 4 + 7 * across * down - 0.6 * Math.sin(across * 3)], side);
            mould.sheet(paper("#c2b698"), 3, 9, (across, down) => [44 - down * 88, side * (1.2 - across * 0.9), 4 - across * 13 * down], -side);
        }
    });

export const letterCard = (letter: string, tone: string): Mould =>
    model(`class card ${letter} ${tone}`, (mould) => facade(mould, 0, 0, 0, () => {
        mould.slab(paper("#d9c494"), [oblong(-23, -52, 23, 0, 5)], 0, 2.4, 1);
        mould.box(clay(tone), 0, -6.4, 2, 34, 4, 1.4, 0.8);
        mould.within(moved(0, 0, 3.4), () => lettered(mould, clay(tone), letter, 0, -28, 27, 2.6));
        mould.ball(gloss("#c4453a"), 0, -47.4, 3, 2, 2, 1.6);
    }));

const leaves: readonly (readonly Flat[])[] = [
    [[0, -17], [4, -9], [12, -12], [10, -4], [18, 0], [10, 4], [9, 11], [2, 8], [0, 15], [-2, 8], [-9, 11], [-10, 4], [-18, 0], [-10, -4], [-12, -12], [-4, -9]],
    softly([[0, -17], [8, -8], [9, 3], [0, 15], [-9, 3], [-8, -8]], 5),
];
export const leafGarland = (mould: Mould, spots: readonly Vec[], tones = ["#c9642c", "#d99a35", "#a8432e", "#8f8a3a", "#c98a2f"], seed = 1): void => {
    const line = flowing(spots, 8);
    mould.tube({ kind: "cloth", colour: "#b89a68" }, line, 1.2, 6);
    for (const [place, [x, y, z]] of line.entries()) if (place % 3 === 1) mould.within(placed(moved(x, y + 2, z), spun(-Math.PI / 2, 0), moved(0, 15), spun(0.5 * (luck(place, seed) - 0.5)), sized(0.9 + 0.3 * luck(place, seed + 1))), () => { mould.slab(paper(of(tones, place * 2 + seed)), [leaves[(place + seed) % 2]], 0, 1.4, 0.6); mould.tube(paper("#7a4a2c"), [[0, -14, 1.7], [0, 12, 1.6]], 0.7, 5); });
};

export const crayoned = (mould: Mould, lines: readonly (readonly Flat[])[], tone: string, back: string): void => {
    const [wide, high] = [152, 186];
    mould.sheet(paper("#dccba4"), 9, 11, (across, down) => [(across - 0.5) * wide, (down - 0.5) * high, 1 + 7 * Math.max(0, down - 0.72) * Math.sin(across * Math.PI) + 5 * Math.max(0, down - 0.8) * (across > 0.7 ? (across - 0.7) * 9 : 0)]);
    for (const [place, line] of lines.entries()) mould.tube({ kind: "felt", colour: tone }, line.map(([x, y]): Vec => [x, y, 3]), place ? 2.4 : 3, 6);
    for (let stroke = 0; stroke < 13; stroke++) mould.tube({ kind: "felt", colour: back }, [[-wide * 0.42 + 4 * luck(stroke, 3), high * 0.33 + stroke * 1.8, 2.2], [0, high * 0.33 + stroke * 1.8 - 3 + 5 * luck(stroke, 5), 2.4], [wide * 0.42 - 8 * luck(stroke, 4), high * 0.33 + stroke * 1.8, 2.2]], 1.3, 5);
    mould.ball(gloss("#c4453a"), 0, -high / 2 + 9, 5, 5, 5, 4);
};

export const chalkBoard = (mould: Mould, x: number, y: number, wide: number, high: number, seed: number, frame: string): void => {
    const wipes = Array.from({ length: 11 }, (_, place) => [luck(place, seed) * wide, luck(place, seed + 1) * high, 130 + 190 * luck(place, seed + 2), 26 + 24 * luck(place, seed + 3), 0.5 * luck(place, seed + 4) - 0.32, 26 * luck(place, seed + 5) - 13] as const);
    const base = "#1c4537";
    const [deep, dusty] = [colourOf(base), colourOf(mixed(base, "#d9e2cf", 0.3))];
    formed(mould, "paper", 91, 47, (across, down) => [x + across * wide, y + down * high, -5], (across, down) => {
        const dust = wipes.reduce((sum, [atX, atY, long, tall, turn, bend]) => {
            const [awayX, awayY] = [across * wide - atX, down * high - atY];
            const along = (awayX * Math.cos(turn) + awayY * Math.sin(turn)) / long;
            const aside = (awayY * Math.cos(turn) - awayX * Math.sin(turn) + bend * along * along * 2) / tall;
            return sum + 0.3 * Math.exp(-(along ** 4) - aside ** 4) * (0.75 + 0.5 * lumps(aside * 5, along, seed));
        }, 0.1 + 0.26 * smooth(0.82, 1, down));
        return blend(deep, dusty, Math.min(0.75, dust));
    }, false);
    const round = (grown: number, soft: number) => oblong(x - grown, y - grown, x + wide + grown, y + high + grown, soft);
    mould.slab({ kind: "painted", colour: frame }, [round(24, 24), round(0, 14)], -14, 14, 4);
    mould.slab({ kind: "painted", colour: mixed(frame, "#3a2214", 0.3) }, [round(9, 17), round(5, 16)], -2, 2.6, 0.8);
    for (const [atX, atY] of [[x - 12, y - 12], [x + wide + 12, y - 12], [x - 12, y + high + 12], [x + wide + 12, y + high + 12]]) mould.ball({ kind: "metal", colour: "#c39a4b" }, atX, atY, 0.6, 4, 4, 1.6);
};
export const chalkTray = (mould: Mould, x: number, z: number, wide: number, sponge: number, tone: string): void => {
    mould.box({ kind: "painted", colour: tone }, x + wide / 2, 16, z - 12, wide, 40, 12, 3);
    mould.box({ kind: "painted", colour: tone }, x + wide / 2, 35, z - 3, wide, 5, 7, 2);
    for (const [aside, long, turn, colour] of [[44, 36, 0.1, "#e2dccb"], [92, 22, -0.4, "#dcae4a"], [126, 30, 0.2, "#cf7f86"], [168, 13, 1, "#e2dccb"], [wide - 250, 26, -0.1, "#7fb3c9"]] as const) mould.within(placed(moved(x + aside, 20, z + 5), spun(turn), spun(Math.PI / 2, 1)), () => mould.lathe(clay(colour), 0, 0, -long / 2, eased([[0, 0], [5, 0], [4.6, long], [0, long]], 1.2), 12));
    mould.within(moved(x + sponge, 18, z), () => {
        mould.blob({ kind: "felt", colour: "#d9b45a" }, 0, 0, 9, 36, 14, 10, 0.1, 3, 5, 30);
        for (let hole = 0; hole < 16; hole++) mould.ball({ kind: "felt", colour: "#a57f35" }, -28 + 56 * luck(hole, 1), 11 + 2.4 * luck(hole, 3), 4 + 11 * luck(hole, 2), 1.6 + 1.6 * luck(hole, 4), 1.4, 1.4 + luck(hole, 5));
        for (const [aside, drop] of [[-14, 5], [12, 12]] as const) { mould.tube({ kind: "enamel", colour: "#8fb0a8" }, [[aside, 21, -3], [aside, 21.6, -4 - drop]], (share) => 0.8 + 1.1 * share, 8); mould.ball({ kind: "enamel", colour: "#a5c4bc" }, aside, 21.6, -5 - drop, 2.2, 2.1, 2.9); }
    });
};
export const slateOf = (mould: Mould, wide: number, high: number, frame: string): void => {
    mould.slab({ kind: "painted", colour: frame }, [oblong(-wide / 2, -high / 2, wide / 2, high / 2, 28), oblong(8 - wide / 2, 8 - high / 2, wide / 2 - 8, high / 2 - 8, 20)], 0, 9, 3);
    mould.slab(paper("#1d4636"), [oblong(5 - wide / 2, 5 - high / 2, wide / 2 - 5, high / 2 - 5, 23)], 0, 3, 0.4);
};
