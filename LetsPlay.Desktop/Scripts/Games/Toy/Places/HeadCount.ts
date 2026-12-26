import { clamp } from "../../Geometry.ts";
import { duckling, frog, heron, mouse, rabbit } from "../Beasts.ts";
import { bone, both, clay, egg, eyes, gloss, sculpt } from "../Clay.ts";
import { isNight } from "../Focus.ts";
import type { Place, Spot } from "../Front.ts";
import { Front, skies, standing } from "../Front.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { covePalm } from "../IsleModels.ts";
import { hibiscus, hutOnStilts } from "../LagoonLand.ts";
import { bamboo, banana, fern } from "../LostTempleModels.ts";
import { bush, curve, model, tuft } from "../Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { of, sheaves } from "../Outdoors.ts";
import { blade, brass, fieldstone, lily, luck, timber, whole } from "../Props.ts";
import { drawBank } from "../Smoke.ts";
import { hatOf } from "../Tokens.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { drawToy, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const skin = (kind: Kind, colour: string, along?: 1 | 2): Skin => ({ kind, colour, along });

const far = 2600;
const lanes = [892, 762, 632, 502, 372];
const banks = [28, 26, 23, 20];
export const bali = new Front({ foot: 892, horizon: 290, sky: { ...skies.day, bands: ["#6d9fd6", "#a5c8e2", "#f0d2b8", "#ffe3b4"], haze: "#e6d3bf", reach: 6400, cloud: "#ffe9dc", sun: ["#fff0bd", "#ffc672", 0.95], mood: { lamp: [-0.62, 0.4, 0.675], tint: [1.15, 1.02, 0.86], dome: [0.42, 0.45, 0.52], front: 1.3, exposure: 1.14 } }, sun: [648, 190, 38], seed: 12 });

const { eye, high } = bali;
const reachTo = (row: number, z: number): number => far * ((high - z) / (row - eye) - 1);
const steps = lanes.reduce<{ z: number; front: number; back: number }[]>((all, lane, at) => {
    const below = all[at - 1]?.z ?? 0;
    const z = at ? high - ((lane + 16 - eye) * (high - below)) / (lane + 16 + banks[at - 1] - eye) : 0;
    return [...all, { z, front: reachTo(lane + 16, z), back: reachTo(lane - 24, z) }];
}, []);
const top = steps[4];
const pond = -16;
const rim = reachTo(306, top.z - 7);
const endsAt = (px: number): number => smooth(700, 330, px) + smooth(1240, 1560, px);
const bankAt = (at: number, px: number): number => 11 + 56 * clamp(lumps(px / 190, at * 1.7, 4) + 0.42, 0, 1) + (at ? 0 : 300 * smooth(1420, 1690, px));
const spotAt = (px: number, away: number, z: number): Spot => {
    const grown = (far + away) / far;
    return { x: 960 + (px - 960) * grown, y: -away, z, grown };
};
const seat = (px: number, row: number, z: number): Spot => spotAt(px, reachTo(row, z), z);
const ashore = (px: number, row: number): Spot => seat(px, row, pond + 3);
const rise = (step: number, px: number): number => top.z + 5 + 9 * endsAt(px) + step * (2.2 + 9 * endsAt(px));
const onRim = (px: number, behind: number): Spot => spotAt(px, rim + behind, rise(clamp(Math.ceil((behind - 118) / 62), 0, 4), px));

type Ring = readonly [away: number, z: number, tone: string, uneven?: number];
const layBand = (place: Place, kind: Kind, rings: (px: number) => readonly Ring[], seed: number, warm = 0): void => {
    const columns = Array.from({ length: 137 }, (_, column) => rings(-120 + column * 16));
    const tones = columns[0].map(([away, , tone]) => colourOf(place.tone(tone, away)));
    const { loose } = place.toys;
    loose.wear({ kind, colour: "#ffffff" });
    loose.weave(137, tones.length, (column, row) => {
        const [px, own] = [-120 + column * 16, columns[column]];
        const [away, z, , uneven = 0] = own[row];
        const [near, back] = [own[Math.max(0, row - 1)], own[Math.min(own.length - 1, row + 1)]];
        const { x, y } = spotAt(px, away + uneven * lumps(px / 52, row * 0.7, seed) * 2, z);
        const light = 1 + 0.34 * lumps(px / 74, row * 0.6 + seed, seed * 3.1);
        const tone = tones[row].map((part) => clamp(part * light, 0, 1)) as unknown as Vec;
        loose.dye(warm ? blend(tone, [1, 0.85, 0.62], warm * Math.exp(-(((px - 648) / 130) ** 2))) : tone);
        loose.corner(x, y, z + (uneven ? 1.6 * lumps(px / 24, row, seed + 5) : 0), 0, back[1] - near[1], back[0] - near[0]);
    });
};

const seedling = (variant: number): Mould => model(`headCount rice ${variant}`, (mould) => {
    for (let leaf = 0; leaf < 7; leaf++) blade(mould, { kind: "grass", colour: leaf % 2 ? "#ffffff" : "#dfe6cf", tint: 1 }, (luck(variant, leaf) - 0.5) * 5, (luck(variant + 2, leaf) - 0.5) * 3, -2, leaf * 0.9 + variant, 4 + 6 * luck(variant + 5, leaf), 13 + 7 * luck(variant + 7, leaf), 1.5);
});

const buffalo = (): Mould => model("headCount buffalo", (mould) => {
    const [coat, dark, pale] = ["#6b6470", "#554f5b", "#a99c98"].map(clay);
    sculpt(mould, coat, 1.7, [egg(-3, 0, 27, 25, 13.6, 13.4, 4), egg(15, 0, 29, 13, 12, 13, 4), bone([20, 0, 29], [31, 0, 33], 9, 7, 4), egg(35, 0, 33, 7.6, 6.4, 6.8, 3), bone([37, 0, 31], [45, 0, 26.6], 5.4, 4.6, 2.5), ...both((side) => [bone([32, side * 6, 35], [27, side * 14, 33], 2.6, 1.6, 1.5), bone([20, side * 7, 20], [21, side * 7, 2], 5, 4, 2), bone([-19, side * 7, 20], [-20, side * 7, 2], 5, 4, 2)])], [
        { skin: dark, lumps: [egg(-4, 0, 42, 26, 5, 6, 0)] },
        { skin: pale, lumps: [egg(46, 0, 25.6, 5, 6, 5, 0), egg(24, 0, 20, 5, 8, 6, 0)] },
    ]);
    for (const side of [-1, 1]) mould.tube(clay("#cbbda2"), curve([33, side * 4.6, 38], [33, side * 19, 42], [20, side * 21, 49], 10), (share) => 2.7 * (1 - 0.74 * share), 9);
    eyes(mould, [35, 0, 33], [7.4, 6.6, 6.8], 0.8, 0.3, 1.4);
    mould.tube(gloss("#c94b3c"), Array.from({ length: 17 }, (_, step): Vec => [28 + Math.cos((step / 16) * whole) * 2.6, Math.sin((step / 16) * whole) * 9.2, 31.4 + Math.cos((step / 16) * whole) * 8.6]), 1.1, 6);
});

const gate = (): Mould => model("headCount gate", (mould) => {
    const brick = ["#c4774e", "#b86a45", "#cf855a"];
    const stone = ["#a69d8d", "#b8ae9c", "#968d7f"];
    const tiers = [[52, 34, 0, 9], [42, 27, 9, 30], [47, 31, 39, 6], [35, 23, 45, 21], [40, 27, 66, 5], [27, 19, 71, 17], [31, 22, 88, 4.6], [18, 14, 92.6, 13], [21, 16, 105.6, 4], [10, 9, 109.6, 13]] as const;
    for (const side of [-1, 1]) for (const [at, [wide, deep, z, tall]] of tiers.entries()) {
        const [middle, isTrim] = [side * (15 + wide / 2), at % 2 === 0];
        mould.box(skin("stone", of(isTrim ? stone : brick, at + side + 1)), middle, 0, z, wide, deep, tall, 1.4);
        if (!isTrim && at < 8) {
            mould.box(skin("stone", of(stone, at)), middle, deep / 2, z + tall * 0.2, wide * 0.42, 2, tall * 0.6, 0.9);
            mould.ball(brass, middle, deep / 2 + 1.4, z + tall * 0.5, tall * 0.13, 1, tall * 0.13);
        }
        if (isTrim && at) mould.tube(skin("stone", "#b8ae9c"), curve([side * (13 + wide), deep / 2 - 3, z + 2], [side * (18 + wide), deep / 2 - 2, z + 4], [side * (17 + wide), deep / 2 - 3, z + 12], 6), (share) => 2.7 * (1 - 0.7 * share), 7);
    }
    for (const [at, wide] of [34, 30, 27].entries()) mould.box(skin("stone", of(stone, at)), 0, 20 - at * 8, 0, wide, 10, 4 + at * 3.4, 1);
    for (const side of [-1, 1]) mould.within(moved(side * 40, 27), () => {
        mould.box(skin("stone", "#968d7f"), 0, 0, -1, 17, 15, 8, 1.2);
        for (let patch = 0; patch < 18; patch++) mould.box({ kind: "cloth", colour: (patch + Math.floor(patch / 6)) % 2 ? "#3b3640" : "#e4d9c4" }, -5 + (patch % 6) * 2, 5.6, 7 + Math.floor(patch / 6) * 3, 2, 1.6, 3, 0.3);
        mould.blob(skin("stone", "#a69d8d"), 0, 0, 14, 7, 5.4, 8, 0.16, 3);
        mould.blob(skin("stone", "#b8ae9c"), 0, 1, 25, 5.4, 5, 5.2, 0.16, 5);
        mould.ball(gloss("#d9463d"), side * -5, 2.6, 28, 2.2, 1.6, 2.2);
    });
});

const tedung = (): Mould => model("headCount tedung", (mould) => {
    mould.tube(skin("painted", "#b8503a"), [[0, 0, -3], [0, 0, 84]], 1.6, 8);
    for (const [z, reach] of [[62, 27], [79, 13]] as const) {
        const hem = (turn: number, up: number): Vec => [Math.cos(turn) * reach, Math.sin(turn) * reach, z - up];
        mould.lathe(skin("cloth", "#eeb53a"), 0, 0, z, eased([[reach, -5], [reach, 0], [reach * 0.56, reach * 0.3], [1.4, reach * 0.42], [0, reach * 0.42]], [0, 1.4, 5, 1, 0]), 26);
        mould.lathe(skin("cloth", "#d9563f"), 0, 0, z, eased([[reach + 0.5, -5.4], [reach + 0.5, -3]], 0), 26);
        for (let lace = 0; lace < 26; lace++) mould.tube(skin("cloth", "#f6dc92"), [hem(lace * 0.2417, 5), hem(lace * 0.2417, 9.6)], 0.8, 4);
    }
    mould.ball(brass, 0, 0, 87.4, 2.4, 2.4, 3.4);
});

const penjor = (variant: number): Mould => model(`headCount penjor ${variant}`, (mould) => {
    const way = variant ? -1 : 1;
    const pole = curve([0, 0, -4], [way * -6, 0, 168], [way * 58, 0, 142], 24);
    mould.tube(skin("wood", "#d6b368", 2), pole, (share) => 2.7 - 1.7 * share, 8);
    for (let leaf = 3; leaf < 24; leaf++) {
        const [x, y, z] = pole[leaf];
        for (const side of [-1, 1]) mould.tube(skin("cloth", of(["#f0dca0", "#e5c56c", "#cfd98a"], leaf)), [[x, y, z], [x + side * 6, y + 2, z - 2], [x + side * 8, y + 2, z - 9]], (share) => 1.5 * (1 - 0.7 * share), 5);
    }
    const [endX, , endZ] = pole[24];
    mould.lathe(skin("cloth", "#f0dca0"), endX, 0, endZ - 34, eased([[0, 0], [2, 1], [6.4, 13], [3, 18], [5, 24], [0.8, 34], [0, 34]], [0, 1, 2, 1.4, 2, 0.4, 0]), 14);
    for (const z of [12, 22]) mould.ball(gloss("#d9563f"), endX, 0, endZ - 34 + z, z === 12 ? 6.8 : 4.8, 5, 1.6);
});

const spout = (): Mould => model("headCount spout", (mould) => {
    mould.tube(skin("wood", "#cfae62", 1), [[-15, -10, 7], [13, 7, 0]], 5, 14);
    mould.tube(clay("#4a3a24"), [[12.6, 6.8, 0.2], [13.6, 7.4, -0.1]], 3.8, 12);
    mould.tube(skin("glass", "#c8ecee"), [[13, 7, -1], [18, 10, -5], [20, 11, -31]], (share) => 3.8 - 0.8 * share, 10);
    for (let drop = 0; drop < 7; drop++) mould.ball(skin("cotton", "#e6f2ee"), 20 + Math.cos(drop * 0.9) * 6, 11 + Math.sin(drop * 0.9) * 5, -24, 2.6 + (drop % 3) * 0.6, 2.4, 1.8);
});
const fountain = (): Mould => model("headCount fountain", (mould) => {
    const cane = (thick: number, along: 1 | 2, ...spots: Vec[]): void => mould.tube(skin("wood", "#cbab5e", along), spots, thick, 14);
    mould.lathe(skin("stone", "#a69d8d"), 0, 0, 0, eased([[0, 0], [26, 0], [33, 8], [31, 17], [25, 17], [22, 11], [0, 11]], [0, 2, 4, 2, 2, 2, 0]), 28);
    mould.lathe(skin("water", "#5fa3ad"), 0, 0, 14, [[25, 0, 0, 1], [0, 0, 0, 1]], 28);
    for (const x of [-60, -48]) cane(3, 2, [x, 0, -4], [x, 0, 41]);
    cane(3.4, 2, [58, -8, -4], [58, -8, 66]);
    cane(6, 1, [96, -14, 73], [30, -4, 67], [-6, 0, 62]);
    for (const x of [70, 30]) cane(7, 1, [x - 1.5, x * -0.14, 70], [x + 1.5, x * -0.14, 70.4]);
});
const dikesOf = [[[440, 70], [1180, 90], [1640, -80]], [[150, 60], [820, -110], [1490, 60]], [[620, 50], [1010, 110], [1780, -70]], [[300, -60], [1230, 60], [1530, 90]], [[90, 30], [930, -40], [1400, 50]]] as const;
const spouts = [[1064, 1], [398, 2], [1392, 3], [812, 4]] as const;

const greens = ["#7fa84a", "#6d9a44", "#92b655", "#5f8c42"];
const blooms = ["#e2574c", "#ee8f8a", "#f0b44a"];
const jungle = ["#5f9a4a", "#74a94f", "#4f8a48", "#86b456"];
const bankOf = (z: number, below: number): readonly Ring[] => [[0, below, "#3f5a30", 3], [0.42, below + (z - below) * 0.42, "#567838", 5], [0.86, z - 4, "#76964a", 3]];

export const layVale = (place: Place): void => {
    place.range([[-160, 274], [60, 240], [206, 198], [300, 146], [352, 116], [388, 107], [428, 115], [470, 109], [520, 136], [610, 192], [740, 230], [980, 276]], 4900, { colour: isNight() ? "#5f6484" : "#3a59ae", rough: 0.36, soft: 6, kind: "clay" });
    place.range([[1060, 276], [1220, 232], [1330, 196], [1400, 184], [1500, 206], [1700, 236], [2080, 262]], 7600, { colour: isNight() ? "#767a96" : "#5a76ba", rough: 0.3, kind: "clay" });
    place.range([[-160, 244], [200, 240], [480, 260], [760, 278], [1100, 280], [1340, 264], [1640, 240], [2080, 246]], 2900, { colour: "#5c9450", rough: 0.3, soft: 14, kind: "clay" });
    for (const [left, right] of [[-20, 600], [1290, 1940]] as const) place.strew([bush], 80, [left, 226, right, 268], { size: [0.7, 1.2], tints: ["#5f8f56", "#6f9d5c", "#557f50"], apart: 17 });
    place.strew([covePalm], 9, [560, 262, 1360, 280], { size: [0.42, 0.6], tints: jungle, apart: 60 });
};

export const layRice = (place: Place): void => {
    const { toys, random } = place;
    const set = (mould: Mould, spot: Spot, size: number, turn = random() * 6, tint?: string, other?: string): unknown => place.put(mould, 0, 0, { size, turn, tint, other }, spot);
    const each = (seated: (px: number, row: number) => Spot, spots: readonly Vec[], put: (at: number, spot: Spot, size: number) => unknown): void => spots.forEach(([px, row, size], at) => put(at, seated(px, row), size));
    const tufts = (count: number, spotOf: (px: number) => Spot, least: number): void => {
        for (let one = 0; one < count; one++) set(tuft(), spotOf(random() * 2000 - 40), least + 0.45 * random(), undefined, of(greens, random() * 4));
    };
    layBand(place, "water", () => [[-420, pond, "#2f6673"], [-330, pond, "#4b8791"], [-220, pond, "#6fa6ab"], [-120, pond, "#6b9f9d"], [steps[0].front, pond, "#456f5f"]], 51, 0.34);
    for (const [at, { z, front, back }] of steps.entries()) {
        const below = at ? steps[at - 1].z - 8 : pond - 1;
        layBand(place, "grass", (px) => [...bankOf(z, below).map(([share, up, tone, uneven]): Ring => [front - bankAt(at, px) * (1 - share), up, tone, uneven]), [front + 2, z, "#8ba650", 9], [front + 10, z + 0.8, "#94a55a", 12], [front + 44, z - 2, "#94a55a"]], at + 1);
        layBand(place, "sand", () => [[front + 5, z + 0.2, "#7d7a48", 16], [front + 20, z + 1.8, "#a07f56", 12], [(front + back) / 2, z + 2.6, "#bd9a6e", 9], [back - 18, z + 1.8, "#a07f56", 12], [back - 5, z + 0.3, "#7a7646", 16]], at + 11);
        layBand(place, "grass", (px) => [[back - 48, z - 2, "#8a9e52"], [back - 9, z + 0.6, "#8a9e52", 12], [back - 1, z, "#7f9c4a", 4], [back + 5 + 26 * clamp(lumps(px / 170, at * 2.3, 8) + 0.36, 0, 1), z - 7.4, "#4f6c38", 4], [back + 52, z - 13, "#4f6c38"]], at + 31);
        const end = at < 4 ? steps[at + 1].front : rim;
        layBand(place, "water", () => ["#3d7180", "#5f9aa6", "#83b2b8", "#8bb7b6", "#5f8f80"].map((tone, ring): Ring => [back + 1 + ((end - back) * ring) / 4, z - 7, tone]), at + 21, 0.5);
        const [least, shares] = [end - back, at < 2 ? [0.2, 0.5, 0.8] : at < 4 ? [0.3, 0.74] : [0.5]];
        const dikeAt = ([from, sway]: Flat, share: number): number => from + sway * share + 22 * Math.sin(share * 5 + from);
        for (const dike of dikesOf[at]) {
            toys.lane({ kind: "grass", colour: place.tone("#7f8c4c", back) }, Array.from({ length: 12 }, (_, step): Flat => { const { x, y } = spotAt(dikeAt(dike, step / 11), back - 4 + (least + 8) * (step / 11), 0); return [x, y]; }), [[-20, -5], [-13, 3], [-5, 5.6], [5, 5.6], [13, 3], [20, -5]], z - 7);
            for (let blade = 0; blade < 9; blade++) set(tuft(), spotAt(dikeAt(dike, blade / 8) + (random() < 0.5 ? -13 : 13), back + least * (blade / 8), z - 5), 0.4 + 0.3 * random(), undefined, of(greens, random() * 4));
        }
        for (const [row, share] of shares.entries()) for (let plant = 0; plant < 58; plant++) {
            const px = -40 + plant * 35 + (row % 2) * 17 + (random() - 0.5) * 7;
            const away = back + 4 + (least - 8) * share;
            if (random() < 0.06 || dikesOf[at].some((dike) => Math.abs(dikeAt(dike, share) - px) < 24) || (at < 4 && away > end - bankAt(at + 1, px) - 6)) continue;
            set(seedling(plant % 4), spotAt(px, away, z - 8), 1.06 + 0.26 * random(), undefined, of(["#7fb34a", "#93bf55", "#6fa546"], random() * 3));
        }
        tufts(74, (px) => spotAt(px, front - 3 + 9 * random(), z - 2), 0.62);
        tufts(36, (px) => spotAt(px, back - 5 + 8 * random(), z - 1), 0.4);
        tufts(40, (px) => spotAt(px, front - bankAt(at, px) * (0.3 + 0.6 * random()), (z + below) / 2), 0.55);
        for (let stone = 0; stone < 11; stone++) {
            const px = random() * 1920;
            set(fieldstone(stone), spotAt(px, front - bankAt(at, px) + 2, below + 1), 0.36 + 0.5 * random(), undefined, of(["#a69a86", "#8d8577", "#b8ab94"], random() * 3));
        }
    }
    for (const [px, at] of spouts) set(spout(), spotAt(px, steps[at].front - bankAt(at, px) * 0.5, steps[at].z - 5), 1.05, 0);

    layBand(place, "grass", (px) => [[rim - 4, top.z - 9, "#4f6f38", 4], [rim + 5, top.z + 1, "#6d8f45", 4], [rim + 18, rise(0, px), "#8aa850", 5], ...[0, 1, 2, 3].flatMap((step): Ring[] => {
        const from = rim + 108 + step * 62;
        return [[from, rise(step, px), step ? of(["#8fb0a4", "#a4bd62"], step) : "#7fa24c", 6], [from + 4, rise(step, px) + 1, "#4a6d3c", 6], [from + 12, rise(step + 1, px) - 1, "#54783f", 6], [from + 17, rise(step + 1, px), "#9ab45c", 6]];
    }), [rim + 360, rise(4, px), "#8fb064", 6]], 71);

    each(onRim, [[26, 60, 1.9], [104, 190, 2.2], [352, 150, 1.8], [430, 70, 1.35], [1494, 130, 1.6], [1768, 170, 2.1], [1842, 60, 1.7], [1908, 190, 2.3]], (at, spot, size) => set(covePalm([1, 0, 2, 3, 1, 0, 2, 1][at]), spot, size, [0.4, 2.6, 0, 1, 2.9, 0.2, 1.4, 3][at], of(jungle, at)));
    each(onRim, [[62, 44, 1.5], [300, 46, 1.4], [476, 50, 1.1], [1440, 50, 1.2], [1722, 46, 1.6], [1886, 40, 1.4]], (at, spot, size) => set(banana(at % 3), spot, size, at * 1.7, of(["#8fc05a", "#7fb552", "#a3cb66"], at)));
    each(onRim, [[520, 96, 0.94], [544, 96, 0.82], [1360, 96, 0.94], [1388, 96, 0.82]], (at, spot, size) => set(bamboo(at), spot, size, at, "#a9cc6a"));
    set(hutOnStilts(), onRim(196, 78), 1.24, 0.25);
    set(sheaves(), onRim(392, 40), 0.95, 0.1, "#dcb557");
    set(gate(), onRim(1600, 96), 1.14, 0);
    each(onRim, [[1514, 48, 1.08], [1686, 52, 1.08]], (_, spot, size) => set(tedung(), spot, size));
    each(onRim, [[1464, 74, 1.06], [1736, 74, 1.06]], (at, spot, size) => set(penjor(at), spot, size, 0));
    for (let clump = 0; clump < 60; clump++) {
        const px = clump % 2 ? random() * 600 : 1340 + random() * 590;
        if (Math.abs(px - 1600) > 40) set(clump % 4 ? bush(clump % 4) : hibiscus(clump), onRim(px, clump % 4 ? 170 + 170 * random() : 40 + 24 * random()), 0.6 + 0.5 * random(), undefined, of(clump % 4 ? jungle : blooms, random() * 4));
    }

    set(buffalo(), { ...seat(190, 968, pond), z: pond - 45 }, 1.95, -0.4);
    for (let pad = 0; pad < 46; pad++) {
        const [px, row] = [130 + random() * 1350, 938 + 92 * random() ** 1.4];
        if (px > 330 || row > 992) set(lily(random() * 3 < 1 ? pad * 3 : 1), seat(px, row, pond + 0.4), (0.95 + 0.75 * random()) * (0.5 + (row - 880) / 180), undefined, of(["#6fae5a", "#86b95c", "#5b9a58"], pad), of(["#f0a3b8", "#f6c6cf", "#e88aa6"], pad));
    }
    each(ashore, [[1566, 962, 1.2], [1528, 990, 1.5], [1640, 1002, 1.6], [1604, 974, 1.1], [1700, 1018, 1.7], [30, 1000, 1.9], [92, 1022, 1.6], [8, 960, 1.4], [1466, 1012, 1.3]], (at, spot, size) => set(at % 2 ? fern(at % 3) : hibiscus(at), spot, size, at, at % 2 ? of(jungle, at) : of(blooms, at / 2)));
    each(ashore, [[1890, 992, 1.15], [10, 1030, 1.5]], (at, spot, size) => set(banana(at), spot, size, at * 2, "#8fc05a"));
    set(fountain(), seat(1796, 978, -4), 1, 0);
};

const beasts = [
    { shape: () => duckling(true), size: 3.3, up: 5, heads: [[17, 86], [17, 86]], tips: 0.07 },
    { shape: frog, size: 3.2, up: 0, heads: [[19, 50], [15, 50]], tips: 0 },
    { shape: (leaps: boolean) => mouse(0, false, leaps ? 3.6 : -3.6), size: 3.1, up: 0, heads: [[31, 52], [31, 52]], tips: 0.05 },
    { shape: (leaps: boolean) => rabbit(1, leaps), size: 2.9, up: 0, heads: [[25, 69], [37, 65]], tips: 0 },
] as const;
const kept = (key: string, box: Box, build: Build): Wanted => ({ key: `headCount ${key}`, box, floats: true, build: standing(build) });
const beastOf = (kind: number, leaps: boolean, way: number): Wanted => kept(`beast ${kind} ${leaps} ${way}`, [176, 170, 50], (toys) => {
    const { shape, size, up } = beasts[kind];
    toys.copy(shape(leaps), placed(moved(0, 0, up * size), spun(way > 0 ? 0.36 : Math.PI - 0.36), sized(kind === 1 && leaps ? size * 0.8 : size, size, size)));
});
const hatToy = (hat: number, way: number): Wanted => kept(`hat ${hat} ${way}`, [66, 66, 14], (toys) => toys.copy(hatOf(hat), placed(sized(way * 0.9, 0.9, 0.9), spun(0.3))));
const footOf = (way: number): Wanted => kept(`foot ${way}`, [40, 34, 8, way * 4], ({ loose }) => loose.within(sized(way * 3.3, 3.3, 3.3), () => {
    loose.tube(clay("#ef9a3a"), [[0, 0, 6], [0.4, 0, 1]], 1, 7);
    sculpt(loose, clay("#ef9a3a"), 0.8, [egg(2, 0, 0.9, 3.2, 2.2, 0.9, 1)]);
}));
const everyone = (): Wanted[] => [1, -1].flatMap((way) => [footOf(way), ...[0, 1, 2, 3].flatMap((kind) => [false, true].map((leaps) => beastOf(kind, leaps, way))), ...Array.from({ length: 9 }, (_, hat) => hatToy(hat + 1, way))]);
const show = (context: Paint, { key, box, build }: Wanted, x: number, y: number): boolean => drawToy(context, key, x, y, box, build, { floats: true, steady: true, mirrors: false, others: everyone });

export const signHat = (context: Paint, hat: number, x: number, y: number): boolean => {
    context.save();
    context.translate(x, y);
    context.scale(1.4, 1.4);
    const isDrawn = show(context, hatToy(hat, 1), 0, 0);
    context.restore();
    return isDrawn;
};
export const walkerToy = (context: Paint, kind: number, hat: number, x: number, y: number, way: number, size: number, step: number, hop: number, beat: number): boolean => {
    const { heads, tips } = beasts[kind];
    const leaps = kind === 2 ? Math.sin(beat * 3) > 0 : Math.abs(step) > 0.5 && kind > 0;
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    if (!kind) for (const side of [-1, 1]) show(context, footOf(way), way * (3 + side * step * 9), -Math.max(0, side * Math.cos(beat)) * 5 * Number(hop > 0));
    context.translate(0, -hop);
    context.rotate(way * (kind % 2 ? -0.16 * Math.cos(beat) * Math.sign(step) * Number(leaps) : step * tips));
    const isDrawn = show(context, beastOf(kind, leaps, way), 0, 0);
    const [headX, headUp] = heads[Number(leaps)];
    if (hat) show(context, hatToy(hat, way), way * headX, -headUp);
    context.restore();
    return isDrawn;
};

const mists = [[380, 226, 460, 26, 9000], [1500, 246, 520, 30, 11000], [900, 268, 620, 26, 13000], [640, 250, 300, 18, 8000]] as const;
export const drawVale = (context: Paint, now: number): void => {
    const base = context.globalAlpha;
    context.globalAlpha = base * 0.6;
    for (const [kind, [x, y, wide, tall, pace]] of mists.entries()) drawBank(context, ["#fff6ea", "#ead6c4"], kind, x + Math.sin(now / pace + x) * 90, y + Math.cos(now / pace / 1.3) * 4, wide * 1.9, tall * 3.2);
    context.globalAlpha = base;
};

const tipping = (): Wanted => kept("tube", [110, 40], ({ loose }) => {
    loose.tube(skin("wood", "#cbab5e", 1), [[-38, 0, 0], [46, 0, 0]], 7.4, 16);
    for (const x of [-37, -6, 25]) loose.tube(skin("wood", "#a8873f"), [[x - 1.4, 0, 0], [x + 1.4, 0, 0]], 8.4, 16);
    loose.tube(clay("#4a3a24"), [[45, 0, 0], [46.6, 0, 0]], 5.6, 14);
    loose.tube(timber, [[0, -14, 0], [0, 14, 0]], 2.4, 8);
});
const streamOf = (long: number): Wanted => kept(`stream ${long}`, [20, long * 2 + 12], ({ loose }) => loose.tube(skin("glass", "#a9dbe6"), [[-1, 0, 0], [0, 0, -long * 0.3], [0.6, 0, -long]], (share) => 2.6 - 1.2 * share, 8));
const egretOf = (pose: number): Wanted => kept(`egret ${pose}`, [60, 70, 24], (toys) => toys.put(heron(1), 0, 0, { size: 0.86, turn: [0.5, 2.6, 1.3][pose] }));
const lively = [...[0, 1, 2].map(egretOf), streamOf(14), streamOf(44)];

export const drawRiceLife = (context: Paint, now: number): void => {
    keepToys(context, lively, 1, true);
    for (let ring = 0; ring < 12; ring++) {
        const spring = spouts[ring >> 1];
        const cycle = now / (spring ? 1900 : 4200) + ring / (spring ? 2 : 4) + (ring >> 1) * 0.31;
        const [turn, share] = [Math.floor(cycle), cycle % 1];
        const isHide = ring > 9;
        const px = spring ? spring[0] + 22 : isHide ? 190 : 380 + luck(ring + 9, turn % 29) * 1000;
        const row = spring ? eye + ((high - steps[spring[1] - 1].z + 7) * far) / (far + steps[spring[1]].front - bankAt(spring[1], spring[0]) - 14) : isHide ? 970 : 958 + 30 * luck(ring + 3, turn % 23);
        context.strokeStyle = `rgba(255, 250, 238, ${0.5 * (1 - share)})`;
        context.lineWidth = 2;
        context.beginPath();
        context.ellipse(px, row, (isHide ? 74 : 6) + 32 * share, (isHide ? 9 : 2) + 7 * share, 0, 0, isHide ? Math.PI : whole);
        context.stroke();
    }
    const looks = [0, 0, 1, 0, 2, 0];
    const look = of(looks, now / 1700);
    const turning = Number(look !== of(looks, now / 1700 + 5)) * Math.min(1, ((now / 1700) % 1) * 9);
    show(context, egretOf(look), 170, 939 - 9 * Math.sin(turning * Math.PI));
    const beat = (now / 1000) % 5.4;
    const tilt = beat < 3.9 ? -0.42 + 0.1 * smooth(2.4, 3.9, beat) : beat < 4.1 ? -0.32 + 0.84 * smooth(3.9, 4.1, beat) : beat < 4.7 ? 0.52 : 0.52 - 0.94 * smooth(4.7, 5, beat) + 0.07 * Math.sin((beat - 5) * 30) * smooth(5.4, 5, beat) * Number(beat > 5);
    const isDown = tilt > 0;
    show(context, streamOf(isDown ? 44 : 14), 1791, 920);
    if (isDown) show(context, streamOf(14), 1784, 965);
    context.save();
    context.translate(1746, 942);
    context.rotate(tilt);
    show(context, tipping(), 0, 0);
    context.restore();
};
