import { clamp } from "../../Geometry.ts";
import { dog } from "../Beasts.ts";
import { oakWood } from "../FairLand.ts";
import type { Look, Spot } from "../Folk.ts";
import { crowd, person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flagToy, flatToy, Front, showToy, skies, splined, standing, toned } from "../Front.ts";
import { bloom } from "../GardenLand.ts";
import { basket, cup, dish, table, vase } from "../Indoors.ts";
import { barrel } from "../IsleModels.ts";
import { colourOf } from "../Isle.ts";
import * as models from "../Models.ts";
import { curve, model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { bale, bigTop, cord, ringOf, softly } from "../Outdoors.ts";
import { brass, ink, luck, whole } from "../Props.ts";
import { boathouse } from "../Shores.ts";
import { drawToy, keepToys } from "../Toys.ts";
import { wagon, wagonBed } from "../Wheels.ts";

type Paint = CanvasRenderingContext2D;
const white: Skin = { kind: "painted", colour: "#f4ead6" };
const petals = ["#fff6e4", "#f4c542", "#7fa6e0", "#ee8f9d"];
const leaves = ["#6da552", "#83b95a", "#5b9650", "#94c165"];
const polePlace = 960;
const barRow = 372;
const poleFoot = 676;

const wound = (mould: Mould, way: readonly Vec[], thick: number, seed: number): void => way.forEach(([x, y, z], at) => {
    const light = 0.84 + 0.34 * luck(at, seed);
    mould.blob({ kind: "foliage", colour: `rgb(${Math.round(98 * light)}, ${Math.round(152 * light)}, ${Math.round(72 * light)})` }, x, y, z, thick * (0.95 + 0.35 * luck(at, seed + 1)), thick, thick * 0.9, 0.5, at * 3.1 + seed, 2.2, 14);
    if (at % 2) mould.ball({ kind: "clay", colour: petals[(at * 5 + seed) % 4] }, x + (luck(at, seed + 2) - 0.5) * thick * 1.3, y + (luck(at, seed + 3) - 0.5) * thick * 1.3, z + thick * 0.8, thick * 0.34, thick * 0.34, thick * 0.2);
});
const between = (from: Vec, to: Vec, count: number, sag = 0): Vec[] => Array.from({ length: count + 1 }, (_, step): Vec => {
    const share = step / count;
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share + 4 * sag * share * (1 - share), from[2] + (to[2] - from[2]) * share];
});

const maypole = (mould: Mould): void => {
    mould.tube(oakWood, [[polePlace, 262, -20], [polePlace, poleFoot + 10, -20]], 8, 10);
    wound(mould, between([polePlace, 268, -16], [polePlace, poleFoot, -16], 30), 12, 1);
    mould.tube(oakWood, [[polePlace - 224, barRow, -24], [polePlace + 224, barRow, -24]], 6, 8);
    wound(mould, between([polePlace - 222, barRow, -20], [polePlace + 222, barRow, -20], 32), 10, 2);
    for (const side of [-1, 1]) {
        const x = polePlace + side * 200;
        wound(mould, between([polePlace + side * 16, 262, -20], [polePlace + side * 218, barRow - 4, -20], 18, 14), 7, 5 + side);
        mould.tube({ kind: "cloth", colour: "#e9dcc0" }, [[x, barRow, -16], [x, barRow + 26, -14]], 2, 6);
        wound(mould, ringOf(52, 0, 28).slice(1).map(([out, up]): Vec => [x + out * 0.96, barRow + 80 + up, -12 + out * 0.3 * side]), 11, 8 + side);
    }
};

const birch = (variant: number): Mould =>
    model(`tug birch${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const stem = splined([[0, 0, -3], [[4, -5, 2][kind], 0, 42], [[-3, 4, 6][kind], 0, 96]], 6);
        mould.tube({ kind: "painted", colour: "#f0e8da" }, stem, (share) => 4 - 2.8 * share, 10);
        for (let mark = 1; mark < 9; mark++) mould.ball(ink, stem[mark][0] + (mark % 2 ? 1.4 : -1.2), 3, stem[mark][2], 2.2, 1.2, 0.8);
        for (let leaf = 0; leaf < 17; leaf++) {
            const [up, turn] = [leaf / 16, leaf * 2.4 + kind];
            const out = [19, 22, 17][kind] * Math.sin((0.16 + 0.8 * up) * Math.PI) ** 0.8;
            const light = 190 + 60 * up;
            mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.94})`, tint: 1 }, stem[Math.round(up * 10) + 2][0] + Math.cos(turn) * out, Math.sin(turn) * out * 0.8, 46 + up * 62, 9.4, 9, 13 - 3 * up, 0.55, leaf + kind * 20, 2.4, 20);
        }
    });

const cottage = (variant: number): Mould =>
    model(`tug cottage${variant % 3}`, (mould) => {
        const [wide, deep, high, peak] = [[52, 40, 25, 21], [40, 36, 29, 21], [64, 40, 24, 20]][variant % 3];
        const front = deep / 2;
        mould.box({ kind: "stone", colour: "#a79f92" }, 0, 0, -3, wide + 3, deep + 3, 6, 1.4);
        models.walled(mould, wide, deep, high, peak, { kind: "wood", colour: "#b8402f", along: 2 });
        models.roofed(mould, wide, deep, high, peak, { kind: "painted", colour: ["#6d5650", "#8c4f3c", "#5d5560"][variant % 3] });
        for (const side of [-1, 1]) {
            mould.box(white, (side * wide) / 2, front, 0, 4, 4, high + 2, 1);
            mould.tube(white, [[(side * wide) / 2 + side * 3, front + 1.6, high - 2], [0, front + 1.6, high + peak - 0.6]], 1.7, 6);
        }
        const door = [wide * 0.02, -wide * 0.2, -wide * 0.02][variant % 3];
        mould.box(white, door, front + 0.4, 0, 13, 2.6, 20, 1);
        mould.box({ kind: "painted", colour: ["#4d7a94", "#5f8a55", "#e3b34d"][variant % 3] }, door, front + 1.2, 0, 9.4, 2.6, 17.4, 0.8);
        for (const side of [-1, 1]) mould.post(white, door + side * 9, front + 10, 0, 1.1, 22, 0.4);
        mould.within(placed(moved(door, front + 6, 23), spun(0.3, 0)), () => mould.box({ kind: "painted", colour: "#8c4f3c" }, 0, 0, 0, 25, 15, 2.6, 1));
        for (const x of variant % 3 === 1 ? [wide * 0.22] : [-wide * 0.3, wide * 0.32]) models.windowed(mould, x, front, 10, 9, 10, true);
        models.windowed(mould, 0, front, high + peak * 0.26, 7, 7, false);
        mould.box({ kind: "clay", colour: "#a8583f" }, wide * 0.2, -deep * 0.16, high, 8, 8, peak + 10, 1);
    });

const woodenHorse = (): Mould =>
    model("tug horse", (mould) => {
        const upright = (shape: () => void) => mould.within(spun(Math.PI / 2, 0), shape);
        const outline = softly([[-41, 0], [-40, 22], [-46, 44], [-38, 64], [-8, 60], [8, 64], [15, 84], [17, 103], [24, 97], [31, 98], [50, 80], [47, 71], [34, 74], [33, 60], [40, 44], [37, 20], [39, 0], [19, 0], [15, 23], [0, 30], [-17, 23], [-21, 0]], [2, 8, 12, 12, 16, 10, 8, 3, 3, 8, 5, 4, 8, 10, 12, 8, 2, 2, 8, 10, 8, 2]);
        upright(() => mould.slab({ kind: "enamel", colour: "#bf3a2a" }, [outline], -14, 28, 7));
        mould.box(oakWood, 0, 0, -3, 96, 36, 5, 2);
        for (const side of [-1, 1]) {
            const line = (tone: string, spots: readonly Flat[], thick: number) => mould.tube({ kind: "enamel", colour: tone }, splined(spots.map(([x, z]): Vec => [x, side * 14, z]), 5), thick, 7);
            line("#f6e7c4", [[-22, 60], [-20, 46], [-4, 40], [10, 46], [12, 62]], 2);
            line("#f2bf3f", [[-17, 60], [-15, 50], [-4, 45], [6, 50], [8, 61]], 2);
            line("#3f6fae", [[-12, 60], [-10, 54], [-4, 50], [1, 54], [3, 60]], 2);
            line("#f6e7c4", [[36, 72], [30, 62], [38, 44]], 1.8);
            line("#f2bf3f", [[40, 88], [32, 84], [34, 74]], 1.5);
            for (const [x, z, tone] of [[14, 80, "#f6e7c4"], [16, 90, "#f2bf3f"], [12, 71, "#5f9b5a"]] as const) line(tone, [[x, z], [x + 9, z - 2], [x + 12, z - 9]], 1.7);
            for (let petal = 0; petal < 5; petal++) mould.ball({ kind: "enamel", colour: "#f6e7c4" }, -30 + Math.cos(petal * 1.257) * 4.4, side * 14, 46 + Math.sin(petal * 1.257) * 4.4, 2.8, 1.4, 2.8);
            mould.ball({ kind: "enamel", colour: "#f2bf3f" }, -30, side * 14.6, 46, 2.4, 1.6, 2.4);
            mould.ball(ink, 32, side * 14, 90, 2.4, 1.2, 2.4);
        }
    });
const hayload = (): Mould =>
    model("tug hay", (mould) => {
        for (let heap = 0; heap < 11; heap++) mould.blob({ kind: "clay", colour: ["#dcb560", "#c99f49", "#e6c676"][heap % 3] }, -38 + heap * 7.6, 7 * Math.sin(heap * 2.3), 5 + 5 * Math.sin((heap / 10) * Math.PI), 13, 15, 10, 0.4, heap, 2.2, 18);
        for (let stalk = 0; stalk < 90; stalk++) {
            const [x, y, turn] = [((stalk * 0.754878) % 1 - 0.5) * 90, ((stalk * 0.56984) % 1 - 0.5) * 42, luck(stalk, 3) * whole];
            const up = 9 + 9 * (1 - (x / 46) ** 2) * (1 - (y / 26) ** 2);
            mould.tube({ kind: "clay", colour: ["#f0d485", "#cfa348", "#e2be64"][stalk % 3] }, [[x, y, up - 2], [x + Math.cos(turn) * 9, y + Math.sin(turn) * 9, up + 5 * luck(stalk, 4)]], 0.9, 4);
        }
    });
const fiddle = (): Mould =>
    model("tug fiddle", (mould) => {
        mould.tube({ kind: "wood", colour: "#d9c08e" }, [[8, 14.5, 17], [-9, 12, 26]], 0.5, 5);
        mould.within(placed(moved(3.4, 5, 22.6), spun(-1.15), spun(1.35, 1), sized(0.2)), () => {
            mould.within(moved(0, 0, 0), () => mould.slab({ kind: "wood", colour: "#a5572b" }, [softly([[-15, 0], [15, 0], [17, 17], [9, 25], [13, 40], [0, 47], [-13, 40], [-9, 25], [-17, 17]], 7)], -5, 10, 3));
            mould.box({ kind: "wood", colour: "#4c3324" }, 0, 62, 4, 5, 44, 5, 1.4);
            for (const side of [-1, 1]) mould.box(ink, side * 6, 22, 5, 1.6, 11, 1.4, 0.4);
        });
    });

const back = (px: number) => 614 + 4 * Math.sin(px * 0.013);
const turf = (x: number, away: number): string => toned("#5b8a40", "#6f9d4a", clamp(0.5 + 1.1 * lumps(x / 210 + 40, away / 130, 5), 0, 1));
const land = (place: Place, skin: Skin | null): void => place.ground(skin, { back, rough: 0.35, toneAt: turf });
const depthOf = (place: Place, row: number): number => -place.at(960, row).y;

const poles = (place: Place): void => {
    const { loose } = place.toys;
    const grey = (at: number): Skin => ({ kind: "wood", colour: ["#a48b6e", "#93795d", "#b19a7c"][at % 3] });
    place.flat(() => {
        for (let rail = 0; rail < 98; rail++) {
            const x = -200 + rail * 21.8 + 7 * luck(rail, 1);
            loose.tube(grey(rail), [[x, 706, -2 + (rail % 3) * 2], [x + 170, 670 + 5 * luck(rail, 2), 2 - (rail % 3) * 2]], (share) => 3.7 - 0.9 * share, 7);
        }
        for (let post = 0; post < 23; post++) for (const side of [-1, 1]) {
            const x = 16 + post * 87 + 16 * luck(post, 5);
            loose.tube(grey(post + 1), [[x + side * 2, 714, side * 9], [x + side * (2 + 6 * luck(post, side + 7)), 656 + 9 * luck(post, side + 3), side * 7]], 3.8, 8);
        }
    }, depthOf(place, 706));
};

const pit = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    const rings: readonly (readonly [wide: number, high: number, row: number, up: number])[] = [[214, 68, 816, -1], [206, 64, 816, 7], [196, 58, 817, 11], [186, 52, 819, 9], [158, 34, 821, 0.4], ...[1.03, 0.8, 0.6, 0.4, 0.2, 0].map((share) => [178 * share, 47 * share, 821, 4.4] as const)];
    const [dark, mid, pale] = ["#38271a", "#503823", "#6a4d33"].map(colourOf);
    const earth = ["#7c5a3c", "#93704c"];
    const lay = (from: number, to: number) => loose.weave(97, to - from, (side, line) => {
        const [wide, high, row, up] = rings[from + line];
        const turn = (side / 96) * whole;
        const uneven = from ? 1 : 1 + 0.03 * lumps(Math.cos(turn) * 6, Math.sin(turn) * 6, 2);
        const { x, y } = place.on(960 + Math.cos(turn) * wide * uneven, 0, place.front.reachOf(row + Math.sin(turn) * high * uneven) - 2600);
        const wet = from ? 1.6 * lumps(x / 34, y / 60, 8) : 0;
        loose.dye(from ? [0, 1, 2].map((part) => (wet > 0 ? mid[part] + (pale[part] - mid[part]) * wet : mid[part] + (dark[part] - mid[part]) * -wet)) as [number, number, number] : colourOf(toned(earth[0], earth[1], 0.5 + lumps(turn * 6, line, 4))));
        loose.corner(x, y, up * (from ? 1 : 1 - 0.5 * Math.sin(turn)) + wet, (from ? 0.2 * lumps(x / 20, y / 40, 3) : (Math.cos(turn) * (2 - line)) / 3), (from ? 0.2 * lumps(x / 20, y / 40, 9) : (Math.sin(turn) * (2 - line)) / 3), 1);
    });
    loose.wear({ kind: "sand", colour: "#ffffff" });
    lay(0, 5);
    loose.wear({ kind: "enamel", colour: "#ffffff" });
    lay(5, rings.length);
    for (let clod = 0; clod < 34; clod++) {
        const turn = (clod / 34) * whole + 0.12 * luck(clod, 1);
        const { x, y, z } = place.at(960 + Math.cos(turn) * (204 + 10 * luck(clod, 2)), 816 + Math.sin(turn) * (63 + 4 * luck(clod, 2)));
        const reach = 7 + 9 * luck(clod, 3);
        loose.blob({ kind: "sand", colour: ["#7c5a3c", "#93704c", "#6a4c33"][clod % 3] }, x, y, z + reach * 0.2, reach * 1.3, reach, reach * 0.62, 0.3, clod, 2, 16);
    }
    for (let splash = 0; splash < 15; splash++) {
        const turn = luck(splash, 5) * whole;
        const { x, y } = place.at(960 + Math.cos(turn) * (236 + 60 * luck(splash, 6)), 816 + Math.sin(turn) * (74 + 12 * luck(splash, 6)));
        loose.ball({ kind: "enamel", colour: "#503823" }, x, y, 0.6, 5 + 9 * luck(splash, 7), 7 + 9 * luck(splash, 8), 1.6);
    }
};

const feast = (place: Place, px: number, row: number, turn: number, things: readonly (readonly [Mould, number, number?])[], seed: number): void => {
    const size = 1.6;
    place.put(table(3), px, row, { size, turn, tint: "#a9774a", other: "#f6ecda" });
    for (const [thing, aside, grown = 1] of things) place.put(thing, px + aside * size, row, { size: size * grown, z: 25 * size, tint: "#c9553f", other: "#f0b84a", turn: aside });
    const { grown } = place.at(px, row);
    crowd(place.toys, [-41, -14, 15, 42].map((aside): Spot => {
        const { x, y, z } = place.at(px + aside * size, row);
        return [x, y - 42 * size, z + 12 * size * grown];
    }), { ...folk, seed, size: size * 1.16 * grown, legs: ["sit"], arms: ["lap", "clap", "wave", "cheer"] });
};
const folk = { up: 0.1, arms: ["rest", "clap", "cheer", "clap", "wave", "hips"], wears: ["dress", "trousers", "dress"], heads: ["wreath", "bob", "wreath", "short", "long", "wreath", "bun", "curls", "ponytail"], shirts: ["#efe3cc", "#b5473a", "#4a6fa0", "#d3a445", "#e6d5b6", "#6d8d5c", "#efe3cc", "#8a5a6e"], hats: ["#7fa858", "#8fb563", "#6f9a4e"], trousers: ["#4d5f7e", "#5f4a3f", "#3f4f63"] } as const;

export const midsummer = new Front({ foot: 806, horizon: 574, sky: { ...skies.evening, bands: ["#4a7cc6", "#6c97d4", "#8fabdc", "#cdb6cf", "#ffd59a"], cloud: "#ffe0cd", sun: ["#fff0c4", "#ffe2ae", 0.92] }, sun: [506, 452], seed: 21 });
export const layGreen = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    toys.blades = 9;
    place.range([[-200, 520], [160, 486], [420, 514], [700, 492], [960, 508], [1240, 478], [1560, 504], [1800, 482], [2120, 512]], 8200, { colour: "#4f8a72", soft: 50, rough: 0.3, kind: "felt" });
    place.hill("#4d9140", 1330, 512, 1500, 5000, "grass");
    place.hill("#5c9c43", 180, 516, 1200, 4300, "grass");
    place.strew([models.pine, models.tree, models.pine], 40, [-40, 528, 1960, 566], { size: [0.6, 1.1], tints: ["#3f7f55", "#4c8b52", "#5f9a50"], apart: 26, turn: 3 });
    place.water(["#ffe2a6", "#a9c0d6", "#6f9fcb", "#5b8fc2"], 573, { end: 650, mirror: [[506, 70, 40, "#fff0b8", 0.9]] });
    land(place, { kind: "grass", colour: "#79a24a" });
    place.strip({ kind: "sand", colour: "#cdb27c" }, Array.from({ length: 25 }, (_, step) => [-240 + step * 100, 806 + 3 * Math.sin(step * 2.1), 290 + 46 * Math.sin(step * 1.7) + 26 * Math.sin(step * 3.9)] as const), 1);
    pit(place);

    place.put(boathouse(), 1212, 620, { size: 0.86, turn: -0.35 });
    for (const [variant, px, row, size, turn] of [[0, 566, 624, 2.15, 0.3], [1, 706, 618, 1.8, -0.12], [2, 1366, 624, 2.05, -0.25], [1, 1496, 618, 1.85, 0.2], [0, 34, 620, 2, 0.5], [2, 1890, 620, 1.9, -0.5]] as const) place.put(cottage(variant), px, row, { size, turn });
    for (const [variant, px, row, size] of [[0, 446, 632, 1.6], [1, 640, 618, 1.35], [2, 792, 622, 1.3], [0, 1288, 618, 1.4], [1, 1432, 617, 1.45], [2, 1552, 632, 1.65]] as const) place.put(birch(variant), px, row, { size, tint: leaves[(variant + px) % 4], turn: px });
    place.put(bigTop(0), 240, 640, { size: 1.86, tint: "#4a86d8", other: "#f0c75c", turn: 0.12 });
    place.put(bigTop(0), 1680, 640, { size: 1.86, tint: "#eba331", other: "#c9553f", turn: -0.12 });

    const behind = depthOf(place, poleFoot);
    place.flat(() => maypole(loose), behind);
    place.strung("pennants", [[256, 366], [738, 382]], behind, { sag: 46, size: 1.5, tones: ["#4a86d8", "#f4ead6", "#7fb0ea"] });
    place.strung("pennants", [[1182, 382], [1664, 366]], behind, { sag: 46, size: 1.5, tones: ["#eba331", "#f4ead6", "#f3c566"], seed: 4 });

    place.put(woodenHorse(), 556, 678, { size: 1.36, turn: 0.14 });
    const child = (px: number, row: number, z: number, look: Look, turn: number) => place.put(person({ build: 0, ...look }), px, row, { size: 1.7, z, turn });
    child(548, 678, 70, { legs: "ride", arms: "cheer", shirt: "#4a6fa0", head: "wreath", hat: "#7fa858", hair: "#d3ad6a" }, -1.2);
    child(516, 678, 72, { legs: "ride", arms: "steer", shirt: "#efe3cc", head: "short" }, -1.3);
    feast(place, 716, 660, 0.05, [[dish(8), -38, 0.9], [cup(8), -20], [vase(1), -3], [dish(4), 18, 0.9], [basket(1), 40, 0.7]], 4);
    feast(place, 1236, 658, -0.05, [[basket(0), -38, 0.7], [vase(0), -14], [dish(11), 8, 0.9], [cup(8), 26], [dish(8), 41, 0.8]], 9);
    place.put(barrel(), 1118, 684, { size: 2.7 });
    const look: Look = { arms: "steer", shirt: "#efe3cc", trousers: "#7a5a2f", head: "flat", hat: "#3f4f63", beard: "moustache" };
    place.put(person(look), 1118, 684, { size: 1.9, z: 43, turn: 0.2 });
    place.put(fiddle(), 1118, 684, { size: 1.9, z: 43, turn: 0.2 });
    place.put(wagon(), 1420, 688, { size: 1.42, turn: 0.1, tint: "#b8453a", other: "#e0ad45" });
    place.put(hayload(), 1420, 688, { size: 1.42, turn: 0.1, z: wagonBed * 1.42 });
    for (const [at, aside] of [-52, -20, 14, 46].entries()) child(1420 + aside, 687 - (at % 2) * 3, 62 + 6 * (at % 2), { legs: "sit", arms: (["wave", "cheer", "lap", "cheer"] as const)[at], shirt: ["#d3a445", "#efe3cc", "#b5473a", "#4a6fa0"][at], head: (["wreath", "short", "pigtails", "straw"] as const)[at], hair: ["#d3ad6a", "#77492d", "#a55f3d", "#4a3229"][at], hat: "#7fa858" }, (at - 1.5) * 0.3);
    poles(place);

    place.put(bale(1), 132, 996, { size: 2.2, turn: 0.2 });
    place.put(bale(1), 1786, 996, { size: 2.2, turn: -0.24 });
    place.put(dog(1, "sit"), 262, 1002, { size: 2.5, turn: -0.5 });
    place.put(basket(4), 1648, 1000, { size: 2.6 });
    const { x, y, z, grown } = place.at(1648, 1000);
    for (let flower = 0; flower < 13; flower++) toys.put(bloom(flower), x + (luck(flower, 1) - 0.5) * 60 * grown, y + (luck(flower, 2) - 0.5) * 40 * grown, { z: z + 18, size: 2.3 + luck(flower, 3), tint: petals[flower % 4], leaning: (luck(flower, 4) - 0.5) * 0.5 });
    place.strew([bloom], 26, [330, 716, 700, 748], { size: [0.9, 1.4], tints: petals, apart: 18, clumps: 2 });
    place.strew([bloom], 26, [1220, 716, 1590, 748], { size: [0.9, 1.4], tints: petals, apart: 18, clumps: 2 });
    for (const [left, right] of [[-10, 420], [1500, 1930]]) place.strew([bloom, models.tuft], 26, [left, 900, right, 1020], { size: [1.3, 2], tints: petals, apart: 26, clumps: 1.6 });
};

const groups = [
    [[4, 140, 3], [318, 470, 4], [640, 640, 1], [806, 806, 1], [1062, 1062, 1], [1506, 1604, 3], [1782, 1916, 3]],
    [[64, 186, 3], [360, 436, 2], [618, 628, 1], [1156, 1156, 1], [1318, 1330, 1], [1548, 1640, 2], [1734, 1862, 3]],
] as const;
export const layCrowd = (part: number) => (place: Place): void => {
    land(place, { kind: "shadow", colour: "#ffffff" });
    const { toys } = place;
    const row = [700, 678][part];
    const spotOf = (px: number, row: number, turn: number): Spot => {
        const { x, y, z } = place.at(px, row);
        return [x, y, z, turn];
    };
    groups[part].forEach(([left, right, count], group) => crowd(toys, Array.from({ length: count }, (_, at) => spotOf(left + ((right - left) * at) / Math.max(1, count - 1) + 9 * Math.sin(at * 5 + group), row + 3 * Math.sin(at * 3.7 + group), (960 - left) * -0.0007)), { ...folk, seed: group * 2 + part + 1, size: 2 * place.at(960, row).grown }));
    const ring = Array.from({ length: 5 }, (_, at): Spot => {
        const turn = ((at + 0.5) / 5 + part) * Math.PI;
        return spotOf(960 + 116 * Math.cos(turn), 680 + 15 * Math.sin(turn), part ? -Math.cos(turn) * 0.7 : Math.PI + Math.cos(turn) * 0.7);
    });
    crowd(toys, ring, { ...folk, seed: 31 + part, size: 1.95 * place.at(960, 680).grown, builds: [0], arms: ["cheer"], heads: ["wreath", "wreath", "pigtails"] });
    if (part) return;
    for (const [px, tone] of [[1566, "#d3a445"], [392, "#b5473a"]] as const) {
        place.put(person({ shirt: "#4d5f7e", head: "short", beard: "full" }), px, 702, { size: 2 });
        const { x, y, z, grown } = place.at(px, 702);
        toys.put(person({ build: 0, legs: "ride", arms: "cheer", shirt: tone, head: "wreath", hat: "#7fa858", hair: "#d3ad6a" }), x, y - 8.8 * grown, { z: z + 52 * grown, size: 1.72 * grown });
    }
};
export const layFence = (place: Place): void => {
    land(place, null);
    poles(place);
};

export const boatToy = (context: Paint, now: number): void => midsummer.hazed(context, 597, () => drawToy(context, "tug boat", 868 - 36 * Math.cos(now / 12000), 597, [110, 110, 30], standing((toys) => toys.put(models.boat(true), 0, 0, { size: 0.76, tint: "#b5473a", other: "#f4ead6", turn: 0.2 }), 0.05), { floats: true }));
export const ribbonToys = (context: Paint, now: number, tones: readonly string[]): void => {
    midsummer.hazed(context, 660, () => { for (const side of [0, 1]) for (const [at, tone] of [tones[side], "#f4ead6"].entries()) flagToy(context, tone, polePlace + (side * 2 - 1) * 200 + at * 8 - 6, barRow + 134, now, { wide: 30 + at * 10, high: 9, drop: 62 - at * 16, tip: 0.8, seed: side + at * 0.7 + 2 }); });
};

const drumSkin = flatToy("tug drum", [230, 230], (mould) => {
    mould.lathe({ kind: "enamel", colour: "#b8403a" }, 0, 0, -26, eased([[0, 0], [82, 0], [88, 8], [88, 22], [80, 32], [70, 30], [0, 30]], [0, 4, 6, 5, 4, 2, 0]), 96);
    mould.lathe({ kind: "cloth", colour: "#f1e2bf" }, 0, 0, -4, [[70, 6, 0.4, 1], [66, 8, 0.1, 1], [30, 9.4, 0.03, 1], [0, 9.8, 0, 1]], 80);
    mould.lathe({ kind: "cloth", colour: "#dcc089" }, 0, 0, 4.4, [[42, 0.6, 0.2, 1], [38, 1.6, 0.1, 1], [0, 2, 0, 1]], 60);
    mould.tube({ kind: "cloth", colour: "#d9bd86" }, ringOf(71, 4, 90), 2.6, 8);
    for (let peg = 0; peg < 12; peg++) {
        mould.ball(brass, Math.cos(peg * 0.5236) * 79, Math.sin(peg * 0.5236) * 79, 6, 6, 6, 5);
    }
});
const mallet = flatToy("tug mallet", [180, 50, 0, 60], (mould) => {
    mould.tube({ kind: "wood", colour: "#a8713f" }, [[4, 0, 12], [142, 0, 12]], (share) => 4 + 2.4 * share, 10);
    mould.ball({ kind: "felt", colour: "#f1e2bf" }, 0, 0, 14, 13.5);
});
export const drumToy = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, drumSkin, x, y, { size });
export const malletToy = (context: Paint, [fromX, fromY]: Flat, [x, y]: Flat): boolean => showToy(context, mallet, x, y, { turn: Math.atan2(fromY - y, fromX - x) });
const rope = flatToy("tug rope", [54, 38], (mould) => cord(mould, [[-21, 0, 0], [21, 0, 0]], 8.4, { kind: "cloth", colour: "#c4924a" }));
export const ropeToy = (context: Paint, spots: readonly Flat[]): boolean => spots.slice(1).every(([x, y], at) => showToy(context, rope, (x + spots[at][0]) / 2, (y + spots[at][1]) / 2, { turn: Math.atan2(y - spots[at][1], x - spots[at][0]) }));
const rag = flatToy("tug rag", [70, 120, -26], (mould) => {
    mould.sheet({ kind: "cloth", colour: "#e04853" }, 13, 14, (across, down) => [(across - 0.5) * (22 + 14 * down), 4 + down * (56 - 13 * (1 - Math.abs(across - 0.5) * 2)), 13 + 4 * Math.sin(across * 9 + 1) * down]);
    mould.tube({ kind: "cloth", colour: "#c43b45" }, ringOf(9, 0, 20).map(([out, up]): Vec => [out * 0.4, up * 1.4, out * 1.6]), 6, 9);
});
export const ragToy = (context: Paint, x: number, y: number, sway: number): boolean => {
    context.save();
    context.transform(1, 0, sway / 62, 1, x, y);
    const isDrawn = showToy(context, rag, 0, 0);
    context.restore();
    return isDrawn;
};
const tights: Skin = { kind: "enamel", colour: "#25232b" };
const shoe: Skin = { kind: "enamel", colour: "#5b3a27" };
const tall = 1.3;
const ways = [-1, 1] as const;
const legs = ways.map((way) => flatToy(`tug legs ${way}`, [100, 104, 32, way * -18], (mould) => mould.within(sized(tall), () => {
    for (const [hip, foot] of [[9, -4], [-9, -24]]) {
        mould.tube(tights, curve([way * hip, -56, 0], [way * ((hip + foot) / 2 - 8), -27, 0], [way * foot, -6, 0], 10), 5.8, 12);
        mould.ball(shoe, way * (foot - 6), -3, 2, 14, 8, 9);
    }
})));
const arms = ways.map((way) => flatToy(`tug arms ${way}`, [84, 54, -8, way * -22], (mould) => mould.within(sized(tall), () => {
    for (const [long, down] of [[21, 0.58], [36, 0.34]]) mould.tube(tights, [[0, 0, 0], [-way * Math.cos(down) * long * 0.5, Math.sin(down) * long * 0.5, 4], [-way * Math.cos(down) * long, Math.sin(down) * long, 8]], 5, 12);
})));
const reach = ways.map((way) => flatToy(`tug reach ${way}`, [64, 124, 36, way * 8], (mould) => mould.tube(tights, curve([0, 12, 0], [way * 16, -30, 0], [way * 10, -82, 0], 12), 6.2, 12)));
export const legsToy = (context: Paint, way: number, x: number, y: number): boolean => showToy(context, legs[way > 0 ? 1 : 0], x, y);
export const armsToy = (context: Paint, way: number, x: number, y: number, turn: number): boolean => showToy(context, arms[way > 0 ? 1 : 0], x, y, { turn });
export const reachToy = (context: Paint, way: number, x: number, y: number, turn: number): boolean => showToy(context, reach[way > 0 ? 1 : 0], x, y, { turn });
const wet = ["#4a3321", "#5a4029", "#513824"];
const lip = flatToy("tug lip", [150, 60], (mould) => {
    for (let clod = 0; clod < 11; clod++) {
        const along = clod / 10 - 0.5;
        mould.blob({ kind: "enamel", colour: wet[clod % 3] }, along * 104, 8 - 34 * along ** 2 - 5 * luck(clod, 2), 5 * luck(clod, 3), 12 + 5 * luck(clod, 4), 8 + 3 * luck(clod, 5), 8, 0.3, clod, 2, 16);
    }
});
const drop = flatToy("tug drop", [28, 28], (mould) => mould.blob({ kind: "enamel", colour: wet[1] }, 0, 0, 0, 8, 7.4, 7, 0.2, 5, 2, 14));
const bubble = flatToy("tug bubble", [48, 34], (mould) => mould.ball({ kind: "enamel", colour: "#6a4d33" }, 0, 0, -3, 16, 9, 8));
export const readyMud = (context: Paint): boolean => keepToys(context, [lip, drop, bubble, ...legs, ...arms, ...reach], 1, true);
export const lipToy = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, lip, x, y, { size });
export const dropToy = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, drop, x, y, { size });
export const bubbleToy = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, bubble, x, y, { size });
export const flagsToy = (context: Paint, way: 1 | -1, colour: string, x: number, now: number): boolean => showToy(context, flagStand, x, 734) && flagToy(context, colour, x + way * 4, 700, now, { wide: 54, high: 36, drop: 8, tip: 0.1, way, seed: way });
const flagStand = flatToy("tug flag stand", [40, 150], (mould) => {
    mould.tube(white, [[0, -56, 0], [0, 54, 0]], 4.6, 10);
    mould.ball(brass, 0, -58, 0, 7);
    mould.blob({ kind: "sand", colour: "#7c5a3c" }, 0, 56, 0, 15, 7, 9, 0.3, 3, 2, 16);
});
