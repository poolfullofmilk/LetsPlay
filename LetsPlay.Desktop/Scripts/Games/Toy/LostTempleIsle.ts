import type { Board } from "../TreasureTrail/Map.ts";
import { campfire } from "./DesertLand.ts";
import type { Diorama } from "./Diorama.ts";
import { person } from "./Folk.ts";
import type { Isle, IsleLook } from "./Isle.ts";
import { blend, colourOf, froth, layIsle, pick, smooth, walk } from "./Isle.ts";
import { barrel, crate, wake } from "./IsleModels.ts";
import { hutOnStilts } from "./LagoonLand.ts";
import { bamboo, banana, campTent, dice, domeTree, fern, giantBloom, greatPyramid, idol, kerb, listed, lostPyramid, made, parachute, pavingSlab, plane, roofTree, sandstone, singingTotem, spaceStone, stoneBridge, stoneHead, sun, sunGate, torchPost, toucan, treeFern } from "./LostTempleModels.ts";
import { boat, bush, flower, palm, rock, tuft } from "./Models.ts";
import type { Flat, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { column, sack } from "./Outdoors.ts";
import { Field } from "./Outlines.ts";
import { lily, reed } from "./Props.ts";
import { layBridge } from "./TrailToys.ts";

const [floor, deep, glade, dry, fresh] = ["#4f9640", "#2f7440", "#9ccb52", "#d3c56c", "#62b356"].map(colourOf);
const far = (x: number, y: number): number => Math.sqrt(x * x + y * y);
const hills = [[70, 150, 240, 170, 40], [30, 660, 84, 330, 26], [1080, 90, 330, 96, 34], [1500, 60, 260, 110, 40], [1880, 160, 120, 220, 44], [1850, 640, 170, 210, 38], [1690, 900, 160, 120, 20], [770, 415, 70, 56, 10], [1436, 672, 120, 90, -5]] as const;

const awayOf = (board: Board): ((x: number, y: number) => number) => {
    const field = new Field(-40, -40, 2000, 1200, 20, 400);
    for (const { points } of board.trails) for (let place = 0; place + 1 < points.length; place += 4) {
        const [from, to] = [points[place], points[Math.min(points.length - 1, place + 4)]];
        field.near([from.x, from.y], [to.x, to.y], 260);
    }
    const { far: away, columns, rows } = field;
    return (x, y) => {
        const [across, down] = [Math.min(columns - 1.01, Math.max(0, (x + 40) / 20)), Math.min(rows - 1.01, Math.max(0, (y + 40) / 20))];
        const [column, row] = [Math.floor(across), Math.floor(down)];
        const [a, b, at] = [across - column, down - row, row * columns + column];
        return (away[at] * (1 - a) + away[at + 1] * a) * (1 - b) + (away[at + columns] * (1 - a) + away[at + columns + 1] * a) * b;
    };
};

const lookOf = (roadAway: (x: number, y: number) => number): IsleLook => ({
    shore: 126,
    beach: (x, y) => 5 + 15 * (lumps(x / 60, y / 60, 2.5) + 0.32),
    grass: (x, y) => {
        const near = lumps(x / 43, y / 43, 7.5);
        const open = smooth(150, 40, roadAway(x, y) + 40 * near);
        const plain = blend(blend(deep, floor, smooth(-0.3, 0.3, lumps(x / 90, y / 90, 4.5))), glade, open * 0.86);
        const city = smooth(330, 150, far(x - 1070, (y - 460) * 1.1)) + smooth(210, 110, far(x - 1440, y - 690)) * 0.8 + smooth(190, 90, far(x - 1610, y - 330)) * 0.7;
        return blend(blend(plain, fresh, smooth(330, 200, far(x - 500, (y - 640) * 1.1)) * 0.5), dry, Math.min(1, city) * (0.49 - 0.5 * near));
    },
    sand: ["#d9b987", "#86703f"],
    road: ["#e3c490", "#b08a58"],
    paving: [sandstone[0]],
    isPaved: () => false,
    sea: [[0, "#d3efa2"], [8, "#93d590"], [26, "#3fae76"], [64, "#1f8c66"], [120, "#187258"], [230, "#145f50"]],
    foam: "#f3fff2",
    bumps: 9,
    shoals: [[560, 690, 0.9], [596, 712, 0.6], [292, 512, 0.6], [652, 492, 0.7], [700, 806, 0.8], [250, 752, 0.6], [406, 452, 0.5]],
    rise: (x, y) => hills.reduce((high, [atX, atY, wide, tall, up]) => {
        const left = 1 - ((x - atX) / wide) ** 2 - ((y - atY) / tall) ** 2;
        return left > 0 ? high + up * left ** 0.7 : high;
    }, 0),
    rivers: [[36, [528, 264], [650, 262]], [15, [560, 268], [508, 280], [466, 302], [446, 322], [437, 356], [440, 400], [440, 450]], [17, [372, 800], [356, 850], [350, 886], [338, 940], [300, 1020], [270, 1140]], [27, [1034, 716], [1116, 716]], [25, [660, 494], [690, 512]], [22, [768, 622], [762, 652]], [24, [232, 500], [240, 470]], [22, [560, 846], [600, 838]], [20, [212, 706], [216, 730]], [18, [330, 384], [360, 380]]],
});

const around: Flat[][] = [
    [[-60, -60], [1980, -60], [1980, 1150], [760, 1150], [760, 840], [800, 747], [840, 653], [880, 560], [787, 507], [693, 453], [600, 400], [510, 340], [407, 308], [300, 320], [210, 386], [156, 479], [160, 590], [-60, 590]],
    [[-60, 590], [160, 590], [128, 682], [153, 774], [215, 850], [307, 873], [398, 897], [490, 920], [580, 893], [670, 867], [760, 840], [760, 1150], [-60, 1150]],
];

const stones = [...sandstone, "#cfc08a", "#e9d6ab"];
const pave = (toys: Diorama, board: Board, isle: Isle): void => {
    const laid: Flat[] = [];
    const isFree = (x: number, y: number, room: number) => isle.inland(x, y) > 7 && board.spaces.every((spot) => far(spot.x - x, spot.y - y) > 25 + room / 3) && laid.every(([atX, atY]) => Math.abs(atX - x) + Math.abs(atY - y) > room);
    for (const { points, bridge } of board.trails) {
        if (bridge) continue;
        walk(points, 17.6, (x, y, turn, place) => {
            const wild = 0.1 + 0.4 * smooth(320, 620, far(x - 1090, (y - 470) * 1.3));
            for (const side of [-1, 1]) {
                const [on, aside] = [side * 4.2, side * 8.9];
                const [atX, atY] = [x + Math.cos(turn) * on - Math.sin(turn) * aside, y + Math.sin(turn) * on + Math.cos(turn) * aside];
                const share = dice(Math.round(atX), Math.round(atY), 1);
                if (share > wild * 0.7 && isFree(atX, atY, 13)) {
                    laid.push([atX, atY]);
                    toys.put(pavingSlab(Math.floor(share * 97) % 4), atX, atY, { turn: turn + (dice(place, side + 1, 2) - 0.5) * 0.16 + (Math.floor(share * 31) % 2 ? 0 : Math.PI), tint: pick(stones, dice(place, side + 5, 3)), z: -4.4 + 1.2 * dice(place, side + 1, 4) });
                }
                const [edgeX, edgeY] = [x - Math.sin(turn) * side * 22.4, y + Math.cos(turn) * side * 22.4];
                const kept = dice(Math.round(edgeX), Math.round(edgeY), 5);
                if (kept > wild && isFree(edgeX, edgeY, 11) && isle.offRoad(edgeX, edgeY) > -5) {
                    laid.push([edgeX, edgeY]);
                    toys.put(kerb(Math.floor(kept * 91) % 3), edgeX, edgeY, { turn: turn + (kept - 0.5) * 0.3, tint: pick(stones, dice(place, side + 7, 6)), z: -2.6, leaning: (dice(place, side, 8) - 0.5) * 0.24 });
                }
            }
        });
    }
    for (let row = 0; row < 36; row++) for (let column = 0; column < 44; column++) {
        const [x, y] = [868 + column * 18.4 + (row % 2) * 9, 246 + row * 17];
        const share = dice(column, row, 31);
        const kept = Math.max(smooth(330, 130, far(x - 1070, (y - 420) * 1.3)), smooth(150, 60, far(x - 1390, y - 440)), smooth(110, 50, far(x - 1618, y - 350)), smooth(120, 60, far(x - 1070, y - 712))) * (0.8 + 1.2 * lumps(x / 60, y / 60, 6.5));
        if (share < kept && (Math.abs(x - 1042) > 128 || Math.abs(y - 474) > 78) && isle.offRoad(x, y) > 9 && isFree(x, y, 16)) toys.put(pavingSlab(Math.floor(share * 97) % 4), x, y, { turn: (dice(column, row, 32) - 0.5) * 0.3, tint: pick(["#c9bd86", "#d8c48e", "#bfb47c"], dice(column, row, 33)), z: -1.6 + 1.3 * dice(column, row, 34) });
    }
};

export const torches = [[905, 214, 0], [1177, 436, 0], [1176, 528, 0], [1345, 232, 0], [964, 533, 27], [1120, 533, 27]] as const;
export const berths: readonly Flat[] = [[1322, 858], [1362, 872], [1310, 908], [1354, 922], [1404, 866], [1404, 916], [1264, 892], [1218, 908], [1168, 920], [1406, 966]];
export const idols = [
    { at: [1372, 456], foot: [1372, 456, 5], eyes: [1372, 413], size: 1, turn: 0, leaning: 0, tilt: 0, mouth: 16 },
    { at: [130, 250], foot: [130, 272, 29], eyes: [135, 207], size: 1.12, turn: 0.06, leaning: 0.06, tilt: 0.04, mouth: 16 },
    { at: [1100, 190], foot: [1100, 192, 3], eyes: [1094, 154], size: 0.92, turn: -0.06, leaning: -0.08, tilt: -0.05, mouth: 16 },
    { at: [952, 758], foot: null, eyes: [936.5, 758], size: 0.83, turn: 0, leaning: 0, tilt: -1.36, mouth: 24.4 },
] as const;

const cliffFoot: readonly Flat[] = [[288, -70], [306, 40], [334, 124], [376, 176], [424, 194], [478, 204], [522, 222], [566, 231], [612, 230], [654, 220], [702, 202], [752, 184], [792, 142], [812, 66], [826, -70]];
const cliffHigh = 188;
const falls = [[566, 27], [628, 11]] as const;
const cliff = (toys: Diorama): void => {
    const { loose } = toys;
    const foot: Vec[] = [];
    walk(cliffFoot.map(([x, y]) => ({ x, y })), 5.6, (x, y, turn) => foot.push([x, y, turn]));
    const [columns, rows] = [foot.length, 46];
    const fallingAt = foot.map(([x]) => falls.reduce((near, [fallX, half]) => Math.max(near, smooth(half + 18, half + 2, Math.abs(x - fallX))), 0));
    const turnAt = foot.map((_, at) => (foot[Math.max(0, at - 3)][2] + foot[at][2] + foot[Math.min(columns - 1, at + 3)][2]) / 3);
    const layerOf = (column: number, z: number) => 10 + z / 36 + 0.34 * Math.sin(z / 21) + 1.6 * lumps(column * 0.07, 0.5, 2.5);
    const spots: Vec[] = [];
    for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++) {
            const [x, y] = foot[column];
            const z = -18 + ((cliffHigh + 18) * row) / (rows - 1);
            const layer = layerOf(column, z);
            const home = Math.floor(layer);
            const pillow = Math.sin(Math.PI * (layer - home)) ** 0.5;
            const out = 14 - 5 * (layer - 10) + (1 - fallingAt[column] * 0.9) * (pillow * (6 + 15 * lumps(column * 0.2 + home * 7.7, home * 3.1, 3.5)) + 22 * lumps(column * 0.06, z * 0.01, 8.5)) - fallingAt[column] * 3;
            spots.push([x - Math.sin(turnAt[column]) * out, y + Math.cos(turnAt[column]) * out, z]);
        }
    const [rockTone, light, seam, green, wet] = ["#b0956f", "#e0caa0", "#7a6245", "#6fae45", "#66705a"].map(colourOf);
    loose.wear(made("stone", "#ffffff"));
    loose.weave(columns, rows, (column, row) => {
        const at = (atColumn: number, atRow: number) => spots[Math.min(rows - 1, Math.max(0, atRow)) * columns + Math.min(columns - 1, Math.max(0, atColumn))];
        const [here, east, west, over, under] = [at(column, row), at(column + 1, row), at(column - 1, row), at(column, row + 1), at(column, row - 1)];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], over[0] - under[0], over[1] - under[1], over[2] - under[2]];
        const [outX, outY, outZ] = [az * by - ay * bz, ax * bz - az * bx, ay * bx - ax * by];
        const flat = outZ / (Math.hypot(outX, outY, outZ) || 1);
        const layer = layerOf(column, here[2]);
        const home = Math.floor(layer);
        const tone = blend(rockTone, light, smooth(-0.35, 0.4, lumps(column * 0.2 + home * 7.7, home * 3.1, 9.5)));
        const joint = blend(seam, tone, smooth(0, 0.16, Math.min(layer - home, home + 1 - layer)));
        loose.dye(blend(blend(joint, wet, Math.min(0.8, smooth(20, -8, here[2]) + fallingAt[column] * 0.6)), green, smooth(0.2, 0.62, flat) * smooth(-0.24, 0.1, lumps(column * 0.13, row * 0.2, 4.5))));
        loose.corner(...here, outX, outY, outZ);
    });
    const rim = listed(columns, (column): Flat => [spots[(rows - 1) * columns + column][0], spots[(rows - 1) * columns + column][1] + 4 + 7 * lumps(column * 0.3, 1.5, 6.5)]);
    loose.slab(made("grass", "#6fb046"), [[...rim, [930, -120], [200, -120]]], cliffHigh - 8, 11, 7, 4, false);
    toys.top = Math.max(toys.top, cliffHigh + 90);
    for (let vine = 0; vine < 17; vine++) {
        const column = 12 + Math.floor(dice(vine, 1, 1) * (columns - 26));
        if (fallingAt[column] > 0) continue;
        const long = 9 + Math.floor(dice(vine, 2, 1) * 22);
        const spine = listed(9, (step): Vec => {
            const [x, y, z] = spots[Math.max(0, rows - 1 - Math.round((step / 8) * long)) * columns + column];
            return [x + 2.4 * Math.sin(step * 1.2 + vine), y + 5, z + 4 * Number(!step)];
        });
        loose.tube(made("foliage", pick(["#5f9d3e", "#7db648", "#4a8a3c"], dice(vine, 3, 1))), spine, (share) => 3 - 1.6 * share + 1.4 * Math.abs(Math.sin(share * 14)), 7);
    }
    for (let place = 0; place < 34; place++) {
        const column = 6 + Math.floor((place / 34) * (columns - 12));
        const [x, y] = rim[column];
        const back = 5 + 34 * dice(place, 4, 1);
        if (Math.abs(x - 590) < 72) continue;
        const [size, turn, which] = [0.62 + 0.4 * dice(place, 5, 1), place * 2.1, dice(place, 6, 1)];
        const tint = pick(["#3f9344", "#58a63c", "#2b7050", "#7dbb41", "#2f7d43"], dice(place, 7, 1));
        if (which < 0.4) toys.put(domeTree(place % 4), x, y - back, { size, turn, tint, z: cliffHigh });
        else if (which < 0.62) toys.put(treeFern(place % 3), x, y - back * 0.5, { size, turn, tint: "#86c648", z: cliffHigh });
        else toys.put(bush(place % 4), x, y - 4, { size: size * 0.8, turn, tint, z: cliffHigh });
    }
    for (let place = 0; place < 15; place++) {
        const [column, row] = [8 + Math.floor(dice(place, 8, 1) * (columns - 16)), 8 + Math.floor(dice(place, 9, 1) * 30)];
        const [x, y, z] = spots[row * columns + column];
        if (!fallingAt[column]) toys.put(place % 3 ? fern(place % 3) : bush(place % 4), x, y - 2, { size: 0.5 + 0.4 * dice(place, 10, 1), turn: place, tint: "#77bd47", z: z - 3 });
    }
    ([[532, 211, 0.9, 1], [600, 215, 1, 2], [612, 208, 0.8, 3], [646, 208, 0.9, 0], [527, 196, 0.6, 2], [651, 192, 0.6, 1]] as const).forEach(([x, y, size, variant]) => toys.put(rock(variant), x, y, { size, turn: x, tint: pick(["#c9b083", "#b99d6c"], dice(x, y, 1)), z: cliffHigh - 1 }));
    ([[404, 158, 1], [438, 184, 0], [474, 196, 3], [506, 176, 2], [462, 148, 1], [694, 186, 0], [728, 172, 2], [700, 140, 1], [766, 152, 3], [590, 128, 2]] as const).forEach(([x, y, variant]) => toys.put(variant % 2 ? roofTree(variant) : domeTree(variant), x, y, { size: 0.86 + 0.3 * dice(x, y, 2), turn: x, tint: pick(["#2f7d43", "#58a63c", "#7dbb41", "#3f9344"], dice(x, y, 3)), z: cliffHigh }));
    toys.facing(478, 226, 98, () => sun(loose, 27, ["#dcc79c", "#c8ae7e", "#7a6245"]));
    for (const [wide, deep, high] of [[42, 20, 11], [27, 10, 80]]) loose.box(made("stone", "#c2a878"), 478, 222, 0, wide, deep, high, 2.6);
    const cave = Math.max(...spots.filter(([x, , z]) => Math.abs(x - 692) < 18 && z > -4 && z < 30).map(([, y]) => y));
    toys.facing(692, cave, 0, () => {
        const arch = (reach: number): Vec[] => listed(11, (step): Vec => [-Math.cos((step / 10) * Math.PI) * reach, -13 - Math.sin((step / 10) * Math.PI) * reach, 0]);
        loose.slab(made("clay", "#33251f"), [[...arch(15).map(([x, y]): Flat => [x, y]), [15, 4], [-15, 4]]], -2, 3, 0.4);
        for (const [index, [x, y]] of [[-16.5, 0, 0] as Vec, ...arch(17), [16.5, 0, 0] as Vec].entries()) loose.ball(made("stone", index % 2 ? "#cdb384" : "#b99d6c"), x, y, 2, 6, 5.4, 5);
    });
    for (let coin = 0; coin < 22; coin++) loose.ball(made("metal", coin % 5 ? "#f7c948" : "#2fa58b"), 692 + (dice(coin, 1, 7) - 0.5) * 21, cave + 5 + dice(coin, 2, 7) * 7, 1 + dice(coin, 3, 7) * 8 * (1 - Math.abs(dice(coin, 1, 7) - 0.5) * 2), 3.2, 3, 2);
};

const waterfalls = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [x, half] of falls) {
        const [lipY, footY] = [212 - (half < 20 ? 3 : 0), 244 - (half < 20 ? 2 : 0)];
        const over = (down: number, ahead: number): readonly [y: number, z: number] => [lipY + 8 * Math.sin(Math.min(1, down * 5) * Math.PI * 0.5) + (footY - lipY - 8) * down + ahead, cliffHigh + 4 - (1 - Math.cos(Math.min(1, down * 5) * Math.PI * 0.5)) * 8 - down ** 1.12 * (cliffHigh + 13)];
        const bed = (across: number, down: number): Vec => [x + (across - 0.5) * half * (1.3 + down * 0.8) + (1 - down) * (half < 20 ? 34 : -26) * Math.sin(down * 5), -70 + down * (lipY + 73), cliffHigh + 4.6 - 3 * Math.abs(across - 0.5)];
        loose.sheet(made("clay", "#7fd6ae"), 9, 24, bed);
        for (const [aside, from, wide] of [[0.02, 0.5, 2], [0.98, 0.5, 2], [0.3, 0.62, 1.2], [0.62, 0.7, 1.4], [0.46, 0.56, 1]]) loose.tube(made("cotton", "#f6fffa"), listed(12, (step): Vec => bed(aside + 0.03 * Math.sin(step + aside * 9), from + (step / 11) * (1 - from))), (share) => 0.2 + wide * Math.sin(share * Math.PI) ** 0.6, 6);
        loose.sheet(made("cotton", "#d5f3e2"), 25, 24, (across, down) => {
            const [y, z] = over(down, 2.6 * Math.sin(across * half * 0.8) + 3 * lumps(across * half * 0.5, down * 2, 4.5) + 5 * Math.sin(across * Math.PI));
            return [x + (across - 0.5) * half * (2 + 0.24 * down), y, z];
        });
        for (let strand = 0; strand < half / 2; strand++) {
            const [aside, from, long] = [(dice(strand, half, 1) - 0.5) * 1.84, dice(strand, half, 2) * 0.5, 0.36 + 0.5 * dice(strand, half, 3)];
            loose.tube(made("cotton", strand % 3 ? "#ffffff" : "#9fe0c6"), listed(9, (step): Vec => {
                const down = Math.min(1, from + (step / 8) * long);
                const [y, z] = over(down, 6);
                return [x + aside * half * (1 + 0.12 * down), y, z];
            }), (share) => 0.3 + 1.8 * Math.sin(share * Math.PI) ** 0.7, 6);
        }
        for (let ball = 0; ball < half / 2; ball++) {
            const turn = dice(ball, half, 4) * Math.PI * 2;
            loose.blob(made("cotton", "#f2fffa"), x + Math.cos(turn) * half * 1.15, footY + 3 + Math.sin(turn) * 7, -12, 5 + 5 * dice(ball, half, 5), 4.6, 4 + 3 * dice(ball, half, 6), 0.4, ball, 1.6, 12);
        }
        for (const reach of [1.5, 2.1, 2.8]) froth(loose, listed(19, (step): Flat => [x + Math.cos((step / 18) * Math.PI) * half * reach, footY + 4 + Math.sin((step / 18) * Math.PI) * half * reach * 0.5]), -12.8, 0.5, (share) => 2.2 * Math.sin(Math.PI * share) + 0.05);
    }
};

const temples = (toys: Diorama): void => {
    const { loose } = toys;
    toys.put(greatPyramid(), 1042, 474, { z: 0 });
    toys.put(lostPyramid(), 1798, 897, { z: 0, tint: "#f0a93c", turn: -0.05 });
    toys.put(sunGate(), 1618, 340, { turn: 0.04 });
    toys.put(stoneHead(), 768, 404, { size: 0.94, turn: 0.1 });
    toys.put(toucan(), 800, 398, { z: 74, size: 1.1 });
    for (const [place, { foot, size, turn, leaning }] of idols.entries()) if (foot) toys.put(idol(place), foot[0], foot[1], { size, turn, leaning, z: foot[2] });
    for (const [x, y, z] of torches) toys.put(torchPost(), x, y, { z });
    toys.put(singingTotem(), 1448, 392, { turn: -0.04 });
    for (const [reach, high] of [[66, 5.4], [53, 7.4]]) loose.lathe(made("stone", "#e3cc98"), 1372, 456, 0, eased([[0, 0], [reach, 0], [reach, high], [0, high]], 1.8), 48);
    loose.lathe(made("enamel", "#f2b63c"), 1372, 456, 0, eased([[57, 5], [57.6, 6.8], [61.6, 6.8], [62, 5]], 0.8), 48);
    ([[948, 212, 0], [990, 228, 3], [1052, 244, 1], [1176, 282, 4], [1258, 268, 3], [1290, 248, 0], [1412, 208, 4], [962, 846, 3], [1046, 852, 1], [1290, 470, 3], [1258, 494, 0], [1560, 394, 1], [1674, 394, 3], [1576, 282, 3], [930, 664, 1], [640, 792, 4], [676, 778, 0], [716, 756, 3], [690, 804, 3]] as const).forEach(([x, y, variant], place) => {
        const isSunk = x > 600 && x < 740;
        toys.put(column(variant), x, y, { size: 0.62 + 0.14 * dice(x, y, 1), turn: (dice(x, y, 4) - 0.5) * 0.7, tint: pick(sandstone, dice(x, y, 2)), other: place % 2 ? "#e2573f" : "#2fa58b", leaning: (dice(x, y, 3) - 0.5) * (isSunk ? 0.36 : 0.1), ...(isSunk ? { z: variant === 3 ? -16 : -44 } : {}) });
        if (isSunk) loose.within(moved(x, y, -13), () => wake(loose, 13, 9, place));
    });
    loose.within(placed(moved(966, 768, 4), sized(1, 0.8, 0.8), spun(0.16), spun(-1.42, 1), sized(0.8), spun(-0.95), moved(0, 0, -50)), () => toys.copy(idol(3), moved(0, 0, 0)));
};

const lap = (share: number): Flat => [1336 + share * 176, 704 - Math.sin((share * Math.PI) / 2) * 64];
const beside = (share: number, out: number): Vec => {
    const [[x, y], [fromX, fromY], [toX, toY]] = [lap(share), lap(share - 0.01), lap(share + 0.01)];
    const turn = Math.atan2(toY - fromY, toX - fromX);
    return [x - Math.sin(turn) * out, y + Math.cos(turn) * out, turn];
};
const ballCourt = (toys: Diorama): void => {
    const { loose } = toys;
    const [from, to, count] = [-0.17, 1.17, 17];
    toys.lane(made("sand", "#e6c78c"), listed(21, (step) => lap(from + (step / 20) * (to - from))), [[-38, -4], [-36, 3], [0, 3.6], [34, 3], [36, -4]]);
    const wall = (place: number, out: number, z: number, long: number, thick: number, high: number, colour: string) => {
        const [x, y, turn] = beside(from + ((place + 0.5) / count) * (to - from), out);
        loose.within(placed(moved(x, y, z), spun(turn)), () => loose.box(made("stone", colour), 0, 0, 0, long, thick, high, 1.8));
    };
    for (let place = 0; place < count; place++) {
        const tone = (row: number) => pick(sandstone, dice(place, row, 21));
        for (let row = 0; row < 3; row++) wall(place + (row % 2) * 0.36 - 0.18, -39, 1 + row * 9, 14, 12, 8.6, tone(row));
        wall(place, -40, 28, 14.6, 17, 5, pick(["#f4e2b6", "#ecd6a4"], dice(place, 5, 21)));
        wall(place, -28, 0, 14.2, 9, 8, tone(6));
        if (dice(place, 7, 21) > 0.16) wall(place, 38, -1, 14.2, 12, 9 + 3 * dice(place, 8, 21), tone(8));
    }
    for (const share of [-0.175, 1.175]) for (let step = 0; step < 6; step++) {
        const [x, y, turn] = beside(share, -30 + step * 12.4);
        loose.within(placed(moved(x, y, 0), spun(turn)), () => loose.box(made("stone", pick(sandstone, dice(step, share > 0 ? 1 : 2, 22))), 0, 0, -4, 12, 11.6, 9 + 2 * dice(step, 3, 22), 1.8));
    }
    for (const [share, colour] of [[0.24, "#2fa58b"], [0.74, "#e2573f"]] as const) {
        const [x, y] = beside(share, -34);
        toys.facing(x, y, 42, () => loose.tube(made("enamel", colour), listed(25, (step): Vec => [Math.cos((step / 24) * Math.PI * 2) * 11, Math.sin((step / 24) * Math.PI * 2) * 11, 0]), 3.6, 10));
    }
    for (const [share, out, variant, size] of [[-0.2, -40, 0, 0.56], [1.2, -38, 1, 0.5], [0.875, 25, 4, 0.7]] as const) toys.put(column(variant), ...(beside(share, out).slice(0, 2) as [number, number]), { size, tint: "#e6cd98", z: 2 });
    toys.upright(1303, 690, toys.heightAt(1303, 690), () => {
        for (const [wide, z, high, colour] of [[25, -3, 9, "#d4b47c"], [17, 5, 19, "#ead09c"], [23, 23, 5, "#f4e2b6"]] as const) loose.box(made("stone", colour), 0, 0, z, wide, wide * 0.9, high, 1.8);
        toys.copy(sack(0), placed(moved(0, 0, 27), sized(0.46)));
    });
};

const camp = (toys: Diorama): void => {
    const { loose } = toys;
    for (let place = 0; place < 26; place++) {
        const share = place / 26;
        const long = 82 * 2 + Math.PI * 2 * 31;
        const at = share * long;
        const [x, y, turn] = at < 82 ? [1034 + at, 685, 0] : at < 82 + Math.PI * 31 ? [1116 + Math.sin((at - 82) / 31) * 31, 716 - Math.cos((at - 82) / 31) * 31, (at - 82) / 31] : at < 164 + Math.PI * 31 ? [1116 - (at - 82 - Math.PI * 31), 747, 0] : [1034 - Math.sin((at - 164 - Math.PI * 31) / 31) * 31, 716 + Math.cos((at - 164 - Math.PI * 31) / 31) * 31, (at - 164 - Math.PI * 31) / 31];
        if (dice(place, 3, 31) < 0.12) continue;
        loose.within(placed(moved(x, y, -9), spun(turn)), () => loose.box(made("stone", pick(sandstone, dice(place, 1, 31))), 0, 0, 0, 13.4, 13, 13 + 3 * dice(place, 2, 31), 2.6));
    }
    toys.put(campTent(), 1062, 650, { size: 0.86 });
    toys.put(campfire(), 1142, 664, { size: 0.56 });
    toys.put(person({ head: "cowboy", hat: "#b3763d", shirt: "#fff1cf", trousers: "#a8834a", legs: "stand", arms: "reach", beard: "full", up: 0.2 }), 1166, 660, { size: 0.86, turn: 0.7 });
    toys.put(crate(), 1004, 664, { turn: 0.4 });
    toys.put(crate(), 990, 652, { turn: 0.9, size: 0.8 });
    toys.put(crate(), 1002, 656, { turn: 0.1, size: 0.7, z: 14 });
    toys.put(barrel(), 1020, 672, { size: 0.9 });
};

const isWithin = (ring: readonly { x: number; y: number }[], x: number, y: number): boolean => ring.reduce((odd, from, index) => {
    const to = ring[(index + 1) % ring.length];
    return from.y > y !== to.y > y && x < from.x + ((to.x - from.x) * (y - from.y)) / (to.y - from.y) ? !odd : odd;
}, false);
const blooming: readonly (readonly [x: number, y: number, tint: string, size: number])[] = [[262, 236, "#f0654a", 1], [846, 128, "#ef7fa8", 1.1], [1236, 176, "#f0654a", 1], [1010, 118, "#f6a53c", 0.9], [1652, 118, "#ef7fa8", 1.15], [1850, 330, "#f0654a", 1.1], [1700, 540, "#f6a53c", 0.9], [1466, 912, "#ef7fa8", 1.1], [664, 958, "#f0654a", 1], [46, 508, "#ef7fa8", 1], [60, 800, "#f6a53c", 1.05], [1600, 836, "#f0654a", 0.95], [960, 1024, "#ef7fa8", 1]];

const plants = (toys: Diorama, board: Board, isle: Isle, roadAway: (x: number, y: number) => number, taken: readonly (readonly [x: number, y: number, reach: number])[]): void => {
    const isTaken = (x: number, y: number, room: number) => taken.some(([atX, atY, reach]) => far(atX - x, (atY - y) * 1.15) < reach + room);
    const grown: (readonly [x: number, y: number, room: number])[] = [];
    const isApart = (x: number, y: number, room: number) => grown.every(([atX, atY, other]) => far(atX - x, (atY - y) * 1.4) > (room + other) / 2);
    const roofs = { west: ["#4a9a46", "#6db945", "#8cc84a", "#3f9350"], north: ["#2b7050", "#2f7d43", "#3f9344", "#58a63c", "#6fb243"], east: ["#58a63c", "#86bf44", "#3f9344", "#9cc64a", "#2f7d43"], south: ["#25664a", "#2f7d43", "#3f9344", "#4a9a3a", "#6fb243"] };
    const light = ["#7cc447", "#97d04c", "#5fb043", "#aed252"];
    for (const [x, y, tint, size] of blooming) if (isle.isClear(x, y, 30, 74)) {
        grown.push([x, y, 48]);
        toys.put(domeTree(Math.floor(x) % 4), x, y, { size: size * 1.16, turn: x, tint });
    }
    for (let row = 0; row < 62; row++)
        for (let column = 0; column < 92; column++) {
            const [x, y] = [column * 21 + 21 * dice(column, row, 7) + (row % 2) * 10, -8 + row * 18 + 18 * dice(column, row, 8)];
            const inland = isle.inland(x, y);
            if (y < 200 && x > 290 && x < 826) continue;
            const away = isle.offRoad(x, y);
            const [chance, which, variant] = [dice(column, row, 9), dice(column, row, 10), Math.floor(dice(column, row, 11) * 4)];
            const [size, turn, leaning, tone] = [0.84 + 0.42 * dice(column, row, 12), dice(column, row, 13) * 6.3, (dice(column, row, 14) - 0.5) * 0.14, dice(Math.round(x / 90), Math.round(y / 90), 15) * 0.5 + dice(column, row, 16) * 0.5];
            if (inland < 9) {
                if (inland > -30 && inland < 2 && roadAway(x, y) > 36 && !isTaken(x, y, 0) && chance > 0.72) toys.put(inland > -13 ? reed(variant) : lily(variant), x, y, { z: -13, size: 0.6 + 0.4 * which, turn, tint: inland > -13 ? "#ffffff" : pick(light, tone), other: which > 0.5 ? "#ff8fbf" : "#fff1d2" });
                continue;
            }
            const isInner = () => board.fills.some((ring) => isWithin(ring, x, y));
            const isWest = x < 118 && y > 300;
            if (!isWest && away > 62 && inland > 50 && chance < 0.9 && !isTaken(x, y, 16) && isApart(x, y, 47) && isle.isClear(x, y, 32, 84) && !isInner()) {
                const isGiant = which > 0.93 && away > 110;
                grown.push([x, y, isGiant ? 62 : 47]);
                toys.put(which < 0.7 || isGiant ? roofTree(variant) : domeTree(variant), x, y, { size: isGiant ? 1.72 : size * 1.16, turn, leaning, tint: pick(y > 760 ? roofs.south : x < 700 || y < 140 ? roofs.north : roofs.east, tone) });
            } else if (inland > 16 && chance < (isWest ? 0.8 : 0.4) && !isTaken(x, y, 12) && isApart(x, y, isWest ? 34 : 44) && isle.isClear(x, y, 22, 58) && (isWest || chance < 0.2 || !isInner())) {
                grown.push([x, y, isWest ? 32 : 38]);
                if (which < 0.24 && !isWest) toys.grow(domeTree(variant), x, y, { size: size * 0.8, turn, leaning, tint: pick(roofs.east, tone) });
                else if (which < 0.48) toys.grow(treeFern(variant % 3), x, y, { size, turn, leaning, tint: pick(light, tone) });
                else if (which < 0.66) toys.grow(palm(variant), x, y, { size: size * 0.96, turn, leaning, tint: pick(light, tone) });
                else if (which < (isWest ? 0.72 : 0.9)) toys.put(banana(variant % 3), x, y, { size: size * 0.94, turn, tint: pick(light, tone) });
                else toys.put(bamboo(variant % 2), x, y, { size, turn, tint: pick(["#a5cf4c", "#8cc04a"], tone) });
            } else if (chance > 0.63 && inland > 12 && away > 7 && !isTaken(x, y, 0) && board.spaces.every((spot) => far(spot.x - x, spot.y - y) > 40)) {
                if (chance > 0.87) toys.put(fern(variant % 3), x, y, { size: 0.7 + 0.6 * which, turn, tint: pick(light, tone) });
                else if (chance > 0.81) toys.put(bush(variant), x, y, { size: 0.4 + 0.34 * which, turn, tint: pick(roofs.east, tone) });
                else if (chance > 0.75) toys.put(flower(variant), x, y, { size: 0.7 + 0.5 * which, turn, tint: pick(["#ff5f6d", "#ffd23f", "#ff8fbf", "#fff4e0"], lumps(x / 70, y / 70, 3.5) + 0.5) });
                else if (chance > 0.72) toys.put(rock(variant), x, y, { size: 0.3 + 0.3 * which, turn, tint: pick(sandstone, tone) });
                else toys.put(tuft(), x, y, { size: 0.9 + 0.6 * which, turn, tint: pick(light, tone) });
            }
        }
};

export const lostTempleIsle = (toys: Diorama, board: Board): void => {
    toys.blades = 5;
    toys.top = 150;
    const roadAway = awayOf(board);
    const look = lookOf(roadAway);
    const isle = layIsle(toys, { ...board, scraps: [...board.scraps, ...around.map((ring) => ring.map(([x, y]) => ({ x, y })))] }, look);
    pave(toys, board, isle);
    for (const { points, bridge } of board.trails) if (bridge) {
        layBridge(toys, points, 40, 40, ["#a8703c", "#96602f", "#b98048", "#8a5a30"]);
        walk(points, 19, (x, y, turn, place) => {
            for (const side of [-1, 1]) if (dice(place, side + 1, Math.round(points[0].x)) > 0.45 && board.spaces.every((spot) => far(spot.x - x, spot.y - y) > 28)) toys.put(fern(place % 3), x - Math.sin(turn) * side * 25, y + Math.cos(turn) * side * 25, { z: 3, size: 0.4 + 0.2 * dice(place, side + 1, 3), turn: place * 2.1, tint: "#77bd47" });
        });
    }
    cliff(toys);
    waterfalls(toys);
    toys.put(stoneBridge(), 447, 321, { turn: 0.3 });
    toys.put(stoneBridge(), 352, 885, { turn: 0.26 });
    temples(toys);
    ballCourt(toys);
    camp(toys);
    berths.forEach(([x, y], seat) => toys.put(spaceStone(seat % 5), x, y + 11, { size: 0.5, turn: seat * 2.1, tint: "#efe3c4", other: "#b9a887" }));
    look.shoals.forEach(([x, y, size], place) => {
        toys.put(rock(place % 4), x, y, { size: size * 0.9, turn: place * 1.7, tint: pick(["#b3a88c", "#9fa287", "#c4b592"], dice(place, 1, 41)), z: -16 });
        if (place % 2) toys.put(fern(place % 3), x + 3, y - 3, { size: size * 0.8, turn: place, tint: "#77bd47", z: -6 });
        toys.loose.within(moved(x + 2, y, -13), () => wake(toys.loose, size * 21, size * 14, place));
    });
    for (const [x, y, size] of [[606, 556, 1], [664, 588, 0.9], [632, 640, 0.6], [698, 664, 1.1]]) toys.loose.within(moved(x + 1, y - 10, -13), () => wake(toys.loose, 9 * size, 5 * size, x));
    toys.put(hutOnStilts(), 350, 566, { z: -10, size: 0.9 });
    toys.put(boat(false), 286, 566, { z: -13, size: 0.5, turn: 2.5, tint: "#a8713f" });
    toys.put(plane(), 1770, 652, { z: 104, turn: 0.5, leaning: 0.2, size: 0.9 });
    toys.put(parachute(), 1868, 500, { z: 70, size: 0.86, turn: 0.4 });
    ([[62, 344, 1], [1316, 178, 0.8], [1722, 446, 0.8], [1716, 742, 0.9], [1290, 430, 0.8], [1428, 478, 0.7], [902, 474, 0.7], [392, 616, 0.62], [560, 968, 0.9]] as const).forEach(([x, y, size], place) => toys.put(giantBloom(place % 3), x, y, { size, tint: "#58ab44", other: place % 3 === 1 ? "#ff7a9a" : "#ef4b45" }));
    toys.put(treeFern(0), 452, 606, { size: 0.8, tint: "#86c648" });
    plants(toys, board, isle, roadAway, [[1042, 470, 138], [1798, 880, 118], [1618, 330, 74], [768, 404, 56], [1372, 456, 70], [130, 272, 42], [1100, 196, 34], [1448, 388, 30], [1424, 664, 126], [350, 560, 60], [1062, 650, 46], [1075, 716, 78], [966, 762, 50], [1150, 664, 34], [1004, 662, 24], [1770, 646, 46], [1868, 500, 40], [1384, 960, 84], [1396, 1014, 80], [1384, 880, 50], ...berths.map(([x, y]) => [x, y + 11, 27] as const), [566, 240, 90], [676, 780, 50], [650, 812, 34], [704, 806, 34], [722, 772, 30], [1176, 288, 34], [948, 218, 22], [1052, 250, 20], [1258, 274, 20], [62, 344, 24], [676, 250, 46], [1722, 446, 20]]);
};
