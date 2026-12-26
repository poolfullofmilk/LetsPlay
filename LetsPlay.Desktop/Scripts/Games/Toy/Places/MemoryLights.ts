import { clamp } from "../../Geometry.ts";
import { looks } from "../../Players.ts";
import { between, seeded } from "../../Random.ts";
import { beam, shade } from "../../Scenery.ts";
import { alpha, drawGlow, drawLayer } from "../../Theme.ts";
import { snail } from "../Beasts.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Elder } from "../ElfWood.ts";
import { bracket, clothesPeg, cushion, elder, elfDoor, elfWindow, frogPlayer, giantCap, girthOf, gnarled, hangLights, lantern, postBeetle, ropeWalk, snailLamp, trunkLog, wayTo, woodCap } from "../ElfWood.ts";
import { showToy, splined } from "../Front.ts";
import { gnome } from "../GardenLand.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { fern } from "../LavaLagoonModels.ts";
import { bush, flower, model, tuft } from "../Models.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { letterBox, of, washingLine } from "../Outdoors.ts";
import { leaflet } from "../ParkLand.ts";
import { fieldstone, flagstone, layWater, lily, luck, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, hasLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const night: Partial<Mood> = { lamp: [-0.42, -0.24, 0.875], tint: [0.42, 0.6, 0.84], dome: [0.24, 0.36, 0.46], front: 1.9, contrast: 1.12, richness: 1.14, pool: [960, 600, 1200, 0.42] };
const [middleX, middleY] = [960, 600];
export const pond = { across: 186, down: 178 };
const ring: readonly Flat[] = Array.from({ length: 6 }, (_, pad): Flat => [middleX + 300 * Math.cos(((pad - 1) * Math.PI) / 3), middleY + 300 * Math.sin(((pad - 1) * Math.PI) / 3)]);

const wartRandom = seeded(9);
export const warts = ring.map(() => Array.from({ length: 7 }, (_, wart) => ({ angle: (wart * Math.PI) / 3.5 + between(wartRandom, -0.3, 0.3), reach: between(wartRandom, 68, 80), size: wart % 2 ? between(wartRandom, 5, 8) : between(wartRandom, 10, 14) })));
const foot = 95;
const giant = (pad: number, isLit: boolean): Mould => model(`memory giant ${pad} ${isLit}`, (mould) => giantCap(mould, { colour: looks[pad].colour, isLit, seed: pad, warts: warts[pad] }));

const elders = [
    { x: 150, y: 505, reach: 104, high: 700, seed: 3, roots: [[1.02, 150, 32], [0.3, 170, 30], [2.0, 120, 30], [2.7, 110, 28], [-0.35, 120, 26]] },
    { x: 548, y: 262, reach: 60, high: 420, seed: 8, roots: [[2.0, 84, 20], [0.95, 104, 22], [0.15, 92, 19], [2.8, 86, 19]] },
    { x: 1752, y: 470, reach: 112, high: 680, seed: 12, roots: [[1.1, 118, 32], [0.45, 130, 28], [2.75, 120, 30], [-2.9, 100, 26]] },
    { x: 1432, y: 240, reach: 54, high: 400, seed: 17, roots: [[1.9, 96, 20], [0.9, 88, 20], [2.8, 92, 18], [0.1, 84, 18]] },
    { x: 52, y: 214, reach: 56, high: 340, seed: 21, roots: [[1.3, 80, 18], [0.4, 90, 18]], far: 0.24 },
    { x: 322, y: 158, reach: 45, high: 280, seed: 25, roots: [[2.0, 74, 16], [1.0, 70, 16], [0.1, 70, 14]], far: 0.3 },
    { x: 744, y: 142, reach: 35, high: 250, seed: 28, roots: [[1.8, 66, 13], [0.7, 60, 13]], far: 0.34 },
    { x: 1204, y: 136, reach: 39, high: 250, seed: 31, roots: [[2.2, 66, 14], [1.1, 64, 14], [0.2, 60, 12]], far: 0.34 },
    { x: 1616, y: 170, reach: 47, high: 290, seed: 36, roots: [[1.7, 72, 16], [0.7, 70, 16]], far: 0.3 },
    { x: 1884, y: 220, reach: 58, high: 340, seed: 39, roots: [[1.9, 80, 18], [2.9, 80, 18]], far: 0.22 },
    ...[[202, 96, 25], [436, 88, 22], [640, 92, 26], [846, 78, 18], [1090, 82, 21], [1330, 90, 25], [1512, 94, 21], [1748, 92, 26]].map(([x, y, reach], place) => ({ x, y, reach, high: 170, seed: 44 + place * 3, roots: [[1.4, 40, 9]] as const, far: 0.58 })),
] as const satisfies readonly (Elder & { x: number; y: number })[];
const onBark = (toys: Diorama, { x, y, ...tree }: (typeof elders)[number], mould: Mould, turn: number, z: number, size: number, lamp = 0): void => {
    const far = girthOf(tree, turn, z) - 2;
    toys.copy(mould, placed(moved(x + Math.cos(turn) * far, y + Math.sin(turn) * far, z), sized(size), spun(turn - Math.PI / 2)));
    if (lamp) toys.light([x + Math.cos(turn) * (far + 26), y + Math.sin(turn) * (far + 26), z + 34 * size], 150, "#ffb45c", lamp);
};
const wound = (steps: number, ...spots: Flat[]): Flat[] => splined(spots.map(([x, y]): Vec => [x, y, 0]), steps).map(([x, y]): Flat => [x, y]);
const ways = [wound(9, [176, 640], [282, 704], [410, 700], [536, 652]), wound(5, [1474, 682], [1424, 670], [1384, 644]), wound(9, [250, 742], [330, 822], [330, 930], [250, 1090])];
const stairs = splined([[1730, 612, 101], [1672, 656, 78], [1606, 686, 48], [1540, 694, 20], [1486, 684, 0]], 6);

const tones = [["#38745c", "#6faa6d"], ["#27584c", "#4f8b59"], ["#454436", "#6f6448"], ["#6a6150", "#8f806a"]].map((pair) => pair.map(colourOf));
const outAt = (x: number, y: number): number => Math.hypot((x - middleX) / 1.2, y - middleY) + 60 * lumps(x / 110, y / 100, 3);
const highAt = (x: number, y: number): number => {
    const out = outAt(x, y);
    return 26 * smooth(450, 880, out) + 12 * (lumps(x / 74, y / 66, 1) + 0.4) * smooth(400, 540, out);
};
const trodden = ways.flat();
const nearWay = (x: number, y: number): number => {
    if (y < 590 || (x > 580 && x < 1340) || x > 1520) return 200;
    let least = 40000;
    for (const [atX, atY] of trodden) least = Math.min(least, (x - atX) ** 2 + (y - atY) ** 2);
    return Math.sqrt(least);
};
const layGround = (toys: Diorama): void => {
    const { loose } = toys;
    const [columns, rows, step] = [178, 112, 12];
    const highs = Array.from({ length: columns * rows }, (_, at) => {
        const [x, y] = [(at % columns) * step - 100, Math.floor(at / columns) * step - 120];
        return highAt(x, y) - 15 * smooth(1.05, 0.96, Math.hypot((x - middleX) / pond.across, (y - middleY) / pond.down));
    });
    const at = (column: number, row: number) => highs[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];
    loose.weave(columns, rows, (column, row) => {
        const [x, y] = [column * step - 100, row * step - 120];
        const [out, band] = [outAt(x, y), (Math.hypot(x - middleX, y - middleY) - 300) / 60];
        const share = clamp(lumps(x / 210, y / 160, 4) + 0.4 * lumps(x / 46, y / 40, 9) + 0.52 - 0.24 * Math.exp(-(band ** 2)), 0, 1);
        const [turf, moss, litter, soil] = tones.map(([dark, light]) => blend(dark, light, share));
        const worn = blend(moss, litter, smooth(0.06, 0.24, lumps(x / 96, y / 84, 7)) * smooth(480, 560, out));
        loose.wear({ kind: out < 440 ? "grass" : "foliage", colour: "#ffffff" });
        loose.dye(blend(blend(turf, worn, smooth(410, 480, out)), soil, smooth(36, 16, nearWay(x, y) + 14 * lumps(x / 20, y / 20, 6))));
        loose.corner(x, y, at(column, row), at(column - 1, row) - at(column + 1, row), at(column, row - 1) - at(column, row + 1), step * 2);
    });
};
const layFloor = (toys: Diorama): void => {
    toys.rises.push(highAt);
    layGround(toys);
    layWater(toys, () => 1, { x: middleX, y: middleY, wide: pond.across, high: pond.down }, ["#0b1c30", "#0c2236", "#10303e", "#1a4a4c"], -7, "glass", 1.02);
    for (const way of ways) for (let step = 1; step < way.length; step += 3) toys.put(flagstone(step * 3), way[step][0] + 14 * (luck(step, 4) - 0.5), way[step][1] + 10 * (luck(step, 7) - 0.5), { size: 1.25 + 0.6 * luck(step, 9), turn: step * 1.9, tint: of(["#8b8a94", "#74757f", "#9b958f"], step * 5), z: highAt(...way[step]) - 1.6 });
    for (let stone = 0; stone < 38; stone++) {
        const turn = ((stone + 0.5 * luck(3, stone)) / 38) * whole;
        const out = 1.03 + 0.05 * luck(5, stone);
        toys.put(fieldstone(stone * 5 + 1), middleX + Math.cos(turn) * pond.across * out, middleY + Math.sin(turn) * pond.down * out, { size: 1 + 0.75 * luck(8, stone) ** 1.5, turn: turn + luck(11, stone), tint: of(["#7f8593", "#6c7280", "#8e8d94", "#62766f", "#757a86"], stone * 3), z: -3 });
    }
    for (const [x, y, size, kind] of [[-128, 84, 1.9, 0], [-96, 122, 1.3, 1], [128, -84, 1.7, 0], [146, 58, 1.2, 1], [-16, 156, 1.4, 1], [30, 162, 1, 1]] as const) toys.put(lily(kind), middleX + x, middleY + y, { size, turn: x, z: -6.4, tint: of(["#4f8f63", "#5c9a5c", "#43806a"], x + 200), other: "#d995b4" });
};
const layWoods = (toys: Diorama): void => {
    const { loose } = toys;
    for (const tree of elders) loose.within(moved(tree.x, tree.y, highAt(tree.x, tree.y) * 0.6), () => elder(loose, tree));
    const [great, slim, tall, small] = elders;
    onBark(toys, great, elfDoor(0), 1.42, 6, 1.24, 0.95);
    onBark(toys, great, elfWindow(0), 1.02, 158, 1.16, 0.62);
    onBark(toys, great, elfWindow(1), 1.98, 226, 1.1, 0.5);
    onBark(toys, great, elfWindow(3), 0.72, 74, 1);
    onBark(toys, great, elfDoor(2), 0.74, 244, 0.86, 0.6);
    onBark(toys, slim, elfWindow(2), 1.42, 104, 0.92, 0.5);
    onBark(toys, slim, elfDoor(0), 2.12, 184, 0.7, 0.5);
    onBark(toys, tall, elfDoor(2), 1.72, 104, 1.14, 0.95);
    onBark(toys, tall, elfDoor(1), 1.16, 6, 0.92, 0.6);
    onBark(toys, tall, elfWindow(1), 1.24, 214, 1.06, 0.55);
    onBark(toys, tall, elfWindow(0), 2.2, 232, 0.96, 0.5);
    onBark(toys, small, elfDoor(1), 1.5, 4, 0.72, 0.5);
    onBark(toys, small, elfWindow(3), 1.9, 116, 1);
    onBark(toys, elders[5], elfWindow(3), 1.3, 92, 0.9);
    onBark(toys, elders[8], elfWindow(0), 1.7, 84, 0.66);
    onBark(toys, elders[7], elfWindow(3), 1.5, 74, 0.8);
    for (const [tree, turn, z, size, kind] of [[great, 0.5, 236, 1.8, 0], [slim, 2.2, 178, 1.3, 1], [great, 2.3, 112, 1, 2], [great, 2.12, 86, 0.76, 0], [tall, 0.42, 142, 1.1, 1], [tall, 0.6, 112, 0.8, 2], [slim, 0.8, 58, 0.8, 0], [small, 0.7, 88, 0.8, 1], [tall, 2.5, 60, 0.9, 0]] as const) {
        const far = girthOf(tree, turn, z) + 9 * size;
        toys.copy(bracket(kind), placed(moved(tree.x + Math.cos(turn) * far, tree.y + Math.sin(turn) * far, z), sized(size), spun(turn * 3)));
    }
    ropeWalk(loose, [262, 520, 244], [492, 304, 184], { sag: 20, wide: 17, seed: 5 });
    for (const share of [0.3, 0.66]) loose.within(moved(262 + 230 * share + 12, 520 - 216 * share + 14, 244 - 60 * share - 22), () => lantern(loose, 0, 0, 0, 0.9));
    toys.light([376, 420, 210], 170, "#ffb45c", 0.7);

    gnarled(loose, stairs.map(([x, y, z]): Vec => [x, y, z - 27]), (share) => 33 - 12 * share, (share, up) => blend(colourOf("#4a3f45"), colourOf("#4c7f55"), clamp(0.3 + 0.5 * up + lumps(share * 9, up * 2, 4), 0, 1)), 18);
    for (const [step, [x, y, z]] of stairs.entries()) {
        const [from, to] = [stairs[Math.max(0, step - 1)], stairs[Math.min(stairs.length - 1, step + 1)]];
        const turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
        loose.within(placed(moved(x, y, z), spun(turn + 0.14 * (luck(step, 3) - 0.5))), () => loose.box({ kind: "wood", colour: of(["#a5805c", "#8f6d4e", "#b8936a"], step * 2 + (step >> 2)), along: 2 }, 0, 0, -3, 12.6, 42 + 5 * luck(step, 6), 6, 1.6));
        if (step % 4 === 0) loose.within(placed(moved(x, y, z), spun(turn)), () => loose.tube({ kind: "stone", colour: "#6f5a4c" }, [[0, -22, -8], [1, -23, 18], [-0.6, -23, 34]], 2.6, 7));
    }
    loose.box({ kind: "wood", colour: "#9a7552", along: 1 }, 1738, 604, 97, 76, 34, 6, 2);
    loose.within(moved(1704, 656, 92), () => lantern(loose, 0, 0, 0, 0.9));
    loose.tube({ kind: "stone", colour: "#6f5a4c" }, [[1704, 668, 34], [1705, 668, 92], [1704, 658, 98]], 2.2, 7);
    toys.light([1690, 660, 96], 150, "#ffb45c", 0.7);
    toys.put(letterBox(2), 1452, 640, { size: 1.12, tint: "#a2503c", turn: 0.24 });

    trunkLog(loose, [1366, 954, 24], [1858, 886, 24], 33, 6);
    for (const [end, x, y] of [[0, 1346, 916], [1, 1884, 850]]) loose.tube({ kind: "stone", colour: "#6f5a4c" }, [[x, y, 0], [x + 5 - end * 9, y, 90], [x - 3 + end * 6, y, 176]], (share) => 4.4 - 1.8 * share, 8);
    hangLights(loose, [1343, 916, 176], [1887, 850, 176], 7, 21);
    for (const x of [1450, 1620, 1790]) toys.light([x, 950 - (x - 1450) * 0.14, 120], 190, "#ffc070", 0.75);
};
const foxes = [[86, 786], [1836, 690], [396, 372], [1356, 300], [612, 1000], [1312, 976], [1548, 400], [300, 1010]] as const;
const layPlants = (toys: Diorama): void => {
    const free = (x: number, y: number) => nearWay(x, y) > 34 && !(x > 1330 && y > 850 && y < 1000);
    for (let plant = 0; plant < 150; plant++) {
        const [turn, share] = [plant * 2.39996, luck(21, plant)];
        const [x, y] = [middleX + Math.cos(turn) * (520 + 470 * share), middleY + Math.sin(turn) * (440 + 130 * share)];
        if (free(x, y) && x > -20 && x < 1940 && y > 96) toys.put(cushion(plant * 3 + 1), x, y, { size: 0.6 + 1.5 * luck(23, plant) ** 2, turn: plant, tint: of(["#3f7a57", "#5a9258", "#2f6655", "#6d9c56", "#3d7a68"], plant * 7) });
    }
    for (const [cluster, [x, y, size]] of ([[36, 690, 1.5], [330, 560, 1], [398, 452, 1.1], [664, 232, 0.9], [440, 300, 1], [860, 164, 0.7], [1068, 160, 0.7], [1300, 232, 0.9], [1346, 366, 1], [1560, 330, 1.1], [1610, 470, 1.2], [1900, 700, 1.4], [1868, 770, 1.2], [1270, 1000, 1.1], [668, 1012, 1.1], [520, 1034, 1.2], [160, 1000, 1.6], [40, 900, 1.5], [1560, 770, 1], [220, 300, 1], [1700, 260, 1]] as const).entries()) for (let leaf = 0; leaf < 3; leaf++) {
        const [atX, atY] = [x + (leaf - 1) * 42 * size * (0.8 + 0.5 * luck(cluster, leaf)), y + (leaf % 2) * 22 * size - 8 * luck(leaf, cluster)];
        toys.put(fern(((cluster + leaf) % 3) * 2), atX, atY, { size: size * (1.1 - leaf * 0.22 + 0.4 * luck(cluster + 4, leaf)), turn: cluster + leaf * 2, tint: of(["#4f9a62", "#3d7f6a", "#6aa65a"], cluster + leaf * 2) });
    }
    for (const [x, y, size, kind] of [[430, 150, 1.6, 2], [566, 128, 1.3, 0], [900, 98, 1.2, 2], [1020, 94, 1, 3], [1290, 128, 1.5, 0], [1520, 140, 1.4, 2], [1770, 160, 1.7, 3], [130, 150, 1.5, 0], [1300, 60, 1.6, 2], [700, 60, 1.6, 0]] as const) toys.put(bush(kind), x, y, { size, turn: x, tint: of(["#2f6a58", "#3f7a55", "#2a5f5c"], kind) });
    for (let cap = 0; cap < 26; cap++) {
        const gap = cap % 6;
        const turn = ((gap - 0.5) * Math.PI) / 3 + 0.3 * (luck(31, cap) - 0.5);
        const out = 300 + 46 * (luck(33, cap) - 0.5);
        toys.put(woodCap(cap * 2 + gap), middleX + Math.cos(turn) * out, middleY + Math.sin(turn) * out, { size: 0.7 + 0.7 * luck(35, cap), turn: cap, tint: of(["#c4b196", "#a8937c", "#d0c1a6"], cap) });
    }
    for (const [cluster, [x, y]] of foxes.entries()) {
        for (let cap = 0; cap < 4; cap++) toys.put(woodCap(cluster + cap * 2, true), x + 15 * (cap - 1.5) + 8 * luck(cap, cluster), y + 9 * (cap % 2) + 6 * luck(cluster, cap), { size: 0.62 + 0.5 * luck(cluster + 9, cap), turn: cap });
        if (cluster < 6) toys.light([x, y + 6, 30], 120, "#5fe0c4", 0.5);
    }
    for (const [pad, [x, y]] of ring.entries()) for (let blade = 0; blade < 6; blade++) {
        const turn = 0.1 + blade * 0.58 + 0.3 * luck(pad, blade);
        const at: Flat = [x + Math.cos(turn) * (40 + 7 * luck(blade, pad)), y + foot + Math.sin(turn) * (32 + 6 * luck(blade, pad))];
        if (blade % 3 === 1) toys.put(cushion(pad + blade), ...at, { size: 0.5 + 0.2 * luck(pad, blade), tint: of(["#4d8a5a", "#3c7758"], pad) });
        else toys.put(tuft(), ...at, { size: 0.9 + 0.6 * luck(pad + 5, blade), turn: blade, tint: of(["#5b9a62", "#478663", "#74a45c"], pad + blade) });
    }
    for (let bud = 0; bud < 54; bud++) {
        const [turn, spread] = [Math.floor(bud / 6) * 2.1 + 0.5, luck(41, bud)];
        const [x, y] = [middleX + Math.cos(turn) * 470 + 90 * (luck(43, bud) - 0.5), middleY + Math.sin(turn) * 372 + 60 * (spread - 0.5)];
        if (free(x, y)) toys.put(flower(bud), x, y, { size: 0.8 + 0.5 * luck(45, bud), tint: of(["#b9c9ee", "#dcd0f0", "#e6dcc0"], Math.floor(bud / 6)) });
    }
    const leaf = model("memory leaf", (mould) => leaflet(mould, -3, 0, 0.5, 0, 1, 0));
    for (let dropped = 0; dropped < 170; dropped++) {
        const [x, y] = [luck(51, dropped) * 1920, 150 + luck(53, dropped) * 900];
        if (outAt(x, y) > 470) toys.put(leaf, x, y, { size: 1.2 + luck(55, dropped), turn: dropped, tint: of(["#8a6a42", "#a5793f", "#6f5a3e", "#94824a"], dropped * 3) });
    }
    toys.put(gnome(), 262, 652, { size: 1.1, turn: 0.3 });
    clothesPeg(toys.loose, 404, 884, 84);
    clothesPeg(toys.loose, 598, 930, 80);
    washingLine(toys, [402, 884, 82], [597, 930, 78], { size: 1, sag: 9, seed: 6 });
};
const layWood = (toys: Diorama): void => {
    toys.top = 700;
    layFloor(toys);
    layWoods(toys);
    layPlants(toys);
    for (const [pad, [x, y]] of ring.entries()) toys.copy(giant(pad, false), moved(x, y + foot));
};

const litGiants = ring.map((_, pad): Wanted => ({ key: `memory lit ${pad}`, box: [214, 242, -15, 0], floats: true, build: (toys) => { toys.top = 170; toys.copy(giant(pad, true), moved(0, foot)); } }));
const poses = [0, 1, 2, 3];
const players = poses.map((pose) => ring.map((_, kind): Wanted => ({ key: `memory frog ${kind} ${pose}`, box: [150, 150, 26, 4], floats: true, build: (toys) => { toys.put(frogPlayer(kind, pose / 3), 0, 0, { size: 1.42, turn: Math.PI / 2 + [0.5, 0.3, 0.1, 0, -0.12, 0.3][kind] }); toys.light([-20, 50, 110], 190, "#ffd09a", 0.9); } })));
const beetle = (face: number, stride: number): Wanted => ({ key: `memory post ${face} ${stride}`, box: [136, 116, 14, 0], floats: true, build: (toys) => { toys.put(postBeetle(stride), 0, 0, { size: 1.36, turn: (Math.PI * face) / 8 - 0.24, leaning: 0.075 * face - 0.3, z: 8 }); toys.light([10, 40, 80], 150, "#ffd09a", 0.8); } });
const beetles = Array.from({ length: 9 }, (_, face) => (face % 8 ? [0] : poses).map((stride) => beetle(face, stride))).flat();
const lampSnail: Wanted = { key: "memory snail", box: [184, 170, 34, 8], floats: true, build: (toys) => { toys.put(snail(0), 0, 0, { size: 3.3, tint: "#c98a5a" }); snailLamp(toys.loose); toys.light([30, 26, 66], 150, "#ffc070", 1.5); } };

const halos = [[170, 588, 70], [214, 596, 40], [112, 430, 50], [204, 478, 46], [234, 330, 60], [426, 260, 42], [343, 322, 42], [518, 152, 54], [556, 246, 44], [1734, 468, 86], [1770, 488, 40], [1690, 392, 46], [1788, 412, 48], [1704, 588, 46], [1800, 566, 50], [1438, 284, 48], ...Array.from({ length: 7 }, (_, step) => [1343 + 68 * (step + 1), 785 - 8.2 * (step + 1) + 63 * ((step + 1) / 8) * (1 - (step + 1) / 8), 44])] as const;
const drawScene = (context: Paint): boolean => {
    const [role, key] = ["memoryLights place", ""];
    const lay = (own: Paint) => drawToyLayer(own, role, key, layWood, night);
    if (!hasLayer(context, role, key)) return lay(context);
    drawLayer(context, "memoryLights wood", key, (own) => {
        lay(own);
        const haze = own.createLinearGradient(0, 0, 0, 260);
        for (const [at, shown] of [[0, 0.86], [0.4, 0.5], [1, 0]]) haze.addColorStop(at, alpha("#0b2434", shown));
        own.fillStyle = haze;
        own.fillRect(0, 0, 1920, 260);
        own.filter = `blur(${Math.round(own.canvas.width / 90)}px)`;
        for (const [from, to, wide] of [[560, 820, 250], [880, 1190, 300], [1210, 1480, 230]]) beam(own, "#a9d6e6", 0.24, [from, -40], [to, 860], 50, wide);
        own.filter = "none";
        const { width } = own.canvas;
        const [scale, top] = [width / 1920, ring[0][1] - 99];
        const [caps, mirror] = [0, 0].map(() => new OffscreenCanvas(Math.ceil(520 * scale), Math.ceil(210 * scale)).getContext("2d")!);
        caps.drawImage(own.canvas, -700 * scale, -top * scale);
        mirror.scale(scale, scale);
        for (const pad of [0, 5]) for (let row = 0; row < 198; row++) {
            const half = Math.sqrt(99 ** 2 - (row - 98.5) ** 2);
            const left = ring[pad][0] - half - 700;
            mirror.drawImage(caps.canvas, left * scale, (197 - row) * scale, 2 * half * scale, scale, left + (0.5 + row / 50) * Math.sin(row * 0.36 + 6 * lumps(row / 31, pad, 0)), row, 2 * half, 1.6);
        }
        const fade = mirror.createLinearGradient(0, 0, 0, 198);
        for (const [at, shown] of [[0, 0.52], [0.5, 0.36], [1, 0]]) fade.addColorStop(at, `rgba(0, 0, 0, ${shown})`);
        mirror.globalCompositeOperation = "destination-in";
        mirror.fillStyle = fade;
        mirror.fillRect(0, 0, 520, 210);
        own.save();
        own.beginPath();
        own.ellipse(middleX, middleY, pond.across - 9, pond.down - 9, 0, 0, whole);
        own.clip();
        own.filter = `blur(${1.6 * scale}px)`;
        own.drawImage(mirror.canvas, 700, top + foot * 2, mirror.canvas.width / scale, mirror.canvas.height / scale);
        own.restore();
        own.save();
        own.globalAlpha = 0.6;
        drawGlow(own, 1012, 478, 84, "#b9d4f4");
        own.globalAlpha = 0.92;
        own.fillStyle = "#ebe6c8";
        own.beginPath();
        own.arc(1010, 478, 19, 0.5, 3.9);
        own.arc(1016.4, 473.4, 17.4, 3.62, 0.78, true);
        own.fill();
        own.globalCompositeOperation = "lighter";
        for (const [x, y, reach] of halos) { own.globalAlpha = 0.34; drawGlow(own, x, y, reach, "#ff9c3e"); }
        for (const [x, y] of foxes) { own.globalAlpha = 0.3; drawGlow(own, x, y - 12, 62, "#2fbfa6"); }
        own.restore();
    }, null);
    return true;
};
const bathe = (context: Paint, pad: number, lit: number): void => {
    const [x, y] = ring[pad];
    const { colour } = looks[pad];
    context.save();
    context.globalAlpha = lit;
    context.globalCompositeOperation = "color-dodge";
    const light = context.createRadialGradient(x, y + 40, 60, x, y + 40, 400);
    for (const [at, shown] of [[0, 0.8], [0.3, 0.55], [0.65, 0.2], [1, 0]]) light.addColorStop(at, alpha(mixed(colour, "#000000", 0.24), shown));
    context.fillStyle = light;
    context.fillRect(x - 400, y - 360, 800, 800);
    context.globalCompositeOperation = "source-over";
    drawGlow(context, x, y, 210, colour);
    context.restore();
};

const cycle = 27000;
const alongStairs = wayTo(stairs);
const drawBeetle = (context: Paint, elapsed: number): void => {
    const since = Math.max(0, elapsed + 6000) % cycle;
    const isDown = since > cycle / 2;
    const time = (since % (cycle / 2)) / (cycle / 2);
    const [gone, back] = [smooth(0.09, 0.9, time), smooth(0, 0.08, time)];
    const [share, turned] = isDown ? [0.06 + 0.9 * gone, back] : [0.96 - 0.9 * gone, 1 - back];
    const [[x, y, z], [toX, toY]] = [alongStairs(share), alongStairs(share + 0.03)];
    const [face, heading] = [Math.round(turned * 8), (Math.atan2(toY - y, toX - x) + whole) % whole - Math.PI * (1 - turned)];
    shade(context, x + 5, y - 0.75 * z + 4, 34, 21, heading, 0.5);
    showToy(context, beetle(face, face % 8 ? 0 : Math.floor(gone * 36) % 4), x, y - 0.75 * z, { turn: heading - (Math.PI * face) / 8 + 0.24 });
};
export const drawWood = (context: Paint, lit: readonly number[], elapsed: number): boolean => {
    if (!drawScene(context)) return false;
    keepToys(context, litGiants, 1, true);
    lit.forEach((light, pad) => { if (light > 0) bathe(context, pad, light); });
    inMood(night, () => {
        keepToys(context, [...players.flat(), ...beetles, lampSnail], 1, true);
        for (const [kind, light] of lit.entries()) {
            const share = 0.09 + kind * 0.164;
            const [x, y] = [1366 + 492 * share, 954 - 68 * share - 43];
            shade(context, x + 5, y + 3, 32, 13, -0.14, 0.5);
            showToy(context, players[Math.round(light * (1.6 + 1.4 * Math.sin(elapsed / 75 + kind)))][kind], x, y - 5 * light);
        }
        drawBeetle(context, elapsed);
        const x = 176 + clamp(elapsed / 60000, -0.2, 1.4) * 130;
        drawGlow(context, x + 30, 846, 120, "#ffb45c");
        shade(context, x + 6, 852, 56, 15, 0, 0.55);
        showToy(context, lampSnail, x, 850 + 1.2 * Math.sin(elapsed / 900));
    });
    return true;
};
export const drawGiant = (context: Paint, pad: number, lit: number, hover: number): void => {
    const shown = Math.max(lit, 0.24 * hover);
    if (shown <= 0) return;
    context.globalAlpha = shown;
    if (!showToy(context, litGiants[pad], ...ring[pad])) {
        context.fillStyle = looks[pad].colour;
        context.beginPath();
        context.arc(...ring[pad], 100, 0, whole);
        context.fill();
    }
    context.globalAlpha = 1;
};
