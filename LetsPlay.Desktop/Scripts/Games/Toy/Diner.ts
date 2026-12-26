import { mixed } from "./Clay.ts";
import { flowing } from "./FieldCamp.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf, softly } from "./Outdoors.ts";
import { every, facade, lit, luck, skin, whole } from "./Props.ts";
import { lettered } from "./WestLand.ts";

export const oblong = (left: number, top: number, right: number, bottom: number, reach: number): Flat[] => softly([[left, top], [right, top], [right, bottom], [left, bottom]], reach, true);
export const [chrome, steel, leather, ivory, ink] = [skin("metal", "#a3a7b0"), skin("enamel", "#8c8983"), skin("clay", "#a02c25"), skin("clay", "#d9c8a2"), skin("clay", "#2a2f38")];

const arch = (half: number, foot: number): Flat[] => [[half, foot], ...every(23, (step): Flat => [Math.cos((step / 22) * Math.PI) * half, -128 - Math.sin((step / 22) * Math.PI) * half]), [-half, foot]];
export const tubesOf = (half: number): readonly Vec[] => arch(half, -14).map(([x, y]): Vec => [x, y, 34]);

export const jukeBox = (): Mould =>
    model("diner juke box", (mould) => facade(mould, 0, 0, 0, () => {
        mould.slab(skin("clay", "#5f2b1c"), [arch(68, 0)], -30, 58, 9);
        mould.slab(chrome, [arch(66, -8), arch(48, -8)], 26, 5, 2);
        for (const [half, tone, glow] of [[60.5, "#f08a12", 0.3], [53, "#e02a4a", 0.26]] as const) mould.tube(lit(tone, glow), tubesOf(half), 3.7, 8);
        mould.slab(lit("#e8962a", 0.3), [arch(47, -112)], 22, 3, 1);
        for (let ray = 0; ray < 9; ray++) mould.within(placed(moved(0, -122, 25), spun(-Math.PI / 2 + (ray - 4) * 0.33)), () => mould.slab(skin("clay", "#9c3a1c"), [[[12, -0.8], [44, -2.6], [44, 2.6], [12, 0.8]]], 0, 2, 0.6));
        mould.within(placed(moved(0, -138, 52), spun(0.9, 0)), () => { mould.lathe(ink, 0, 0, 0, eased([[0, 0], [31, 0], [31, 2.4], [0, 2.4]], 1), 34); for (const groove of [16, 22, 27]) mould.tube(skin("clay", "#4a4f5a"), ringOf(groove, 2.6, 32), 0.7, 4); mould.lathe(skin("clay", "#c5472f"), 0, 0, 2, eased([[0, 0], [10, 0], [10, 1.2], [0, 1.2]], 0.5), 20); mould.tube(chrome, [[36, -16, 0], [36, -16, 7], [18, 6, 5]], 1.6, 6); });
        mould.box(chrome, 0, -108, 24, 98, 7, 9, 3);
        mould.box(lit("#f0d9a4", 0.24), 0, -92, 24, 90, 24, 5, 2);
        for (let strip = 0; strip < 12; strip++) mould.box(skin("paper", strip % 5 === 2 ? "#cf6a4a" : "#efe3c4"), -35 + (strip % 6) * 14, strip < 6 ? -97 : -87, 28.6, 12, 7.4, 1.2, 0.5);
        for (let key = 0; key < 10; key++) mould.box(skin("clay", key % 5 ? "#d9c8a2" : "#c5392b"), -36 + key * 8, -73, 27, 6, 6, 5, 1.6);
        mould.slab(lit("#c9702a", 0.26), [oblong(-44, -66, 44, -14, 9)], 22, 4, 1);
        for (let bar = 0; bar < 7; bar++) mould.tube(chrome, [[-36 + bar * 12, -14, 28], [-36 + bar * 12, -52 - 10 * Math.sin(((bar + 0.5) / 7) * Math.PI), 28]], 2.1, 7);
        mould.tube(chrome, [[-46, -38, 28], [0, -30, 31], [46, -38, 28]], 2.4, 7);
        mould.box(chrome, 0, -5, -28, 140, 10, 62, 3);
    }));

export const pieBell = (): Mould =>
    model("diner pie bell", (mould) => {
        mould.lathe(skin("clay", "#d6c8ac"), 0, 0, 0, eased([[0, 0], [30, 0], [26, 4], [10, 9], [9, 17], [16, 21], [66, 22], [68, 26], [0, 27]], [0, 2, 4, 4, 3, 3, 2, 1.6, 0]), 44);
        mould.within(placed(moved(0, 0, 26), sized(2.9)), () => mould.lathe(skin("clay", "#c98a45"), 0, 0, 0, eased([[0, 0], [13, 0], [18.4, 6], [17.6, 7.6], [15, 6.4], [0, 6.4]], [0, 1, 1, 0.8, 0.6, 0]), 40));
        for (let crimp = 0; crimp < 26; crimp++) mould.ball(skin("clay", "#d59a52"), Math.cos((crimp / 26) * whole) * 50, Math.sin((crimp / 26) * whole) * 50, 47.4, 7.4, 6, 4.4);
        mould.lathe(skin("enamel", "#8f1622"), 0, 0, 43, eased([[0, 0], [45, 0], [44, 4], [0, 6]], 2), 36);
        for (let cherry = 0; cherry < 17; cherry++) { const [far, turn] = [41 * Math.sqrt((cherry + 0.5) / 17), cherry * 2.4]; mould.ball(skin("enamel", "#a81c28"), Math.cos(turn) * far, Math.sin(turn) * far, 48, 6.4, 6.4, 5); }
        for (let strip = -2; strip < 3; strip++) for (const way of [0, 1]) mould.within(placed(moved(0, 0, 51 + way * 1.6), spun(0.6 + way * 1.5)), () => { const half = Math.sqrt(47 ** 2 - (strip * 17) ** 2); mould.tube(skin("clay", "#d59a52"), every(7, (step): Vec => { const x = (step / 3 - 1) * half; return [x, strip * 17, 4 - ((x / 47) ** 2 + (strip / 2.7) ** 2) * 5]; }), 3.7, 6); });
        const bell = (turn: number, from: number, to: number, thick: number): void => mould.tube(skin("enamel", "#c9dcd8"), every(13, (step): Vec => { const up = from + ((to - from) * step) / 12; const far = 62 * Math.cos(Math.max(0, up - 0.35) * 1.27); return [Math.cos(turn) * far, Math.sin(turn) * far, 28 + 74 * Math.sin(up)]; }), (share) => 0.5 + thick * Math.sin(share * Math.PI), 6);
        for (const [turn, from, to, thick] of [[0, 0, 1.56, 1.1], [Math.PI, 0, 1.56, 1.1], [2.3, 0.2, 1.2, 3.4], [2.02, 0.34, 0.9, 1.6], [0.72, 0.16, 0.6, 2]] as const) bell(turn, from, to, thick);
        mould.tube(chrome, ringOf(62, 28, 48), 1.8, 6);
        mould.lathe(skin("enamel", "#c9dcd8"), 0, 0, 98, eased([[0, 0], [15, 0], [10, 4], [0, 5]], 1), 20);
        mould.ball(chrome, 0, 0, 108, 6.8, 6.8, 6.4);
    });

export const petrolPump = (): Mould =>
    model("diner petrol pump", (mould) => facade(mould, 0, 0, 0, () => {
        const [red, cream] = [skin("enamel", "#ab2f24"), skin("enamel", "#d8c9a4")];
        mould.box(skin("clay", "#6d6f7a"), 0, -3, -22, 60, 8, 46, 2);
        mould.slab(red, [oblong(-21, -62, 21, -6, 6)], -14, 28, 6);
        mould.slab(cream, [oblong(-21, -108, 21, -60, 9)], -14, 28, 6);
        mould.box(chrome, 0, -61, -15, 45, 3.6, 31, 1.4);
        mould.slab(lit("#ffe9b0", 0.5), [oblong(-14, -101, 14, -76, 3)], 13, 2.4, 0.8);
        for (const [y, wide] of [[-94, 20], [-86, 14]] as const) mould.box(ink, 0, y, 15, wide, 3, 1, 0.4);
        mould.box(skin("clay", "#d8c9a4"), 0, -36, 13.4, 26, 14, 1.6, 0.6);
        mould.lathe(chrome, 0, -108, 0, eased([[0, 0], [8, 0], [8, 3], [0, 3]], 1), 14);
        mould.within(placed(moved(0, -122, 0), spun(Math.PI / 2, 0)), () => mould.ball(lit("#fff0c4", 0.62), 0, 0, 0, 15, 8, 15));
        mould.box(skin("clay", "#c5392b"), 0, -122, 7.4, 17, 5, 1.6, 0.6);
        mould.tube(ink, flowing([[21, -70, 0], [33, -60, 4], [35, -30, 6], [28, -14, 6], [24, -34, 4], [23, -54, 2]], 5), 2.2, 7);
        mould.box(chrome, 23, -58, -3, 5, 15, 7, 1.6);
    }));

export const lorry = (): Mould =>
    model("diner lorry", (mould) => facade(mould, 0, 0, 0, () => {
        const paint = skin("enamel", "#a33026");
        mould.slab(skin("clay", "#b9b3a6"), [oblong(-66, -176, 66, -26, 10)], -90, 60, 6);
        mould.slab(paint, [softly([[-50, -40], [-46, -128], [-34, -142], [34, -142], [46, -128], [50, -40]], 7, true)], -30, 40, 7);
        for (const side of [-1, 1]) {
            mould.tube(chrome, [[side * 59, -30, 2], [side * 59, -168, 2]], 4.4, 10);
            mould.slab(skin("enamel", "#27344e"), [softly([[side * 3, -98], [side * 3, -126], [side * 36, -124], [side * 40, -98]], 3, true)], 9, 2.4, 1);
            mould.slab(paint, [softly([[side * 26, -10], [side * 26, -46], [side * 42, -56], [side * 60, -44], [side * 64, -10]], 7, true)], -4, 34, 7);
            mould.lathe(chrome, side * 45, -34, 28, eased([[0, 0], [11, 0], [11, 5], [0, 5]], 2), 22);
            mould.lathe(lit("#fff0c0", 0.7), side * 45, -34, 32, eased([[0, 0], [8, 0], [7, 3], [0, 4]], 1.4), 18);
            mould.box(ink, side * 48, -7, -8, 20, 14, 30, 4);
        }
        mould.box(skin("enamel", "#8a271f"), 0, -133, 8, 88, 7, 14, 3);
        mould.slab(chrome, [oblong(-25, -92, 25, -20, 7)], 10, 22, 3);
        for (let bar = 0; bar < 7; bar++) mould.box(ink, -18 + bar * 6, -56, 31, 2.8, 60, 2, 0.8);
        mould.box(chrome, 0, -14, 28, 136, 13, 10, 4);
        for (let lamp = 0; lamp < 5; lamp++) mould.ball(lit("#ffb03c", 0.8), -28 + lamp * 14, -145, -6, 3.6, 3, 3.6);
        mould.box(ivory, 0, -14, 37, 26, 7, 2, 0.8);
    }));

export const motelSign = (): Mould =>
    model("diner motel sign", (mould) => facade(mould, 0, 0, 0, () => {
        for (const side of [-1, 1]) mould.tube(steel, [[side * 34, 0, 0], [side * 34, -112, 0]], 2.4, 8);
        mould.slab(skin("enamel", "#22586a"), [oblong(-62, -114, 62, -78, 8)], -5, 10, 3);
        mould.within(moved(0, 0, 7), () => lettered(mould, lit("#e23c14", 0.3), "MOTEL", 0, -96, 22, 2.3));
        const bend = every(15, (step): Vec => { const turn = -0.2 + (step / 14) * 2.5; return [Math.cos(turn) * 52 - 8, -118 - Math.sin(turn) * 26, 2]; });
        mould.tube(skin("enamel", "#b03a2a"), bend, 6, 8);
        for (const [x, y] of bend.filter((_, step) => step % 2)) mould.ball(lit("#ffe09a", 0.8), x, y, 8, 2.8);
        mould.slab(skin("enamel", "#b03a2a"), [softly([[-66, -132], [-34, -136], [-46, -114]], 3, true)], -3, 9, 2);
    }));

export const plateStack = (count: number, seed = 0): Mould =>
    model(`diner plates ${count} ${seed}`, (mould) => {
        for (let plate = 0; plate < count; plate++) {
            const [x, z] = [1.6 * Math.sin(plate * 2.3 + seed), plate * 5];
            mould.lathe(skin("clay", "#ded3bd"), x, 0, z, eased([[0, 0], [30, 0], [56, 6], [57, 8.6], [40, 5], [0, 4]], [0, 2, 1, 1, 3, 0]), 40);
            mould.tube(skin("clay", "#b5443a"), ringOf(51, z + 6.8, 40).map(([atX, y, up]): Vec => [atX + x, y, up]), 1.1, 5);
        }
    });

export const squeezeBottle = (): Mould =>
    model("diner squeeze bottle", (mould) => {
        const body: Skin = { ...skin("clay", "#ffffff"), tint: 1 };
        mould.lathe(body, 0, 0, 0, eased([[0, 0], [15, 0], [16, 5], [15.4, 50], [11, 57], [0, 58]], [0, 2, 3, 6, 3, 0]), 26);
        mould.lathe(body, 0, 0, 57, eased([[0, 0], [12.4, 0], [12, 5], [4.6, 10], [2.2, 27], [0, 28]], [0, 1.4, 2, 3, 1, 0]), 22);
    });

export const napkinBox = (): Mould =>
    model("diner napkin box", (mould) => {
        mould.box(chrome, 0, 0, 0, 62, 34, 66, 6);
        mould.box(skin("paper", "#e2d8c4"), 0, 16.4, 9, 44, 3, 46, 1.4);
        mould.within(placed(moved(0, 18, 14), spun(-0.24, 0)), () => mould.box(skin("paper", "#ebe2cf"), 2, 1.6, 0, 40, 1.4, 36, 0.6));
    });

export const sugarCube = (): Mould => model("diner sugar cube", (mould) => mould.box(skin("sand", "#e9e0ce"), 0, 0, 0, 10, 10, 10, 1.6));

export const banquette = (count: number): Mould =>
    model(`diner banquette ${count}`, (mould) => facade(mould, 0, 0, 0, () => {
        const long = count * 34;
        for (let place = 0; place < count; place++) mould.box({ ...leather, colour: mixed("#a02c25", "#7f1f22", 0.4 * luck(place, 8)) }, -long / 2 + 17 + place * 34, -46, -18, 33, 76, 26, 12);
        mould.box(skin("clay", "#8a231f"), 0, -10, -8, long, 22, 52, 9);
        mould.box(chrome, 0, -88, -18, long + 6, 7, 26, 3);
    }));

export const dinerTable = (): Mould =>
    model("diner table", (mould) => {
        mould.lathe(chrome, 0, 0, 0, eased([[0, 0], [22, 0], [20, 3], [4, 6], [3.4, 52], [10, 56], [0, 56]], [0, 1, 1.4, 3, 2, 1, 0]), 22);
        mould.slab(skin("enamel", "#2f7d78"), [oblong(-52, -24, 52, 24, 12)], 56, 5, 2);
        for (const z of [57, 60]) mould.tube(chrome, [[-53, 0] as Flat, ...oblong(-53, -25, 53, 25, 12), [-53, 0] as Flat].map(([x, y]): Vec => [x, y, z]), 1.3, 6);
    });

export const milkShake = (): Mould =>
    model("diner milk shake", (mould) => {
        mould.lathe({ ...skin("clay", "#ffffff"), tint: 1 }, 0, 0, 0, eased([[0, 0], [9, 0], [8, 2.4], [2.6, 5], [3, 9], [8.4, 16], [12, 40], [12.6, 42], [0, 42]], [0, 1, 1, 1.4, 1.4, 3, 1, 0.8, 0]), 24);
        for (const [x, y, z, reach] of [[0, 0, 44, 11.4], [4, 2, 50, 8], [-2, -1, 55, 6]] as const) mould.blob(skin("clay", "#ece1cc"), x, y, z, reach, reach, reach * 0.6, 0.16, z, 2);
        mould.ball(skin("enamel", "#ab1d28"), -1, 1, 61, 3.8);
        for (const [tone, lean] of [["#c5392b", 8], ["#3a8a86", 14]] as const) mould.tube(skin("clay", tone), [[lean * 0.3, -2, 40], [lean, -3, 74]], 1.6, 6);
    });

export const griddle = (long: number): Mould =>
    model(`diner griddle ${long}`, (mould) => {
        mould.box(steel, 0, -150, 0, long, 300, 96, 5);
        mould.box(skin("enamel", "#3d3b40"), 0, -148, 95, long - 14, 288, 3, 1.2);
        mould.tube(chrome, [[-long / 2 + 12, 16, 74], [long / 2 - 12, 16, 74]], 4, 9);
        for (const x of [-long / 2 + 14, 0, long / 2 - 14]) mould.tube(chrome, [[x, 0, 74], [x, 16, 74]], 3, 7);
        for (let knob = 0; knob < 6; knob++) facade(mould, -long / 2 + 40 + (knob * (long - 80)) / 5, 0, 46, () => { mould.lathe(chrome, 0, 0, 0, eased([[0, 0], [14, 0], [14, 3], [0, 3]], 1), 20); mould.lathe(leather, 0, 0, 3, eased([[0, 0], [10.6, 0], [9.6, 9], [0, 10]], 2), 18); mould.box(ivory, 0, -5, 11, 2.4, 8, 2.4, 0.8); });
    });

export const fryer = (): Mould =>
    model("diner fryer", (mould) => {
        mould.box(steel, 0, -78, 0, 112, 156, 96, 5);
        mould.box(ink, 0, -74, 94, 94, 130, 4, 3);
        facade(mould, 0, 0, 48, () => { mould.lathe(chrome, 0, 0, 0, eased([[0, 0], [15, 0], [15, 3], [0, 3]], 1), 20); mould.lathe(lit("#ffb45a", 0.5), 0, 0, 3, eased([[0, 0], [7, 0], [6, 4], [0, 5]], 1), 16); });
        for (const x of [-34, 34]) mould.tube(chrome, [[x, -30, 94], [x, -30, 150]], 2.6, 7);
        mould.tube(chrome, oblong(-40, -58, 40, -2, 8).concat([[-40, -30]]).map(([x, y]): Vec => [x, y, 134]), 2.6, 7);
        for (let wire = 0; wire < 9; wire++) mould.tube(chrome, [[-36 + wire * 9, -2, 134], [-34 + wire * 8.5, -6, 104]], 1.3, 5);
        for (const z of [106, 119]) mould.tube(chrome, [[-37, -4, z], [37, -4, z]], 1.3, 5);
        mould.box(skin("clay", "#b97a22"), 0, -30, 104, 68, 46, 28, 6);
        for (let fry = 0; fry < 40; fry++) mould.within(placed(moved(-32 + (fry % 10) * 7, -48 + Math.floor(fry / 10) * 12, 122 + 8 * luck(fry, 3)), spun(luck(fry, 1) * 3), spun(0.12 + 0.5 * luck(fry, 2), 1)), () => mould.box(skin("clay", ["#e0a63c", "#d3922c", "#e8b552"][Math.floor(luck(fry, 6) * 3)]), 0, 0, 0, 7.4, 7.4, 40, 2));
        mould.tube(chrome, [[0, -2, 132], [0, 24, 138], [0, 44, 138]], 3, 8);
        mould.tube(leather, [[0, 28, 138], [0, 54, 138]], 5.4, 9);
    });
