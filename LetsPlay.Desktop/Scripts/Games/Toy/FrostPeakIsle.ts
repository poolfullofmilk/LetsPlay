import { clamp } from "../Geometry.ts";
import { onCurve } from "../TreasureTrail/Boards/Pieces.ts";
import type { Board } from "../TreasureTrail/Map.ts";
import type { Diorama, Rect } from "./Diorama.ts";
import { person } from "./Folk.ts";
import { cap, cave, chalet, cloth, conifer, frostSpace, gloss, ice, iceBlock, iceShip, mammoth, minsterSnow, pose, pylon, roundLog, sawmill, snow, stone, tent, wood } from "./FrostPeakModels.ts";
import { blend, cell, chance, cobble, colourOf, flat, high, left, pick, sampled, smooth, spreadOut, terrain, top, walk, wide } from "./Isle.ts";
import { boat, church, lampPost, pine, rock, tuft } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { strung } from "./Outdoors.ts";
import { Field } from "./Outlines.ts";
import { archway, flagstone, iron, timber, whole } from "./Props.ts";
import { rise } from "./Stage.ts";
import { layBridge } from "./TrailToys.ts";
import { cabin, crystals, feeder, fingerpost, fox, igloo, partyFir, penguin, skis, sledge, snowFort, snowMan, woodpile } from "./WinterLand.ts";

const iceLevel = -24;
const sunk = rise * iceLevel;
const along = (corners: readonly Flat[], count: number): { x: number; y: number }[] =>
    Array.from({ length: count + 1 }, (_, step) => {
        const [x, y] = onCurve(corners, step / count);
        return { x, y };
    });
const shore: Flat[] = [[386, 520], [344, 470], [352, 412], [430, 390], [520, 382], [588, 366], [640, 390], [700, 412], [752, 436], [792, 462], [838, 508], [884, 562], [928, 608], [954, 660], [930, 720], [890, 772], [852, 832], [790, 850], [716, 838], [640, 814], [560, 830], [504, 808], [478, 764], [500, 700], [524, 640], [520, 602], [492, 560], [440, 546]];
export const stream: Flat[] = [[1190, 462], [1190, 530], [1204, 585], [1246, 638], [1290, 690], [1314, 736], [1316, 786], [1298, 836], [1282, 888], [1292, 950], [1318, 1010], [1306, 1130]];
export const slope: Flat[] = [[1742, 104], [1722, 150], [1756, 190], [1716, 246], [1640, 274], [1596, 318], [1560, 346]];
export const swing = (share: number): number => 8 * Math.sin(share * 30);
const hills = [[1040, 792, 96, 66, 40], [1580, 584, 130, 62, 20], [300, 640, 90, 60, 10], [330, 470, 80, 60, 12], [1886, 860, 80, 90, 24], [700, 230, 190, 60, 12]] as const;

type Peak = readonly [x: number, y: number, broad: number, deep: number, up: number, seed: number, spokes: number];
const horns: readonly Peak[] = [[1690, 268, 196, 128, 288, 0.3, 9], [1474, 262, 138, 118, 186, 1.7, 7], [1868, 286, 130, 118, 244, 2.2, 7], [1308, 190, 112, 96, 118, 3.6, 6], [1588, 150, 150, 100, 190, 4.4, 6], [1200, 116, 96, 74, 104, 5.1, 6]];
const middle: readonly Peak[] = [[1182, 436, 152, 118, 200, 0.8, 8], [1074, 416, 92, 78, 104, 2.9, 6], [1282, 474, 88, 70, 92, 4.1, 6]];
const west: readonly Peak[] = [[62, 296, 124, 132, 226, 1.2, 8], [222, 172, 136, 86, 142, 2.6, 7], [396, 112, 146, 88, 128, 3.3, 7], [540, 58, 116, 74, 92, 4.8, 6]];
const risen = (peaks: readonly Peak[], x: number, y: number): number => {
    let most = -14;
    if (Math.abs(x - 1190) < 56 && y > 500 && y < 640) return most;
    for (const [homeX, homeY, broad, deep, up, seed, spokes] of peaks) {
        const [awayX, awayY] = [(x - homeX) / broad, (y - homeY) / deep];
        const far = Math.sqrt(awayX * awayX + awayY * awayY);
        if (far > 1.3) continue;
        const spoke = (Math.atan2(awayY, awayX) / whole) * spokes + seed + 0.9 * lumps(awayX * 2.1 + seed * 7, awayY * 2.1, 0.5);
        const share = 1 - far / (1.1 - 0.68 * Math.abs(spoke - Math.round(spoke)));
        most = Math.max(most, share < 0 ? share * 30 : up * share ** 1.16 + Math.min(1, share * 5) * (17 * lumps(x / 24, y / 19, seed) + 5 * lumps(x / 12, y / 11, seed + 3)));
    }
    return most;
};
const [bright, blue] = ["#e3ebf4", "#a9c0de"].map(colourOf);
const slate = ["#b3bac6", "#8f99aa", "#6b7588"].map(colourOf);
const layered = ([pale, mid, dark]: readonly Vec[], layer: number): Vec => (layer > 0 ? blend(mid, pale, Math.min(1, layer * 3)) : blend(mid, dark, Math.min(1, layer * -2.8)));
const range = (toys: Diorama, [fromX, fromY, toX, toY]: Rect, fine: number, peaks: readonly Peak[], offRoad: (x: number, y: number) => number, tones = slate): void => {
    const size = fine / cell;
    const [rock, cover] = [0, 1].map(() => new Field(left, top, (toX - fromX) / size, (toY - fromY) / size, cell));
    const { columns, far } = rock;
    const spots = Array.from(far, (_, at): Flat => [fromX + (at % columns) * fine, fromY + Math.floor(at / columns) * fine]);
    spots.forEach(([x, y], at) => {
        const most = (far[at] = risen(peaks, x, y) - 4);
        for (const step of [4, 0.4]) {
            while (far[at] > -8 && (offRoad(x, y) < 6 || offRoad(x, y - rise * (far[at] + 7)) < 4)) far[at] -= step;
            if (step > 1) far[at] = Math.min(most, far[at] + step);
        }
    });
    far.set(far.map((z, at) => (at < columns || at >= far.length - columns ? z : (2 * z + far[at - 1] + far[at + 1] + far[at - columns] + far[at + columns]) / 6)));
    const steep = far.map((z, at) => {
        const [x, y] = spots[at];
        const [slantX, slantY] = [((far[at + 3] ?? z) - (far[at - 3] ?? z)) / (6 * fine), ((far[at + 3 * columns] ?? z) - (far[at - 3 * columns] ?? z)) / (6 * fine)];
        return Math.hypot(slantX, Math.min(0, slantY) * 0.56) - 0.5 * slantX + 0.34 * lumps(x / 54, y / 90, 5.5) + 0.2 * lumps(x / 25, y / 40, 2.5) - 0.9 * smooth(34, 0, z);
    });
    far.forEach((z, at) => (cover.far[at] = z + 7 * smooth(-8, 3, z) - 12 * smooth(1.1, 1.5, [2, 4].reduce((sum, off) => sum + (steep[at - off] ?? 0) + (steep[at + off] ?? 0) + (steep[at - off * columns] ?? 0) + (steep[at + off * columns] ?? 0), 2 * steep[at]) / 10)));
    toys.loose.within(placed(moved(fromX - left * size, fromY - top * size), sized(size, size, 1)), () => {
        terrain(toys, "stone", rock, far, (at) => {
            const [x, y] = spots[at];
            return layered(tones, lumps(x / 70, y / 70, far[at] / 11 + 3.5) + 0.5 * lumps(x / 18, y / 18, 9.5));
        }, (at) => far[at] > -4 && cover.far[at] < far[at] + 4);
        terrain(toys, "cotton", cover, cover.far, (at) => {
            const [x, y] = spots[at];
            return blend(blue, bright, clamp(0.72 + 1.1 * lumps(x / 60, y / 40, 4.5) + 0.7 * lumps(x / 20, y / 14, 8.5), 0, 1));
        }, (at) => far[at] > -7 && cover.far[at] > far[at] - 3);
    });
    toys.rises.push((x, y) => (x < fromX || y < fromY || x > toX || y > toY ? 0 : Math.max(...[rock, cover].map((field) => sampled(field, left + (x - fromX) / size, top + (y - fromY) / size)))));
};

const roads = {
    logs: [colourOf("#a7825c"), colourOf("#86664a"), ["#b98a5c", "#a5764c", "#c79a6a", "#94683f"]],
    slate: [colourOf("#b3a99d"), colourOf("#8d8a8b"), ["#c3c3c6", "#a9adb6", "#d0cbc4", "#b6b2ae"]],
    cobble: [colourOf("#c3a27c"), colourOf("#94765a"), ["#dcc5a4", "#c9a98a", "#e3d2b6", "#b9a494"]],
    round: [colourOf("#bfa27f"), colourOf("#937a5f"), ["#d6cab8", "#bfb5a8", "#e0d3bd", "#a9a5a2"]],
    ice: [colourOf("#c4e2ee"), colourOf("#9cc8de"), []],
} as const;
const surfaceOf = (atX: number, y: number): keyof typeof roads => {
    const x = atX + 60 * lumps(atX / 40, y / 40, 7.5);
    return x < 446 && y > 470 ? "logs" : x > 1180 && y > 590 ? "cobble" : y > 590 ? "round" : "slate";
};
const town = (x: number, y: number): number => Math.hypot((x - 1612) / 116, (y - 772) / 92);

const layLand = (toys: Diorama, board: Board) => {
    const [road, dam, river, ground, drift, bank] = Array.from({ length: 6 }, () => new Field(left, top, wide, high, cell));
    for (const { points, bridge, spaces } of board.trails) {
        const sparse = points.filter((_, place) => place % 3 === 0 || place === points.length - 1).map(flat);
        for (const [field, reach, thick, round] of bridge ? ([[road, 92, 19, 35], [dam, 60, 40, 46]] as const) : ([[road, 92, 23, 35]] as const)) {
            sparse.slice(1).forEach((to, index) => field.near(sparse[index], to, reach, thick));
            for (const space of spaces) field.near(flat(board.spaces[space]), flat(board.spaces[space]), reach, round);
        }
    }
    stream.slice(1).forEach((to, index) => river.near(stream[index], to, 96, index < 2 ? 32 : 21));
    const lake = Field.of([shore], left, top, wide, high, cell);
    spreadOut(lake);
    const { columns, far } = road;
    const count = far.length;
    const [edges, faced] = [0, 1].map(() => new Float32Array(count));
    for (let at = columns; at < count - columns; at++) if (lake.far[at] < 40 || river.far[at] < 40) faced[at] = clamp((Math.min(lake.far[at - columns], river.far[at - columns]) - Math.min(lake.far[at + columns], river.far[at + columns])) / 11, 0, 1);
    for (let at = 0; at < count; at++) {
        const [x, y] = [left + (at % columns) * cell, top + Math.floor(at / columns) * cell];
        const wander = lumps(x / 40, y / 40, 1.5);
        const off = far[at] < 70 ? far[at] + lumps(x / 18, y / 18, 8.5) * 5 : 70;
        lake.far[at] += 18 * wander;
        const [dry, wet] = [Math.max(lake.far[at], 5 * wander - dam.far[at]), river.far[at] + 9 * wander];
        const from = Math.min(dry, wet);
        const rim = faced[at] ? 3.6 + (3 + 15 * Math.max(0, lumps(x / 34, y / 34, 3.5) + 0.28)) * faced[at] : 3.6;
        const edge = Math.min(off, from - rim);
        [bank.far[at], edges[at]] = [from, edge];
        const [low, share] = [(wet < dry ? -31 : iceLevel) - 9, clamp(from / (rim - 2), -1, 1)];
        ground.far[at] = from > rim - 2 ? -4.2 + (far[at] < 0 ? 1.2 * Math.min(1, far[at] / -14) : -9 * smooth(8, 20, far[at]) * smooth(0.12, 0, faced[at])) : share <= 0 ? low + share * 8 : low + (-4.2 - low) * (share ** 0.7 + 0.1 * Math.sin(share * 11 + wander * 6) * (1 - share));
        if (edge <= 0) drift.far[at] = -13 + edge * 3;
        else {
            const heaved = hills.reduce((sum, [homeX, homeY, broad, deep, up]) => sum + up * Math.max(0, 1 - ((x - homeX) / broad) ** 2 - ((y - homeY) / deep) ** 2) ** 2, 0);
            const lift = 2.4 + smooth(10, 74, edge) * (4 + smooth(0.8, 1.3, town(x, y)) * (3 + 23 * lumps(x / 104, y / 62, 2.5) + 6 * lumps(x / 34, y / 17, 6.5))) + 3.8 * smooth(0, 9, edge) * smooth(32, 12, edge) + heaved * smooth(2, 32, edge);
            drift.far[at] = -9 + (lift + 9) * Math.sqrt(1 - (1 - Math.min(1, edge / 11)) ** 2);
        }
    }
    const [needles, trodden, pale, teal, sunken, frost, shallow, clear, dark] = ["#a9b0ae", "#d9d3cd", "#c0e3ec", "#82c1da", "#4b94c1", "#dcedf5", "#a9ece6", "#4bbdd0", "#2a86b4"].map(colourOf);
    terrain(toys, (x, y) => (sampled(road, x, y) < 16 ? "sand" : "stone"), road, ground.far, (at, x, y) => {
        const cliff = faced[at] > 0.05 ? layered(slate, lumps(x / 40, y / 40, ground.far[at] / 7) + 0.4 * lumps(x / 13, y / 13, 4.5)) : blue;
        const [inner, outer] = roads[dam.far[at] < 0 && lake.far[at] < 18 ? "ice" : surfaceOf(x, y)];
        return far[at] > 20 ? cliff : blend(blend(inner, outer, smooth(-17, 0, far[at])), cliff, smooth(8, 18, far[at]));
    }, (at) => edges[at] < 14 && bank.far[at] > -14);
    terrain(toys, "cotton", drift, drift.far, (at, x, y) => {
        const up = drift.far;
        const facing = edges[at] > 13 ? 3.4 * (up[at + 1] - up[at - 1]) + 1.7 * (up[at + columns] - up[at - columns]) : 0;
        const plain = blend(blue, bright, clamp(0.66 + facing / (2 * cell) + 0.8 * lumps(x / 110, y / 70, 4.5) + 0.6 * lumps(x / 33, y / 15, 8.5) - 0.26 * smooth(30, 6, edges[at]), 0, 1));
        if (x < 470 && y > 520) return blend(plain, needles, 0.42 * smooth(-0.15, 0.3, lumps(x / 60, y / 50, 5.5)));
        return blend(plain, trodden, 0.6 * smooth(1.05, 0.7, town(x, y)) * (0.7 + lumps(x / 26, y / 18, 3.5)));
    }, (at) => edges[at] > -4);
    terrain(toys, "ice", lake, new Float32Array(count).fill(iceLevel), (at, x, y) => {
        const under = clamp(-lake.far[at] / 80 + lumps(x / 74, y / 48, 11.5) * 0.9, 0, 1);
        return blend(under < 0.45 ? blend(pale, teal, under / 0.45) : blend(teal, sunken, (under - 0.45) / 0.55), frost, 0.8 * smooth(-12, 0, lake.far[at]));
    }, (at) => lake.far[at] < 12);
    terrain(toys, "sea", river, new Float32Array(count).fill(-31), (at, x, y) => {
        const share = clamp(-river.far[at] / 22 + lumps(x / 18, y / 26, 3.5) * 0.7, 0, 1);
        return share < 0.4 ? blend(shallow, clear, share / 0.4) : blend(clear, dark, (share - 0.4) / 0.6);
    }, (at) => river.far[at] < 14);
    toys.rises.push((x, y) => Math.max(sampled(ground, x, y), sampled(drift, x, y)));
    const offRoad = (x: number, y: number) => sampled(road, x, y);
    return {
        offRoad,
        bank: (x: number, y: number) => sampled(bank, x, y),
        isClear: (x: number, y: number, reach: number, tall: number) => board.spaces.every((spot) => Math.abs(spot.x - x) > reach + 30 || spot.y < y - tall - 30 || spot.y > y + 36) && offRoad(x, y) > reach * 0.4 && offRoad(x, y - tall * 0.5) > 0,
    };
};
type Frost = ReturnType<typeof layLand>;

const onto = (toys: Diorama, x: number, up: number): Vec => {
    let y = up + 240;
    for (const step of [9, 1.5]) {
        while (y > up && y - rise * toys.heightAt(x, y) > up) y -= step;
        if (step > 2) y += step;
    }
    return [x, y, toys.heightAt(x, y)];
};
const flag = ({ loose }: Diorama, [x, y, z]: Vec, tall: number, colour: string, long = 9): void => {
    loose.tube(timber, [[x, y, z - 3], [x, y, z + tall]], 1, 5);
    loose.sheet(cloth(colour), 8, 4, (across, down) => [x + across * long, y + Math.sin(across * 6) * across, z + tall - down * long * 0.72 * (1 - 0.5 * across)]);
};
const dent: Skin = { kind: "cotton", colour: "#9fb8d9" };
const tracks = (toys: Diorama, points: readonly Flat[], apart: number, foot = 0): void => {
    const ruts: Vec[][] = [[], []];
    walk(along(points, points.length * 6), foot * 3.6 || 9, (x, y, turn, place) => ruts.forEach((rut, side) => {
        const [atX, atY] = [x - Math.sin(turn) * apart * (side * 2 - 1), y + Math.cos(turn) * apart * (side * 2 - 1)];
        const z = toys.heightAt(atX, atY) + 0.2;
        rut.push([atX, atY, z]);
        if (foot && place % 2 === side) pose(toys.loose, atX, atY, z, turn, 2, () => toys.loose.ball(dent, 0, 0, 0, foot, foot * 0.62, 0.9));
    }));
    if (!foot) for (const rut of ruts) toys.loose.tube(dent, rut, 1.1, 5);
};

const kid = (shirt: string, hat: string, arms: "wave" | "cheer" | "reach" | "carry" = "wave") => (): Mould => person({ shirt, arms, head: "beanie", hat, trousers: "#4a5b78" });
const lantern = () => lampPost(true, 40);
type Thing = readonly [x: number, y: number, room: number, build?: () => Mould, size?: number, turn?: number, tint?: string, other?: string];
const things: readonly Thing[] = [
    [50, 736, 62, cabin, 0.5, 0.1], [270, 732, 40, tent, 1.16, 0.22, "#d8483f"], [336, 758, 40, tent, 1.06, -0.3, "#e8b43c"], [303, 786, 40], [312, 846, 46],
    [238, 758, 20, () => woodpile(0), 0.56, 0.4], [372, 700, 24, () => sledge(0), 0.62, 2.8], [276, 798, 0, () => roundLog(1), 0.8, 0.7, "#9a6c46"], [334, 798, 0, () => roundLog(2), 0.8, -0.6, "#9a6c46"],
    [459, 602, 58, sawmill, 0.9, -0.06], [398, 562, 26, () => woodpile(1), 0.62, -0.2], [36, 916, 14, () => fingerpost(0), 0.62, 0.1], [284, 806, 0, kid("#4b9467", "#d8483f"), 0.86, 2.6],
    [225, 586, 8], [500, 354, 44, () => chalet(1), 0.98, 0, "#c08a5c", "#3f6f9f"], [556, 414, 0, () => boat(false), 0.62, 0.35, "#c6433b"],
    [690, 700, 0, iceShip, 0.9, -0.13], [740, 806, 0, igloo, 0.72, -0.2], [698, 812, 0, () => penguin(2), 0.5, 0.5], [786, 806, 0, () => penguin(1), 0.42, -0.6],
    [834, 634, 0, () => skis(1), 0.4, 0.3], [850, 640, 0, () => sledge(0), 0.36, 0.5],
    [690, 232, 92], [852, 206, 26, feeder, 0.66, 0.2], [856, 276, 50], [1744, 140, 44], [820, 262, 14, () => rock(2), 0.8, 1, "#99a2af"],
    [1190, 520, 70], [1056, 498, 44], [1128, 560, 14, () => crystals(0), 0.74, 0.2], [1146, 582, 10, () => crystals(1), 0.5, 1], [1258, 566, 14, () => crystals(2), 0.7, 2], [1242, 592, 10, () => crystals(1), 0.44, 3],
    [1340, 600, 52, mammoth, 0.86, 0.18], [1352, 656, 20, () => iceBlock(0), 0.9, 0.2], [1322, 664, 16, () => iceBlock(1), 0.8, -0.3], [1368, 562, 20, () => iceBlock(2), 0.8, 0.1], [1376, 612, 8, kid("#e3a63a", "#3f78bd", "reach"), 0.9, 1.9],
    [1010, 802, 34, () => snowMan(3), 0.8, 0.12], [1078, 806, 26, () => sledge(1), 0.62, -0.3], [1084, 756, 42, () => snowFort(0), 0.6, 0.2], [1064, 762, 0, kid("#d8483f", "#f1e6d2", "cheer"), 0.8, 0.5], [1000, 836, 26, kid("#8a68b8", "#e3a63a", "reach"), 0.8, 2.9], [1226, 726, 16, () => fingerpost(1), 0.6, -0.1],
    [1590, 781, 88, partyFir, 1.04], [1528, 852, 42, () => chalet(0), 1.12, 0.1, "#c99566", "#b5463d"], [1626, 868, 44, () => chalet(2), 1.12, -0.06, "#b98058", "#3c7a6a"], [1686, 802, 42, () => chalet(3), 1.06, -0.14, "#d3a273", "#3f6f9f"], [1522, 766, 38, () => chalet(1), 1.04, 0.14, "#b98058", "#c77a35"],
    [1656, 722, 60], [1580, 582, 60, () => church(true), 1.34, -0.05, "#f6e8d2", "#3f8c86"], [1580, 582, 0, minsterSnow, 1.34, -0.05],
    [1476, 776, 10, lantern, 0.86], [1736, 766, 10, lantern, 0.86], [1572, 884, 10, lantern, 0.86], [1696, 962, 10, lantern, 0.86], [1722, 716, 16, () => snowMan(1), 0.46, -0.3], [1492, 586, 14, fox, 0.62, 0.5],
    [1776, 955, 76, () => chalet(5), 0.86, 0, "#f3dfbd", "#c6433b"], [1720, 966, 8, kid("#3f78bd", "#d8483f"), 0.86, 0.4], [1570, 1010, 26], [1660, 998, 30], [1752, 1004, 30], [1806, 1000, 26], [1860, 1000, 46],
    [1550, 336, 34, () => chalet(4), 0.84, 0, "#b4784e", "#3c7a6a"], [1862, 118, 0, () => chalet(4), 0.6, -0.1, "#c79a68", "#c6433b"], [1516, 346, 12, () => skis(0), 0.5, 0.2], [1624, 384, 12, kid("#d8483f", "#3f78bd"), 0.84, 0.6],
    [1180, 366, 100], [96, 430, 60], [104, 316, 0, kid("#e3a63a", "#d8483f", "cheer"), 0.84, Math.PI],
];

const zones = { wood: [0.95, 27, 0.34], gold: [0.8, 33, 0.42], copper: [0.7, 36, 0.5], bare: [0.05, 90, 0.4], high: [0.7, 34, 0.56] } as const;
const zoneOf = (x: number, y: number): keyof typeof zones => {
    if (y > 600 && x > 1440 && x < 1810 && y < 900) return "bare";
    if (x > 1410 && ((y > 455 && y < 640) || (x > 1780 && y > 380) || y > 930)) return "gold";
    if ((x > 890 && x < 1190 && y > 640 && y < 900) || (x > 180 && x < 420 && y > 330 && y < 480) || (y > 930 && x > 700 && x < 1120)) return "copper";
    return (x < 470 && y > 480) || y > 930 ? "wood" : y < 400 && y > 130 && x > 470 && x < 1010 ? "bare" : "high";
};
export const berths: readonly Flat[] = [[160, 872], [204, 878], [184, 934], [46, 872], [118, 838], [228, 910], [140, 908], [48, 822], [182, 904], [322, 880]];
const strewn = (toys: Diorama, { offRoad, bank, isClear }: Frost): void => {
    const taken = [...things, ...berths.map(([x, y]) => [x, y + 11, 20] as const)];
    const isTaken = (x: number, y: number, more: number) => taken.some(([atX, atY, room]) => room && Math.hypot(atX - x, (atY - y) * 1.2) < room + more);
    const grown: Flat[] = [];
    for (let row = 0; row < 62; row++) for (let column = 0; column < 98; column++) {
        const own = (which: number) => chance(column, row, which);
        const [x, y, lucky] = [column * 20 + 20 * own(7) + (row % 2) * 10 - 10, 10 + row * 17.4 + 17 * own(8), own(9)];
        const zone = zoneOf(x, y);
        const [share, apart, gaps] = zones[zone];
        const clump = lumps(x / 105, y / 80, 6.5) + 0.5 + 0.3 * lumps(x / 40, y / 34, 2.5);
        const grows = lucky < share && clump > gaps && !(x > 1420 && y > 962);
        if (y > 1072 || (!grows && lucky < 0.885) || bank(x, y) < 26 || town(x, y) < 1.1) continue;
        const z = toys.heightAt(x, y);
        const size = (zone === "wood" ? 0.7 : 0.6) + 0.46 * own(3) + 0.5 * (clump - gaps) + (own(6) > 0.72 ? 0.3 : 0);
        const isAside = x < 1140 || x > 1370 || y < 480 || (bank(x, y - 26) > 6 && bank(x, y - 48) > 4);
        if (grows && z < 25 && isAside && !isTaken(x, y, 14) && grown.every(([atX, atY]) => Math.hypot(atX - x, atY - y) > apart * (0.5 + 0.7 * size) * (1.5 - 0.7 * clump)) && isClear(x, y, 19 * size, 64 * size)) {
            grown.push([x, y]);
            const [which, hue] = [chance(x, y, 1), chance(x, y, 2)];
            const isGold = (zone === "gold" || zone === "copper") && which < 0.72;
            const tints = !isGold ? ["#3d7a5c", "#2f6650", "#4c8b62", "#35715f"] : zone === "gold" ? ["#e8a63a", "#d98a2e", "#f0bd4e", "#c97a30"] : ["#cf8544", "#b9683f", "#d99a52", "#a85c40"];
            const kind = Math.floor(hue * 2.99);
            toys.grow(!isGold && which < 0.24 ? pine(kind, true) : conifer(kind, isGold), x, y, { turn: chance(x, y, 4) * 6.3, leaning: (chance(x, y, 6) - 0.5) * 0.12, size, tint: pick(tints, (hue + chance(x, y, 5)) / 2) });
        } else if (lucky > 0.885 && z < 40 && offRoad(x, y) > 9 && !isTaken(x, y, 0)) {
            if (lucky > 0.95) {
                toys.put(rock(row % 4), x, y, { z: z - 2, size: 0.4 + 0.5 * own(2), turn: lucky * 90, tint: pick(["#99a2af", "#868fa0", "#aab0ba"], own(3)) });
                if (own(4) > 0.45) cap(toys.loose, x - 1, y - 2, z + 5, 6 + 5 * own(2), 5, 3.4);
            } else if (lucky < 0.92) toys.put(tuft(), x, y, { size: 0.9 + 0.5 * own(2), turn: lucky * 40, tint: pick(["#c9a659", "#b98f4c", "#d8bb74"], own(3)) });
        }
    }
};

const paving = (toys: Diorama, board: Board, { offRoad, bank }: Frost): void => {
    const isFree = (x: number, y: number) => bank(x, y) > 12 && board.spaces.every((spot) => Math.hypot(spot.x - x, spot.y - y) > 27);
    for (const { points, bridge } of board.trails) {
        if (bridge) continue;
        walk(points, 10.4, (x, y, turn, place) => {
            if (surfaceOf(x, y) === "logs" && isFree(x, y)) toys.put(roundLog(place), x, y, { z: -4.4, turn: turn + 0.16 * lumps(x, y, 2.5), size: 0.94 + 0.16 * lumps(x, y, 4.5), tint: pick(roads.logs[2], chance(x, y, 3)) });
        });
        walk(points, 14.6, (x, y, turn, place) => {
            const kind = surfaceOf(x, y);
            if (kind !== "logs") for (const lane of kind === "cobble" ? [-1.4, -0.5, 0.45, 1.4] : [-0.8, 0.75]) {
                const [on, aside] = [(Math.round(lane * 2) % 2 ? 7 : 0) + 6 * lumps(x * 0.31, y * 0.31, lane + 4.5), lane * 10.5 + 5 * lumps(x * 0.31, y * 0.31, lane + 9.5)];
                const [atX, atY] = [x + Math.cos(turn) * on - Math.sin(turn) * aside, y + Math.sin(turn) * on + Math.cos(turn) * aside];
                if (offRoad(atX, atY) > -5 || !isFree(atX, atY)) continue;
                const share = chance(atX, atY, 6);
                const [mould, size] = kind === "slate" ? [flagstone(place % 5), 0.5 + 0.2 * share] : [cobble((place * 3 + Math.round(lane * 2) + 9) % 4), kind === "cobble" ? 0.8 + 0.28 * share : 1.05 + 0.5 * share];
                toys.put(mould, atX, atY, { z: -3.4, size, turn: turn + share * 2, tint: pick(roads[kind][2], chance(atX, atY, 2)) });
            }
        });
    }
};

const heights = (toys: Diorama): void => {
    const { loose } = toys;
    for (let column = 0; column < 11; column++) {
        const [aside, from, to] = [(column - 5) * 6 + 3 * lumps(column, 3, 1.5), 206 + Math.abs(column - 5) * 8 + 26 * lumps(column, 7, 1.5), 426 - Math.abs(column - 5) * 4 + 8 * lumps(column, 9, 1.5)];
        loose.tube(ice(["#c3e6f3", "#dbf1f9", "#a4d6ea", "#cfecf6", "#8fcae4"][(column * 3) % 5], 0.03), Array.from({ length: 12 }, (_, step): Vec => {
            const [x, y, z] = onto(toys, 96 + aside * (0.55 + 0.055 * step) + 5 * lumps(step * 0.45, column, 2.5), from + ((to - from) * step) / 11);
            return [x, y + 2, z + 3];
        }), (share) => (5.6 + 5 * lumps(share * 6, column, 5.5)) * (0.6 + 0.6 * share), 9);
    }
    loose.blob(gloss("#b9e2ef"), 98, 432, 0, 46, 17, 4, 0.2, 3, 1.5, 34);
    for (const [x, y, reach] of [[62, 428, 17], [136, 430, 15], [84, 446, 19], [118, 446, 14]]) cap(loose, x, y, 1, reach, reach * 0.6, 7);
    loose.tube(cloth("#d8483f"), [224, 250, 276, 300].map((up): Vec => {
        const [x, y, z] = onto(toys, 104, up);
        return [x + 3, y + 8, z + 9];
    }), 0.8, 5);
    flag(toys, onto(toys, 1184, 296), 30, "#d8433b", 15);
    for (const side of [-12, 12]) loose.tube(iron, Array.from({ length: 15 }, (_, step): Vec => {
        const [x, up] = [1570 + side + 20 * step, 300 - (204 * step) / 14 + 2.4 * Math.abs(Math.sin((step / 14) * Math.PI * 4))];
        const [, y] = onto(toys, x, up + 30);
        return [x, y, (y - up) / rise];
    }), 0.9, 5);
    for (const share of [0.25, 0.5, 0.75]) {
        const [x, y, z] = onto(toys, 1570 + 280 * share, 333 - 204 * share);
        toys.put(pylon(), x, y, { z, size: 0.96 });
    }
    const run = along(slope, 60);
    const fronts = run.map(({ x, y }) => Math.max(...[-14, 0, 14].map((aside) => onto(toys, x + aside, y)[1])));
    const piste = (share: number, aside: number, near: number): Vec => {
        const step = clamp(Math.round(share * 60), 0, 60);
        const [{ x, y }, before, after] = [run[step], run[Math.max(0, step - 1)], run[Math.min(60, step + 1)]];
        const round = fronts.slice(Math.max(0, step - 4), step + 5);
        const front = round.reduce((sum, each) => sum + each, 0) / round.length + near;
        const [wayX, wayY] = [after.x - before.x, after.y - before.y];
        const far = (aside * Math.sqrt(1 - Math.max(0, Math.abs(share - 0.5) * 14 - 6) ** 2)) / Math.hypot(wayX, wayY);
        return [x - wayY * far, front + wayX * far, (front - y) / rise];
    };
    for (const [colour, broad, near] of [["#8fadd4", 35, 7], ["#eef3f8", 28, 8.5]] as const) loose.sheet({ kind: "cotton", colour }, 60, 4, (share, across) => piste(share, (0.5 - across) * broad, near));
    for (const sway of [-1, 1]) loose.tube(dent, run.map((_, step) => piste(step / 60, swing(step / 60) * sway + sway * 2, 9.5)), 0.8, 5);
    for (let gate = 0; gate < 10; gate++) flag(toys, piste(gate / 10 + 0.04, gate % 2 ? 19 : -19, 9), 16, gate % 2 ? "#2f7fc4" : "#d8433b");
};

const lakeLife = (toys: Diorama, board: Board): void => {
    const { loose } = toys;
    for (const [x, y, reach] of [[560, 714 + sunk, 9], [812, 632 + sunk, 17]]) {
        loose.lathe(gloss("#174a78"), x, y, iceLevel, eased([[0, 0.6], [reach, 0.6], [reach, 0]], 0.2), 26);
        loose.lathe(snow, x, y, iceLevel, eased([[reach - 1, 0], [reach + 1, 3], [reach + 4, 1.6], [reach + 7, 0]], 1.2), 26);
    }
    for (const [x, up, broad] of [[463, 434, 20], [540, 441, 24], [498, 480, 17], [428, 516, 18], [742, 524, 14], [778, 603, 16], [852, 586, 14], [838, 798, 20], [548, 752, 26], [512, 780, 12]]) for (const share of [1, 0.6])
        cap(loose, x + (1 - share) * broad * 1.9, up + sunk - (1 - share) * broad * 0.4, iceLevel - 0.5, broad * share, broad * share * 0.42, 3.4 * share + 0.6);
    for (let block = 0; block < 13; block++) {
        const turn = (block / 13) * whole + 0.2;
        const [x, y] = [690 + Math.cos(turn) * 78, 700 + sunk + Math.sin(turn) * 25];
        loose.within(placed(moved(x, y, iceLevel + 1), spun(turn + 0.6 * lumps(block, 1, 1.5)), spun(0.5 + 0.5 * lumps(block, 5, 1.5), 1)), () => loose.box(ice(block % 2 ? "#bfe4f0" : "#93cde4", 0), 0, 0, -3, 15 + 6 * lumps(block, 7, 1.5), 13, 4, 1.2));
        if (block % 2) cap(loose, x, y + 3, iceLevel, 12, 7);
    }
    for (const [crack, [fromX, fromY]] of [[430, 450], [600, 440], [640, 660], [720, 620], [770, 690], [850, 600], [880, 720], [560, 770], [600, 690]].entries()) for (const way of [1, -1, 0.4]) {
        let [x, y, turn] = [fromX, fromY + sunk, crack * 1.9 + (way < 0 ? Math.PI : way)];
        loose.tube(gloss("#d8eef6"), Array.from({ length: 9 }, (_, step): Vec => {
            turn += 1.3 * lumps(crack * 3.1, step * 1.7, way + 4.5);
            [x, y] = [x + Math.cos(turn) * 8, y + Math.sin(turn) * 5];
            return [x, y, iceLevel];
        }), (share) => 1.1 * (1.02 - share), 5);
    }
    for (const [x, y, turn] of [[512, 528, 0.4], [488, 512, 0.7], [540, 512, 0.2]]) pose(loose, x, y, iceLevel + 1, turn, 2, () => {
        loose.tube(wood(), [[-17, 0, 0], [17, 0, 0]], 4.4, 10);
        cap(loose, -3, -1, 4, 12, 3.6, 2.4);
    });
    layBridge(toys, [{ x: 500, y: 366 }, { x: 497, y: 402 }], 0, 0, planks, 0.5);
    loose.slab(gloss("#a5dbec"), [eased([[628, 752], [640, 743], [800, 741], [866, 730], [880, 752], [862, 772], [800, 764], [640, 762]], 9).map(([x, y]): Flat => [x, y + sunk])], iceLevel, 3.2, 0.5);
    for (const up of [740, 766]) loose.tube(snow, Array.from({ length: 25 }, (_, step): Vec => [630 + step * 7.4, up + sunk + 2 * lumps(step * 0.4, up, 1.5), iceLevel + 2]), (share) => (3.2 + 4 * lumps(share * 11, up, 2.5)) * Math.min(1, 0.4 + 5 * share, 5.4 - 5 * share), 8);
    for (const { bridge, points } of board.trails) if (bridge) walk(points, 54, (x, y, turn, place) => {
        const side = place % 2 ? 31 : -31;
        const [atX, atY] = [x - Math.sin(turn) * side, y + Math.cos(turn) * side];
        if (atX > 500 && atX < 770) flag(toys, [atX, atY, toys.heightAt(atX, atY)], 24, "#e04438", 13);
    });
};

const planks = ["#a5744c", "#8a5d3e", "#b98a5c"];
export const railway: Flat[] = [[1465, 1130], [1570, 1010], [1720, 990], [1960, 1010]];
const village = (toys: Diorama): void => {
    const { loose } = toys;
    const z = toys.heightAt(1590, 790);
    loose.lathe({ kind: "sand", colour: "#b99a7a" }, 1590, 790, z, eased([[80, -5], [78, 0.2], [0, 0.4]], 2), 56);
    for (let each = 0; each < 150; each++) {
        const [turn, reach] = [each * 2.4, 76 * Math.sqrt((each + 0.5) / 150)];
        const [x, y] = [1590 + Math.cos(turn) * reach, 790 + Math.sin(turn) * reach];
        if (((x - 1656) / 56) ** 2 + ((y - 727) / 33) ** 2 > 1) toys.put(cobble(each % 4), x, y, { z: z - 1, size: 0.86 + 0.3 * chance(each, 1, 2), turn, tint: pick(roads.cobble[2], chance(each, 5, 3)) });
    }
    const oval = (reach: number, deep: number): Flat[] => Array.from({ length: 37 }, (_, step): Flat => [1656 + Math.cos((step / 36) * whole) * reach, 727 + Math.sin((step / 36) * whole) * deep]);
    loose.slab(gloss("#b5dcea"), [oval(47, 24).slice(1)], z - 3, 3.6, 0.5);
    for (const [colour, up, thick] of [["#eae4d8", 3, 2.4], ["#d8483f", 5.8, 1]] as const) loose.tube(gloss(colour), oval(49, 26).map(([x, y]): Vec => [x, y, z + up]), thick, 7);
    for (const [fromX, fromY, low, toX, toY, up] of [[1478, 779, 44, 1572, 780, 66], [1608, 780, 66, 1738, 769, 44], [1574, 887, 44, 1590, 784, 48]]) strung(toys, [fromX, fromY, low + z], [toX, toY, up + z], "bulbs", { sag: 12, size: 0.6, tones: ["#ffd35a", "#ff7a5a", "#7cc4f5", "#ffe9b0"] });
    const rails: Vec[][] = [[], []];
    walk(along(railway, 60), 11, (x, y, turn) => {
        const up = toys.heightAt(x, y);
        rails.forEach((rail, side) => rail.push([x - Math.sin(turn) * (side * 13 - 6.5), y + Math.cos(turn) * (side * 13 - 6.5), up + 3]));
        pose(loose, x, y, up, turn, 2, () => loose.box(wood("#7b5238", 1), 0, 0, 0, 5, 22, 2.4, 0.8));
    });
    for (const rail of rails) loose.tube(iron, rail, 1.1, 6);
    loose.within(placed(moved(1890, 1008, 2), spun(0.8), spun(-Math.PI / 2, 0)), () => {
        loose.slab(stone("#aba299"), [archway(64, 60)], -9, 10, 3);
        loose.slab(gloss("#1c2434"), [archway(46, 49)], -8, 9.6, 0.2);
    });
};

export const frostPeakIsle = (toys: Diorama, board: Board): void => {
    [toys.floor, toys.top] = [-52, 300];
    const frost = layLand(toys, board);
    range(toys, [1090, -36, 1956, 420], 5, horns, frost.offRoad, ["#b9b2bd", "#9490a5", "#706c84"].map(colourOf));
    range(toys, [970, 300, 1384, 604], 4, middle, frost.offRoad);
    range(toys, [-36, -36, 690, 448], 5, west, frost.offRoad);
    range(toys, [1850, 900, 1956, 1070], 5, [[1938, 984, 64, 60, 74, 1.3, 6]], frost.offRoad);
    layBridge(toys, [{ x: 1262, y: 800 }, { x: 1366, y: 750 }], 12, 12, planks);
    layBridge(toys, [{ x: 1236, y: 856 }, { x: 1336, y: 901 }], 8, 8, planks);
    paving(toys, board, frost);
    for (const [x, up, , build, size, turn, tint, other] of things) {
        const [, y, z] = frost.bank(x, up - sunk) < -4 && x < 960 ? [x, up + sunk, iceLevel + (build === iceShip ? 2 : 0)] : onto(toys, x, up);
        if (build) toys.put(build(), x, y, { z, size, turn, tint, other });
    }
    berths.forEach(([x, y], seat) => toys.put(frostSpace(seat % 5, x, y), x, y + 11, { size: 0.5, turn: seat * 2.1 }));
    toys.put(cave(), 1190, 511, { z: -30 });
    toys.light([1190, 540, 6], 120, "#7fe0ff", 0.5);
    toys.upright(303, 794, toys.heightAt(303, 794), () => {
        for (let ring = 0; ring < 9; ring++) toys.loose.blob(stone(ring % 2 ? "#a49c96" : "#8d8784"), Math.cos(ring * 0.7) * 12, Math.sin(ring * 0.7) * 11, 1, 4, 3.6, 3.2, 0.4, ring, 1.4, 12);
        for (const turn of [0.4, 1.5, 2.6]) toys.loose.within(spun(turn), () => toys.loose.tube(timber, [[-9, 0, 2], [8, 0, 6]], 2.1, 8));
    });
    heights(toys);
    lakeLife(toys, board);
    village(toys);
    tracks(toys, [[1140, 590], [1108, 600], [1074, 566], [1040, 536], [1010, 540], [990, 500], [1010, 450], [1020, 400], [1000, 380]], 4.4, 5);
    tracks(toys, [[1500, 600], [1520, 560], [1500, 520], [1450, 500], [1450, 480]], 1.6, 2.4);
    tracks(toys, [[560, 232], [600, 300], [690, 296], [780, 292], [860, 262], [930, 200], [1000, 200]], 3);
    strewn(toys, frost);
};
