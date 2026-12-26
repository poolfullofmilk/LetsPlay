import type { Point } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import type { Random } from "../Contract.ts";
import { between, pick } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import * as models from "./Models.ts";
import { rise } from "./Stage.ts";
import { roofed, walled } from "./Models.ts";
import type { Flat, Skin } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";

export interface Layout {
    turned: boolean;
    land: number;
    signs: readonly number[];
    nodes: readonly Point[];
    ways: readonly { spots: readonly Point[]; length: number }[];
    rows: readonly number[];
}

type Plant = (toys: Diorama, x: number, y: number, size: number, random: Random) => void;

interface ToyLand {
    ground: Skin;
    blades?: number;
    stones: string;
    hill: Skin;
    rock: string;
    water?: readonly [shore: string, shallow: string, deep: string];
    walls: readonly string[];
    roofs: readonly string[];
    lit?: boolean;
    grow: Plant;
    small: Plant;
    mark: (toys: Diorama, x: number, y: number) => void;
}

const greens = ["#7fbf4f", "#5fa84c", "#9ccb52", "#4f9a56"];
const variantBy = (random: Random) => Math.floor(random() * models.variants);
const plant =
    (build: (variant: number) => ReturnType<typeof models.tree>, tints: readonly string[], grown = 1): Plant =>
    (toys, x, y, size, random) =>
        toys.put(build(variantBy(random)), x, y, { size: size * grown, tint: pick(random, tints), turn: random() * 6 });
const mixed =
    (...plants: readonly Plant[]): Plant =>
    (toys, x, y, size, random) =>
        pick(random, plants)(toys, x, y, size, random);

const temple = (toys: Diorama, x: number, y: number, stone: string, cap: string): void =>
    toys.upright(x, y, 0, () => {
        const { loose } = toys;
        const high = 22;
        for (let level = 0; level < 4; level++) {
            const wide = 142 - level * 31;
            loose.box({ kind: "stone", colour: stone }, 0, 0, level * high, wide, wide * 0.8, high + 0.6, 3);
            loose.box({ kind: "stone", colour: "#efe6cc" }, 0, 0, level * high + high - 5, wide + 4, wide * 0.8 + 4, 6, 2);
            for (const side of [-1, 1]) loose.blob({ kind: "foliage", colour: cap }, side * wide * 0.36, wide * 0.36, level * high + high, 13 - level * 1.6, 7, 4.4, 0.5, level * 3 + side, 2, 18);
        }
        loose.box({ kind: "stone", colour: stone }, 0, 0, high * 4, 34, 27, 22, 2.4);
        loose.box({ kind: "clay", colour: "#241f1c" }, 0, 13.4, high * 4, 12, 1.6, 16, 1);
        loose.box({ kind: "painted", colour: "#e0693f" }, 0, 0, high * 4 + 21, 42, 34, 7, 2.4);
        loose.ball({ kind: "metal", colour: "#f2c84b" }, 0, 0, high * 4 + 33, 6);
        for (let step = 0; step < 16; step++) loose.box({ kind: "stone", colour: step % 2 ? "#f6eed8" : "#e6dcc2" }, 0, 64 - step * 3.36, step * 5.5, 25, 7, 6, 1);
    });
const pyramid = (toys: Diorama, x: number, y: number, stone: string): void =>
    toys.upright(x, y, 0, () => {
        for (let level = 0; level < 9; level++) toys.loose.box({ kind: "sand", colour: stone }, 0, 0, level * 9, 124 - level * 13.4, 108 - level * 11.6, 9.6, 1.2);
    });
const afloat: Plant = (toys, x, y, size, random) => {
    const luck = random();
    if (luck < 0.3) return toys.put(models.boat(luck < 0.2), x, y, { size: size * 0.8, z: 2, tint: pick(random, ["#e2584a", "#f0b03a", "#ffffff"]), other: "#fffdf6", turn: random() * 0.8 - 0.4 });
    if (luck < 0.62) return toys.put(models.rock(Math.floor(luck * 40) % 4), x, y, { size: size * 0.7, z: -2, tint: "#b5ada0", turn: random() * 6 });
    if (luck > 0.84) return;
    toys.upright(x, y, 0, () => {
        const { loose } = toys;
        loose.lathe({ kind: "enamel", colour: luck < 0.73 ? "#e2584a" : "#f0b03a" }, 0, 0, -3, eased([[0, 0], [9, 0], [10, 6], [4, 15], [0, 15]], [0, 3, 3, 1, 0]), 20);
        loose.lathe({ kind: "enamel", colour: "#fffdf6" }, 0, 0, 1.6, eased([[8, 0], [11, 0], [11, 3.4], [8, 3.4]], 1.6), 20);
        loose.ball({ kind: "metal", colour: "#8d94a0" }, 0, 0, 14, 2.4, 2.4, 2.4);
    });
};
const lighthouse = (toys: Diorama, x: number, y: number): void => {
    toys.swell(x, y, 64, 40, [[0, 6, sand], [0.6, 6, sand], [0.9, 3, sand], [1, -2, sand]]);
    toys.upright(x, y, 5, () => {
        const { loose } = toys;
        const stripes = 5;
        for (let stripe = 0; stripe < stripes; stripe++) {
            const [low, high] = [22 - stripe * 1.9, 22 - (stripe + 1) * 1.9];
            loose.lathe({ kind: "painted", colour: stripe % 2 ? "#fff8ec" : "#dd4a3d", along: 2 }, 0, 0, stripe * 17, eased([[0, 0], [low, 0], [high, 17.4], [0, 17.4]], 0.6));
        }
        loose.post({ kind: "enamel", colour: "#3a4452" }, 0, 0, 85, 17, 3, 1);
        loose.post({ kind: "glow", colour: "#ffe08a", glow: 0.7 }, 0, 0, 88, 8.4, 13, 2);
        loose.lathe({ kind: "enamel", colour: "#dd4a3d" }, 0, 0, 101, eased([[0, 0], [13, 0], [11, 3], [2, 13], [0, 15]], [0, 1, 2, 2, 0]));
    });
};
const barn = (toys: Diorama, x: number, y: number): void => {
    toys.upright(x, y, 0, () => {
        const { loose } = toys;
        const gable: Flat[] = [[-46, 0], [46, 0], [46, 36], [30, 58], [0, 70], [-30, 58], [-46, 36]];
        loose.within(placed(moved(0, 34), spun(Math.PI / 2, 0)), () => loose.slab({ kind: "painted", colour: "#c94a3a", along: 1 }, [gable], 0, 68, 1.4));
        for (const side of [1, -1]) for (const [fromX, fromZ, toX, toZ] of [[50, 33, 30, 61], [31, 60, -1, 73]] as const) {
            const long = Math.hypot(toX - fromX, toZ - fromZ);
            loose.within(placed(moved((side * (fromX + toX)) / 2, 0, (fromZ + toZ) / 2), spun(side * Math.atan2(toZ - fromZ, fromX - toX), 1)), () => loose.box({ kind: "painted", colour: "#7d5348", along: 1 }, 0, 0, 0, long + 2, 76, 3.4, 1.4));
        }
        loose.box({ kind: "painted", colour: "#fff6e6" }, 0, 34.4, 0, 42, 2, 38, 1);
        loose.box({ kind: "painted", colour: "#b8402f" }, 0, 35, 0, 36, 2, 35, 1);
        for (const turn of [0.76, -0.76]) loose.within(placed(moved(0, 36.4, 17.5), spun(turn, 1)), () => loose.box({ kind: "painted", colour: "#fff6e6" }, 0, 0, -1.6, 46, 1.4, 3.2, 0.6));
        loose.box({ kind: "painted", colour: "#fff6e6" }, 0, 34.4, 45, 13, 2, 13, 1);
        loose.box({ kind: "clay", colour: "#4a3630" }, 0, 35, 46.6, 9.6, 2, 9.6, 1);
    });
};
const igloo = (toys: Diorama, x: number, y: number, wall: string, glow: string): void =>
    toys.upright(x, y, 0, () => {
        const { loose } = toys;
        for (let ring = 0; ring < 6; ring++) {
            const [low, high] = [(ring / 6) * 1.5, ((ring + 1) / 6) * 1.5];
            loose.lathe({ kind: "clay", colour: wall }, 0, 0, 0, eased([[Math.cos(low) * 40, Math.sin(low) * 40], [Math.cos(low) * 46, Math.sin(low) * 46 + 0.8], [Math.cos(high) * 46, Math.sin(high) * 46 - 0.4], [Math.cos(high) * 40, Math.sin(high) * 40]], 1.8));
        }
        loose.ball({ kind: "clay", colour: wall }, 0, 0, 1, 43.6, 43.6, 43.6);
        loose.within(placed(moved(0, 58), spun(Math.PI / 2, 0)), () => loose.slab({ kind: "clay", colour: wall }, [Array.from({ length: 17 }, (_, step): Flat => [Math.cos((step / 16) * Math.PI) * 19, Math.sin((step / 16) * Math.PI) * 24])], 0, 26, 3));
        loose.within(placed(moved(0, 59.4), spun(Math.PI / 2, 0)), () => loose.slab({ kind: "glow", colour: glow, glow: 0.35 }, [Array.from({ length: 17 }, (_, step): Flat => [Math.cos((step / 16) * Math.PI) * 13, Math.sin((step / 16) * Math.PI) * 17])], 0, 3, 1));
    });

const grass = (colour: string): Skin => ({ kind: "grass", colour });
const sand: Skin = { kind: "sand", colour: "#ecd7a4" };
const rocky = plant(models.rock, ["#c9c3b6", "#b5b0a8"]);
const toyLands: readonly ToyLand[] = [
    { ground: grass("#8dc05c"), blades: 6, stones: "#c9bca6", hill: grass("#7fb454"), rock: "#b3ada2", water: ["#ecd7a4", "#7fd0d8", "#2f8fbf"], walls: ["#fff3dc", "#ffe6c2", "#f6e9e0"], roofs: ["#d9543f", "#5b86a8", "#d98a3a"], grow: mixed(plant(models.tree, greens), plant(models.tree, greens), plant(models.pine, ["#4f9a5a", "#5fa65a"])), small: mixed(plant(models.bush, greens), plant(models.flower, ["#ff8fb8", "#ffffff", "#ffd04a"], 1.3), rocky), mark: (toys, x, y) => toys.put(models.church(), x, y + 14, { tint: "#fff3dc", other: "#4d6f9a", size: 0.95 }) },
    { ground: { kind: "cotton", colour: "#eef3fb" }, stones: "#a9adb8", hill: { kind: "cotton", colour: "#f6f9ff" }, rock: "#98a3b3", water: ["#f4f8ff", "#cfeaf6", "#8cc4e0"], walls: ["#b9794f", "#a8683f", "#c98a5a"], roofs: ["#f8fbff", "#eef4ff"], lit: true, grow: plant((variant) => models.pine(variant, true), ["#4f8f78", "#5b9a72"]), small: mixed(plant(models.rock, ["#aeb8c6"]), plant((variant) => models.pine(variant, true), ["#5b9a72"], 0.55)), mark: (toys, x, y) => igloo(toys, x, y, "#f4f9ff", "#ffd98a") },
    { ground: { kind: "sand", colour: "#ecca92" }, stones: "#b59a78", hill: { kind: "sand", colour: "#e2b67a" }, rock: "#c98f60", water: ["#8fb45a", "#6cc7c2", "#2f94a8"], walls: ["#f4dcae", "#e8c890"], roofs: ["#c9764a", "#b5563f"], grow: mixed(plant(models.cactus, ["#6fae62", "#5f9f5c"], 0.95), plant(models.cactus, ["#6fae62"]), plant(models.palm, ["#7fb84a"])), small: mixed(plant(models.rock, ["#d2a070", "#c08a60"]), plant(models.cactus, ["#79b86a"], 0.5)), mark: (toys, x, y) => pyramid(toys, x, y, "#f0cf90") },
    { ground: grass("#b7a852"), blades: 6, stones: "#b9a68c", hill: grass("#c09a48"), rock: "#a2968a", water: ["#d9b67a", "#74c0c4", "#2f7f9f"], walls: ["#fff0d6", "#f0d8b4"], roofs: ["#a84a34", "#7a5a48"], grow: mixed(plant(models.tree, ["#e2742c", "#f0a830", "#cf4a30", "#e8902c"]), plant(models.tree, ["#e2742c", "#f0a830", "#cf4a30"]), plant(models.pine, ["#5f8f4a"])), small: mixed(plant(models.bush, ["#d9862c", "#c95a2c"]), plant(models.mushroom, ["#e2413c", "#d98a3a"], 0.6), rocky), mark: barn },
    { ground: { kind: "water", colour: "#3fa9c9" }, stones: "#ddc798", hill: grass("#7fbf62"), rock: "#b5ada0", walls: ["#fffaf0", "#ffe6c2"], roofs: ["#3f8fc4", "#e2584a"], grow: (toys, x, y, size, random) => { toys.swell(x, y, 34, 22, [[0, 5, sand], [0.55, 4.4, sand], [0.86, 2, sand], [1, -2, sand]]); toys.put(models.palm(variantBy(random)), x, y, { size, z: 4, tint: pick(random, ["#6fbf4f", "#8acb52"]), turn: random() * 6 }); }, small: afloat, mark: lighthouse },
    { ground: { kind: "sand", colour: "#a3a5b8" }, stones: "#85879a", hill: { kind: "sand", colour: "#b0b2c4" }, rock: "#8f91a6", walls: ["#f0f3fa", "#dfe5f0"], roofs: ["#e2703a", "#5b8fc4"], lit: true, grow: mixed(plant(models.rock, ["#8f91a6", "#9fa1b5"], 1.2), (toys, x, y, size) => toys.put(models.crater(), x, y, { size, tint: "#a9abbf" }), plant(models.crystal, ["#8fd8f0", "#c49af0"], 0.8)), small: plant(models.rock, ["#9fa1b5", "#85879c"], 0.6), mark: (toys, x, y) => igloo(toys, x, y, "#eef2fb", "#8fe0ff") },
    { ground: grass("#5f8f8a"), blades: 5, stones: "#8f94a6", hill: grass("#56857f"), rock: "#7f8799", water: ["#8f94a6", "#4f93b8", "#24557f"], walls: ["#f0dcc4", "#d8d3e0"], roofs: ["#b5525f", "#4f6fa0", "#6f5a9a"], lit: true, grow: mixed(plant(models.pine, ["#3f7f6a", "#4a8a68"]), plant(models.tree, ["#4a8a72", "#5a9a78"]), (toys, x, y) => { toys.put(models.lampPost(), x, y); toys.light([x, y + 4, 42], 150, "#ffcf80", 0.9); }), small: mixed(plant(models.bush, ["#4f8f74"]), rocky), mark: (toys, x, y) => toys.put(models.church(true), x, y + 14, { tint: "#efe4d6", other: "#4a5f96", size: 0.95 }) },
    { ground: grass("#9cc26d"), blades: 6, stones: "#d3c3a2", hill: grass("#8cb861"), rock: "#a9a798", water: ["#cdb884", "#6fd0bd", "#1f8f94"], walls: ["#f2dcae", "#e2c48c"], roofs: ["#dcae5c", "#c98f48", "#b87a44"], grow: mixed(plant(models.palm, ["#6cc04e", "#8fd052", "#4fae58"], 1.15), plant(models.palm, ["#6cc04e", "#8fd052"], 1), plant(models.tree, ["#4aa052", "#76b94c", "#3f9460"], 1.05)), small: mixed(plant(models.bush, ["#5fb452", "#86c653", "#49a05c"]), plant(models.mushroom, ["#ef6a4a", "#f2b13c", "#e06aa8"], 0.62), plant(models.flower, ["#ff8a5c", "#ff6fa8", "#ffd84a"], 1.35), rocky), mark: (toys, x, y) => temple(toys, x, y, "#d9cfae", "#86bf55") },
    { ground: { kind: "clay", colour: "#f6cfe0" }, stones: "#c98f6a", hill: { kind: "clay", colour: "#ffe3ee" }, rock: "#a9684a", water: ["#fff1d8", "#a9683f", "#7a4326"], walls: ["#d9a066", "#c98a52"], roofs: ["#fff4fa", "#ff9fc4", "#a8e6dc"], grow: mixed(plant(models.lollipop, ["#ff6fa8", "#5bc8f0", "#ffb03a", "#9b6fe0"]), plant(models.cane, ["#e2314a", "#3fae72"]), plant(models.tree, ["#ffb3d1", "#b9ecdf"], 0.9)), small: mixed(plant(models.mushroom, ["#ff8fb8", "#8fdcf0", "#ffd36a"], 0.6), plant(models.cane, ["#e2314a"], 0.6)), mark: (toys, x, y) => igloo(toys, x, y, "#ffc4da", "#fff0b0") },
    { ground: grass("#97c45f"), blades: 6, stones: "#cbbfae", hill: grass("#89b956"), rock: "#b5aea4", water: ["#ecd7a4", "#8fd8d8", "#3f9fc0"], walls: ["#fff6ea", "#ffe9dc"], roofs: ["#d9606a", "#6f9a7a"], grow: mixed(plant(models.tree, ["#ffb3cf", "#ff9cc0", "#ffd0e0"]), plant(models.tree, ["#ffb3cf", "#ff9cc0"]), plant(models.tree, greens)), small: mixed(plant(models.flower, ["#ffffff", "#ff8fb8", "#ffd04a"], 1.3), plant(models.bush, ["#ffb3cf", "#8fc858"]), rocky), mark: barn },
];

const ballast: Flat[] = [[-32, -1.5], [-28, 1.2], [-23, 4], [-19, 5], [19, 5], [23, 4], [28, 1.2], [32, -1.5]];
const portalSkew = 0.7;
const railShape = (aside: number): Flat[] => [[aside - 2.9, 7], [aside - 2.5, 11], [aside - 1.4, 12.2], [aside + 1.4, 12.2], [aside + 2.5, 11], [aside + 2.9, 7]];
export const layRails = (toys: Diorama, spots: readonly Point[], skin: Skin): void => {
    for (const aside of [-11, 11]) toys.lane(skin, spots.map(({ x, y }): Flat => [x, y]), railShape(aside));
};

const furnish = (toys: Diorama): void => {
    const { loose } = toys;
    const floor = -78;
    toys.floor = floor - 24;
    for (const [board, y] of [-270, -160, -50, 60, 1050, 1160].entries()) loose.box({ kind: "wood", colour: ["#8f6443", "#83593b", "#98694a"][board % 3] }, 960 + (board % 2) * 90, y, floor - 20, 2500, 107, 20, 2);
    const books = ["#d9543f", "#3f7fb0", "#5fa65a", "#efb53a", "#8a63b8", "#e8e0d0", "#3aa0a0"];
    books.forEach((colour, book) => {
        const high = 88 + ((book * 37) % 26);
        loose.within(placed(moved(700 + book * 27, 42, floor), spun(book === 6 ? 0.16 : 0, 1)), () => {
            loose.box({ kind: "cloth", colour }, 0, 0, 0, 24, 60, high, 3);
            loose.box({ kind: "metal", colour: "#e8c25a" }, 0, 30, high * 0.72, 24.6, 1, 4, 0.4);
            loose.box({ kind: "metal", colour: "#e8c25a" }, 0, 30, high * 0.2, 24.6, 1, 2.4, 0.4);
        });
    });
    const fur: Skin = { kind: "felt", colour: "#b98554" };
    loose.ball(fur, 540, 40, floor + 34, 42, 32, 40);
    loose.ball(fur, 540, 48, floor + 92, 32, 28, 28);
    for (const side of [-1, 1]) {
        loose.ball(fur, 540 + side * 25, 44, floor + 115, 11, 7, 11);
        loose.ball({ kind: "felt", colour: "#e8c596" }, 540 + side * 25, 49, floor + 115, 6.5, 4, 6.5);
        loose.ball({ kind: "enamel", colour: "#2a211c" }, 540 + side * 11, 73, floor + 99, 3.4);
        loose.ball(fur, 540 + side * 40, 54, floor + 52, 14, 14, 20);
    }
    loose.ball({ kind: "felt", colour: "#e8c596" }, 540, 70, floor + 86, 14, 12, 11);
    loose.ball({ kind: "enamel", colour: "#2a211c" }, 540, 82, floor + 90, 4.6, 3.4, 3.4);
    loose.post({ kind: "wood", colour: "#a8713f" }, 1130, 40, floor, 34, 10, 4, 28);
    loose.post({ kind: "metal", colour: "#d9b04c" }, 1130, 40, floor + 10, 4, 14, 1);
    loose.ball({ kind: "enamel", colour: "#4fa8d0" }, 1130, 40, floor + 66, 41);
    for (const [turn, up, wide] of [[1.2, 0.35, 15], [1.9, 0.2, 12], [1.55, -0.3, 10], [0.7, -0.1, 9], [2.5, -0.15, 9], [1.7, 0.75, 13]] as const) loose.ball({ kind: "clay", colour: "#7fbf62" }, 1130 + Math.cos(turn) * Math.cos(up) * 36, 40 + Math.sin(turn) * Math.cos(up) * 36, floor + 66 + Math.sin(up) * 36, wide, wide * 0.6, wide * 0.9);
    loose.tube({ kind: "metal", colour: "#d9b04c" }, Array.from({ length: 25 }, (_, step) => [1130 + Math.sin((step / 24) * Math.PI) * 48, 40, floor + 66 - Math.cos((step / 24) * Math.PI) * 48] as const), 2.6, 9);
    for (const [x, wide, high, colour] of [[330, 130, 92, "#cda06c"], [1560, 150, 84, "#d2a878"], [1690, 90, 58, "#c39460"]] as const) {
        loose.box({ kind: "paper", colour }, x, 26, floor, wide, 80, high, 2);
        loose.box({ kind: "paper", colour: "#ecd9b0" }, x, 26.5, floor + 0.5, 20, 81, high + 0.4, 1);
    }
    ["#e2584a", "#4f9fdb", "#f0b83a"].forEach((colour, block) => loose.within(placed(moved(1330 + block * 46 - (block === 2 ? 70 : 0), 58, floor + (block === 2 ? 42 : 0)), spun([0.12, -0.2, 0.3][block])), () => loose.box({ kind: "painted", colour }, 0, 0, 0, 42, 42, 42, 4)));
};

const frame = (toys: Diorama): void => {
    const { loose } = toys;
    const [left, right, top, bottom] = [30, 1890, 156, 984];
    const [wide, high] = [32, 24];
    const oak: Skin = { kind: "wood", colour: "#c8935a" };
    for (const [y, far] of [[top - wide / 2, 0], [bottom + wide / 2, 1]] as const) loose.box(oak, 960, y, -80, right - left + wide * 2 - 6, wide, 80 + high, 6 + far);
    for (const x of [left - wide / 2, right + wide / 2]) loose.box({ ...oak, along: 1 }, x, (top + bottom) / 2, -80, wide, bottom - top + 8, 80 + high - 0.6, 6);
    const brass: Skin = { kind: "metal", colour: "#dfb253" };
    loose.box(brass, 960, 113 + rise * (high + 5), high - 8, 214, 46, 12, 6);
    loose.box({ kind: "enamel", colour: "#2b3a52" }, 960, 113 + rise * (high + 5), high - 6, 204, 36, 11, 5);
    for (const side of [-1, 1]) loose.ball(brass, 960 + side * 94, 113 + rise * (high + 5), high + 5, 3.4, 3.4, 2);
    for (const [x, turnX] of [[left - wide / 2, 1], [right + wide / 2, -1]] as const) for (const [y, turnY] of [[top - wide / 2, 1], [bottom + wide / 2, -1]] as const) {
        loose.slab(brass, [[[x - 18 * turnX, y - 18 * turnY], [x + 46 * turnX, y - 18 * turnY], [x + 46 * turnX, y + 17 * turnY], [x + 17 * turnX, y + 17 * turnY], [x + 17 * turnX, y + 46 * turnY], [x - 18 * turnX, y + 46 * turnY]]], high - 14, 16.6, 2.4);
        for (const [offX, offY] of [[36, 0], [0, 36], [0, 0]]) loose.ball(brass, x + offX * turnX, y + offY * turnY, high + 2, 4, 4, 2.4);
    }
};

export const layTrainTable = (toys: Diorama, { turned, land: number, signs, nodes, ways, rows }: Layout, tones: readonly string[], random: Random): void => {
    const land = toyLands[number];
    const { loose } = toys;
    const across = (x: number) => (turned ? 1920 - x : x);
    const sign = turned ? -1 : 1;
    furnish(toys);
    frame(toys);
    toys.blades = land.blades ?? 0;
    loose.box(land.ground, 960, 570, -40, 1864, 832, 40, 1);

    const rails = ways.flatMap((way) => way.spots);
    const taken: (Point & { size: number })[] = [];
    const isFree = (x: number, y: number, size: number, tall: number) => {
        if (x < 60 + size || x > 1860 - size || y < 186 + size * 0.5 || y > 962 - size * 0.4) return false;
        const home = across(x);
        if (home < 300 + size || home > 1470 - size) return false;
        const covers = (spot: Point, room: number) => {
            const up = Math.max(0, Math.min(tall * 0.62, y - spot.y));
            return Math.hypot(spot.x - x, spot.y - (y - up)) < size + room;
        };
        return rails.every((spot) => !covers(spot, 34)) && nodes.every((node) => !covers(node, 62)) && taken.every((other) => apart(other, { x, y }) > size + other.size);
    };
    const place = (size: number, tall: number, tries: number, put: (x: number, y: number) => void) => {
        for (let attempt = 0; attempt < tries; attempt++) {
            const [x, y] = [between(random, 60, 1860), between(random, 190, 960)];
            if (!isFree(x, y, size, tall)) continue;
            taken.push({ x, y, size });
            put(x, y);
            return true;
        }
        return false;
    };
    const { water } = land;
    if (water) {
        const bank: Skin = { kind: "sand", colour: water[0] };
        const [shallow, deep]: Skin[] = [{ kind: "water", colour: water[1] }, { kind: "water", colour: water[2] }];
        for (const size of [104, 84, 66]) {
            const isIn = place(size, 20, 400, (x, y) => {
                const [wide, tall] = [size * 1.28, size * 0.8];
                toys.swell(x, y, wide, tall, [[0, 2, deep], [0.36, 2, deep], [0.62, 2, { kind: "water", colour: water[1] }], [0.76, 2.4, shallow], [0.8, 4.4, shallow], [0.8, 4.2, bank], [0.87, 5, bank], [0.95, 3, bank], [1.02, -2, bank]], 0.1);
                if (land.ground.kind !== "cotton") toys.put(models.boat(true), x + 6, y + 6, { size: 0.8, z: 2, tint: "#e2584a", other: "#fffdf6", turn: -0.25 });
                for (let stone = 0; stone < 5; stone++) {
                    const turn = random() * 6.28;
                    toys.put(models.rock(variantBy(random)), x + Math.cos(turn) * wide * 0.9, y + Math.sin(turn) * tall * 0.9, { size: between(random, 0.3, 0.6), tint: land.rock, z: 2, turn });
                }
            });
            if (isIn) break;
        }
    }
    place(80, 120, 500, (x, y) => land.mark(toys, x, y + 14));
    for (const size of [92, 80, 62, 54]) place(size, 60, 260, (x, y) => {
        toys.mound(land.hill, x, y, size * 1.25, size * 0.92, size * 0.42);
        for (let tree = 0; tree < 3; tree++) {
            const turn = random() * 6.28;
            land.grow(toys, x + Math.cos(turn) * size * 0.42, y + Math.sin(turn) * size * 0.3, between(random, 0.75, 0.95), random);
        }
    });
    for (let home = 0; home < 8; home++) place(42, 74, 200, (x, y) => {
        if (land.ground.kind === "water") toys.swell(x, y, 58, 40, [[0, 5, sand], [0.6, 4.6, sand], [0.88, 2, sand], [1, -2, sand]]);
        toys.put(models.house(home, land.lit), x, y + 8, { size: between(random, 1.02, 1.16), z: land.ground.kind === "water" ? 4 : 0, turn: between(random, -0.34, 0.34), tint: land.walls[home % land.walls.length], other: land.roofs[home % land.roofs.length] });
    });
    const wood = random() * 90;
    const isWood = (x: number, y: number) => lumps(x / 150 + wood, y / 105, wood) > 0.02;
    for (let tree = 0; tree < 420; tree++) {
        const [x, y] = [between(random, 60, 1860), between(random, 190, 960)];
        if (!isWood(x, y) || !isFree(x, y, 15, 78)) continue;
        taken.push({ x, y, size: 15 });
        land.grow(toys, x, y + 4, between(random, 0.78, 1.24), random);
    }
    for (let bit = 0; bit < 44; bit++) place(9, 14, 20, (x, y) => land.small(toys, x, y, between(random, 0.75, 1.1), random));

    const stones: Skin = { kind: "sand", colour: land.stones };
    for (const way of ways) {
        const spots = way.spots.map(({ x, y }): Flat => [x, y]);
        toys.lane(stones, spots, ballast);
        const ties = Math.floor(way.length / 20);
        for (let tie = 0; tie < ties; tie++) {
            const place = ((tie + 0.5) / ties) * (spots.length - 1);
            const [from, to] = [way.spots[Math.floor(place)], way.spots[Math.min(spots.length - 1, Math.floor(place) + 1)]];
            const share = place % 1;
            const turn = Math.atan2(to.y - from.y, to.x - from.x) + between(random, -0.05, 0.05);
            loose.within(placed(moved(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share, 3.6), spun(turn)), () => loose.box({ kind: "wood", colour: ["#8a5f43", "#7d5439", "#94694a"][tie % 3], along: 1 }, 0, between(random, -0.8, 0.8), 0, 8.4, 36, 4.4, 1.2));
        }
        layRails(toys, way.spots, { kind: "metal", colour: "#a5714d" });
    }

    signs.forEach((home, row) => {
        const y = rows[row];
        loose.box({ kind: "stone", colour: "#cfc6b6" }, across(1745), y + 37, -2, 250, 24, 10, 2);
        for (let slab = 0; slab < 7; slab++) loose.box({ kind: "stone", colour: slab % 2 ? "#f1eadc" : "#e4dccb" }, across(1640 + slab * 35), y + 37, 7, 34, 22, 3, 1.2);
        loose.box({ kind: "painted", colour: tones[home] }, across(1745), y + 27.4, 8.6, 244, 3, 2, 0.8);
        toys.upright(across(1792), y + 3, 0, () => {
            const cream: Skin = { kind: "clay", colour: "#fff4de" };
            const tile: Skin = { kind: "painted", colour: tones[home] };
            const [wide, deep, high] = [120, 38, 30];
            loose.box({ kind: "stone", colour: "#c3bbac" }, 0, 0, -2, wide + 6, deep + 6, 8, 2);
            loose.box(cream, 0, 0, 4, wide, deep, high, 2);
            for (const side of [1, -1]) loose.within(placed(moved(0, 0, high + 24), spun(side > 0 ? 0 : Math.PI), spun(-0.72, 0)), () => {
                loose.box(tile, 0, 14, -4, wide + 12, 30, 3, 1);
                for (let row = 0; row < 4; row++) loose.within(placed(moved(0, 3 + row * 7.6, -1.4), spun(0.1, 0)), () => {
                    for (let piece = 0; piece < 11; piece++) loose.box(tile, (piece - 5) * 12 + (row % 2 ? 2 : -2), 0, 0, 11.6, 9.4, 2.8, 1.3);
                });
            });
            loose.tube(tile, [[-wide / 2 - 6, 0, high + 25], [wide / 2 + 6, 0, high + 25]], 2.8, 10);
            loose.within(moved(0, 5), () => {
                walled(loose, 42, 46, 40, 19, cream);
                roofed(loose, 42, 46, 40, 19, tile, 4, 5);
            });
            const front = 28;
            loose.within(placed(moved(0, front, 47), spun(Math.PI / 2, 0)), () => {
                loose.post({ kind: "metal", colour: "#dfb253" }, 0, 0, -2.4, 8.6, 3, 1);
                loose.post({ kind: "paper", colour: "#fffdf4" }, 0, 0, -3.2, 6.8, 2, 0.4);
            });
            loose.box({ kind: "painted", colour: "#2f3a4a" }, 1.5, front + 3.4, 46.6, 5, 0.8, 1.2, 0.3);
            loose.box({ kind: "painted", colour: "#2f3a4a" }, 0, front + 3.4, 46.6, 1.2, 0.8, 5.4, 0.3);
            loose.box({ kind: "painted", colour: "#ffffff" }, 0, front, 4, 24, 2.4, 29, 2);
            for (const side of [-5.2, 5.2]) loose.box(tile, side, front + 1, 5, 9.4, 2.4, 25, 1.4);
            for (const along of [-41, 41]) {
                loose.box({ kind: "painted", colour: "#ffffff" }, along, deep / 2, 11, 25, 2.6, 19, 1.4);
                loose.box({ kind: "glow", colour: "#ffe0a0", glow: 0.2 }, along, deep / 2 + 0.7, 13, 21, 2.4, 15, 0.8);
                loose.box({ kind: "painted", colour: "#ffffff" }, along, deep / 2 + 1.6, 12, 1.6, 1.6, 17, 0.4);
                loose.box({ kind: "painted", colour: "#ffffff" }, along, deep / 2 + 1.6, 20, 21, 1.6, 1.4, 0.4);
                loose.box(tile, along, deep / 2 + 3, 7.6, 27, 6, 4, 1.4);
                for (const bloom of [-9, -3, 3, 9]) loose.ball({ kind: "clay", colour: ["#ff7fae", "#ffd34d", "#ffffff", "#ff8a5c"][(bloom + 9) / 6] }, along + bloom, deep / 2 + 3.6, 13, 3.4);
            }
            loose.box({ kind: "clay", colour: "#b8644a" }, 42, -6, high + 8, 10, 10, 26, 1.2);
            loose.box({ kind: "stone", colour: "#d8d0c2" }, 42, -6, high + 33, 13, 13, 4, 1.2);
        });
        toys.put(models.lampPost(), across(1862), y + 34, { size: 0.86, z: 9 });
        for (const [x, wide, high, colour] of [[1748, 11, 8, "#a8623c"], [1758, 9, 11, "#3f7fae"]] as const) toys.upright(across(x), y + 38, 9, () => {
            loose.box({ kind: "cloth", colour }, 0, 0, 0, wide, 6, high, 1.6);
            loose.box({ kind: "metal", colour: "#dfb253" }, 0, 0, high * 0.45, wide + 0.6, 6.6, 1.2, 0.4);
        });
        const wood: Skin = { kind: "painted", colour: "#fff3e0" };
        loose.box({ kind: "painted", colour: "#d9443a" }, across(1657), y, 0, 9, 40, 15, 2);
        for (const side of [-11, 11]) {
            loose.box({ kind: "wood", colour: "#8a5f43" }, across(1664), y + side, 0, 14, 7, 17, 1.6);
            loose.within(placed(moved(across(1652), y + side, 8.6), spun(sign < 0 ? Math.PI / 2 : -Math.PI / 2, 1)), () => loose.post({ kind: "enamel", colour: "#2f3742" }, 0, 0, 0, 5, 5, 1.6));
        }
        loose.box(wood, across(1657), y, 13.6, 10, 12, 2.6, 1);
    });

    const [{ y: gate }] = nodes;
    const cliff: Skin = { kind: "stone", colour: land.rock };
    for (const [x, y, high, wide, deep, tall] of [[88, -118, 12, 50, 38, 58], [158, -110, 12, 52, 40, 60], [116, -156, 6, 44, 32, 40], [216, -84, 10, 40, 34, 74], [262, -112, 4, 30, 24, 34], [200, -46, 10, 26, 38, 64], [80, 136, 4, 38, 24, 28], [132, 140, 4, 42, 26, 26]] as const) loose.blob(cliff, across(x), gate + y, high, wide, deep, tall, 0.5, x * 0.13 + y, 1.5, 40);
    toys.rises.push((x, y) => {
        const [home, off] = [across(x), y - gate];
        if (home > 190 && home < 290 && off < -30 && off > -90) return 92;
        return home < 190 && off < -70 && off > -176 ? 44 : home < 150 && off > 104 && off < 150 ? 24 : 0;
    });
    for (const [x, y, size] of [[84, -122, 0.95], [142, -144, 0.85], [226, -62, 0.72], [80, 136, 0.7]] as const) land.grow(toys, across(x), gate + y, size, random);
    for (const [x, y, size] of [[232, 104, 0.9], [166, 150, 0.8], [240, -92, 0.8], [96, 172, 1], [128, 140, 0.6]] as const) land.small(toys, across(x), gate + y, size, random);
    const reach = 42;
    const inside = Array.from({ length: 23 }, (_, step): Flat => [Math.cos((step / 22) * Math.PI) * reach, Math.sin((step / 22) * Math.PI) * 32 + 32]);
    const dark: Skin = { kind: "clay", colour: "#2b211b" };
    loose.within(placed(moved(across(251), gate, 0), spun(sign * -portalSkew), sized(1, 1, 0.94), spun(Math.PI / 2, 0)), () => {
        loose.slab({ kind: "stone", colour: "#cfc5b1" }, [[[-68, -3], [-68, 56], [-60, 82], [-34, 95], [34, 95], [60, 82], [68, 56], [68, -3], [reach, -3], ...inside, [-reach, -3]]], 0, 16, 3.4);
        for (const side of [-1, 1]) loose.box(dark, side * (reach + 5), 34, 14, 10, 78, 50, 1);
        loose.box(dark, 0, 72, 14, 100, 12, 50, 1);
        loose.box(dark, 0, 34, 60, 100, 78, 6, 1);
        loose.box(dark, 0, -1, 14, 100, 3, 50, 1);
        for (const [x, up, deep, wide, tall, long] of [[-34, 74, 40, 46, 34, 34], [26, 74, 34, 46, 36, 27], [0, 88, 34, 44, 22, 28], [58, 40, 34, 26, 48, 30], [-60, 34, 40, 24, 46, 36], [-8, 62, 52, 48, 42, 26]] as const) loose.blob({ kind: "stone", colour: land.rock }, x, up, deep, wide, tall, long, 0.42, x + up, 1.6, 36);
        for (let stone = 0; stone < 9; stone++) {
            const turn = ((stone + 0.5) / 9) * Math.PI;
            loose.within(placed(moved(Math.cos(turn) * (reach + 8), Math.sin(turn) * 40 + 32, 0), spun(turn - Math.PI / 2)), () => loose.box({ kind: "stone", colour: ["#f6eedd", "#e6dcc7", "#eee4d1"][stone % 3] }, 0, 0, -5, stone === 4 ? 21 : 17, stone === 4 ? 23 : 16, 10, 2.6));
        }
        for (const side of [-1, 1]) for (let stone = 0; stone < 3; stone++) loose.box({ kind: "stone", colour: ["#e6dcc7", "#f6eedd", "#eae0cc"][stone] }, side * (reach + 8), 3 + stone * 11.4, -5, 17, 10.6, 10, 2.4);
    });
    const [run] = ways;
    const [entry] = run.spots;
    toys.lane(stones, [[across(196), gate], [entry.x + sign, entry.y]], ballast);
    layRails(toys, [{ x: across(196), y: gate }, { x: entry.x + sign, y: entry.y }], { kind: "metal", colour: "#a5714d" });
    for (const tie of [208, 226, 243]) loose.within(placed(moved(across(tie), gate, 3.6), spun(0)), () => loose.box({ kind: "wood", colour: "#7d5439", along: 1 }, 0, 0, 0, 8.4, 36, 4.4, 1.2));

    loose.box({ kind: "wood", colour: "#b98450", along: 1 }, across(103), gate + 26, 0, 126, 128, 30, 6);
    loose.box({ kind: "enamel", colour: "#2f4a63" }, across(103), gate + 26, 28, 112, 114, 6, 4);
    loose.lathe({ kind: "metal", colour: "#dfb253" }, across(91), gate + 26, 33, eased([[35, 0], [35, 4], [40, 4], [40, 0]], 1.6));
    loose.post({ kind: "enamel", colour: "#16222e" }, across(91), gate + 26, 32, 36, 3, 1);
    for (let lamp = 0; lamp < 5; lamp++) loose.lathe({ kind: "metal", colour: "#dfb253" }, across(145), gate + 26 + (lamp - 2) * 21, 33, eased([[0, 0.6], [6.4, 0.6], [6.4, 3], [8.6, 3], [8.6, 0]], 0.9));
    for (const [x, y] of [[53, -24], [153, -24], [53, 76], [153, 76]] as const) loose.ball({ kind: "metal", colour: "#dfb253" }, across(x), gate + y, 34, 3, 3, 2);
};
