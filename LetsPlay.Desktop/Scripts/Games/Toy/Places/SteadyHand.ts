import type { Point } from "../../Contract.ts";
import { disc, shade } from "../../Scenery.ts";
import { alpha, drawGlow, ease } from "../../Theme.ts";
import { cow, dog, hen } from "../Beasts.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { appleTree, driveIn, films, filmToy, freightLong, freightToy, layField, layRails, layScreen, maize, saucers, saucerToy, telegraphPole } from "../FarmLand.ts";
import { person } from "../Folk.ts";
import { showToy, splined } from "../Front.ts";
import { barrow, bloom } from "../GardenLand.ts";
import { layGround } from "../GolfCourse.ts";
import { pumpkin, scarecrow, wheat } from "../IsleModels.ts";
import { bush, oak, tree, tuft } from "../Models.ts";
import type { Flat, Kind, Skin, Vec } from "../Mould.ts";
import { lumps, moved, placed, spun } from "../Mould.ts";
import { bale, barn, car, farmhouse, fenced, letterBox, signpost, silo, streetLamp, strung, tractor, washingLine, windPump } from "../Outdoors.ts";
import { layWater, luck, reed, whole } from "../Props.ts";
import { kiosk } from "../Shores.ts";
import { drawPlume, steam } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { drawToyLayer, inMood, keepToys, type Wanted } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const nightly: Partial<Mood> = { tint: [0.28, 0.54, 1], dome: [0.15, 0.25, 0.48], front: 2, exposure: 1, contrast: 1.1, pool: [960, 540, 1300, 0.3] };
const daily: Partial<Mood> = { pool: [0, 0, 1, 0] };

const ramp = (kind: Kind, from: string, to: string): Skin[] => Array.from({ length: 12 }, (_, step) => ({ kind, colour: mixed(from, to, step / 11) }));
const moonlit = (night: boolean, share = 0.48) => (colour: string): string => (night ? mixed(colour, "#3f7f90", share) : colour);
const grasses = [false, true].map((night) => ([["#5f8a3f", "#87a94e"], ["#6f9f45", "#94b957"], ["#7a9a45", "#a3b35c"]] as const).map((pair) => ramp("grass", ...(pair.map(moonlit(night)) as [string, string]))));
const tonesOf = (night: boolean, from: string, to: string) => {
    const tones = Array.from({ length: 24 }, (_, step) => moonlit(night, 0.14)(mixed(from, to, step / 23)));
    return (share: number): string => tones[Math.max(0, Math.min(23, Math.round(share * 23)))];
};

const smile = { x: 322, y: 352, reach: 128 };
const isTrodden = (x: number, y: number): boolean => {
    const [across, down] = [x - smile.x, y - smile.y];
    const [far, turn] = [Math.hypot(across, down), Math.atan2(down, across)];
    const isMouth = Math.abs(far - 76) < 10 && turn > 0.32 && turn < Math.PI - 0.32;
    const isEnd = [0.32, Math.PI - 0.32].some((end) => Math.hypot(across - Math.cos(end) * 76, down - Math.sin(end) * 76) < 15);
    const isEye = [-43, 43].some((eye) => Math.hypot(across - eye, (down + 36) * 0.76) < 17);
    const isMoon = [[196, -92, 24], [226, -34, 15], [-206, 96, 24], [-232, 36, 15]].some(([moonX, moonY, reach]) => Math.hypot(across - moonX, down - moonY) < reach);
    return Math.abs(far - smile.reach) < 10 || isMouth || isEnd || isEye || isMoon;
};

const pond = { x: 1092, y: 884, wide: 104, high: 62 };
const shoreAt = (turn: number): number => 1 + 0.07 * Math.sin(turn * 2 + 1) + 0.06 * Math.sin(turn * 3 + 2);
const pondAt = (x: number, y: number): number => {
    const [across, down] = [(x - pond.x) / pond.wide, (y - pond.y) / pond.high];
    return Math.hypot(across, down) / shoreAt(Math.atan2(down, across));
};

const across: readonly Flat[] = [[-60, 566], [200, 576], [480, 566], [742, 582], [1020, 594], [1300, 578], [1620, 590], [1980, 576]];
const downward: readonly Flat[] = [[716, 150], [710, 300], [722, 460], [742, 582], [752, 740], [738, 900], [746, 1130]];

const layRoad = (toys: Diorama, night: boolean, spots: readonly Flat[], size: number): void => {
    const way = splined(spots.map(([x, y]): Vec => [x, y, 0]), 8).map(([x, y]): Flat => [x, y]);
    const sand = (colour: string): Skin => ({ kind: "sand", colour: moonlit(night, 0.14)(colour) });
    toys.lane(sand("#b9a37f"), way, [[-23, -4], [-19, 1.4], [-13, 2.6], [13, 2.6], [19, 1.4], [23, -4]].map(([out, up]) => [out * size, up] as const));
    for (const side of [-1, 1]) toys.lane(sand("#94805f"), way, [[-4.4, 2.2], [-2.6, 3.1], [2.6, 3.1], [4.4, 2.2]].map(([out, up]) => [(side * 10.4 + out) * size, up] as const));
    toys.lane({ kind: "grass", colour: moonlit(night)("#8c9c52") }, way, [[-3.6, 2], [0, 4], [3.6, 2]].map(([out, up]) => [out * size, up] as const));
    way.forEach(([x, y], at) => {
        for (const side of [-1, 1]) toys.loose.blob({ kind: "stone", colour: ["#a89a84", "#8d8271", "#bfb196"][at % 3] }, x + side * (21 + 5 * luck(at, side + 2)) * size, y + 9 * luck(at, side + 5), 1.6, 3.4 + 2 * luck(at, 3), 3, 2.2, 0.24, at, 1.4, 8);
    });
};

const layWheat = (toys: Diorama, night: boolean): void => {
    const [trodden, standing] = [tonesOf(night, "#dcc07c", "#c3a05a"), tonesOf(night, "#b98a2c", "#e0b24a")];
    layField(toys, {
        loop: [[-60, 184], [676, 182], [684, 380], [700, 540], [-60, 530]], kind: "grass", high: 13, step: [6, 6],
        toneAt: (x, y) => (isTrodden(x, y) ? trodden(lumps(x / 9, y / 9, 2) + 0.5) : standing(0.5 + 0.9 * lumps(x / 70, y / 40, 6) + 0.3 * Math.sin(y / 3.6))),
        upAt: (x, y) => (isTrodden(x, y) ? -11 : 1.6 * Math.sin(y / 3.6)),
    });
    for (let stalk = 0; stalk < 150; stalk++) {
        const [x, y] = stalk < 86 ? [-30 + stalk * 8.4, 536 + 4 * luck(stalk, 3)] : [671 + (stalk - 86) * 0.36 + 6 * luck(stalk, 2), 190 + (stalk - 86) * 5.4];
        toys.put(wheat(stalk % 6), x, y, { size: 1.05 + 0.3 * luck(stalk, 1), tint: moonlit(night, 0.16)("#efc763"), z: 0 });
    }
};

const layMaize = (toys: Diorama, night: boolean): void => {
    const soil = tonesOf(night, "#6b4b34", "#8a6446");
    layField(toys, { loop: [[-60, 634], [306, 630], [314, 1140], [-60, 1140]], kind: "sand", high: 4, step: [16, 6], toneAt: (_x, y) => soil(0.5 + 0.5 * Math.cos(((y - 660) / 31) * whole)), upAt: (_x, y) => 2 * Math.cos(((y - 660) / 31) * whole) });
    for (let row = 0; row < 16; row++) for (let at = 0; at < 6; at++) toys.put(maize(row * 3 + at), -26 + at * 61 + 5 * luck(row, at), 660 + row * 31, { size: 0.98 + 0.12 * luck(at, row), z: 5, turn: luck(row, at + 3) < 0.5 ? 0 : Math.PI, tint: night ? "#8fb2d6" : "#ffffff" });
};

const layPumpkins = (toys: Diorama, night: boolean): void => {
    const soil = tonesOf(night, "#5f4230", "#85603f");
    layField(toys, { loop: [[352, 634], [700, 636], [706, 760], [690, 1140], [360, 1140]], kind: "sand", high: 4, step: [14, 6.5], toneAt: (x, y) => soil(0.5 + 0.45 * Math.cos(((y - 668) / 44) * whole) + 0.3 * lumps(x / 30, y / 30, 3)), upAt: (_x, y) => 3.4 * Math.cos(((y - 668) / 44) * whole) });
    for (let row = 0; row < 10; row++) for (let at = 0; at < 9; at++) {
        const [x, y] = [382 + at * 36 + 13 * (luck(row, at) - 0.5), 668 + row * 44 + 8 * (luck(at, row) - 0.5)];
        if (Math.hypot(x - 528, y - 800) < 34 || x > 684) continue;
        toys.put(bush((row + at * 3) % 5), x + 13, y + 3, { size: 0.42 + 0.14 * luck(at, row + 2), tint: moonlit(night, 0.3)(["#6f9a45", "#5d8a3e", "#82a84c"][(row + at) % 3]), z: 5 });
        if (luck(row * 2, at + 7) > 0.3) toys.put(pumpkin((row + at * 2) % 4), x, y + 2, { size: 1.1 + 1.1 * luck(at + 2, row), turn: at + row, z: 6 });
    }
    toys.put(scarecrow(), 528, 806, { size: 2, z: 5 });
    toys.put(barrow(0), 640, 1010, { size: 1.1, turn: 0.4, tint: "#c9564a" });
};

const layPasture = (toys: Diorama, night: boolean): void => {
    layWater(toys, shoreAt, pond, night ? ["#1f4f8c", "#2f68a4", "#5d8fbe", "#8a9a78"] : ["#2f7f9c", "#4f9fb4", "#86bfc0", "#a3a878"], -5, "water", 1.04);
    for (let stone = 0; stone < 26; stone++) {
        const turn = stone * 0.2417 + 0.1 * luck(stone, 2);
        toys.loose.blob({ kind: "stone", colour: ["#a39c90", "#8b867e", "#b8ad9b"][stone % 3] }, pond.x + Math.cos(turn) * pond.wide * 1.09 * shoreAt(turn), pond.y + Math.sin(turn) * pond.high * 1.13 * shoreAt(turn), 0, 6 + 4 * luck(stone, 4), 5, 4.4, 0.22, stone, 1.4, 12);
    }
    for (const [x, y, size] of [[992, 852, 1.1], [1002, 926, 0.9], [1184, 916, 1.1], [1196, 850, 0.9], [1010, 838, 0.8]] as const) toys.put(reed(Math.round(x)), x, y, { size, z: -3 });
    for (let each = 0; each < 60; each++) {
        const [x, y] = [806 + 480 * luck(each, 11), 660 + 380 * luck(each, 13)];
        if (pondAt(x, y) > 1.25) toys.put(each % 3 ? bloom(each % 5) : tuft(), x, y, { size: each % 3 ? 0.42 : 0.8, tint: each % 3 ? ["#f4ecd8", "#f0c94f", "#e98fa0"][each % 3] : "#7f9f48" });
    }
    fenced(toys, "rails", [[790, 652], [1040, 660], [1300, 646]], { size: 0.62, tint: "#a88462" });
    fenced(toys, "rails", [[1302, 648], [1308, 860], [1304, 1110]], { size: 0.62, tint: "#a88462" });
    toys.put(bale(0), 1246, 1000, { size: 0.62 });
};

const layPlough = (toys: Diorama, night: boolean): void => {
    const [edge, apart, soil, stubble] = [1498, 23, tonesOf(night, "#553a2a", "#8a6245"), tonesOf(night, "#c09a55", "#dcb970")];
    layField(toys, {
        loop: [[1342, 640], [1626, 646], [1632, 1140], [1340, 1140]], kind: "sand", high: 9, step: [4.6, 15],
        toneAt: (x, y) => (x < edge ? soil(0.5 + 0.5 * Math.cos(((x - 1342) / apart) * whole) + 0.4 * lumps(x / 16, y / 13, 3)) : stubble(0.5 + 0.5 * Math.cos(((x - 1342) / 12) * whole) + 0.5 * lumps(x / 14, y / 14, 3))),
        upAt: (x, y) => (x < edge ? 4.6 * Math.cos(((x - 1342) / apart) * whole) + 3 * lumps(x / 11, y / 11, 5) : 1.1 * Math.cos(((x - 1342) / 12) * whole)),
    });
    toys.put(tractor(), 1494, 800, { size: 0.86, turn: -Math.PI / 2, tint: "#c9473e", other: "#f0cf7a", z: 9 });
    for (const [x, y, turn] of [[1560, 730, 0.4], [1584, 900, 2], [1550, 1010, 1.1]] as const) toys.put(bale(0), x, y, { size: 0.55, turn, z: 5 });
};

const layOrchard = (toys: Diorama, night: boolean): void => {
    for (let row = 0; row < 6; row++) for (let at = 0; at < 4; at++) toys.put(appleTree(row * 3 + at), 1708 + at * 78 + (row % 2) * 10, 704 + row * 82 + 8 * luck(row, at), { size: 0.86 + 0.18 * luck(at, row), turn: row + at * 2, tint: moonlit(night, 0.3)(["#6fa04a", "#7fae52", "#629446"][(row + at) % 3]) });
    fenced(toys, "hedge", [[1660, 650], [1664, 860], [1658, 1110]], { size: 0.62, tint: moonlit(night)("#5f8a45") });
};

const farm = { house: [1116, 316], pump: [1232, 470], man: [992, 482] } as const;
const layFarm = (toys: Diorama, night: boolean): void => {
    const yard = tonesOf(night, "#a98f68", "#c9b288");
    layField(toys, { loop: [[790, 392], [846, 330], [1190, 332], [1214, 420], [1180, 520], [900, 520], [712, 500], [712, 446]], kind: "sand", high: 1.6, step: [11, 11], rim: 22, toneAt: (x, y) => yard(0.5 + 1.1 * lumps(x / 40, y / 30, 3)) });
    toys.put(silo(), 812, 320, { size: 1.2, tint: "#c9cfd6", other: "#7d8c9c" });
    toys.put(barn(night), 920, 340, { size: 1.62, tint: "#b8432f", other: "#5d5560" });
    toys.put(farmhouse(night), ...farm.house, { size: 1.62, tint: "#d9c39a", other: "#8a4a3e" });
    fenced(toys, "pickets", [[1040, 398], [1086, 400]], { size: 0.6, tint: "#f1e6d2" });
    fenced(toys, "pickets", [[1146, 400], [1206, 396]], { size: 0.6, tint: "#f1e6d2" });
    for (let each = 0; each < 12; each++) toys.put(bloom(each % 5), each < 5 ? 1040 + each * 10 : 1146 + (each - 5) * 9, 388 + 4 * luck(each, 3), { size: 0.5, tint: ["#e2504a", "#f6c445", "#f4ecd8"][each % 3] });
    washingLine(toys, [1072, 516, 40], [1186, 512, 40], { size: 0.7, tones: ["#f4ecd8", "#c9564a", "#5f8fb0", "#f0cf7a"] });
    toys.put(car(3), 838, 418, { size: 0.68, turn: 0.2, tint: "#4f8fa0", other: "#e9dcc4" });
    toys.put(bale(2), 1002, 362, { size: 0.62 });
    toys.put(letterBox(2), 780, 538, { size: 0.9, tint: "#4f7fa8" });
    toys.put(dog(2, "sit"), 1028, 470, { size: 0.72, turn: 2.2 });
    toys.put(oak(2), 1262, 312, { size: 1.24, tint: moonlit(night, 0.3)("#6f9a48") });
    toys.put(tree(2), 770, 246, { size: 1.5, tint: moonlit(night, 0.3)("#7da350") });
    toys.put(oak(0), 1036, 246, { size: 1, tint: moonlit(night, 0.3)("#83a854") });
    if (!night) {
        for (const [x, y, turn, at] of [[880, 456, 0.4, 0], [900, 470, 2.6, 1], [858, 474, 4, 0]] as const) toys.put(hen(at, at === 1), x, y, { size: 0.6, turn });
        return;
    }
    toys.light([920, 380, 60], 170, "#ffb45c", 1.1);
    toys.light([1122, 350, 40], 190, "#ffbf6e", 1.2);
    toys.light([farm.man[0], farm.man[1] + 14, 30], 90, "#ffdc9a", 0.7);
};

const rows = [404, 470, 534] as const;
const parked = rows.flatMap((y, row) => Array.from({ length: 9 }, (_, at): readonly [number, number, number] => [1388 + at * 66 + (row % 2) * 18, y, row * 9 + at])).filter(([x, y, at]) => (Math.abs(x - 1650) > 34 || y < 440) && luck(at, 21) > 0.24);
const lostCow = [1586, 470] as const;
const paints = ["#c9473e", "#4f8fb0", "#e8c45c", "#5f9a72", "#e6dcc8", "#8a5f94", "#d98a4c"];
const screen = { x: 1650, y: 330, up: 112 } as const;
const layCinema = (toys: Diorama, night: boolean): void => {
    const [{ loose }, gravel] = [toys, tonesOf(night, "#94866f", "#bfae90")];
    layField(toys, { loop: [[1330, 356], [1990, 350], [1990, 556], [1322, 560]], kind: "sand", high: 1.8, step: [12, 5.5], rim: 14, toneAt: (x, y) => gravel(0.5 + 0.34 * Math.cos(((y - 404) / 66) * whole) + 0.8 * lumps(x / 36, y / 24, 3)), upAt: (_x, y) => 1.8 * Math.cos(((y - 372) / 66) * whole) });
    layScreen(toys, screen.x, screen.y, screen.up, night);
    for (const [x, y, at] of parked) if (Math.hypot(x - lostCow[0], y - lostCow[1]) > 30) toys.put(car(at % 5, false), x, y, { size: 0.46, turn: -Math.PI / 2 + 0.12 * (luck(at, 5) - 0.5), tint: paints[(at * 3) % 7], other: "#efe4cd" });
    toys.put(person({ build: 0, legs: "sit", arms: "lap", head: "cap", shirt: "#f0cf7a" }), 1718, 412, { size: 0.5, turn: -Math.PI / 2, z: 24 });
    toys.put(kiosk(0), 1366, 446, { size: 0.76, tint: "#4f9a94", other: "#c9473e" });
    loose.box({ kind: "painted", colour: "#c98a5a" }, 1650, 520, 0, 42, 30, 26, 4);
    loose.box({ kind: "painted", colour: "#8a4a3a" }, 1650, 520, 26, 50, 38, 5, 3);
    loose.box({ kind: "glow", colour: "#fff0c4", glow: night ? 1.2 : 0.1 }, 1650, 503, 13, 11, 2, 7, 1);
    strung(toys, [1326, 372, 70], [1482, 362, 74], "bulbs", { sag: 16, size: 0.8, lit: night });
    for (const [x, y] of [[1326, 372], [1482, 362]] as const) loose.tube({ kind: "wood", colour: "#7d5c44" }, [[x, y, -2], [x, y, 72]], 2.2, 7);
    fenced(toys, "hedge", [[1336, 196], [1490, 190]], { size: 0.62, tint: moonlit(night)("#5f8a45") });
    for (const [at, [x, y, size]] of ([[1880, 300, 1.4], [1936, 330, 1.1], [1842, 246, 1], [1900, 220, 1.2], [1420, 288, 1.1], [1364, 322, 0.9]] as const).entries()) toys.put(at % 2 ? tree(at % 3) : oak(at % 4), x, y, { size, turn: at, tint: moonlit(night)(["#6b9547", "#7da350", "#5f8a45"][at % 3]) });
    if (!night) return;
    toys.light([1650, 392, 70], 330, "#bfd4ff", 1.1);
    toys.light([1362, 476, 34], 130, "#ffb45c", 1.1);
};

const ways = [0.25, 2.85, -0.7] as const;
type Cow = readonly [x: number, y: number, variant: number, way: number];
const cows: readonly Cow[] = [
    [884, 742, 0, 0], [1010, 728, 1, 1], [1196, 748, 2, 0], [872, 906, 2, 1], [958, 992, 3, 0], [1226, 916, 1, 1], [...lostCow, 0, 2], [640, 726, 2, 1], [1580, 690, 3, 0],
    [1118, 696, 0, 0], [1004, 806, 2, 1], [828, 826, 1, 0], [1066, 1002, 0, 1], [1170, 1010, 2, 0], [470, 578, 0, 1], [1752, 742, 1, 0],
];

const layLand = (toys: Diorama, night: boolean): void => {
    const [meadow, lawn, pasture] = grasses[Number(night)];
    toys.blades = 7;
    layGround(toys, (x, y) => {
        const step = Math.max(0, Math.min(11, Math.round((0.5 + 1.1 * lumps(x / 150, y / 110, 4) + 0.35 * lumps(x / 34, y / 30, 9)) * 11)));
        if (pondAt(x, y) < 1.12) return { kind: "sand", colour: "#8f7f5c" };
        if (x > 784 && x < 1306 && y > 640) return pasture[step];
        return y < 560 && Math.abs(x - 1030) < 236 + 90 * lumps(x / 40, y / 40, 6) ? lawn[step] : meadow[step];
    }, (x, y) => -16 * Math.max(0, Math.min(1, (1.08 - pondAt(x, y)) / 0.24)), 13);
};
const layPlace = (night: boolean) => (toys: Diorama): void => {
    layLand(toys, night);
    layRails(toys, -60, 1980, 128);
    for (let post = 0; post < 9; post++) toys.put(telegraphPole(), 30 + post * 236, 94, { size: 0.92 });
    for (let post = 0; post < 8; post++) for (const z of [70, 62]) for (const aside of [-10, 10]) toys.loose.tube({ kind: "felt", colour: "#3a3d4a" }, [0, 0.25, 0.5, 0.75, 1].map((share): Vec => [30 + aside + (post + share) * 236, 94, z - 9 * (1 - (share * 2 - 1) ** 2)]), 0.5, 4);
    layRoad(toys, night, across, 0.92);
    layRoad(toys, night, downward, 1);
    layRoad(toys, night, [[710, 40], [712, 92], [716, 156]], 1);
    layRoad(toys, night, [[1352, 584], [1356, 566], [1360, 540]], 0.8);
    layWheat(toys, night);
    layFarm(toys, night);
    layCinema(toys, night);
    layMaize(toys, night);
    layPumpkins(toys, night);
    layPasture(toys, night);
    layPlough(toys, night);
    layOrchard(toys, night);
    fenced(toys, "hedge", [[332, 640], [336, 860], [330, 1110]], { size: 0.62, tint: moonlit(night)("#5f8a45") });
    fenced(toys, "hedge", [[-40, 612], [240, 620], [480, 612], [690, 622]], { size: 0.5, tint: moonlit(night)("#668f48") });
    toys.put(signpost(0), 792, 628, { size: 0.9, tint: "#c9a468" });
    for (const [x, y] of [[690, 612], [1312, 552]] as const) toys.put(streetLamp(0, night), x, y, { size: 0.72, tint: "#4a5a64" });
    if (!night) return;
    for (const [x, y, variant, way] of cows) toys.put(cow(variant, variant === 2), x, y, { size: 0.98, turn: ways[way], z: 0 });
    for (const [x, y] of [[690, 632], [1312, 572]] as const) toys.light([x, y, 56], 170, "#ffbf6e", 1);
};
const [night, day] = [layPlace(true), layPlace(false)];

const pumpToy = (step: number): Wanted => ({ key: `steady pump ${step}`, box: [240, 220, 25], build: (toys) => toys.put(windPump(step), 0, 0, { size: 1.1, tint: "#8a6a4c", other: "#f1e8d4" }) });
const facings = 24;
const manToy = (way: number): Wanted => ({ key: `steady man ${way}`, box: [74, 80, 14], build: (toys) => {
    const turn = (way / facings) * whole - Math.PI / 2;
    toys.put(person({ arms: "reach", wears: "robe", beard: "moustache", hat: "#c9564a", head: "beanie", shirt: "#f4ecd8", shoes: "#8a5a48", skin: "#f0c3a0", hair: "#c5beb4" }), 0, 0, { size: 0.98, turn });
    toys.loose.within(placed(moved(0, 0, 0), spun(turn)), () => toys.loose.tube({ kind: "enamel", colour: "#d8b03f" }, [[6, 10, 23], [6, 19, 23.6]], (share) => 1.8 + 1.4 * share, 8));
} });
const moving = (isNight: boolean): Wanted[] => [...Array.from({ length: 12 }, (_, step) => pumpToy(step)), ...Array.from({ length: facings }, (_, way) => manToy(way)), ...[0, 1, 2, 3, 4].map((part) => freightToy(part, isNight))];
const cowToy = ([, , variant, way]: Cow): Wanted => ({ key: `steady cow ${variant} ${way}`, box: [110, 100, 20], floats: true, build: (toys) => toys.put(cow(variant, variant === 2), 0, 0, { size: 0.98, turn: ways[way] }) });
const herd = cows.map(cowToy);

const goods = [0, 1, 2, 3, 1, 1, 2, 3, 4] as const;
const drawMoving = (context: Paint, ring: Point, now: number, isNight: boolean): void => {
    const others = () => moving(isNight);
    const lead = ((now / 26) % 3100) - 200;
    for (const [place, part] of goods.entries()) showToy(context, freightToy(part, isNight), lead - place * freightLong, 122, { others });
    if (isNight) drawGlow(context, lead + 46, 106, 80, "#ffe2a0");
    showToy(context, pumpToy(Math.floor(now / 90) % 12), ...farm.pump, { others });
    const aim = Math.atan2(ring.y - farm.man[1], ring.x - farm.man[0]);
    const way = aim + 0.1 * Math.sin(now / 700);
    const facing = (Math.round((aim / whole) * facings) + facings) % facings;
    if (isNight) {
        const held = (facing / facings) * whole;
        const [x, y] = [farm.man[0] + Math.cos(held) * 19 + Math.sin(held) * 6, farm.man[1] - 18 + Math.sin(held) * 19 - Math.cos(held) * 6];
        const beam = context.createRadialGradient(x, y, 0, x, y, 210);
        beam.addColorStop(0, alpha("#ffe6a8", 0.14));
        beam.addColorStop(1, alpha("#ffe6a8", 0));
        context.fillStyle = beam;
        for (const wide of [0.1, 0.15, 0.2, 0.25]) {
            context.beginPath();
            context.moveTo(x, y);
            context.arc(x, y, 210, way - wide, way + wide);
            context.fill();
        }
    }
    showToy(context, manToy(facing), ...farm.man, { others });
};

const drawFilm = (context: Paint, now: number): void => {
    const [x, y] = [screen.x, screen.y - screen.up * 0.75];
    const flicker = 0.5 + 0.5 * Math.sin(now / 47) * Math.sin(now / 131);
    const shaft = context.createLinearGradient(0, 495, 0, y);
    shaft.addColorStop(0, alpha("#dfe9ff", 0.34 + 0.08 * flicker));
    shaft.addColorStop(1, alpha("#dfe9ff", 0.05));
    context.fillStyle = shaft;
    context.beginPath();
    context.moveTo(x - 4, 494);
    context.lineTo(x + 4, 494);
    context.lineTo(x + driveIn.wide / 2, y + driveIn.high / 2);
    context.lineTo(x - driveIn.wide / 2, y + driveIn.high / 2);
    context.fill();
    context.globalAlpha = 0.9 + 0.1 * flicker;
    showToy(context, filmToy(Math.floor(now / 4200) % films), x, y, { others: () => Array.from({ length: films }, (_, scene) => filmToy(scene)) });
    context.globalAlpha = 1;
};

const drawMoon = (context: Paint, now: number): void => {
    const [x, y] = [pond.x + 6, pond.y - 4];
    drawGlow(context, x, y, 58, "#fff3cc");
    const moon = context.createRadialGradient(0, 0, 0, 0, 0, 18);
    for (const [at, strength] of [[0, 0.95], [0.84, 0.88], [1, 0]] as const) moon.addColorStop(at, alpha("#fbf2d0", strength));
    context.fillStyle = moon;
    for (let band = 0; band < 14; band++) {
        context.save();
        context.translate(x + 0.1 * band * Math.sin(now / 380 + band * 0.8), y);
        context.scale(1, 0.82);
        context.fillRect(-18, (band - 7) * 2.6, 36, 3);
        context.restore();
    }
    drawGlow(context, x - 5, y - 3, 6, "#c4b483");
    drawGlow(context, x + 6, y + 4, 4, "#c4b483");
    for (let stripe = 0; stripe < 5; stripe++) disc(context, alpha("#fff3cc", 0.34 + 0.24 * Math.sin(now / 500 + stripe * 1.7)), x + 7 * Math.sin(now / 900 + stripe * 2), y + 21 + stripe * 6, 15 - stripe * 2, 1.5);
};

export const drawFarm = (context: Paint, ring: Point, now: number): boolean => {
    if (!drawToyLayer(context, "steadyHand", "night", night, nightly)) return false;
    drawFilm(context, now);
    drawMoon(context, now);
    inMood(nightly, () => {
        drawMoving(context, ring, now, true);
        drawPlume(context, steam, farm.house[0] + 69, farm.house[1] - 66, now, 0.46);
    });
    for (let fly = 0; fly < 20; fly++) {
        const [homeX, homeY] = fly % 2 ? [pond.x, pond.y] : [cows[fly % 9][0], cows[fly % 9][1] - 40];
        context.globalAlpha = Math.max(0, Math.sin(now / 700 + fly * 2.4));
        const [x, y] = [homeX + Math.sin(now / 2300 + fly * 1.9) * 150, homeY + Math.sin(now / 1700 + fly * 3.1) * 70];
        drawGlow(context, x, y, 16, "#ffd860");
        disc(context, "#fff6b8", x, y, 2.4);
    }
    context.globalAlpha = 1;
    return true;
};

export const drawSunlit = (context: Paint, ring: Point & { radius: number }, now: number): boolean => {
    if (!drawToyLayer(context, "steadyHandFarm", "day", day, daily)) return false;
    keepToys(context, herd, 1, true);
    drawMoving(context, ring, now, false);
    for (const each of cows) {
        const [x, y] = each;
        const far = Math.hypot(x - ring.x, y - 16 - ring.y);
        if (far > ring.radius + 40) continue;
        const lift = ease((ring.radius - 14 - far) / 22);
        shade(context, x + 6 + lift * 13, y - 2 + lift * 16, 31 - lift * 6, 13 - lift * 2, 0, 0.42 - lift * 0.1);
        showToy(context, cowToy(each), x, y - lift * 20, { turn: lift * 0.26 * Math.sin(now / 260 + x), size: 1 + lift * 0.1 });
    }
    return true;
};
export const drawShip = (context: Paint, x: number, y: number, now: number): boolean => showToy(context, saucerToy(now), x, y, { turn: 0.07 * Math.sin(now / 640), others: () => saucers });
