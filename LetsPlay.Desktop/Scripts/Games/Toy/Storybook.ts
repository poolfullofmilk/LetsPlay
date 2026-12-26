import { sides } from "./Clay.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { every, facade, luck, skin, whole } from "./Props.ts";

const [own, other]: Skin[] = [1, 2].map((tint) => ({ kind: "paper", colour: "#ffffff", tint: tint as 1 | 2 }));
const [gold, wax]: Skin[] = [skin("metal", "#d9a545"), skin("clay", "#e3c9ae")];

export const starry = (x: number, y: number, reach: number, turn = 0): Flat[] => every(10, (tip): Flat => [x + Math.sin(turn + (tip / 10) * whole) * reach * (tip % 2 ? 0.48 : 1), y - Math.cos(turn + (tip / 10) * whole) * reach * (tip % 2 ? 0.48 : 1)]);
export const arched = (x: number, y: number, half: number, high: number): Flat[] => [[x + half, y], [x - half, y], ...every(7, (step): Flat => [x - Math.cos((step / 6) * Math.PI) * half, y - high - Math.sin((step / 6) * Math.PI) * half])];

const folded = (mould: Mould, wear: Skin, half: readonly Flat[], holes: readonly (readonly Flat[])[] = [], bend = 0.5): void => {
    for (const way of sides) mould.within(spun(way * bend, 1), () => {
        const turned = (loop: readonly Flat[]): Flat[] => loop.map(([x, y]) => [way * x, y]);
        mould.slab(wear, [half, ...holes].map(turned), -5, 5, 1, 2);
        for (const hole of holes) {
            const [midX, midY] = [0, 1].map((axis) => hole.reduce((sum, spot) => sum + spot[axis], 0) / hole.length);
            mould.slab({ kind: "glow", colour: "#ffc06a", glow: 0.26 }, [turned(hole.map(([x, y]) => [x * 1.4 - midX * 0.4, y * 1.4 - midY * 0.4]))], -10, 2, 0.2);
        }
    });
};

const crowns = [
    (half: number, high: number): Flat[] => [[0, -high], ...every(5, (tier): Flat[] => [[half * (0.4 + 0.15 * tier), -high * (0.82 - 0.17 * tier)], [half * (0.2 + 0.12 * tier), -high * (0.83 - 0.17 * tier)]]).flat(), [half * 0.1, -high * 0.1], [half * 0.1, 0], [0, 0]],
    (half: number, high: number): Flat[] => [...every(15, (step): Flat => { const turn = (step / 14) * Math.PI * 0.94; const reach = 1 + 0.09 * Math.sin(step * 1.8); return [Math.sin(turn) * half * reach, -high + half * 1.15 * (1 - Math.cos(turn) * reach)]; }), [half * 0.1, -high + half * 2.2], [half * 0.13, 0], [0, 0]],
    (half: number, high: number): Flat[] => [...every(13, (step): Flat => [half * Math.sin((step / 12) * Math.PI * 0.96) ** 0.8 * (1 + 0.1 * Math.sin(step * 2.4)), -high + (step / 12) * high * 0.86]), [half * 0.14, 0], [0, 0]],
];
const trees = [[0, 80, 430, 5], [1, 86, 430, 5], [2, 56, 450, 0], [0, 60, 156, 2], [1, 72, 124, 2], [1, 28, 84, 0]] as const;
export const paperTree = (variant: number): Mould =>
    model(`book tree${variant % 6}`, (mould) => {
        const [kind, half, high, count] = trees[variant % 6];
        const holes = every(count, (hole) => starry(half * (0.16 + 0.22 * luck(variant, hole)), -high * (0.24 + 0.115 * hole) - (kind ? high * 0.18 : 0), 4.5 + 3 * luck(hole, variant), luck(variant, hole + 4) * 2));
        facade(mould, 0, 0, 0, () => folded(mould, own, softly(crowns[kind](half, high), 3, false), holes, 0.42 + 0.2 * luck(variant, 8)));
    });
const towers = [[40, 420, 96], [34, 420, 108], [60, 380, 0], [44, 380, 138]] as const;
export const paperTower = (variant: number): Mould =>
    model(`book tower${variant % 4}`, (mould) => facade(mould, 0, 0, 0, () => {
        const [half, high, roof] = towers[variant % 4];
        const rim: Flat[] = roof ? [[0, -high], [half + 7, -high], [half + 7, -high + 13], [half, -high + 22]] : [[0, -high], [half * 0.3, -high], [half * 0.3, -high + 12], [half * 0.66, -high + 12], [half * 0.66, -high], [half + 7, -high], [half + 7, -high + 24], [half, -high + 34]];
        folded(mould, own, [...rim, [half, 0], [0, 0]], every(4, (row) => arched(half * (0.34 + 0.3 * luck(variant, row)), -high + 60 + row * (54 + 20 * luck(variant, row + 5)), half * 0.13, half * 0.3)));
        if (!roof) return;
        mould.within(moved(0, 0, 1.6), () => folded(mould, other, [...every(9, (step): Flat => [(half + 15) * (step / 8) ** 1.3, -high - roof + (step / 8) * (roof + 5)]), [0, -high + 9]]));
        mould.ball(gold, 0, -high - roof - 5, 0, 6);
    }));
const stag: readonly Flat[] = [[-26, 0], [-22, 0], [-19, -18], [-14, -26], [6, -25], [10, -16], [12, 0], [16, 0], [17, -20], [20, -32], [26, -44], [38, -49], [38, -53], [30, -57], [27, -63], [24, -57], [19, -53], [13, -42], [2, -39], [-16, -40], [-24, -43], [-27, -36], [-25, -28], [-28, -14]];
export const paperStag = (): Mould =>
    model("book stag", (mould) => facade(mould, 0, 0, 0, () => {
        mould.slab(own, [softly(stag, 2, true)], 0, 5, 1);
        for (const way of [0, 5]) for (const [x, y] of [[-9, -20], [2, -26], [12, -20]]) mould.tube(other, [[25 - way, -60, 2 - way], [25 - way + x * 0.5, -60 + y * 0.6, 2 - way], [25 - way + x, -60 + y, 3 - way]], 1.7, 5);
    }));
export const toadstool = (variant: number): Mould =>
    model(`book toadstool${variant % 3}`, (mould) => facade(mould, 0, 0, 0, () => {
        const [half, high] = ([[24, 44], [15, 27], [19, 36]] as const)[variant % 3];
        mould.slab(skin("paper", "#dccbd8"), [[[-half * 0.28, 0], [half * 0.28, 0], [half * 0.2, -high], [-half * 0.2, -high]]], 0, 4, 1);
        mould.slab({ kind: "glow", colour: "#ff8f9c", glow: 0.2 }, [arched(0, 2 - high, half, high * 0.12)], 2, 6, 3);
        for (const [x, up] of [[-0.4, 6], [0.3, 12], [0.62, 4]]) mould.ball(skin("paper", "#ffe3d0"), x * half, 2 - high - up, 8, half * 0.14, half * 0.14, 1.4);
    }));

const books = [[200, 158, 64], [176, 118, 46], [164, 52, 0]] as const;
export const oldBook = (variant: number): Mould =>
    model(`book old${variant % 3}`, (mould) => facade(mould, 0, 0, 0, () => {
        const [wide, high, cone] = books[variant % 3];
        const leather: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const outAt = (down: number) => 15 * Math.sqrt(Math.max(0, 1 - (2 * down - 1) ** 2));
        mould.box(skin("paper", "#dcc9b2"), 0, -high / 2, -130, wide - 8, high - 10, 128, 3);
        mould.sheet(leather, 9, 15, (across, down) => [(across - 0.5) * wide, -high + down * high, outAt(down)]);
        for (const up of [-high + 4, -4]) mould.box(leather, 0, up, -136, wide + 8, 9, 142, 4);
        for (const [band, share] of [-0.44, -0.37, 0.37, 0.44].entries()) mould.tube(band % 3 ? gold : skin("clay", "#5a3a3a"), every(11, (step): Vec => [share * wide, -high + 8 + (step / 10) * (high - 16), outAt(0.06 + step * 0.088) + 1]), band % 3 ? 1.6 : 3.4, 6);
        if (cone) mould.lathe(skin("metal", "#7d8292"), 0, -high / 2, 4, eased([[cone - 4, 8], [cone, 14], [cone + 7, 14], [cone + 10, 4]], 2), 60);
        else for (const way of [-1, 0, 1]) mould.slab(gold, [starry(way * 32, -high / 2, way ? 7 : 11)], 14, 2, 0.6);
    }));
export const quillPot = (): Mould =>
    model("book quillPot", (mould) => {
        mould.lathe(skin("glass", "#4f6fae"), 0, 0, 0, eased([[0, 0], [48, 0], [52, 26], [38, 46], [21, 52], [20, 62], [27, 65], [27, 71], [16, 71], [0, 66]], [0, 7, 16, 9, 4, 3, 3, 2, 2, 0]), 48);
        mould.lathe(gold, 0, 0, 12, eased([[49, 0], [54, 0], [54, 6], [49, 6]], 2), 48);
        const quill = (share: number): Vec => [8 + 92 * share ** 1.5, 8 + 26 * share, 50 + 292 * share];
        mould.tube(skin("clay", "#e6d2c0"), every(17, (step) => quill(step / 16)), (share) => 3.6 - 2.4 * share, 7);
        for (const way of sides) mould.sheet({ kind: "cotton", colour: way > 0 ? "#efefef" : "#ffffff", tint: 1 }, 6, 54, (across, down) => {
            const [x, y, z] = quill(0.22 + 0.78 * down);
            const reach = (way > 0 ? 38 : 28) * Math.sin(Math.PI * Math.min(1, 0.06 + down * 0.94) ** 0.75) ** 0.7 * (1 - 0.14 * Math.abs(Math.sin(down * 21 + way)) ** 8);
            return [x + way * across * reach, y + 5 * Math.sin(across * 2.2), z + across * reach * 0.62 - across * across * 6];
        }, way);
    });
export const dripCandle = (): Mould =>
    model("book candle", (mould) => {
        mould.lathe(gold, 0, 0, 0, eased([[0, 0], [66, 0], [72, 9], [66, 12], [42, 7], [0, 7]], [0, 3, 3, 2, 4, 0]), 54);
        mould.lathe(wax, 0, 0, 6, eased([[0, 0], [37, 0], [35, 120], [37, 138], [26, 141], [0, 130]], [0, 4, 30, 5, 5, 0]), 44);
        for (const [turn, high, wide] of [[1.2, 78, 8], [1.9, 112, 7], [0.5, 54, 9], [2.6, 66, 8], [1.55, 40, 6]] as const) mould.within(moved(Math.cos(turn) * 34, Math.sin(turn) * 34, 143 - high), () => { mould.tube(skin("clay", "#edd8bf"), [[0, 0, 0], [0, 0, high]], wide * 0.7, 8); mould.ball(skin("clay", "#edd8bf"), 0, 0, 0, wide, wide, wide * 1.4); });
        mould.tube(skin("clay", "#2a2733"), [[0, 0, 128], [2, 2, 150]], 2.6, 6);
    });
