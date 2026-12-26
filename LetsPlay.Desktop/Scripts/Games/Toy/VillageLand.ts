import type { Pillar, Rectangle } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { seeded } from "../Random.ts";
import { ease } from "../Theme.ts";
import { sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { person } from "./Folk.ts";
import { flatToy, showToy } from "./Front.ts";
import { froth } from "./Isle.ts";
import { thatched } from "./LavaLagoonModels.ts";
import { flower, model, roofed, tuft, walled, windowed } from "./Models.ts";
import type { Flat, Mould, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { archway, blade, facade, luck, petalled, reed, skin, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";
import { rounded } from "./Trains.ts";
import { millWheel } from "./WoodLand.ts";

const even = (place: number, step = 0.618034): number => (place * step) % 1;

export const waterMill = (): Mould =>
    model("village waterMill", (mould) => {
        const [wide, deep] = [98, 50];
        mould.box(skin("stone", "#cbb48c"), 0, 0, -6, wide, deep, 68, 5);
        for (let block = 0; block < 44; block++) mould.box(skin("stone", ["#b9a27a", "#dcc8a0", "#c2a981", "#d2bd95"][block % 4]), (even(block) - 0.5) * 90, deep / 2 - 0.9 + (block % 11) * 0.08, 1 + 52 * even(block, 0.382), 8 + 6 * even(block, 0.77), 2.6, 4.6, 1);
        facade(mould, -25, deep / 2 + 0.4, 0, () => {
            mould.slab(skin("wood", "#8d6a48"), [archway(20, 29)], 0, 1.8, 0.7);
            mould.slab(skin("painted", "#4f7f78"), [archway(15, 26)], 1.4, 1.6, 0.6);
        });
        mould.ball(skin("metal", "#d9b45a"), -20.6, deep / 2 + 4, 11, 1.1);
        for (const [x, up] of [[-40.5, 11], [-3, 12], [-24, 38], [18, 40]]) windowed(mould, x, deep / 2 + 0.6, up, 10, 12, x < -10);
        for (const [x, tone] of [[-40.5, "#e58aa0"], [-3, "#f2c14a"]] as const) for (let bloom = 0; bloom < 5; bloom++) mould.ball(skin("clay", bloom % 2 ? "#6f9e4c" : tone), x - 5 + bloom * 2.5, deep / 2 + 4, 10 + (bloom % 2), 2, 1.8, 1.8);
        const thatch = (across: number, down: number): Vec => {
            const [turnX, turnY] = [Math.cos(across * whole), Math.sin(across * whole)];
            const square = (Math.abs(turnX) ** 5 + Math.abs(turnY) ** 5) ** -0.2;
            const x = turnX * square * (28 + (wide / 2 - 17) * down);
            const brow = turnY > 0 ? Math.exp(-(((x + 24) / 11) ** 2)) + Math.exp(-(((x - 18) / 11) ** 2)) : 0;
            return [x, turnY * square * (deep / 2 + 10) * down, 104 - 46 * down ** 1.3 + 8 * brow * down ** 4];
        };
        thatched(mould, 6, thatch, 112);
        for (let bundle = 0; bundle < 9; bundle++) mould.box({ kind: "wood", colour: bundle % 2 ? "#ffffff" : "#e6e6e6", tint: 1, along: 1 }, bundle * 7.4 - 29.6, 0, 98, 7.8, 17 + 3 * (bundle % 2), 8, 3.4);
        mould.box(skin("stone", "#b0674a"), 27, -6, 84, 12, 11, 34, 1.6);
        mould.box(skin("stone", "#8f5039"), 27, -6, 116, 15, 14, 4, 1.4);
        for (const x of [24, 30]) mould.post(skin("clay", "#c98358"), x, -6, 119, 2.6, 8, 0.8);
    });

export const weepingWillow = (): Mould =>
    model("village weepingWillow", (mould) => {
        const bark = skin("stone", "#8b7355");
        mould.tube(bark, [[2, 4, -4], [4, 2, 18], [-1, 0, 40], [0, 0, 62]], (share) => 8.6 - 3.4 * share + 6 * (1 - share) ** 6, 14);
        for (let bough = 0; bough < 8; bough++) mould.tube(bark, [0, 0.4, 0.75, 1].map((share): Vec => { const turn = bough * 0.785 + 0.5 * luck(bough, 3); return [Math.cos(turn) * 44 * share, Math.sin(turn) * 44 * share, 44 + 30 * Math.sin(share * 1.5)]; }), (share) => 4 - 2.8 * share, 7);
        const spots = [0, 0.14, 0.3, 0.46, 0.64, 0.82, 1];
        for (let strand = 0; strand < 210; strand++) {
            const [turn, out] = [strand * 2.39996, Math.sqrt((strand + 0.5) / 210)];
            const [long, swing] = [(34 + 62 * even(strand)) * (0.4 + 0.6 * out), 0.3 * (luck(strand, 5) - 0.5)];
            mould.tube({ kind: "foliage", colour: ["#ffffff", "#e7efc6", "#d2e3a6", "#f3f6d6"][strand % 4], tint: 1 }, spots.map((share): Vec => {
                const reach = 1 + 69 * out * (0.62 + 0.38 * Math.sin(Math.min(1, share * 1.8) * 1.571)) + 5 * share;
                return [Math.cos(turn + swing * share) * reach, Math.sin(turn + swing * share) * reach, 104 - 30 * out * out + 7 * Math.sin(share * 2.2) - long * share ** 1.5];
            }), (share) => 0.8 + 3.7 * Math.sin((0.12 + 0.8 * share) * Math.PI), 6);
        }
    });

export const swanHouse = (): Mould =>
    model("village swanHouse", (mould) => {
        const [board, trim] = [skin("painted", "#ddd3b8"), skin("painted", "#f3ecd9")];
        for (let slat = 0; slat < 7; slat++) mould.box(skin("wood", slat % 2 ? "#a97c50" : "#94693f"), slat * 8.4 - 25.2, 3, 0, 7.9, 46, 5, 1.2);
        mould.within(moved(0, -3, 5), () => {
            walled(mould, 42, 30, 22, 17, board);
            for (let row = 0; row < 5; row++) mould.box(skin("painted", "#c6bb9d"), 0, 15.4, 3.6 + row * 4.6, 41, 1, 0.9, 0.3);
            roofed(mould, 42, 30, 22, 17, skin("wood", "#6f8a78"), 5, 5);
            for (const side of sides) mould.box(trim, side * 20.4, 15.4, 0, 2.8, 2.6, 23, 0.8);
            facade(mould, 0, 15.6, 0, () => {
                mould.slab(trim, [archway(21, 24)], 0, 1.8, 0.7);
                mould.slab(skin("clay", "#3a3230"), [archway(16, 21)], 1.1, 1.2, 0.4);
            });
            for (const side of sides) mould.ball(skin("clay", "#c8604c"), side * 1.5, 16.4, 29, 2.2, 1, 2.2);
        });
        for (let straw = 0; straw < 26; straw++) { const turn = straw * 2.4; mould.tube(skin("wood", straw % 2 ? "#dcc27e" : "#c4a55e"), [[Math.cos(turn) * 4, 18 + 5 * even(straw), 6], [Math.cos(turn) * 13, 19 + 8 * even(straw), 6]], 0.9, 5); }
    });

export const daffodils = (variant: number): Mould =>
    model(`village daffodils ${variant % 4}`, (mould) => {
        for (let stem = 0; stem < 5 + (variant % 3); stem++) {
            const [turn, out, high] = [stem * 2.4 + variant, 2.4 + 7 * even(stem + variant * 5), 11 + 6 * even(stem + variant, 0.382)];
            const [x, y] = [Math.cos(turn) * out, Math.sin(turn) * out];
            mould.tube(skin("clay", "#6f9a48"), [[x * 0.4, y * 0.4, 0], [x * 0.8, y * 0.8, high * 0.6], [x, y, high]], 0.8, 5);
            for (const side of sides) blade(mould, skin("clay", side > 0 ? "#5f8f44" : "#7ba64e"), x * 0.5, y * 0.5, 0, turn + side * 0.8, 6, 9, 2.2);
            mould.within(placed(moved(x, y, high), spun((even(stem, 0.77) - 0.5) * 1.4), spun(-0.7, 0)), () => {
                petalled(mould, skin("clay", stem % 4 === 3 ? "#f6edc2" : "#f2cb3c"), 6, 2.7, 0, 2.5, 1.5, 0.6);
                mould.lathe(skin("clay", "#efae35"), 0, 0, 0, eased([[0, 0], [1.1, 0], [1.7, 3], [1, 2.8], [0, 1]], 0.3), 12);
            });
        }
    });

export const wicket = (): Mould =>
    model("village wicket", (mould) => {
        for (const x of [-3.6, 0, 3.6]) mould.post(skin("wood", "#e0bd80"), x, 0, 0, 1.1, 19, 0.6);
        for (const side of sides) mould.tube(skin("wood", "#c99a58"), [[side * 0.3, 0, 19.4], [side * 3.4, 0, 19.4]], 0.8, 6);
    });
export const batsman = (toys: Diorama, x: number, y: number, size: number, z: number): void => {
    const white = "#eee7d4";
    toys.put(person({ legs: "stand", wears: "trousers", shirt: white, trousers: white, shoes: "#d9d0ba", head: "cap", hat: "#3f6b58", hands: [[[9, 5, 15], [5, 9, 12]], [[7, 4, 15], [3, 9.6, 12]]] }), x, y, { size, z, turn: 0.5 });
    toys.upright(x, y, z, () => toys.loose.within(placed(sized(size), spun(0.5)), () => {
        for (const side of sides) toys.loose.box(skin("painted", "#f3eddd"), side * 2.8, 3.6, 1, 4.6, 2.6, 10, 1.2);
        toys.loose.within(placed(moved(6.4, 10, 13), spun(2.6, 1), spun(0.35, 0)), () => {
            toys.loose.post(skin("clay", "#4a3a36"), 0, 0, -4, 1, 8, 0.4);
            toys.loose.box(skin("wood", "#e2c48e"), 0, 0, 3.6, 5, 1.8, 17, 0.8);
        });
    }));
};

export const floatLog = (long: number, thick: number): Mould =>
    model(`village log ${long} ${thick}`, (mould) => {
        const [half, reach] = [long / 2, thick / 2 - 1];
        mould.within(sized(1, 1, 0.62), () => {
            mould.tube(skin("wood", "#795a40"), Array.from({ length: 27 }, (_, step): Vec => [(step / 13 - 1) * (half - 4), 0, 0]), (share) => reach - 0.9 + 0.9 * Math.sin(share * 47 + 1), 22);
            for (let ridge = 0; ridge < 9; ridge++) { const [from, turn] = [(even(ridge) - 0.5) * (long - 80), 0.3 + 2.5 * even(ridge, 0.382)]; mould.tube(skin("wood", ridge % 2 ? "#5f4431" : "#936f50"), [-1, 0, 1].map((step): Vec => [from + step * 24, Math.cos(turn) * reach, Math.sin(turn) * reach]), (share) => 0.4 + 1.8 * Math.sin(share * Math.PI), 6); }
            for (const side of sides) mould.within(placed(moved(side * (half - 5), 0, 0), spun(side * 1.5708, 1)), () => {
                mould.lathe(skin("wood", "#cfa673"), 0, 0, 0, eased([[0, 0], [reach - 0.6, 0], [reach - 1.6, 5], [0, 5]], 1.4), 26);
                for (const out of [0.3, 0.62]) mould.lathe(skin("wood", "#a87d50"), 0, 0, 4.7, eased([[reach * out, 0], [reach * out + 1.2, 0], [reach * out + 1.2, 0.7], [reach * out, 0.7]], 0.2), 22);
            });
        });
        for (let moss = 0; moss < 5; moss++) mould.blob(skin("grass", moss % 2 ? "#7fae4c" : "#93bb58"), (even(moss + long / 90) - 0.5) * (long - 60), 3 - 9 * even(moss, 0.382), reach * 0.5, 13 + 6 * even(moss), 7, 3.6, 0.3, moss * 3, 1.6, 12);
        mould.tube(skin("wood", "#795a40"), [[half * 0.36, 2, 6], [half * 0.4, 3, 15], [half * 0.46, 4, 19]], (share) => 3.4 - share, 8);
        for (let cap = 0; cap < 3; cap++) { mould.post(skin("clay", "#efe2c6"), -half * 0.52 + cap * 6, 4 - (cap % 2) * 7, reach * 0.52, 1.2, 5, 0.4); mould.ball(skin("clay", "#d98a4a"), -half * 0.52 + cap * 6, 4 - (cap % 2) * 7, reach * 0.52 + 5, 3.6, 3.6, 2.2); }
    });

export const swimRaft = (tone: string, isBare: boolean): Mould =>
    model(`village raft ${tone} ${isBare}`, (mould) => {
        for (const x of [-50, 50]) mould.within(placed(moved(x, 53, -8), spun(1.5708, 0)), () => mould.lathe(skin("enamel", "#5f7f8c"), 0, 0, 0, eased([[0, 0], [12, 0], [12, 30], [13.4, 33], [12, 36], [12, 70], [13.4, 73], [12, 76], [12, 106], [0, 106]], 2), 20));
        for (let slat = 0; slat < 7; slat++) mould.box(skin("wood", ["#c39a68", "#b0855a", "#cda878"][slat % 3]), slat * 22.2 - 66.6, 0, 3, 21.2, 107 - (slat % 2), 6, 1.8);
        for (let stripe = 0; stripe < 5; stripe++) mould.sheet(skin("cloth", stripe % 2 ? "#efe6d2" : tone), 4, 14, (across, down) => { const [x, y] = [-52 + (stripe + across) * 11, -36 + down * 70]; return isBare ? [-y * 0.96 + 24, x + 28, 10 + 0.9 * Math.sin(down * 9 + stripe * 0.4)] : [x, y, 10 + 0.9 * Math.sin(down * 9 + stripe * 0.4)]; });
        for (let part = 0; part < (isBare ? 0 : 8); part++) mould.tube(skin("enamel", part % 2 ? "#efe6d2" : tone), Array.from({ length: 7 }, (_, step): Vec => { const turn = ((part + step / 6) / 8) * whole; return [44 + Math.cos(turn) * 15, -12 + Math.sin(turn) * 15, 13]; }), 5, 9);
        for (const x of [20, 34]) mould.tube(skin("metal", "#b9c0c2"), [[x, 48, 9], [x, 49, 16], [x, 55, 17], [x, 56, 6]], 1.4, 7);
    });

export const twigNest = (colour: string): Wanted => flatToy(`village nest ${colour}`, [146, 146], (mould) => {
    mould.lathe(skin("felt", "#7a5d42"), 0, 0, -3, eased([[0, 0], [65, 0], [66, 8], [57, 14], [47, 7], [0, 3]], [0, 1, 4, 4, 4, 0]), 64);
    mould.lathe(skin("felt", "#cdb27a"), 0, 0, 0, eased([[0, 2.4], [40, 4], [48.5, 9]], 1), 48);
    for (let twig = 0; twig < 150; twig++) {
        const [turn, out, up, long, bent] = [twig * 2.4, 50 + 14 * even(twig), 4 + 10 * even(twig, 0.382), 0.16 + 0.16 * even(twig, 0.77), 7 * (even(twig, 0.29) - 0.5)];
        mould.tube(skin("wood", ["#8d6a48", "#6f5138", "#a98259", "#c09a68"][twig % 4]), [-1, -0.35, 0.35, 1].map((share): Vec => [Math.cos(turn + share * long) * (out + bent * share), Math.sin(turn + share * long) * (out + bent * share), up + 2.4 * (1 - share * share)]), 1.5, 5);
    }
    for (let straw = 0; straw < 46; straw++) { const [turn, out, way] = [straw * 2.4, 42 * Math.sqrt(even(straw)), straw * 1.7]; const [x, y] = [Math.cos(turn) * out, Math.sin(turn) * out]; mould.tube(skin("wood", straw % 3 ? "#e3cb8c" : "#b4955a"), [[x - Math.cos(way) * 8, y - Math.sin(way) * 8, 5.6], [x + Math.cos(way) * 8, y + Math.sin(way) * 8, 5]], 0.8, 4); }
    const band = skin("cloth", colour);
    mould.tube(band, ringOf(66.4, 8, 72), 3.6, 9);
    for (let wrap = 0; wrap < 10; wrap++) mould.within(spun((wrap / 10) * whole + 0.3), () => mould.sheet(band, 7, 4, (along, across) => { const out = 67 - along * 20; return [out, (across - 0.5) * 8 + along * 5, 9 + 10 * Math.sin(Math.min(1, along * 1.15) * Math.PI) ** 0.7]; }, -1));
    mould.within(placed(moved(44, 44, 17), spun(-0.785)), () => {
        for (const side of sides) {
            mould.within(placed(moved(side * 8.4, 0, 0), spun(side * -0.24)), () => mould.lathe(band, 0, 0, -2.4, eased([[3.6, 0], [8.4, 0], [8.4, 4.8], [3.6, 4.8], [3.6, 0]], 1.6), 20));
            mould.sheet(band, 8, 3, (along, across) => [side * (2 + along * 9), 2 + along * 17, 1.4 + (across - 0.5) * 6 * side + Math.sin(along * 6)], side);
        }
        mould.ball(band, 0, 0, 1.4, 4, 4, 3.6);
    });
});

export const duckBeats = 4;
const swayOf = (beat: number): number => Math.sin((beat / duckBeats) * whole);
const ink = skin("clay", "#2e2a30");
export const motherDuck = (beat: number): Wanted => flatToy(`village mother ${beat}`, [122, 72, 0, -4], (mould) => {
    const [down, bill] = [skin("clay", "#e9dcc2"), skin("clay", "#ea9a34")];
    mould.within(placed(moved(-38, 0, 1), spun(0.2 * swayOf(beat))), () => { for (const feather of [-1, 1, 0]) mould.within(spun(feather * -0.2), () => mould.ball(skin("clay", feather ? "#6f4e38" : "#8a6245"), -5, 0, feather ? 0 : 1.6, 14, 4.8, 3.6)); });
    mould.ball(down, -5, 0, 0, 36, 25, 17);
    for (const side of sides) mould.within(placed(moved(-10, side * 15, 5), spun(side * (0.14 + 0.04 * swayOf(beat + 1)))), () => {
        for (const [back, aside, long, wide, up, tone] of [[-8, 1, 23, 8.6, 0, "#6f4e38"], [-3, 0.4, 19, 8, 3.4, "#8f6748"], [3, -0.4, 13.6, 7, 6, "#b08a62"]] as const) mould.ball(skin("clay", tone), back, side * aside, up, long, wide, 5.4);
    });
    mould.ball(down, 21, 0, 6, 13, 10.4, 10);
    mould.within(placed(moved(34, 0, 12), spun(-0.12 * swayOf(beat))), () => {
        mould.ball(bill, 13, 0, -2, 11, 6.6, 3.6);
        mould.ball(down, 0, 0, 0, 14, 12.4, 12);
        for (const side of sides) mould.ball(ink, 7, side * 6.6, 7.4, 2.2, 2.2, 1.8);
    });
});
export const duckKid = (beat: number): Wanted => flatToy(`village kid ${beat}`, [46, 30, 0, 1], (mould) => {
    const [fluff, wing] = [skin("clay", "#f6bf2f"), skin("clay", "#e39a2a")];
    mould.within(placed(moved(-12, 0, 0), spun(0.3 * swayOf(beat))), () => mould.ball(fluff, -1.6, 0, 1, 6, 3.6, 3));
    mould.ball(fluff, -2, 0, 0, 13, 10.4, 8.4);
    for (const side of sides) mould.within(placed(moved(-4, side * 7.4, 4), spun(side * 0.2 * (1 + swayOf(beat + 1)))), () => mould.ball(wing, -1, 0, 0, 7.6, 3, 3.4));
    mould.ball(skin("clay", "#e8802e"), 17, 0, 4, 5, 3.6, 2);
    mould.ball(skin("clay", "#fbcd4c"), 9, 0, 6, 8.2, 8, 8);
    for (const side of sides) mould.ball(ink, 12, side * 4.2, 11, 1.6, 1.6, 1.2);
});
const damselfly = (tone: string, beat: number): Wanted => flatToy(`village damselfly ${tone} ${beat}`, [50, 42, 0, -2], (mould) => {
    for (const x of [5, -3]) for (const side of sides) mould.within(placed(moved(x, 0, 3), spun(side * (x > 0 ? 0.24 : -0.2) * (beat ? 0.5 : 1.3))), () => mould.ball(skin("glass", "#cfe6ea"), 0, side * 10.4, 0, 3.4, 9.6, 0.7));
    mould.tube(skin("enamel", tone), [[9, 0, 2], [2, 0, 3], [-10, 0, 2], [-24, 0, 1]], (share) => 2.8 - 1.3 * share, 8);
    mould.ball(skin("enamel", tone), 11, 0, 2.6, 3.8, 4.4, 3.4);
});

export const softly = (spots: readonly Flat[]): Flat[] => spots.flatMap((spot, place) => {
    const [before, after] = [spots.at(place - 1)!, spots[(place + 1) % spots.length]];
    return [0, 0.2, 0.4, 0.6, 0.8].map((share): Flat => { const part = (axis: 0 | 1) => (1 - share) ** 2 * (before[axis] + spot[axis]) * 0.5 + 2 * share * (1 - share) * spot[axis] + share ** 2 * (spot[axis] + after[axis]) * 0.5; return [part(0), part(1)]; });
});
export const layBoulder = ({ loose }: Diorama, { x, y, radius }: Pillar, which: number): void => {
    const tone = ["#9c968a", "#a89d88", "#8d8f8c"][which % 3];
    loose.blob({ kind: "stone", colour: tone }, x, y, -3, radius * 1.03, radius * 1.03, radius * 0.4, 0.1, x + y, 2.2, 30);
    loose.blob({ kind: "stone", colour: tone }, x + radius * 0.14, y - radius * 0.1, radius * 0.16, radius * 0.72, radius * 0.66, radius * 0.5, 0.24, x - y, 1.7, 26);
    loose.blob({ kind: "stone", colour: "#b5ac98" }, x - radius * 0.52, y + radius * 0.4, radius * 0.1, radius * 0.38, radius * 0.32, radius * 0.3, 0.24, y, 1.7, 18);
    for (let patch = 0; patch < 4; patch++) loose.blob({ kind: "grass", colour: patch % 2 ? "#7fae4c" : "#96bd5a" }, x + (luck(patch, x) - 0.6) * radius * 1.1, y + (luck(patch, y) - 0.4) * radius * 0.9, radius * 0.4, radius * 0.3, radius * 0.22, radius * 0.1, 0.4, patch + x, 1.8, 12);
    froth(loose, Array.from({ length: 36 }, (_, step): Flat => [x + Math.cos(step * 0.1745) * (radius + 3), y + Math.sin(step * 0.1745) * (radius + 3)]), 0.2, 0.8, (share) => 0.5 + 1.6 * Math.max(0, Math.sin(share * 25 + x)), true, "#cfddb8");
};
export const layReeds = (toys: Diorama, { x, y, width, height }: Rectangle): void => {
    const [middleX, middleY, isFlat, long, thick] = [x + width / 2, y + height / 2, width > height, Math.max(width, height), Math.min(width, height)];
    const plot = (grown: number): Flat[] => rounded([[x - grown, y - grown], [x + width + grown, y - grown], [x + width + grown, y + height + grown], [x - grown, y + height + grown]], 22);
    toys.loose.slab({ kind: "sand", colour: "#85744a" }, [plot(0)], -8, 10, 3);
    toys.loose.slab({ kind: "grass", colour: "#76a647" }, [plot(-4)], -4, 9, 4);
    const random = seeded(Math.round(x + y));
    const count = Math.round((width * height) / 190);
    const roots = Array.from({ length: count }, (_, at): Flat => { const along = ((at + 0.5) / count) * (long - 30) - (long - 30) / 2; const aside = (((at * 0.618) % 1) - 0.5) * (thick - 22); return isFlat ? [middleX + along, middleY + aside] : [middleX + aside, middleY + along]; });
    for (const [at, [rootX, rootY]] of roots.entries()) if (at % 4) toys.put(tuft(), rootX, rootY, { size: 1.7 + 1.1 * random(), turn: random() * 6, z: 3, tint: ["#8fbf52", "#74a845", "#a4cc62", "#5f9640"][(at + (at >> 2)) % 4] }); else toys.put(reed(at >> 2), rootX, rootY, { size: 0.5 + 0.34 * random(), turn: random() * 6, z: 3 });
    for (let bloom = 0; bloom < count / 11; bloom++) { const [rootX, rootY] = roots[(bloom * 11 + 2) % count]; toys.put(flower(bloom), rootX + 5, rootY + 6, { size: 1.2 + 0.3 * random(), tint: "#f0cf45", z: 8 }); }
};

const wheels = 8;
const turning = Array.from({ length: wheels }, (_, step) => flatToy(`village wheel ${step}`, [82, 82], (mould) => mould.within(sized(0.44), () => millWheel(mould, (step / wheels) * (Math.PI / 8)))));
const spills = [0, 1, 2].map((step) => flatToy(`village spill ${step}`, [76, 24], (mould) => {
    for (const reach of [0.5, 0.8, 1]) froth(mould, Array.from({ length: 30 }, (_, at): Flat => [Math.cos(at * 0.2094) * 32 * reach, Math.sin(at * 0.2094) * 8 * reach]), 0, 1, (share) => 0.4 + 2.6 * Math.max(0, Math.sin(share * 31 + step * 2.1 + reach * 9)), true);
}));
export const drawMill = (context: CanvasRenderingContext2D, x: number, y: number, now: number): void => {
    showToy(context, turning[Math.floor(now / 95) % wheels], x, y, { others: () => turning });
    context.save();
    context.globalAlpha *= 0.7;
    showToy(context, spills[Math.floor(now / 170) % spills.length], x + 2, y + 29, { size: 0.74, others: () => spills });
    context.restore();
};
const winged = new Map<string, Wanted[]>();
export const drawDamselfly = (context: CanvasRenderingContext2D, tone: string, spots: readonly Flat[], now: number): void => {
    const poses = winged.get(tone) ?? [0, 1].map((beat) => damselfly(tone, beat));
    winged.set(tone, poses);
    const time = now / 2300;
    const [before, from, to] = [-1, 0, 1].map((step) => spots[(Math.floor(time) + step + spots.length) % spots.length]);
    const gone = ease(clamp((time % 1) * 5 - 4, 0, 1));
    const [was, next] = [Math.atan2(from[1] - before[1], from[0] - before[0]), Math.atan2(to[1] - from[1], to[0] - from[0])];
    const turn = was + Math.atan2(Math.sin(next - was), Math.cos(next - was)) * ease(clamp((time % 1) * 5 - 2.8, 0, 1));
    showToy(context, poses[Math.floor(now / 60) % 2], from[0] + (to[0] - from[0]) * gone + 3 * Math.sin(now / 260), from[1] + (to[1] - from[1]) * gone + 4 * Math.sin(now / 340), { turn, others: () => poses });
};
